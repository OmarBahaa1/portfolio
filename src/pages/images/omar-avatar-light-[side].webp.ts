// Light falling on the portrait from one side: a bright edge and a faint sheen.
// Guide.astro fades between the three as the cursor moves. Baked here because
// live masks made the first visit stutter.
import path from "node:path";
import type { APIRoute } from "astro";
import sharp from "sharp";

const falloff: Record<string, (x: number, y: number) => number> = {
  left: (x) => 1 - x * 1.7,
  right: (x) => x * 1.7 - 0.7,
  top: (_, y) => 1 - y * 2.4,
};
export const getStaticPaths = () => Object.keys(falloff).map((side) => ({ params: { side } }));

export const GET: APIRoute = async ({ params }) => {
  const w = 520;
  const outline = await sharp(path.join(process.cwd(), "public", "images", "omar-avatar.png")).resize({ width: w }).ensureAlpha().extractChannel(3).png().toBuffer();
  const { data: edge, info } = await sharp(outline).toColourspace("b-w").raw().toBuffer({ resolveWithObject: true });
  const soft = await sharp(outline).blur(8).toColourspace("b-w").raw().toBuffer();
  const h = info.height, step = info.channels;
  const light = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const x = (i % w) / w, y = Math.floor(i / w) / h;
    const near = Math.min(1, Math.max(0, falloff[params.side!](x, y)));
    const fade = Math.min(1, Math.max(0, (0.9 - y) / 0.25));
    const rim = Math.min(1, 2 * (1 - soft[i * step] / 255));
    light.set([255, 246, 226, (edge[i * step] / 255) * fade * Math.min(1, near * 1.4 * rim + near * near * 0.12) * 255], i * 4);
  }
  const image = await sharp(light, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 60, alphaQuality: 80 }).toBuffer();
  return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/webp" } });
};
