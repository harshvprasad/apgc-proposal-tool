"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

type Item = { href: string; label: string };

/** Top navigation: a row of links on wider screens, a Menu button with a drop-down list on phones. */
export default function NavMenu({ items, signOut }: { items: Item[]; signOut: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const isCurrent = (href: string) => pathname === href || (href !== "/new" && pathname.startsWith(href + "/"));
  const links = (cls: string) =>
    items.map((i) => (
      <li key={i.href}>
        <Link className={cls} href={i.href} aria-current={isCurrent(i.href) ? "page" : undefined}>
          {i.label}
        </Link>
      </li>
    ));

  return (
    <nav aria-label="Main" className="text-sm">
      <ul className="hidden items-center gap-1 md:flex">
        {links("nav-link")}
        <li>{signOut}</li>
      </ul>
      <button
        ref={buttonRef}
        type="button"
        className="btn btn-ghost md:hidden"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
      >
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
          {open ? <path d="M5 5l10 10M15 5L5 15" /> : <path d="M3 6h14M3 10h14M3 14h14" />}
        </svg>
        Menu
      </button>
      <ul
        id={id}
        hidden={!open}
        className="absolute inset-x-0 top-full z-40 space-y-1 border-b border-line bg-sand px-4 pb-4 pt-2 shadow-md md:hidden"
      >
        {links("nav-link w-full")}
        <li>{signOut}</li>
      </ul>
    </nav>
  );
}
