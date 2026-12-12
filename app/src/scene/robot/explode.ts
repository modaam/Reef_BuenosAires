/**
 * Exploded-view layout and motion.
 *
 * Every joint opens along its own axis. Positions are measured in metres along s·axis from the
 * housing centre (s = side on which the child link lies, measured from the meshes):
 *  - assembled (λ = 0): the pieces are packed inside the housing, centred on it;
 *  - compact (λ = 0.5): the child link moves out by G_C and the pieces sit in the gap, slot by slot;
 *  - full (λ = 1): the child link moves out by G_F and every piece (stator / rotor, wave generator /
 *    circular spline / flexspline, cycloid discs / pin ring …) is separated.
 * Pieces start just beyond the parent mesh (fit.parentMax), so they never hide inside it.
 * Motion: each element has its own critically damped spring; the element's target switches after a
 * short delay given by its rank (link first and parts from the housing outward when opening, the
 * reverse when closing), so the unfold is staggered, reversible and never pops.
 */
import type { ComponentKind, JointSpec, JointVisual } from '../../sim/contract';
import type { JointFit } from './assets';
import { PIECE_RADIUS, type GearKind, type PieceName } from './parts';

interface SlotDef {
  kind: ComponentKind;
  /** Assembled length (unit = housing radius). */
  len: number;
  /** [piece, length, centre within the slot, layout length for the full explode] */
  pieces: [PieceName, number, number, number?][];
}

const BRAKE: SlotDef = { kind: 'brake', len: 0.3, pieces: [['brake-body', 0.24, 0.12], ['brake-disc', 0.07, 0.265]] };
const ENCODER: SlotDef = { kind: 'encoder', len: 0.12, pieces: [['encoder', 0.1, 0.06, 0.16]] };
const MOTOR: SlotDef = { kind: 'motor', len: 0.9, pieces: [['stator', 0.9, 0.45], ['rotor', 0.74, 0.45, 1.5]] };
const BEARING: SlotDef = { kind: 'bearing', len: 0.2, pieces: [['bearing', 0.2, 0.1]] };
const FLANGE: SlotDef = { kind: 'gearbox', len: 0.14, pieces: [['flange', 0.13, 0.07]] };
const STRAIN_WAVE: SlotDef = {
  kind: 'gearbox',
  len: 0.76,
  pieces: [
    ['wave-generator', 0.3, 0.13],
    ['circular-spline', 0.3, 0.15],
    ['flexspline', 0.76, 0.38],
  ],
};
const RV: SlotDef = {
  kind: 'gearbox',
  len: 0.72,
  pieces: [
    ['crankset', 0.72, 0.36],
    ['disc-a', 0.1, 0.35],
    ['disc-b', 0.1, 0.47],
    ['pin-ring', 0.34, 0.41],
  ],
};

export interface PlanPiece {
  name: PieceName;
  kind: ComponentKind;
  /** Axial length in metres (assembled) and outer radius in metres. */
  h: number;
  r: number;
  /** Centre positions (m along s·axis from the housing centre): assembled, compact, full. */
  tA: number;
  tC: number;
  tF: number;
  /** Stagger rank when opening (0 = first). */
  rank: number;
}

export interface JointPlan {
  joint: number;
  gear: GearKind;
  R: number;
  L: number;
  /** Axial unit (m per unit length) = R · f, f ≤ 1 squeezes the stack into short housings. */
  axial: number;
  s: 1 | -1;
  fit: JointFit;
  pieces: PlanPiece[];
  /** Child link displacement (m) at compact / full, and the small seam gap for "modest" joints. */
  GC: number;
  GF: number;
  modestLambda: number;
  /** Cable present on this joint. */
  cable: boolean;
  kinds: ComponentKind[];
  ranks: number;
}

export function lerpTriple(lambda: number, a: number, c: number, f: number): number {
  if (lambda <= 0.5) return a + (c - a) * (lambda / 0.5);
  return c + (f - c) * ((lambda - 0.5) / 0.5);
}

export function makePlan(j: JointVisual, spec: JointSpec | undefined, fit: JointFit, joint: number): JointPlan {
  const kinds = spec?.components ?? ['motor', 'gearbox', 'bearing', 'encoder', 'brake'];
  const gear: GearKind = spec?.gearType === 'rv' ? 'rv' : 'strain-wave';
  const R = j.housingRadius;
  const L = j.housingLength;
  const slots: SlotDef[] = [];
  if (kinds.includes('brake')) slots.push(BRAKE);
  if (kinds.includes('encoder')) slots.push(ENCODER);
  if (kinds.includes('motor')) slots.push(MOTOR);
  if (kinds.includes('bearing')) slots.push(BEARING);
  if (kinds.includes('gearbox')) slots.push(gear === 'rv' ? RV : STRAIN_WAVE, FLANGE);

  const sumA = slots.reduce((s, sl) => s + sl.len, 0);
  const f = sumA > 0 ? Math.min(1, (1.12 * L) / (sumA * R)) : 1;
  const axial = R * f;
  const gapC = 0.16 * R;
  const gapF = 0.42 * R;
  const margin = 0.12 * R;

  const pieces: PlanPiece[] = [];
  // assembled: packed and centred on the housing
  let a0 = (-sumA * axial) / 2;
  const startC = fit.parentMax + margin;
  let c0 = startC;
  for (const sl of slots) {
    for (const [name, h, centre] of sl.pieces) {
      pieces.push({ name, kind: sl.kind, h: h * axial, r: PIECE_RADIUS[name] * R, tA: a0 + centre * axial, tC: c0 + centre * axial, tF: 0, rank: 0 });
    }
    a0 += sl.len * axial;
    c0 += sl.len * axial + gapC;
  }
  const endC = c0 - gapC;
  // full: every piece in its own slot, in order
  let f0 = startC;
  let k = 0;
  for (const sl of slots) {
    for (const [, h, , layoutLen] of sl.pieces) {
      const len = (layoutLen ?? h) * axial;
      pieces[k].tF = f0 + len / 2;
      f0 += len + gapF;
      k++;
    }
  }
  const endF = f0 - gapF;
  const n = pieces.length;
  pieces.forEach((p, i) => (p.rank = n - i)); // the piece nearest the child moves first (rank 1)
  const GC = Math.max(0, endC + margin - fit.childMin);
  const GF = Math.max(GC, endF + margin - fit.childMin);
  const seam = 0.35 * R;
  return {
    joint,
    gear,
    R,
    L,
    axial,
    s: fit.s,
    fit,
    pieces,
    GC,
    GF,
    modestLambda: GC > 0 ? Math.min(0.5, (0.5 * seam) / GC) : 0,
    cable: kinds.includes('cable'),
    kinds,
    ranks: n + 1,
  };
}

/* ── springs ── */

/** Critically damped smoothing (Game Programming Gems 4, "SmoothDamp"); stable for any dt. */
export function smoothDamp(x: number, v: number, target: number, smoothTime: number, dt: number): [number, number] {
  const omega = 2 / smoothTime;
  const xx = omega * dt;
  const exp = 1 / (1 + xx + 0.48 * xx * xx + 0.235 * xx * xx * xx);
  const change = x - target;
  const temp = (v + omega * change) * dt;
  const nv = (v - omega * temp) * exp;
  let nx = target + (change + temp) * exp;
  if ((target - x > 0) === (nx > target)) {
    nx = target;
    return [nx, 0];
  }
  return [nx, nv];
}

export class Spring {
  x = 0;
  v = 0;
  /** Target currently applied (after the stagger delay). */
  eff = 0;
  step(dt: number, smoothTime: number) {
    if (this.x === this.eff && this.v === 0) return;
    const [x, v] = smoothDamp(this.x, this.v, this.eff, smoothTime, dt);
    this.x = Math.abs(x - this.eff) < 1e-4 && Math.abs(v) < 1e-3 ? this.eff : x;
    this.v = this.x === this.eff ? 0 : v;
  }
}

const STAGGER = 0.042; // s between successive elements
const SMOOTH = 0.13; // s, spring smooth time

/**
 * Motion state of one joint: the child link, every piece, plus the robot-level extras that ride on
 * it (balancer on ABB axis 2, mount bolts on joint 1).
 */
export class JointMotion {
  readonly link = new Spring();
  readonly pieces: Spring[];
  readonly extra = new Spring();
  private linkTarget = 0;
  private partsTarget = 0;
  private changedAt = -1e9;
  private opening = true;
  constructor(readonly plan: JointPlan) {
    this.pieces = plan.pieces.map(() => new Spring());
  }

  /** True while anything is open or moving. */
  get active(): boolean {
    if (this.link.x !== 0 || this.link.eff !== 0 || this.extra.x !== 0 || this.extra.eff !== 0) return true;
    for (const p of this.pieces) if (p.x !== 0 || p.eff !== 0) return true;
    return false;
  }

  setTargets(link: number, parts: number, now: number) {
    if (link === this.linkTarget && parts === this.partsTarget) return;
    this.opening = link + parts >= this.linkTarget + this.partsTarget;
    this.linkTarget = link;
    this.partsTarget = parts;
    this.changedAt = now;
  }

  update(now: number, dt: number) {
    const since = now - this.changedAt;
    const n = this.plan.ranks;
    const open = this.opening;
    if (since >= (open ? 0 : n) * STAGGER) this.link.eff = this.linkTarget;
    this.link.step(dt, SMOOTH);
    const pieces = this.plan.pieces;
    for (let i = 0; i < pieces.length; i++) {
      const s = this.pieces[i];
      const rank = pieces[i].rank;
      if (since >= (open ? rank : n - rank) * STAGGER) s.eff = this.partsTarget;
      s.step(dt, SMOOTH);
    }
    const mid = Math.ceil(n / 2);
    if (since >= (open ? mid : n - mid) * STAGGER) this.extra.eff = this.partsTarget;
    this.extra.step(dt, SMOOTH * 1.2);
  }

  /** Child link displacement along s·axis (m). */
  linkOffset(): number {
    return lerpTriple(this.link.x, 0, this.plan.GC, this.plan.GF);
  }

  pieceT(i: number): number {
    const p = this.plan.pieces[i];
    return lerpTriple(this.pieces[i].x, p.tA, p.tC, p.tF);
  }
}
