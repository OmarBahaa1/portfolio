// The portrait's soft shadow, blurred once at build time so the browser never
// has to. The picture is 1.25 times the portrait's size, to leave room for blur.
import path from "node:path";
import type { APIRoute } from "astro";
import sharp from "sharp";

export const GET: APIRoute = async () => {
  const file = path.join(process.cwd(), "public", "images", "omar-avatar.png");
  const w = 320;
  const { data, info } = await sharp(file).resize({ width: w }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  // Keep only the outline, in black, and fade its lower edge like Avatar.astro does.
  for (let y = 0; y < info.height; y++) {
    const fade = Math.min(1, Math.max(0, (0.95 - y / info.height) / 0.3));
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = 0;
      data[i + 3] *= fade;
    }
  }
  const px = Math.round(w / 8), py = Math.round(info.height / 8);
  const padded = await sharp(data, { raw: { width: w, height: info.height, channels: 4 } })
    .extend({ left: px, right: px, top: py, bottom: py, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  const image = await sharp(padded).blur(13).webp({ quality: 60, alphaQuality: 80 }).toBuffer();
  return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/webp" } });
};
