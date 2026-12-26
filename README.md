# Omar Bahaa · Portfolio

Personal portfolio built with Astro, Tailwind CSS v4 and a guide who follows the visitor down the page. One page: hero, selected work with a colour mood per project, experience with a detail view and photos per item, about, and a contact section that works like a conversation. `/resume` is a printable resume.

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

Drop photos straight from your phone into the matching folder in `public/images/events/` and rebuild:

| Folder | Shows in |
|---|---|
| `ieee-sight/` | Chair, IEEE SIGHT |
| `ieee-bub-mega/` | Technical Support, IEEE BUB Mega Event |
| `ieee-robotics/` | Robotics Member, IEEE BUB |
| `certifications/ieee-camp/` | IEEE AI & CV Camp |
| `certifications/space-apps/` | NASA Space Apps Challenge |
| `certifications/nti-training/` | Machine Learning Summer Training |

They show in file name order. The first one is large, so start with an official group photo and let the candid ones follow. The name becomes the caption: `01-opening-day.jpg` shows "Opening day". JPG, PNG, WebP and AVIF work; HEIC from an iPhone has to be exported as JPG first.

Visitors see small copies without location data, but the original files are still public in this repo and on the site. Remove the location from a photo first if it matters.

## Deploy

Import the folder into Vercel. It's detected as Astro, so no configuration is needed. After the domain is live, set `site` in `astro.config.mjs` to the real domain so the canonical and OG URLs are correct.
