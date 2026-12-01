import Reveal from '@/components/ui/Reveal';
import { skillCount, skillGroups } from '@/data/skills';

/**
 * Skills as four ruled columns. The bar and number after a skill are
 * evidence, not a rating: how many projects and roles on this page are
 * tagged with it. Each group is ordered by that count, so the skills with
 * the most work behind them come first; a skill with no tagged work shows
 * no bar at all.
 */
const groups = skillGroups.map((group) => ({
  title: group.title,
  // Array.prototype.sort is stable, so ties keep the order of the data file.
  items: group.items
    .map((skill) => ({ skill, count: skillCount(skill) }))
    .sort((a, b) => b.count - a.count),
}));

const most = Math.max(1, ...groups.flatMap((group) => group.items.map((item) => item.count)));

export default function SkillsMatrix() {
  return (
    <div className="mt-24 lg:mt-36">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <h3 className="t-h3">Skills</h3>
        <p className="t-label leading-[1.6] text-t3">
          ×N = projects and roles on this page that use it
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-x-4 gap-y-12 sm:grid-cols-2 lg:mt-14 lg:grid-cols-4 lg:gap-x-6">
        {groups.map((group, g) => (
          <Reveal key={group.title} delay={g * 0.07}>
            <h4 className="t-label border-t border-line-strong pb-4 pt-3 text-t1">{group.title}</h4>
            <ul className="border-b border-line">
              {group.items.map(({ skill, count }) => (
                <li
                  key={skill.name}
                  className="flex min-h-10 items-center gap-3 border-t border-line py-2.5"
                >
                  <span
                    className={`t-small min-w-0 flex-1 ${count > 0 ? 'font-medium text-t1' : 'text-t2'}`}
                  >
                    {skill.name}
                  </span>
                  {count > 0 && (
                    <>
                      <span aria-hidden className="relative h-1.5 w-14 flex-none bg-raised">
                        <span
                          className="absolute inset-y-0 left-0 bg-t1"
                          style={{ width: `${Math.round((count / most) * 100)}%` }}
                        />
                      </span>
                      <span aria-hidden className="t-data w-7 flex-none text-right text-t3">
                        ×{count}
                      </span>
                      <span className="sr-only">
                        , used in {count} {count === 1 ? 'project or role' : 'projects and roles'}
                      </span>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
