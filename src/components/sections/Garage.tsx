'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type UIEvent,
} from 'react';
import {
  m,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import CarProfile, { CAR_GAP } from '@/components/figures/CarProfile';
import { InspectorLink } from '@/components/inspector/InspectorContext';
import Frame from '@/components/ui/Frame';
import MaskText from '@/components/ui/MaskText';
import Reveal from '@/components/ui/Reveal';
import Seam from '@/components/ui/Seam';
import { carProfile, type CarProfile as Profile } from '@/data/carProfiles';
import { section } from '@/data/sections';
import { vehicles, type Vehicle } from '@/data/vehicles';
import { scrollToTarget } from '@/lib/scroll';

/**
 * The pinned track needs a wide window, enough height for a card under the
 * header, and permission to move. Everything else gets the native strip.
 */
const PIN_QUERY =
  '(min-width: 1024px) and (min-height: 720px) and (prefers-reduced-motion: no-preference)';

/** A car without a drawing still needs a bay: give it an average car's length, in mm. */
const FALLBACK_LENGTH = 4300;
const lengths = vehicles.map((vehicle) => carProfile(vehicle.id)?.length ?? FALLBACK_LENGTH);
const LONGEST_BAY = Math.max(...lengths) + CAR_GAP;

/**
 * Lengths both layouts share, set once on the section.
 *
 *  --gutter    left edge of `.shell`, for rows that span the full width
 *  --mm-pin    one millimetre of car on the pinned track, as a length. Every
 *              bay is its car's length plus one fixed gap at this scale, so
 *              the cars are all drawn to one scale with equal space between
 *              them.
 *  --mm-strip  the same for the strip: the longest bay is 90vw (480px at most)
 */
const LENGTHS = {
  '--gutter': 'max(var(--shell-pad), calc((100% - 90rem) / 2 + var(--shell-pad)))',
  '--mm-pin': 'calc(min(max(30rem, 42vw), 44rem) / 5460)',
  '--mm-strip': `calc(min(90vw, 30rem) / ${LONGEST_BAY})`,
} as CSSProperties;

/**
 * Share of a card inside the strip for it to count as whole, or as half in
 * view. The observer's thresholds and the comparisons below use the same two
 * numbers, so a stored ratio always says which band the card is in now.
 */
const WHOLE = 0.98;
const HALF = 0.5;

const INTRO = 'Wrenching on cars is how I got into mechanical engineering in the first place.';

const { index, label } = section('garage');
const total = vehicles.length;
const modelYears = vehicles.map((vehicle) => vehicle.modelYear);
const datum = `${total} cars · model years ${Math.min(...modelYears)} – ${Math.max(...modelYears)}`;

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Garage: the cars as one horizontal track.
 *
 * Two layouts share the same markup. The server and the first client render
 * are always the native strip (overflow-x + scroll snap, no scroll-linked JS).
 * After hydration, wide windows that allow motion switch to a pinned track
 * that vertical scrolling drives sideways.
 */
export default function Garage() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);

  const [pinned, setPinned] = useState(false);
  const [overflow, setOverflow] = useState(0);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  /** How far the pinned track can travel, in px. 0 keeps it still. */
  const travel = useMotionValue(0);
  // The target is the static wrapper: a sticky element's own offset changes
  // while it is stuck, so it cannot be measured against.
  const { scrollYProgress } = useScroll({ target: wrapRef, offset: ['start start', 'end end'] });
  const progress = useTransform<number, number>([scrollYProgress, travel], ([p, t]) =>
    t > 0 ? p : 0,
  );
  const x = useTransform<number, number>([progress, travel], ([p, t]) => -p * t);

  /**
   * How far the cars have moved to the left, in px: the pinned track's own
   * travel, or the strip's scroll position. The drawings turn their wheels by
   * exactly this distance.
   */
  const roll = useMotionValue(0);
  useMotionValueEvent(x, 'change', (latest) => {
    if (pinned) roll.set(-latest);
  });

  const showIndex = useCallback((i: number) => {
    if (i === shown.current || !countRef.current) return;
    shown.current = i;
    countRef.current.textContent = pad(i + 1);
  }, []);

  useEffect(() => {
    const query = window.matchMedia(PIN_QUERY);
    const sync = () => setPinned(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  // Pinned: the wrapper is one viewport plus the track's horizontal overflow
  // tall, so one pixel of scrolling moves the track one pixel.
  useEffect(() => {
    const view = viewRef.current;
    const track = trackRef.current;
    if (!pinned || !view || !track) {
      travel.set(0);
      setOverflow(0);
      return;
    }
    const measure = () => {
      const next = Math.max(0, Math.round(track.scrollWidth - view.clientWidth));
      travel.set(next);
      setOverflow(next);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(view);
    observer.observe(track);
    measure();
    return () => observer.disconnect();
  }, [pinned, travel]);

  // Pinned: the track starts with the first car's nose on the left gutter and
  // ends with the last car's tail on the right one. The readout counts evenly
  // through the cars between those two ends.
  useMotionValueEvent(progress, 'change', (latest) => {
    if (pinned) showIndex(Math.round(latest * (total - 1)));
  });
  useEffect(() => {
    if (pinned) showIndex(Math.round(progress.get() * (total - 1)));
  }, [pinned, progress, showIndex]);

  // Strip: the readout is the first card that is whole in view. Mid-swipe
  // none is, so it follows the first one that is at least half in view. The
  // buttons know the two ends the same way.
  useEffect(() => {
    const strip = trackRef.current;
    if (pinned || !strip) return;
    const items = Array.from(strip.children);
    const ratios = items.map(() => 0);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          ratios[items.indexOf(entry.target)] = entry.isIntersecting ? entry.intersectionRatio : 0;
        }
        const whole = ratios.findIndex((ratio) => ratio >= WHOLE);
        const leading = whole >= 0 ? whole : ratios.findIndex((ratio) => ratio >= HALF);
        if (leading >= 0) showIndex(leading);
        setAtStart(ratios[0] >= WHOLE);
        setAtEnd(ratios[ratios.length - 1] >= WHOLE);
      },
      { root: strip, threshold: [HALF, WHOLE] },
    );
    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, [pinned, showIndex]);

  /**
   * Pinned: a card off to the side cannot be reached by the browser's own
   * focus scrolling, so scroll the page to the offset that brings it to the
   * gutter. Pointer focus is left alone; the visitor is already looking at it.
   */
  const revealCard = (event: FocusEvent<HTMLAnchorElement>) => {
    const link = event.currentTarget;
    const item = link.parentElement;
    const wrapper = wrapRef.current;
    const view = viewRef.current;
    const max = travel.get();
    if (!pinned || !item || !wrapper || !view || max <= 0) return;
    if (!link.matches(':focus-visible')) return;

    // Position from layout and the track's own offset, not from the bounding
    // box: the browser may have nudged the clipped box sideways a moment ago.
    const left = item.offsetLeft + x.get();
    if (left >= 0 && left + item.offsetWidth <= view.clientWidth) return;

    const first = item.parentElement?.firstElementChild;
    const origin = first instanceof HTMLElement ? first.offsetLeft : 0;
    const offset = Math.min(max, Math.max(0, item.offsetLeft - origin));
    const top = wrapper.getBoundingClientRect().top + window.scrollY;
    scrollToTarget(Math.round(top + offset));
  };

  /**
   * Strip: bring the card next to the one in the readout to the leading edge.
   * Aiming at that card's own snap position, not one card's width from
   * wherever the strip is, keeps the steps whole at the far end, where the
   * last card rests short of the leading edge.
   */
  const step = (direction: -1 | 1) => {
    const strip = trackRef.current;
    const first = strip?.firstElementChild;
    const target = strip?.children[shown.current + direction];
    if (!strip || !(first instanceof HTMLElement) || !(target instanceof HTMLElement)) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    strip.scrollBy({
      left: target.offsetLeft - first.offsetLeft - strip.scrollLeft,
      behavior: reduced ? 'auto' : 'smooth',
    });
  };

  return (
    <section id="garage" aria-labelledby="garage-title" style={LENGTHS}>
      {/* Static wrapper. When pinned, its extra height is the scroll distance
          that moves the track. */}
      <div ref={wrapRef} style={pinned ? { height: `calc(100svh + ${overflow}px)` } : undefined}>
        <div
          ref={viewRef}
          onScroll={keepStill}
          className={
            pinned
              ? // `clip` wins where it is supported: a clipped box is not a scroll
                // container, so focusing a card off to the side cannot move it.
                // `hidden` is the fallback, and keepStill covers that case.
                'sticky top-bar flex h-[calc(100svh_-_var(--bar-h))] flex-col overflow-hidden overflow-clip'
              : 'py-24 lg:py-36'
          }
        >
          <div className={pinned ? 'shell flex-none pt-4' : 'shell'}>
            <Seam index={index} label={label} datum={datum} />
            <div className={`grid-12 items-end gap-y-6 ${pinned ? 'mt-5' : 'mt-10 lg:mt-14'}`}>
              <MaskText
                as="h2"
                id="garage-title"
                className="t-h2 col-span-4 lg:col-span-6"
                lines={['The garage']}
              />
              <Reveal
                as="p"
                className="t-body col-span-4 max-w-[62ch] text-t2 lg:col-span-5 lg:col-start-7"
              >
                {INTRO}
              </Reveal>
            </div>
          </div>

          <Reveal className={pinned ? 'flex min-h-0 flex-1 items-center' : 'mt-12 lg:mt-20'}>
            <m.ul
              ref={trackRef}
              id="garage-track"
              style={{ x }}
              onScroll={pinned ? undefined : (event) => roll.set(event.currentTarget.scrollLeft)}
              // Sideways gestures over the strip belong to the strip, not to Lenis.
              data-lenis-prevent-horizontal={pinned ? undefined : ''}
              className={
                pinned
                  ? // No gap between bays: each drawing's ground line spans its bay, so
                    // with the bays touching the cars stand on one continuous line.
                    'relative flex w-max flex-none px-[var(--gutter)]'
                  : // The vertical padding keeps focus rings inside the scroller's clip.
                    'no-scrollbar relative -my-2 flex snap-x snap-mandatory scroll-px-[var(--gutter)] overflow-x-auto overscroll-x-contain px-[var(--gutter)] py-2'
              }
            >
              {vehicles.map((vehicle, i) => {
                // The pinned track stops with its last car's tail on the gutter,
                // so that car needs no clear ground behind it.
                const gap = pinned && i === total - 1 ? 0 : CAR_GAP;
                return (
                  <li
                    key={vehicle.id}
                    className={pinned ? 'flex-none' : 'flex-none snap-start'}
                    style={{
                      width: `calc(var(${pinned ? '--mm-pin' : '--mm-strip'}) * ${lengths[i] + gap})`,
                    }}
                  >
                    <Card
                      vehicle={vehicle}
                      profile={carProfile(vehicle.id)}
                      gap={gap}
                      stacked={!pinned}
                      position={`${pad(i + 1)} / ${pad(total)}`}
                      roll={roll}
                      onFocus={revealCard}
                    />
                  </li>
                );
              })}
            </m.ul>
          </Reveal>

          <div
            className={`shell flex items-center justify-between gap-6 ${
              pinned ? 'mb-3 h-10 flex-none' : 'mt-6 h-11'
            }`}
          >
            <div className="flex items-center gap-4" aria-hidden>
              <p className="t-data text-t3">
                {/* Rewritten in place as the track moves. */}
                <span ref={countRef} className="text-t1">
                  {pad(1)}
                </span>{' '}
                / {pad(total)}
              </p>
              {pinned && (
                // Plain text colour, not signal: the top bar's progress line and
                // the current-build marker already spend the accent here.
                <span className="relative block h-px w-40 bg-line-strong">
                  <m.span
                    className="absolute inset-0 origin-left bg-t1"
                    style={{ scaleX: progress }}
                  />
                </span>
              )}
            </div>

            {!pinned && (
              <div className="hidden gap-2 [@media(pointer:fine)]:flex">
                <StepButton direction={-1} disabled={atStart} onStep={step} />
                <StepButton direction={1} disabled={atEnd} onStep={step} />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Where the pinned box falls back to overflow: hidden, focusing a card that
 * sits outside it makes the browser scroll the box (hidden still scrolls
 * programmatically). Undo it; the track's position belongs to the page
 * scroll alone.
 */
function keepStill(event: UIEvent<HTMLDivElement>) {
  const box = event.currentTarget;
  if (box.scrollLeft !== 0) box.scrollLeft = 0;
  if (box.scrollTop !== 0) box.scrollTop = 0;
}

type CardProps = {
  vehicle: Vehicle;
  profile: Profile | undefined;
  /** Clear ground behind the car, in mm. */
  gap: number;
  /** Narrow bays (the phone strip): the photo goes under the text, not beside it. */
  stacked: boolean;
  /** "02 / 05" */
  position: string;
  roll: MotionValue<number>;
  onFocus: (event: FocusEvent<HTMLAnchorElement>) => void;
};

const mm = (value: number) => value.toLocaleString('en-US');

/**
 * One bay: the car as a side elevation, to scale, with its wheelbase marked;
 * then the name and notes, with one small photo. The photos themselves are a
 * click away in the Inspector.
 */
function Card({ vehicle, profile, gap, stacked, position, roll, onFocus }: CardProps) {
  const photos = vehicle.images.length;

  return (
    <InspectorLink
      target={{ kind: 'vehicle', id: vehicle.id }}
      aria-label={`Open ${vehicle.name}`}
      onFocus={onFocus}
      className="group block"
    >
      <div className="flex h-10 max-w-[26rem] items-center justify-between gap-4 pr-6">
        <span className="t-label text-t3">{position}</span>
        {vehicle.current && (
          <span className="t-label flex items-center gap-2 text-t1">
            <span className="dot" aria-hidden />
            Current build
          </span>
        )}
      </div>

      {/* Full width of the bay, so the ground line meets the next car's. */}
      {profile && <CarProfile profile={profile} roll={roll} gap={gap} />}

      <div className="max-w-[26rem] pr-6">
        {profile && (
          <p className="t-data -mt-1 whitespace-nowrap text-t3">
            WB {mm(profile.wheelbase)} · L {mm(profile.length)} · H {mm(profile.height)} mm
          </p>
        )}

        <div
          className={`mt-5 flex border-t border-line pt-4 transition-colors duration-300 group-hover:border-line-strong ${
            stacked ? 'flex-col gap-4' : 'items-start justify-between gap-6'
          }`}
        >
          <div className="min-w-0">
            <h3 className="t-h4">{vehicle.name}</h3>
            <p className="t-data mt-1 text-t3">{vehicle.period}</p>
            <p className="t-small mt-2 text-t2">{vehicle.notes}</p>
          </div>

          <div className={stacked ? 'flex items-end gap-3' : 'w-28 flex-none'}>
            {/* The frame stays put; the photo eases up inside it. */}
            <div className={`overflow-hidden ${stacked ? 'w-24 flex-none' : ''}`}>
              <Frame
                image={vehicle.images[0]}
                ratio="4 / 3"
                fit="cover"
                sizes="112px"
                className="transition-transform duration-[600ms] ease-out motion-safe:group-hover:scale-[1.05] motion-safe:group-focus-visible:scale-[1.05]"
              />
            </div>
            <p className={`t-label text-t3 ${stacked ? '' : 'mt-2'}`}>
              {photos} {photos === 1 ? 'photo' : 'photos'}
            </p>
          </div>
        </div>
      </div>
    </InspectorLink>
  );
}

type StepButtonProps = {
  direction: -1 | 1;
  disabled: boolean;
  onStep: (direction: -1 | 1) => void;
};

/** aria-disabled rather than disabled, so keyboard focus survives reaching an end. */
function StepButton({ direction, disabled, onStep }: StepButtonProps) {
  const Icon = direction < 0 ? ArrowLeft : ArrowRight;

  return (
    <button
      type="button"
      aria-controls="garage-track"
      aria-label={direction < 0 ? 'Previous car' : 'Next car'}
      aria-disabled={disabled}
      onClick={() => {
        if (!disabled) onStep(direction);
      }}
      className="flex h-11 w-11 items-center justify-center rounded-sm border border-line-strong text-t1 transition-colors duration-200 hover:border-t1 hover:bg-t1 hover:text-bg aria-disabled:pointer-events-none aria-disabled:opacity-40"
    >
      <Icon size={16} strokeWidth={1.5} aria-hidden />
    </button>
  );
}
