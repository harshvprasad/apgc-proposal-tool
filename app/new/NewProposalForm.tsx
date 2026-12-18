"use client";
import { useActionState, useMemo, useState } from "react";
import { createProposal } from "@/app/actions";
import { siteResult } from "@/lib/calc";
import { formatCount, formatInr, formatPayback, formatWater } from "@/lib/format";
import { FIXTURE_KEYS, type Assumptions, type Counts } from "@/lib/types";
import { MAX_PER_TYPE } from "@/lib/validate";
import Messages from "@/components/Messages";

export default function NewProposalForm({ assumptions, today }: { assumptions: Assumptions; today: string }) {
  const [state, action, pending] = useActionState(createProposal, undefined);
  const [counts, setCounts] = useState<Record<string, string>>(Object.fromEntries(FIXTURE_KEYS.map((k) => [k, ""])));

  const parsed = useMemo(() => {
    const c = {} as Counts;
    let bad = false;
    for (const k of FIXTURE_KEYS) {
      const n = counts[k] === "" ? 0 : Number(counts[k]);
      if (!Number.isInteger(n) || n < 0 || n > MAX_PER_TYPE) bad = true;
      c[k] = Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
    }
    return { c, bad };
  }, [counts]);
  const r = useMemo(() => siteResult(assumptions, parsed.c), [assumptions, parsed.c]);
  const empty = r.units === 0;

  return (
    <form action={action} className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        <section className="card space-y-4">
          <h2 className="text-lg font-semibold">Client and site</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block"><span className="label">Company name</span><input className="field" name="client_name" autoComplete="organization" required minLength={2} maxLength={80} placeholder="e.g. Oracle India" /></label>
            <label className="block"><span className="label">Site</span><input className="field" name="site_name" required minLength={2} maxLength={80} placeholder="e.g. Oracle Campus, Mumbai" /></label>
            <label className="block"><span className="label">Meeting date</span><input className="field" name="meeting_date" type="date" defaultValue={today} required /></label>
            <label className="block"><span className="label">Client email(s), optional</span><input className="field" name="client_emails" type="text" inputMode="email" autoComplete="off" aria-describedby="emails-hint" placeholder="name@client.com, other@client.com" /><span id="emails-hint" className="sr-only">Separate several addresses with commas.</span></label>
          </div>
          <label className="block">
            <span className="label">Client logo, optional (PNG, JPG or SVG, up to 1 MB)</span>
            <input className="block w-full text-sm" name="client_logo" type="file" accept="image/png,image/jpeg,image/svg+xml" />
          </label>
        </section>

        <section className="card space-y-4">
          <h2 className="text-lg font-semibold">Field-survey counts</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {FIXTURE_KEYS.map((k) => (
              <label key={k} className="block">
                <span className="label">{assumptions.baselines[k].label}</span>
                <input
                  className="field"
                  name={k}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={MAX_PER_TYPE}
                  step={1}
                  placeholder="0"
                  aria-describedby="counts-hint"
                  aria-invalid={counts[k] !== "" && !(Number.isInteger(Number(counts[k])) && Number(counts[k]) >= 0 && Number(counts[k]) <= MAX_PER_TYPE) ? true : undefined}
                  value={counts[k]}
                  onChange={(e) => setCounts({ ...counts, [k]: e.target.value })}
                />
              </label>
            ))}
          </div>
          <p id="counts-hint" className="text-xs text-body">Whole numbers, 0 to 5,000 for each type. At least one must be above 0.</p>
        </section>
        <Messages state={state} />
      </div>

      <aside aria-labelledby="totals-heading" className="space-y-4 lg:sticky lg:top-6 lg:self-start">
        <div className="card space-y-3">
          <h2 id="totals-heading" className="text-lg font-semibold">Live totals</h2>
          {empty ? (
            <p id="totals-empty" className="text-sm text-body">Enter at least one count to see the saving.</p>
          ) : (
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <Kpi label="Fixtures" value={formatCount(r.units)} />
              <Kpi label="APGC investment" value={formatInr(r.investment)} />
              <Kpi label="Annual saving" value={formatInr(r.annual_saving)} />
              <Kpi label="5-year net saving" value={formatInr(r.five_year_net)} />
              <Kpi label="Site payback" value={formatPayback(r.site_payback_months)} />
              <Kpi label="Water saved / year" value={formatWater(r.water_kl_year)} />
              <Kpi label="Batteries avoided / year" value={formatCount(r.batteries_year)} />
            </dl>
          )}
          {parsed.bad && <p role="alert" className="err">Counts must be whole numbers from 0 to 5,000.</p>}
          <p aria-live="polite" className="sr-only">{empty ? "" : `Annual saving ${formatInr(r.annual_saving)}, payback ${formatPayback(r.site_payback_months)}.`}</p>
          <p className="text-xs text-body">Figures exclude GST. APGC prices include installation.</p>
        </div>
        <button className="btn btn-amber w-full" disabled={pending || empty || parsed.bad} aria-describedby={empty ? "totals-empty" : undefined}>
          {pending ? "Generating…" : "Generate proposal"}
        </button>
      </aside>
    </form>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-line bg-cream p-2.5">
      <dt className="text-xs text-body">{label}</dt>
      <dd className="font-display text-base font-bold text-amber-text">{value}</dd>
    </div>
  );
}
