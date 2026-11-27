# Omar Bahaa · Portfolio

Personal portfolio built with Astro and Tailwind CSS v4. It's styled like a typeset technical paper: § numbered sections, Fig. captions, and metrics set as numbered equations.

## Run

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # static output in dist/
```

Add `?theme=dark` to any URL to preview the dark theme.

## Edit content

All copy and project data lives in **`src/data/site.ts`**. Any value set to `null` shows up on the page as a red `{{placeholder}}`. Nothing is pending right now. The only optional item is the CV: drop the PDF in `public/` and set `profile.cv` (for example `"/omar-bahaa-cv.pdf"`) to show a "Download CV" button in Contact.

### Figures

- Photos and certificates live in `src/assets/figs/` as WebP files.
- The blood bank and diabetes figures are inline SVG diagrams (`BloodBankDiagram.astro`, `DiabetesDiagram.astro`) drawn from each repo's code. Their colors follow the theme tokens, so they work in light and dark mode.
- To switch a case study to a screenshot later, add the image and point `figure.key` at it in `CaseStudy.astro`.

## Deploy

Import the folder into Vercel. It's detected as Astro, so no configuration is needed. After the domain is live, set `site` in `astro.config.mjs` to the real domain so the canonical and OG URLs are correct.
