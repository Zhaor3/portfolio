'use client';

import { useId, useRef } from 'react';
import { r2, useScrollPhase } from './useScrollPhase';

/**
 * Fig. 3: a closed loop and its step response, before and after tuning.
 *
 * Both curves are the exact unit-step response of a second-order system,
 *   y(t) = 1 - e^(-ζωt) (cos ωd t + ζ/√(1-ζ²) sin ωd t),
 * at the same natural frequency: lightly damped (ζ = 0.18, about 56 %
 * overshoot) and well damped (ζ = 0.7, under 5 %). Scrolling sweeps time.
 */
const OMEGA = 2.2;
const UNTUNED = 0.18;
const TUNED = 0.7;

/** Plot area in viewBox units, and the time span it covers. */
const PLOT = { x0: 30, x1: 226, zero: 128, one: 72, span: 10 };

function response(zeta: number, t: number) {
  const damped = OMEGA * Math.sqrt(1 - zeta * zeta);
  return (
    1 -
    Math.exp(-zeta * OMEGA * t) *
      (Math.cos(damped * t) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(damped * t))
  );
}

const xAt = (t: number) => PLOT.x0 + (t / PLOT.span) * (PLOT.x1 - PLOT.x0);
const yAt = (value: number) => PLOT.zero - value * (PLOT.zero - PLOT.one);

function curve(zeta: number) {
  let d = '';
  for (let i = 0; i <= 200; i++) {
    const t = (i / 200) * PLOT.span;
    d += `${i === 0 ? 'M' : 'L'}${r2(xAt(t))} ${r2(yAt(response(zeta, t)))}`;
  }
  return d;
}

const UNTUNED_PATH = curve(UNTUNED);
const TUNED_PATH = curve(TUNED);

/** Time ticks along the axis, one per unit. */
const TICKS = Array.from({ length: PLOT.span + 1 }, (_, i) => `M${r2(xAt(i))} ${PLOT.zero}v3`).join(
  '',
);

/** The response plays out while the figure is in the middle of its pass. */
const timeAt = (phase: number) => Math.min(Math.max((phase - 0.22) / 0.46, 0), 1) * PLOT.span;
const REST = 0.6;
const NSS = 'non-scaling-stroke';

export default function StepFigure({ className = '' }: { className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const reveal = useRef<SVGRectElement>(null);
  const cursor = useRef<SVGLineElement>(null);
  const dotTuned = useRef<SVGCircleElement>(null);
  const dotUntuned = useRef<SVGCircleElement>(null);
  const clipId = `step-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  useScrollPhase(
    root,
    (phase) => {
      const t = timeAt(phase);
      const x = String(r2(xAt(t)));
      reveal.current?.setAttribute('width', x);
      cursor.current?.setAttribute('x1', x);
      cursor.current?.setAttribute('x2', x);
      dotTuned.current?.setAttribute('cx', x);
      dotTuned.current?.setAttribute('cy', String(r2(yAt(response(TUNED, t)))));
      dotUntuned.current?.setAttribute('cx', x);
      dotUntuned.current?.setAttribute('cy', String(r2(yAt(response(UNTUNED, t)))));
    },
    REST,
  );

  const t0 = timeAt(REST);
  const x0 = r2(xAt(t0));

  return (
    <div
      ref={root}
      role="img"
      aria-label="Drawing of a feedback loop and its step response. As you scroll, an untuned response overshoots and rings while the tuned one settles on the target."
      className={`relative aspect-[3/2] w-full ${className}`}
    >
      <svg viewBox="0 0 240 160" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <clipPath id={clipId}>
            <rect ref={reveal} x={0} y={0} width={x0} height={160} />
          </clipPath>
        </defs>

        {/* Axes, time ticks, and the step being asked for. */}
        <g className="fill-none stroke-line-strong" strokeWidth={1}>
          <path d={`M${PLOT.x0} 34V${PLOT.zero}H${PLOT.x1}`} vectorEffect={NSS} />
          <path d={TICKS} vectorEffect={NSS} />
          <path
            d={`M${PLOT.x0 - 3} ${PLOT.one}H${PLOT.x1}`}
            strokeDasharray="2 3"
            vectorEffect={NSS}
          />
        </g>

        {/* The loop itself: sum, controller, plant, feedback. */}
        <g className="fill-none stroke-line-strong" strokeWidth={1}>
          <path d="M126 28h9M145 28h8M171 28h8M197 28h28M213 28v18h-73v-13" vectorEffect={NSS} />
          <path d="M222 25l4 3-4 3" vectorEffect={NSS} />
          <circle cx={140} cy={28} r={5} vectorEffect={NSS} />
          <rect x={153} y={20} width={18} height={16} vectorEffect={NSS} />
          <rect x={179} y={20} width={18} height={16} vectorEffect={NSS} />
        </g>
        <g
          className="fill-t3"
          fontSize={8}
          textAnchor="middle"
          style={{ fontFamily: 'var(--font-mono), monospace' }}
        >
          <text x={162} y={31}>
            K
          </text>
          <text x={188} y={31}>
            G
          </text>
        </g>

        {/* The two responses, uncovered from the left as time advances. */}
        <g clipPath={`url(#${clipId})`} className="fill-none" strokeLinejoin="round">
          <path
            d={UNTUNED_PATH}
            className="stroke-line-strong"
            strokeWidth={1.25}
            vectorEffect={NSS}
          />
          <path d={TUNED_PATH} className="stroke-t1" strokeWidth={2} vectorEffect={NSS} />
        </g>

        <line
          ref={cursor}
          x1={x0}
          x2={x0}
          y1={54}
          y2={PLOT.zero}
          className="stroke-line"
          strokeWidth={1}
          vectorEffect={NSS}
        />
        <circle
          ref={dotUntuned}
          cx={x0}
          cy={r2(yAt(response(UNTUNED, t0)))}
          r={2.6}
          className="fill-bg stroke-line-strong"
          strokeWidth={1.25}
          vectorEffect={NSS}
        />
        <circle
          ref={dotTuned}
          cx={x0}
          cy={r2(yAt(response(TUNED, t0)))}
          r={3.6}
          className="fill-signal stroke-t1"
          strokeWidth={1.25}
          vectorEffect={NSS}
        />
      </svg>
    </div>
  );
}
