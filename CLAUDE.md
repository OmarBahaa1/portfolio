# CLAUDE.md

Astro + TypeScript personal portfolio (Tailwind v4 via `@tailwindcss/vite`).

## Where things live

- **Content / copy** — strictly in `src/data/` (e.g. `src/data/site.ts`) and `my-info.md`. Components read from here; don't hardcode copy in UI.
- **Styling** — `src/styles/` (`global.css`).
- **UI** — `src/components/` (`.astro` components); page shells in `src/layouts/` and `src/pages/`.
- **Assets** — `src/assets/` (images/figures), `public/` for static files.

## Commands

- `npm run dev` — dev server
- `npm run build` — production build
- `npm run preview` — preview the build

## Rules

- **Never read** `dist/`, `.astro/`, or `node_modules/`.
- **Never modify data or copy** (`src/data/`, `my-info.md`, or text content) when asked for UI changes, unless explicitly requested.
