import { redirect } from "next/navigation";
import { login } from "@/app/actions";
import { currentUser, userCount } from "@/lib/auth";
import SimpleForm from "@/components/SimpleForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if ((await userCount()) === 0) redirect("/setup");
  if (await currentUser()) redirect("/new");
  return (
    <main id="main" tabIndex={-1} className="flex min-h-screen items-center justify-center px-4 py-8 focus:outline-none">
      <div className="card w-full max-w-sm space-y-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/brand/vision-logo.png" alt="Vision" className="h-14 w-auto" />
        <div>
          <h1 className="text-xl font-semibold">APGC proposal tool</h1>
          <p className="text-sm text-body">Sign in with your Vision account.</p>
        </div>
        <SimpleForm action={login} submitLabel="Sign in" pendingLabel="Signing in…">
          <label className="block"><span className="label">Email</span><input className="field" name="email" type="email" autoComplete="username" required /></label>
          <label className="block"><span className="label">Password</span><input className="field" name="password" type="password" autoComplete="current-password" required /></label>
        </SimpleForm>
      </div>
    </main>
  );
}
