// Build time only: finds the photos dropped into public/images/events/<album>/.
// Visitors only get small WebP copies, made by pages/images/photos/[...photo].webp.ts.
// A folder inside an album is an event of its own.
import fs from "node:fs";
import path from "node:path";
import { getImage } from "astro:assets";
import sharp from "sharp";
import { certificates } from "../components/figures";
import { awards, captions, roles, type Moment } from "../data/site";

export type Photo = { thumb: string; full: string; ratio: number; caption: string };
export type PhotoEvent = { title: string; when?: string; line?: string; photos: Photo[] };
export type Album = { photos: Photo[]; events: PhotoEvent[] };
export const SIZES = [640, 1800];

const EVENTS = path.join(process.cwd(), "public", "images", "events");
const isPhoto = (f: string) => /\.(jpe?g|png|webp|avif)$/i.test(f);
const warned = new Set<string>();
const warn = (text: string) => { if (!warned.has(text)) { warned.add(text); console.warn(`[photos] ${text}`); } };

const read = (dir: string) => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).filter((f) => !f.name.startsWith(".")) : []);
const natural = (a: string, b: string) => a.localeCompare(b, "en", { numeric: true });

/** The photos of one folder in the order they are shown. "url" has no odd characters. */
function shelf(folder: string, url: string) {
  const names = read(path.join(EVENTS, folder)).filter((f) => f.isFile()).map((f) => f.name);
  names.filter((f) => !isPhoto(f)).forEach((f) => warn(`${folder}/${f} was skipped. Use JPG, PNG, WebP or AVIF.`));
  const listed = (captions[folder] ?? []).map(([name]) => name);
  listed.filter((f) => !names.includes(f)).forEach((f) => warn(`${folder}/${f} has a caption in site.ts but no file.`));
  const place = (f: string) => (listed.includes(f) ? listed.indexOf(f) : listed.length);
  return names
    .filter(isPhoto)
    .sort((a, b) => place(a) - place(b) || natural(a, b))
    .map((name, i) => ({ folder, name, file: path.join(EVENTS, folder, name), url: `${url}/${i + 1}` }));
}

function shelves({ album, events = [] }: Moment) {
  const found = read(path.join(EVENTS, album)).filter((f) => f.isDirectory()).map((f) => f.name).sort(natural);
  const listed = events.map((e) => e.folder);
  const folders = [...listed, ...found.filter((f) => !listed.includes(f))];
  return {
    own: shelf(album, album),
    events: folders.map((folder, i) => ({
      ...(events.find((e) => e.folder === folder) ?? { title: words(folder) }),
      photos: shelf(`${album}/${folder}`, `${album}/event-${i + 1}`),
    })),
  };
}

/** Every photo on the site, for the page that makes the copies. */
export const photoFiles = () => [...roles, ...awards].flatMap((m) => {
  const { own, events } = shelves(m);
  return [...own, ...events.flatMap((e) => e.photos)];
});

/** "01-opening-day" becomes "Opening day". Camera names such as IMG_2041 become nothing. */
function words(name: string) {
  const text = name.replace(/^\d+[-_ ]+/, "").replace(/[-_]+/g, " ").trim();
  if (/^(img|dsc|dscf|pxl|whatsapp image|photo|screenshot)?\s*[\d\sa-z]{0,4}\d{3,}/i.test(text)) return "";
  return text ? text[0].toUpperCase() + text.slice(1) : "";
}

const develop = (list: ReturnType<typeof shelf>): Promise<Photo[]> => Promise.all(list.map(async (p) => {
  const { width = 4, height = 3, orientation = 1 } = await sharp(p.file).metadata();
  const [thumb, full] = SIZES.map((w) => `/images/photos/${p.url}-${w}.webp`);
  const caption = captions[p.folder]?.find(([name]) => name === p.name)?.[1] ?? words(p.name.replace(/\.[^.]+$/, ""));
  return { thumb, full, ratio: orientation > 4 ? height / width : width / height, caption };
}));

export async function momentAlbum(m: Moment): Promise<Album> {
  if (read(path.join(EVENTS, "certifications")).some((f) => isPhoto(f.name))) warn("certifications/ has loose photos. Move each into the folder of its certificate.");
  const { own, events } = shelves(m);
  const photos = await develop(own);
  if (m.certificate) {
    const src = certificates[m.certificate];
    const thumb = await getImage({ src, width: 900, format: "webp" });
    photos.unshift({ thumb: thumb.src, full: src.src, ratio: src.width / src.height, caption: "Certificate" });
  }
  return { photos, events: await Promise.all(events.map(async (e) => ({ title: e.title, when: "when" in e ? e.when : undefined, line: "line" in e ? e.line : undefined, photos: await develop(e.photos) }))) };
}
