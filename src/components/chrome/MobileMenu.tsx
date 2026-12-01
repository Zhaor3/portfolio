'use client';

import { useEffect, useRef, type MouseEvent, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { AnimatePresence, m, type Variants } from 'framer-motion';
import { ArrowUpRight, X } from 'lucide-react';
import { profile } from '@/data/profile';
import type { sections } from '@/data/sections';
import { EASE_OUT } from '@/lib/motion';
import { withBase } from '@/lib/paths';
import { lockScroll, unlockScroll } from '@/lib/scroll';
import { isPlainClick } from '@/lib/useSectionMap';

type MobileMenuProps = {
  /** Matches the Menu button's aria-controls. */
  id: string;
  open: boolean;
  /** Must be stable: the open-state effect depends on it. */
  onClose: () => void;
  /** The bar's Menu button: part of the focus loop, and where focus returns. */
  toggle: RefObject<HTMLButtonElement>;
  items: readonly (typeof sections)[number][];
  /** Id of the row the visitor is currently in, if any. */
  current: string | null;
};

/** Tailwind's `lg`, where the bar shows its own links and the menu has no trigger. */
const DESKTOP = '(min-width: 1024px)';

const links = [
  {
    label: 'Résumé',
    // The file type, read from the path.
    value: profile.resume.slice(profile.resume.lastIndexOf('.') + 1).toUpperCase(),
    href: withBase(profile.resume),
    rel: 'noopener',
    newTab: true,
  },
  {
    label: 'Email',
    value: profile.email,
    href: `mailto:${profile.email}`,
    rel: undefined,
    newTab: false,
  },
  {
    label: 'GitHub',
    value: profile.links.github.label,
    href: profile.links.github.href,
    rel: 'noopener noreferrer',
    newTab: true,
  },
  {
    label: 'LinkedIn',
    value: profile.links.linkedin.label,
    href: profile.links.linkedin.href,
    rel: 'noopener noreferrer',
    newTab: true,
  },
];

const panel: Variants = {
  hidden: { opacity: 0 },
  shown: {
    opacity: 1,
    transition: { duration: 0.22, ease: 'easeOut', staggerChildren: 0.03, delayChildren: 0.04 },
  },
  // Rows have no "gone" state, so on the way out only the panel fades.
  gone: { opacity: 0, transition: { duration: 0.18, ease: 'easeOut' } },
};

const row: Variants = {
  hidden: { opacity: 0, y: 12 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE_OUT } },
};

/**
 * Full-screen navigation below `lg`. It opens under the top bar, which stays
 * in view with its Menu button reading "Close".
 */
export default function MobileMenu({ id, open, onClose, toggle, items, current }: MobileMenuProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  // Everything here follows `open`, not the panel's presence: the lock has to
  // be gone the moment the menu closes, while the panel is still fading out.
  useEffect(() => {
    if (!open) return;
    const dialog = panelRef.current;

    lockScroll();
    dialog?.querySelector<HTMLElement>('a[href]')?.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        toggle.current?.focus();
        return;
      }
      if (event.key !== 'Tab' || !dialog) return;

      // The loop is the bar's Close button followed by everything in the dialog.
      const stops = [
        toggle.current,
        ...dialog.querySelectorAll<HTMLElement>('a[href], button'),
      ].filter((el): el is HTMLElement => el !== null);
      const at = stops.indexOf(document.activeElement as HTMLElement);
      const last = stops.length - 1;
      let next: number;
      if (event.shiftKey) next = at <= 0 ? last : at - 1;
      else next = at === last ? 0 : at + 1;
      event.preventDefault();
      stops[next]?.focus();
    };

    // The trigger disappears at `lg`; never leave the page locked behind it.
    const desktop = window.matchMedia(DESKTOP);
    const onBreakpoint = () => {
      if (desktop.matches) onClose();
    };

    document.addEventListener('keydown', onKeyDown);
    desktop.addEventListener('change', onBreakpoint);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      desktop.removeEventListener('change', onBreakpoint);
      unlockScroll();
    };
  }, [open, onClose, toggle]);

  const choose = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!isPlainClick(event)) return;
    // Synchronously, so the scroll lock is already released when the anchor
    // (and Lenis, which hears the same click later) starts the scroll.
    flushSync(onClose);
  };

  const dismiss = () => {
    onClose();
    toggle.current?.focus();
  };

  return (
    <AnimatePresence>
      {open && (
        <m.div
          ref={panelRef}
          id={id}
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          data-plate="graphite"
          data-lenis-prevent
          data-reveal
          className="fixed inset-x-0 bottom-0 top-bar z-[55] overflow-y-auto overscroll-contain lg:hidden"
          variants={panel}
          initial="hidden"
          animate="shown"
          exit="gone"
        >
          <div className="shell flex min-h-full flex-col justify-between gap-12 pb-[max(2rem,env(safe-area-inset-bottom))]">
            {/* Flush with the bar, whose bottom rule is the first row's top rule. */}
            <ul>
              {items.map((entry) => (
                <m.li key={entry.id} data-reveal variants={row} className="border-b border-line">
                  <a
                    href={`#${entry.id}`}
                    onClick={choose}
                    aria-current={entry.id === current ? 'location' : undefined}
                    className="flex min-h-16 items-center gap-5 py-3"
                  >
                    <span className="t-data w-7 flex-none text-t3">{entry.index}</span>
                    <span className="t-h3 text-t1">{entry.label}</span>
                    {entry.id === current && <span aria-hidden className="dot ml-auto" />}
                  </a>
                </m.li>
              ))}
            </ul>

            <m.div data-reveal variants={row}>
              <ul className="border-t border-line">
                {links.map((link) => (
                  <li key={link.label} className="border-b border-line">
                    <a
                      href={link.href}
                      target={link.newTab ? '_blank' : undefined}
                      rel={link.rel}
                      className="flex min-h-[44px] items-center gap-4 py-2"
                    >
                      <span className="t-label w-20 flex-none text-t3">{link.label}</span>
                      <span className="t-small min-w-0 flex-1 truncate text-t1">{link.value}</span>
                      {link.newTab && (
                        <>
                          <ArrowUpRight
                            aria-hidden
                            size={16}
                            strokeWidth={1.5}
                            className="flex-none text-t3"
                          />
                          <span className="sr-only">(opens in a new tab)</span>
                        </>
                      )}
                    </a>
                  </li>
                ))}
              </ul>
              {/* A way out from inside the dialog: assistive tech treats the
                  bar, and its Close button, as outside a modal. */}
              <button
                type="button"
                onClick={dismiss}
                className="t-label -ml-3 mt-4 flex min-h-[44px] items-center gap-2 px-3 text-t2"
              >
                <X aria-hidden size={14} strokeWidth={1.5} />
                Close menu
              </button>
            </m.div>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
