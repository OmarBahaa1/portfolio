// Small copies of public/images/omar-avatar.png, made at build time. Replace the
// PNG and these follow by themselves. The lower edge fades out here, so the cut of
// the photo never shows and the browser has no mask to draw.
import path from "node:path";
import type { APIRoute } from "astro";
import sharp from "sharp";

export const getStaticPaths = () => ["320", "640", "1040"].map((width) => ({ params: { width } }));

export const GET: APIRoute = async ({ params }) => {
  const file = path.join(process.cwd(), "public", "images", "omar-avatar.png");
  const fade = Buffer.from('<svg width="1199" height="1312"><linearGradient id="f" x2="0" y2="1"><stop offset=".66" stop-color="#fff"/><stop offset=".96" stop-color="#fff" stop-opacity="0"/></linearGradient><rect width="100%" height="100%" fill="url(#f)"/></svg>');
  const { width, height } = await sharp(file).metadata();
  const faded = await sharp(file).composite([{ input: await sharp(fade).resize(width, height, { fit: "fill" }).png().toBuffer(), blend: "dest-in" }]).png().toBuffer();
  const image = await sharp(faded).resize({ width: Number(params.width) }).webp({ quality: 84, alphaQuality: 90 }).toBuffer();
  return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/webp" } });
};
