import { redirect } from "next/navigation";
import { setupFirstAdmin } from "@/app/actions";
import { adminEmails, userCount } from "@/lib/auth";
import SimpleForm from "@/components/SimpleForm";

export const dynamic = "force-dynamic";

export default async function SetupPage() {
  if ((await userCount()) > 0) redirect("/login");
  const allowed = adminEmails();
  return (
    <main id="main" tabIndex={-1} className="flex min-h-screen items-center justify-center px-4 py-8 focus:outline-none">
      <div className="card w-full max-w-md space-y-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/brand/vision-logo.png" alt="Vision" className="h-14 w-auto" />
        <div>
          <h1 className="text-xl font-semibold">Create the first admin</h1>
          <p className="text-sm text-body">
            This page works once, while the tool has no users. You&apos;ll need the setup token saved in Vercel as SETUP_TOKEN.
            {allowed.length > 0 && <> The email must be one of the ADMIN_EMAILS.</>}
          </p>
        </div>
        <SimpleForm action={setupFirstAdmin} submitLabel="Create admin">
          <label className="block"><span className="label">Your name</span><input className="field" name="name" autoComplete="name" required /></label>
          <label className="block"><span className="label">Email</span><input className="field" name="email" type="email" autoComplete="email" required /></label>
          <label className="block"><span className="label">Password (10+ characters)</span><input className="field" name="password" type="password" autoComplete="new-password" required minLength={10} /></label>
          <label className="block"><span className="label">Setup token</span><input className="field" name="token" type="password" autoComplete="off" /></label>
        </SimpleForm>
      </div>
    </main>
  );
}
