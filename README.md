# Omar Bahaa · Portfolio

Personal portfolio built with Astro and Tailwind CSS v4. One page: a cover, a filterable index of projects and IEEE roles that opens case studies in a drawer, event photos, a short about section and contact.

## Run

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # static output in dist/
```

Add `?theme=dark` to any URL to preview the dark theme.

## Edit content

All copy and project data lives in **`src/data/site.ts`**. Screenshots live in `src/assets/figs/` and are mapped to projects in `src/components/figures.ts`.

To show the résumé buttons, drop the PDF in `public/` and set `profile.cv` (for example `"/omar-bahaa-cv.pdf"`).

### Event photos

Drop images into `public/images/events/mega-events/`, `sight/` or `robotics/` and rebuild. They appear by themselves in file name order, and the name becomes the caption: `01-opening-day.jpg` shows "Opening day". Resize photos to about 1600 px wide first; the build warns about files over 700 KB. Add or rename albums in `gallery` in `site.ts`.

## Deploy

Import the folder into Vercel. It's detected as Astro, so no configuration is needed. After the domain is live, set `site` in `astro.config.mjs` to the real domain so the canonical and OG URLs are correct.
