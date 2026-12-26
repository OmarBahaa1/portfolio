// WebP copies of the event photos, turned upright and without camera or location data.
import type { APIRoute } from "astro";
import sharp from "sharp";
import { photoFiles, SIZES } from "../../../scripts/photos";

export const getStaticPaths = () => photoFiles().flatMap(({ album, n, file }) =>
  SIZES.map((width) => ({ params: { photo: `${album}/${n}-${width}` }, props: { file, width } })));

export const GET: APIRoute = async ({ props }) => {
  const image = await sharp(props.file).rotate().resize({ width: props.width, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/webp" } });
};
