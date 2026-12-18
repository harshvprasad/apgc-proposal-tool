import "server-only";
import { query } from "./db";
import type { Assumptions } from "./types";

export interface AssumptionVersion {
  id: number;
  version: string;
  data: Assumptions;
  note: string;
  created_by: string;
  created_at: string;
}

const parse = (r: AssumptionVersion): AssumptionVersion => ({
  ...r,
  data: typeof r.data === "string" ? JSON.parse(r.data) : r.data,
});

export async function latestAssumptions(): Promise<AssumptionVersion> {
  const rows = await query<AssumptionVersion>("SELECT * FROM assumption_versions ORDER BY id DESC LIMIT 1");
  return parse(rows[0]);
}

export async function assumptionsById(id: number): Promise<AssumptionVersion> {
  const rows = await query<AssumptionVersion>("SELECT * FROM assumption_versions WHERE id = $1", [id]);
  if (!rows[0]) throw new Error(`Assumptions version ${id} not found`);
  return parse(rows[0]);
}

export async function allAssumptionVersions(): Promise<AssumptionVersion[]> {
  const rows = await query<AssumptionVersion>("SELECT * FROM assumption_versions ORDER BY id DESC");
  return rows.map(parse);
}

/** Flattens an assumptions object into dotted paths -> numbers/booleans, for the editor and the diff. */
export function flatten(obj: unknown, prefix = ""): Record<string, number | boolean> {
  const out: Record<string, number | boolean> = {};
  if (obj && typeof obj === "object") {
    for (const [k, v] of Object.entries(obj)) {
      const p = prefix ? `${prefix}.${k}` : k;
      if (typeof v === "number" || typeof v === "boolean") out[p] = v;
      else if (v && typeof v === "object" && !Array.isArray(v) && k !== "sources") Object.assign(out, flatten(v, p));
    }
  }
  return out;
}

export function setPath(obj: Record<string, unknown>, path: string, value: unknown) {
  const parts = path.split(".");
  let cur: Record<string, unknown> = obj;
  for (const p of parts.slice(0, -1)) cur = cur[p] as Record<string, unknown>;
  cur[parts[parts.length - 1]] = value;
}

/** Validation rules for editable values: rates 0–1, prices > 0, other numbers ≥ 0. */
export function validateValue(path: string, v: number): string | null {
  if (!Number.isFinite(v)) return `${path}: not a number`;
  const leaf = path.split(".").pop()!;
  if (leaf.endsWith("_rate") || leaf === "tap_quick_wash_share") {
    if (v < 0 || v > 1) return `${path}: must be between 0 and 1`;
  } else if (leaf.endsWith("price_inr")) {
    if (v <= 0) return `${path}: must be above 0`;
  } else if (leaf === "horizon_years" || leaf === "operating_days_per_year") {
    if (v <= 0 || !Number.isInteger(v)) return `${path}: must be a whole number above 0`;
  } else if (v < 0) return `${path}: cannot be negative`;
  return null;
}
