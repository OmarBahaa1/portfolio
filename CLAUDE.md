# CLAUDE.md

Astro + TypeScript personal portfolio (Tailwind v4 via `@tailwindcss/vite`).

## Where things live

- **Content / copy** — strictly in `src/data/` (e.g. `src/data/site.ts`) and `my-info.md`. Components read from here; don't hardcode copy in UI.
- **Styling** — `src/styles/` (`global.css`).
- **UI** — `src/components/` (`.astro` components); the page shell is `src/layouts/Shell.astro`; behaviour lives in `src/scripts/`.
- **Assets** — `src/assets/` (images/figures), `public/` for static files.

## Design direction

- **Audience:** academic opportunities, research internships, junior software and AI roles. Plain professional English everywhere.
- **Page order:** Hero → Work → Experience (IEEE journey, recognition, event photos) → About → Contact → Footer (verse). Navbar is Work, Experience, About, Contact, Resume. IEEE is not a nav item.
- **Palette:** soft matte paper `#faf7f1` with a very faint grain, ink `#1c1917`, default accent `#2f4f4f`. Colours are always read from the CSS tokens. The dark theme toggle is in the footer.
- **Project moods:** each project has one accent and one tint (`--mood`, `--tint` in `global.css`, light and dark) and one drawing in `Motif.astro` taken from how it works. Layout and type never change per project.
- **Type:** Geist for everything, Geist Mono for tech lists, Amiri for the verse only.
- **The verse** (`verse` in `site.ts`) is Qur'an: never edit, move, animate or overlap the Arabic.
- **Icons:** Phosphor regular through `Icon.astro`. Never a save or floppy disk icon.
- **Budget:** three.js is allowed only for the guide and only as a lazy chunk. Animate transform and opacity. Never transition a variable on `<html>`. Every effect has a reduced motion state and works without JS or WebGL.

## Moving parts

- `scripts/character.ts`: the 3D guide, built from primitives (no model file). Poses, props, wave, hop, blink. The canvas never resizes; the figure is drawn at its on screen size in the corner of it.
- `scripts/guide.ts` + `Guide.astro` + `GuideSlot.astro`: where the guide stands and what it says. It fills the hero slot, docks in the corner while scrolling, and grows into the contact slot. Lines live in `guide` in `site.ts`; sections opt in with `data-guide-section`. Other scripts talk to it with a `guide` CustomEvent (`{ project }` or `{ cheer: true }`).
- `src/assets/guide-still.webp`: a render of the figure, used before 3D loads, with reduced motion, data saver, or no WebGL. Render it again if the figure changes.
- `scripts/work.ts`: sets `html[data-mood]` on hover, focus, touch scroll or open, and runs the case study sheet. `/#sarlock` style links open a study directly.
- `scripts/contact.ts`: the conversation. Send opens the visitor's email app through `mailto:`.
- `scripts/motion.ts`: `[data-reveal]`, `[data-word]`, `[data-magnetic]`, `[data-tilt]`, current nav link, progress line.
- `PhotoStrip.astro` + `scripts/photo-viewer.ts` + `scripts/photos.ts`: photos are read from `public/images/events/<album>/` at build time.
- `pages/resume.astro`: printable resume built from `site.ts`. Setting `profile.cv` points the Resume button at a PDF instead.

## Commands

- `npm run dev` — dev server
- `npm run build` — production build
- `npm run preview` — preview the build

## Rules

- **Never read or scan** `dist/`, `.astro/`, or `node_modules/`.
- **NEVER alter copy or data** in `src/data/` or `my-info.md` (or text content in components) when asked for UI changes, unless explicitly requested.
