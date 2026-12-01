'use client';

import { Fragment, useRef, type ComponentType } from 'react';
import { m, useScroll, useTransform, type MotionValue } from 'framer-motion';
import EncoderFigure from '@/components/figures/EncoderFigure';
import LinkageFigure from '@/components/figures/LinkageFigure';
import StepFigure from '@/components/figures/StepFigure';
import MaskText from '@/components/ui/MaskText';
import Reveal from '@/components/ui/Reveal';
import Seam from '@/components/ui/Seam';
import { education } from '@/data/education';
import { experience } from '@/data/experience';
import { profile } from '@/data/profile';
import { projectCategories, projects } from '@/data/projects';
import { section } from '@/data/sections';
import { monthIndex } from '@/lib/dates';
import SkillsMatrix from './SkillsMatrix';

/** Where the degrees were earned, oldest first: "Troy, NY → Ann Arbor, MI". */
const route = [...education]
  .sort((a, b) => monthIndex(a.start) - monthIndex(b.start))
  .map((degree) => degree.location)
  .join(' → ');

/* ------------------------------------------------------------------ *
 * The four numbers. All counted from the data files, so they cannot
 * drift from what the rest of the page shows.
 * ------------------------------------------------------------------ */
type Stat = { value: string; label: string; note: string };

/** "University of Michigan · IGMR Lab" → "University of Michigan". */
const institution = (org: string) => org.split(' · ')[0];
const SEPARATOR = ' · ';

const internships = experience.filter((role) => role.kind === 'internship');
const labs = experience.filter((role) => role.kind === 'research');

const stats: Stat[] = [
  {
    value: String(internships.length),
    label: 'Industry internships',
    note: internships.map((role) => role.org).join(SEPARATOR),
  },
  {
    value: String(labs.length),
    label: 'Research labs',
    note: labs.map((role) => institution(role.org)).join(SEPARATOR),
  },
  {
    value: String(projects.length),
    label: 'Projects on this page',
    note: projectCategories.map((category) => category.short).join(SEPARATOR),
  },
  ...education.flatMap((degree) => (degree.stat ? [degree.stat] : [])),
];

/* ------------------------------------------------------------------ *
 * The three drawings, one per pillar in profile.about.pillars.
 * Fig. 1 is the cycloidal drive in the hero.
 * ------------------------------------------------------------------ */
const figures: Record<string, { Figure: ComponentType; caption: string }> = {
  mechanism: { Figure: LinkageFigure, caption: 'Four-bar linkage' },
  control: { Figure: StepFigure, caption: 'Step response, before and after tuning' },
  mechatronics: { Figure: EncoderFigure, caption: 'Encoder ring and its pulse train' },
};
const FIRST_FIGURE = 2;

export default function About() {
  const about = section('about');

  return (
    <section id={about.id} aria-labelledby="about-title" className="py-24 lg:py-36">
      <div className="shell">
        <Seam index={about.index} label={about.label} datum={route} />

        <div className="grid-12 mt-10 items-end gap-y-8 lg:mt-16">
          <MaskText
            as="h2"
            id="about-title"
            className="t-h2 col-span-4 lg:col-span-7"
            lines={['Mechanisms first,', 'then the loop', 'around them.']}
          />
          <ScrubText
            text={profile.about.lead}
            className="t-lead col-span-4 lg:col-span-5 lg:pb-1.5"
          />
        </div>

        <dl className="mt-14 grid grid-cols-2 border-t border-line-strong lg:mt-20 lg:grid-cols-4">
          {stats.map((stat, i) => (
            <Reveal
              key={stat.label}
              delay={i * 0.06}
              className="flex flex-col border-b border-line py-6 even:border-l even:pl-4 lg:border-l lg:py-8 lg:pl-6 lg:first:border-l-0 lg:first:pl-0"
            >
              <dt className="t-small order-2 mt-3 pr-3 font-medium text-t1">{stat.label}</dt>
              <dd className="t-h2 order-1 tabular-nums">{stat.value}</dd>
              <dd className="t-label order-3 mt-2 pr-3 leading-[1.7] text-t3">{stat.note}</dd>
            </Reveal>
          ))}
        </dl>

        <ul className="mt-16 grid gap-x-6 gap-y-14 lg:mt-24 lg:grid-cols-3">
          {profile.about.pillars.map((pillar, i) => {
            const drawing = figures[pillar.id];
            return (
              <Reveal as="li" key={pillar.id} delay={i * 0.08}>
                {drawing && (
                  <figure>
                    <div className="border border-line bg-surface px-4 py-3">
                      <drawing.Figure />
                    </div>
                    <figcaption className="t-label mt-3 text-t3">
                      Fig. {FIRST_FIGURE + i}
                      {SEPARATOR}
                      {drawing.caption}
                    </figcaption>
                  </figure>
                )}
                <h3 className="t-h4 mt-7 lg:text-[1.375rem]">{pillar.title}</h3>
                <p className="t-small mt-2 max-w-[38ch] text-t2">{pillar.proof}</p>
                <p className="t-label mt-4 leading-[1.7] text-t3">
                  <span className="sr-only">Tools: </span>
                  {pillar.tools.join(SEPARATOR)}
                </p>
              </Reveal>
            );
          })}
        </ul>

        <SkillsMatrix />
      </div>
    </section>
  );
}

/** Opacity of a word the scroll has not reached yet. */
const DIM = 0.22;
/** How many word-lengths of scroll one word takes to come up to full strength. */
const SOFTNESS = 4;

/**
 * A paragraph that is "read" by scrolling: each word comes up to full
 * strength as the paragraph travels up the viewport. The words stay ordinary
 * inline text with real spaces between them, so selection, copy/paste and
 * screen readers see one sentence.
 */
function ScrubText({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.5'] });

  const words = text.split(' ');
  // The last word finishes exactly when the paragraph does.
  const slots = words.length + SOFTNESS - 1;

  return (
    <p ref={ref} className={className}>
      {words.map((word, i) => (
        <Fragment key={i}>
          <Word progress={scrollYProgress} from={i / slots} to={(i + SOFTNESS) / slots}>
            {word}
          </Word>
          {i < words.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </p>
  );
}

type WordProps = {
  children: string;
  progress: MotionValue<number>;
  /** The slice of the paragraph's progress over which this word appears. */
  from: number;
  to: number;
};

function Word({ children, progress, from, to }: WordProps) {
  const opacity = useTransform(progress, [from, to], [DIM, 1]);
  return (
    // data-reveal: without JS the words would otherwise stay dim for good.
    <m.span data-reveal className="motion-reduce:!opacity-100" style={{ opacity }}>
      {children}
    </m.span>
  );
}
