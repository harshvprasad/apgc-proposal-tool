import { requireAdmin, effectiveRole } from "@/lib/auth";
import { query } from "@/lib/db";
import { createUser, deleteUser, resetPassword } from "@/app/actions";
import Shell from "@/components/Shell";
import SimpleForm from "@/components/SimpleForm";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const admin = await requireAdmin();
  const users = await query<{ id: number; email: string; name: string; role: string; created_at: string }>(
    "SELECT id, email, name, role, created_at FROM users ORDER BY created_at",
  );
  return (
    <Shell user={admin}>
      <h1 className="mb-5 text-2xl font-semibold">Users</h1>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="card min-w-0 overflow-x-auto p-0" role="region" aria-labelledby="users-caption" tabIndex={0}>
          <table className="t">
            <caption id="users-caption" className="sr-only">Users</caption>
            <thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Role</th><th scope="col">Reset password</th><th scope="col"><span className="sr-only">Remove</span></th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>{effectiveRole(u.email, u.role)}</td>
                  <td>
                    <SimpleForm action={resetPassword} submitLabel="Set password" className="flex items-center gap-2" buttonClass="btn btn-ghost">
                      <input type="hidden" name="id" value={u.id} />
                      <input className="field w-40" name="password" type="password" aria-label={`New password for ${u.name}`} placeholder="New password" autoComplete="new-password" minLength={10} />
                    </SimpleForm>
                  </td>
                  <td>
                    {u.id !== admin.id && (
                      <form action={deleteUser}><input type="hidden" name="id" value={u.id} /><button className="nav-link text-sm text-[#8A1C1C] underline-offset-2 hover:underline" aria-label={`Remove ${u.name}`}>Remove</button></form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card">
          <h2 className="mb-3 font-semibold">Add a user</h2>
          <SimpleForm action={createUser} submitLabel="Add user">
            <label className="block"><span className="label">Name</span><input className="field" name="name" required /></label>
            <label className="block"><span className="label">Email</span><input className="field" name="email" type="email" required /></label>
            <label className="block"><span className="label">Role</span><select className="field" name="role" defaultValue="agent"><option value="agent">Agent (makes proposals)</option><option value="admin">Admin (also edits assumptions)</option></select></label>
            <label className="block"><span className="label">Temporary password (10+ characters)</span><input className="field" name="password" type="password" autoComplete="new-password" required minLength={10} /></label>
          </SimpleForm>
        </div>
      </div>
    </Shell>
  );
}
