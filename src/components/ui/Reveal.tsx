'use client';

import { m } from 'framer-motion';
import type { ReactNode } from 'react';
import { IN_VIEW } from '@/lib/motion';

type RevealProps = {
  children: ReactNode;
  className?: string;
  /** Seconds. Use small steps (0.04–0.08) to stagger rows. */
  delay?: number;
  as?: 'div' | 'li' | 'section' | 'article' | 'p' | 'dl' | 'ul' | 'figure';
};

/**
 * "Power on": content appears by opacity alone, once, when it scrolls into
 * view. No movement, which keeps long text blocks calm.
 */
export default function Reveal({ children, className, delay = 0, as = 'div' }: RevealProps) {
  const Tag = m[as];
  return (
    <Tag
      data-reveal
      className={className}
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={IN_VIEW}
      transition={{ duration: 0.5, delay, ease: 'easeOut' }}
    >
      {children}
    </Tag>
  );
}
