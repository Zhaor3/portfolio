# Portfolio

Personal site of Ruoxiang (Simon) Zhao, live at <https://zhaor3.github.io/portfolio/>.

A single-page Next.js 14 static export (React 18, TypeScript, Tailwind, Framer Motion, Lenis), deployed to GitHub Pages by `.github/workflows/deploy.yml` on every push to `main`.

## Run it locally

```bash
npm install
npm run dev        # http://127.0.0.1:3000
npm run build      # static export in ./out
npm run typecheck
```

Node 20.9 or newer.

## Updating content

Everything a visitor reads lives in `src/data/`. Components compute counts, dates, and durations from these files, so nothing else needs editing.

| File | What it holds |
| --- | --- |
| `profile.ts` | Name, headline, availability line, contact links, about text |
| `projects.ts` | All projects. `featured: n` puts one on the stage; `status: 'in-progress'` puts it on the bench |
| `experience.ts`, `education.ts` | Roles and degrees. `start` / `end` (`YYYY-MM`) drive the time axis |
| `skills.ts` | Skill groups; counts are derived from project tags and role skills |
| `vehicles.ts` | The garage |
| `carProfiles.ts` | Side-profile line drawings of the garage cars, in millimetres so they share one scale, keyed by vehicle id |
| `sections.ts` | Section order, used by the nav and the scroll ruler |

Only link repositories that are public. A link to a private repo is a 404 for visitors.

## Adding images

1. Put the source file in `assets/images/<folder>/` (not deployed).
2. Reference it from a data file as `{ src: '<folder>/<file>', alt: '…', kind: 'photo' | 'screen' }`.
3. Run `npm run images`. It writes responsive WebP files to `public/media/` and updates `src/data/media.generated.json`. Commit both.

`npm run brand` regenerates the favicon and the social preview image.

## Structure

```
src/app/            layout, page, global styles (design tokens live in globals.css)
src/components/
  chrome/           top bar, mobile menu, scroll ruler
  sections/         hero, about, record (experience + education), work, garage, contact
  inspector/        the project / car detail dialog and its URL state
  ui/               Frame (images), MaskText, Reveal, Seam
src/lib/            motion constants, scroll helpers, date math, cycloid geometry
scripts/            image pipeline, brand assets
```

## Deploying

Pushing to `main` publishes the site. Do the work on a branch and check it with `npm run dev` or `npm run build` first.
