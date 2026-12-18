// Turns engine output into display strings. Both PDFs and the app read this same view,
// so every total shown anywhere comes from one calculation.
import { siteResult, slide3Stat } from "./calc";
import { formatCount, formatDate, formatInr, formatInrExact, formatPayback, formatWater } from "./format";
import type { Assumptions, ProposalInputs, SiteResult } from "./types";

export interface ProposalView {
  proposal_ref: string;
  client_name: string;
  site_name: string;
  meeting_date: string;
  meeting_date_iso: string;
  assumptions_version: string;
  amc_start_year: number;
  client_logo_url?: string;
  client_logo_dark_url?: string;
  total_units: string;
  investment_inr: string;
  annual_saving_inr: string;
  five_year_net_inr: string;
  payback_display: string;
  site_payback_display: string;
  site_roi_display: string;
  water_saved_display: string;
  batteries_avoided_display: string;
  bo_tap_upkeep_inr: string;
  bo_tap_upkeep_pct: number;
  bo_tap_reference_price_inr: string;
  rows: {
    label: string;
    units: string;
    existing_cost_unit_inr: string;
    annual_saving_inr: string;
    investment_inr: string;
    five_year_net_inr: string;
    payback_display: string;
  }[];
  breakdown: { headers: string[]; rows: { label: string; cells: string[] }[] };
  assumption_lines: string[];
  method_lines: string[];
  result: SiteResult;
}

const SHORT: Record<string, string> = {
  bo_tap: "Battery taps",
  bo_urinal: "Battery urinal flushers",
  ac_tap: "Mains taps",
  ac_urinal: "Mains urinal flushers",
  manual_tap: "Manual taps",
  manual_urinal: "Manual urinal flushers",
};

const pct = (x: number) => `${Math.round(x * 100)}%`;
const litres = (x: number) => `${x} L`;

export function buildView(
  a: Assumptions,
  inputs: ProposalInputs,
  ref: string,
  logos: { light?: string | null; dark?: string | null } = {},
): ProposalView {
  const r = siteResult(a, inputs.counts);
  const s3 = slide3Stat(a);
  const g = a.global;
  const b = a.baselines;
  const site_payback_display = formatPayback(r.site_payback_months);

  const componentRows: [string, keyof (typeof r.rows)[number]["components"]][] = [
    ["Batteries", "batteries"],
    ["Electricity (standby)", "electricity"],
    ["Sensor replacements", "sensor"],
    ["Solenoid valve replacements", "solenoid"],
    ["Adaptor replacements", "adaptor"],
    ["Maintenance labour", "labour"],
    ["Water (saved by APGC)", "water"],
  ];

  return {
    proposal_ref: ref,
    client_name: inputs.client_name,
    site_name: inputs.site_name,
    meeting_date: formatDate(inputs.meeting_date),
    meeting_date_iso: inputs.meeting_date,
    assumptions_version: a.version,
    amc_start_year: a.apgc.warranty_years + 1,
    client_logo_url: logos.light ?? undefined,
    client_logo_dark_url: logos.dark ?? undefined,
    total_units: formatCount(r.units),
    investment_inr: formatInr(r.investment),
    annual_saving_inr: formatInr(r.annual_saving),
    five_year_net_inr: formatInr(r.five_year_net),
    payback_display: site_payback_display,
    site_payback_display,
    site_roi_display: `${Math.round(r.site_roi_pct)}%`,
    water_saved_display: formatWater(r.water_kl_year),
    batteries_avoided_display: formatCount(r.batteries_year),
    bo_tap_upkeep_inr: formatInrExact(s3.bo_tap_upkeep_inr),
    bo_tap_upkeep_pct: s3.bo_tap_upkeep_pct,
    bo_tap_reference_price_inr: formatInrExact(s3.bo_tap_reference_price_inr),
    rows: r.rows.map((row) => ({
      label: row.label,
      units: formatCount(row.count),
      existing_cost_unit_inr: formatInrExact(row.existing_cost_per_year),
      annual_saving_inr: formatInr(row.row_annual_saving),
      investment_inr: formatInr(row.row_investment),
      five_year_net_inr: formatInr(row.row_five_year_net),
      payback_display: formatPayback(row.payback_months),
    })),
    breakdown: {
      headers: r.rows.map((row) => SHORT[row.key] ?? row.label),
      rows: [
        ...componentRows.map(([label, k]) => ({
          label,
          cells: r.rows.map((row) => (row.components[k] ? formatInrExact(row.components[k]) : "–")),
        })),
        { label: "Existing cost / unit / year", cells: r.rows.map((row) => formatInrExact(row.existing_cost_per_year)) },
        { label: "APGC price / unit (installed)", cells: r.rows.map((row) => formatInrExact(row.price)) },
      ],
    },
    assumption_lines: [
      `Operating days: ${g.operating_days_per_year} a year; uses per fixture: ${g.uses_per_fixture_per_day} a day; taps: ${pct(g.tap_quick_wash_share)} quick washes.`,
      `Water tariff: ${formatInrExact(g.water_tariff_inr_per_kl)} per kL. Water saved per use: urinal flushers ${litres(b.bo_urinal.water_saved_l_per_flush ?? 0)} (manual ${litres(b.manual_urinal.water_saved_l_per_flush ?? 0)}); sensor taps ${litres(b.bo_tap.water_saved_l_quick_wash ?? 0)} quick / ${litres(b.bo_tap.water_saved_l_thorough_wash ?? 0)} thorough wash (manual ${litres(b.manual_tap.water_saved_l_quick_wash ?? 0)} / ${litres(b.manual_tap.water_saved_l_thorough_wash ?? 0)}).`,
      `APGC price, installed: tap ${formatInrExact(a.apgc.tap_price_inr)}, urinal flusher ${formatInrExact(a.apgc.urinal_price_inr)}.`,
      `Warranty: ${a.apgc.warranty_years} years, then AMC of ${formatInrExact(a.apgc.amc_inr_per_unit_per_year_after_warranty)} per unit a year.`,
      `Sensor failures: ${pct(b.bo_tap.sensor_failure_rate)} a year (tap sensor ${formatInrExact(b.bo_tap.sensor_cost_inr)}, urinal sensor ${formatInrExact(b.bo_urinal.sensor_cost_inr)}). Solenoid valves: ${pct(b.bo_tap.solenoid_failure_rate)} a year at ${formatInrExact(b.bo_tap.solenoid_cost_inr)}. Mains adaptors: ${pct(b.ac_tap.adaptor_failure_rate)} a year at ${formatInrExact(b.ac_tap.adaptor_cost_inr)}.`,
      `Batteries: ${b.bo_tap.batteries_per_year} a year per battery tap and ${b.bo_urinal.batteries_per_year} per battery urinal flusher, at ${formatInrExact(b.bo_tap.battery_cost_inr)} each.`,
      `Mains sensors draw ${g.mains_sensor_standby_watts} W on standby around the clock, at ${formatInrExact(g.electricity_inr_per_kwh)} per kWh.`,
    ],
    method_lines: [
      "Existing cost per unit per year = batteries + standby electricity + sensor, solenoid and adaptor replacements (failure rate × part cost) + maintenance labour + the water APGC saves (litres per use × uses × days × tariff).",
      `APGC running cost = ₹0 during the ${a.apgc.warranty_years}-year warranty, then the AMC per unit per year.`,
      "Payback = the first month in which the cumulative saving (existing cost minus APGC running cost) covers the APGC investment.",
      `${g.horizon_years}-year net saving = ${g.horizon_years} years of saving minus the APGC investment.`,
    ],
    result: r,
  };
}
