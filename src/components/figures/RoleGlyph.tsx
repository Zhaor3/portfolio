'use client';

import { useRef, type ComponentType, type ReactNode, type RefObject } from 'react';
import { r2, useScrollPhase } from './useScrollPhase';

/**
 * One small drawing per role in src/data/experience.ts, keyed by the role's
 * id. Each shows the thing that role was about, and each has one part that
 * moves with the scroll, like the larger figures in the About section.
 *
 * They are decorative: the entry's text says everything they show.
 */
const NSS = 'non-scaling-stroke';
const TAU = Math.PI * 2;
const REST = 0.5;

/** -1 … 1, a given number of times over the figure's pass through the viewport. */
const swing = (phase: number, cycles: number) => Math.sin(phase * cycles * TAU);

function Tile({ root, children }: { root: RefObject<HTMLDivElement>; children: ReactNode }) {
  return (
    <div ref={root} aria-hidden className="aspect-square w-full border border-line bg-surface p-1.5">
      <svg viewBox="0 0 64 64" className="block h-full w-full">
        {children}
      </svg>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Cable-driven two-jaw grasper: the jaws close on a part and open again.
 * ------------------------------------------------------------------ */
const PIVOT = { x: 30, y: 32 };
/** Jaw angle at which the gripping faces just touch the 5-unit part held 21 units out. */
const CLOSED = 6.8;
const jawAngle = (phase: number) => CLOSED + 17 * (0.5 - 0.5 * Math.cos(phase * 2 * TAU));

function Grasper() {
  const root = useRef<HTMLDivElement>(null);
  const upper = useRef<SVGPolygonElement>(null);
  const lower = useRef<SVGPolygonElement>(null);

  useScrollPhase(
    root,
    (phase) => {
      const a = r2(jawAngle(phase));
      upper.current?.setAttribute('transform', `rotate(${-a} ${PIVOT.x} ${PIVOT.y})`);
      lower.current?.setAttribute('transform', `rotate(${a} ${PIVOT.x} ${PIVOT.y})`);
    },
    REST,
  );

  const a = r2(jawAngle(REST));
  return (
    <Tile root={root}>
      {/* Shaft with the two drive cables running through it. */}
      <path d="M4 28.5H28M4 35.5H28" className="fill-none stroke-t1" strokeWidth={1.25} vectorEffect={NSS} />
      <path d="M4 31H28M4 33H28" className="fill-none stroke-line-strong" strokeWidth={1} vectorEffect={NSS} />
      <rect x={48.5} y={29.5} width={5} height={5} className="fill-signal stroke-t1" strokeWidth={1} vectorEffect={NSS} />
      <g className="fill-surface stroke-t1" strokeWidth={1.25} strokeLinejoin="round">
        <polygon
          ref={upper}
          points="30,27.5 46,27.5 57,31 57,32 30,32"
          transform={`rotate(${-a} ${PIVOT.x} ${PIVOT.y})`}
          vectorEffect={NSS}
        />
        <polygon
          ref={lower}
          points="30,36.5 46,36.5 57,33 57,32 30,32"
          transform={`rotate(${a} ${PIVOT.x} ${PIVOT.y})`}
          vectorEffect={NSS}
        />
      </g>
      <circle cx={PIVOT.x} cy={PIVOT.y} r={3} className="fill-bg stroke-t1" strokeWidth={1.25} vectorEffect={NSS} />
    </Tile>
  );
}

/* ------------------------------------------------------------------ *
 * Hollow-bore two-axis wrist: a gimbal ring that yaws, carrying a
 * platform that pitches, both seen face on (so each tilt foreshortens).
 * ------------------------------------------------------------------ */
const wristPose = (phase: number) => {
  const yaw = Math.cos((55 * swing(phase, 1.5) * Math.PI) / 180);
  const pitch = Math.cos((55 * Math.cos(phase * 1.5 * TAU) * Math.PI) / 180);
  return { yaw, pitch };
};

function Wrist() {
  const root = useRef<HTMLDivElement>(null);
  const ring = useRef<SVGEllipseElement>(null);
  const platform = useRef<SVGEllipseElement>(null);
  const bore = useRef<SVGEllipseElement>(null);
  const left = useRef<SVGCircleElement>(null);
  const right = useRef<SVGCircleElement>(null);

  useScrollPhase(
    root,
    (phase) => {
      const { yaw, pitch } = wristPose(phase);
      ring.current?.setAttribute('rx', String(r2(20 * yaw)));
      platform.current?.setAttribute('rx', String(r2(13 * yaw)));
      platform.current?.setAttribute('ry', String(r2(13 * pitch)));
      bore.current?.setAttribute('rx', String(r2(5 * yaw)));
      bore.current?.setAttribute('ry', String(r2(5 * pitch)));
      left.current?.setAttribute('cx', String(r2(32 - 20 * yaw)));
      right.current?.setAttribute('cx', String(r2(32 + 20 * yaw)));
    },
    REST,
  );

  const { yaw, pitch } = wristPose(REST);
  return (
    <Tile root={root}>
      <circle cx={32} cy={32} r={25} className="fill-none stroke-line-strong" strokeWidth={1} vectorEffect={NSS} />
      {/* Yaw bearings on the fixed frame. */}
      <g className="fill-bg stroke-t1" strokeWidth={1.25}>
        <rect x={29} y={4} width={6} height={6} vectorEffect={NSS} />
        <rect x={29} y={54} width={6} height={6} vectorEffect={NSS} />
      </g>
      <ellipse ref={ring} cx={32} cy={32} rx={r2(20 * yaw)} ry={20} className="fill-none stroke-t1" strokeWidth={1.25} vectorEffect={NSS} />
      <ellipse ref={platform} cx={32} cy={32} rx={r2(13 * yaw)} ry={r2(13 * pitch)} className="fill-surface stroke-t1" strokeWidth={1.25} vectorEffect={NSS} />
      {/* The bore the tendons pass through. */}
      <ellipse ref={bore} cx={32} cy={32} rx={r2(5 * yaw)} ry={r2(5 * pitch)} className="fill-bg stroke-t1" strokeWidth={1} vectorEffect={NSS} />
      {/* Pitch bearings ride on the yaw ring. */}
      <circle ref={left} cx={r2(32 - 20 * yaw)} cy={32} r={2.2} className="fill-signal stroke-t1" strokeWidth={1} vectorEffect={NSS} />
      <circle ref={right} cx={r2(32 + 20 * yaw)} cy={32} r={2.2} className="fill-bg stroke-t1" strokeWidth={1} vectorEffect={NSS} />
    </Tile>
  );
}

/* ------------------------------------------------------------------ *
 * Coolant manifold: one header feeding four branches, with the flow
 * marked by dashes that travel in the direction of the coolant.
 * ------------------------------------------------------------------ */
const BRANCHES = [16, 28, 40, 52];

function Manifold() {
  const root = useRef<HTMLDivElement>(null);
  const flow = useRef<SVGPathElement>(null);
  const slug = useRef<SVGCircleElement>(null);

  const slugX = (phase: number) => r2(9 + (((phase * 3) % 1) + 1) % 1 * 44);

  useScrollPhase(
    root,
    (phase) => {
      flow.current?.setAttribute('stroke-dashoffset', String(r2(-phase * 66)));
      slug.current?.setAttribute('cx', String(slugX(phase)));
    },
    REST,
  );

  return (
    <Tile root={root}>
      <g className="fill-surface stroke-t1" strokeWidth={1.25} strokeLinejoin="round">
        {BRANCHES.map((x) => (
          <path key={x} d={`M${x - 3} 24V56H${x + 3}V24`} vectorEffect={NSS} />
        ))}
        <path d="M2 16.5H8M2 21.5H8" vectorEffect={NSS} />
        <rect x={8} y={14} width={50} height={10} rx={2} vectorEffect={NSS} />
      </g>
      <path
        ref={flow}
        d={`M2 19H55${BRANCHES.map((x) => `M${x} 25V56`).join('')}`}
        className="fill-none stroke-line-strong"
        strokeWidth={1}
        strokeDasharray="2.5 3"
        strokeDashoffset={r2(-REST * 66)}
        vectorEffect={NSS}
      />
      <circle ref={slug} cx={slugX(REST)} cy={19} r={2.2} className="fill-signal stroke-t1" strokeWidth={1} vectorEffect={NSS} />
    </Tile>
  );
}

/* ------------------------------------------------------------------ *
 * Self-driving vehicle, seen from above: the front wheels steer toward
 * a target that moves from side to side.
 * ------------------------------------------------------------------ */
const FRONT = [
  { x: 15.5, y: 21 },
  { x: 48.5, y: 21 },
];
const REAR = [
  { x: 15.5, y: 46 },
  { x: 48.5, y: 46 },
];
const steer = (phase: number) => swing(phase, 1.5);
const course = (s: number) => `M32 12Q32 7 ${r2(32 + 16 * s)} 4.5`;

function Vehicle() {
  const root = useRef<HTMLDivElement>(null);
  const wheelL = useRef<SVGRectElement>(null);
  const wheelR = useRef<SVGRectElement>(null);
  const path = useRef<SVGPathElement>(null);
  const target = useRef<SVGCircleElement>(null);

  useScrollPhase(
    root,
    (phase) => {
      const s = steer(phase);
      const angle = r2(24 * s);
      wheelL.current?.setAttribute('transform', `rotate(${angle} ${FRONT[0].x} ${FRONT[0].y})`);
      wheelR.current?.setAttribute('transform', `rotate(${angle} ${FRONT[1].x} ${FRONT[1].y})`);
      path.current?.setAttribute('d', course(s));
      target.current?.setAttribute('cx', String(r2(32 + 16 * s)));
    },
    REST,
  );

  const s = steer(REST);
  const angle = r2(24 * s);
  const wheel = 'fill-bg stroke-t1';
  return (
    <Tile root={root}>
      <path d="M15.5 21H48.5M15.5 46H48.5" className="fill-none stroke-line-strong" strokeWidth={1} vectorEffect={NSS} />
      <path ref={path} d={course(s)} className="fill-none stroke-line-strong" strokeWidth={1} strokeDasharray="2 2.5" vectorEffect={NSS} />
      <g strokeWidth={1.25}>
        {REAR.map((w) => (
          <rect key={w.x} x={w.x - 3.5} y={w.y - 6.5} width={7} height={13} rx={1.5} className={wheel} vectorEffect={NSS} />
        ))}
        <rect ref={wheelL} x={FRONT[0].x - 3.5} y={FRONT[0].y - 6.5} width={7} height={13} rx={1.5} className={wheel} transform={`rotate(${angle} ${FRONT[0].x} ${FRONT[0].y})`} vectorEffect={NSS} />
        <rect ref={wheelR} x={FRONT[1].x - 3.5} y={FRONT[1].y - 6.5} width={7} height={13} rx={1.5} className={wheel} transform={`rotate(${angle} ${FRONT[1].x} ${FRONT[1].y})`} vectorEffect={NSS} />
        <rect x={23} y={12} width={18} height={44} rx={4} className="fill-surface stroke-t1" vectorEffect={NSS} />
        <path d="M23 31H41M27 31V44H37V31" className="fill-none stroke-line-strong" strokeWidth={1} vectorEffect={NSS} />
      </g>
      <circle ref={target} cx={r2(32 + 16 * s)} cy={4.5} r={2.2} className="fill-signal stroke-t1" strokeWidth={1} vectorEffect={NSS} />
    </Tile>
  );
}

/* ------------------------------------------------------------------ *
 * Auto shop: a ring spanner working a hex nut back and forth.
 * ------------------------------------------------------------------ */
const NUT = [0, 60, 120, 180, 240, 300]
  .map((deg) => `${r2(6 * Math.cos((deg * Math.PI) / 180))},${r2(6 * Math.sin((deg * Math.PI) / 180))}`)
  .join(' ');
const spannerAngle = (phase: number) => r2(-45 + 24 * swing(phase, 1.5));

function Spanner() {
  const root = useRef<HTMLDivElement>(null);
  const tool = useRef<SVGGElement>(null);

  useScrollPhase(
    root,
    (phase) => tool.current?.setAttribute('transform', `rotate(${spannerAngle(phase)})`),
    REST,
  );

  return (
    <Tile root={root}>
      <g transform="translate(40 24)">
        {/* The arc the handle sweeps through. */}
        <path d="M-12.4 31.6A34 34 0 0 1-31.6 12.4" className="fill-none stroke-line-strong" strokeWidth={1} strokeDasharray="2 2.5" vectorEffect={NSS} />
        <g ref={tool} transform={`rotate(${spannerAngle(REST)})`}>
          <g className="fill-surface stroke-t1" strokeWidth={1.25} strokeLinejoin="round">
            <path d="M-8 -3.2H-34a3.2 3.2 0 0 0 0 6.4H-8Z" vectorEffect={NSS} />
            <circle r={10.5} vectorEffect={NSS} />
          </g>
          <polygon points={NUT} className="fill-bg stroke-t1" strokeWidth={1.25} strokeLinejoin="round" vectorEffect={NSS} />
          <circle cx={-33} r={1.6} className="fill-signal stroke-t1" strokeWidth={1} vectorEffect={NSS} />
        </g>
      </g>
    </Tile>
  );
}

/* ------------------------------------------------------------------ *
 * Wheel hub: flange, four lug holes on their pitch circle, splined bore.
 * ------------------------------------------------------------------ */
const LUGS = [45, 135, 225, 315].map((deg) => ({
  x: r2(15 * Math.cos((deg * Math.PI) / 180)),
  y: r2(15 * Math.sin((deg * Math.PI) / 180)),
}));
const SPLINE = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * TAU;
  return `M${r2(7.5 * Math.cos(a))} ${r2(7.5 * Math.sin(a))}L${r2(10 * Math.cos(a))} ${r2(10 * Math.sin(a))}`;
}).join('');
const hubAngle = (phase: number) => r2(phase * 270);

function Hub() {
  const root = useRef<HTMLDivElement>(null);
  const hub = useRef<SVGGElement>(null);

  useScrollPhase(
    root,
    (phase) => hub.current?.setAttribute('transform', `rotate(${hubAngle(phase)})`),
    REST,
  );

  return (
    <Tile root={root}>
      {/* A fixed index mark, so the rotation has something to be read against. */}
      <path d="M32 3V8" className="fill-none stroke-t1" strokeWidth={1.25} vectorEffect={NSS} />
      <g transform="translate(32 32)">
        <g ref={hub} transform={`rotate(${hubAngle(REST)})`}>
          <circle r={23} className="fill-surface stroke-t1" strokeWidth={1.25} vectorEffect={NSS} />
          <circle r={15} className="fill-none stroke-line-strong" strokeWidth={1} strokeDasharray="2 2.5" vectorEffect={NSS} />
          <path d={SPLINE} className="fill-none stroke-line-strong" strokeWidth={1} vectorEffect={NSS} />
          <circle r={7.5} className="fill-bg stroke-t1" strokeWidth={1.25} vectorEffect={NSS} />
          {LUGS.map((lug, i) => (
            <circle
              key={i}
              cx={lug.x}
              cy={lug.y}
              r={3.4}
              className={i === 0 ? 'fill-signal stroke-t1' : 'fill-bg stroke-t1'}
              strokeWidth={1.25}
              vectorEffect={NSS}
            />
          ))}
        </g>
      </g>
    </Tile>
  );
}

const glyphs: Record<string, ComponentType> = {
  igmr: Grasper,
  stella: Wrist,
  tesla: Manifold,
  xal: Vehicle,
  rsas: Spanner,
  fsae: Hub,
};

/** The drawing for a role, or nothing if that role has none. */
export default function RoleGlyph({ id }: { id: string }) {
  const Glyph = glyphs[id];
  return Glyph ? <Glyph /> : null;
}
