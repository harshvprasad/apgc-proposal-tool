import { requireUser } from "@/lib/auth";
import { changeOwnPassword } from "@/app/actions";
import Shell from "@/components/Shell";
import SimpleForm from "@/components/SimpleForm";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await requireUser();
  return (
    <Shell user={user}>
      <div className="card max-w-md space-y-4">
        <h1 className="text-xl font-semibold">Your account</h1>
        <p className="text-sm text-body">{user.name} · {user.email} · {user.role}</p>
        <SimpleForm action={changeOwnPassword} submitLabel="Change password">
          <label className="block"><span className="label">Current password</span><input className="field" name="current" type="password" autoComplete="current-password" required /></label>
          <label className="block"><span className="label">New password (10+ characters)</span><input className="field" name="password" type="password" autoComplete="new-password" required minLength={10} /></label>
        </SimpleForm>
      </div>
    </Shell>
  );
}
