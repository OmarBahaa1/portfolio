// @ts-check
import { rm } from "node:fs/promises";
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  site: "https://omar-bahaa-portfolio.vercel.app",
  vite: { plugins: [tailwindcss()] },
  integrations: [{
    // The site only uses the small copies in images/photos/, so the full size
    // event photos stay out of the build.
    name: "drop-original-photos",
    hooks: { "astro:build:done": ({ dir }) => rm(new URL("images/events/", dir), { recursive: true, force: true }) },
  }],
});
