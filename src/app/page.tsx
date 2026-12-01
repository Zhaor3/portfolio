import TopBar from '@/components/chrome/TopBar';
import Ruler from '@/components/chrome/Ruler';
import Hero from '@/components/sections/Hero';
import About from '@/components/sections/About';
import Record from '@/components/sections/Record';
import Work from '@/components/sections/Work';
import Garage from '@/components/sections/Garage';
import Contact from '@/components/sections/Contact';
import Inspector from '@/components/inspector/Inspector';

/**
 * One page, three plates:
 *
 *   graphite  Hero        pinned; the aluminum plate slides over it
 *   aluminum  About, Experience, Education
 *   graphite  Work, Garage
 *   signal    Contact     pinned; the graphite plate lifts off it
 *
 * Section order and ids are defined in src/data/sections.ts.
 */
export default function Home() {
  return (
    <>
      <a href="#about" className="skip-link">
        Skip to content
      </a>
      <TopBar />
      <Ruler />

      <main>
        {/* The hero is sticky inside this wrapper, so it stays put while the
            aluminum plate (z-10, opaque) travels over it. The "top" anchor
            lives here rather than on the hero: a sticky element reports its
            pinned position, so "#top" would not reach the top of the page. */}
        <div id="top" className="relative">
          <Hero />
          <div data-plate="aluminum" className="relative z-10">
            <About />
            <Record />
          </div>
        </div>

        <div data-plate="graphite" className="relative z-10">
          <Work />
          <Garage />
        </div>

        <Contact />
      </main>

      <Inspector />
    </>
  );
}
