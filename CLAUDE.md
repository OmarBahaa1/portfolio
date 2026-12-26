# CLAUDE.md

Astro + TypeScript personal portfolio (Tailwind v4 via `@tailwindcss/vite`).

## Where things live

- **Content / copy** — strictly in `src/data/` (e.g. `src/data/site.ts`) and `my-info.md`. Components read from here; don't hardcode copy in UI.
- **Styling** — `src/styles/` (`global.css`).
- **UI** — `src/components/` (`.astro` components); page shells in `src/layouts/` and `src/pages/`.
- **Assets** — `src/assets/` (images/figures), `public/` for static files.

## Design direction

- **Minimal, recruiter first.** One page: Hero, Selected work (5 projects), About (tools + recognition), Contact. No skill bars, long essays or extra sections.
- **One 3D centerpiece that shows real work.** Every 3D element must express an actual project, not decorate. No new 3D/animation libraries without approval.
- **Aesthetic: ink on paper.** `--ink`, `--muted`, `--rule` on `--paper`; `--accent` red is reserved for what matters (the scan line, changed ground, results). No glow, no neon, no gradient backgrounds. Colours are always read from the CSS tokens so both themes work.
- **Budget:** one WebGL context, no new npm packages, transform/opacity-only animation, every effect has a reduced-motion state and degrades cleanly without JS.

## 3D centerpiece

`Relief.astro` + `src/scripts/relief.ts`: two real NISAR radar passes from SARlock case 01, drawn as a line relief by one shader on one mesh.

- `src/assets/relief-chokwe.png` packs the data: R = HH brightness on 5 Jan 2026, G = 17 Jan 2026, B = the measured change zone. Don't recompress it lossily.
- Three.js is used directly and imported lazily, when the figure is on screen and the browser is idle.
- Frames are drawn only while something moves. DPR is capped, and drawing pauses off screen or in a hidden tab.
- The slider compares the two passes; dragging turns the sheet. Reduced motion skips the opening sweep. Without WebGL or JS, the radar image is shown instead.

## Commands

- `npm run dev` — dev server
- `npm run build` — production build
- `npm run preview` — preview the build

## Rules

- **Never read or scan** `dist/`, `.astro/`, or `node_modules/`.
- **NEVER alter copy or data** in `src/data/` or `my-info.md` (or text content in components) when asked for UI changes, unless explicitly requested.
