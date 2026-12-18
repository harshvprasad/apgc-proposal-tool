import Link from "next/link";
import type { SessionUser } from "@/lib/auth";
import { logout } from "@/app/actions";
import NavMenu from "./NavMenu";

export default function Shell({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  const items = [
    { href: "/new", label: "New proposal" },
    { href: "/proposals", label: "Proposals" },
    ...(user.role === "admin"
      ? [
          { href: "/admin/assumptions", label: "Assumptions" },
          { href: "/admin/users", label: "Users" },
        ]
      : []),
    { href: "/account", label: "Account" },
  ];
  const signOut = (
    <form action={logout}>
      <button className="nav-link w-full text-body" aria-label={`Sign out ${user.email}`}>Sign out</button>
    </form>
  );
  return (
    <div className="min-h-screen">
      <header className="relative border-b border-line bg-sand">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:px-5">
          <Link href="/new" className="flex min-h-[44px] items-center gap-3 rounded-md">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/brand/vision-logo.png" alt="Vision" className="h-9 w-auto sm:h-10" />
            <span className="sr-only font-display text-sm font-semibold text-amber-text sm:not-sr-only">APGC proposal tool</span>
          </Link>
          <NavMenu items={items} signOut={signOut} />
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-6xl px-4 py-6 focus:outline-none sm:px-5 sm:py-8">
        {children}
      </main>
    </div>
  );
}
