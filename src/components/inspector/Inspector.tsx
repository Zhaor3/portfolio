'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, m, useIsPresent } from 'framer-motion';
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from 'lucide-react';
import Frame from '@/components/ui/Frame';
import { InProgressTag, MetaList, Milestones } from '@/components/sections/Bench';
import { projectNumber, projects, type Project, type ProjectImage } from '@/data/projects';
import { vehicles, type Vehicle } from '@/data/vehicles';
import { media } from '@/lib/media';
import { DUR, EASE_INOUT, EASE_OUT } from '@/lib/motion';
import { lockScroll, unlockScroll } from '@/lib/scroll';
import { useInspector, type InspectorTarget } from './InspectorContext';

const TITLE_ID = 'inspector-title';
const FOCUSABLE = 'a[href], button:not([disabled])';

/**
 * Figures are shown whole. A tall one is narrowed until it fits in
 * `maxHeight` (svh) so it can be taken in at once, but never below
 * `minWidth` (px): past that a long phone screenshot stops being readable
 * and is better scrolled. `column` is the widest the panel lets a figure be.
 */
const FIGURE = { maxHeight: 82, minWidth: 280, column: 860 } as const;

type Entry =
  | { kind: 'project'; item: Project; index: number; total: number }
  | { kind: 'vehicle'; item: Vehicle; index: number; total: number };

function resolve(target: InspectorTarget | null): Entry | null {
  if (!target) return null;
  if (target.kind === 'project') {
    const index = projects.findIndex((project) => project.id === target.id);
    if (index < 0) return null;
    return { kind: 'project', item: projects[index], index, total: projects.length };
  }
  const index = vehicles.findIndex((vehicle) => vehicle.id === target.id);
  if (index < 0) return null;
  return { kind: 'vehicle', item: vehicles[index], index, total: vehicles.length };
}

/** Previous / next entry of the same kind, wrapping around at both ends. */
function neighbour(entry: Entry, step: 1 | -1): { target: InspectorTarget; name: string } {
  const list = entry.kind === 'project' ? projects : vehicles;
  const item = list[(entry.index + step + list.length) % list.length];
  return {
    target: { kind: entry.kind, id: item.id },
    name: 'short' in item ? item.short : item.name,
  };
}

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Keep Tab inside the panel. The browser still does the stepping; this only
 * wraps around at the two ends (or pulls focus back in if it got out).
 */
function trapTab(event: KeyboardEvent, panel: HTMLElement | null) {
  if (!panel) return;
  const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
  if (items.length === 0) {
    event.preventDefault();
    return;
  }

  const active = document.activeElement;
  const from = active instanceof HTMLElement && panel.contains(active) ? active : null;
  const ahead = event.shiftKey
    ? Node.DOCUMENT_POSITION_PRECEDING
    : Node.DOCUMENT_POSITION_FOLLOWING;
  const canStep =
    from !== null &&
    items.some((item) => item !== from && (from.compareDocumentPosition(item) & ahead) !== 0);
  if (canStep) return;

  event.preventDefault();
  (event.shiftKey ? items[items.length - 1] : items[0]).focus();
}

/**
 * The `sizes` hint for a figure, mirroring the max-width set in <Figure>.
 * Landscape figures fill the column; portrait ones follow the viewport
 * height, down to the legibility floor.
 */
function figureSizes(width: number, ratio: number) {
  if (ratio >= 1) return `(min-width:1024px) ${Math.min(FIGURE.column, width)}px, 100vw`;
  const floorBelow = Math.round(FIGURE.minWidth / ((FIGURE.maxHeight / 100) * ratio));
  return [
    `(max-height:${floorBelow}px) ${FIGURE.minWidth}px`,
    `(min-width:1024px) calc(${FIGURE.maxHeight}vh * ${ratio.toFixed(3)})`,
    '100vw',
  ].join(', ');
}

function Figure({ image, index, total }: { image: ProjectImage; index: number; total: number }) {
  const { width, height, ratio } = media(image.src);
  // Never wider than the file itself, never taller than the cap (see FIGURE).
  const maxWidth = `min(${width}px, max(${FIGURE.minWidth}px, calc(${FIGURE.maxHeight}svh * ${width} / ${height})))`;

  return (
    <figure>
      <div className="bg-bg">
        <div className="mx-auto" style={{ maxWidth }}>
          <Frame
            image={image}
            ratio="natural"
            sizes={figureSizes(width, ratio)}
            priority={index === 0}
          />
        </div>
      </div>
      <figcaption className="mt-3 flex items-baseline gap-4">
        <span className="t-label flex-none text-t3">
          Fig. {pad(index + 1)} / {pad(total)}
        </span>
        {/* Same words as the image's alt text, so read out only once. */}
        <span className="t-small text-t3" aria-hidden>
          {image.alt}
        </span>
      </figcaption>
    </figure>
  );
}

function ProjectDetail({ project }: { project: Project }) {
  return (
    <>
      <h2 id={TITLE_ID} className="t-h3">
        {project.title}
        {/* A third-em space rather than a margin: it separates the two for
            readers and copy/paste, and stays behind when the tag wraps. */}
        {project.status === 'in-progress' && ' '}
        {project.status === 'in-progress' && <InProgressTag className="align-middle" />}
      </h2>

      <MetaList
        className="mt-8"
        rows={[
          { label: 'Period', value: project.period },
          { label: 'Context', value: project.context },
          { label: 'Category', value: project.category },
          { label: 'Role', value: project.role },
          { label: 'Outcome', value: project.outcome },
        ]}
      />

      <p className="t-body mt-8 max-w-[62ch] text-t2">{project.description}</p>
      <p className="t-label mt-6 leading-[1.7] text-t3">{project.tags.join(' · ')}</p>

      {project.links && project.links.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-x-8">
          {project.links.map((link) => (
            <li key={link.href}>
              {/* Padding makes the 44px target; bg-origin-content keeps the
                  underline at the text instead of the padding's edge. */}
              <a
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="link t-label inline-flex items-center gap-1.5 bg-origin-content py-4 text-t1"
              >
                {link.label}
                <ArrowUpRight aria-hidden size={14} strokeWidth={1.5} />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      )}

      {project.progress && project.progress.length > 0 && (
        <Milestones className="mt-10" items={project.progress} />
      )}
    </>
  );
}

function VehicleDetail({ vehicle }: { vehicle: Vehicle }) {
  return (
    <>
      <h2 id={TITLE_ID} className="t-h3">
        {vehicle.name}
      </h2>
      <MetaList
        className="mt-8"
        rows={[
          { label: 'Period', value: vehicle.period },
          { label: 'Notes', value: vehicle.notes },
        ]}
      />
    </>
  );
}

function IconButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex h-11 w-11 flex-none items-center justify-center text-t2 transition-colors duration-[180ms] hover:bg-raised hover:text-t1 focus-visible:-outline-offset-2"
    >
      {children}
    </button>
  );
}

function Dialog({ entry, desktop }: { entry: Entry; desktop: boolean }) {
  const { replace, close, triggerRef } = useInspector();
  // False from the moment closing starts, while the exit animation plays.
  const present = useIsPresent();
  const panelRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const closing = useRef(false);

  const { item } = entry;
  const id = `${entry.kind}:${item.id}`;
  const code =
    entry.kind === 'project'
      ? `P/${projectNumber(item.id)}`
      : `Car ${pad(entry.index + 1)} / ${pad(entry.total)}`;
  const name = entry.kind === 'project' ? entry.item.short : entry.item.name;
  const previous = neighbour(entry, -1);
  const next = neighbour(entry, 1);
  const hasNeighbours = entry.total > 1;

  // close() may go through history.back(), which is asynchronous: a second
  // Escape or click before it lands must not go back twice.
  const requestClose = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    close();
  }, [close]);

  // Tied to `present`, not to unmount, so the page is released and focus is
  // handed back as soon as closing starts.
  useEffect(() => {
    if (!present) return;
    closing.current = false;
    lockScroll();
    // The scroll area takes focus, so arrow / page keys scroll it right away.
    bodyRef.current?.focus({ preventScroll: true });

    const keepFocus = (event: FocusEvent) => {
      const panel = panelRef.current;
      if (panel && event.target instanceof Node && !panel.contains(event.target)) {
        bodyRef.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener('focusin', keepFocus);

    return () => {
      document.removeEventListener('focusin', keepFocus);
      unlockScroll();
      triggerRef.current?.focus({ preventScroll: true });
    };
  }, [present, triggerRef]);

  useEffect(() => {
    if (!present) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        requestClose();
        return;
      }
      if (event.key === 'Tab') {
        trapTab(event, panelRef.current);
        return;
      }
      // Leave Alt+Left (browser Back) and friends alone.
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (!hasNeighbours || event.repeat) return;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        replace(neighbour(entry, -1).target);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        replace(neighbour(entry, 1).target);
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [present, entry, hasNeighbours, replace, requestClose]);

  // A different entry always starts at the top.
  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  }, [id]);

  // Desktop: a panel from the right. Below lg: a full-screen sheet from the bottom.
  const away = desktop ? { x: '100%', y: '0%' } : { x: '0%', y: '100%' };
  const inert = present ? '' : 'pointer-events-none';

  return (
    <>
      <m.div
        data-reveal
        aria-hidden
        className={`fixed inset-0 z-[60] bg-[var(--g-0)] ${inert}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.6 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        onClick={requestClose}
      />

      <m.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={TITLE_ID}
        data-plate="graphite"
        data-reveal
        tabIndex={-1}
        className={`fixed inset-0 z-[60] focus-visible:outline-none lg:left-auto lg:w-[min(920px,calc(100vw-6rem))] ${inert}`}
        initial={away}
        animate={{ x: '0%', y: '0%' }}
        exit={{ ...away, transition: { duration: 0.3, ease: EASE_INOUT } }}
        transition={{ duration: 0.5, ease: EASE_OUT }}
      >
        {/* The surface colour sits one level in: on the plate element itself
            the [data-plate] background would win. */}
        <div className="flex h-full flex-col bg-surface lg:border-l lg:border-line">
          <div className="flex h-14 flex-none items-center justify-between gap-3 border-b border-line pl-5 pr-1.5 lg:pl-8 lg:pr-2.5">
            {/* Polite live region: previous / next announce where they landed. */}
            <p aria-live="polite" aria-atomic="true" className="t-label min-w-0 truncate text-t3">
              {code} <span className="ml-1.5 text-t1">{name}</span>
            </p>
            <div className="flex flex-none items-center">
              {hasNeighbours && (
                <>
                  <IconButton
                    label={`Previous: ${previous.name}`}
                    onClick={() => replace(previous.target)}
                  >
                    <ChevronLeft aria-hidden size={20} strokeWidth={1.5} />
                  </IconButton>
                  <IconButton label={`Next: ${next.name}`} onClick={() => replace(next.target)}>
                    <ChevronRight aria-hidden size={20} strokeWidth={1.5} />
                  </IconButton>
                </>
              )}
              <IconButton label="Close" onClick={requestClose}>
                <X aria-hidden size={20} strokeWidth={1.5} />
              </IconButton>
            </div>
          </div>

          <div
            ref={bodyRef}
            tabIndex={-1}
            data-lenis-prevent
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain focus-visible:outline-none"
          >
            {/* Keyed by entry: previous / next swaps the content and fades it in. */}
            <m.div
              key={id}
              data-reveal
              className="px-5 pb-16 pt-8 lg:px-8 lg:pb-20 lg:pt-10"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: DUR.swap, ease: 'easeOut' }}
            >
              {entry.kind === 'project' ? (
                <ProjectDetail project={entry.item} />
              ) : (
                <VehicleDetail vehicle={entry.item} />
              )}

              <div className="mt-12 space-y-10">
                {item.images.map((image, i) => (
                  <Figure key={image.src} image={image} index={i} total={item.images.length} />
                ))}
              </div>
            </m.div>
          </div>
        </div>
      </m.div>
    </>
  );
}

/**
 * The single detail view for projects and cars. What is open comes from
 * InspectorContext (and so from the URL); this file only draws the dialog
 * and runs its behaviour: scroll lock, focus, keys.
 */
export default function Inspector() {
  const { target } = useInspector();
  const entry = useMemo(() => resolve(target), [target]);
  const [desktop, setDesktop] = useState(false);

  // Lives out here, on the always-mounted part, so the axis is already
  // known by the time a dialog opens.
  useEffect(() => {
    const query = window.matchMedia('(min-width: 1024px)');
    const sync = () => setDesktop(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  return (
    <AnimatePresence>
      {entry && <Dialog key="inspector" entry={entry} desktop={desktop} />}
    </AnimatePresence>
  );
}
