'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { useMotionValueEvent, type MotionValue } from 'framer-motion';
import type { CarProfile as Profile } from '@/data/carProfiles';

/**
 * Every car is drawn on a sheet in millimetres. All sheets are the same
 * height (the tallest car plus room under the ground line for the wheelbase
 * dimension); each is as long as its car plus the clear ground behind it. A
 * bay laid out at that many millimetres therefore shows its car at the same
 * scale as every other bay, and with the same gap everywhere the space
 * between any two cars standing side by side is the same.
 */
export const CAR_SHEET = { top: -1560, height: 1800 } as const;
/** Clear ground behind each car, in mm. */
export const CAR_GAP = 900;

const NSS = 'non-scaling-stroke';
const SPOKES = 5;
/** Rim radius as a share of the tyre radius, for a car that does not give its own. */
const RIM = 0.62;
/** How far below the ground line the wheelbase dimension sits, in mm. */
const DIMENSION = { tick: [55, 165], line: 110 } as const;

type CarProfileProps = {
  profile: Profile;
  /**
   * How far the car has travelled to the left, in CSS px. The wheels turn by
   * exactly that distance, so they roll rather than spin.
   */
  roll: MotionValue<number>;
  /** Clear ground behind the car, in mm. The last car on a track needs none. */
  gap?: number;
  className?: string;
};

/** A side elevation of one car on its ground line, with the wheelbase marked. */
export default function CarProfile({
  profile,
  roll,
  gap = CAR_GAP,
  className = '',
}: CarProfileProps) {
  /** Length of the sheet, in mm. */
  const sheet = profile.length + gap;
  const svg = useRef<SVGSVGElement>(null);
  const front = useRef<SVGGElement>(null);
  const rear = useRef<SVGGElement>(null);
  const still = useRef(false);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      still.current = query.matches;
    };
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  const turn = (px: number) => {
    // The sheet's rendered width gives px per mm. Read when needed rather than
    // cached: the bays change width when the layout switches modes.
    const width = svg.current?.clientWidth ?? 0;
    if (still.current || width <= 0) return;
    const radius = (profile.wheelRadius * width) / sheet;
    // Rolling without slipping: angle = distance / radius. The car moves left,
    // so the wheels turn counter-clockwise, which is negative in SVG.
    const degrees = -((px / radius) * 180) / Math.PI;
    const transform = `rotate(${Math.round(degrees * 10) / 10})`;
    front.current?.setAttribute('transform', transform);
    rear.current?.setAttribute('transform', transform);
  };

  useMotionValueEvent(roll, 'change', turn);

  const rearAxle = profile.frontAxle + profile.wheelbase;
  const rim = profile.rimRadius ?? profile.wheelRadius * RIM;

  return (
    <svg
      ref={svg}
      viewBox={`0 ${CAR_SHEET.top} ${sheet} ${CAR_SHEET.height}`}
      aria-hidden
      // The nose sits exactly on the sheet's left edge; let its stroke show.
      className={`block h-auto w-full overflow-visible ${className}`}
    >
      {/* Ground line, across the whole bay so neighbouring cars share it. */}
      <path
        d={`M0 0H${sheet}`}
        className="fill-none stroke-line-strong"
        strokeWidth={1}
        vectorEffect={NSS}
      />

      {/* Mitred joins: the corners of these cars are meant to be crisp. */}
      <g strokeLinejoin="miter" strokeMiterlimit={3} strokeLinecap="round">
        <path d={profile.body} className="fill-surface stroke-t1" strokeWidth={1.25} vectorEffect={NSS} />
        {profile.extras?.map((d, i) => (
          <path key={i} d={d} className="fill-surface stroke-t1" strokeWidth={1.25} vectorEffect={NSS} />
        ))}
        {profile.glass.map((d, i) => (
          <path key={i} d={d} className="fill-bg stroke-t2" strokeWidth={1} vectorEffect={NSS} />
        ))}
        {profile.details.map((d, i) => (
          <path key={i} d={d} className="fill-none stroke-t3" strokeWidth={1} vectorEffect={NSS} />
        ))}
      </g>

      <Wheel x={profile.frontAxle} radius={profile.wheelRadius} rim={rim} turning={front} />
      <Wheel x={rearAxle} radius={profile.wheelRadius} rim={rim} turning={rear} />

      {/* Wheelbase, dimensioned between the axle centres. */}
      <path
        d={`M${profile.frontAxle} ${DIMENSION.tick[0]}V${DIMENSION.tick[1]}M${rearAxle} ${DIMENSION.tick[0]}V${DIMENSION.tick[1]}M${profile.frontAxle} ${DIMENSION.line}H${rearAxle}`}
        className="fill-none stroke-t3"
        strokeWidth={1}
        vectorEffect={NSS}
      />
    </svg>
  );
}

type WheelProps = { x: number; radius: number; rim: number; turning: RefObject<SVGGElement> };

function Wheel({ x, radius, rim, turning }: WheelProps) {
  let spokes = '';
  for (let k = 0; k < SPOKES; k++) {
    const a = (k / SPOKES) * Math.PI * 2 - Math.PI / 2;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    spokes += `M${(rim * 0.22 * cos).toFixed(1)} ${(rim * 0.22 * sin).toFixed(1)}L${(rim * cos).toFixed(1)} ${(rim * sin).toFixed(1)}`;
  }

  return (
    <g transform={`translate(${x} ${-radius})`}>
      <circle r={radius} className="fill-bg stroke-t1" strokeWidth={1.25} vectorEffect={NSS} />
      <g ref={turning} className="fill-none stroke-t2" strokeWidth={1}>
        <circle r={rim} vectorEffect={NSS} />
        <path d={spokes} vectorEffect={NSS} />
        <circle r={rim * 0.22} vectorEffect={NSS} />
      </g>
    </g>
  );
}
