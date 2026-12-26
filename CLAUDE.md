# CLAUDE.md

Astro + TypeScript personal portfolio (Tailwind v4 via `@tailwindcss/vite`).

## Where things live

- **Content / copy** — strictly in `src/data/` (e.g. `src/data/site.ts`) and `my-info.md`. Components read from here; don't hardcode copy in UI.
- **Styling** — `src/styles/` (`global.css`).
- **UI** — `src/components/` (`.astro` components); the page shell is `src/layouts/Shell.astro`; behaviour lives in `src/scripts/`.
- **Assets** — `src/assets/` (images/figures), `public/` for static files.

## Design direction

- **Simple, editorial, interactive.** An open canvas, not a boxed template: whitespace, hairlines and type carry the layout. Detail is revealed on demand, never dumped on the page. No cards around sections, no skill bars, no eyebrow labels.
- **Page order:** Cover (name, one live sentence) → Verse → Index (projects and IEEE roles in one filterable list) → Photos → About → Contact.
- **Palette:** warm paper `#f7f4ee` with a barely visible grain, charcoal ink `#1c1917`, stone `#57534e`, one accent `#2f4f4f`. Dark theme is the same paper by lamplight. Colours are always read from the CSS tokens.
- **Type:** Newsreader for display and headings, Geist for text, Geist Mono for tech lists, Amiri for the verse only.
- **Rhythm:** one measure (`.page`) and one vertical rhythm (`.band`).
- **The verse** (`verse` in `site.ts`) is Qur'an: never edit, move, animate or overlap the Arabic. Only its translation fades in.
- **Budget:** no WebGL, no animation libraries, transform/opacity-only animation, every effect has a reduced-motion state and degrades cleanly without JS (index rows are plain links).

## Moving parts

- `scripts/index-list.ts`: filter pills (FLIP), the preview print that follows the cursor, and the case study drawer. `[data-open=id]` opens an entry, `[data-set-filter]` sets the filter, and `/#sarlock` style links open a story directly. Elements after the list carry `data-after-index` so they glide too.
- `scripts/motion.ts`: `[data-reveal]`, `[data-parallax]`, `[data-word]`, `[data-magnetic]`, `[data-tilt]` and the progress line.
- `scripts/girih.ts`: the cover's eight fold star pattern (Hankin's method on a 2D canvas). The cursor opens and closes the stars, and `focus(name)` lights the part that stands for a live word in the cover sentence: grid = full stack, stars = AI, ring = IEEE.
- `Prints.astro` + `scripts/photo-viewer.ts` + `scripts/photos.ts`: photos are read from `public/images/events/<album>/` at build time. Empty albums show a patterned print that opens the related role.

## Commands

- `npm run dev` — dev server
- `npm run build` — production build
- `npm run preview` — preview the build

## Rules

- **Never read or scan** `dist/`, `.astro/`, or `node_modules/`.
- **NEVER alter copy or data** in `src/data/` or `my-info.md` (or text content in components) when asked for UI changes, unless explicitly requested.
