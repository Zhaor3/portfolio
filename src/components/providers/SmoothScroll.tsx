'use client';

import { useEffect } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { setLenis } from '@/lib/scroll';

/**
 * Starts Lenis smooth scrolling for mouse / trackpad users who have not
 * asked for reduced motion. Touch devices keep native scrolling.
 *
 * Renders nothing: it must never wrap or re-parent the page, so turning it
 * on or off cannot remount anything. Lenis moves the real scroll position,
 * so `position: sticky`, framer-motion's `useScroll`, and anchor links all
 * behave the same with or without it.
 */
export default function SmoothScroll() {
  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let instance: Lenis | null = null;

    const sync = () => {
      const want = fine.matches && !reduced.matches;
      if (want && !instance) {
        instance = new Lenis({
          autoRaf: true,
          lerp: 0.11,
          // In-page links scroll smoothly and honour scroll-margin-top.
          anchors: true,
          stopInertiaOnNavigate: true,
        });
        setLenis(instance);
      } else if (!want && instance) {
        instance.destroy();
        instance = null;
        setLenis(null);
      }
    };

    sync();
    fine.addEventListener('change', sync);
    reduced.addEventListener('change', sync);
    return () => {
      fine.removeEventListener('change', sync);
      reduced.removeEventListener('change', sync);
      instance?.destroy();
      setLenis(null);
    };
  }, []);

  return null;
}
