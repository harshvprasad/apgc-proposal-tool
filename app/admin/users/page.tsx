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
        <div className="card overflow-x-auto p-0">
          <table className="t">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Reset password</th><th></th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>{effectiveRole(u.email, u.role)}</td>
                  <td>
                    <SimpleForm action={resetPassword} submitLabel="Set" className="flex items-center gap-2" buttonClass="btn btn-ghost">
                      <input type="hidden" name="id" value={u.id} />
                      <input className="field w-40" name="password" type="password" placeholder="New password" autoComplete="new-password" minLength={10} />
                    </SimpleForm>
                  </td>
                  <td>
                    {u.id !== admin.id && (
                      <form action={deleteUser}><input type="hidden" name="id" value={u.id} /><button className="text-sm text-[#8A1C1C] hover:underline">Remove</button></form>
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
