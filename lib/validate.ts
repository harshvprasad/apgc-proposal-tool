import { FIXTURE_KEYS, type ProposalInputs } from "./types";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MAX_PER_TYPE = 5000;

export type Validation = { ok: true; value: ProposalInputs } | { ok: false; errors: string[] };

export function validateInputs(raw: ProposalInputs): Validation {
  const errors: string[] = [];
  const client_name = (raw.client_name ?? "").trim();
  const site_name = (raw.site_name ?? "").trim();
  if (client_name.length < 2 || client_name.length > 80) errors.push("Company name must be 2–80 characters.");
  if (site_name.length < 2 || site_name.length > 80) errors.push("Site name must be 2–80 characters.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw.meeting_date ?? "")) errors.push("Meeting date is missing.");
  const client_emails = (raw.client_emails ?? []).map((e) => e.trim()).filter(Boolean);
  for (const e of client_emails) if (!EMAIL.test(e)) errors.push(`"${e}" is not a valid email address.`);

  const counts = {} as ProposalInputs["counts"];
  let anyAbove = false;
  let overMax = false;
  for (const k of FIXTURE_KEYS) {
    const n = Number(raw.counts?.[k] ?? 0);
    if (!Number.isInteger(n) || n < 0) errors.push("Fixture counts must be whole numbers of 0 or more.");
    if (n > MAX_PER_TYPE) overMax = true;
    if (n > 0) anyAbove = true;
    counts[k] = n;
  }
  if (overMax) errors.push("Max 5,000 per fixture type.");
  if (!anyAbove) errors.push("At least one fixture count must be above 0.");
  if (errors.length) return { ok: false, errors: [...new Set(errors)] };
  return { ok: true, value: { client_name, site_name, meeting_date: raw.meeting_date, client_emails, counts } };
}
