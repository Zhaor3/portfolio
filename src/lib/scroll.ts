/**
 * One place that knows whether Lenis smooth scrolling is running.
 *
 * Lenis is only started for fine pointers without reduced motion (see
 * SmoothScroll.tsx). Everything on the page reads the real scroll position,
 * so these helpers must work identically when Lenis is absent.
 */
import type Lenis from 'lenis';

let lenis: Lenis | null = null;
let locks = 0;

export function setLenis(instance: Lenis | null) {
  lenis = instance;
  if (instance && locks > 0) instance.stop();
}

export function getLenis() {
  return lenis;
}

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** Scroll to an element, an element id, or a pixel offset. */
export function scrollToTarget(target: string | HTMLElement | number, immediate = false) {
  if (typeof window === 'undefined') return;
  const instant = immediate || prefersReducedMotion();

  if (lenis) {
    const resolved = typeof target === 'string' ? document.getElementById(target) : target;
    if (resolved === null) return;
    lenis.scrollTo(resolved, { immediate: instant, force: true });
    return;
  }

  const behavior: ScrollBehavior = instant ? 'auto' : 'smooth';
  if (typeof target === 'number') {
    window.scrollTo({ top: target, behavior });
    return;
  }
  const el = typeof target === 'string' ? document.getElementById(target) : target;
  el?.scrollIntoView({ behavior, block: 'start' });
}

/**
 * Freeze page scrolling while a dialog is open. Calls nest: the page
 * unlocks when every lock has been released. `scrollbar-gutter: stable` on
 * <html> keeps the layout from shifting.
 */
export function lockScroll() {
  locks += 1;
  if (locks > 1) return;
  lenis?.stop();
  document.documentElement.style.overflow = 'hidden';
}

export function unlockScroll() {
  if (locks === 0) return;
  locks -= 1;
  if (locks > 0) return;
  document.documentElement.style.overflow = '';
  lenis?.start();
}
