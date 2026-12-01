'use client';

import { useCallback, useEffect, useId, useRef, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { AnimatePresence, m, type Variants } from 'framer-motion';
import MobileMenu from '@/components/chrome/MobileMenu';
import { useInspector } from '@/components/inspector/InspectorContext';
import { profile } from '@/data/profile';
import { sections } from '@/data/sections';
import { discPath } from '@/lib/cycloid';
import { DUR, EASE_OUT, SNAP } from '@/lib/motion';
import { withBase } from '@/lib/paths';
import {
  isPlainClick,
  scrollToPageTop,
  useScrollFollow,
  useSectionMap,
} from '@/lib/useSectionMap';

type Section = (typeof sections)[number];

/** Sections that get a link in the bar and a row in the menu. */
const navSections: readonly Section[] = sections.filter((entry) => entry.nav);

/**
 * The nav link each section lights up. A section without a link of its own
 * counts as part of the linked section before it (education reads as part
 * of experience). The intro has none before it, so nothing is lit there.
 */
const litLink = sections.map((_, i) => {
  for (let j = i; j >= 0; j--) {
    if (sections[j].nav) return navSections.indexOf(sections[j]);
  }
  return -1;
});

/** Mono type is fixed-pitch, so the longest readout is the one with the most characters. */
const widestReadout = sections.reduce((widest, entry) =>
  entry.label.length > widest.label.length ? entry : widest,
);

// 12 segments per lobe is plenty at 18px and keeps the path short in the HTML.
const MARK_PATH = discPath(120);
const INDICATOR = 6;

/**
 * The instrument's bezel: fixed, always graphite. Name and mark on the left,
 * section links (desktop) or a live section readout and the menu (phones and
 * tablets) on the right, and the scroll progress along the bottom edge.
 */
export default function TopBar() {
  const { active } = useSectionMap();
  const progress = useScrollFollow();
  const { target: inspected } = useInspector();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  const lit = litLink[active];
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  // Back / Forward can open the Inspector at any time; two dialogs must
  // never compete for focus and Escape.
  useEffect(() => {
    if (inspected) setMenuOpen(false);
  }, [inspected]);

  const goHome = (event: MouseEvent<HTMLAnchorElement>) => {
    // Close first, and synchronously: releasing the menu's scroll lock
    // restarts Lenis, which would cancel a scroll that had already begun.
    if (menuOpen && isPlainClick(event)) flushSync(closeMenu);
    scrollToPageTop(event);
  };

  const toggleMenu = (event: MouseEvent<HTMLButtonElement>) => {
    // Safari does not focus a button on click; without this, closing would
    // strand focus on a link inside the dialog that is about to go away.
    event.currentTarget.focus();
    setMenuOpen((open) => !open);
  };

  return (
    <>
      <header
        data-plate="graphite"
        className="fixed inset-x-0 top-0 z-50 h-bar border-b border-line"
      >
        <nav aria-label="Primary" className="shell flex h-full items-center justify-between gap-4">
          <a
            href={`#${sections[0].id}`}
            aria-label={`${profile.name}, back to top`}
            onClick={goHome}
            className="t-small flex min-h-[44px] items-center gap-2.5 whitespace-nowrap font-medium text-t1"
          >
            <Mark />
            <span className="sm:hidden">{profile.shortName}</span>
            <span className="hidden sm:inline">{profile.name}</span>
          </a>

          <div className="hidden h-full items-center gap-7 lg:flex">
            <SectionLinks lit={lit} />
            <a
              href={withBase(profile.resume)}
              target="_blank"
              rel="noopener"
              aria-label="Résumé (PDF, opens in a new tab)"
              className="btn btn-outline h-9 min-h-0 px-4"
            >
              Résumé
            </a>
          </div>

          <div className="flex items-center lg:hidden">
            <SectionReadout at={active} />
            <button
              ref={menuButton}
              type="button"
              aria-expanded={menuOpen}
              aria-controls={menuId}
              onClick={toggleMenu}
              className="t-label -mr-3 grid min-h-[44px] min-w-[44px] place-items-center px-3 text-t1"
            >
              {/* Both labels share one cell, so the button keeps its width. */}
              <span className={`col-start-1 row-start-1 ${menuOpen ? 'invisible' : ''}`}>Menu</span>
              <span className={`col-start-1 row-start-1 ${menuOpen ? '' : 'invisible'}`}>Close</span>
            </button>
          </div>
        </nav>

        {/* Scroll progress, drawn over the bar's bottom rule. It starts empty
            and stays empty without JS, which is the honest reading. */}
        <m.span
          aria-hidden
          className="absolute inset-x-0 -bottom-px block h-0.5 origin-left bg-signal"
          style={{ scaleX: progress }}
        />
      </header>

      <MobileMenu
        id={menuId}
        open={menuOpen}
        onClose={closeMenu}
        toggle={menuButton}
        items={navSections}
        current={lit >= 0 ? navSections[lit].id : null}
      />
    </>
  );
}

/** Outline of the cycloidal disc from the hero, with its centre marked. */
function Mark() {
  return (
    <svg
      aria-hidden
      viewBox="-100 -100 200 200"
      className="h-[18px] w-[18px] flex-none"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.25}
    >
      <path d={MARK_PATH} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      <circle r={11} fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Desktop section links with one signal square that slides under the active one. */
function SectionLinks({ lit }: { lit: number }) {
  const links = useRef<(HTMLAnchorElement | null)[]>([]);
  // X offset of the square under each link, relative to the list.
  const [stops, setStops] = useState<number[]>([]);
  // While nothing is lit the hidden square waits under the last lit link.
  const [parked, setParked] = useState(0);
  if (lit >= 0 && lit !== parked) setParked(lit);

  useEffect(() => {
    let live = true;
    const measure = () => {
      const next = links.current.map((link) =>
        link ? Math.round(link.offsetLeft + (link.offsetWidth - INDICATOR) / 2) : 0,
      );
      setStops((prev) =>
        prev.length === next.length && prev.every((x, i) => x === next[i]) ? prev : next,
      );
    };
    measure();
    window.addEventListener('resize', measure);
    // The mono face arrives after first paint and changes every link's width.
    document.fonts?.ready.then(() => {
      if (live) measure();
    });
    return () => {
      live = false;
      window.removeEventListener('resize', measure);
    };
  }, []);

  return (
    <div className="relative h-full">
      <ul className="flex h-full items-center gap-2">
        {navSections.map((entry, i) => (
          <li key={entry.id}>
            <a
              ref={(el) => {
                links.current[i] = el;
              }}
              href={`#${entry.id}`}
              aria-current={i === lit ? 'location' : undefined}
              className="t-label flex min-h-[44px] items-center px-3 text-t3 transition-colors duration-200 hover:text-t1 aria-[current=location]:text-t1"
            >
              {entry.label}
            </a>
          </li>
        ))}
      </ul>
      {/* Only exists once the links are measured, so it never shows a wrong place. */}
      {stops.length > 0 && (
        <m.span
          aria-hidden
          data-reveal
          className="pointer-events-none absolute bottom-2.5 left-0 block bg-signal"
          style={{ width: INDICATOR, height: INDICATOR }}
          initial={false}
          animate={{ x: stops[lit >= 0 ? lit : parked], opacity: lit >= 0 ? 1 : 0 }}
          transition={{ x: SNAP, opacity: { duration: DUR.state } }}
        />
      )}
    </div>
  );
}

const roll: Variants = {
  enter: (direction: number) => ({ y: direction > 0 ? '100%' : '-100%' }),
  rest: { y: '0%' },
  exit: (direction: number) => ({ y: direction > 0 ? '-100%' : '100%' }),
};

/**
 * "04 Work": the section under the reading line, for screens without the
 * link row. Lines roll like a counter, in the direction of travel. Hidden
 * from assistive tech because the menu is the navigation there.
 */
function SectionReadout({ at }: { at: number }) {
  const [shown, setShown] = useState({ at, direction: 1 });
  if (shown.at !== at) setShown({ at, direction: at > shown.at ? 1 : -1 });
  const entry = sections[at];

  return (
    <p aria-hidden className="t-label relative overflow-hidden whitespace-nowrap">
      {/* Reserves the widest line, so nothing is clipped or nudged mid-roll. */}
      <span className="invisible">
        {widestReadout.index} {widestReadout.label}
      </span>
      <AnimatePresence initial={false} custom={shown.direction}>
        <m.span
          key={entry.id}
          data-reveal
          className="absolute inset-y-0 right-0"
          custom={shown.direction}
          variants={roll}
          initial="enter"
          animate="rest"
          exit="exit"
          transition={{ duration: DUR.swap, ease: EASE_OUT }}
        >
          <span className="text-t3">{entry.index}</span>{' '}
          <span className="text-t1">{entry.label}</span>
        </m.span>
      </AnimatePresence>
    </p>
  );
}
