'use client';

import type { CSSProperties, ReactNode } from 'react';
import { m } from 'framer-motion';
import { formatMonth, timeScale, type YearMonth } from '@/lib/dates';
import { EASE_OUT } from '@/lib/motion';

/**
 * Building blocks for the experience / education time axis: a header with
 * the year labels, full-height guides, and the lane that tops every entry.
 * All three take the same scale, and all three sit in a `.shell`, so a
 * fraction of the scale is the same x position in each of them.
 */
export type Scale = ReturnType<typeof timeScale>;

const hundredths = (fraction: number) => +(fraction * 100).toFixed(3);

/** A fraction (0–1) of the axis as a CSS percentage. */
export const pct = (fraction: number) => `${hundredths(fraction)}%`;

/**
 * The same fraction as a length. Every lane is a size container, so 1cqw is
 * 1% of the axis in any property, including the vertical ones, where a
 * percentage would be a share of the lane's height.
 */
const cqw = (fraction: number) => `${hundredths(fraction)}cqw`;

/**
 * Fraction of the right edge of a month. Months are whole units, so a bar
 * that runs "to now" ends here, and this is where the NOW line is drawn.
 */
export function monthEnd(scale: Scale, ym: YearMonth): number {
  const { left, width } = scale.bar(ym, ym);
  return left + width;
}

/** Keeps a 1px line inside the axis when its position is the far right edge. */
const lineLeft = (fraction: number) => `min(${pct(fraction)}, calc(100% - 1px))`;

type AxisProps = { scale: Scale; now: YearMonth };

/**
 * Two tiers, so nothing can collide whatever the date is: year labels on
 * top, the NOW flag below them, sitting on the line it belongs to.
 * Decorative: the caller hides it from assistive technology.
 */
export function AxisHeader({ scale, now }: AxisProps) {
  const nowAt = monthEnd(scale, now);
  // The flag hangs towards whichever side has more room.
  const flag: CSSProperties =
    nowAt > 0.5
      ? { right: `max(0px, calc(${pct(1 - nowAt)} - 1px))` }
      : { left: pct(nowAt) };

  return (
    <div className="shell">
      <div className="relative h-10 border-b border-line-strong">
        {scale.years().map(({ year, at }, i) => (
          <span
            key={year}
            className="absolute inset-y-0 border-l border-line"
            style={{ left: pct(at) }}
          >
            <span
              className={`t-data absolute top-0.5 text-t3 ${at > 0.94 ? 'right-1.5' : 'left-1.5'} ${
                // Every other year on phones, where the labels would crowd.
                i % 2 === 1 ? 'hidden sm:block' : ''
              }`}
            >
              ’{String(year).slice(-2)}
            </span>
          </span>
        ))}
        <span
          className="t-label absolute bottom-0 flex h-[1.125rem] items-center whitespace-nowrap bg-t1 px-1.5 text-bg"
          style={flag}
        >
          Now · {formatMonth(now)}
        </span>
      </div>
    </div>
  );
}

/**
 * Year gridlines and the NOW line. Fills its (positioned) parent; the entry
 * text is drawn on opaque blocks above it, so the lines show in the lane
 * bands and pass behind the copy instead of through it.
 */
export function AxisGuides({ scale, now }: AxisProps) {
  return (
    <div className="shell absolute inset-0">
      <div className="relative h-full">
        {scale.years().map(({ year, at }) => (
          <span
            key={year}
            className="absolute inset-y-0 w-px bg-line"
            style={{ left: lineLeft(at) }}
          />
        ))}
        <span
          className="absolute inset-y-0 w-px bg-t1"
          style={{ left: lineLeft(monthEnd(scale, now)) }}
        />
      </div>
    </div>
  );
}

export type LaneSegment = {
  /** Fractions of the axis, from `scale.bar()`. */
  left: number;
  width: number;
  /** solid: happened. outline: expected. dashed: open. */
  kind: 'solid' | 'outline' | 'dashed';
  /** Signal square on the end of the bar: still running. */
  cap?: boolean;
};

export type LaneLabel = {
  /** One line of mono text: a duration, or the open slot's label. */
  node: ReactNode;
  /**
   * Width of that text as a CSS length in the label's own font, e.g. "9ch".
   * The label is placed with it, without measuring anything in the browser.
   */
  width: string;
  /** Type classes. They set the font that `width` is expressed in. */
  className: string;
};

type LaneProps = {
  /** In time order; they share the lane's single label. */
  segments: LaneSegment[];
  label?: LaneLabel;
  /** Signal square at the start of the first segment. */
  marker?: boolean;
  /** Position of the NOW line. A label is never set across it. */
  now?: number;
};

const SEGMENT = {
  solid: 'bg-t1',
  outline: 'border border-t1',
  dashed: 'border border-dashed border-t1',
} as const;

const LABEL_GAP = '0.375rem';
/** Horizontal padding of the label box, both sides (px-1.5). */
const LABEL_PAD = '0.75rem';
/**
 * A label that does not fit after its bar goes before it, if the bar starts
 * at least this far into the axis (room for the longest duration on a
 * phone). Otherwise it sits above the end of the bar.
 */
const LABEL_ROOM = 0.28;

/**
 * How far a label that sits above its bar is lifted off the baseline. The
 * label's `bottom-[…]` class in <Lane> repeats this value as the fallback.
 */
const LABEL_RAISED = '0.5625rem';

/**
 * Where the label goes: after the bar when there is room for it before the
 * next obstacle (the NOW line, or the right edge), otherwise the fallback.
 *
 * The room is only known in the browser, so the choice is made in CSS:
 * `clamp(fallback, fallback + room × 9999, after)` is `after` when the room
 * is positive and `fallback` when it is negative. Nothing is measured, so
 * the server render is already right and stays right at any width.
 */
function placeLabel(left: number, right: number, width: string, obstacle: number): CSSProperties {
  const box = `(${width} + ${LABEL_PAD})`;
  const after = `${pct(right)} + ${LABEL_GAP}`;
  const room = `(${pct(obstacle - right)} - ${LABEL_GAP} - ${box})`;

  if (left >= LABEL_ROOM) {
    const before = `${pct(left)} - ${LABEL_GAP} - ${box}`;
    return { left: `clamp(${before}, ${before} + ${room} * 9999, ${after})`, bottom: '1px' };
  }

  // Above the end of the bar. The lift needs the same room in `bottom`, hence
  // cqw. A browser without cqw drops that declaration and the label stays
  // lifted, which is clear of the bar wherever `left` has put it.
  const above = `${pct(right)} - ${box}`;
  const roomAsLength = `(${cqw(obstacle - right)} - ${LABEL_GAP} - ${box})`;
  return {
    left: `clamp(${above}, ${above} + ${room} * 9999, ${after})`,
    bottom: `clamp(1px, 1px - ${roomAsLength} * 9999, ${LABEL_RAISED})`,
  };
}

// Later than the usual reveal: the whole lane has to be clear of the bottom
// edge, so the bar is seen growing rather than arriving already drawn.
const LANE_VIEW = { once: true, amount: 1, margin: '0px 0px -8% 0px' } as const;

const grow = {
  idle: { scaleX: 0 },
  drawn: (order: number) => ({
    scaleX: 1,
    transition: { duration: 0.9, ease: EASE_OUT, delay: order * 0.45 },
  }),
};

/**
 * An entry's top rule drawn as a time lane: a full-width baseline with a
 * bar at the entry's real dates, which grows in once from its start date.
 *
 * The in-view trigger is on the lane, not the bars: a bar scaled to zero
 * width has no area to intersect with.
 */
export function Lane({ segments, label, marker = false, now }: LaneProps) {
  const first = segments[0];
  const last = segments[segments.length - 1];
  if (!first || !last) return null;

  const left = first.left;
  const right = last.left + last.width;
  // A bar that ends on the NOW line has its label on the far side of it.
  const obstacle = now !== undefined && now > right + 1e-6 ? now : 1;

  return (
    <m.div
      className="relative h-7 [container-type:inline-size]"
      initial="idle"
      whileInView="drawn"
      viewport={LANE_VIEW}
    >
      <span aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-line-strong" />

      {segments.map((segment, i) => (
        <m.span
          key={i}
          aria-hidden
          data-reveal
          className={`absolute bottom-0 h-1.5 min-w-[6px] origin-left motion-reduce:!transform-none ${SEGMENT[segment.kind]}`}
          style={{ left: pct(segment.left), width: pct(segment.width) }}
          variants={grow}
          custom={i}
        >
          {segment.cap && <span className="absolute inset-y-0 right-0 w-1.5 bg-signal" />}
        </m.span>
      ))}

      {marker && (
        // Outlined, because the signal fill alone has no edge on a light plate.
        <span
          aria-hidden
          className="absolute bottom-0 h-2 w-2 border border-t1 bg-signal"
          style={{ left: pct(left) }}
        />
      )}

      {label && (
        // Opaque, so a guide that runs behind the label does not strike it through.
        <span
          className={`absolute bottom-[0.5625rem] whitespace-nowrap bg-bg px-1.5 ${label.className}`}
          style={placeLabel(left, right, label.width, obstacle)}
        >
          {label.node}
        </span>
      )}
    </m.div>
  );
}
