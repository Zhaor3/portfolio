'use client';

import { useRef } from 'react';
import { r2, useScrollPhase } from './useScrollPhase';

/**
 * Fig. 2: a four-bar crank-rocker with a tracer point on its coupler.
 *
 * The link lengths satisfy Grashof's condition with the crank as the
 * shortest link (26 + 90 <= 84 + 48), so the crank turns fully while the
 * rocker swings through about 66 degrees. Every pose is solved from the
 * crank angle; nothing here is keyframed.
 */
const O2 = { x: 83, y: 120 };
const O4 = { x: 173, y: 120 };
const CRANK = 26;
const COUPLER = 84;
const ROCKER = 48;
/** The tracer sits halfway along the coupler, this far off its line. */
const TRACER = { along: 0.5, off: 36 };

/** Crank turns made while the figure crosses the viewport. */
const TURNS = 1.25;
const START = 0.4;
const REST = 0.5;

type Point = { x: number; y: number };

function solve(theta: number): { a: Point; b: Point; p: Point } {
  // SVG y points down, so a positive angle is drawn counter-clockwise.
  const a = { x: O2.x + CRANK * Math.cos(theta), y: O2.y - CRANK * Math.sin(theta) };
  const dx = O4.x - a.x;
  const dy = O4.y - a.y;
  const dist = Math.hypot(dx, dy);
  // Triangle A-B-O4: two sides are the coupler and the rocker.
  const alpha = Math.acos(
    (COUPLER * COUPLER + dist * dist - ROCKER * ROCKER) / (2 * COUPLER * dist),
  );
  const heading = Math.atan2(dy, dx) - alpha; // the assembly with B above the ground line
  const ux = Math.cos(heading);
  const uy = Math.sin(heading);
  const b = { x: a.x + COUPLER * ux, y: a.y + COUPLER * uy };
  const p = {
    x: a.x + TRACER.along * COUPLER * ux + TRACER.off * uy,
    y: a.y + TRACER.along * COUPLER * uy - TRACER.off * ux,
  };
  return { a, b, p };
}

const thetaAt = (phase: number) => START + phase * TURNS * Math.PI * 2;
const points = (...list: Point[]) => list.map((q) => `${r2(q.x)},${r2(q.y)}`).join(' ');

/** The closed curve the tracer follows over one crank revolution. */
const TRACE = (() => {
  let d = '';
  for (let i = 0; i < 120; i++) {
    const { p } = solve((i / 120) * Math.PI * 2);
    d += `${i === 0 ? 'M' : 'L'}${r2(p.x)} ${r2(p.y)}`;
  }
  return `${d}Z`;
})();

const AT_REST = solve(thetaAt(REST));
const NSS = 'non-scaling-stroke';

/** A fixed pivot: a small triangular foot on a hatched base. */
function Ground({ at }: { at: Point }) {
  const base = at.y + 11;
  return (
    <g className="fill-none stroke-line-strong" strokeWidth={1}>
      <path
        d={`M${at.x} ${at.y}L${at.x - 8} ${base}H${at.x + 8}Z`}
        vectorEffect={NSS}
        strokeLinejoin="round"
      />
      <path
        d={[-8, -3, 2, 7].map((o) => `M${at.x + o} ${base}l-4 5`).join('')}
        vectorEffect={NSS}
      />
    </g>
  );
}

export default function LinkageFigure({ className = '' }: { className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const crank = useRef<SVGLineElement>(null);
  const rocker = useRef<SVGLineElement>(null);
  const coupler = useRef<SVGPolygonElement>(null);
  const jointA = useRef<SVGCircleElement>(null);
  const jointB = useRef<SVGCircleElement>(null);
  const tracer = useRef<SVGCircleElement>(null);

  useScrollPhase(
    root,
    (phase) => {
      const { a, b, p } = solve(thetaAt(phase));
      crank.current?.setAttribute('x2', String(r2(a.x)));
      crank.current?.setAttribute('y2', String(r2(a.y)));
      rocker.current?.setAttribute('x2', String(r2(b.x)));
      rocker.current?.setAttribute('y2', String(r2(b.y)));
      coupler.current?.setAttribute('points', points(a, b, p));
      jointA.current?.setAttribute('cx', String(r2(a.x)));
      jointA.current?.setAttribute('cy', String(r2(a.y)));
      jointB.current?.setAttribute('cx', String(r2(b.x)));
      jointB.current?.setAttribute('cy', String(r2(b.y)));
      tracer.current?.setAttribute('cx', String(r2(p.x)));
      tracer.current?.setAttribute('cy', String(r2(p.y)));
    },
    REST,
  );

  const { a, b, p } = AT_REST;

  return (
    <div
      ref={root}
      role="img"
      aria-label="Drawing of a four-bar linkage. As you scroll, the crank turns, the rocker swings, and a point on the coupler traces a closed curve."
      className={`relative aspect-[3/2] w-full ${className}`}
    >
      <svg viewBox="0 0 240 160" className="absolute inset-0 h-full w-full" aria-hidden>
        {/* Static: the paths the moving points are confined to. */}
        <g className="fill-none stroke-line-strong" strokeWidth={1} strokeDasharray="2 3">
          <circle cx={O2.x} cy={O2.y} r={CRANK} vectorEffect={NSS} />
          <path d={TRACE} vectorEffect={NSS} />
        </g>
        <Ground at={O2} />
        <Ground at={O4} />

        {/* Moving: coupler plate, then the two grounded links, then the joints. */}
        <polygon
          ref={coupler}
          points={points(a, b, p)}
          className="fill-surface stroke-t1"
          strokeWidth={1.25}
          strokeLinejoin="round"
          vectorEffect={NSS}
        />
        <g className="stroke-t1" strokeWidth={2} strokeLinecap="round">
          <line ref={crank} x1={O2.x} y1={O2.y} x2={r2(a.x)} y2={r2(a.y)} vectorEffect={NSS} />
          <line ref={rocker} x1={O4.x} y1={O4.y} x2={r2(b.x)} y2={r2(b.y)} vectorEffect={NSS} />
        </g>
        <g className="fill-bg stroke-t1" strokeWidth={1.25}>
          <circle cx={O2.x} cy={O2.y} r={3.2} vectorEffect={NSS} />
          <circle cx={O4.x} cy={O4.y} r={3.2} vectorEffect={NSS} />
          <circle ref={jointA} cx={r2(a.x)} cy={r2(a.y)} r={3.2} vectorEffect={NSS} />
          <circle ref={jointB} cx={r2(b.x)} cy={r2(b.y)} r={3.2} vectorEffect={NSS} />
        </g>
        <circle
          ref={tracer}
          cx={r2(p.x)}
          cy={r2(p.y)}
          r={3.6}
          className="fill-signal stroke-t1"
          strokeWidth={1.25}
          vectorEffect={NSS}
        />
      </svg>
    </div>
  );
}
