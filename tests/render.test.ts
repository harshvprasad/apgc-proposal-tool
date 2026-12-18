import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import assumptions from "../data/assumptions.json";
import golden from "../data/golden-tests.json";
import { buildView } from "../lib/view";
import { cbaHtml, deckHtml } from "../lib/render/templates";
import type { Assumptions, Counts } from "../lib/types";

const a = assumptions as unknown as Assumptions;
const sample = buildView(
  a,
  { client_name: "Test Client", site_name: "Test Site, Mumbai", meeting_date: "2026-12-08", client_emails: [], counts: golden.sample_site.inputs.counts as Counts },
  "VHS-261208-TEST",
);
const oneRow = buildView(
  a,
  { client_name: "Test Client", site_name: "Test Site, Mumbai", meeting_date: "2026-12-08", client_emails: [], counts: { bo_tap: 0, bo_urinal: 0, ac_tap: 0, ac_urinal: 0, manual_tap: 1, manual_urinal: 0 } },
  "VHS-261208-TES2",
);

describe("templates", () => {
  it("both PDFs carry the same site totals", () => {
    const cba = cbaHtml(sample);
    const deck = deckHtml(sample);
    for (const v of [sample.investment_inr, sample.annual_saving_inr, sample.five_year_net_inr, sample.site_payback_display, sample.water_saved_display, sample.batteries_avoided_display]) {
      expect(cba).toContain(v);
      expect(deck).toContain(v);
    }
    expect(sample.annual_saving_inr).toBe("₹10.03 lakh");
    expect(sample.investment_inr).toBe("₹13.71 lakh");
    expect(sample.five_year_net_inr).toBe("₹31.93 lakh");
  });
  it("deck has 10 slides, no speaker notes, no unfilled placeholders, no JLL slide", () => {
    const deck = deckHtml(sample);
    expect(deck.match(/<section /g)?.length).toBe(10);
    expect(deck).not.toMatch(/<aside>/);
    expect(deck).not.toMatch(/\{\{/);
    expect(deck).not.toMatch(/JLL/);
    expect(deck).toContain("₹4,420");
    expect(deck).toContain("~64%");
  });
  it("CBA has no unfilled placeholders", () => {
    expect(cbaHtml(sample)).not.toMatch(/\{\{/);
    expect(cbaHtml(oneRow)).not.toMatch(/\{\{/);
  });
});

// Needs Chromium. Run with RENDER_TESTS=1 (and CHROME_EXECUTABLE_PATH if you have a local Chrome).
describe.runIf(process.env.RENDER_TESTS === "1")("PDF layout", () => {
  for (const [name, view] of [["six rows (sample site)", sample], ["one row", oneRow]] as const) {
    it(name, async () => {
      const { renderPdfs } = await import("../lib/render/pdf");
      const r = await renderPdfs(view, { cba: true, deck: true });
      expect(r.issues).toEqual([]);
      expect((await PDFDocument.load(r.cba!)).getPageCount()).toBe(2);
      expect((await PDFDocument.load(r.deck!)).getPageCount()).toBe(10);
    });
  }
});
