'use client';

import { useId, useRef } from 'react';
import { r2, useScrollPhase } from './useScrollPhase';

/**
 * Fig. 4: a toothed ring passing a pickup, and the pulse train it produces.
 *
 * The trace is not decoration: it is high exactly while a tooth faces the
 * sensor, and it scrolls one period for every tooth that goes by, so the
 * newest sample at the right edge always matches the ring's position.
 */
const CENTRE = { x: 64, y: 80 };
const TEETH = 20;
const TIP = 42;
const ROOT = 36;
const PITCH = 360 / TEETH;

/** Where the trace is drawn, and the width of one pulse period in it. */
const SCOPE = { x: 140, y: 44, w: 88, h: 72, low: 100, high: 62 };
const PERIOD = 22;

/** Degrees the ring turns while the figure crosses the viewport. */
const SWEEP = 216;
const REST = 0.5;
const NSS = 'non-scaling-stroke';

const polar = (radius: number, deg: number) => {
  const rad = (deg * Math.PI) / 180;
  return `${r2(radius * Math.cos(rad))} ${r2(radius * Math.sin(rad))}`;
};

/** Ring outline about its own centre: each tooth spans half a pitch, centred on k × pitch. */
const RING = (() => {
  let d = '';
  for (let k = 0; k < TEETH; k++) {
    const from = (k - 0.25) * PITCH;
    const to = (k + 0.25) * PITCH;
    const next = (k + 0.75) * PITCH;
    d += `${k === 0 ? 'M' : 'L'}${polar(ROOT, from)}L${polar(TIP, from)}`;
    d += `A${TIP} ${TIP} 0 0 1 ${polar(TIP, to)}L${polar(ROOT, to)}`;
    d += `A${ROOT} ${ROOT} 0 0 1 ${polar(ROOT, next)}`;
  }
  return `${d}Z`;
})();

/**
 * Square wave for a ring at 0 degrees, drawn two periods wider than the
 * scope on each side. A tooth is centred on the sensor at 0 degrees, so the
 * right edge of the scope sits in the middle of a high.
 */
const WAVE = (() => {
  const right = SCOPE.x + SCOPE.w;
  let d = '';
  for (let n = -7; n <= 3; n++) {
    const rise = r2(right + (n - 0.25) * PERIOD);
    const fall = r2(right + (n + 0.25) * PERIOD);
    d += `${n === -7 ? `M${rise} ${SCOPE.low}` : `H${rise}`}V${SCOPE.high}H${fall}V${SCOPE.low}`;
  }
  return d;
})();

const BOLTS = [45, 135, 225, 315].map((deg) => polar(14, deg).split(' ').map(Number));

const angleAt = (phase: number) => phase * SWEEP;
/** Fraction of a tooth pitch the ring is past a tooth-centred position. */
const pitchFraction = (deg: number) => ((deg / PITCH) % 1 + 1) % 1;
const toothAtSensor = (deg: number) => {
  const f = pitchFraction(deg);
  return f < 0.25 || f >= 0.75;
};

export default function EncoderFigure({ className = '' }: { className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const ring = useRef<SVGGElement>(null);
  const wave = useRef<SVGPathElement>(null);
  const lamp = useRef<SVGRectElement>(null);
  const clipId = `scope-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  useScrollPhase(
    root,
    (phase) => {
      const deg = angleAt(phase);
      ring.current?.setAttribute('transform', `rotate(${r2(deg)})`);
      wave.current?.setAttribute('transform', `translate(${r2(-pitchFraction(deg) * PERIOD)} 0)`);
      lamp.current?.setAttribute('fill-opacity', toothAtSensor(deg) ? '1' : '0');
    },
    REST,
  );

  const deg0 = angleAt(REST);

  return (
    <div
      ref={root}
      role="img"
      aria-label="Drawing of a toothed encoder ring turning past a sensor. As you scroll, each passing tooth produces one pulse on the trace beside it."
      className={`relative aspect-[3/2] w-full ${className}`}
    >
      <svg viewBox="0 0 240 160" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <clipPath id={clipId}>
            <rect x={SCOPE.x + 1} y={SCOPE.y + 1} width={SCOPE.w - 2} height={SCOPE.h - 2} />
          </clipPath>
        </defs>

        {/* The ring, turning about its hub. One tooth is marked so the eye can follow it. */}
        <g transform={`translate(${CENTRE.x} ${CENTRE.y})`}>
          <g ref={ring} transform={`rotate(${r2(deg0)})`}>
            <path
              d={RING}
              className="fill-surface stroke-t1"
              strokeWidth={1.25}
              strokeLinejoin="round"
              vectorEffect={NSS}
            />
            <g className="fill-bg stroke-line-strong" strokeWidth={1}>
              <circle r={25} vectorEffect={NSS} />
              {BOLTS.map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r={2.6} vectorEffect={NSS} />
              ))}
              <circle r={6} vectorEffect={NSS} />
            </g>
            <circle
              cx={31}
              r={2.6}
              className="fill-signal stroke-t1"
              strokeWidth={1}
              vectorEffect={NSS}
            />
          </g>
        </g>

        {/* The pickup, its lamp (lit while a tooth is in front of it), and its lead. */}
        <g className="stroke-t1" strokeWidth={1.25}>
          <rect
            x={CENTRE.x + TIP + 3}
            y={CENTRE.y - 7}
            width={16}
            height={14}
            className="fill-bg"
            vectorEffect={NSS}
          />
          <rect
            ref={lamp}
            x={CENTRE.x + TIP + 8}
            y={CENTRE.y - 3}
            width={6}
            height={6}
            className="fill-t1"
            fillOpacity={toothAtSensor(deg0) ? 1 : 0}
            vectorEffect={NSS}
          />
        </g>
        <path
          d={`M${CENTRE.x + TIP + 19} ${CENTRE.y}H${SCOPE.x}`}
          className="fill-none stroke-line-strong"
          strokeWidth={1}
          vectorEffect={NSS}
        />

        {/* The trace. */}
        <g className="fill-none stroke-line-strong" strokeWidth={1}>
          <rect x={SCOPE.x} y={SCOPE.y} width={SCOPE.w} height={SCOPE.h} vectorEffect={NSS} />
          <path
            d={`M${SCOPE.x} ${CENTRE.y + 1}h${SCOPE.w}`}
            strokeDasharray="2 3"
            vectorEffect={NSS}
          />
        </g>
        <g clipPath={`url(#${clipId})`}>
          <path
            ref={wave}
            d={WAVE}
            transform={`translate(${r2(-pitchFraction(deg0) * PERIOD)} 0)`}
            className="fill-none stroke-t1"
            strokeWidth={2}
            strokeLinejoin="round"
            vectorEffect={NSS}
          />
        </g>
      </svg>
    </div>
  );
}
