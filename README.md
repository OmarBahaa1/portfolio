# Omar Bahaa · Portfolio

Personal portfolio built with Astro and Tailwind CSS v4. One page: selected work, a short about section and contact. The hero is a Three.js relief built from real NISAR radar data out of the SARlock project.

## Run

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # static output in dist/
```

Add `?theme=dark` to any URL to preview the dark theme.

## Edit content

All copy and project data lives in **`src/data/site.ts`**. Screenshots live in `src/assets/figs/` and are mapped to projects in `src/components/Project.astro`.

To show the résumé buttons, drop the PDF in `public/` and set `profile.cv` (for example `"/omar-bahaa-cv.pdf"`).

## Deploy

Import the folder into Vercel. It's detected as Astro, so no configuration is needed. After the domain is live, set `site` in `astro.config.mjs` to the real domain so the canonical and OG URLs are correct.
