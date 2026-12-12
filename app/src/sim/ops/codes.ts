/**
 * Controller events → the real maker codes and texts.
 *
 * UR: Error Codes Directory, PolyScope 5.26 (e-Series codes; C62 and lower are CB3 generation)
 *   https://www.universal-robots.com/manuals/EN/PDF/Shared/ErrorCodes/ErrorCodes.pdf
 * ABB: Operating manual – Trouble shooting IRC5, 3HAC020738-001 rev K (2010)
 *   https://library.e.abb.com/public/e6617595547fc6c2c1257cc5004451bd/Operating%20manual_Trouble%20shooting_3HAC020738-001_revK_en.pdf
 * Texts are quoted from the research notes (failure_scenarios_and_procedures.md §15, report appendix (d)).
 * `{j}` in a UR code is the joint sub-code A0–A5. `{v}` in a text is replaced by the measured value.
 */
import type { ControllerEvent, WarningReason } from '../contract';
import type { Brand } from './util';

export type EventReason = ControllerEvent['reason'];

export interface CodeRow {
  brand: Brand;
  reason: WarningReason;
  /** Which event kinds the row applies to; omitted = any. */
  kind?: 'warning' | 'stop';
  /** Extra condition on the event (e.g. cold vs hot ambient). */
  when?: (e: ControllerEvent) => boolean;
  code: string;
  text: string;
  /** Severity in the plant log. */
  severity: 'info' | 'warning' | 'alarm';
  source: string;
}

const UR = 'UR Error Codes Directory 5.26';
const ABB = 'ABB IRC5 Trouble shooting 3HAC020738-001 rev K';
const isCold = (e: ControllerEvent) => e.value !== undefined && e.limit !== undefined && e.value < e.limit;

export const CODE_TABLE: CodeRow[] = [
  /* ── Universal Robots e-Series ─────────────────────────────────────── */
  { brand: 'ur', reason: 'following_error', code: 'C153A{j}', text: 'Position deviates from path', severity: 'alarm', source: `${UR}, C153 "Position deviates from path"` },
  { brand: 'ur', reason: 'position_deviation', code: 'C153A{j}', text: 'Position deviates from path', severity: 'warning', source: `${UR}, C153; RTDE joint_position_deviation_ratio` },
  { brand: 'ur', reason: 'collision', code: 'C157A{j}', text: 'Collision detected by joint', severity: 'alarm', source: `${UR}, C157` },
  { brand: 'ur', reason: 'overload', code: 'C155', text: 'Robot cannot maintain its position, check if payload is correct', severity: 'alarm', source: `${UR}, C155` },
  { brand: 'ur', reason: 'payload_mismatch', code: 'C162', text: 'The protective stop was likely caused by incorrectly specified payload mass and/or center of gravity', severity: 'alarm', source: `${UR}, C162` },
  { brand: 'ur', reason: 'overcurrent', code: 'C740A15', text: 'The {v} A current draw of the robot is outside the allowed range', severity: 'alarm', source: `${UR}, C740A15` },
  { brand: 'ur', reason: 'motor_overtemperature', code: 'C261A4', text: 'Temperature is too high ({v} degrees Celsius)', severity: 'alarm', source: `${UR}, C261A4 (CB3 equivalent C62A11, shut down 85 °C)` },
  { brand: 'ur', reason: 'temperature_high', kind: 'warning', when: (e) => e.joint >= 0, code: 'C261A4', text: 'Temperature is too high ({v} degrees Celsius)', severity: 'warning', source: `${UR}, C261A4 (CB3 equivalent C62A1, high 80 °C)` },
  { brand: 'ur', reason: 'temperature_high', kind: 'warning', code: 'C742A1', text: 'Control Box temperature is close to the limit', severity: 'warning', source: `${UR}, C742A1` },
  { brand: 'ur', reason: 'drive_overtemperature', kind: 'warning', code: 'C742A1', text: 'Control Box temperature is close to the limit', severity: 'warning', source: `${UR}, C742A1` },
  { brand: 'ur', reason: 'drive_overtemperature', code: 'C742A2', text: 'Control Box temperature is above the limit', severity: 'alarm', source: `${UR}, C742A2` },
  { brand: 'ur', reason: 'fan_fault', code: 'C274A1', text: 'Fan is not running', severity: 'warning', source: `${UR}, C274A1` },
  { brand: 'ur', reason: 'ambient_out_of_range', when: isCold, code: 'C261A5', text: 'Temperature is too low', severity: 'alarm', source: `${UR}, C261A5` },
  { brand: 'ur', reason: 'ambient_out_of_range', code: 'C261A4', text: 'Temperature is too high ({v} degrees Celsius)', severity: 'alarm', source: `${UR}, C261A4 (ambient too high or robot overloaded)` },
  { brand: 'ur', reason: 'voltage_low', code: 'C192A25', text: 'Potential brownout detected', severity: 'warning', source: `${UR}, C192A25` },
  { brand: 'ur', reason: 'undervoltage', code: 'C740A33', text: '48V voltage is below the minimum allowed limit: {v}', severity: 'alarm', source: `${UR}, C740A33` },
  { brand: 'ur', reason: 'voltage_high', code: 'C740A34', text: '48V voltage is above the maximum allowed limit: {v}', severity: 'warning', source: `${UR}, C740A34` },
  { brand: 'ur', reason: 'overvoltage', code: 'C740A34', text: '48V voltage is above the maximum allowed limit: {v}', severity: 'alarm', source: `${UR}, C740A34 (regeneration: C340A1 energy surplus shutdown)` },
  { brand: 'ur', reason: 'phase_loss', code: 'C305A1', text: 'Power supply voltage too low', severity: 'alarm', source: `${UR}, C305A1 (single-phase control box)` },
  { brand: 'ur', reason: 'power_loss', code: 'C192A25', text: 'Potential brownout detected', severity: 'alarm', source: `${UR}, C192A25` },
  { brand: 'ur', reason: 'encoder_fault', kind: 'warning', code: 'C74', text: 'Joint encoder warning', severity: 'warning', source: `${UR}, C74 "Joint encoder warning"` },
  { brand: 'ur', reason: 'encoder_fault', code: 'C75', text: 'Joint encoder error. If this happens more than twice, replace joint', severity: 'alarm', source: `${UR}, C75 with maker suggestion (C)` },
  { brand: 'ur', reason: 'communication_loss', code: 'C4A{j+12}', text: 'Lost communication with joint', severity: 'alarm', source: `${UR}, C4A12–A17 communication with joint 0–5 lost` },
  { brand: 'ur', reason: 'joint_seized', code: 'C153A{j}', text: 'Position deviates from path', severity: 'alarm', source: `${UR}, C153 (joint cannot follow; total failure ends in "the joint needs repair")` },
  { brand: 'ur', reason: 'brake_test_failed', code: 'C350A0', text: 'Joint position drifted more than allowed', severity: 'warning', source: `${UR}, C350A0 (failed brake system)` },
  { brand: 'ur', reason: 'brake_fault', code: 'C350A3', text: 'Failure detected in brake system, the brake system failed to engage', severity: 'alarm', source: `${UR}, C350A3` },
  { brand: 'ur', reason: 'too_many_stops', code: 'C163A{j}', text: 'More than 50 Protective Stops are detected on the same joint within 8 hours of operation', severity: 'alarm', source: `${UR}, C163 ("the joint needs repair")` },

  /* ── ABB IRC5 ───────────────────────────────────────────────────────── */
  { brand: 'abb', reason: 'following_error', code: '50204', text: 'Motion supervision', severity: 'alarm', source: `${ABB}, 50204` },
  { brand: 'abb', reason: 'position_deviation', code: '50052', text: 'Joint speed error', severity: 'warning', source: `${ABB}, 50052` },
  { brand: 'abb', reason: 'collision', code: '50056', text: 'Joint collision', severity: 'alarm', source: `${ABB}, 50056` },
  { brand: 'abb', reason: 'overload', code: '50055', text: 'Joint load too high', severity: 'alarm', source: `${ABB}, 50055` },
  { brand: 'abb', reason: 'payload_mismatch', code: '50055', text: 'Joint load too high. Might be caused by incorrect load data', severity: 'alarm', source: `${ABB}, 50055 (incorrect load data)` },
  { brand: 'abb', reason: 'overcurrent', kind: 'warning', code: '34303', text: 'Motor current warning', severity: 'warning', source: `${ABB}, 34303` },
  { brand: 'abb', reason: 'overcurrent', code: '34203', text: 'Motor current too high', severity: 'alarm', source: `${ABB}, 34203` },
  { brand: 'abb', reason: 'motor_overtemperature', code: '20252', text: 'Motor temperature high, DRV1', severity: 'alarm', source: `${ABB}, 20252` },
  { brand: 'abb', reason: 'temperature_high', when: (e) => e.joint >= 0, code: '20252', text: 'Motor temperature high, DRV1', severity: 'warning', source: `${ABB}, 20252` },
  { brand: 'abb', reason: 'temperature_high', code: '34307', text: 'Drive unit temperature warning', severity: 'warning', source: `${ABB}, 34307` },
  { brand: 'abb', reason: 'drive_overtemperature', kind: 'warning', code: '34307', text: 'Drive unit temperature warning', severity: 'warning', source: `${ABB}, 34307` },
  { brand: 'abb', reason: 'drive_overtemperature', when: (e) => e.value !== undefined && e.limit !== undefined && e.value >= e.limit + 10, code: '34308', text: 'Drive unit critical temperature error', severity: 'alarm', source: `${ABB}, 34308` },
  { brand: 'abb', reason: 'drive_overtemperature', code: '34306', text: 'Drive unit temperature error', severity: 'alarm', source: `${ABB}, 34306` },
  { brand: 'abb', reason: 'fan_fault', code: '37056', text: 'Cooling fan error', severity: 'warning', source: `${ABB}, 37056` },
  { brand: 'abb', reason: 'ambient_out_of_range', when: isCold, code: '50055', text: 'Joint load too high. Might be caused by low temperature', severity: 'alarm', source: `${ABB}, 50055 (low temperature)` },
  { brand: 'abb', reason: 'ambient_out_of_range', kind: 'warning', code: '34307', text: 'Drive unit temperature warning', severity: 'warning', source: `${ABB}, 34307 (ambient too high)` },
  { brand: 'abb', reason: 'ambient_out_of_range', code: '37209', text: 'Overtemperature in cabinet', severity: 'alarm', source: `${ABB}, 37209 (SYS HALT)` },
  { brand: 'abb', reason: 'voltage_low', code: '34401', text: 'DC link voltage too low warning', severity: 'warning', source: `${ABB}, 34401` },
  { brand: 'abb', reason: 'undervoltage', code: '34402', text: 'DC link voltage too low', severity: 'alarm', source: `${ABB}, 34402 (Motors Off)` },
  { brand: 'abb', reason: 'voltage_high', code: '34405', text: 'DC link voltage too high warning', severity: 'warning', source: `${ABB}, 34405` },
  { brand: 'abb', reason: 'overvoltage', when: (e) => e.value !== undefined && e.limit !== undefined && e.value >= e.limit * 1.05, code: '34404', text: 'DC link voltage is critically high', severity: 'alarm', source: `${ABB}, 34404 (Motors Off with zero torque)` },
  { brand: 'abb', reason: 'overvoltage', code: '34400', text: 'DC link voltage too high', severity: 'alarm', source: `${ABB}, 34400 (Motors Off)` },
  { brand: 'abb', reason: 'phase_loss', code: '34251', text: 'Incoming mains phase missing', severity: 'alarm', source: `${ABB}, 34251` },
  { brand: 'abb', reason: 'power_loss', code: '34252', text: 'Incoming mains missing', severity: 'alarm', source: `${ABB}, 34252` },
  { brand: 'abb', reason: 'encoder_fault', kind: 'warning', code: '38208', text: 'Resolver error', severity: 'warning', source: `${ABB}, 38208` },
  { brand: 'abb', reason: 'encoder_fault', code: '38101', text: 'SMB communication failure', severity: 'alarm', source: `${ABB}, 38101 (SYS FAIL, calibration information lost)` },
  { brand: 'abb', reason: 'communication_loss', code: '38103', text: 'Lost communication with the SMB', severity: 'alarm', source: `${ABB}, 38103 (SYS HALT)` },
  { brand: 'abb', reason: 'joint_seized', code: '50056', text: 'Joint collision', severity: 'alarm', source: `${ABB}, 50056 (torque higher than ordered at low or zero speed: jam or hardware error)` },
  { brand: 'abb', reason: 'brake_test_failed', kind: 'warning', code: '37230', text: 'Brake performance warning', severity: 'warning', source: `${ABB}, 37230` },
  { brand: 'abb', reason: 'brake_test_failed', code: '37231', text: 'Brake performance error', severity: 'alarm', source: `${ABB}, 37231 (reduced max speed)` },
  { brand: 'abb', reason: 'brake_fault', code: '37101', text: 'Brake failure', severity: 'alarm', source: `${ABB}, 37101` },
  { brand: 'abb', reason: 'battery_low', code: '38213', text: 'Battery charge low', severity: 'warning', source: 'ABB IRB 6700 product manual p.199, 38213' },
];

export interface ResolvedCode {
  code: string;
  text: string;
  severity: 'info' | 'warning' | 'alarm';
}

function fill(template: string, e: ControllerEvent): string {
  const j = e.joint >= 0 ? e.joint : 0;
  return template.replace('{j+12}', String(j + 12)).replace('{j}', String(j));
}

function fmtValue(v: number | undefined): string {
  if (v === undefined || !Number.isFinite(v)) return '';
  return Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(1);
}

/** The maker code the real controller of `brand` would show for this event, or null if it shows none. */
export function resolveCode(brand: Brand, e: ControllerEvent): ResolvedCode | null {
  if (e.reason === 'resumed' || e.reason === 'maintenance_started' || e.reason === 'maintenance_done') return null;
  const kind = e.kind === 'warning' ? 'warning' : e.kind === 'stop' ? 'stop' : undefined;
  for (const row of CODE_TABLE) {
    if (row.brand !== brand || row.reason !== e.reason) continue;
    if (row.kind && kind && row.kind !== kind) continue;
    if (row.kind && !kind) continue;
    if (row.when && !row.when(e)) continue;
    const text = row.text.replace('{v}', fmtValue(e.value) || '–');
    return { code: fill(row.code, e), text, severity: e.kind === 'warning' && row.severity === 'alarm' ? 'warning' : row.severity };
  }
  return null;
}

/** Plain-English title for an event when no code applies (or as the log title). */
export const REASON_TITLE: Record<EventReason, string> = {
  following_error: 'Following error too large',
  overcurrent: 'Motor current too high',
  overload: 'Joint overloaded',
  motor_overtemperature: 'Motor too hot',
  drive_overtemperature: 'Drive too hot',
  ambient_out_of_range: 'Room temperature out of range',
  undervoltage: 'Supply voltage too low',
  overvoltage: 'Supply voltage too high',
  phase_loss: 'Mains phase missing',
  power_loss: 'Power lost',
  collision: 'Collision',
  encoder_fault: 'Position sensor fault',
  communication_loss: 'Joint communication lost',
  joint_seized: 'Joint seized',
  brake_fault: 'Brake failure',
  payload_mismatch: 'Wrong payload setting',
  too_many_stops: 'Too many stops on one joint',
  manual: 'Stopped by operator',
  speed_reduced: 'Speed reduced',
  temperature_high: 'Temperature high',
  voltage_low: 'Supply voltage low',
  voltage_high: 'Supply voltage high',
  position_deviation: 'Position deviation growing',
  brake_test_failed: 'Brake test failed',
  battery_low: 'Position memory battery low',
  fan_fault: 'Cooling fan fault',
  resumed: 'Back in production',
  maintenance_started: 'Maintenance started',
  maintenance_done: 'Maintenance finished',
};
