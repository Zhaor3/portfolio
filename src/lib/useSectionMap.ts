'use client';

/**
 * Scroll geometry shared by the top bar and the ruler: where each section
 * of src/data/sections.ts sits in the document, how far the page scrolls,
 * and which section the visitor is reading.
 */
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import {
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import { sections } from '@/data/sections';
import { FOLLOW } from '@/lib/motion';
import { scrollToTarget } from '@/lib/scroll';

export type SectionMap = {
  /** Document Y of each section, in the order of the data. Empty until measured. */
  tops: number[];
  /** The furthest the page can scroll, in px. */
  maxScroll: number;
  /** Index of the section under the reading line. */
  active: number;
};

type Geometry = Pick<SectionMap, 'tops' | 'maxScroll'>;

const UNMEASURED: Geometry = { tops: [], maxScroll: 0 };

/** A section becomes the active one when its top passes this share of the viewport height. */
const READING_LINE = 0.4;

function sameGeometry(a: Geometry, b: Geometry) {
  return (
    a.maxScroll === b.maxScroll &&
    a.tops.length === b.tops.length &&
    a.tops.every((top, i) => top === b.tops[i])
  );
}

export function useSectionMap(): SectionMap {
  const [geometry, setGeometry] = useState(UNMEASURED);
  const [active, setActive] = useState(0);
  // What the scroll listener reads: layout is never queried per frame.
  const latest = useRef({ geometry: UNMEASURED, viewport: 0, active: 0 });
  const { scrollY } = useScroll();

  const locate = useCallback((y: number) => {
    const { geometry: map, viewport } = latest.current;
    const line = y + READING_LINE * viewport;
    let index = 0;
    for (let i = 0; i < map.tops.length; i++) {
      if (map.tops[i] <= line) index = i;
    }
    if (index !== latest.current.active) {
      latest.current.active = index;
      setActive(index);
    }
  }, []);

  useEffect(() => {
    let frame = 0;
    let live = true;

    const measure = () => {
      frame = 0;
      const y = window.scrollY;
      const tops: number[] = [];
      sections.forEach((entry, i) => {
        // The page starts at its first section. That one is the pinned hero,
        // whose own rect would report wherever it is currently stuck. Every
        // other section is in normal flow, so its rect is its place.
        if (i === 0) {
          tops.push(0);
          return;
        }
        const el = document.getElementById(entry.id);
        // A section that is not on the page shares the mark of the one before it.
        tops.push(el ? Math.round(el.getBoundingClientRect().top + y) : tops[i - 1]);
      });

      const next: Geometry = {
        tops,
        maxScroll: Math.max(0, document.documentElement.scrollHeight - window.innerHeight),
      };
      latest.current.viewport = window.innerHeight;
      if (!sameGeometry(next, latest.current.geometry)) {
        latest.current.geometry = next;
        setGeometry(next);
      }
      locate(y);
    };

    const schedule = () => {
      if (frame === 0) frame = requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener('resize', schedule);
    // Catches everything that changes the page height without a resize.
    const observer = new ResizeObserver(schedule);
    observer.observe(document.body);
    // Web fonts change line breaks, and with them every section's height.
    document.fonts?.ready.then(() => {
      if (live) schedule();
    });

    return () => {
      live = false;
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', schedule);
      observer.disconnect();
    };
  }, [locate]);

  useMotionValueEvent(scrollY, 'change', locate);

  return { tops: geometry.tops, maxScroll: geometry.maxScroll, active };
}

/**
 * Page scroll progress (0 to 1) for marks that ride along with the scroll:
 * the bar's progress line and the ruler's carriage. Damped by the FOLLOW
 * spring, or the raw position for visitors who ask for reduced motion. The
 * source is picked in an effect, so the markup is the same either way.
 */
export function useScrollFollow(): MotionValue<number> {
  const { scrollYProgress } = useScroll();
  const damped = useSpring(scrollYProgress, FOLLOW);
  const reduced = useRef(false);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      reduced.current = query.matches;
    };
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  return useTransform(() => {
    // Both are read on every pass so the result stays subscribed to both.
    const raw = scrollYProgress.get();
    const eased = damped.get();
    return reduced.current ? raw : eased;
  });
}

/** A click the page should handle itself (not "open in a new tab" and the like). */
export function isPlainClick(event: MouseEvent<HTMLElement>) {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
  );
}

/**
 * Click handler for links to the intro (`#top`).
 *
 * The hero is sticky, so for as long as it is stuck its rect says "already
 * at the top of the viewport" and an anchor jump to it goes nowhere. Scroll
 * to offset 0 instead. The href stays on the link for new-tab clicks.
 */
export function scrollToPageTop(event: MouseEvent<HTMLAnchorElement>) {
  if (!isPlainClick(event)) return;
  event.preventDefault();
  // Lenis handles anchor clicks from a listener on window and would aim at
  // the hero's rect; the click must not reach it.
  event.stopPropagation();
  scrollToTarget(0);
  if (window.location.hash) {
    const { pathname, search } = window.location;
    window.history.replaceState(window.history.state, '', `${pathname}${search}`);
  }
}
