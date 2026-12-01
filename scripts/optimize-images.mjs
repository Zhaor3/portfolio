#!/usr/bin/env node
/**
 * Image pipeline.
 *
 *   Source photos / screenshots live in  assets/images/   (not deployed)
 *   Optimised WebP variants are written to public/media/  (deployed)
 *   A manifest with intrinsic sizes goes to src/data/media.generated.json
 *
 * Only images that are actually referenced from src/data/*.ts are emitted,
 * so dropping a file from the data also drops it from the next build output.
 *
 * Run with:  npm run images
 * The outputs are committed, so CI never has to run this.
 */
import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC_DIR = path.join(root, 'assets', 'images');
const OUT_DIR = path.join(root, 'public', 'media');
const DATA_DIR = path.join(root, 'src', 'data');
const MANIFEST = path.join(DATA_DIR, 'media.generated.json');

/** Target widths, plus one variant at the source's own width (capped). */
const WIDTHS = [640, 1280];
const MAX_WIDTH = 2000;
const IMAGE_RE = /['"`]([\w./-]+\.(?:jpe?g|png|webp|gif))['"`]/gi;

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
}

async function referencedImages() {
  const refs = new Set();
  for (const file of await readdir(DATA_DIR)) {
    if (!/\.tsx?$/.test(file)) continue;
    const text = await readFile(path.join(DATA_DIR, file), 'utf8');
    for (const match of text.matchAll(IMAGE_RE)) refs.add(match[1]);
  }
  return refs;
}

const toHex = ({ r, g, b }) =>
  '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

async function main() {
  const refs = await referencedImages();
  const sources = (await walk(SRC_DIR)).filter((f) =>
    /\.(jpe?g|png|webp|gif)$/i.test(f),
  );
  const rel = (f) => path.relative(SRC_DIR, f).split(path.sep).join('/');

  const missing = [...refs].filter((r) => !sources.some((s) => rel(s) === r));
  if (missing.length) {
    console.error('Referenced in src/data but missing from assets/images:');
    for (const m of missing) console.error('  ' + m);
    process.exitCode = 1;
  }

  await rm(OUT_DIR, { recursive: true, force: true });
  const manifest = {};
  let inBytes = 0;
  let outBytes = 0;

  for (const file of sources) {
    const key = rel(file);
    if (!refs.has(key)) continue;

    const image = sharp(file, { failOn: 'none' }).rotate();
    const meta = await image.metadata();
    // .rotate() applies EXIF orientation; swap intrinsic size when it does.
    const swapped = (meta.orientation ?? 1) >= 5;
    const width = swapped ? meta.height : meta.width;
    const height = swapped ? meta.width : meta.height;
    const isPhoto = /\.jpe?g$/i.test(file);
    const { dominant } = await image.stats();

    // Always include a variant at (capped) native width so nothing is upscaled,
    // and skip smaller targets that would be near-duplicates of it.
    const largest = Math.min(width, MAX_WIDTH);
    const widths = WIDTHS.filter((w) => w <= largest * 0.8);
    widths.push(largest);

    const base = key.replace(/\.[^.]+$/, '');
    const variants = [];
    for (const w of [...new Set(widths)].sort((a, b) => a - b)) {
      const outRel = `${base}-${w}.webp`;
      const outFile = path.join(OUT_DIR, outRel);
      await mkdir(path.dirname(outFile), { recursive: true });
      await sharp(file, { failOn: 'none' })
        .rotate()
        .resize({ width: w, withoutEnlargement: true })
        .webp(
          isPhoto
            ? { quality: 72, effort: 6 }
            : { quality: 86, effort: 6, smartSubsample: true },
        )
        .toFile(outFile);
      outBytes += (await stat(outFile)).size;
      variants.push([w, outRel]);
    }

    inBytes += (await stat(file)).size;
    manifest[key] = {
      w: width,
      h: height,
      color: toHex(dominant),
      v: variants,
    };
  }

  const sorted = Object.fromEntries(
    Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)),
  );
  await writeFile(MANIFEST, JSON.stringify(sorted, null, 2) + '\n');

  const unused = sources.map(rel).filter((r) => !refs.has(r));
  const mb = (n) => (n / 1024 / 1024).toFixed(1) + ' MB';
  console.log(
    `${Object.keys(sorted).length} images → public/media  (${mb(inBytes)} source → ${mb(outBytes)} shipped)`,
  );
  if (unused.length) {
    console.log(`${unused.length} source files not referenced by src/data (not shipped):`);
    for (const u of unused) console.log('  ' + u);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
