'use client';

import { useEffect, useRef, useState, type FocusEvent } from 'react';
import { m, useScroll, useTransform } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { profile } from '@/data/profile';
import { section } from '@/data/sections';
import { withBase } from '@/lib/paths';
import { scrollToTarget } from '@/lib/scroll';
import { scrollToPageTop } from '@/lib/useSectionMap';

/**
 * The uncover.
 *
 * The section is an ordinary in-flow box that clips its contents; the panel
 * inside it is fixed to the viewport. The panel can therefore only be seen
 * through the section's box, so the graphite plate above appears to lift off
 * a scene that never moves.
 *
 * A fixed panel cannot grow, so this is only switched on where the content
 * is sure to fit one screen: 700px of height with the two-column ledger
 * (lg and up), 840px with the stacked one. Everywhere else, and whenever
 * motion is reduced, the panel is a plain block of natural height.
 *
 * All of it is CSS, so the server and the client render the same markup.
 * The two cases are two plain media queries, written out in full because
 * Tailwind only generates class names it can read whole.
 */
const WRAP = [
  '[@media_(prefers-reduced-motion:no-preference)_and_(min-height:840px)]:h-[100svh]',
  '[@media_(prefers-reduced-motion:no-preference)_and_(min-height:840px)]:[clip-path:inset(0)]',
  '[@media_(prefers-reduced-motion:no-preference)_and_(min-height:700px)_and_(min-width:1024px)]:h-[100svh]',
  '[@media_(prefers-reduced-motion:no-preference)_and_(min-height:700px)_and_(min-width:1024px)]:[clip-path:inset(0)]',
].join(' ');

const PANEL = [
  'inset-x-0 bottom-0 flex min-h-[100svh] flex-col pt-bar',
  '[@media_(prefers-reduced-motion:no-preference)_and_(min-height:840px)]:fixed',
  '[@media_(prefers-reduced-motion:no-preference)_and_(min-height:840px)]:h-[100svh]',
  '[@media_(prefers-reduced-motion:no-preference)_and_(min-height:700px)_and_(min-width:1024px)]:fixed',
  '[@media_(prefers-reduced-motion:no-preference)_and_(min-height:700px)_and_(min-width:1024px)]:h-[100svh]',
].join(' ');

/** The clock shows the time where `profile.location` is. */
const CLOCK = { timeZone: 'America/Detroit', label: 'ET' } as const;

const { index, label } = section('contact');

/**
 * The term ("Summer 2027") is read out of the availability line, so the
 * headline cannot drift from it; once that line stops naming a term the
 * headline falls back to a plain invitation.
 */
const term = profile.availability.short.match(/\b(?:Spring|Summer|Fall|Winter) \d{4}\b/)?.[0];
const headline = term ? ['Hiring for', `${term}?`] : ['Get in', 'touch.'];

type Row = { label: string; value: string; href: string; newTab?: boolean };

const { linkedin, github, instagram } = profile.links;

const rows: Row[] = [
  { label: 'LinkedIn', value: linkedin.label, href: linkedin.href, newTab: true },
  { label: 'GitHub', value: github.label, href: github.href, newTab: true },
  { label: 'Résumé', value: 'PDF', href: withBase(profile.resume), newTab: true },
  { label: 'Phone', value: profile.phone.label, href: profile.phone.href },
  { label: 'Instagram', value: instagram.label, href: instagram.href, newTab: true },
];

/** The site's source lives under the same GitHub account as the profile link. */
const repository = `${github.href}/portfolio`;

export default function Contact() {
  const wrapRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const time = useLocalTime();

  // The headline settles as the section arrives: when its bottom edge meets
  // the bottom of the viewport (the uncover finishing) or, for a panel
  // taller than the screen, when its top edge reaches the top. Whichever
  // comes first, so the final state is always reached while it is on screen.
  const { scrollYProgress: toEnd } = useScroll({
    target: wrapRef,
    offset: ['start end', 'end end'],
  });
  const { scrollYProgress: toTop } = useScroll({
    target: wrapRef,
    offset: ['start end', 'start start'],
  });
  const arrival = useTransform<number, number>([toEnd, toTop], ([end, top]) => Math.max(end, top));
  const y = useTransform(arrival, [0, 1], ['40%', '0%']);
  const opacity = useTransform(arrival, [0, 1], [0.4, 1]);

  /**
   * While the panel is fixed the browser treats a focused link as already on
   * screen, even with the plate above still covering it. For keyboard users,
   * scroll until the section's bottom edge meets the viewport's, which is
   * the offset at which the panel is fully uncovered.
   */
  const revealOnFocus = (event: FocusEvent<HTMLElement>) => {
    const wrapper = wrapRef.current;
    const panel = panelRef.current;
    if (!wrapper || !panel || !event.target.matches(':focus-visible')) return;
    if (getComputedStyle(panel).position !== 'fixed') return;
    const covered = wrapper.getBoundingClientRect().bottom - window.innerHeight;
    if (covered > 1) scrollToTarget(Math.round(window.scrollY + covered));
  };

  return (
    <section
      id="contact"
      ref={wrapRef}
      aria-labelledby="contact-title"
      onFocus={revealOnFocus}
      className={WRAP}
    >
      <div ref={panelRef} data-plate="signal" className={PANEL}>
        <div className="shell flex min-h-0 flex-1 flex-col">
          <div className="flex h-12 flex-none items-center justify-between gap-4 border-b border-line-strong">
            <p className="t-label text-t1">
              <span className="text-t3">{index}</span>
              <span className="mx-2 text-t3" aria-hidden>
                /
              </span>
              {label}
            </p>
            <p className="t-label text-right text-t2">
              {profile.location}
              {time && (
                <>
                  {' · '}
                  <time dateTime={time}>{time}</time> {CLOCK.label}
                </>
              )}
            </p>
          </div>

          <div className="flex flex-1 flex-col justify-center py-4 sm:py-[clamp(1rem,3svh,2.5rem)]">
            <div className="flex flex-col gap-y-4 lg:flex-row lg:items-end lg:justify-between lg:gap-x-12">
              {/* A step down on the narrowest phones keeps the longer line on
                  one line. From lg up the size is capped twice: by height, so
                  the uncover layout still fits wide, short windows, and at
                  the hero's own maximum, which leaves the sentence beside it
                  a readable measure. */}
              <h2
                id="contact-title"
                className="t-hero max-[379px]:text-[length:2.35rem] lg:flex-none lg:text-[length:min(7vw,6.75rem,15svh)]"
              >
                {headline.map((line, i) => (
                  <span key={line} className="mask-line">
                    <m.span
                      data-reveal
                      className="block motion-reduce:!transform-none motion-reduce:!opacity-100"
                      style={{ y, opacity }}
                    >
                      {line}
                    </m.span>
                    {i < headline.length - 1 ? ' ' : null}
                  </span>
                ))}
              </h2>
              <p className="t-lead max-w-[34ch] text-t2 lg:min-w-0 lg:flex-1">
                {profile.availability.long}
              </p>
            </div>
          </div>

          <Email />

          <ul className="mt-4 grid flex-none sm:mt-[clamp(1rem,3svh,2.5rem)] lg:grid-cols-2 lg:gap-x-6">
            {rows.map((row) => (
              <li
                key={row.label}
                className="border-b border-line first:border-t lg:[&:nth-child(2)]:border-t"
              >
                <a
                  href={row.href}
                  target={row.newTab ? '_blank' : undefined}
                  rel={row.newTab ? 'noopener noreferrer' : undefined}
                  className="group flex h-[3.25rem] items-center justify-between gap-4"
                >
                  <span className="t-label text-t2">{row.label}</span>
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="t-small truncate">{row.value}</span>
                    <ArrowUpRight
                      size={16}
                      strokeWidth={1.5}
                      aria-hidden
                      className="flex-none transition-transform duration-200 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-focus-visible:-translate-y-0.5 group-focus-visible:translate-x-0.5"
                    />
                  </span>
                  {row.newTab && <span className="sr-only"> (opens in a new tab)</span>}
                </a>
              </li>
            ))}
          </ul>

          <footer className="t-label mt-3 flex flex-none flex-wrap items-center justify-between gap-x-6 border-t border-line-strong text-t3 sm:mt-[clamp(0.75rem,2.5svh,2rem)] sm:grid sm:grid-cols-[1fr_auto_1fr]">
            <p>© {profile.name}</p>
            {/* Last on phones, so the two short items share the first line. */}
            <p className="order-last w-full sm:order-none sm:w-auto">
              Built with Next.js ·{' '}
              <a
                href={repository}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center text-t1"
              >
                <span className="link">source on GitHub</span>
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </p>
            {/* The hero is sticky, so a plain jump to #top would aim at wherever
                it is currently parked; the handler scrolls to offset 0. */}
            <a
              href="#top"
              onClick={scrollToPageTop}
              className="inline-flex min-h-11 items-center text-t1 sm:justify-self-end"
            >
              <span className="link">Back to top</span>
            </a>
          </footer>
        </div>
      </div>
    </section>
  );
}

/** "14:32" at `CLOCK.timeZone`; null until mounted so the static HTML never carries a time. */
function useLocalTime() {
  const [time, setTime] = useState<string | null>(null);

  useEffect(() => {
    const format = new Intl.DateTimeFormat('en-US', {
      timeZone: CLOCK.timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    let timer = 0;
    const tick = () => {
      setTime(format.format(new Date()));
      // Re-arm on the minute boundary so the readout never trails the clock.
      timer = window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
    };
    tick();
    return () => window.clearTimeout(timer);
  }, []);

  return time;
}

type CopyState = 'idle' | 'copied' | 'failed';

const COPY_STATUS: Record<CopyState, string> = {
  idle: '',
  copied: 'Email address copied.',
  failed: 'Could not copy. The address is selected instead.',
};

/** The address as the one large action on the plate, with a copy shortcut. */
function Email() {
  const addressRef = useRef<HTMLAnchorElement>(null);
  const timer = useRef(0);
  const [state, setState] = useState<CopyState>('idle');

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    let next: CopyState = 'copied';
    try {
      await navigator.clipboard.writeText(profile.email);
    } catch {
      // No clipboard access (denied, or not a secure origin): select the
      // address so it can still be copied by hand.
      next = 'failed';
      if (addressRef.current) window.getSelection()?.selectAllChildren(addressRef.current);
    }
    setState(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState('idle'), 1600);
  };

  return (
    <div className="flex flex-none flex-wrap items-center gap-x-6 gap-y-3">
      <a
        ref={addressRef}
        href={`mailto:${profile.email}`}
        className="link text-[length:clamp(1.35rem,4.6vw,4.5rem)] font-semibold leading-[1.05] tracking-[-0.02em] [overflow-wrap:anywhere] lg:text-[length:min(4.6vw,4.5rem,9svh)]"
      >
        {profile.email}
      </a>
      <button type="button" onClick={copy} className="btn btn-outline min-h-11 min-w-[5.5rem] px-4">
        {state === 'copied' ? 'Copied' : 'Copy'}
        <span className="sr-only"> email address</span>
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {COPY_STATUS[state]}
      </span>
    </div>
  );
}
