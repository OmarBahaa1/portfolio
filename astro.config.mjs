// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  site: "https://omar-bahaa-portfolio.vercel.app",
  vite: {
    plugins: [tailwindcss()],
    // three.js is one lazy chunk, loaded only for the 3D guide
    build: { chunkSizeWarningLimit: 700 },
  },
});
