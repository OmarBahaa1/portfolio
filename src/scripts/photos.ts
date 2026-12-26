// Build time only: lists the photos dropped into public/images/events/<album>/.
import fs from "node:fs";
import path from "node:path";

export type Photo = { src: string; caption: string };

const MAX_KB = 700;

export function albumPhotos(album: string): Photo[] {
  const dir = path.join(process.cwd(), "public", "images", "events", album);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f))
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
    .map((f) => {
      const kb = Math.round(fs.statSync(path.join(dir, f)).size / 1024);
      if (kb > MAX_KB) console.warn(`[gallery] ${album}/${f} is ${kb} KB. Resize it to about 1600 px wide so the page stays fast.`);
      const words = f.replace(/\.[^.]+$/, "").replace(/^\d+[-_ ]*/, "").replace(/[-_]+/g, " ").trim();
      return {
        src: `/images/events/${album}/${encodeURIComponent(f)}`,
        caption: words ? words[0].toUpperCase() + words.slice(1) : "",
      };
    });
}
