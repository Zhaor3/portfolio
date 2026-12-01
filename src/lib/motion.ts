/**
 * Shared motion constants. Every animation on the site uses these so the
 * whole page moves with one character: fast, damped, nothing bouncy.
 *
 * Rules:
 *  - animate transform and opacity only
 *  - use `m.*` components (LazyMotion is strict), never `motion.*`
 *  - anything hidden before it animates in must carry `data-reveal`, so the
 *    <noscript> rule in layout.tsx can force it visible without JS
 */
import type { Transition } from 'framer-motion';

export const EASE_OUT = [0.16, 1, 0.3, 1] as const;
export const EASE_INOUT = [0.76, 0, 0.24, 1] as const;
export const EASE_IN = [0.7, 0, 0.84, 0] as const;

/** Durations in seconds. */
export const DUR = { state: 0.18, swap: 0.35, reveal: 0.7 } as const;

/** Spring for things that follow the scroll position (ruler carriage, progress). */
export const FOLLOW = { stiffness: 260, damping: 38, mass: 0.35 } as const;

/** Spring for small UI snaps (nav indicator, filter underline). */
export const SNAP: Transition = { type: 'spring', stiffness: 520, damping: 42, mass: 0.7 };

/** Standard viewport options for one-shot in-view reveals. */
export const IN_VIEW = { once: true, amount: 0.35 } as const;
