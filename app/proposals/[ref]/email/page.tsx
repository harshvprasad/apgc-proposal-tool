import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getProposal, proposalView } from "@/lib/proposals";
import { emailConfigured, emailContent, emailFrom } from "@/lib/email";
import { cbaFileName, deckFileName } from "@/lib/render/names";
import { sendEmail } from "@/app/actions";
import Shell from "@/components/Shell";
import SimpleForm from "@/components/SimpleForm";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export default async function EmailPage({ params }: { params: Promise<{ ref: string }> }) {
  const user = await requireUser();
  const { ref } = await params;
  const p = await getProposal(ref, user);
  if (!p) notFound();
  const v = await proposalView(p);
  const c = emailContent(v, user);
  const configured = emailConfigured();
  return (
    <Shell user={user}>
      <Link href={`/proposals/${ref}`} className="inline-flex min-h-[44px] items-center rounded-md text-sm text-body hover:underline">← Back to {ref}</Link>
      <h1 className="mb-1 mt-2 text-2xl font-semibold">Email the proposal</h1>
      <p className="mb-5 text-sm text-body">Check the preview. Nothing is sent until you press Send.</p>
      {!configured && (
        <p className="err mb-5">Email isn&apos;t set up yet (RESEND_API_KEY is missing in Vercel). You can still download both PDFs from the proposal page.</p>
      )}
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="card space-y-3">
          <p className="break-words text-sm"><b>From:</b> Vision Hygiene Systems &lt;{emailFrom()}&gt; · <b>Reply-to:</b> {user.email}</p>
          <p className="text-sm"><b>Subject:</b> {c.subject}</p>
          <div className="overflow-x-auto break-words rounded-lg border border-line bg-white p-4" dangerouslySetInnerHTML={{ __html: c.html }} />
          <p className="text-sm text-body"><b>Attachments:</b> {cbaFileName(v)} and {deckFileName(v)}</p>
        </div>
        <div className="card">
          <SimpleForm action={sendEmail} submitLabel="Send" pendingLabel="Rendering PDFs and sending…" buttonClass="btn btn-amber w-full">
            <input type="hidden" name="ref" value={ref} />
            <label className="block">
              <span className="label">To (client emails, comma-separated)</span>
              <input className="field" name="to" type="text" inputMode="email" autoComplete="off" defaultValue={p.inputs.client_emails.join(", ")} required />
            </label>
            <label className="flex min-h-[44px] cursor-pointer items-start gap-3 py-1 text-sm">
              <input type="checkbox" name="confirm" value="yes" className="mt-0.5 shrink-0" />
              <span>I&apos;ve checked the preview and the recipients.</span>
            </label>
          </SimpleForm>
          {p.email_log.length > 0 && (
            <div className="mt-5 border-t border-line pt-3 text-xs text-body">
              <p className="mb-1 font-semibold">Send history</p>
              {p.email_log.slice().reverse().map((e, i) => (
                <p key={i}>{new Date(e.at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} · {e.status} · {e.to.join(", ")}{e.error ? ` · ${e.error}` : ""}</p>
              ))}
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
}
