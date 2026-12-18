import "server-only";
import sharp from "sharp";

const MAX_BYTES = 1024 * 1024;
const OK_TYPES = ["image/png", "image/jpeg", "image/svg+xml"];

/** Returns a PNG data URL for the logo and a light-on-dark variant for slide 10. */
export async function processLogo(file: File): Promise<{ light: string; dark: string | null }> {
  if (!OK_TYPES.includes(file.type)) throw new Error("Client logo must be a PNG, JPG or SVG file.");
  if (file.size > MAX_BYTES) throw new Error("Client logo must be 1 MB or smaller.");
  const input = Buffer.from(await file.arrayBuffer());
  const base = sharp(input, { density: 300 }).resize({ width: 800, height: 400, fit: "inside", withoutEnlargement: true }).png();
  const lightBuf = await base.clone().toBuffer();

  let dark: string | null = null;
  try {
    const { data, info } = await sharp(lightBuf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let i = 0; i < data.length; i += 4) {
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
      if (r > 235 && g > 235 && b > 235) data[i + 3] = 0; // white -> transparent
      else if (0.299 * r + 0.587 * g + 0.114 * b < 80) { data[i] = 0xf5; data[i + 1] = 0xf1; data[i + 2] = 0xea; } // near-black -> #F5F1EA
    }
    const darkBuf = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
    dark = `data:image/png;base64,${darkBuf.toString("base64")}`;
  } catch {
    dark = null; // slide 10 then shows the name only
  }
  return { light: `data:image/png;base64,${lightBuf.toString("base64")}`, dark };
}
