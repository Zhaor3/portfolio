import Frame from '@/components/ui/Frame';
import MaskText from '@/components/ui/MaskText';
import Reveal from '@/components/ui/Reveal';
import { InspectorLink, type InspectorTarget } from '@/components/inspector/InspectorContext';
import { projects, type Project } from '@/data/projects';

type Milestone = NonNullable<Project['progress']>[number];

/**
 * Small outlined tag for work that is still under way. Shared with the
 * index rows (Register) and the Inspector title.
 */
export function InProgressTag({ className = '' }: { className?: string }) {
  return (
    <span
      className={`t-label inline-flex h-6 flex-none items-center border border-line-strong px-2 text-t2 ${className}`}
    >
      In progress
    </span>
  );
}

/** Ruled label / value rows. Shared with the Inspector. */
export function MetaList({
  rows,
  className = '',
}: {
  rows: readonly { label: string; value: string }[];
  className?: string;
}) {
  return (
    <dl className={`border-t border-line ${className}`}>
      {rows.map((row) => (
        <div
          key={row.label}
          className="grid grid-cols-[7rem_minmax(0,1fr)] items-baseline gap-x-4 border-b border-line py-3"
        >
          <dt className="t-label text-t3">{row.label}</dt>
          <dd className="t-small text-t1">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

const MILESTONE = {
  done: { word: 'Done', spoken: 'Completed', box: 'bg-t1', label: 'text-t1', state: 'text-t3' },
  active: {
    word: 'Now',
    spoken: 'In progress now',
    box: 'bg-signal',
    label: 'text-t1',
    state: 'text-t1',
  },
  next: {
    word: 'Next',
    spoken: 'Not started yet',
    box: 'border border-line-strong',
    label: 'text-t3',
    state: 'text-t3',
  },
} as const;

/**
 * Milestones of in-progress work, in order: filled = done, signal = being
 * worked on now, outlined = not started. Shared with the Inspector.
 */
export function Milestones({
  items,
  className = '',
}: {
  items: readonly Milestone[];
  className?: string;
}) {
  const done = items.filter((item) => item.state === 'done').length;

  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-4 pb-3">
        <p className="t-label text-t3">Milestones</p>
        <p className="t-data text-t3">
          {done} / {items.length} done
        </p>
      </div>
      <ol aria-label="Milestones" className="border-t border-line">
        {items.map((item) => {
          const look = MILESTONE[item.state];
          return (
            <li key={item.label} className="flex items-baseline gap-3 border-b border-line py-3">
              <span aria-hidden className={`h-2.5 w-2.5 flex-none ${look.box}`} />
              <span className={`t-small min-w-0 flex-1 ${look.label}`}>{item.label}</span>
              <span aria-hidden className={`t-label flex-none ${look.state}`}>
                {look.word}
              </span>
              <span className="sr-only">({look.spoken})</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function BenchBlock({ project }: { project: Project }) {
  const target: InspectorTarget = { kind: 'project', id: project.id };
  const [lead, ...others] = project.images;
  const titleId = `bench-${project.id}`;

  return (
    <article aria-labelledby={titleId}>
      <Reveal className="rule-t flex min-h-12 flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3">
        <p className="t-label flex items-center gap-2.5 text-t1">
          <span className="dot" aria-hidden />
          On the bench · in progress
        </p>
        <p className="t-data text-t3">{project.period}</p>
      </Reveal>

      <div className="grid-12 gap-y-12 pt-8 lg:pt-14">
        <div className="col-span-4 lg:col-span-5">
          <MaskText as="h3" id={titleId} className="t-h3" lines={[project.title]} />

          <Reveal delay={0.08}>
            <p className="t-body mt-6 max-w-[62ch] text-t2">{project.description}</p>
            <MetaList
              className="mt-8"
              rows={[
                { label: 'Role', value: project.role },
                { label: 'Status', value: project.outcome },
              ]}
            />
          </Reveal>

          {project.progress && project.progress.length > 0 && (
            <Reveal>
              <Milestones className="mt-10" items={project.progress} />
            </Reveal>
          )}

          <Reveal>
            <InspectorLink target={target} className="btn btn-outline mt-10">
              Open project
              <span className="sr-only">: {project.title}</span>
            </InspectorLink>
          </Reveal>
        </div>

        {/* Shorter than the text column on desktop, so it rides along beside it. */}
        <Reveal
          delay={0.12}
          className="col-span-4 lg:sticky lg:top-[calc(var(--bar-h)+2rem)] lg:col-span-6 lg:col-start-7 lg:self-start"
        >
          <figure>
            <InspectorLink
              target={target}
              aria-label={`Open project: ${project.short}`}
              className="block border border-line transition-colors duration-200 hover:border-line-strong"
            >
              <Frame
                image={lead}
                ratio="16 / 9"
                fit="contain"
                marks
                sizes="(min-width:1024px) 50vw, 100vw"
              />
            </InspectorLink>
            <figcaption className="t-small mt-3 max-w-[62ch] text-t3">{lead.alt}</figcaption>
          </figure>

          {others.length > 0 && (
            <InspectorLink
              target={target}
              aria-label={`Open project: all ${project.images.length} figures of ${project.short}`}
              className="group mt-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3"
            >
              <div className="flex flex-wrap gap-2">
                {others.map((image) => (
                  <div
                    key={image.src}
                    className="w-24 border border-line transition-colors duration-200 group-hover:border-line-strong"
                  >
                    <Frame image={image} ratio="4 / 3" fit="cover" sizes="96px" />
                  </div>
                ))}
              </div>
              <span className="t-label text-t3 transition-colors duration-200 group-hover:text-t1">
                All {project.images.length} figures
              </span>
            </InspectorLink>
          )}
        </Reveal>
      </div>
    </article>
  );
}

/**
 * Work that is not finished yet, kept apart from the index so it cannot be
 * mistaken for a result. Everything shown comes from the project's own
 * data; nothing here claims more than its `outcome` and `progress` do.
 */
export default function Bench() {
  const ongoing = projects.filter((project) => project.status === 'in-progress');
  if (ongoing.length === 0) return null;

  return (
    // Work.tsx supplies the shell and the spacing around this block.
    <div id="bench" className="scroll-mt-10 space-y-24">
      {ongoing.map((project) => (
        <BenchBlock key={project.id} project={project} />
      ))}
    </div>
  );
}
