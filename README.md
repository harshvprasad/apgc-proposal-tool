# APGC proposal tool · Vision Hygiene Systems

Internal tool for Vision's back-office agents. Enter a client's field-survey fixture counts and get:

- a **2-page cost-benefit analysis PDF** (A4, Vision-branded), and
- a **10-slide client deck PDF** (the approved template with the client, site and survey numbers filled in),

to download, or to email to the client after a preview and an explicit **Send**.

## How it works

| Part | Where |
|---|---|
| Calculation engine (pure, tested) | `lib/calc.ts`, `lib/format.ts`, tests in `tests/calc.test.ts` against `data/golden-tests.json` |
| Locked assumptions (version 1) | `data/assumptions.json`, seeded into the database on first run |
| One view for both PDFs | `lib/view.ts` (both PDFs read the same strings, so totals always match) |
| PDF rendering | `lib/render/*`: headless Chromium (`puppeteer-core` + `@sparticuz/chromium`), templates in `templates/` |
| Pages | `/new`, `/proposals`, `/proposals/[ref]`, `/proposals/[ref]/email`, `/admin/assumptions`, `/admin/users`, `/account`, `/setup`, `/login` |
| Storage | Postgres (Neon). Tables are created automatically on first request. |
| Email | Resend (optional; downloads work without it) |

Every proposal stores its inputs and the assumptions version it used. Downloads are re-rendered from those, so an old proposal always reproduces exactly, even after an admin changes the assumptions. Agents can't open `/admin` or change any assumption; admins edit values at `/admin/assumptions`, and every save creates a new version with a who/when/why note and a diff.

## Deploy on Vercel (owner steps)

1. **Import the repo:** vercel.com → Add New → Project → import `apgc-proposal-tool` from GitHub. Framework: Next.js (detected). Don't deploy yet if it asks; add the settings first, or redeploy after step 3.
2. **Add a database:** in the project, Storage → Create → **Neon** (Postgres, free plan is fine) → connect it to the project. This adds `DATABASE_URL` for you.
3. **Environment variables** (Settings → Environment Variables):

   | Name | What it's for | Needed? |
   |---|---|---|
   | `DATABASE_URL` | Postgres connection; added by the Neon step | Yes |
   | `SESSION_SECRET` | Signs login cookies. Any random string of 32+ characters | Yes |
   | `SETUP_TOKEN` | One-time token you type on `/setup` to create the first admin | Yes |
   | `ADMIN_EMAILS` | Comma-separated emails that always have admin rights | Recommended |
   | `RESEND_API_KEY` | Sends proposal emails through Resend | Only for email |
   | `EMAIL_FROM` | Sender address, default `proposals@vhsindia.com` (domain must be verified in Resend) | Only for email |
   | `APP_URL` | The deployed address | Optional |

4. **Deploy** (or Redeploy), open the site, go to `/setup`, and create the first admin with the setup token. Then add agents at **Users**.
5. **Email (later):** create a Resend account, verify the `vhsindia.com` sending domain (DNS records at the domain host), add `RESEND_API_KEY`, redeploy.
6. **Optional:** a custom domain such as `proposals.vhsindia.com` (Settings → Domains, then a CNAME at the domain host).

## Local development

```bash
npm install
npm test                      # golden tests + template checks
npm run dev                   # uses an embedded Postgres in ./.pglite when DATABASE_URL is unset
```

To render PDFs locally, the bundled `@sparticuz/chromium` works on Linux x64. Elsewhere set `CHROME_EXECUTABLE_PATH` to a local Chrome. `RENDER_TESTS=1 npm test` also checks that the CBA is exactly 2 pages, the deck is 10 slides, and nothing runs into a footer, for the six-row sample site and a one-row site. `npm run render:sample` writes sample PDFs to `./out`.

## Judgement calls to know about

- Mains-powered and manual baselines, the 1 L manual-urinal flush saving, the electricity tariff and the ₹6,900 reference battery-tap price are estimates (Dec 2026), marked in `assumptions.json` → `sources`.
- The slide 3 upkeep stat (₹4,420, 64%) is calculated from the assumptions, not typed in.
- Annual saving is the year 1–2 figure. The AMC (₹1,000 per unit a year after the 2-year warranty) is included in the 5-year net saving and the payback.
- Figures exclude GST; APGC prices include installation.
- Generated PDFs aren't stored: they're rendered on demand from the stored inputs and assumptions version, and client logos are stored in Postgres. So no Vercel Blob store is needed.
