// Pure calculation engine. No I/O. Every number comes from the Assumptions object.
import {
  FIXTURE_KEYS,
  type Assumptions,
  type Counts,
  type FixtureKey,
  type SiteResult,
  type SiteRow,
  type UnitResult,
} from "./types";

/** First month m (1..horizon*12) where the cumulative monthly saving reaches the price; null if never. */
export function paybackMonths(
  price: number,
  savingForYear: (year: number) => number,
  horizonYears: number,
): number | null {
  if (price <= 0) return 0;
  let cumulative = 0;
  for (let m = 1; m <= horizonYears * 12; m++) {
    const year = Math.ceil(m / 12);
    cumulative += savingForYear(year) / 12;
    if (cumulative >= price - 1e-9) return m;
  }
  return null;
}

export function unitResult(a: Assumptions, key: FixtureKey): UnitResult {
  const c = a.baselines[key];
  const g = a.global;
  const days = g.operating_days_per_year;
  const uses = g.uses_per_fixture_per_day;
  const q = g.tap_quick_wash_share;

  const water_l_per_day =
    c.kind === "urinal"
      ? (c.water_saved_l_per_flush ?? 0) * uses
      : uses * q * (c.water_saved_l_quick_wash ?? 0) +
        uses * (1 - q) * (c.water_saved_l_thorough_wash ?? 0);
  const water_kl_per_year = (water_l_per_day * days) / 1000;

  const components = {
    batteries: c.batteries_per_year * c.battery_cost_inr,
    electricity: c.mains_powered
      ? ((g.mains_sensor_standby_watts * g.standby_hours_per_year) / 1000) * g.electricity_inr_per_kwh
      : 0,
    sensor: c.sensor_failure_rate * c.sensor_cost_inr,
    solenoid: c.solenoid_failure_rate * c.solenoid_cost_inr,
    adaptor: c.adaptor_failure_rate * c.adaptor_cost_inr,
    labour: c.labour_inr_per_year,
    water: water_kl_per_year * g.water_tariff_inr_per_kl,
  };
  const existing_cost_per_year = Object.values(components).reduce((s, v) => s + v, 0);

  const price = c.kind === "urinal" ? a.apgc.urinal_price_inr : a.apgc.tap_price_inr;
  const apgcRunning = (y: number) =>
    y > a.apgc.warranty_years ? a.apgc.amc_inr_per_unit_per_year_after_warranty : 0;
  const saving = (y: number) => existing_cost_per_year - apgcRunning(y);

  let five_year_saving = 0;
  for (let y = 1; y <= g.horizon_years; y++) five_year_saving += saving(y);
  const five_year_net_saving = five_year_saving - price;

  return {
    key,
    label: c.label,
    kind: c.kind,
    water_l_per_day,
    water_kl_per_year,
    components,
    existing_cost_per_year,
    price,
    five_year_saving,
    five_year_net_saving,
    roi_pct: price > 0 ? (five_year_net_saving / price) * 100 : 0,
    payback_months: paybackMonths(price, saving, g.horizon_years),
    batteries_per_year: c.batteries_per_year,
  };
}

export function siteResult(a: Assumptions, counts: Counts): SiteResult {
  const rows: SiteRow[] = [];
  for (const key of FIXTURE_KEYS) {
    const count = counts[key] ?? 0;
    if (count <= 0) continue;
    const u = unitResult(a, key);
    rows.push({
      ...u,
      count,
      row_investment: count * u.price,
      row_annual_saving: count * u.existing_cost_per_year,
      row_five_year_net: count * u.five_year_net_saving,
      row_water_kl_year: count * u.water_kl_per_year,
      row_batteries_year: count * u.batteries_per_year,
    });
  }
  const sum = (f: (r: SiteRow) => number) => rows.reduce((s, r) => s + f(r), 0);
  const units = sum((r) => r.count);
  const investment = sum((r) => r.row_investment);
  const annual_saving = sum((r) => r.row_annual_saving);
  const five_year_net = sum((r) => r.row_five_year_net);
  const amc = a.apgc.amc_inr_per_unit_per_year_after_warranty;
  const siteSaving = (y: number) =>
    annual_saving - (y > a.apgc.warranty_years ? units * amc : 0);

  return {
    rows,
    units,
    investment,
    annual_saving,
    five_year_net,
    water_kl_year: sum((r) => r.row_water_kl_year),
    batteries_year: sum((r) => r.row_batteries_year),
    site_payback_months:
      units > 0 ? paybackMonths(investment, siteSaving, a.global.horizon_years) : null,
    site_roi_pct: investment > 0 ? (five_year_net / investment) * 100 : 0,
  };
}

/** Slide 3 stat: yearly upkeep of one battery-operated tap (water excluded) and its share of a reference tap price. */
export function slide3Stat(a: Assumptions) {
  const u = unitResult(a, "bo_tap");
  const upkeep = u.components.batteries + u.components.sensor + u.components.solenoid + u.components.labour;
  return {
    bo_tap_upkeep_inr: upkeep,
    bo_tap_upkeep_pct: Math.round((upkeep / a.reference.bo_tap_price_inr) * 100),
    bo_tap_reference_price_inr: a.reference.bo_tap_price_inr,
  };
}
