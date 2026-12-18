import fs from "node:fs";
import path from "node:path";
import Mustache from "mustache";
import type { ProposalView } from "../view";

const T = path.join(process.cwd(), "templates");
const read = (...p: string[]) => fs.readFileSync(path.join(T, ...p), "utf8");

export const DECK_SLIDES = [
  "cover", "about", "problem", "apgc", "water", "operations", "cba", "proof", "portfolio", "next",
] as const;

export function cbaHtml(v: ProposalView): string {
  const many = v.rows.length >= 5;
  const breakdownRows = v.breakdown.rows.map((r) => ({ ...r, is_total: r.label.startsWith("Existing cost") }));
  return Mustache.render(read("cba.html"), {
    ...v,
    breakdown: { ...v.breakdown, rows: breakdownRows },
    table_class: many ? "tight" : "",
    fonts_css: read("fonts.css"),
    cba_css: read("cba.css"),
  });
}

export function deckHtml(v: ProposalView): string {
  const slides = DECK_SLIDES.map((s) =>
    read("deck", "slides", `${s}.html`).replace(/<aside>[\s\S]*?<\/aside>/g, ""),
  ).join("\n");
  const body = Mustache.render(slides, v);
  return `<!doctype html><html><head><meta charset="utf-8"><base href="http://apgc.local/"><style>${read("fonts.css")}${read("deck", "deck.css")}${read("deck-page.css")}</style></head><body>${body}</body></html>`;
}
