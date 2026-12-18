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
        <form role="search" className="flex w-full gap-2 sm:w-auto">
          <label htmlFor="proposal-search" className="sr-only">Search proposals</label>
          <input id="proposal-search" className="field w-full sm:w-64" name="q" type="search" defaultValue={q} placeholder="Search client, site or ref" />
          <button className="btn btn-ghost">Search</button>
        </form>
      </div>
      <ul className="space-y-3 md:hidden">
        {rows.map((p) => (
          <li key={p.ref} className="card p-4">
            <Link className="block min-h-[44px] rounded-md" href={`/proposals/${p.ref}`}>
              <span className="block text-xs font-semibold text-amber-text">{p.ref} · {formatDate(p.inputs.meeting_date)}</span>
              <span className="block break-words font-display text-lg font-semibold">{p.inputs.client_name}</span>
              <span className="block break-words text-sm text-body">{p.inputs.site_name}</span>
            </Link>
            <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <div><dt className="text-xs text-body">Annual saving</dt><dd className="font-semibold">{formatInr(Number(p.totals.annual_saving))}</dd></div>
              <div><dt className="text-xs text-body">Payback</dt><dd className="font-semibold">{formatPayback(p.totals.site_payback_months as number | null)}</dd></div>
              <div><dt className="text-xs text-body">Email</dt><dd>{p.email_status === "sent" ? "Sent" : p.email_status === "failed" ? "Failed" : "Not sent"}</dd></div>
              {user.role === "admin" && <div><dt className="text-xs text-body">Agent</dt><dd className="break-words">{p.agent_name}</dd></div>}
            </dl>
          </li>
        ))}
        {rows.length === 0 && <li className="card py-8 text-center text-body">No proposals yet. <Link className="underline" href="/new">Create one</Link>.</li>}
      </ul>
      <div className="card hidden overflow-x-auto p-0 md:block" role="region" aria-labelledby="proposals-caption" tabIndex={0}>
        <table className="t">
          <caption id="proposals-caption" className="sr-only">Proposals</caption>
          <thead><tr><th scope="col">Ref</th><th scope="col">Client</th><th scope="col">Site</th><th scope="col">Meeting</th><th scope="col" className="text-right">Annual saving</th><th scope="col" className="text-right">Payback</th><th scope="col">Email</th>{user.role === "admin" && <th scope="col">Agent</th>}</tr></thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.ref}>
                <td><Link className="font-semibold text-amber-text hover:underline" href={`/proposals/${p.ref}`}>{p.ref}</Link></td>
                <td>{p.inputs.client_name}</td>
                <td>{p.inputs.site_name}</td>
                <td>{formatDate(p.inputs.meeting_date)}</td>
                <td className="text-right">{formatInr(Number(p.totals.annual_saving))}</td>
                <td className="text-right">{formatPayback(p.totals.site_payback_months as number | null)}</td>
                <td>{p.email_status === "sent" ? "Sent" : p.email_status === "failed" ? "Failed" : <><span aria-hidden="true">–</span><span className="sr-only">Not sent</span></>}</td>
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
