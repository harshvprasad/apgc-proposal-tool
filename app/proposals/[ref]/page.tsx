import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getProposal, proposalView } from "@/lib/proposals";
import { emailConfigured } from "@/lib/email";
import Shell from "@/components/Shell";

export const dynamic = "force-dynamic";

export default async function ProposalPage({ params }: { params: Promise<{ ref: string }> }) {
  const user = await requireUser();
  const { ref } = await params;
  const p = await getProposal(ref, user);
  if (!p) notFound();
  const v = await proposalView(p);
  const kpis: [string, string][] = [
    ["APGC investment", v.investment_inr],
    ["Annual saving (yrs 1–2)", v.annual_saving_inr],
    ["5-year net saving", v.five_year_net_inr],
    ["Site payback", v.site_payback_display],
    ["Water saved / year", v.water_saved_display],
    ["Batteries avoided / year", v.batteries_avoided_display],
  ];
  const lastLog = p.email_log[p.email_log.length - 1];
  return (
    <Shell user={user}>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-text">{v.proposal_ref} · {v.meeting_date}</p>
          <h1 className="text-2xl font-semibold">{v.client_name}</h1>
          <p className="text-body">{v.site_name} · {v.total_units} fixtures · assumptions version {v.assumptions_version}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a className="btn btn-primary" href={`/api/render/cba/${v.proposal_ref}`}>Download cost-benefit PDF</a>
          <a className="btn btn-primary" href={`/api/render/deck/${v.proposal_ref}`}>Download client deck PDF</a>
          <Link className="btn btn-amber" href={`/proposals/${v.proposal_ref}/email`}>Email to client</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {kpis.map(([l, val]) => (
          <div key={l} className="card border-t-4 border-t-amber p-3">
            <p className="font-display text-lg font-bold text-amber-text">{val}</p>
            <p className="text-xs text-body">{l}</p>
          </div>
        ))}
      </div>

      <div className="card mt-6 overflow-x-auto p-0">
        <table className="t">
          <thead><tr><th>Existing fixture type</th><th className="text-right">Units</th><th className="text-right">Cost / unit / yr</th><th className="text-right">Saving / yr</th><th className="text-right">APGC investment</th><th className="text-right">5-yr net saving</th><th className="text-right">Payback</th></tr></thead>
          <tbody>
            {v.rows.map((r) => (
              <tr key={r.label}><td>{r.label}</td><td className="text-right">{r.units}</td><td className="text-right">{r.existing_cost_unit_inr}</td><td className="text-right">{r.annual_saving_inr}</td><td className="text-right">{r.investment_inr}</td><td className="text-right">{r.five_year_net_inr}</td><td className="text-right">{r.payback_display}</td></tr>
            ))}
            <tr className="bg-[#F7D58E] font-semibold"><td>Total</td><td className="text-right">{v.total_units}</td><td></td><td className="text-right">{v.annual_saving_inr}</td><td className="text-right">{v.investment_inr}</td><td className="text-right">{v.five_year_net_inr}</td><td className="text-right">{v.site_payback_display}</td></tr>
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-sm text-body">
        Email: {p.email_status === "sent" ? `sent ${lastLog ? `to ${lastLog.to.join(", ")} ` : ""}` : p.email_status === "failed" ? `last attempt failed (${p.email_error})` : "not sent yet"}
        {!emailConfigured() && " · Email isn't set up yet, but both downloads work."}
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="mb-2 font-semibold">Cost-benefit analysis (2 pages)</h2>
          <iframe title="Cost-benefit PDF preview" src={`/api/render/cba/${v.proposal_ref}?inline=1`} className="h-[720px] w-full rounded-xl border border-line bg-white" />
        </div>
        <div>
          <h2 className="mb-2 font-semibold">Client deck (10 slides)</h2>
          <iframe title="Client deck PDF preview" src={`/api/render/deck/${v.proposal_ref}?inline=1`} className="h-[720px] w-full rounded-xl border border-line bg-white" />
        </div>
      </div>
    </Shell>
  );
}
