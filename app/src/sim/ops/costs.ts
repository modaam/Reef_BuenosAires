/**
 * Every money and labour constant used by the operations layer, in plant currency (EUR).
 * Each value carries its source, or "estimate" where the research found no published number.
 * Research: reports/Robot data for the twin.md §5 and appendix (j);
 * research_notes/Robot data for the twin/costs_and_factory_context.md.
 */
import { LAYOUT } from '../layout';

/** USD → EUR. Estimate: 2026 average rate; used to convert US dealer prices. */
export const USD_TO_EUR = 0.87;
const usd = (x: number) => Math.round(x * USD_TO_EUR);

export const CURRENCY = LAYOUT.currency; // 'EUR'
/** Germany, industrial band 500–1,999 MWh, H1 2026 (Eurostat) — from layout.ts. */
export const PRICE_PER_KWH = LAYOUT.pricePerKWh;

/* ── Robots ─────────────────────────────────────────────────────────────── */

export const ROBOT_PRICE = {
  /** UR10e new, EUR 35,736 excl. VAT, web-shop list 2026 (unchainedrobotics.de; same on Vention). */
  ur10e: 35_736,
  /**
   * ABB IRB 6700-235/2.65 new with IRC5 and spot-weld dress pack. Estimate: no maker price is published;
   * dealer surplus units list at EUR 13,900–15,900 (built 2019) and KUKA/FANUC equivalents at
   * EUR 23–29k, which understate a configured new robot from the maker.
   */
  irb6700: 95_000,
} as const;

/** Installation of a replacement robot: rigging, mounting, I/O, program touch-up (estimate). */
export const REPLACEMENT_INSTALL = {
  ur10e: { labourHours: 16, crew: 2, downtimeHours: 8 }, // estimate: 1 day, 2 people
  irb6700: { labourHours: 48, crew: 3, downtimeHours: 16 }, // estimate: 2 shifts with crane and calibration
} as const;

/** Market value decline per year (declining balance) and floor; estimate fitted to used KUKA KR 210 listings (45–65 % at 5–12 years of the new-surplus price). */
export const DEPRECIATION_PER_YEAR = 0.2;
export const RESIDUAL_FLOOR = 0.1;
/** Germany AfA table: industrial robots 6 years (BMF AfA-Tabelle Maschinenbau 5.1). Used to spread the capital charge. */
export const TAX_LIFE_YEARS = 6;

/** Operating hours per year by line: body shop 3 shifts, packaging 2 shifts (estimate; ABB states intervals at "3 shifts"). */
export const HOURS_PER_YEAR: Record<string, number> = { A: 6_000, B: 4_000 };
export const DEFAULT_HOURS_PER_YEAR = 5_000;

/** Mean time between failures, hours. ABB IRB 6700 400,000 h (ABB datasheet 2013, maker claim). UR: none published, estimate 100,000 h. */
export const MTBF_HOURS = { ur10e: 100_000, irb6700: 400_000 } as const;
/** Overhaul point, hours: ABB "around 40000 hours" (product manual p.122). UR: no figure, estimate 35,000 h. */
export const OVERHAUL_HOURS = { ur10e: 35_000, irb6700: 40_000 } as const;
/** Overhaul cost if due. UR: one joint set ≈ USD 43–46k (2 × Size 4 + Size 3 + 3 × Size 2, dealer); ABB: estimate. */
export const OVERHAUL_COST = { ur10e: usd(44_500), irb6700: 28_000 } as const;
/** Routine preventive maintenance per year (inspections, filters, oil share, battery share). Estimate. */
export const ROUTINE_PER_YEAR = { ur10e: 450, irb6700: 1_900 } as const;

/* ── Labour ─────────────────────────────────────────────────────────────── */

/** Technician rate, EUR/h. Estimate based on USD 115–150/h (US integrator rate sheet 2025). */
export const LABOUR_RATE = 120;
/** Overtime multiplier for unplanned call-outs (rate sheet: ×1.2 overtime, ×1.5 weekends). */
export const OVERTIME_FACTOR = 1.5;
/** Priority / expediting fee per unplanned call-out: USD 550 (same rate sheet). */
export const PRIORITY_FEE = usd(550);
/** Emergency parts cost 30–40 % more than planned purchases (Reliamag aggregator). */
export const EXPEDITE_FACTOR = 1.35;

/* ── Downtime ───────────────────────────────────────────────────────────── */

/**
 * Lost contribution per hour of line stop, EUR. Estimate: plant-specific values for a single line.
 * Body shop: a line segment of a car plant (Siemens 2024 puts a whole large car plant at USD 2.3M/h).
 * Packaging: a carton line (Siemens 2024 FMCG plant USD 36k/h; small lines a few thousand).
 */
export const DOWNTIME_PER_HOUR: Record<string, number> = { A: 42_000, B: 3_500 };
export const DEFAULT_DOWNTIME_PER_HOUR = 10_000;

/**
 * Planned work runs in a planned stop (a non-production shift or weekend shift): only the hours beyond
 * this window, plus a restart loss, cost production. Estimate.
 */
export const PLANNED_WINDOW_H = 8;
export const RESTART_LOSS_H = 0.5;

/** Production hours lost by planned work that keeps the robot out of service for `serviceHours`. */
export function plannedLostHours(serviceHours: number): number {
  return Math.max(0, serviceHours - PLANNED_WINDOW_H) + Math.min(RESTART_LOSS_H, serviceHours);
}

/** Extra hours before an unplanned repair can start (diagnosis, call-out, parts). Estimate. */
export const UNPLANNED_WAIT_HOURS = {
  ur10e: { joint: 6, small: 2 },
  irb6700: { motor: 12, gearbox: 36, small: 3 },
} as const;
/** Unplanned work itself takes longer (unprepared, damaged surroundings). Estimate. */
export const UNPLANNED_WORK_FACTOR = 1.4;

/* ── Parts ──────────────────────────────────────────────────────────────── */

export interface Part {
  name: string;
  unitCost: number;
}

const part = (name: string, unitCost: number): Part => ({ name, unitCost });

/** Universal Robots e-Series parts (US distributor prices, Dec 2026, automationdistribution.com), converted to EUR. */
export const UR_PARTS = {
  /** Joint Size 4 (base, shoulder): USD 8,850–9,119; midpoint. */
  jointSize4: part('Joint module, Size 4', usd(8_985)),
  /** Joint Size 3 (elbow): USD 6,523–7,816; midpoint. Must be made after 12 Nov 2020 for a UR10e elbow. */
  jointSize3: part('Joint module, Size 3', usd(7_170)),
  /** Joint Size 2 (wrists): USD 6,254–6,507; midpoint. */
  jointSize2: part('Joint module, Size 2', usd(6_380)),
  /** Control box excl. pendant: USD 8,357–9,862; midpoint. */
  controlBox: part('Control box', usd(9_110)),
  /** Teach pendant e-Series: USD 3,465. */
  pendant: part('Teach pendant', usd(3_465)),
  /** Controller filter, 5 pcs: USD 120. */
  filters: part('Control box air filters (5)', usd(120)),
  /** Energy eater with fan: USD 583 (used as the fan unit price). */
  fan: part('Control box fan unit', usd(583)),
  /** Robot-to-control-box high-flex cable, 6 m: USD 1,437.50. */
  robotCable: part('Robot cable, 6 m', usd(1_437.5)),
  /** External sealing set UR10e: USD 209 (flat rings to keep IP54 after opening a joint). */
  sealingSet: part('Flat ring and sealing set', usd(209)),
  /** Lid set UR10e/UR16e: USD 452. */
  lidSet: part('Blue lid set', usd(452)),
  /** Base UR10e: USD 828 (not used by default procedures). */
  base: part('Base mounting part', usd(828)),
  /** Bolts for the base: estimate. */
  baseBolts: part('Base mounting bolts (4)', 25),
} as const;

/** UR joint module by joint index: 0, 1 Size 4; 2 Size 3; 3–5 Size 2 (UR service manual part 124041 = Size 4). */
export function urJointPart(joint: number): Part {
  return joint <= 1 ? UR_PARTS.jointSize4 : joint === 2 ? UR_PARTS.jointSize3 : UR_PARTS.jointSize2;
}

/**
 * ABB IRB 6700 parts. Maker prices are quote-only: all values are estimates unless noted.
 * Aftermarket references: servo motor 3HAC040656-002 USD 3,709; harness axes 1–4 USD 1,990 (inrobots.shop).
 */
export const ABB_PARTS = {
  motorMain: part('Servo motor with brake, axes 1–3', 6_500), // estimate (aftermarket USD 3,709 for a smaller unit)
  motorWrist: part('Servo motor with brake, axes 4–6', usd(3_709)), // aftermarket listing 3HAC040656-002
  gearbox1: part('Gearbox, axis 1', 14_000), // estimate
  gearbox2: part('Gearbox, axis 2', 13_000), // estimate
  gearbox3: part('Gearbox, axis 3', 9_500), // estimate
  wristUnit: part('Wrist unit, axes 4–5', 18_000), // estimate: axes 4 and 5 have no separate gearbox procedure
  gearbox6: part('Gearbox, axis 6', 4_800), // estimate
  oil: part('Gear oil, one gearbox fill', 180), // estimate
  oRings: part('O-ring and seal kit', 60), // estimate
  harness: part('Cable harness, axes 1–6', 2_600), // estimate (aftermarket axes 1–4 harness USD 1,990)
  balancer: part('Balancing device', 7_500), // estimate
  balancerKit: part('Balancing device service kit', 900), // estimate
  smb: part('Serial measurement board', 1_900), // estimate
  smbBattery: part('SMB battery pack', 180), // estimate
  cabinetFan: part('Cabinet cooling fan', 420), // estimate
  cabinetFilter: part('Cabinet air filters', 60), // estimate
  stopPin: part('Axis 1 mechanical stop pin', 140), // estimate
  baseBolts: part('Foundation bolts M24 (8)', 160), // estimate
  motorFan: part('Motor cooling fan, axis 1', 420), // estimate (optional axis-1 fan, "fan failure stops the robot")
} as const;

/** Facility parts for supply and room problems (all estimates). */
export const FACILITY_PARTS = {
  fuses: part('Main fuse set', 45),
  hvacRepair: part('Air handling fan motor', 1_500),
  isolators: part('Press isolation mounts', 2_400),
  dryingBags: part('Cabinet drying bags', 40),
} as const;

export function abbGearboxPart(joint: number): Part {
  return joint === 0 ? ABB_PARTS.gearbox1 : joint === 1 ? ABB_PARTS.gearbox2 : joint === 2 ? ABB_PARTS.gearbox3 : joint === 5 ? ABB_PARTS.gearbox6 : ABB_PARTS.wristUnit;
}

export function abbMotorPart(joint: number): Part {
  return joint <= 2 ? ABB_PARTS.motorMain : ABB_PARTS.motorWrist;
}

/** Collateral damage when a joint is run until it fails (tool, fixture, scrap in the station). Estimate. */
export const COLLATERAL = {
  ur10e: 1_200, // gripper / carton damage, one joint swap usually suffices
  irb6700: 6_500, // weld gun, fixture and car body scrap
} as const;

/** Electricians' time to find and fix a supply or room problem (no robot parts). Estimate. */
export const FACILITY_CALLOUT = 350;

export function downtimeRate(lineId: string): number {
  return DOWNTIME_PER_HOUR[lineId] ?? DEFAULT_DOWNTIME_PER_HOUR;
}

export function hoursPerYear(lineId: string): number {
  return HOURS_PER_YEAR[lineId] ?? DEFAULT_HOURS_PER_YEAR;
}
