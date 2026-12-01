'use client';

import { useEffect, useRef, useState } from 'react';
import { m, useMotionValueEvent, useTransform, type MotionValue } from 'framer-motion';
import { sections } from '@/data/sections';
import { scrollToPageTop, useScrollFollow, useSectionMap } from '@/lib/useSectionMap';

type Section = (typeof sections)[number];

/** Minor divisions of the scale: one tick every 2% of the page. */
const DIVISIONS = 50;
/** Closest two section labels may sit, in px. */
const LABEL_GAP = 22;
/** A label is gone within CLEAR px of the carriage and back to full FADE px further out. */
const CLEAR = 12;
const FADE = 10;

const minorTicks = Array.from({ length: DIVISIONS + 1 }, (_, i) => (i / DIVISIONS) * 100);

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/**
 * Keep consecutive labels at least LABEL_GAP apart: later ones are pushed
 * down, then the tail is pulled back so nothing runs off the end of the
 * scale. Ticks stay at their true positions; only labels move.
 */
function spreadLabels(ticks: number[], height: number): number[] {
  const out = [...ticks];
  for (let i = 1; i < out.length; i++) {
    out[i] = Math.max(out[i], out[i - 1] + LABEL_GAP);
  }
  const last = out.length - 1;
  out[last] = Math.min(out[last], height);
  for (let i = last - 1; i >= 0; i--) {
    out[i] = Math.min(out[i], out[i + 1] - LABEL_GAP);
  }
  return out;
}

/**
 * A true map of the page along the right edge (xl and up). Section ticks sit
 * at each section's real offset, so their spacing is the page's proportions,
 * and the carriage is the scroll position on the same scale.
 *
 * Drawn in pure white under mix-blend-mode: difference so one set of marks
 * reads on both the dark and the light plates. This is the only component
 * allowed raw white, including for its focus ring.
 */
export default function Ruler() {
  const { tops, maxScroll, active } = useSectionMap();
  const progress = useScrollFollow();
  const scale = useRef<HTMLElement>(null);
  const percent = useRef<HTMLSpanElement>(null);
  const percentShown = useRef(0);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const el = scale.current;
    if (!el) return;
    // Reports 0 while the ruler is display: none below xl.
    const observer = new ResizeObserver(([entry]) => {
      setHeight(Math.round(entry.contentRect.height));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Whole pixels keep the carriage's 2px bar crisp wherever it rests.
  const y = useTransform(progress, (p) => Math.round(clamp01(p) * height));

  useMotionValueEvent(progress, 'change', (p) => {
    const next = Math.round(clamp01(p) * 100);
    if (next === percentShown.current || !percent.current) return;
    percentShown.current = next;
    percent.current.textContent = String(next).padStart(3, '0');
  });

  const measured = height > 0 && maxScroll > 0 && tops.length === sections.length;
  // Until the page is measured (and without JS) the ticks are evenly spaced
  // links; the map only fades in once it is true.
  const fractions = sections.map((_, i) =>
    measured ? clamp01(tops[i] / maxScroll) : i / (sections.length - 1),
  );
  const ticks = fractions.map((fraction) => Math.round(fraction * height));
  const labels = measured ? spreadLabels(ticks, height) : ticks;

  return (
    <aside
      ref={scale}
      aria-label="Page position"
      data-reveal
      className={`pointer-events-none fixed bottom-10 right-0 top-[calc(var(--bar-h)_+_1.5rem)] z-40 hidden w-12 mix-blend-difference transition-opacity duration-500 [--focus:theme(colors.white)] xl:block ${
        measured ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div aria-hidden>
        <span className="absolute -bottom-px right-0 top-0 w-px bg-white/30" />
        {minorTicks.map((top) => (
          <span
            key={top}
            className="absolute right-px h-px w-1 bg-white/40"
            style={{ top: `${top}%` }}
          />
        ))}
      </div>

      {sections.map((entry, i) => (
        <SectionTick
          key={entry.id}
          entry={entry}
          fraction={fractions[i]}
          labelY={labels[i]}
          shift={labels[i] - ticks[i]}
          isActive={i === active}
          carriage={y}
        />
      ))}

      {/* No data-reveal on purpose: without JS there is no scroll position to
          report, so the carriage stays hidden rather than read "000" forever. */}
      <m.div
        aria-hidden
        className={`absolute right-0 top-0 flex h-0 items-center transition-opacity duration-500 ${
          measured ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ y }}
      >
        <span ref={percent} className="t-label mr-1 text-white">
          000
        </span>
        <span className="block h-0.5 w-5 bg-white" />
      </m.div>
    </aside>
  );
}

type SectionTickProps = {
  entry: Section;
  /** True position along the scale, 0 to 1. */
  fraction: number;
  /** Where the label sits, in px from the top of the scale. */
  labelY: number;
  /** How far the label was moved off its tick to clear its neighbours, in px. */
  shift: number;
  isActive: boolean;
  /** Carriage position in px. */
  carriage: MotionValue<number>;
};

function SectionTick({ entry, fraction, labelY, shift, isActive, carriage }: SectionTickProps) {
  // The index steps aside while the carriage's readout passes through its spot.
  const clear = useTransform(carriage, (y) => clamp01((Math.abs(y - labelY) - CLEAR) / FADE));

  return (
    <a
      href={`#${entry.id}`}
      aria-label={`Go to ${entry.label}`}
      aria-current={isActive ? 'location' : undefined}
      onClick={entry === sections[0] ? scrollToPageTop : undefined}
      className="group pointer-events-auto absolute right-0 -mt-3.5 flex h-7 w-12 items-center justify-end focus-visible:[outline-offset:-1px]"
      style={{ top: `calc(${fraction * 100}% + ${shift}px)` }}
    >
      {/* No data-reveal: hover and focus are CSS, so this works without JS,
          and forcing every label on at once would lay them over the page. */}
      <span className="t-label pointer-events-none absolute right-full mr-2 whitespace-nowrap text-white opacity-0 transition-opacity duration-[180ms] group-hover:opacity-100 group-focus-visible:opacity-100">
        {entry.label}
      </span>
      <span
        className={`flex items-center transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 ${
          isActive ? 'opacity-100' : 'opacity-50'
        }`}
      >
        <m.span data-reveal className="t-label mr-1.5 text-white" style={{ opacity: clear }}>
          {entry.index}
        </m.span>
        {/* The tick stays on the true position even when its label was moved. */}
        <span className="block" style={{ transform: `translateY(${-shift}px)` }}>
          <span
            className={`block h-px w-3.5 origin-right bg-white transition-transform duration-200 ease-out ${
              isActive ? 'scale-x-100' : 'scale-x-[0.57]'
            }`}
          />
        </span>
      </span>
    </a>
  );
}
