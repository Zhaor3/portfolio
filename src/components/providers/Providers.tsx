'use client';

import { LazyMotion, MotionConfig, domAnimation } from 'framer-motion';
import type { ReactNode } from 'react';
import { InspectorProvider } from '@/components/inspector/InspectorContext';
import SmoothScroll from './SmoothScroll';

/**
 * App-wide client providers.
 *
 * - LazyMotion (strict): ships only the DOM animation features. Use `m.*`
 *   components everywhere; `motion.*` throws under strict mode.
 * - MotionConfig reducedMotion="user": transform animations are skipped for
 *   people who ask for reduced motion; opacity changes still run.
 */
export default function Providers({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <InspectorProvider>
          <SmoothScroll />
          {children}
        </InspectorProvider>
      </MotionConfig>
    </LazyMotion>
  );
}
