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
| `certifications/best-member/` | Best Member, IEEE BUB |
| `certifications/space-apps/` | NASA Space Apps Challenge |
| `certifications/nti-training/` | Machine Learning Summer Training |

A folder **inside** any of these becomes an event with its own title and photos, for example `ieee-sight/humanova/`. Make a new folder, drop the photos in and it appears by itself, titled after the folder. To add a date and a sentence, list it under `events` for that role in `src/data/site.ts`.

Photos show in file name order, the first one large. The name becomes the caption: `01-opening-day.jpg` shows "Opening day", and camera names such as `IMG_2041` show none. To choose the order and captions yourself, list the files in `captions` in `site.ts`. JPG, PNG, WebP and AVIF work; HEIC from an iPhone has to be exported as JPG first.

The site only serves small copies without camera or location data. The originals are left out of the build but stay public in this repo.

## Deploy

Import the folder into Vercel. It's detected as Astro, so no configuration is needed. After the domain is live, set `site` in `astro.config.mjs` to the real domain so the canonical and OG URLs are correct.
