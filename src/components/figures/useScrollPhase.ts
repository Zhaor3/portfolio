'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { useMotionValueEvent, useScroll, useSpring } from 'framer-motion';

/**
 * Drives a small technical drawing from the page scroll.
 *
 * `draw` is called with a phase from 0 (the figure is about to enter at the
 * bottom of the viewport) to 1 (it has just left at the top). The figures
 * write straight to SVG attributes, so nothing re-renders while scrolling.
 *
 * Each figure is rendered by React at `rest`, which is therefore what a
 * visitor without JS sees, and what is held for reduced motion.
 */
export function useScrollPhase(
  target: RefObject<HTMLElement>,
  draw: (phase: number) => void,
  rest: number,
) {
  const { scrollYProgress } = useScroll({ target, offset: ['start end', 'end start'] });
  // A little inertia, so the mechanism settles instead of stopping dead.
  const eased = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.6 });
  const still = useRef(false);
  const latest = useRef(draw);
  latest.current = draw;

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      still.current = query.matches;
      latest.current(query.matches ? rest : eased.get());
    };
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, [eased, rest]);

  useMotionValueEvent(eased, 'change', (phase) => {
    if (!still.current) latest.current(phase);
  });
}

/** Two decimals: short attributes, and identical on the server and in every browser. */
export const r2 = (n: number) => Math.round(n * 100) / 100;
