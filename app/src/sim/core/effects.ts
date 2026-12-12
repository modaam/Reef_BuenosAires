/**
 * Damage → effect maps. Pure functions shared by the plant (the "real robot") and by the twin's
 * `synthesizeCurrent`, so a hypothesis with the true hidden damage reproduces the measured signal.
 *
 * Sign convention: positive joint torque drives positive joint motion. Friction-like torques returned
 * here carry the sign of the velocity (they OPPOSE motion when subtracted from the motor torque).
 * Every function is total: any finite input gives a finite output (damage is clamped to 0…1).
 */
import type { JointPhysics, RobotPhysics } from '../robots/params';
import { BALANCER } from '../robots/params';
import { clamp } from './math';

const c01 = (x: number) => (x > 0 ? (x < 1 ? x : 1) : 0);

/* ───────────────────────────── friction ───────────────────────────── */

export interface FrictionCoeffs {
  fc: number; // Coulomb, N·m
  fv: number; // viscous, N·m·s/rad
  mu: number; // load-dependent Coulomb, N·m per N·m transmitted
}

/** Temperature factor of joint friction (grease viscosity): exp(−k·(T − Tref)), clamped. */
export function frictionTempFactor(jp: JointPhysics, tempC: number, viscous: boolean): number {
  const k = viscous ? jp.frictionTempK : jp.frictionTempK * 0.5;
  return clamp(Math.exp(-k * (tempC - jp.frictionRefC)), 0.5, 4.5);
}

/**
 * Friction coefficients of joint j at housing (grease) temperature `tempC`, lubricant quality
 * `lube` (1 fresh … 0 spent), gearbox damage `dg` and bearing damage `db`.
 *   gearbox: Coulomb × (1 + 0.3 d + 1.2 d²), viscous × (1 + 0.6 d), mesh loss μ × (1 + 2.5 d)
 *   bearing: Coulomb × (1 + 0.25 d), viscous × (1 + 0.15 d)
 *   lubricant: Coulomb × (1 + 0.8 (1 − q)), viscous × (1 + 0.5 (1 − q)), μ × (1 + 0.6 (1 − q))
 */
export function frictionCoeffs(jp: JointPhysics, j: number, tempC: number, lube: number, dg: number, db: number, out: FrictionCoeffs): FrictionCoeffs {
  dg = c01(dg);
  db = c01(db);
  const lq = 1 - c01(lube);
  const fT = frictionTempFactor(jp, tempC, false);
  const vT = frictionTempFactor(jp, tempC, true);
  out.fc = jp.coulomb[j] * fT * (1 + 0.8 * lq) * (1 + 0.3 * dg + 1.2 * dg * dg) * (1 + 0.25 * db);
  out.fv = jp.viscous[j] * vT * (1 + 0.5 * lq) * (1 + 0.6 * dg) * (1 + 0.15 * db);
  out.mu = jp.loadFriction * (1 + 2.5 * dg) * (1 + 0.6 * lq);
  return out;
}

/** Smoothed sign used for dry friction: tanh(v/ε). */
export function smoothSign(v: number, eps: number): number {
  const x = v / eps;
  if (x > 20) return 1;
  if (x < -20) return -1;
  const e = Math.exp(2 * x);
  return (e - 1) / (e + 1);
}

/** Friction torque (sign of velocity). `tauLoad` = magnitude of the transmitted torque. */
export function frictionTorque(f: FrictionCoeffs, qd: number, tauLoad: number, eps: number): number {
  return (f.fc + f.mu * Math.abs(tauLoad)) * smoothSign(qd, eps) + f.fv * qd;
}

/* ───────────────────────────── gearbox ───────────────────────────── */

/** Periodic shape of the gear-mesh error at output angle q: fundamental + 2nd harmonic (worn profile). */
export function gearRippleShape(jp: JointPhysics, j: number, q: number): number {
  const ord = jp.gear.meshOrder[j];
  return Math.sin(ord * q + 0.7 * j) + 0.35 * Math.sin(2 * ord * q + 1.3 + j);
}

/** Gear-mesh torque ripple: 0.25·d² × (transmitted load + 10 % of rated) × shape(q). */
export function gearRipple(jp: JointPhysics, j: number, dg: number, q: number, tauLoad: number): number {
  dg = c01(dg);
  if (dg <= 0) return 0;
  const amp = 0.25 * dg * dg * (Math.abs(tauLoad) + 0.1 * jp.torqueRated[j]);
  return amp * gearRippleShape(jp, j, q);
}

/** Lost motion (arc-min): new value × (1 + 0.6 d + 10 d³). */
export function backlashArcmin(jp: JointPhysics, dg: number): number {
  dg = c01(dg);
  return jp.gear.backlashArcmin * (1 + 0.6 * dg + 10 * dg * dg * dg);
}

/** Torsional stiffness falls with wear: K × (1 − 0.3 d). */
export function gearStiffness(jp: JointPhysics, j: number, dg: number): number {
  return jp.gear.stiffness[j] * (1 - 0.3 * c01(dg));
}

/** Torque the worn gear can still transmit before it skips: capacity × (1 − 0.85 d⁴), at least 15 %. */
export function gearCapacity(jp: JointPhysics, j: number, dg: number): number {
  const d = c01(dg);
  return jp.gear.capacity[j] * Math.max(0.15, 1 - 0.85 * d * d * d * d);
}

/**
 * Joint-angle deviation caused by wear (link angle relative to the motor-side reading), rad.
 * The healthy compliance and backlash are part of the controller's calibration; only the change shows.
 */
export function wearDeflection(jp: JointPhysics, j: number, dg: number, tau: number): number {
  const d = c01(dg);
  if (d <= 0) return 0;
  const ARC = Math.PI / 10800;
  const extraLost = (backlashArcmin(jp, d) - jp.gear.backlashArcmin) * ARC;
  const tauB = 0.03 * jp.torqueRated[j];
  const lost = 0.5 * extraLost * smoothSign(tau, tauB);
  const k0 = jp.gear.stiffness[j];
  const comp = tau * (1 / gearStiffness(jp, j, d) - 1 / k0);
  return lost + comp;
}

/* ───────────────────────────── gearbox life ───────────────────────────── */

export const LIFE_CAP_H = 1e6;

/**
 * Fatigue life in operating hours from the maker formula. `meanW` = mean |ω| over operating time (rad/s, standstill
 * included), `tAv` = speed-weighted p-power mean torque (N·m). Strain-wave: Ln·(Tr/Tav)³·(Nr/Nav), input rpm;
 * RV: K·(N0/Nm)·(T0/Tm)^(10/3), output rpm.
 */
export function gearFatigueLife(jp: JointPhysics, j: number, meanW: number, tAv: number): number {
  const g = jp.gear;
  if (!(meanW > 1e-6) || !(tAv > 1e-6)) return LIFE_CAP_H * 10;
  const rpmOut = (meanW * 60) / (2 * Math.PI);
  const rpm = g.type === 'strain-wave' ? rpmOut * jp.ratio[j] : rpmOut;
  const L = g.ratedLifeH * (g.ratedTorque[j] / tAv) ** g.exponent * (g.ratedSpeedRpm / rpm);
  return Number.isFinite(L) ? Math.min(L, LIFE_CAP_H * 10) : LIFE_CAP_H * 10;
}

/** Lubricant-limited wear life in operating hours at grease temperature `tempC` and lubricant quality `lube` (1 fresh). */
export function gearLubeLife(jp: JointPhysics, j: number, meanW: number, tAv: number, tempC: number, lube: number): number {
  const ll = jp.gear.lubeLife;
  const q = 0.15 + 0.85 * c01(lube);
  let L: number;
  if (ll.kind === 'revolutions') {
    const revPerH = ((Math.max(0, meanW) * jp.ratio[j]) / (2 * Math.PI)) * 3600;
    // the catalogue shortens grease life by (Tr/Tav)³ when the average load exceeds the rating
    const over = Math.min(1, (jp.gear.ratedTorque[j] / Math.max(1e-6, tAv)) ** 3);
    const rev = ll.revAt40 * 10 ** (-ll.log10PerK * (clamp(tempC, -40, 160) - 40)) * over;
    L = revPerH > 1e-6 ? rev / revPerH : LIFE_CAP_H * 10;
  } else {
    L = ll.hAt40 * 2 ** ((40 - clamp(tempC, -40, 160)) / ll.halvingK);
  }
  L *= q;
  return Number.isFinite(L) ? Math.min(L, LIFE_CAP_H * 10) : LIFE_CAP_H * 10;
}

/** Combined projected gearbox life (competing mechanisms), shortened by existing wear d: (1 − 0.8 d), capped. */
export function gearLifeHours(fatigue: number, lubeLimited: number, dGear: number): number {
  const L = (1 - 0.8 * c01(dGear)) / (1 / Math.max(1, fatigue) + 1 / Math.max(1, lubeLimited));
  return Number.isFinite(L) ? Math.min(LIFE_CAP_H, Math.max(1, L)) : LIFE_CAP_H;
}

/* ───────────────────────────── bearing ───────────────────────────── */

/** High-frequency bearing ripple tied to motor speed: amplitude 0.06·d²·peak·(|ω_m|/ω_m,max). */
export function bearingRippleShape(jp: JointPhysics, j: number, q: number): number {
  const ph = jp.bearingOrder * jp.ratio[j] * q;
  return Math.sin(ph) + 0.5 * Math.sin(2.03 * ph + 0.4);
}

export function bearingRipple(jp: JointPhysics, j: number, db: number, q: number, qd: number, qdMax: number): number {
  db = c01(db);
  if (db <= 0) return 0;
  const speedFrac = Math.min(1.5, Math.abs(qd) / Math.max(1e-6, qdMax));
  const amp = 0.06 * db * db * jp.torquePeak[j] * (0.15 + speedFrac);
  return amp * bearingRippleShape(jp, j, q);
}

/* ───────────────────────────── brake ───────────────────────────── */

/** Dragging brake: residual drag torque d·dragMax while moving (sign of velocity). Zero in slip mode. */
export function brakeDrag(jp: JointPhysics, j: number, db: number, slipMode: boolean, qd: number, eps: number): number {
  if (slipMode) return 0;
  const d = c01(db);
  if (d <= 0) return 0;
  return d * jp.brakeDragMax[j] * smoothSign(qd, eps);
}

/** Holding torque of the engaged brake; slipping brakes lose it with damage. */
export function brakeHolding(jp: JointPhysics, j: number, db: number, slipMode: boolean): number {
  const d = c01(db);
  return jp.brakeHold[j] * (slipMode ? Math.max(0, 1 - d) : 1);
}

/* ───────────────────────────── motor ───────────────────────────── */

/** Winding ageing: torque constant × (1 − 0.25 d), resistance × (1 + 0.6 d). */
export function motorKtFactor(dm: number): number {
  return 1 - 0.25 * c01(dm);
}
export function motorRFactor(dm: number): number {
  return 1 + 0.6 * c01(dm);
}
/** Magnet weakening with temperature (NdFeB ≈ −0.12 %/K). */
export function ktTempFactor(tempW: number): number {
  return clamp(1 - 0.0012 * (tempW - 25), 0.8, 1.05);
}
/** Copper resistance with temperature (+0.39 %/K). */
export function rTempFactor(tempW: number): number {
  return clamp(1 + 0.0039 * (tempW - 25), 0.7, 1.9);
}

/* ───────────────────────────── encoder / cable ───────────────────────────── */

/** Encoder noise σ, rad. */
export function encoderNoise(jp: JointPhysics, de: number, model: 'ur10e' | 'irb6700'): number {
  const d = c01(de);
  return jp.encoderNoiseRad + d * d * (model === 'ur10e' ? 3e-4 : 2e-4);
}
/** Probability per 2 ms control step of an encoder glitch (position jump). */
export function encoderGlitchProb(de: number): number {
  // no glitches from ordinary ageing (below 10 % damage)
  const d = Math.max(0, c01(de) - 0.1) / 0.9;
  return 4e-4 * d * d * d;
}

/**
 * Cable fatigue: pose-dependent communication dropouts. `bend` is 0…1 (how far the joint is into the
 * cable's worst bend zone). Probability per 2 ms step.
 */
export function cableDropProb(dc: number, bend: number): number {
  // no dropouts from ordinary ageing (below 10 % damage)
  const d = Math.max(0, c01(dc) - 0.1) / 0.9;
  return 3e-3 * d * d * clamp(bend, 0, 1);
}
/** Mean fraction of time with dropouts (for the twin's synthesis): prob × mean length (5 steps). */
export function cableDropDuty(dc: number, bend: number): number {
  return Math.min(0.5, cableDropProb(dc, bend) * 5);
}
/** Bend factor of joint j: 0 in the middle of its program range, 1 at the ends. */
export function cableBend(q: number, mid: number, half: number): number {
  const x = Math.abs(q - mid) / Math.max(0.05, half);
  return clamp((x - 0.55) / 0.45, 0, 1);
}

/* ───────────────────────────── balancer (ABB axis 2) ───────────────────────────── */

/**
 * Spring balancer torque on axis 2 at joint angle q2 (N·m), healthy. Linear tension spring between the
 * pivot on link_1 and the pin on link_2 (fit by the assets engineer). Returns the torque the spring
 * applies to the joint (it opposes the arm's gravity torque).
 */
export function balancerTorque(q2: number): number {
  const [px, , pz] = BALANCER.pivotInLink1;
  const [ex0, , ez0] = BALANCER.pinInLink2;
  const [ax, , az] = BALANCER.axis2InLink1;
  // pin in link_1: O2 + Ry(q2)·pin (rotation about +y)
  const c = Math.cos(q2);
  const s = Math.sin(q2);
  const exr = c * ex0 + s * ez0;
  const ezr = -s * ex0 + c * ez0;
  const ex = ax + exr;
  const ez = az + ezr;
  const dx = px - ex;
  const dz = pz - ez;
  const L = Math.hypot(dx, dz) || 1e-6;
  const F = BALANCER.f0 + BALANCER.k * (L - BALANCER.l0);
  const ux = dx / L;
  const uz = dz / L;
  // torque about +y of force F·u applied at the pin, lever r = pin − axis (in the xz plane)
  const rx = ex - ax;
  const rz = ez - az;
  // (r × f)_y = rz·fx − rx·fz
  return F * (rz * ux - rx * uz);
}

/** Balancer with spring loss: (1 − d) × healthy. */
export function balancerTorqueDamaged(q2: number, dBal: number): number {
  return (1 - c01(dBal)) * balancerTorque(q2);
}

/* ───────────────────────────── loose mount (base rocking) ───────────────────────────── */

/**
 * Base rocking mode for a loose mount: modal inertia I, stiffness K(d) = 1/(d²·C) and damping ζ.
 * Driven by the reaction of the joint motor torque; the joint sees the pseudo-torque −I·θ̈.
 * State `st` = [θ, θ̇]; returns θ̈. Exact discretisation for a constant input over dt (stable for any K).
 */
export interface MountState {
  th: number;
  thd: number;
  thdd: number;
}

/** Compliance added by fully loose bolts, rad per N·m (gives ≈ 3 mm tool error under rated reaction torque). */
export function mountCompliance(P: RobotPhysics): number {
  return P.model === 'ur10e' ? 1.7e-5 : 3.8e-7;
}

export function mountStep(P: RobotPhysics, dm: number, react: number, dt: number, st: MountState): void {
  const d = c01(dm);
  if (d < 0.02) {
    st.th = 0;
    st.thd = 0;
    st.thdd = 0;
    return;
  }
  const I = P.mount.inertia;
  const K = 1 / (d * d * mountCompliance(P));
  const w = Math.sqrt(K / I);
  const z = P.mount.damping + 0.04 * (1 - d); // looser → less bolt friction damping
  const xs = react / K; // quasi-static deflection
  if (w * dt > 3) {
    // far above the loop rate: quasi-static
    st.thdd = 0;
    st.thd = 0;
    st.th = xs;
    return;
  }
  // exact solution of x'' + 2ζω x' + ω² (x − xs) = 0 over dt (underdamped)
  const wd = w * Math.sqrt(Math.max(1e-6, 1 - z * z));
  const x0 = st.th - xs;
  const v0 = st.thd;
  const e = Math.exp(-z * w * dt);
  const cs = Math.cos(wd * dt);
  const sn = Math.sin(wd * dt);
  const x1 = e * (x0 * cs + ((v0 + z * w * x0) / wd) * sn);
  const v1 = e * (v0 * cs - ((w * w * x0 + z * w * v0) / wd) * sn);
  st.th = x1 + xs;
  st.thd = v1;
  st.thdd = -2 * z * w * v1 - w * w * x1;
}

/* ───────────────────────────── vibration indicator ───────────────────────────── */

/**
 * Joint vibration severity, mm/s RMS (ISO 10816-style indicator), from the computed sources:
 * healthy motion level, floor vibration × transmissibility (amplified by a loose mount),
 * gear-mesh ripple, bearing ripple, base rocking and the balancer spring knock.
 */
export function vibration(
  P: RobotPhysics,
  j: number,
  moving: number,
  floorMmS: number,
  dGear: number,
  dBear: number,
  dMount: number,
  dBal: number,
  speedFrac: number,
  loadFrac: number,
  rockMmS: number,
): number {
  const base = P.vibrationBase * (0.25 + 0.75 * moving) * (0.6 + 0.6 * speedFrac);
  const floor = floorMmS * P.floorTransmissibility[j] * (1 + 4 * c01(dMount));
  const g = c01(dGear);
  const gear = moving * 6 * g * g * (0.3 + loadFrac) * (0.3 + speedFrac);
  const b = c01(dBear);
  // ISO 10816 scale: ≈ 2.5 mm/s at damage 0.5 (alarm zone), ≈ 8 mm/s at 1 (danger)
  const bear = moving * b * (2 + 10 * b) * (0.4 + speedFrac);
  const bal = j === 1 ? moving * 3 * c01(dBal) * c01(dBal) * (0.3 + speedFrac) : 0;
  return Math.sqrt(base * base + floor * floor + gear * gear + bear * bear + rockMmS * rockMmS + bal * bal);
}
