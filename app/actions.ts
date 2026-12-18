"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { query } from "@/lib/db";
import { adminEmails, getSession, hashPassword, requireAdmin, requireUser, userCount, verifyLogin } from "@/lib/auth";
import { flatten, latestAssumptions, setPath, validateValue } from "@/lib/assumptions";
import { validateInputs } from "@/lib/validate";
import { siteResult } from "@/lib/calc";
import { getProposal, newRef, proposalView } from "@/lib/proposals";
import { processLogo } from "@/lib/logo";
import { emailConfigured, emailContent, sendProposalEmail } from "@/lib/email";
import { FIXTURE_KEYS, type Counts } from "@/lib/types";

export type FormState = { error?: string; errors?: string[]; ok?: string } | undefined;

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function login(_: FormState, f: FormData): Promise<FormState> {
  const u = await verifyLogin(str(f, "email"), String(f.get("password") ?? ""));
  if (!u) return { error: "That email and password don't match." };
  const s = await getSession();
  s.user = u;
  await s.save();
  redirect("/new");
}

export async function logout() {
  const s = await getSession();
  s.destroy();
  redirect("/login");
}

export async function setupFirstAdmin(_: FormState, f: FormData): Promise<FormState> {
  if ((await userCount()) > 0) return { error: "Setup is already done. Sign in instead." };
  const token = process.env.SETUP_TOKEN;
  if (process.env.VERCEL && !token) return { error: "SETUP_TOKEN isn't set in Vercel yet." };
  if (token && str(f, "token") !== token) return { error: "The setup token doesn't match." };
  const email = str(f, "email").toLowerCase();
  const name = str(f, "name");
  const password = String(f.get("password") ?? "");
  const allowed = adminEmails();
  if (allowed.length && !allowed.includes(email)) return { error: "That email isn't listed in ADMIN_EMAILS." };
  if (!email.includes("@") || name.length < 2) return { error: "Enter a name and a valid email." };
  if (password.length < 10) return { error: "Use a password of at least 10 characters." };
  await query("INSERT INTO users (email, name, password_hash, role) VALUES ($1, $2, $3, 'admin')", [email, name, await hashPassword(password)]);
  const s = await getSession();
  const rows = await query<{ id: number }>("SELECT id FROM users WHERE email = $1", [email]);
  s.user = { id: rows[0].id, email, name, role: "admin" };
  await s.save();
  redirect("/admin/users");
}

export async function createProposal(_: FormState, f: FormData): Promise<FormState> {
  const user = await requireUser();
  const counts = Object.fromEntries(FIXTURE_KEYS.map((k) => [k, Number(str(f, k) || 0)])) as Counts;
  const v = validateInputs({
    client_name: str(f, "client_name"),
    site_name: str(f, "site_name"),
    meeting_date: str(f, "meeting_date"),
    client_emails: str(f, "client_emails").split(/[,;\s]+/).filter(Boolean),
    counts,
  });
  if (!v.ok) return { errors: v.errors };

  let logo: { light: string | null; dark: string | null } = { light: null, dark: null };
  const file = f.get("client_logo");
  if (file instanceof File && file.size > 0) {
    try {
      logo = await processLogo(file);
    } catch (e) {
      return { errors: [(e as Error).message] };
    }
  }

  const av = await latestAssumptions();
  const r = siteResult(av.data, v.value.counts);
  const totals = {
    units: r.units,
    investment: r.investment,
    annual_saving: r.annual_saving,
    five_year_net: r.five_year_net,
    water_kl_year: r.water_kl_year,
    batteries_year: r.batteries_year,
    site_payback_months: r.site_payback_months,
    site_roi_pct: r.site_roi_pct,
  };
  let ref = "";
  for (let i = 0; i < 5; i++) {
    ref = newRef();
    const rows = await query(
      `INSERT INTO proposals (ref, agent_email, agent_name, inputs, assumptions_version_id, totals, client_logo, client_logo_dark)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT (ref) DO NOTHING RETURNING ref`,
      [ref, user.email, user.name, JSON.stringify(v.value), av.id, JSON.stringify(totals), logo.light, logo.dark],
    );
    if (rows.length) break;
    ref = "";
  }
  if (!ref) return { error: "Couldn't create a proposal reference. Please try again." };
  redirect(`/proposals/${ref}`);
}

export async function sendEmail(_: FormState, f: FormData): Promise<FormState> {
  const user = await requireUser();
  const ref = str(f, "ref");
  const p = await getProposal(ref, user);
  if (!p) return { error: "Proposal not found." };
  if (!emailConfigured()) return { error: "Email isn't set up yet. Downloads still work." };
  const to = str(f, "to").split(/[,;\s]+/).filter(Boolean);
  if (!to.length || to.some((e) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))) return { error: "Enter at least one valid client email." };
  if (f.get("confirm") !== "yes") return { error: "Tick the box to confirm you've checked the preview." };

  const view = await proposalView(p);
  const { renderPdfs, cbaFileName, deckFileName } = await import("@/lib/render/pdf");
  const pdfs = await renderPdfs(view, { cba: true, deck: true });
  const content = emailContent(view, user);
  const res = await sendProposalEmail({
    to,
    replyTo: user.email,
    ...content,
    attachments: [
      { filename: cbaFileName(view), content: pdfs.cba! },
      { filename: deckFileName(view), content: pdfs.deck! },
    ],
  });
  const entry = { at: new Date().toISOString(), to, by: user.email, status: res.error ? "failed" : "sent", error: res.error, id: res.id };
  await query(
    `UPDATE proposals SET email_status = $2, email_error = $3, emailed_at = CASE WHEN $2 = 'sent' THEN now() ELSE emailed_at END,
            email_log = email_log || $4::jsonb WHERE ref = $1`,
    [ref, entry.status, res.error ?? null, JSON.stringify([entry])],
  );
  revalidatePath(`/proposals/${ref}`);
  if (res.error) return { error: `Not sent: ${res.error}` };
  return { ok: `Sent to ${to.join(", ")}.` };
}

export async function saveAssumptions(_: FormState, f: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const note = str(f, "note");
  if (note.length < 5) return { error: "Add a short note on why these values changed." };
  const current = await latestAssumptions();
  const next = structuredClone(current.data) as unknown as Record<string, unknown>;
  const flat = flatten(current.data);
  const errors: string[] = [];
  let changed = 0;
  for (const [path, oldVal] of Object.entries(flat)) {
    const raw = f.get(`v:${path}`);
    if (raw === null) continue;
    let val: number | boolean;
    if (typeof oldVal === "boolean") val = raw === "true";
    else {
      val = Number(raw);
      const e = validateValue(path, val);
      if (e) { errors.push(e); continue; }
    }
    if (val !== oldVal) { setPath(next, path, val); changed++; }
  }
  if (errors.length) return { errors };
  if (!changed) return { error: "Nothing changed." };
  const today = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
  const existing = await query<{ version: string }>("SELECT version FROM assumption_versions WHERE version LIKE $1", [`${today}.%`]);
  const version = `${today}.${existing.length + 1}`;
  next.version = version;
  await query("INSERT INTO assumption_versions (version, data, note, created_by) VALUES ($1,$2,$3,$4)", [version, JSON.stringify(next), note, admin.email]);
  revalidatePath("/admin/assumptions");
  return { ok: `Saved as version ${version}. New proposals use it from now on; older proposals keep their own version.` };
}

export async function createUser(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const email = str(f, "email").toLowerCase();
  const name = str(f, "name");
  const role = str(f, "role") === "admin" ? "admin" : "agent";
  const password = String(f.get("password") ?? "");
  if (!email.includes("@") || name.length < 2) return { error: "Enter a name and a valid email." };
  if (password.length < 10) return { error: "Use a temporary password of at least 10 characters." };
  const rows = await query("INSERT INTO users (email, name, password_hash, role) VALUES ($1,$2,$3,$4) ON CONFLICT (email) DO NOTHING RETURNING id", [email, name, await hashPassword(password), role]);
  if (!rows.length) return { error: "That email already has an account." };
  revalidatePath("/admin/users");
  return { ok: `Added ${name} as ${role}. Share the temporary password with them directly.` };
}

export async function resetPassword(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const id = Number(str(f, "id"));
  const password = String(f.get("password") ?? "");
  if (password.length < 10) return { error: "Use a password of at least 10 characters." };
  await query("UPDATE users SET password_hash = $2 WHERE id = $1", [id, await hashPassword(password)]);
  return { ok: "Password updated." };
}

export async function deleteUser(f: FormData) {
  const admin = await requireAdmin();
  const id = Number(str(f, "id"));
  if (id === admin.id) return;
  await query("DELETE FROM users WHERE id = $1", [id]);
  revalidatePath("/admin/users");
}

export async function changeOwnPassword(_: FormState, f: FormData): Promise<FormState> {
  const user = await requireUser();
  const current = String(f.get("current") ?? "");
  const next = String(f.get("password") ?? "");
  if (!(await verifyLogin(user.email, current))) return { error: "Your current password doesn't match." };
  if (next.length < 10) return { error: "Use a password of at least 10 characters." };
  await query("UPDATE users SET password_hash = $2 WHERE id = $1", [user.id, await hashPassword(next)]);
  return { ok: "Password changed." };
}
