'use client';

import { useRef } from 'react';
import { m, useScroll, useSpring, useTransform } from 'framer-motion';

type SeamProps = {
  /** Two-digit section index, e.g. "02". */
  index: string;
  label: string;
  /** A real fact about the section, computed from data. */
  datum?: string;
  className?: string;
};

/**
 * The opening edge of every section: a mono label on the left, a real
 * fact on the right, and a graduated scale bar that is uncovered left to
 * right as the section scrolls into view (and covered again on the way back).
 */
export default function Seam({ index, label, datum, className = '' }: SeamProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.96', 'start 0.6'] });
  const smooth = useSpring(scrollYProgress, { stiffness: 220, damping: 34, mass: 0.6 });
  const cover = useTransform(smooth, [0, 1], ['0%', '101%']);

  return (
    <div ref={ref} className={className}>
      <div className="flex min-h-12 items-center justify-between gap-6">
        <p className="t-label text-t1">
          <span className="text-t3">{index}</span>
          <span className="mx-2 text-t3" aria-hidden>
            /
          </span>
          {label}
        </p>
        {datum && <p className="t-label text-right text-t3">{datum}</p>}
      </div>
      <div className="relative h-[7px] overflow-hidden" aria-hidden>
        {/* Baseline + minor ticks every 8px + major ticks every 80px. */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: [
              'linear-gradient(var(--line-strong), var(--line-strong))',
              'repeating-linear-gradient(90deg, var(--line-strong) 0 1px, transparent 1px 80px)',
              'repeating-linear-gradient(90deg, var(--line) 0 1px, transparent 1px 8px)',
            ].join(','),
            backgroundSize: '100% 1px, 100% 7px, 100% 4px',
            backgroundPosition: '0 0, 0 0, 0 0',
            backgroundRepeat: 'no-repeat',
          }}
        />
        {/* Hidden by CSS under reduced motion, so the bar is simply there. */}
        <m.div className="absolute inset-0 bg-bg motion-reduce:hidden" style={{ x: cover }} />
      </div>
    </div>
  );
}
