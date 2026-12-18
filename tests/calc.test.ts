import { describe, expect, it } from "vitest";
import assumptions from "../data/assumptions.json";
import golden from "../data/golden-tests.json";
import { siteResult, slide3Stat, unitResult } from "../lib/calc";
import { formatInr, formatPayback, formatWater, formatDate } from "../lib/format";
import { validateInputs } from "../lib/validate";
import { FIXTURE_KEYS, type Assumptions, type Counts, type FixtureKey } from "../lib/types";

const a = assumptions as unknown as Assumptions;
const tol = golden.tolerance_inr;
const zero = Object.fromEntries(FIXTURE_KEYS.map((k) => [k, 0])) as Counts;

describe("per-unit golden tests", () => {
  for (const [key, exp] of Object.entries(golden.per_unit)) {
    it(key, () => {
      const u = unitResult(a, key as FixtureKey);
      expect(Math.abs(u.existing_cost_per_year - exp.existing_cost_per_year)).toBeLessThanOrEqual(tol);
      expect(u.water_kl_per_year).toBeCloseTo(exp.water_kl_per_year, 6);
      expect(Math.abs(u.five_year_net_saving - exp.five_year_net_saving)).toBeLessThanOrEqual(tol);
      expect(u.payback_months).toBe(exp.payback_months);
    });
  }
});

describe("sample site", () => {
  const r = siteResult(a, golden.sample_site.inputs.counts as Counts);
  const e = golden.sample_site.expected;
  it("totals", () => {
    expect(r.units).toBe(e.total_units);
    expect(Math.abs(r.investment - e.apgc_investment_inr)).toBeLessThanOrEqual(tol);
    expect(Math.abs(r.annual_saving - e.annual_existing_cost_inr)).toBeLessThanOrEqual(tol);
    expect(Math.abs(r.five_year_net - e.five_year_net_saving_inr)).toBeLessThanOrEqual(tol);
    expect(r.water_kl_year).toBeCloseTo(e.water_saved_kl_per_year, 6);
    expect(r.batteries_year).toBe(e.batteries_avoided_per_year);
    expect(r.site_payback_months).toBe(e.site_payback_months);
    expect(r.rows.length).toBe(6);
  });
});

describe("slide 3 stat", () => {
  it("upkeep", () => {
    const s = slide3Stat(a);
    expect(Math.abs(s.bo_tap_upkeep_inr - golden.slide3_stat.bo_tap_upkeep_inr)).toBeLessThanOrEqual(tol);
    expect(s.bo_tap_upkeep_pct).toBe(golden.slide3_stat.bo_tap_upkeep_pct);
  });
});

describe("edge cases", () => {
  const base = { client_name: "Test Client", site_name: "Test Site", meeting_date: "2026-12-08", client_emails: [] };
  it("rejects all zero", () => {
    const v = validateInputs({ ...base, counts: { ...zero } });
    expect(v.ok).toBe(false);
    if (!v.ok) expect(v.errors.join(" ")).toMatch(/at least one fixture count must be above 0/i);
  });
  it("rejects over 5,000", () => {
    const v = validateInputs({ ...base, counts: { ...zero, bo_tap: 5001 } });
    expect(v.ok).toBe(false);
    if (!v.ok) expect(v.errors.join(" ")).toMatch(/max 5,000 per fixture type/i);
  });
  it("only manual_tap = 1", () => {
    const r = siteResult(a, { ...zero, manual_tap: 1 });
    expect(r.rows.length).toBe(1);
    expect(r.site_payback_months).toBe(13);
  });
});

describe("formatting", () => {
  it("inr", () => {
    expect(formatInr(48500)).toBe("₹48,500");
    expect(formatInr(759000)).toBe("₹7.59 lakh");
    expect(formatInr(13700000)).toBe("₹1.37 Cr");
  });
  it("water, payback, date", () => {
    expect(formatWater(845)).toBe("845 kL");
    expect(formatWater(3390.75)).toBe("3.4 M litres");
    expect(formatPayback(11)).toBe("11 months");
    expect(formatPayback(17)).toBe("1.4 years");
    expect(formatPayback(null)).toBe("Beyond 5 years");
    expect(formatDate("2026-12-08")).toBe("08 Dec 2026");
  });
});
