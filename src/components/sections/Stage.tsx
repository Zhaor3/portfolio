'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { m, useInView } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { InspectorLink, type InspectorTarget } from '@/components/inspector/InspectorContext';
import Frame from '@/components/ui/Frame';
import Reveal from '@/components/ui/Reveal';
import { featuredProjects, projectCategories, projectNumber, type Project } from '@/data/projects';
import { DUR, EASE_OUT, IN_VIEW } from '@/lib/motion';
import { scrollToTarget } from '@/lib/scroll';

type Selection = {
  active: number;
  /** The plate that was active before this one; null until the first change. */
  previous: number | null;
  /** +1 when the last change moved to a later plate, -1 to an earlier one. */
  dir: 1 | -1;
};

/** Matches Tailwind's `lg` breakpoint: the sticky figure only exists from here up. */
const DESKTOP = '(min-width: 1024px)';

/**
 * Observer root: everything above the middle of the viewport, however far up.
 * A plain mid-viewport line ('-50% 0px -50% 0px') reports nothing when a nav
 * jump or a restored scroll position clears the whole stage in one frame, and
 * the figure would then show the wrong project on the way back in.
 */
const ABOVE_MIDLINE = '20000% 0px -50% 0px';

/** The sticky area is the viewport below the top bar, less a 2rem margin top and bottom. */
const STICKY = {
  top: 'calc(var(--bar-h) + 2rem)',
  height: 'calc(100svh - var(--bar-h) - 4rem)',
} as const;

/**
 * As wide as its column, unless a 4:3 box that wide (plus 3.5rem for the
 * caption row) would be taller than the sticky area.
 */
const FIGURE_WIDTH = 'min(100%, calc((100svh - var(--bar-h) - 7.5rem) * 4 / 3))';

const TRAVEL = { duration: DUR.reveal, ease: EASE_OUT } as const;

const pad = (n: number) => String(n).padStart(2, '0');

const targetOf = (project: Project): InspectorTarget => ({ kind: 'project', id: project.id });

/**
 * The skimmer's path through the featured projects.
 *
 * From lg up, one text "plate" per project scrolls past in normal flow on
 * the left while a single sticky figure on the right shows the lead image of
 * whichever plate is crossing the middle of the viewport. It is plain sticky
 * positioning; the scroll is never taken over. Below lg there is no sticky
 * figure and every plate carries its own image.
 */
export default function Stage() {
  const [{ active, previous, dir }, setSelection] = useState<Selection>({
    active: 0,
    previous: null,
    dir: 1,
  });
  const [reduced, setReduced] = useState(false);
  const plates = useRef<(HTMLLIElement | null)[]>([]);

  // Read after mount so server and client render the same markup. It only
  // changes how an image swap is timed, never what is rendered.
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  // The active plate is the one crossing mid-viewport. Only watched while the
  // sticky figure exists, so phones never animate a figure they cannot see.
  useEffect(() => {
    const desktop = window.matchMedia(DESKTOP);
    let observer: IntersectionObserver | null = null;

    const sync = () => {
      observer?.disconnect();
      observer = null;
      if (!desktop.matches) return;

      // A plate has "passed" once its top edge is above the middle of the
      // viewport; the active plate is the last one that has. Inside the
      // stage that is the plate on the line, and before or after it the
      // nearest end.
      const passed = plates.current.map(() => false);
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const index = plates.current.indexOf(entry.target as HTMLLIElement);
            if (index >= 0) passed[index] = entry.isIntersecting;
          }
          const next = Math.max(0, passed.lastIndexOf(true));
          setSelection((now) =>
            now.active === next
              ? now
              : { active: next, previous: now.active, dir: next > now.active ? 1 : -1 },
          );
        },
        { rootMargin: ABOVE_MIDLINE, threshold: 0 },
      );
      for (const plate of plates.current) {
        if (plate) observer.observe(plate);
      }
    };

    sync();
    desktop.addEventListener('change', sync);
    return () => {
      desktop.removeEventListener('change', sync);
      observer?.disconnect();
    };
  }, []);

  if (featuredProjects.length === 0) return null;

  const total = pad(featuredProjects.length);
  const current = featuredProjects[active];

  // Centre the plate on the middle of the viewport, which is exactly where
  // the observer's line sits, so the plate that was asked for becomes active.
  const show = (index: number) => {
    const plate = plates.current[index];
    if (!plate) return;
    const rect = plate.getBoundingClientRect();
    const centred = window.scrollY + rect.top + rect.height / 2 - window.innerHeight / 2;
    scrollToTarget(Math.max(0, centred));
  };

  return (
    <div className="grid-12">
      <div className="col-span-4 lg:col-span-5">
        <a href="#index" className="link t-label inline-block bg-origin-content py-4 text-t2">
          Skip to the full index
        </a>

        <ol aria-label="Featured projects">
          {featuredProjects.map((project, i) => (
            <li
              key={project.id}
              ref={(el) => {
                plates.current[i] = el;
              }}
              // Dimmed, not hidden; the attribute lets the no-JS rule lift the dimming.
              data-reveal
              style={{ transitionDuration: `${DUR.swap}s` }}
              className={`transition-opacity max-lg:border-t max-lg:border-line max-lg:py-12 max-lg:first:border-t-0 max-lg:first:pt-4 max-lg:last:pb-0 lg:flex lg:min-h-[72svh] lg:flex-col lg:justify-center lg:py-12 lg:has-[:focus-visible]:opacity-100 ${
                i === active ? 'lg:opacity-100' : 'lg:opacity-60'
              }`}
            >
              <PlateFigure project={project} reduced={reduced} />
              <PlateText project={project} position={`${pad(i + 1)} / ${total}`} />
            </li>
          ))}
        </ol>
      </div>

      <div className="hidden lg:col-span-6 lg:col-start-7 lg:block">
        <div className="sticky flex flex-col justify-center" style={STICKY}>
          <figure style={{ width: FIGURE_WIDTH }}>
            <div className="relative">
              <InspectorLink
                target={targetOf(current)}
                aria-label={`Open ${current.title}`}
                className="group relative isolate block aspect-[4/3] overflow-hidden bg-surface"
              >
                {/* The link is named by its label and the caption carries the
                    description, so the stack itself stays out of the reading order. */}
                <div aria-hidden className="absolute inset-0">
                  {featuredProjects.map((project, i) => {
                    const phase: Phase =
                      i === active
                        ? previous === null
                          ? 'rest'
                          : 'in'
                        : i === previous
                          ? 'out'
                          : 'hidden';
                    return (
                      <Wipe
                        key={project.id}
                        phase={phase}
                        dir={dir}
                        reduced={reduced}
                        className={`absolute inset-0 ${
                          i === active ? 'z-[2]' : i === previous ? 'z-[1]' : 'z-0'
                        }`}
                      >
                        <Frame
                          image={project.images[0]}
                          ratio="4 / 3"
                          sizes="(min-width: 1024px) 50vw, 100vw"
                          marks={false}
                          priority={i === 0}
                          className="h-full w-full"
                        />
                      </Wipe>
                    );
                  })}
                </div>
                <FigureMarks />
              </InspectorLink>

              <div
                role="group"
                aria-label="Jump to a featured project"
                className="absolute right-full top-0 flex h-full flex-col justify-center"
              >
                {featuredProjects.map((project, i) => (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => show(i)}
                    aria-label={`Show ${project.short}`}
                    aria-current={i === active ? 'true' : undefined}
                    className="group/tick flex h-7 w-7 items-center justify-end pr-1.5"
                  >
                    <span
                      aria-hidden
                      style={{ transitionDuration: `${DUR.swap}s` }}
                      className={`block w-5 origin-right transition-transform ease-out ${
                        i === active
                          ? 'h-0.5 bg-signal'
                          : 'h-px scale-x-[0.4] bg-t3 group-hover/tick:scale-x-[0.7] group-hover/tick:bg-t1'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <figcaption className="mt-3 flex items-baseline justify-between gap-6">
              <span className="t-label shrink-0">
                Fig. {pad(active + 1)} / {total}
              </span>
              <span className="t-small min-w-0 truncate text-t3">{current.images[0].alt}</span>
            </figcaption>
          </figure>
        </div>
      </div>
    </div>
  );
}

/** The text block of one project. The same markup serves every breakpoint. */
function PlateText({ project, position }: { project: Project; position: string }) {
  const category =
    projectCategories.find((c) => c.name === project.category)?.short ?? project.category;

  return (
    <Reveal>
      <p className="t-label flex items-baseline gap-3">
        <span>{position}</span>
        <span className="text-t3">{category}</span>
        {/* Cross-reference to the project's row in the full index. */}
        <span className="ml-auto text-t3">Index {projectNumber(project.id)}</span>
      </p>

      <h3 className="t-h3 mt-5">{project.title}</h3>
      <p className="t-data mt-3 text-t3">
        {project.context} · {project.period}
      </p>

      <p className="t-body mt-6 flex items-baseline gap-3 font-medium text-t1">
        <span className="dot" aria-hidden />
        {project.outcome}
      </p>
      <p className="t-body mt-4 max-w-[46ch] text-t2">{project.description}</p>
      <p className="t-label mt-6 leading-[1.7] text-t3">{project.tags.join(' · ')}</p>

      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
        <InspectorLink target={targetOf(project)} className="btn btn-outline">
          Open project
          <span className="sr-only">: {project.title}</span>
        </InspectorLink>
        {project.links?.map((link) => {
          const external = /^https?:\/\//.test(link.href);
          return (
            <a
              key={link.href}
              href={link.href}
              {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              className="link t-label inline-flex items-center gap-1.5 bg-origin-content py-4"
            >
              {link.label}
              {external && (
                <>
                  <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden />
                  <span className="sr-only">(opens in a new tab)</span>
                </>
              )}
            </a>
          );
        })}
      </div>
    </Reveal>
  );
}

/** Below lg each plate carries its own lead image, wiped in once on entry. */
function PlateFigure({ project, reduced }: { project: Project; reduced: boolean }) {
  // The trigger is this unclipped wrapper: the layers inside start out
  // transparent and then clipped, and a clipped element never reports as
  // intersecting. Hidden from lg up, where it therefore never fires.
  const trigger = useRef<HTMLDivElement>(null);
  const seen = useInView(trigger, IN_VIEW);

  return (
    <div ref={trigger} className="mb-8 lg:hidden">
      <InspectorLink
        target={targetOf(project)}
        className="relative block aspect-[4/3] overflow-hidden bg-surface"
      >
        <span className="sr-only">Open {project.title}. </span>
        <Wipe phase={seen ? 'in' : 'hidden'} dir={1} reduced={reduced} className="h-full">
          <Frame image={project.images[0]} ratio="4 / 3" sizes="100vw" className="h-full w-full" />
        </Wipe>
      </InspectorLink>
    </div>
  );
}

/**
 * rest    shown, never animated (the server-rendered first image)
 * in      shown, wiping in over whatever is underneath
 * out     fading away underneath the incoming layer
 * hidden  transparent, waiting
 */
type Phase = 'rest' | 'in' | 'out' | 'hidden';

type WipeProps = {
  phase: Phase;
  /** +1 opens from the bottom edge upward, -1 from the top edge downward. */
  dir: 1 | -1;
  reduced: boolean;
  className?: string;
  children: ReactNode;
};

/**
 * A counter-translating wipe. The outer box is a window that slides in from
 * one edge while its child slides the opposite way by the same amount, so
 * the picture holds still and only the window's edge travels across it.
 * Place it inside an overflow-hidden box of the same size.
 *
 * A hidden layer waits in place at opacity 0 rather than parked outside the
 * box: a fully clipped lazy image would not begin loading until its wipe had
 * already started.
 */
function Wipe({ phase, dir, reduced, className = '', children }: WipeProps) {
  const entering = phase === 'in';
  const shown = entering || phase === 'rest';

  // Normally an incoming layer is opaque from the first frame and the moving
  // edge does the revealing. Under reduced motion MotionConfig drops the
  // transforms, so the layer gets a short fade of its own instead of a cut.
  const fade = phase === 'out' ? DUR.swap : entering && reduced ? DUR.state : 0;

  return (
    <m.div
      data-reveal
      className={`overflow-hidden ${className}`}
      initial={false}
      animate={{
        opacity: shown ? 1 : 0,
        y: entering ? [`${dir * 100}%`, '0%'] : '0%',
      }}
      transition={{ opacity: { duration: fade, ease: 'linear' }, y: TRAVEL }}
    >
      <m.div
        className="h-full w-full"
        initial={false}
        animate={{
          y: entering ? [`${-dir * 100}%`, '0%'] : '0%',
          scale: entering ? [1.04, 1] : 1,
        }}
        transition={TRAVEL}
      >
        {children}
      </m.div>
    </m.div>
  );
}

// Each mark steps 4px toward its own corner while the figure is hovered or focused.
const MARKS = [
  {
    edges: 'border-l border-t',
    place:
      'left-2 top-2 group-hover:-translate-x-1 group-hover:-translate-y-1 group-focus-visible:-translate-x-1 group-focus-visible:-translate-y-1',
  },
  {
    edges: 'border-r border-t',
    place:
      'right-2 top-2 group-hover:translate-x-1 group-hover:-translate-y-1 group-focus-visible:translate-x-1 group-focus-visible:-translate-y-1',
  },
  {
    edges: 'border-b border-l',
    place:
      'bottom-2 left-2 group-hover:-translate-x-1 group-hover:translate-y-1 group-focus-visible:-translate-x-1 group-focus-visible:translate-y-1',
  },
  {
    edges: 'border-b border-r',
    place:
      'bottom-2 right-2 group-hover:translate-x-1 group-hover:translate-y-1 group-focus-visible:translate-x-1 group-focus-visible:translate-y-1',
  },
] as const;

/**
 * Corner registration ticks for the sticky figure, drawn above the image
 * stack. Each is a light hairline backed by a dark one: the marks lie over
 * arbitrary photographs, and a single tone disappears on half of them.
 */
function FigureMarks() {
  return (
    <span aria-hidden>
      {MARKS.map(({ edges, place }) => (
        <span
          key={edges}
          style={{ transitionDuration: `${DUR.state}s` }}
          className={`pointer-events-none absolute z-[3] h-2 w-2 border-bg transition-transform ease-out ${edges} ${place}`}
        >
          <span className={`absolute inset-0 border-t2 ${edges}`} />
        </span>
      ))}
    </span>
  );
}
