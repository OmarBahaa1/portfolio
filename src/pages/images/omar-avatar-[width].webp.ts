// Small copies of public/images/omar-avatar.png, made at build time. Replace the
// PNG and these follow by themselves.
import path from "node:path";
import type { APIRoute } from "astro";
import sharp from "sharp";

export const getStaticPaths = () => ["320", "640", "1040"].map((width) => ({ params: { width } }));

export const GET: APIRoute = async ({ params }) => {
  const file = path.join(process.cwd(), "public", "images", "omar-avatar.png");
  const image = await sharp(file).resize({ width: Number(params.width) }).webp({ quality: 84, alphaQuality: 90 }).toBuffer();
  return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/webp" } });
};
