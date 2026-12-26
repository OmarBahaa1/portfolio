# Omar Bahaa · Portfolio

Personal portfolio built with Astro, Tailwind CSS v4 and a guide who follows the visitor down the page. One page: hero, selected work with a colour mood per project, experience with an event gallery, about, and a contact section that works like a conversation. `/resume` is a printable resume.

## Run

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # static output in dist/
```

Add `?theme=dark` to any URL to preview the dark theme.

## Edit content

All copy and project data lives in **`src/data/site.ts`**. Screenshots live in `src/assets/figs/` and are mapped to projects in `src/components/figures.ts`.

The Resume button opens `/resume`, built from the same data. To use your own PDF, drop it in `public/` and set `profile.cv` (for example `"/omar-bahaa-cv.pdf"`).

### Avatar

The guide is `public/images/omar-avatar.png`, a transparent PNG. Replace the file and rebuild: the small WebP copies are made from it. If the proportions change, update `aspect-ratio` in `GuideSlot.astro`, the stage size in `Guide.astro` and `W`/`H` in `guide.ts`.

### Event photos

Drop images into `public/images/events/mega-events/`, `sight/` or `robotics/` and rebuild. They appear by themselves in file name order, and the name becomes the caption: `01-opening-day.jpg` shows "Opening day". Resize photos to about 1600 px wide first; the build warns about files over 700 KB. Add or rename albums in `gallery` in `site.ts`.

## Deploy

Import the folder into Vercel. It's detected as Astro, so no configuration is needed. After the domain is live, set `site` in `astro.config.mjs` to the real domain so the canonical and OG URLs are correct.
