// Local end-to-end check against `next start` on port 3100. Not part of the deployed app.
import puppeteer from "puppeteer-core";
import { PDFDocument } from "pdf-lib";
const BASE = "http://localhost:3100";
const shots = process.argv[2] || "/tmp/e2e";
const b = await puppeteer.launch({ executablePath: process.env.CHROME_EXECUTABLE_PATH, headless: true, args: ["--no-sandbox"], defaultViewport: { width: 1360, height: 900 } });
const p = await b.newPage();
const log = (...a: unknown[]) => console.log(...a);
const submit = async () => { await Promise.all([p.waitForNavigation({ waitUntil: "networkidle0" }).catch(() => {}), p.click("form button:not([type=button])")]); };

await p.goto(BASE + "/", { waitUntil: "networkidle0" });
log("start ->", p.url());
await p.type("input[name=name]", "Test Admin");
await p.type("input[name=email]", "admin@example.com");
await p.type("input[name=password]", "correct-horse-battery");
await p.type("input[name=token]", "test-token");
await submit();
log("after setup ->", p.url());
await p.screenshot({ path: `${shots}/users.png` });

// agent cannot reach admin: create agent, log in as agent
await p.type("form input[name=name]", "Agent One");
await p.type("form input[name=email]:not([type=hidden])", "agent@example.com");
const pw = await p.$$("input[name=password]");
await pw[pw.length - 1].type("agent-password-1");
const btns = await p.$$("button");
for (const bt of btns) { if ((await bt.evaluate((e) => e.textContent)) === "Add user") { await bt.click(); break; } }
await p.waitForFunction(() => document.body.innerText.includes("Added Agent One"), { timeout: 15000 });
log("agent created");

await p.goto(BASE + "/new", { waitUntil: "networkidle0" });
await p.type("input[name=client_name]", "Asterwood Properties");
await p.type("input[name=site_name]", "Asterwood Business Park, Pune");
await p.type("input[name=client_emails]", "facilities@example.com");
const counts: Record<string, number> = { bo_urinal: 40, bo_tap: 60, ac_urinal: 10, ac_tap: 20, manual_urinal: 5, manual_tap: 15 };
for (const [k, v] of Object.entries(counts)) await p.type(`input[name=${k}]`, String(v));
await new Promise((r) => setTimeout(r, 300));
log("live totals:", (await p.$eval("aside", (e) => e.innerText)).replace(/\n/g, " | "));
await p.screenshot({ path: `${shots}/new.png`, fullPage: true });
await Promise.all([p.waitForNavigation({ waitUntil: "networkidle0", timeout: 90000 }), p.click("aside button")]);
log("proposal ->", p.url());
const ref = p.url().split("/").pop()!;
await new Promise((r) => setTimeout(r, 4000));
await p.screenshot({ path: `${shots}/proposal.png`, fullPage: true });

const cookies = (await p.cookies()).map((c) => `${c.name}=${c.value}`).join("; ");
for (const kind of ["cba", "deck"]) {
  const res = await fetch(`${BASE}/api/render/${kind}/${ref}`, { headers: { cookie: cookies } });
  const buf = Buffer.from(await res.arrayBuffer());
  const pages = res.ok ? (await PDFDocument.load(buf)).getPageCount() : -1;
  log(kind, res.status, res.headers.get("content-disposition"), `${buf.length} bytes, ${pages} pages`);
}
const anon = await fetch(`${BASE}/api/render/cba/${ref}`);
log("download without login:", anon.status);

await p.goto(`${BASE}/proposals/${ref}/email`, { waitUntil: "networkidle0" });
log("email page:", (await p.$eval("main", (e) => e.innerText)).slice(0, 300).replace(/\n/g, " | "));
await p.screenshot({ path: `${shots}/email.png`, fullPage: true });

await p.goto(`${BASE}/admin/assumptions`, { waitUntil: "networkidle0" });
const before = await p.$eval("input[name='v:global.water_tariff_inr_per_kl']", (e) => (e as HTMLInputElement).value);
await p.$eval("input[name='v:apgc.tap_price_inr']", (e) => ((e as HTMLInputElement).value = "-5"));
await p.type("input[name=note]", "Validation check");
await p.$$eval("button", (bs) => bs.find((x) => x.textContent === "Save as new version")!.click());
await p.waitForFunction(() => document.body.innerText.includes("must be above 0"), { timeout: 15000 });
log("admin validation ok; water tariff", before);
await p.goto(`${BASE}/admin/assumptions`, { waitUntil: "networkidle0" });
await p.$eval("input[name='v:global.water_tariff_inr_per_kl']", (e) => ((e as HTMLInputElement).value = "160"));
await p.type("input[name=note]", "Test: new water tariff");
await p.$$eval("button", (bs) => bs.find((x) => x.textContent === "Save as new version")!.click());
await p.waitForFunction(() => document.body.innerText.includes("Saved as version"), { timeout: 15000 });
await p.goto(`${BASE}/admin/assumptions`, { waitUntil: "networkidle0" });
log("diff:", (await p.$eval("main .card", (e) => e.innerText)).replace(/\n/g, " | "));
await p.goto(`${BASE}/proposals/${ref}`, { waitUntil: "networkidle0" });
log("old proposal still shows:", (await p.$eval("main", (e) => e.innerText)).match(/assumptions version [\d.-]+/)?.[0], (await p.$eval("main", (e) => e.innerText)).match(/₹10\.03 lakh/)?.[0]);

// log in as agent
await p.deleteCookie(...(await p.cookies()));
await p.goto(BASE + "/login", { waitUntil: "networkidle0" });
await p.type("input[name=email]", "agent@example.com");
await p.type("input[name=password]", "agent-password-1");
await submit();
log("agent login ->", p.url());
await p.goto(BASE + "/admin/assumptions", { waitUntil: "networkidle0" });
log("agent visiting /admin/assumptions ->", p.url());
await p.goto(`${BASE}/proposals/${ref}`, { waitUntil: "networkidle0" });
log("agent opening admin's proposal ->", (await p.title()), (await p.$eval("body", (e) => e.innerText)).slice(0, 60).replace(/\n/g, " "));
await b.close();
