'use client';

import { Fragment, useEffect, useRef, type CSSProperties, type PointerEvent } from 'react';
import { m, useAnimationFrame, useMotionValue, useScroll, useSpring } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { InspectorLink, type InspectorTarget } from '@/components/inspector/InspectorContext';
import { projects } from '@/data/projects';
import { CYCLO, CYCLO_RATIO, discPath, discPose, outputPoints, ringPins } from '@/lib/cycloid';

type CycloDriveProps = {
  /** Stop the frame loop, e.g. while the hero is covered by the next plate. */
  paused?: boolean;
  /** Classes for the outer figure (size, position). */
  className?: string;
  /** Drawing only: no readouts, caption or link. */
  compact?: boolean;
};

const TAU = Math.PI * 2;
const DEG = 180 / Math.PI;

/** Side of the square viewBox; every layer is this size, centred on the input axis. */
const SIZE = CYCLO.view * 2;
const VIEW_BOX = `${-CYCLO.view} ${-CYCLO.view} ${SIZE} ${SIZE}`;

/**
 * Input angle (rad) of the drawing at rest: what the server renders, where
 * the idle rotation starts from, and the pose it holds under reduced motion.
 */
const REST = 0.6;
/** Idle input speed, rad/s. */
const IDLE_SPEED = 0.26;
/** Pixels of page scroll per input revolution. */
const SCROLL_PER_TURN = 480;
/** Idle-speed multiplier while a mouse is over the drive. */
const HOVER_BOOST = 4;
/** Input angle after which the whole mechanism repeats: one output revolution. */
const CYCLE = TAU * CYCLO_RATIO;
/** Pointer moves closer to the axis than this (px) are too noisy to read an angle from. */
const DEAD_ZONE = 10;

/* Radii that belong to the drawing rather than to the mechanism's geometry. */
const RING = 104;
const SCALE = { from: 106, minor: 109, major: 113 } as const;
const SHAFT = 6;
const BEARING = 13;
const DIAL = 22;
const OUTPUT_MARK = 58;

const LOBES = CYCLO.pins - 1;
const SPEC = [`i = ${CYCLO_RATIO}:1`, `${CYCLO.pins} pins`, `${LOBES} lobes`] as const;
const TITLE = ['Fig. 1', 'Cycloidal drive'] as const;
const LABEL = `Animated drawing of a cycloidal reducer. The input shaft turns as you scroll; the output turns ${CYCLO_RATIO} times slower.`;

const GEARBOX: InspectorTarget = { kind: 'project', id: 'cycloidal-gearbox' };
const HAS_GEARBOX = projects.some((project) => project.id === GEARBOX.id);

/* Rounded so the server and every browser engine print identical attributes. */
const round = (n: number) => Math.round(n * 1000) / 1000;
const point = ({ x, y }: { x: number; y: number }) => ({ x: round(x), y: round(y) });

const DISC = discPath();
const PINS = ringPins().map(point);
const OUTPUTS = outputPoints().map(point);

/** Angular scale just outside the ring: a tick every 6°, a longer one every 30°. */
const SCALE_TICKS = (() => {
  let d = '';
  for (let deg = 0; deg < 360; deg += 6) {
    const cos = Math.cos(deg / DEG);
    const sin = Math.sin(deg / DEG);
    const to = deg % 30 === 0 ? SCALE.major : SCALE.minor;
    d += `M${(SCALE.from * cos).toFixed(2)} ${(SCALE.from * sin).toFixed(2)}`;
    d += `L${(to * cos).toFixed(2)} ${(to * sin).toFixed(2)}`;
  }
  return d;
})();

/** viewBox units → percent of the layer, so the offset scales with the figure. */
const percent = (units: number) => `${((units / SIZE) * 100).toFixed(3)}%`;

/** "0324.0" from 3240. */
const fixed = (tenths: number, digits: number) =>
  `${String(Math.floor(tenths / 10)).padStart(digits, '0')}.${tenths % 10}`;

/** Readout values, in tenths of a degree, for an input angle within one cycle. */
const inputTenths = (theta: number) => Math.round(theta * DEG * 10) % (3600 * CYCLO_RATIO);
const outputTenths = (theta: number) => Math.round((theta * DEG * 10) / CYCLO_RATIO) % 3600;

const formatInput = (tenths: number) => fixed(tenths, 4);
/* The output counter-rotates, so inside a cycle its angle is never positive. */
const formatOutput = (tenths: number) => `−${fixed(tenths, 3)}`;

const REST_POSE = discPose(REST);
const REST_STYLE = {
  x: percent(REST_POSE.x),
  y: percent(REST_POSE.y),
  disc: round(REST_POSE.rotation * DEG),
  input: round(REST * DEG),
} as const;

const ENTRANCE = { '--d': '0.25s' } as CSSProperties;
const LAYER = 'absolute inset-0 will-change-transform';
const NSS = 'non-scaling-stroke';

type Grip = { id: number; cx: number; cy: number; angle: number | null };

/** Facts joined by mid-dots. A narrow figure wraps between facts, never inside one. */
function Facts({ items }: { items: readonly string[] }) {
  return (
    <>
      {items.map((item, i) => (
        <Fragment key={item}>
          {i > 0 && ' · '}
          <span className="whitespace-nowrap">{item}</span>
        </Fragment>
      ))}
    </>
  );
}

/**
 * Fig. 1: a single-disc cycloidal reducer, drawn to scale and driven by the
 * page. Input angle = idle rotation + scroll position + whatever the visitor
 * has dragged; the disc and output follow from `discPose`, so the lobes stay
 * in contact with the ring pins at every angle.
 *
 * Four stacked layers of the same size, so each moving part is one
 * compositor transform about the figure's centre and nothing repaints.
 */
export default function CycloDrive({
  paused = false,
  className = '',
  compact = false,
}: CycloDriveProps) {
  const { scrollY } = useScroll();

  const discX = useMotionValue<string>(REST_STYLE.x);
  const discY = useMotionValue<string>(REST_STYLE.y);
  const discRotate = useMotionValue<number>(REST_STYLE.disc);
  const inputRotate = useMotionValue<number>(REST_STYLE.input);
  const boost = useSpring(1, { stiffness: 90, damping: 22 });

  const idle = useRef(0);
  const dragged = useRef(0);
  const drawn = useRef(REST);
  const still = useRef(false);
  const hovered = useRef(false);
  const grip = useRef<Grip | null>(null);

  const inputText = useRef<HTMLSpanElement>(null);
  const outputText = useRef<HTMLSpanElement>(null);
  const shown = useRef({ input: inputTenths(REST), output: outputTenths(REST) });

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      still.current = query.matches;
    };
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  useAnimationFrame((_, delta) => {
    if (paused || document.hidden) return;

    // Reduced motion: hold the rest pose; scroll and drag do not move it.
    let theta = REST;
    if (!still.current) {
      idle.current += IDLE_SPEED * boost.get() * (delta / 1000);
      theta += idle.current + (scrollY.get() / SCROLL_PER_TURN) * TAU + dragged.current;
      theta = ((theta % CYCLE) + CYCLE) % CYCLE;
    }
    if (theta === drawn.current) return;
    drawn.current = theta;

    const pose = discPose(theta);
    discX.set(percent(pose.x));
    discY.set(percent(pose.y));
    discRotate.set(pose.rotation * DEG);
    inputRotate.set(theta * DEG);

    // Readouts: written straight to the DOM, and only when a digit changes.
    const input = inputTenths(theta);
    if (inputText.current && input !== shown.current.input) {
      shown.current.input = input;
      inputText.current.textContent = formatInput(input);
    }
    const output = outputTenths(theta);
    if (outputText.current && output !== shown.current.output) {
      shown.current.output = output;
      outputText.current.textContent = formatOutput(output);
    }
  });

  const onPointerEnter = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch') return;
    hovered.current = true;
    if (!grip.current) boost.set(HOVER_BOOST);
  };

  const onPointerLeave = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch') return;
    hovered.current = false;
    if (!grip.current) boost.set(1);
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (still.current || grip.current) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const stage = event.currentTarget;
    const box = stage.getBoundingClientRect();
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    grip.current = {
      id: event.pointerId,
      cx,
      cy,
      angle: Math.atan2(event.clientY - cy, event.clientX - cx),
    };
    stage.setPointerCapture(event.pointerId);
    stage.dataset.dragging = 'true';
    // The hand has the shaft now; idle picks up again from standstill on release.
    boost.jump(0);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const held = grip.current;
    if (!held || held.id !== event.pointerId) return;
    const dx = event.clientX - held.cx;
    const dy = event.clientY - held.cy;
    if (dx * dx + dy * dy < DEAD_ZONE * DEAD_ZONE) {
      held.angle = null;
      return;
    }
    const angle = Math.atan2(dy, dx);
    if (held.angle !== null) {
      const step = angle - held.angle;
      // Shortest way round, so crossing ±180° does not spin the shaft backwards.
      dragged.current += step - TAU * Math.round(step / TAU);
    }
    held.angle = angle;
  };

  const release = (event: PointerEvent<HTMLDivElement>) => {
    if (grip.current?.id !== event.pointerId) return;
    grip.current = null;
    delete event.currentTarget.dataset.dragging;
    boost.set(hovered.current ? HOVER_BOOST : 1);
  };

  return (
    <figure data-reveal className={`intro-fade ${className}`} style={ENTRANCE}>
      <div
        role="img"
        aria-label={LABEL}
        className="relative aspect-square w-full touch-pan-y select-none motion-safe:cursor-grab motion-safe:data-[dragging=true]:cursor-grabbing"
        onPointerEnter={onPointerEnter}
        onPointerLeave={onPointerLeave}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
      >
        {/* 1. Housing: ring, pins, angular scale. Never moves. */}
        <svg viewBox={VIEW_BOX} className="absolute inset-0 h-full w-full">
          <g className="fill-none stroke-line-strong" strokeWidth={1}>
            <circle r={RING} vectorEffect={NSS} />
            <path d={SCALE_TICKS} vectorEffect={NSS} />
            {PINS.map((pin, i) => (
              <circle key={i} cx={pin.x} cy={pin.y} r={CYCLO.pinRadius} vectorEffect={NSS} />
            ))}
          </g>
        </svg>

        {/* 2. Disc: carried round by the eccentric, turning slowly the other way. */}
        <m.div className={LAYER} style={{ x: discX, y: discY, rotate: discRotate }}>
          <svg viewBox={VIEW_BOX} className="block h-full w-full">
            <path
              d={DISC}
              className="fill-surface stroke-t2"
              strokeWidth={1.25}
              strokeLinejoin="round"
              vectorEffect={NSS}
            />
            <g className="fill-bg stroke-line-strong" strokeWidth={1}>
              {OUTPUTS.map((hole, i) => (
                <circle
                  key={i}
                  cx={hole.x}
                  cy={hole.y}
                  r={CYCLO.rollerRadius + CYCLO.eccentricity}
                  vectorEffect={NSS}
                />
              ))}
              <circle r={BEARING} vectorEffect={NSS} />
            </g>
          </svg>
        </m.div>

        {/* 3. Output: rollers on the main axis, each rolling inside a disc hole. */}
        <m.div className={LAYER} style={{ rotate: discRotate }}>
          <svg viewBox={VIEW_BOX} className="block h-full w-full">
            <g className="fill-surface stroke-t2" strokeWidth={1}>
              {OUTPUTS.map((roller, i) => (
                <circle
                  key={i}
                  cx={roller.x}
                  cy={roller.y}
                  r={CYCLO.rollerRadius}
                  vectorEffect={NSS}
                />
              ))}
            </g>
            <circle cy={-OUTPUT_MARK} r={2.5} className="fill-signal" />
          </svg>
        </m.div>

        {/* 4. Input: shaft, eccentric and dial. The shaft is drawn here rather
            than on the housing so the disc's fill cannot cover it. */}
        <m.div className={LAYER} style={{ rotate: inputRotate }}>
          <svg viewBox={VIEW_BOX} className="block h-full w-full">
            <g className="stroke-line-strong" strokeWidth={1}>
              <circle r={DIAL} className="fill-none" vectorEffect={NSS} />
              <circle
                cx={CYCLO.eccentricity}
                r={BEARING}
                className="fill-surface stroke-t2"
                vectorEffect={NSS}
              />
              <circle r={SHAFT} className="fill-bg" vectorEffect={NSS} />
            </g>
            <rect x={DIAL - 4} y={-1} width={8} height={2} className="fill-signal" />
          </svg>
        </m.div>
      </div>

      {!compact && (
        <figcaption className="mt-4 hidden lg:block">
          <p aria-hidden className="t-data flex flex-wrap justify-between gap-x-5 gap-y-1 text-t3">
            <span className="flex gap-x-5 whitespace-nowrap">
              <span>
                IN <span ref={inputText}>{formatInput(inputTenths(REST))}</span>°
              </span>
              <span>
                OUT <span ref={outputText}>{formatOutput(outputTenths(REST))}</span>°
              </span>
            </span>
            <span>
              <Facts items={SPEC} />
            </span>
          </p>
          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2.5 border-t border-line pt-3">
            <p className="t-label text-t3">
              <Facts items={TITLE} />
              {/* Not true while the drawing is held still. */}
              <span className="motion-reduce:hidden">
                {' · '}
                <span className="whitespace-nowrap">input = your scroll</span>
              </span>
            </p>
            {HAS_GEARBOX && (
              <InspectorLink
                target={GEARBOX}
                className="link t-label relative inline-flex items-center gap-1.5 whitespace-nowrap text-t1 after:absolute after:inset-x-0 after:-inset-y-4"
              >
                From my gearbox project
                <ArrowUpRight aria-hidden className="h-3.5 w-3.5" strokeWidth={1.75} />
              </InspectorLink>
            )}
          </div>
        </figcaption>
      )}
    </figure>
  );
}
