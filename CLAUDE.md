# CLAUDE.md

Astro + TypeScript personal portfolio (Tailwind v4 via `@tailwindcss/vite`).

## Where things live

- **Content / copy** — strictly in `src/data/` (e.g. `src/data/site.ts`) and `my-info.md`. Components read from here; don't hardcode copy in UI.
- **Styling** — `src/styles/` (`global.css`).
- **UI** — `src/components/` (`.astro` components); page shells in `src/layouts/` and `src/pages/`.
- **Assets** — `src/assets/` (images/figures), `public/` for static files.

## Design direction

- **Bespoke Spatial & 3D Engineering Showcase** — interactive WebGL/Three.js, CSS 3D perspective depth, and cursor-reactive lighting tailored to AI, Computer Vision, and systems architecture. Every 3D element must express the actual work (scanning, inference, data flow, layered systems), not decorate generically. No generic templates, no heavy bloat (no new 3D/animation libraries without approval), and 60fps with readable copy at all times.
- Three.js is used directly (no React-Three-Fiber). Load it lazily, cap DPR, pause when the tab is hidden, and honour `prefers-reduced-motion`.
- **Aesthetic: printed dossier + live red telemetry.** 3D reads as precise ink on paper (`--ink`, `--faint`, `--rule` on `--paper`); `--accent` is reserved for what is *live* (scan plane, detections, packets, inspected state). No glow, no neon, no gradient meshes. Colours are always read from the CSS tokens so both themes work.
- **Budget:** one WebGL context site-wide, no new npm packages, transform/opacity-only animation, every effect has a reduced-motion state and degrades cleanly without JS.

## Spatial Mission World Architecture

The page is a mission through one continuous Three.js world. Printed-ink `#111111` on paper `#f7f5ef`, live red `#c8102e` (tokens, both themes). Zero neon, zero glow.

1. **3D world** (`src/scripts/world.ts`, mounted by `AmbientField.astro`) — one canvas, five Z-axis chambers. Sectors follow **page order** (the camera never flies backwards) and are defined in `src/scripts/sectors.ts` (not `src/data/`):
   - `01 SCAN` (`#top`) — LiDAR point-cloud calibration chamber: ~14k ink points, red sweep laser, cursor ray; `Hero.astro` draws the projected bounding boxes + reticle.
   - `02 TRAJECTORY` (`#trajectory`) — orbital timeline path the camera glides along.
   - `03 FIELD WORK` (`#work`, incl. case studies + diagrams) — spatial artifact grid (wireframes react to hovered cards) + live data conduit (packets pulse with diagram interaction).
   - `04 ARCHITECTURE` (`#stack` → `#faq`) — layered system lattice with packets between planes.
   - `05 UPLINK` (`#off-clock`, `#contact`) — converging uplink beacon; locks red at 100%.
   - Scroll drives the camera flight (hold near a chamber, then transit); the mouse adds a ±4° cockpit look-around. Clickable beacons in the margins fire local scan pulses.
   - Events: `scan:frame`, `scan:focus`, `world:pulse` `{ sector, index? }`, `world:camera` `{ z }`, `dossier:inspect` `{ sector }`, `dossier:decoded`.
2. **Mission telemetry HUD** (`Progress.astro`, `Nav.astro`) — current sector ID, live Z-depth, clickable 5-sector waypoint radar, `EXPLORED 0% → 100%`, and `[SFX: OFF / ON]`. State lives in `src/scripts/mission.ts` (visited + inspected sectors, sessionStorage).
3. **Procedural audio** (`src/scripts/sfx.ts` over `src/scripts/sound.ts`) — Web Audio only, no files, silent until the visitor turns SFX on: radar tick on each LiDAR sweep, relay click on waypoints/card hover, warm confirmation at `100% DOSSIER DECODED`.
4. **Interactive artifacts** — "Lens Stack" tilt on project cards (`Work`, `CaseStudy`) and "Exploded Isometric" layers with red packets (`BloodBankDiagram`, `DiabetesDiagram`), both reporting to the world (`world:pulse`) and the mission (`dossier:inspect`).

## Commands

- `npm run dev` — dev server
- `npm run build` — production build
- `npm run preview` — preview the build

## Rules

- **Never read or scan** `dist/`, `.astro/`, or `node_modules/`.
- **NEVER alter copy or data** in `src/data/` or `my-info.md` (or text content in components) when asked for UI changes, unless explicitly requested.
