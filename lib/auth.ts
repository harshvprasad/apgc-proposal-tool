import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getIronSession, type SessionOptions } from "iron-session";
import bcrypt from "bcryptjs";
import { query } from "./db";

export type Role = "agent" | "admin";
export interface SessionUser { id: number; email: string; name: string; role: Role }
interface SessionData { user?: SessionUser }

function sessionOptions(): SessionOptions {
  let password = process.env.SESSION_SECRET;
  if (!password || password.length < 32) {
    if (process.env.VERCEL) throw new Error("SESSION_SECRET must be set to a random string of at least 32 characters.");
    password = "local-development-only-secret-please-change-0000";
  }
  return {
    password,
    cookieName: "apgc_session",
    cookieOptions: { secure: process.env.NODE_ENV === "production", httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 12 },
  };
}

export async function getSession() {
  return getIronSession<SessionData>(await cookies(), sessionOptions());
}

export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS || "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
}

export function effectiveRole(email: string, role: string): Role {
  return role === "admin" || adminEmails().includes(email.toLowerCase()) ? "admin" : "agent";
}

export async function currentUser(): Promise<SessionUser | null> {
  const s = await getSession();
  if (!s.user) return null;
  // Re-read the user so a deleted account or changed role takes effect at once.
  const rows = await query<{ id: number; email: string; name: string; role: string }>(
    "SELECT id, email, name, role FROM users WHERE id = $1",
    [s.user.id],
  );
  if (!rows[0]) return null;
  const u = rows[0];
  return { id: u.id, email: u.email, name: u.name, role: effectiveRole(u.email, u.role) };
}

export async function requireUser(): Promise<SessionUser> {
  const u = await currentUser();
  if (!u) redirect("/login");
  return u;
}

export async function requireAdmin(): Promise<SessionUser> {
  const u = await requireUser();
  if (u.role !== "admin") redirect("/new");
  return u;
}

export async function verifyLogin(email: string, password: string): Promise<SessionUser | null> {
  const rows = await query<{ id: number; email: string; name: string; role: string; password_hash: string }>(
    "SELECT id, email, name, role, password_hash FROM users WHERE lower(email) = lower($1)",
    [email.trim()],
  );
  const u = rows[0];
  if (!u || !(await bcrypt.compare(password, u.password_hash))) return null;
  return { id: u.id, email: u.email, name: u.name, role: effectiveRole(u.email, u.role) };
}

export async function hashPassword(p: string) {
  return bcrypt.hash(p, 10);
}

export async function userCount(): Promise<number> {
  const r = await query<{ n: number }>("SELECT count(*)::int AS n FROM users");
  return r[0].n;
}
