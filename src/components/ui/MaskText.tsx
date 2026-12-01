'use client';

import { m } from 'framer-motion';
import { EASE_OUT, IN_VIEW } from '@/lib/motion';

type MaskTextProps = {
  /** One entry per line. Lines are hand-broken, never auto-wrapped mid-reveal. */
  lines: readonly string[];
  as?: 'h1' | 'h2' | 'h3' | 'p';
  className?: string;
  id?: string;
  delay?: number;
};

const container = {
  hidden: {},
  shown: (delay: number) => ({
    transition: { staggerChildren: 0.07, delayChildren: delay },
  }),
};

const line = {
  hidden: { y: '105%' },
  shown: { y: '0%', transition: { duration: 0.8, ease: EASE_OUT } },
};

/**
 * Display text that rises line by line through a mask the first time it
 * scrolls into view.
 *
 * The in-view trigger sits on the outer element on purpose: the inner spans
 * start fully clipped by their masks, and a clipped element never reports
 * as intersecting.
 */
export default function MaskText({
  lines,
  as = 'h2',
  className = '',
  id,
  delay = 0,
}: MaskTextProps) {
  const Tag = m[as];
  return (
    <Tag
      id={id}
      className={className}
      variants={container}
      custom={delay}
      initial="hidden"
      whileInView="shown"
      viewport={IN_VIEW}
    >
      {lines.map((text, i) => (
        <span key={i} className="mask-line">
          <m.span data-reveal className="block" variants={line}>
            {text}
          </m.span>
          {/* Keep words separate for screen readers and copy/paste. */}
          {i < lines.length - 1 ? ' ' : null}
        </span>
      ))}
    </Tag>
  );
}
