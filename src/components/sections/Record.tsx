'use client';

import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import RoleGlyph from '@/components/figures/RoleGlyph';
import MaskText from '@/components/ui/MaskText';
import Reveal from '@/components/ui/Reveal';
import Seam from '@/components/ui/Seam';
import { education, type Education } from '@/data/education';
import { experience, type Experience } from '@/data/experience';
import { profile } from '@/data/profile';
import { section } from '@/data/sections';
import {
  formatDuration,
  formatMonth,
  fromDate,
  monthIndex,
  monthsBetween,
  timeScale,
  type YearMonth,
} from '@/lib/dates';
import {
  AxisGuides,
  AxisHeader,
  Lane,
  monthEnd,
  type LaneLabel,
  type LaneSegment,
} from './TimeAxis';

/* ------------------------------------------------------------------ *
 * The shared scale. Everything below is derived from the data files.
 * ------------------------------------------------------------------ */
const earlier = (a: YearMonth, b: YearMonth) => (monthIndex(a) <= monthIndex(b) ? a : b);
const later = (a: YearMonth, b: YearMonth) => (monthIndex(a) >= monthIndex(b) ? a : b);

const starts = [...experience, ...education].map((entry) => entry.start);
const ends = [...experience, ...education].flatMap((entry) => (entry.end ? [entry.end] : []));

const FIRST_START = starts.reduce(earlier);
/** Also the stand-in for "now" until the browser's clock is read. */
const LATEST_START = starts.reduce(later);

const scale = timeScale(FIRST_START, [...ends, LATEST_START].reduce(later));

// The span the roles cover, for the section's datum: "Sep 2022 – now".
const FIRST_ROLE = experience.map((role) => role.start).reduce(earlier);
const LAST_ROLE_END = experience.some((role) => role.end === null)
  ? 'now'
  : formatMonth(experience.map((role) => role.end ?? role.start).reduce(later));
const ROLE_SPAN = `${formatMonth(FIRST_ROLE)} – ${LAST_ROLE_END}`;

/** The summer that profile.availability describes, as months on the axis. */
const OPEN_SLOT = { start: profile.availability.start, end: profile.availability.end };

/**
 * The current month. Rendering has to be identical on the server and in the
 * browser, so it starts from a month taken from data and is corrected after
 * mount. A clock that is set in the past cannot pull it before that month.
 */
function useNow(): YearMonth {
  const [now, setNow] = useState<YearMonth>(LATEST_START);
  useEffect(() => {
    setNow(later(fromDate(new Date()), LATEST_START));
  }, []);
  return now;
}

/**
 * Experience and education on one time axis.
 *
 * The outer grid has three rows: the experience heading, the role list, and
 * education. The experience section spans the first two as a subgrid, which
 * lets the axis header and the guides be laid over rows two and three: the
 * header is then sticky across both lists while each section stays a real,
 * separate box for anchors and the scroll ruler.
 *
 * Without subgrid support the header sticks from the top of the experience
 * section instead, and the guides are left out.
 */
export default function Record() {
  const now = useNow();
  const exp = section('experience');
  const edu = section('education');

  return (
    <div className="relative grid grid-cols-[minmax(0,1fr)] pb-24 lg:pb-36">
      <div
        aria-hidden
        className="pointer-events-none relative col-start-1 hidden supports-[grid-template-rows:subgrid]:block supports-[grid-template-rows:subgrid]:[grid-row:2/4]"
      >
        <AxisGuides scale={scale} now={now} />
      </div>

      <section
        id={exp.id}
        aria-labelledby="experience-title"
        className="relative col-start-1 row-start-1 supports-[grid-template-rows:subgrid]:grid supports-[grid-template-rows:subgrid]:grid-cols-[minmax(0,1fr)] supports-[grid-template-rows:subgrid]:grid-rows-subgrid supports-[grid-template-rows:subgrid]:[grid-row:1/3]"
      >
        <div className="shell pb-10 pt-24 lg:pb-14 lg:pt-36">
          <Seam
            index={exp.index}
            label={exp.label}
            datum={`${experience.length} roles · ${ROLE_SPAN}`}
          />
          <MaskText
            as="h2"
            id="experience-title"
            className="t-h2 mt-10 lg:mt-16"
            lines={['Research,', 'internships, teams.']}
          />
        </div>

        {/* The top padding is the height of the axis header that lies over it. */}
        <div className="shell pt-10">
          <OpenSlot />
          {experience.map((role) => (
            <RoleEntry key={role.id} role={role} now={now} />
          ))}
        </div>
      </section>

      <section
        id={edu.id}
        aria-labelledby="education-title"
        className="relative col-start-1 row-start-2 supports-[grid-template-rows:subgrid]:row-start-3"
      >
        {/* Opaque, with room under the title, so the guides start clear of it. */}
        <div className="bg-bg pb-6 pt-24 lg:pb-8 lg:pt-32">
          <div className="shell">
            <Seam index={edu.index} label={edu.label} datum={`${education.length} degrees`} />
            <MaskText
              as="h2"
              id="education-title"
              className="t-h3 mt-8 lg:mt-12"
              lines={['Education']}
            />
          </div>
        </div>
        <div className="shell">
          {education.map((degree) => (
            <DegreeEntry key={degree.id} degree={degree} now={now} />
          ))}
        </div>
      </section>

      <div
        aria-hidden
        className="sticky top-bar z-10 col-start-1 self-start bg-bg [grid-row:1/3] supports-[grid-template-rows:subgrid]:[grid-row:2/4]"
      >
        <AxisHeader scale={scale} now={now} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Lanes
 * ------------------------------------------------------------------ */

/** A computed duration, set beside its bar. Mono, so its width is its length in ch. */
function durationLabel(months: number): LaneLabel {
  const text = formatDuration(months);
  return { node: text, width: `${text.length}ch`, className: 't-data pb-px leading-none text-t3' };
}

/**
 * "1 year 4 months": the same duration in words. The lanes are hidden from
 * screen readers, which get this after the dates instead of "1 yr 4 mo".
 */
function spokenDuration(months: number): string {
  const count = (n: number, unit: string) => (n === 0 ? [] : [`${n} ${unit}${n === 1 ? '' : 's'}`]);
  return [...count(Math.floor(months / 12), 'year'), ...count(months % 12, 'month')].join(' ');
}

/** Letter-spacing of .t-label in em, needed to state the width of a label set in it. */
const LABEL_TRACKING = 0.08;

/** The first lane: the summer that is still free. The whole row is the link. */
function OpenSlot() {
  const text = profile.availability.short;
  return (
    <a href={`#${section('contact').id}`} className="group block pt-4">
      <Lane
        marker
        segments={[{ ...scale.bar(OPEN_SLOT.start, OPEN_SLOT.end), kind: 'dashed' }]}
        label={{
          node: (
            <span className="link group-hover:[background-size:100%_1px,100%_1px] group-focus-visible:[background-size:100%_1px,100%_1px]">
              {text}
            </span>
          ),
          width: `(${text.length}ch + ${+(text.length * LABEL_TRACKING).toFixed(2)}em)`,
          className: 't-label pb-1 text-t1',
        }}
      />
    </a>
  );
}

/** No-break space before the dot, so a wrapped line of skills never starts with a separator. */
const SEPARATOR = '\u00A0· ';

/**
 * The copy column of an entry. One measure for everything in it (about 62
 * characters of body text), so the summary, the rules of the list and the
 * skills line share a right edge.
 */
const COPY = 'col-span-4 max-w-[34rem] lg:col-span-8 lg:col-start-5';

/** The same column for a role, which gives its last two columns to a drawing. */
const ROLE_COPY = 'col-span-4 max-w-[34rem] lg:col-span-6 lg:col-start-5 lg:row-start-1';

/** Employer or school: the largest type in an entry. */
const ENTRY_TITLE =
  'mt-3 text-[1.5rem] font-semibold leading-[1.1] tracking-[-0.02em] [font-variation-settings:"wdth"_108] lg:text-[1.75rem]';

function RoleEntry({ role, now }: { role: Experience; now: YearMonth }) {
  const end = role.end ?? now;
  const months = monthsBetween(role.start, end);
  const titleId = `role-${role.id}`;
  const details = role.details ?? [];
  const skills = role.skills ?? [];
  const hasSkills = skills.length > 0;

  return (
    <article aria-labelledby={titleId} className="pt-10">
      <div aria-hidden>
        <Lane
          segments={[{ ...scale.bar(role.start, end), kind: 'solid', cap: role.end === null }]}
          label={durationLabel(months)}
          now={monthEnd(scale, now)}
        />
      </div>

      <Reveal className="grid-12 gap-y-5 border-b border-line bg-bg pb-8 pt-5">
        {/* The employer is the headline: it is what a skimmer looks for. */}
        <header className="col-span-3 lg:col-span-4">
          <p className="t-data text-t3">
            {role.date}
            <span className="sr-only">, {spokenDuration(months)}</span>
          </p>
          <h3 id={titleId} className={ENTRY_TITLE}>
            {role.org}
          </h3>
          <p className="t-small mt-2 font-medium text-t1">{role.role}</p>
          {role.location && <p className="t-small text-t3">{role.location}</p>}
        </header>

        {/* A small drawing of what the role was about: beside the headline on
            phones, at the far right of the row from lg up. */}
        <div className="col-span-1 col-start-4 row-start-1 w-14 justify-self-end lg:col-span-2 lg:col-start-11 lg:w-24">
          <RoleGlyph id={role.id} />
        </div>

        <div className={`${ROLE_COPY} flex flex-col gap-2`}>
          <p className="flex gap-3 text-[1.0625rem] font-medium leading-snug lg:text-[1.1875rem]">
            {/* Outlined, because the signal fill alone has no edge on a light plate. */}
            <span aria-hidden className="mt-[0.42em] h-2 w-2 flex-none border border-t1 bg-signal" />
            {role.highlight}
          </p>

          {/* Everything else is one click away, so the list stays skimmable. */}
          <details className="group/fold pl-5">
            <summary className="group/summary flex min-h-11 w-fit cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden">
              <span className="t-label link group-hover/summary:[background-size:100%_1px,100%_1px]">
                Details
              </span>
              <Plus
                aria-hidden
                strokeWidth={1.5}
                className="h-3.5 w-3.5 text-t3 transition-transform duration-300 ease-out group-open/fold:rotate-45"
              />
            </summary>
            <div className="flex flex-col gap-6 pb-2 pt-2">
              <p className="t-body text-t2">{role.summary}</p>
              {details.length > 0 && <RuledList items={details} closed={hasSkills} />}
              {hasSkills && (
                <p className="t-label leading-[1.8] text-t3">
                  <span className="sr-only">Skills: </span>
                  {skills.join(SEPARATOR)}
                </p>
              )}
            </div>
          </details>
        </div>
      </Reveal>
    </article>
  );
}

function DegreeEntry({ degree, now }: { degree: Education; now: YearMonth }) {
  const titleId = `degree-${degree.id}`;
  const months = monthsBetween(degree.start, degree.end);
  const notes = degree.notes ?? [];

  return (
    <article aria-labelledby={titleId} className="pt-10">
      <div aria-hidden>
        <Lane
          segments={degreeSegments(degree, now)}
          label={durationLabel(months)}
          now={monthEnd(scale, now)}
        />
      </div>

      <Reveal className="grid-12 gap-y-6 border-b border-line bg-bg pb-10 pt-5">
        <header className="col-span-4">
          <p className="t-data text-t3">
            {degree.date}
            <span className="sr-only">, {spokenDuration(months)}</span>
          </p>
          <h3 id={titleId} className={ENTRY_TITLE}>
            {degree.school}
          </h3>
          <p className="t-small mt-2 text-t1">{degree.degree}</p>
          <p className="t-small text-t3">{degree.location}</p>
        </header>

        <div className={`${COPY} flex flex-col gap-6`}>
          {degree.honors && <p className="t-body">{degree.honors}</p>}
          {notes.length > 0 && <RuledList items={notes} closed={false} />}
        </div>
      </Reveal>
    </article>
  );
}

/**
 * A finished degree is one solid bar. One that is under way is solid up to
 * now and an unfilled outline from there to its expected end.
 */
function degreeSegments(degree: Education, now: YearMonth): LaneSegment[] {
  const whole = scale.bar(degree.start, degree.end);
  if (degree.status === 'completed') return [{ ...whole, kind: 'solid' }];

  const finish = whole.left + whole.width;
  const split = Math.min(Math.max(monthEnd(scale, now), whole.left), finish);
  const segments: LaneSegment[] = [];
  if (split > whole.left) segments.push({ left: whole.left, width: split - whole.left, kind: 'solid' });
  if (finish > split) segments.push({ left: split, width: finish - split, kind: 'outline' });
  return segments;
}

type RuledListProps = {
  items: readonly string[];
  /**
   * Rule under the last item. Left off when the list ends its entry, whose
   * own bottom rule would otherwise double it.
   */
  closed: boolean;
  className?: string;
};

function RuledList({ items, closed, className = '' }: RuledListProps) {
  return (
    <ul className={`t-small text-t2 ${closed ? 'border-b border-line' : ''} ${className}`}>
      {items.map((item) => (
        <li key={item} className="border-t border-line py-3">
          {item}
        </li>
      ))}
    </ul>
  );
}
