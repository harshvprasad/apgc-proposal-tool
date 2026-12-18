import Link from "next/link";
import type { SessionUser } from "@/lib/auth";
import { logout } from "@/app/actions";

export default function Shell({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-sand">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
          <Link href="/new" className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/brand/vision-logo.png" alt="Vision" className="h-10 w-auto" />
            <span className="hidden font-display text-sm font-semibold text-amber-text sm:inline">APGC proposal tool</span>
          </Link>
          <nav className="flex items-center gap-1 text-sm">
            <Link className="rounded-md px-3 py-1.5 hover:bg-cream" href="/new">New proposal</Link>
            <Link className="rounded-md px-3 py-1.5 hover:bg-cream" href="/proposals">Proposals</Link>
            {user.role === "admin" && (
              <>
                <Link className="rounded-md px-3 py-1.5 hover:bg-cream" href="/admin/assumptions">Assumptions</Link>
                <Link className="rounded-md px-3 py-1.5 hover:bg-cream" href="/admin/users">Users</Link>
              </>
            )}
            <Link className="rounded-md px-3 py-1.5 hover:bg-cream" href="/account">Account</Link>
            <form action={logout}>
              <button className="rounded-md px-3 py-1.5 text-body hover:bg-cream" title={user.email}>Sign out</button>
            </form>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-8">{children}</main>
    </div>
  );
}
