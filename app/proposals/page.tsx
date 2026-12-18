import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listProposals } from "@/lib/proposals";
import { formatDate, formatInr, formatPayback } from "@/lib/format";
import Shell from "@/components/Shell";

export const dynamic = "force-dynamic";

export default async function ProposalsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireUser();
  const q = (await searchParams).q ?? "";
  const rows = await listProposals(user, q);
  return (
    <Shell user={user}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{user.role === "admin" ? "All proposals" : "Your proposals"}</h1>
          <p className="text-sm text-body">{rows.length} shown</p>
        </div>
        <form className="flex gap-2">
          <input className="field w-64" name="q" defaultValue={q} placeholder="Search client, site or ref" />
          <button className="btn btn-ghost">Search</button>
        </form>
      </div>
      <div className="card overflow-x-auto p-0">
        <table className="t">
          <thead><tr><th>Ref</th><th>Client</th><th>Site</th><th>Meeting</th><th className="text-right">Annual saving</th><th className="text-right">Payback</th><th>Email</th>{user.role === "admin" && <th>Agent</th>}</tr></thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.ref}>
                <td><Link className="font-semibold text-amber-text hover:underline" href={`/proposals/${p.ref}`}>{p.ref}</Link></td>
                <td>{p.inputs.client_name}</td>
                <td>{p.inputs.site_name}</td>
                <td>{formatDate(p.inputs.meeting_date)}</td>
                <td className="text-right">{formatInr(Number(p.totals.annual_saving))}</td>
                <td className="text-right">{formatPayback(p.totals.site_payback_months as number | null)}</td>
                <td>{p.email_status === "sent" ? "Sent" : p.email_status === "failed" ? "Failed" : "–"}</td>
                {user.role === "admin" && <td>{p.agent_name}</td>}
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={8} className="py-8 text-center text-body">No proposals yet. <Link className="underline" href="/new">Create one</Link>.</td></tr>}
          </tbody>
        </table>
      </div>
    </Shell>
  );
}
