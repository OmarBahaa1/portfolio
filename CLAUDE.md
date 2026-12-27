# CLAUDE.md

Astro + TypeScript personal portfolio (Tailwind v4 via `@tailwindcss/vite`).

## Where things live

- **Content / copy** — strictly in `src/data/` (e.g. `src/data/site.ts`) and `my-info.md`. Components read from here; don't hardcode copy in UI.
- **Styling** — `src/styles/` (`global.css`).
- **UI** — `src/components/` (`.astro` components); the page shell is `src/layouts/Shell.astro`; behaviour lives in `src/scripts/`.
- **Assets** — `src/assets/` (images/figures), `public/` for static files.

## Design direction

- **Audience:** academic opportunities, research internships, junior software and AI roles. Plain professional English everywhere.
- **Page order:** Hero → Work → Experience (IEEE journey, recognition) → About → Contact → Footer (verse). Navbar is Work, Experience, About, Contact, Resume. IEEE is not a nav item.
- **Palette:** soft matte paper `#faf7f1` with a very faint grain, ink `#1c1917`, default accent `#2f4f4f`. Colours are always read from the CSS tokens. The dark theme toggle is in the footer.
- **Project moods:** each project has one accent and one tint (`--mood`, `--tint` in `global.css`, light and dark) and one drawing in `Motif.astro` taken from how it works. Layout and type never change per project.
- **Type:** Geist for everything, Geist Mono for tech lists, Amiri for the verse only.
- **The verse** (`verse` in `site.ts`) is Qur'an: never edit, move, animate or overlap the Arabic.
- **Browser tab:** the `<title>` is only "Omar Bahaa" on every page; `title` in `Shell.astro` feeds link previews.
- **Monogram:** `Monogram.astro`, an ink O and an accent B from DM Serif Display outlines. Navbar, opening and favicon share it; the favicon files in `public/` have fixed colours, so bump `?v=` in `Shell.astro` when they change.
- **Icons:** Phosphor regular through `Icon.astro`. Never a save or floppy disk icon.
- **Budget:** no WebGL and no animation libraries. Animate transform and opacity. Never transition a variable on `<html>`. Every effect has a reduced motion state and works without JS.

## Moving parts

- `public/images/omar-avatar.png`: Omar's portrait and the guide. `pages/images/omar-avatar-[width].webp.ts` makes the small copies at build time, `Avatar.astro` shows them with a faded lower edge.
- `scripts/guide.ts` + `Guide.astro` + `GuideSlot.astro`: where the guide stands and what it says. It fills the hero slot, docks in the corner while scrolling, and grows into the contact slot. Lines live in `guide` in `site.ts`; sections opt in with `data-guide-section`. The light on the portrait is three images baked at build time (live CSS masks made first visits stutter). Tilt, shadow and light are CSS, driven by `--tx` and `--ty`, which the script eases. A click plays a random reaction with a pulse and a line from `pokes`. Other scripts talk to it with a `guide` CustomEvent (`{ project }` or `{ cheer: true }`).
- `scripts/work.ts`: sets `html[data-mood]` on hover, focus, touch scroll or open. `scripts/sheet.ts` runs both sheets: case studies (`CaseStudies.astro`) and the detail drawer (`Details.astro`). `/#sarlock` and `/#ieee-sight` style links open one directly.
- `Experience.astro`: one card grid per group, two columns from 40rem. With an odd number of cards the first one spans both columns; past six cards the rest wait behind "Show more".
- `Toolkit.astro` + `scripts/tools.ts`: tools light up their projects and the other way round. The links live in `toolkit` in `site.ts`; check them against the repositories.
- `Opening.astro`: the opening, about 2.3 seconds, once per session. `Shell.astro` decides before first paint (`html.opening`).
- `Ambient.astro` + `scripts/ambient.ts`: project tints, three drifting warm glows and a dot grid around the cursor. Keep it barely visible.
- `scripts/contact.ts`: the conversation. Send opens the visitor's email app through `mailto:`.
- `scripts/motion.ts`: `[data-reveal]`, `[data-word]`, `[data-magnetic]`, `[data-tilt]`, current nav link, progress line.
- `scripts/photos.ts` + `pages/images/photos/`: photos are read from `public/images/events/<album>/` at build time and served as small WebP copies; `astro.config.mjs` drops the originals from the build. A folder inside an album is an event (`events` in `site.ts` adds its words, `captions` sets order and captions). `Wall.astro` lays them out. `scripts/photo-viewer.ts` is the lightbox with zoom.
- The branch is **IEEE BUB** (Benha University Student Branch). Never write POB or PUB.
- `pages/resume.astro`: printable resume built from `site.ts`. Setting `profile.cv` points the Resume button at a PDF instead.

## Commands

- `npm run dev` — dev server
- `npm run build` — production build
- `npm run preview` — preview the build

## Rules

- **Never read or scan** `dist/`, `.astro/`, or `node_modules/`.
- **NEVER alter copy or data** in `src/data/` or `my-info.md` (or text content in components) when asked for UI changes, unless explicitly requested.
