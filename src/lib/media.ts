import manifest from '@/data/media.generated.json';
import { withBase } from '@/lib/paths';

type Entry = {
  /** Intrinsic width / height of the source image. */
  w: number;
  h: number;
  /** Dominant colour, used as the placeholder while the file loads. */
  color: string;
  /** [width, path relative to /media] — ascending by width. */
  v: [number, string][];
};

const entries = manifest as unknown as Record<string, Entry>;

export type Media = {
  key: string;
  width: number;
  height: number;
  ratio: number;
  color: string;
  /** Smallest variant — safe default for `src`. */
  src: string;
  /** Largest variant — used by the full-screen viewer. */
  full: string;
  srcSet: string;
};

/**
 * Resolve an image key from `src/data` (e.g. `canam-brake/hero.jpg`) to its
 * optimised variants. Run `npm run images` after adding a new source file.
 */
export function media(key: string): Media {
  const entry = entries[key];
  if (!entry) {
    throw new Error(
      `No optimised media for "${key}". Add it to assets/images and run "npm run images".`,
    );
  }
  const url = (file: string) => withBase(`/media/${file}`);
  return {
    key,
    width: entry.w,
    height: entry.h,
    ratio: entry.w / entry.h,
    color: entry.color,
    src: url(entry.v[0][1]),
    full: url(entry.v[entry.v.length - 1][1]),
    srcSet: entry.v.map(([w, file]) => `${url(file)} ${w}w`).join(', '),
  };
}
