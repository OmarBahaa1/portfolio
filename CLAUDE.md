# CLAUDE.md

Astro + TypeScript personal portfolio (Tailwind v4 via `@tailwindcss/vite`).

## Where things live

- **Content / copy** — strictly in `src/data/` (e.g. `src/data/site.ts`) and `my-info.md`. Components read from here; don't hardcode copy in UI.
- **Styling** — `src/styles/` (`global.css`).
- **UI** — `src/components/` (`.astro` components); page shells in `src/layouts/` and `src/pages/`.
- **Assets** — `src/assets/` (images/figures), `public/` for static files.

## Design direction

- **Warm Arabic editorial paper.** Calm, personal, recruiter first. One page: Hero (with verse), Selected work (5 case studies: Problem, Solution, Tech stack, Links), Experience (IEEE) with the event gallery, About, Contact. No skill bars, long essays or extra sections.
- **Palette:** warm paper `#f7f4ee` with a barely visible grain, charcoal ink `#1c1917`, stone `#57534e`, one accent `#2f4f4f`. Dark theme is the same paper by lamplight. Colours are always read from the CSS tokens.
- **Type:** Newsreader for headings, Geist for text, Geist Mono for tech tags, Amiri for the verse only.
- **Depth:** `.sheet` cards rest on a second sheet with soft shadows; `[data-tilt]` adds a 2° lean on hover. No glow, no neon, no gradient backgrounds.
- **The verse** (`verse` in `site.ts`) is Qur'an: never edit, animate, decorate or overlap the Arabic, and keep generous space around it.
- **Budget:** no WebGL and no 3D/animation libraries, transform/opacity-only animation, every effect has a reduced-motion state and degrades cleanly without JS.

## Moving parts

- `src/scripts/girih.ts`: the hero's eight fold star pattern, computed with Hankin's method on an octagon and square grid and projected on a 2D canvas. Pauses off screen and in hidden tabs; reduced motion draws one still frame.
- `Gallery.astro` + `src/scripts/photos.ts`: at build time, lists `public/images/events/<album>/`. Empty albums show a placeholder card; photos open in a `<dialog>` lightbox.

## Commands

- `npm run dev` — dev server
- `npm run build` — production build
- `npm run preview` — preview the build

## Rules

- **Never read or scan** `dist/`, `.astro/`, or `node_modules/`.
- **NEVER alter copy or data** in `src/data/` or `my-info.md` (or text content in components) when asked for UI changes, unless explicitly requested.
