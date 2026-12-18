// Display formatting only. The engine keeps full precision.
const intIN = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

export function formatInr(value: number): string {
  const v = Math.round(value);
  const sign = v < 0 ? "−" : "";
  const abs = Math.abs(v);
  if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(2)} lakh`;
  return `${sign}₹${intIN.format(abs)}`;
}

/** Plain rupee amount with Indian grouping, for small per-unit figures (e.g. ₹4,420). */
export function formatInrExact(value: number): string {
  return `₹${intIN.format(Math.round(value))}`;
}

export function formatWater(kl: number): string {
  if (kl < 1000) return `${intIN.format(Math.round(kl))} kL`;
  return `${(kl / 1000).toFixed(1)} M litres`;
}

export function formatPayback(months: number | null): string {
  if (months === null) return "Beyond 5 years";
  if (months < 12) return `${months} month${months === 1 ? "" : "s"}`;
  return `${(months / 12).toFixed(1)} years`;
}

export function formatCount(n: number): string {
  return intIN.format(Math.round(n));
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** YYYY-MM-DD -> "08 Dec 2026" */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return `${String(d).padStart(2, "0")} ${MONTHS[m - 1]} ${y}`;
}

export function slugify(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60);
}
