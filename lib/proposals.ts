import "server-only";
import { query } from "./db";
import { assumptionsById } from "./assumptions";
import { buildView } from "./view";
import type { ProposalInputs } from "./types";
import type { SessionUser } from "./auth";

export interface ProposalRecord {
  ref: string;
  agent_email: string;
  agent_name: string;
  created_at: string;
  inputs: ProposalInputs;
  assumptions_version_id: number;
  totals: Record<string, unknown>;
  client_logo: string | null;
  client_logo_dark: string | null;
  email_status: string;
  email_error: string | null;
  emailed_at: string | null;
  email_log: { at: string; to: string[]; status: string; error?: string; id?: string; by: string }[];
}

const j = <T,>(v: unknown): T => (typeof v === "string" ? JSON.parse(v) : v) as T;
const norm = (r: ProposalRecord): ProposalRecord => ({ ...r, inputs: j(r.inputs), totals: j(r.totals), email_log: j(r.email_log) });

export function newRef(date = new Date()): string {
  const ist = new Date(date.getTime() + 5.5 * 3600 * 1000);
  const ymd = ist.toISOString().slice(2, 10).replace(/-/g, "");
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 4; i++) s += alphabet[Math.floor(Math.random() * alphabet.length)];
  return `VHS-${ymd}-${s}`;
}

export async function getProposal(ref: string, user: SessionUser): Promise<ProposalRecord | null> {
  const rows = await query<ProposalRecord>("SELECT * FROM proposals WHERE ref = $1", [ref]);
  const p = rows[0];
  if (!p) return null;
  if (user.role !== "admin" && p.agent_email.toLowerCase() !== user.email.toLowerCase()) return null;
  return norm(p);
}

export async function listProposals(user: SessionUser, q: string): Promise<ProposalRecord[]> {
  const like = `%${q.trim()}%`;
  const rows = await query<ProposalRecord>(
    `SELECT ref, agent_email, agent_name, created_at, inputs, assumptions_version_id, totals, email_status, emailed_at,
            NULL AS client_logo, NULL AS client_logo_dark, email_error, '[]'::jsonb AS email_log
       FROM proposals
      WHERE ($1 OR lower(agent_email) = lower($2))
        AND ($3 = '%%' OR inputs->>'client_name' ILIKE $3 OR inputs->>'site_name' ILIKE $3 OR ref ILIKE $3)
      ORDER BY created_at DESC LIMIT 200`,
    [user.role === "admin", user.email, like],
  );
  return rows.map(norm);
}

/** Rebuilds the view from the stored inputs and the stored assumptions version, never the current one. */
export async function proposalView(p: ProposalRecord) {
  const av = await assumptionsById(p.assumptions_version_id);
  return buildView(av.data, p.inputs, p.ref, { light: p.client_logo, dark: p.client_logo_dark });
}
