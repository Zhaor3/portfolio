'use client';

import { useEffect, useRef, useState } from 'react';
import type { ProjectImage } from '@/data/projects';
import { media } from '@/lib/media';

type FrameProps = {
  image: ProjectImage;
  /**
   * CSS aspect-ratio of the box, e.g. "4 / 3". Use "natural" to size the
   * box to the image's own proportions (nothing is cropped or letterboxed).
   */
  ratio?: string;
  /**
   * `auto` (default): landscape photos fill the box, everything else
   * (screenshots, plots, portrait photos) is shown whole on the mat.
   */
  fit?: 'auto' | 'cover' | 'contain';
  /** The `sizes` attribute. Be honest: it decides which file is downloaded. */
  sizes: string;
  /** Load eagerly (only for the first image a visitor sees). */
  priority?: boolean;
  /** Draw registration ticks at the four corners. */
  marks?: boolean;
  /** Extra classes for the outer box (size, position). */
  className?: string;
  /** CSS object-position for cover-fit crops, e.g. "50% 30%". */
  focus?: string;
};

/**
 * The one way images are shown. Reserves space from the manifest's real
 * dimensions (no layout shift), serves responsive WebP, and fades the image
 * in over its dominant colour.
 */
export default function Frame({
  image,
  ratio = '4 / 3',
  fit = 'auto',
  sizes,
  priority = false,
  marks = false,
  className = '',
  focus,
}: FrameProps) {
  const item = media(image.src);
  const ref = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);

  // A cached image can finish loading before React attaches onLoad.
  useEffect(() => {
    if (ref.current?.complete) setLoaded(true);
  }, []);

  const natural = ratio === 'natural';
  const resolved =
    fit !== 'auto'
      ? fit
      : image.kind === 'photo' && item.ratio >= 1.2
        ? 'cover'
        : 'contain';
  const contained = !natural && resolved === 'contain';

  return (
    <div
      className={`relative overflow-hidden bg-surface ${className}`}
      style={{ aspectRatio: natural ? `${item.width} / ${item.height}` : ratio }}
    >
      <img
        ref={ref}
        data-reveal
        src={item.src}
        srcSet={item.srcSet}
        sizes={sizes}
        width={item.width}
        height={item.height}
        alt={image.alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => setLoaded(true)}
        className={`absolute inset-0 h-full w-full transition-opacity duration-300 ${
          contained ? 'object-contain p-[4%]' : 'object-cover'
        } ${loaded ? 'opacity-100' : 'opacity-0'}`}
        style={{
          // Shown whole on the mat: no tint. Filling the box: its own colour.
          backgroundColor: contained ? undefined : item.color,
          objectPosition: focus,
        }}
      />
      {marks && <CornerMarks />}
    </div>
  );
}

/** Four L-shaped registration ticks, like the corners of a drawing sheet. */
function CornerMarks() {
  const base = 'pointer-events-none absolute h-2 w-2 border-line-strong';
  return (
    <span aria-hidden>
      <span className={`${base} left-2 top-2 border-l border-t`} />
      <span className={`${base} right-2 top-2 border-r border-t`} />
      <span className={`${base} bottom-2 left-2 border-b border-l`} />
      <span className={`${base} bottom-2 right-2 border-b border-r`} />
    </span>
  );
}
