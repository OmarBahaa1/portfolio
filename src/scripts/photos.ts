// Build time only: finds the photos dropped into public/images/events/<album>/.
// Visitors get small WebP copies, made by pages/images/photos/[...photo].webp.ts.
import fs from "node:fs";
import path from "node:path";
import { getImage } from "astro:assets";
import sharp from "sharp";
import { certificates } from "../components/figures";
import { awards, roles, type Moment } from "../data/site";

export type Photo = { thumb: string; full: string; ratio: number; caption: string };
export const SIZES = [560, 1800];

const EVENTS = path.join(process.cwd(), "public", "images", "events");
const isPhoto = (f: string) => /\.(jpe?g|png|webp|avif)$/i.test(f);
const warned = new Set<string>();
const warn = (text: string) => { if (!warned.has(text)) { warned.add(text); console.warn(`[photos] ${text}`); } };

/** Every photo with its file and the number it has in its album, from 1. */
export function photoFiles() {
  return [...roles, ...awards].flatMap(({ album }) => {
    const dir = path.join(EVENTS, album);
    if (!fs.existsSync(dir)) return [];
    const files = fs.readdirSync(dir).filter((f) => !f.startsWith("."));
    files.filter((f) => !isPhoto(f)).forEach((f) => warn(`${album}/${f} was skipped. Use JPG, PNG, WebP or AVIF.`));
    return files
      .filter(isPhoto)
      .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
      .map((name, i) => ({ album, name, file: path.join(dir, name), n: i + 1 }));
  });
}

const caption = (name: string) => {
  const words = name.replace(/\.[^.]+$/, "").replace(/^\d+[-_ ]*/, "").replace(/[-_]+/g, " ").trim();
  return words ? words[0].toUpperCase() + words.slice(1) : "";
};

export async function momentPhotos({ album, certificate }: Moment): Promise<Photo[]> {
  const shelf = path.join(EVENTS, "certifications");
  if (fs.existsSync(shelf) && fs.readdirSync(shelf).some(isPhoto)) warn("certifications/ has loose photos. Move each into the folder of its certificate.");
  const photos = await Promise.all(photoFiles().filter((p) => p.album === album).map(async (p) => {
    const { width = 4, height = 3, orientation = 1 } = await sharp(p.file).metadata();
    const [thumb, full] = SIZES.map((w) => `/images/photos/${album}/${p.n}-${w}.webp`);
    return { thumb, full, ratio: orientation > 4 ? height / width : width / height, caption: caption(p.name) };
  }));
  if (!certificate) return photos;
  const src = certificates[certificate];
  const thumb = await getImage({ src, width: 900, format: "webp" });
  return [{ thumb: thumb.src, full: src.src, ratio: src.width / src.height, caption: "Certificate" }, ...photos];
}
