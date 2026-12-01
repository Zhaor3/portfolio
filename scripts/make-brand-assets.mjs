#!/usr/bin/env node
/**
 * Generates the two brand images from the same cycloidal-disc geometry the
 * hero draws (see src/lib/cycloid.ts):
 *
 *   src/app/icon.svg   favicon
 *   public/og.png      1200x630 social preview
 *
 * Run with:  npm run brand
 * Outputs are committed; CI does not run this.
 */
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const INK = '#0a0c0d';
const SIGNAL = '#c8f53c';
const TEXT = '#eceeea';
const MUTED = '#7d858a';
const LINE = '#3b4248';

// Same parameters as CYCLO in src/lib/cycloid.ts.
const N = 11;
const R = 84;
const RR = 7;
const E = 3.5;

function discPath(samples = 360) {
  let d = '';
  for (let i = 0; i < samples; i++) {
    const t = (i / samples) * Math.PI * 2;
    const psi = Math.atan2(Math.sin((1 - N) * t), R / (E * N) - Math.cos((1 - N) * t));
    const x = R * Math.cos(t) - RR * Math.cos(t + psi) - E * Math.cos(N * t);
    const y = -R * Math.sin(t) + RR * Math.sin(t + psi) + E * Math.sin(N * t);
    d += `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
  }
  return `${d}Z`;
}

const disc = discPath();
const pins = Array.from({ length: N }, (_, k) => {
  const a = (k / N) * Math.PI * 2;
  return `<circle cx="${(R * Math.cos(a)).toFixed(2)}" cy="${(R * Math.sin(a)).toFixed(2)}" r="${RR}"/>`;
}).join('');
const holes = Array.from({ length: 6 }, (_, k) => {
  const a = (k / 6) * Math.PI * 2;
  return `<circle cx="${(42 * Math.cos(a)).toFixed(2)}" cy="${(42 * Math.sin(a)).toFixed(2)}" r="10.5"/>`;
}).join('');

const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 200 200">
  <rect x="-100" y="-100" width="200" height="200" fill="${INK}"/>
  <path d="${disc}" fill="none" stroke="${SIGNAL}" stroke-width="13" stroke-linejoin="round" transform="scale(0.92)"/>
  <circle r="17" fill="${SIGNAL}"/>
</svg>
`;

const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${INK}"/>
  <g stroke="${LINE}" stroke-width="1">
    <line x1="72" y1="118" x2="1128" y2="118"/>
    <line x1="72" y1="512" x2="1128" y2="512"/>
  </g>
  <g font-family="Consolas, 'Courier New', monospace" font-size="19" letter-spacing="1.6">
    <text x="72" y="92" fill="${TEXT}">RUOXIANG (SIMON) ZHAO</text>
    <rect x="776" y="77" width="12" height="12" fill="${SIGNAL}"/>
    <text x="1128" y="92" fill="${MUTED}" text-anchor="end">ROBOTICS · MECHANISM DESIGN</text>
    <text x="72" y="558" fill="${MUTED}">M.S. ROBOTICS · UNIVERSITY OF MICHIGAN</text>
    <text x="1128" y="558" fill="${MUTED}" text-anchor="end">ZHAOR3.GITHUB.IO/PORTFOLIO</text>
  </g>
  <g font-family="'Arial Black', 'Segoe UI', Arial, Helvetica, sans-serif" font-weight="900" font-size="88" fill="${TEXT}" letter-spacing="-3">
    <text x="68" y="250">Robots, built</text>
    <text x="68" y="344">from the</text>
    <text x="68" y="438">mechanism up.</text>
  </g>
  <g transform="translate(955 315) scale(1.42)" fill="none">
    <circle r="104" stroke="${LINE}" stroke-width="0.8"/>
    <g stroke="${LINE}" stroke-width="0.8">${pins}</g>
    <g transform="translate(${(E * Math.cos(0.6)).toFixed(2)} ${(E * Math.sin(0.6)).toFixed(2)}) rotate(${((-0.6 / 10) * 180) / Math.PI})">
      <path d="${disc}" stroke="${TEXT}" stroke-width="1" fill="#111416"/>
      <g stroke="${MUTED}" stroke-width="0.8" fill="${INK}">${holes}</g>
      <circle r="13" stroke="${MUTED}" stroke-width="0.8"/>
    </g>
    <circle r="4" fill="${SIGNAL}"/>
    <circle cx="${(58 * Math.cos(-0.06)).toFixed(2)}" cy="${(58 * Math.sin(-0.06)).toFixed(2)}" r="3" fill="${SIGNAL}"/>
  </g>
</svg>
`;

await writeFile(path.join(root, 'src', 'app', 'icon.svg'), icon);
await sharp(Buffer.from(og)).png({ compressionLevel: 9 }).toFile(path.join(root, 'public', 'og.png'));
console.log('Wrote src/app/icon.svg and public/og.png');
