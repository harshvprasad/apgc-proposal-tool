export const FIXTURE_KEYS = [
  "bo_tap",
  "bo_urinal",
  "ac_tap",
  "ac_urinal",
  "manual_tap",
  "manual_urinal",
] as const;

export type FixtureKey = (typeof FIXTURE_KEYS)[number];
export type Counts = Record<FixtureKey, number>;

export interface BaselineConfig {
  label: string;
  kind: "tap" | "urinal";
  batteries_per_year: number;
  battery_cost_inr: number;
  mains_powered: boolean;
  sensor_failure_rate: number;
  sensor_cost_inr: number;
  solenoid_failure_rate: number;
  solenoid_cost_inr: number;
  adaptor_failure_rate: number;
  adaptor_cost_inr: number;
  labour_inr_per_year: number;
  water_saved_l_per_flush?: number;
  water_saved_l_quick_wash?: number;
  water_saved_l_thorough_wash?: number;
}

export interface Assumptions {
  version: string;
  currency: string;
  notes?: string;
  global: {
    horizon_years: number;
    operating_days_per_year: number;
    water_tariff_inr_per_kl: number;
    uses_per_fixture_per_day: number;
    tap_quick_wash_share: number;
    electricity_inr_per_kwh: number;
    mains_sensor_standby_watts: number;
    standby_hours_per_year: number;
  };
  apgc: {
    urinal_price_inr: number;
    tap_price_inr: number;
    warranty_years: number;
    amc_inr_per_unit_per_year_after_warranty: number;
  };
  reference: { bo_tap_price_inr: number; comment?: string };
  baselines: Record<FixtureKey, BaselineConfig>;
  sources?: Record<string, string[]>;
}

export interface CostComponents {
  batteries: number;
  electricity: number;
  sensor: number;
  solenoid: number;
  adaptor: number;
  labour: number;
  water: number;
}

export interface UnitResult {
  key: FixtureKey;
  label: string;
  kind: "tap" | "urinal";
  water_l_per_day: number;
  water_kl_per_year: number;
  components: CostComponents;
  existing_cost_per_year: number;
  price: number;
  five_year_saving: number;
  five_year_net_saving: number;
  roi_pct: number;
  payback_months: number | null;
  batteries_per_year: number;
}

export interface SiteRow extends UnitResult {
  count: number;
  row_investment: number;
  row_annual_saving: number;
  row_five_year_net: number;
  row_water_kl_year: number;
  row_batteries_year: number;
}

export interface SiteResult {
  rows: SiteRow[];
  units: number;
  investment: number;
  annual_saving: number;
  five_year_net: number;
  water_kl_year: number;
  batteries_year: number;
  site_payback_months: number | null;
  site_roi_pct: number;
}

export interface ProposalInputs {
  client_name: string;
  site_name: string;
  meeting_date: string; // YYYY-MM-DD
  client_emails: string[];
  counts: Counts;
}
