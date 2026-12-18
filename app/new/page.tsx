import { requireUser } from "@/lib/auth";
import { latestAssumptions } from "@/lib/assumptions";
import Shell from "@/components/Shell";
import NewProposalForm from "./NewProposalForm";

export const dynamic = "force-dynamic";

export default async function NewPage() {
  const user = await requireUser();
  const av = await latestAssumptions();
  const today = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
  return (
    <Shell user={user}>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">New APGC proposal</h1>
        <p className="text-sm text-body">Enter the field-survey counts. The totals update as you type. Assumptions version {av.version}.</p>
      </div>
      <NewProposalForm assumptions={av.data} today={today} />
    </Shell>
  );
}
