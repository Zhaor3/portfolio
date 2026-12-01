import MaskText from '@/components/ui/MaskText';
import Reveal from '@/components/ui/Reveal';
import Seam from '@/components/ui/Seam';
import { featuredProjects, projects } from '@/data/projects';
import { section } from '@/data/sections';
import Bench from './Bench';
import Register from './Register';
import Stage from './Stage';

/** Spelled-out counts for the intro sentence; anything larger stays a numeral. */
const NUMBER_WORDS = [
  'No',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
];

/**
 * Work: the featured stage for skimmers, then the full index and the bench.
 * This file is only the section shell; each block owns its own behaviour and
 * all three sit inside the one `.shell` here.
 */
export default function Work() {
  const { index, label } = section('work');
  const featured = featuredProjects.length;
  const count = NUMBER_WORDS[featured] ?? String(featured);

  return (
    <section id="work" aria-labelledby="work-title" className="py-24 lg:py-36">
      <div className="shell">
        <Seam
          index={index}
          label={label}
          datum={`${projects.length} projects · ${featured} featured`}
        />

        <div className="grid-12 mt-10 items-end gap-y-6 lg:mt-14">
          <MaskText
            as="h2"
            id="work-title"
            className="t-h2 col-span-4 lg:col-span-6"
            lines={['Selected work']}
          />
          <Reveal
            as="p"
            className="t-body col-span-4 max-w-[56ch] text-t2 lg:col-span-5 lg:col-start-7"
          >
            {count} {featured === 1 ? 'project' : 'projects'} in detail, then the full index. Open
            any project for every photo, the role, and the outcome.
          </Reveal>
        </div>

        {/* Direct children, not wrappers: a block that renders nothing
            (no featured or no in-progress work) then leaves no gap behind. */}
        <div className="mt-12 space-y-24 lg:mt-20">
          <Stage />
          <Register />
          <Bench />
        </div>
      </div>
    </section>
  );
}
