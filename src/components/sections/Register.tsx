'use client';

import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { m, useSpring, type MotionValue } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import Frame from '@/components/ui/Frame';
import MaskText from '@/components/ui/MaskText';
import Reveal from '@/components/ui/Reveal';
import { InspectorLink, useInspector } from '@/components/inspector/InspectorContext';
import { InProgressTag } from '@/components/sections/Bench';
import {
  projectCategories,
  projectNumber,
  projects,
  type Project,
  type ProjectCategory,
} from '@/data/projects';
import { EASE_OUT, FOLLOW, IN_VIEW, SNAP } from '@/lib/motion';

type FilterKey = 'all' | ProjectCategory;

const FILTERS: { key: FilterKey; label: string; count: number }[] = [
  { key: 'all', label: 'All', count: projects.length },
  ...projectCategories.map((category) => ({
    key: category.name,
    label: category.short,
    count: projects.filter((project) => project.category === category.name).length,
  })),
];

const CATEGORY_SHORT = new Map(projectCategories.map((category) => [category.name, category.short]));

/**
 * Shared by the column header and every row. The tags column joins at xl:
 * below that it would have to be paid for by truncating titles. The widths
 * leave room for the longest title plus its "In progress" tag from 1024px up.
 */
const COLUMNS =
  'lg:grid-cols-[4rem_minmax(0,1fr)_9rem_6rem_1.5rem] xl:grid-cols-[4rem_minmax(0,11fr)_9rem_minmax(0,5fr)_6rem_1.5rem]';

/** Floating preview: size, distance from the pointer, and viewport margins. */
const PREVIEW = { width: 280, height: 210, gap: 24, edge: 12, top: 72 } as const;

/**
 * The preview stands in for the thumbnails that rows carry below lg, so it
 * is only for a real mouse on the desktop layout.
 */
const PREVIEW_QUERY = '(hover: hover) and (pointer: fine) and (min-width: 1024px)';

type Hover = { id: string | null; active: boolean };

type RowProps = {
  project: Project;
  onEnter: (id: string, event: ReactPointerEvent<HTMLAnchorElement>) => void;
  onOpen: () => void;
};

/**
 * One index row: a single link across the full width. Hover styles are
 * limited to devices that can really hover (no sticky hover after a tap);
 * keyboard focus gets the same treatment everywhere.
 */
const Row = memo(function Row({ project, onEnter, onOpen }: RowProps) {
  const number = projectNumber(project.id);
  const category = CATEGORY_SHORT.get(project.category) ?? project.category;
  const when = project.year ?? project.period;
  const featured = project.featured !== undefined;
  const ongoing = project.status === 'in-progress';

  const marker = (
    <>
      {featured ? (
        <span className="dot mr-2.5" aria-hidden />
      ) : (
        <span className="mr-2.5 inline-block w-2" aria-hidden />
      )}
      {featured && <span className="sr-only">Featured. </span>}
    </>
  );
  const numberClass =
    'transition-colors duration-[180ms] group-focus-visible:text-mark [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-mark';
  const shiftClass =
    'transition-transform duration-[180ms] ease-out group-focus-visible:translate-x-2 [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-2';

  return (
    <InspectorLink
      target={{ kind: 'project', id: project.id }}
      onPointerEnter={(event) => onEnter(project.id, event)}
      onClick={onOpen}
      className="group relative block focus-visible:-outline-offset-2 before:absolute before:inset-0 before:bg-raised before:opacity-0 before:transition-opacity before:duration-[180ms] focus-visible:before:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:hover:before:opacity-100"
    >
      {/* Desktop: one 64px table row. */}
      <div className={`relative hidden h-16 items-center gap-x-6 px-3 lg:grid ${COLUMNS}`}>
        <span className={`t-data whitespace-nowrap text-t3 ${numberClass}`}>
          {marker}
          {number}
        </span>
        <span className={`flex min-w-0 items-center gap-3 ${shiftClass}`}>
          <span className="t-h4 truncate text-t1">{project.title}</span>
          {ongoing && <InProgressTag />}
        </span>
        <span className="t-label truncate text-t3">{category}</span>
        <span className="t-label hidden truncate text-t3 xl:block">
          {project.tags.slice(0, 3).join(' · ')}
        </span>
        <span className="t-data truncate text-right text-t3">{when}</span>
        <ArrowUpRight
          aria-hidden
          size={18}
          strokeWidth={1.5}
          className="justify-self-end text-t1 opacity-0 transition-opacity duration-[180ms] group-focus-visible:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"
        />
      </div>

      {/* Below lg: two lines and a thumbnail. */}
      <div className="relative flex min-h-[72px] items-center gap-4 py-3.5 lg:hidden">
        <div className="grid min-w-0 flex-1 grid-cols-[2.75rem_minmax(0,1fr)] items-baseline gap-y-1.5">
          <span className={`t-data whitespace-nowrap text-t3 ${numberClass}`}>
            {marker}
            {number}
          </span>
          <span className={`t-h4 text-t1 ${shiftClass}`}>
            {project.title}
            {/* An en space rather than a margin: it separates the two for
                readers and copy/paste, and stays behind when the tag wraps. */}
            {ongoing && ' '}
            {ongoing && <InProgressTag />}
          </span>
          <span className="t-label col-start-2 text-t3">
            {category} · {when}
          </span>
        </div>
        {/* The link is already named by the title; the Inspector carries the alt text. */}
        <div className="w-14 flex-none" aria-hidden>
          <Frame image={project.images[0]} ratio="4 / 3" fit="cover" sizes="56px" />
        </div>
      </div>
    </InspectorLink>
  );
});

/**
 * Lead image of the hovered row, following the pointer. Every lead image is
 * stacked here once the list has been entered, so moving between rows is a
 * cross-fade with nothing left to load.
 */
function Preview({
  x,
  y,
  shown,
  id,
}: {
  x: MotionValue<number>;
  y: MotionValue<number>;
  shown: boolean;
  id: string | null;
}) {
  // Portalled so `position: fixed` and z-30 hold whatever wraps the index.
  return createPortal(
    <m.div
      aria-hidden
      data-reveal
      className="pointer-events-none fixed left-0 top-0 z-30 overflow-hidden border border-line-strong bg-surface"
      style={{ x, y, width: PREVIEW.width, height: PREVIEW.height }}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: shown ? 1 : 0, scale: shown ? 1 : 0.96 }}
      transition={{ duration: 0.2, ease: EASE_OUT }}
    >
      {projects.map((project) => (
        <div
          key={project.id}
          className={`absolute inset-0 transition-opacity duration-200 ${
            project.id === id ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <Frame image={project.images[0]} ratio="4 / 3" fit="cover" sizes="280px" />
        </div>
      ))}
    </m.div>,
    document.body,
  );
}

/**
 * The full project index, in data order: a filterable ruled table where
 * every row opens the Inspector.
 */
export default function Register() {
  const { target } = useInspector();
  const [view, setView] = useState<{ filter: FilterKey; swap: number }>({ filter: 'all', swap: 0 });
  const [bar, setBar] = useState<{ x: number; y: number; width: number } | null>(null);
  const [hover, setHover] = useState<Hover>({ id: null, active: false });
  const [armed, setArmed] = useState(false);

  const filtersRef = useRef<HTMLDivElement>(null);
  const pointer = useRef({ preview: false, reduced: false });
  const x = useSpring(0, FOLLOW);
  const y = useSpring(0, FOLLOW);

  const visible =
    view.filter === 'all' ? projects : projects.filter((p) => p.category === view.filter);
  const activeLabel = FILTERS.find((f) => f.key === view.filter)?.label ?? '';

  // Underline position, measured from the pressed button. Re-measured when
  // the row wraps or the web font swaps in.
  useEffect(() => {
    const group = filtersRef.current;
    if (!group) return;

    const measure = () => {
      const button = group.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!button) return;
      const next = {
        x: button.offsetLeft,
        y: button.offsetTop + button.offsetHeight - 2,
        width: button.offsetWidth,
      };
      setBar((prev) =>
        prev && prev.x === next.x && prev.y === next.y && prev.width === next.width ? prev : next,
      );
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(group);
    group.querySelectorAll('button').forEach((button) => observer.observe(button));
    return () => observer.disconnect();
  }, [view.filter]);

  useEffect(() => {
    const preview = window.matchMedia(PREVIEW_QUERY);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      pointer.current = { preview: preview.matches, reduced: reduced.matches };
      if (!preview.matches) setHover((prev) => (prev.active ? { ...prev, active: false } : prev));
    };
    sync();
    preview.addEventListener('change', sync);
    reduced.addEventListener('change', sync);
    return () => {
      preview.removeEventListener('change', sync);
      reduced.removeEventListener('change', sync);
    };
  }, []);

  const hide = useCallback(() => {
    setHover((prev) => (prev.active ? { ...prev, active: false } : prev));
  }, []);

  const choose = (filter: FilterKey) => {
    setView((prev) => (prev.filter === filter ? prev : { filter, swap: prev.swap + 1 }));
    hide();
  };

  /** Beside the pointer; flips to its left near the right edge, never under the top bar. */
  const place = (event: ReactPointerEvent, snap: boolean) => {
    const { width, height, gap, edge, top } = PREVIEW;
    const viewportWidth = document.documentElement.clientWidth;
    const fitsRight = event.clientX + gap + width + edge <= viewportWidth;
    const left = fitsRight ? event.clientX + gap : Math.max(edge, event.clientX - gap - width);
    const lowest = Math.max(top, window.innerHeight - height - edge);
    const upper = Math.min(Math.max(event.clientY - height / 2, top), lowest);

    // `set` springs towards the point; `jump` after it lands there at once.
    x.set(left);
    y.set(upper);
    if (snap) {
      x.jump(left);
      y.jump(upper);
    }
  };

  const usesPreview = (event: ReactPointerEvent) =>
    pointer.current.preview && event.pointerType !== 'touch';

  const enterList = (event: ReactPointerEvent) => {
    if (!usesPreview(event)) return;
    // Start at the pointer instead of flying in from wherever it last was.
    place(event, true);
    setArmed(true);
  };

  const moveInList = (event: ReactPointerEvent) => {
    if (!usesPreview(event)) return;
    place(event, pointer.current.reduced);
  };

  const enterRow = useCallback((id: string, event: ReactPointerEvent<HTMLAnchorElement>) => {
    if (!pointer.current.preview || event.pointerType === 'touch') return;
    setHover((prev) => (prev.active && prev.id === id ? prev : { id, active: true }));
  }, []);

  return (
    // Work.tsx supplies the shell and the spacing around this block.
    <div id="index" className="scroll-mt-10">
      <div className="flex items-end justify-between gap-6">
        <MaskText as="h3" className="t-h3" lines={['Index']} />
        <Reveal as="p" className="t-label flex items-center gap-2.5 pb-1 text-t3">
          <span className="dot" aria-hidden />
          Featured
        </Reveal>
      </div>

      <Reveal className="mt-8 lg:mt-10">
        <div
          ref={filtersRef}
          role="group"
          aria-label="Filter projects by category"
          className="relative flex flex-wrap gap-x-7"
        >
          {FILTERS.map((filter) => {
            const active = filter.key === view.filter;
            return (
              <button
                key={filter.key}
                type="button"
                aria-pressed={active}
                onClick={() => choose(filter.key)}
                className={`t-label flex h-11 items-center gap-2 whitespace-nowrap transition-colors duration-[180ms] ${
                  active ? 'text-t1' : 'text-t3 hover:text-t1'
                }`}
              >
                {filter.label}
                <span className="text-t3">{filter.count}</span>
                <span className="sr-only">projects</span>
              </button>
            );
          })}
          {/* A 1px sliver stretched with scaleX, so the slide is transform-only. */}
          {bar && (
            <m.span
              aria-hidden
              className="pointer-events-none absolute left-0 top-0 h-0.5 w-px origin-left bg-signal"
              initial={false}
              animate={{ x: bar.x, y: bar.y, scaleX: bar.width }}
              transition={SNAP}
            />
          )}
        </div>
      </Reveal>

      {/* The filter name is included so two categories of equal size still announce. */}
      <p role="status" aria-live="polite" className="sr-only">
        {visible.length} {visible.length === 1 ? 'project' : 'projects'}, {activeLabel}
      </p>

      <div
        aria-hidden
        className={`t-label hidden h-10 items-center gap-x-6 border-t border-line px-3 text-t3 lg:grid ${COLUMNS}`}
      >
        <span>
          <span className="mr-2.5 inline-block w-2" />
          No.
        </span>
        <span>Project</span>
        <span>Category</span>
        <span className="hidden xl:block">Tags</span>
        <span className="text-right">Year</span>
        <span />
      </div>

      <ol
        className="border-t border-line"
        onPointerEnter={enterList}
        onPointerMove={moveInList}
        onPointerLeave={hide}
      >
        {visible.map((project, i) => (
          // Keyed by the filter change as well, so a new selection fades in
          // from scratch instead of animating rows to new places.
          <m.li
            key={`${view.swap}:${project.id}`}
            data-reveal
            className="border-b border-line"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={IN_VIEW}
            transition={
              view.swap === 0
                ? { duration: 0.5, delay: Math.min(i, 6) * 0.04, ease: 'easeOut' }
                : { duration: 0.25, delay: i * 0.02, ease: 'easeOut' }
            }
          >
            <Row project={project} onEnter={enterRow} onOpen={hide} />
          </m.li>
        ))}
      </ol>

      {armed && <Preview x={x} y={y} shown={hover.active && target === null} id={hover.id} />}
    </div>
  );
}
