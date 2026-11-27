// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

// TODO: replace with your final domain once the Vercel project is connected.
export default defineConfig({
  site: "https://omarbahaa.vercel.app",
  vite: { plugins: [tailwindcss()] },
});
