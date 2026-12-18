// Renders the golden sample site and the one-row edge case to ./out, with PNG snapshots of every page.
import fs from "node:fs";
import path from "node:path";
import assumptions from "../data/assumptions.json";
import golden from "../data/golden-tests.json";
import { buildView } from "../lib/view";
import { renderPdfs, cbaFileName, deckFileName } from "../lib/render/pdf";
import type { Assumptions, Counts } from "../lib/types";

const a = assumptions as unknown as Assumptions;
const outDir = path.join(process.cwd(), "out");
fs.mkdirSync(outDir, { recursive: true });

const cases: [string, Counts, string][] = [
  ["sample", golden.sample_site.inputs.counts as Counts, "Asterwood Business Park, Pune"],
  ["one-row", { bo_tap: 0, bo_urinal: 0, ac_tap: 0, ac_urinal: 0, manual_tap: 1, manual_urinal: 0 }, "Test Site, Mumbai"],
];
for (const [name, counts, site] of cases) {
  const view = buildView(a, { client_name: "Asterwood Properties", site_name: site, meeting_date: "2026-12-18", client_emails: [], counts }, "VHS-261218-TEST");
  const r = await renderPdfs(view, { cba: true, deck: true });
  fs.writeFileSync(path.join(outDir, `${name}-${cbaFileName(view)}`), r.cba!);
  fs.writeFileSync(path.join(outDir, `${name}-${deckFileName(view)}`), r.deck!);
  console.log(name, "issues:", r.issues.length ? r.issues : "none");
}
