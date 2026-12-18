import type { Page } from "puppeteer-core";
import { launchBrowser, loadHtml } from "./browser";
import { cbaHtml, deckHtml } from "./templates";
import type { ProposalView } from "../view";

export interface LayoutIssue {
  page: string;
  problem: string;
}

/** Finds content that runs into the footer or past the page edge. */
async function layoutIssues(page: Page, pageSelector: string): Promise<LayoutIssue[]> {
  return page.evaluate((sel) => {
    const issues: { page: string; problem: string }[] = [];
    document.querySelectorAll<HTMLElement>(sel).forEach((pg, i) => {
      const id = pg.id || `#${i + 1}`;
      const box = pg.getBoundingClientRect();
      const foot = pg.querySelector<HTMLElement>(":scope > .foot");
      const footTop = foot ? foot.getBoundingClientRect().top : box.bottom;
      pg.querySelectorAll<HTMLElement>("*").forEach((el) => {
        if (foot && (el === foot || foot.contains(el))) return;
        const cs = getComputedStyle(el);
        if (cs.position === "absolute" || cs.display === "none") return;
        if (el.closest("aside")) return;
        const r = el.getBoundingClientRect();
        if (r.height === 0 || r.width === 0) return;
        if (r.bottom > footTop + 0.5) issues.push({ page: id, problem: `<${el.tagName.toLowerCase()} class="${el.className}"> ends ${Math.round(r.bottom - footTop)}px below the footer line` });
        if (r.right > box.right + 0.5) issues.push({ page: id, problem: `<${el.tagName.toLowerCase()} class="${el.className}"> overflows the right edge` });
      });
      if (foot && foot.getBoundingClientRect().bottom > box.bottom + 0.5) issues.push({ page: id, problem: "footer off the page" });
    });
    return issues;
  }, pageSelector);
}

export interface RenderResult {
  cba?: Buffer;
  deck?: Buffer;
  issues: LayoutIssue[];
}

export async function renderPdfs(view: ProposalView, which: { cba?: boolean; deck?: boolean }): Promise<RenderResult> {
  const browser = await launchBrowser();
  const out: RenderResult = { issues: [] };
  try {
    if (which.cba) {
      const page = await browser.newPage();
      await loadHtml(page, cbaHtml(view), { width: 794, height: 1123 });
      await page.emulateMediaType("print");
      out.issues.push(...(await layoutIssues(page, ".page")));
      out.cba = Buffer.from(await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true }));
      await page.close();
    }
    if (which.deck) {
      const page = await browser.newPage();
      await loadHtml(page, deckHtml(view), { width: 1920, height: 1080 });
      await page.emulateMediaType("print");
      out.issues.push(...(await layoutIssues(page, "section")).map((i) => ({ ...i, page: `slide ${i.page}` })));
      out.deck = Buffer.from(
        await page.pdf({ width: "1920px", height: "1080px", printBackground: true, preferCSSPageSize: true }),
      );
      await page.close();
    }
  } finally {
    await browser.close();
  }
  return out;
}

export { cbaFileName, deckFileName } from "./names";
