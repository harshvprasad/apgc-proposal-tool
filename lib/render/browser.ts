import fs from "node:fs/promises";
import path from "node:path";
import type { Browser, Page } from "puppeteer-core";

export const ASSET_ORIGIN = "http://apgc.local";
const PUBLIC_DIR = path.join(process.cwd(), "public");

const MIME: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".css": "text/css",
};

export async function launchBrowser(): Promise<Browser> {
  const puppeteer = (await import("puppeteer-core")).default;
  const local = process.env.CHROME_EXECUTABLE_PATH;
  if (local) {
    return puppeteer.launch({ executablePath: local, headless: true, args: ["--no-sandbox", "--font-render-hinting=none"] });
  }
  const chromium = (await import("@sparticuz/chromium")).default;
  return puppeteer.launch({
    args: [...chromium.args, "--font-render-hinting=none"],
    executablePath: await chromium.executablePath(),
    headless: true,
    defaultViewport: { width: 1920, height: 1080 },
  });
}

/** Loads HTML into a page. Files under /assets and /fonts are served straight from public/, so nothing is fetched over the network. */
export async function loadHtml(page: Page, html: string, viewport: { width: number; height: number }) {
  await page.setViewport(viewport);
  await page.setRequestInterception(true);
  page.on("request", async (req) => {
    const url = req.url();
    if (url.startsWith("data:")) return req.continue();
    if (!url.startsWith(ASSET_ORIGIN + "/")) return req.abort();
    const rel = decodeURIComponent(new URL(url).pathname);
    if (rel === "/__doc") {
      return req.respond({ status: 200, contentType: "text/html; charset=utf-8", body: html });
    }
    const file = path.normalize(path.join(PUBLIC_DIR, rel));
    if (!file.startsWith(PUBLIC_DIR) || !(rel.startsWith("/assets/") || rel.startsWith("/fonts/"))) return req.abort();
    try {
      const body = await fs.readFile(file);
      await req.respond({
        status: 200,
        contentType: MIME[path.extname(file).toLowerCase()] ?? "application/octet-stream",
        headers: { "Access-Control-Allow-Origin": "*" },
        body,
      });
    } catch {
      await req.abort();
    }
  });
  // The document is served from the same made-up origin as its assets, so fonts load without CORS trouble.
  await page.goto(`${ASSET_ORIGIN}/__doc`, { waitUntil: "networkidle0" });
  await page.evaluate(() => document.fonts.ready);
}
