'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { m, useMotionValue, useMotionValueEvent, useScroll, useTransform } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import CycloDrive from '@/components/sections/CycloDrive';
import { profile } from '@/data/profile';
import { withBase } from '@/lib/paths';

const TITLE_ID = 'hero-title';
const DISCIPLINES = 'Robotics · Mechanism design · Controls';

const SPECS = [
  { label: 'Now', value: profile.now },
  { label: 'Before', value: profile.before },
  { label: 'Worked at', value: profile.workedAt.join(' · ') },
];

/** How far the station has receded by the time the next plate covers it. */
const RECEDE = { scale: 0.94, opacity: 0.3 } as const;

/** Entrance delay for .intro-rise / .intro-fade (see globals.css). */
const delay = (seconds: number) => ({ '--d': `${seconds.toFixed(2)}s` }) as CSSProperties;

function Availability() {
  return (
    <p className="t-label flex items-center gap-2.5 text-t1">
      <span className="dot" aria-hidden />
      {profile.availability.short}
    </p>
  );
}

/**
 * The pinned graphite station. It stays put while the aluminum plate that
 * follows it in page.tsx slides over it, and recedes (scale + opacity) in
 * step with that plate's travel.
 *
 * The section owns the background; everything that recedes lives in the
 * inner wrapper, so the plate edge always passes over solid graphite.
 */
export default function Hero() {
  const station = useRef<HTMLElement>(null);
  const { scrollY } = useScroll();

  // The scroll range over which the next plate travels across the station.
  // It ends at the station's own height (not window.innerHeight: min-height
  // and a collapsing mobile URL bar make the two differ). It starts at 0,
  // except on a viewport shorter than the station, where the plate's edge
  // only comes into view once the station has scrolled to its bottom.
  const enter = useMotionValue(0);
  const cover = useMotionValue(0);
  useEffect(() => {
    const el = station.current;
    if (!el) return;
    const measure = () => {
      const height = el.offsetHeight;
      enter.set(Math.max(0, height - window.innerHeight));
      cover.set(height);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    // The station stops shrinking at its minimum height; the window does not.
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [enter, cover]);

  // 0 until the plate's edge enters, 1 once it has covered the station.
  const progress = useTransform<number, number>([scrollY, enter, cover], ([y, from, to]) =>
    to > from ? Math.min(Math.max((y - from) / (to - from), 0), 1) : 0,
  );
  const scale = useTransform(progress, [0, 1], [1, RECEDE.scale]);
  const opacity = useTransform(progress, [0, 1], [1, RECEDE.opacity]);

  // Once covered, the station is taken out of the tab order and the drive
  // stops. State changes only when the boolean flips, never per frame.
  const [covered, setCovered] = useState(false);
  const wasCovered = useRef(false);
  useMotionValueEvent(progress, 'change', (latest) => {
    const next = latest >= 1;
    if (next === wasCovered.current) return;
    wasCovered.current = next;
    setCovered(next);
  });

  return (
    <section
      ref={station}
      data-plate="graphite"
      aria-labelledby={TITLE_ID}
      // top is 0 on any normal viewport. On one shorter than the minimum
      // height it goes negative, so the station scrolls to its bottom edge
      // before it pins and nothing below the fold is unreachable.
      className="sticky top-[min(0px,calc(100svh_-_36rem))] z-0 h-[100svh] min-h-[36rem] overflow-hidden"
    >
      <m.div
        style={{ scale, opacity }}
        className={`relative isolate h-full pt-bar will-change-transform motion-reduce:!transform-none motion-reduce:!opacity-100 ${
          covered ? 'invisible' : ''
        }`}
      >
        <div className="shell flex h-full flex-col">
          <div
            data-reveal
            className="intro-fade hidden h-12 shrink-0 items-center justify-between gap-6 border-b border-line lg:flex"
            style={delay(0.05)}
          >
            <p className="t-label text-t2">{DISCIPLINES}</p>
            <Availability />
          </div>

          <div className="grid-12 min-h-0 flex-1 items-end">
            <div className="relative z-10 col-span-4 pb-6 lg:col-span-8 lg:pb-[clamp(1.25rem,5svh,3.5rem)]">
              <div data-reveal className="intro-fade mb-5 lg:hidden">
                <Availability />
              </div>

              {/* From lg up the size also follows the viewport height (faster
                  than 1:1, because the chrome around it does not shrink; no
                  further once the station is at its minimum height), and is
                  capped so the longest line stays inside eight columns. */}
              <h1
                id={TITLE_ID}
                className="t-hero max-[379px]:text-[length:2.35rem] lg:text-[length:clamp(3rem,min(7vw,max(16svh,5.76rem)_-_1.9rem),6.75rem)]"
              >
                {profile.headline.map((line, i) => (
                  <span key={line} className="mask-line">
                    <span data-reveal className="intro-rise" style={delay(0.1 + i * 0.08)}>
                      {line}
                    </span>
                    {/* Keep words separate for screen readers and copy/paste. */}
                    {i < profile.headline.length - 1 ? ' ' : null}
                  </span>
                ))}
              </h1>

              <p
                data-reveal
                className="t-lead intro-fade mt-4 max-w-[30ch] text-t2 lg:mt-[clamp(1rem,3svh,1.5rem)] lg:text-[length:clamp(1.25rem,min(2vw,3.4svh),2rem)]"
                style={delay(0.42)}
              >
                {profile.lead}
              </p>

              <div
                data-reveal
                className="intro-fade mt-6 grid grid-cols-2 gap-3 sm:max-w-md lg:mt-[clamp(1.25rem,4svh,2rem)] lg:flex lg:max-w-none"
                style={delay(0.5)}
              >
                <a href="#work" className="btn btn-primary">
                  View work
                </a>
                <a
                  href={withBase(profile.resume)}
                  target="_blank"
                  rel="noopener"
                  className="btn btn-outline"
                >
                  Résumé
                  <ArrowUpRight aria-hidden className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </div>
            </div>

            {/* Phones: a dimmed backdrop behind the text, out of reach of touch.
                From lg: a figure in the right-hand columns, sized to what is
                left of the viewport height once the chrome and caption are in,
                and never wider than those columns: anything more would slide
                it left, under the headline. */}
            <div className="pointer-events-none absolute right-[-18vw] top-[12svh] -z-10 w-[min(78vw,32rem)] opacity-[0.45] lg:pointer-events-auto lg:static lg:z-auto lg:col-span-4 lg:col-start-9 lg:w-[min(max(13rem,calc(100svh_-_23rem)),34vw,30rem)] lg:max-w-full lg:self-center lg:justify-self-end lg:opacity-100">
              <CycloDrive paused={covered} />
            </div>
          </div>

          {/* Dropped on short phone screens, where it would push the headline
              up under the top bar. */}
          <dl
            data-reveal
            className="intro-fade pb-5 max-lg:[@media(max-height:40rem)]:hidden lg:grid lg:grid-cols-3 lg:gap-x-6 lg:border-t lg:border-line lg:pb-6 lg:pt-4"
            style={delay(0.6)}
          >
            {SPECS.map((spec) => (
              <div
                key={spec.label}
                className="grid grid-cols-[5.25rem_minmax(0,1fr)] items-baseline gap-x-3 border-t border-line py-2 lg:block lg:border-t-0 lg:py-0"
              >
                <dt className="t-label text-t3">{spec.label}</dt>
                <dd className="text-[0.9375rem] font-medium leading-snug text-t1 [text-wrap:balance] lg:mt-2 lg:text-[1.0625rem]">
                  {spec.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </m.div>
    </section>
  );
}
