/**
 * Robot programs: Cartesian task points from the layout → IK → synchronised joint-space segments with
 * a smooth trapezoidal velocity profile (sinusoidal blends: continuous acceleration, bounded jerk).
 * Each segment respects per-joint speed and acceleration limits and the drive torque limits (checked
 * with the twin's inverse dynamics). Cycle variants (one per place slot) all have the same duration.
 */
import type { CellDef, Vec3 } from '../contract';
import type { RobotPhysics, ToolDef } from '../robots/params';
import { balancerTorque } from './effects';
import type { IkTarget } from './kinematics';
import { elbowLift, solveIk } from './kinematics';
import type { MjInstance } from './mujoco';

export interface Segment {
  t0: number;
  T: number;
  /** Blend fraction of the profile (0.5 = no cruise). */
  alpha: number;
  q0: Float64Array;
  dq: Float64Array;
  dwell: boolean;
  phase: string;
  holding: boolean;
  slot: number;
  /** Peak joint speed / max joint speed over the joints (for override limiting). */
  speedFrac: number;
}

export interface CycleVariant {
  slot: number;
  segments: Segment[];
  duration: number;
  /** Duration of motion + process dwells without the trailing wait, s. */
  busy: number;
}

/** Smooth trapezoid: position s∈[0,1], ds/dτ and d²s/dτ² at τ ∈ [0, T]. */
export function profile(tau: number, T: number, alpha: number, out: Float64Array): void {
  if (T <= 0) {
    out[0] = 1;
    out[1] = 0;
    out[2] = 0;
    return;
  }
  if (tau <= 0) {
    out[0] = 0;
    out[1] = 0;
    out[2] = 0;
    return;
  }
  if (tau >= T) {
    out[0] = 1;
    out[1] = 0;
    out[2] = 0;
    return;
  }
  const ta = alpha * T;
  const v = 1 / (T - ta);
  if (tau < ta) {
    const x = (Math.PI * tau) / ta;
    out[0] = (v * (tau - (ta * Math.sin(x)) / Math.PI)) / 2;
    out[1] = (v * (1 - Math.cos(x))) / 2;
    out[2] = (v * Math.PI * Math.sin(x)) / (2 * ta);
  } else if (tau <= T - ta) {
    out[0] = (v * ta) / 2 + v * (tau - ta);
    out[1] = v;
    out[2] = 0;
  } else {
    const tp = T - tau;
    const x = (Math.PI * tp) / ta;
    out[0] = 1 - (v * (tp - (ta * Math.sin(x)) / Math.PI)) / 2;
    out[1] = (v * (1 - Math.cos(x))) / 2;
    out[2] = -(v * Math.PI * Math.sin(x)) / (2 * ta);
  }
}

const ALPHAS = [0.5, 0.42, 0.35, 0.28, 0.22];

/** Minimum duration and blend for a joint move under speed and acceleration limits. */
export function segmentTiming(dq: ArrayLike<number>, vlim: ArrayLike<number>, alim: ArrayLike<number>, tMin = 0.2): { T: number; alpha: number } {
  let best = { T: Infinity, alpha: 0.5 };
  for (const a of ALPHAS) {
    let T = tMin;
    for (let j = 0; j < 6; j++) {
      const d = Math.abs(dq[j]);
      if (d < 1e-9) continue;
      T = Math.max(T, d / (vlim[j] * (1 - a)), Math.sqrt((Math.PI * d) / (2 * a * (1 - a) * alim[j])));
    }
    if (T < best.T) best = { T, alpha: a };
  }
  return best;
}

const prof = new Float64Array(3);

/** Evaluate a segment at local time τ: q, dq/dτ, d²q/dτ². */
export function evalSegment(seg: Segment, tau: number, q: Float64Array, v: Float64Array, a: Float64Array): void {
  if (seg.dwell) {
    for (let j = 0; j < 6; j++) {
      q[j] = seg.q0[j];
      v[j] = 0;
      a[j] = 0;
    }
    return;
  }
  profile(tau, seg.T, seg.alpha, prof);
  for (let j = 0; j < 6; j++) {
    q[j] = seg.q0[j] + seg.dq[j] * prof[0];
    v[j] = seg.dq[j] * prof[1];
    a[j] = seg.dq[j] * prof[2];
  }
}

/** Find the segment index for program time t (cursor for amortised O(1)). */
export function findSegment(segs: Segment[], t: number, cursor: number): number {
  let i = Math.min(Math.max(0, cursor), segs.length - 1);
  while (i < segs.length - 1 && t >= segs[i].t0 + segs[i].T) i++;
  while (i > 0 && t < segs[i].t0) i--;
  return i;
}

/* ─────────────────────────────── program building ─────────────────────────────── */

export interface BuildContext {
  cell: CellDef;
  P: RobotPhysics;
  tool: ToolDef;
  /** Twin instance (configured payload); planning uses its scratch data. */
  inst: MjInstance;
  /** Set the twin's payload body for "holding" (tool + part) or "empty" (tool only). */
  setLoad: (holding: boolean) => void;
  maxSpeed: ArrayLike<number>;
}

interface Waypoint {
  name: string;
  q: Float64Array;
}

type Step =
  | { kind: 'move'; to: string; speed: number; accel: number; phase: string; holding: boolean; slot: number }
  | { kind: 'dwell'; T: number; phase: string; holding: boolean; slot: number };

export interface Program {
  variants: CycleVariant[];
  duration: number;
  /** Shortest feasible busy time over variants (motion + process dwells), s. */
  busyMax: number;
  /** Joint program range (min/max over all variants), for the cable bend zones. */
  qMin: Float64Array;
  qMax: Float64Array;
  /** IK accuracy report (max over waypoints). */
  ikPosErrMax: number;
  ikRotErrMax: number;
}

function worldToBase(cell: CellDef, p: Vec3): [number, number, number] {
  const c = Math.cos(-cell.base.yaw);
  const s = Math.sin(-cell.base.yaw);
  const x = p[0] - cell.base.pos[0];
  const y = p[1] - cell.base.pos[1];
  const z = p[2] - cell.base.pos[2];
  return [c * x - s * y, s * x + c * y, z];
}
function dirToBase(cell: CellDef, d: Vec3): [number, number, number] {
  const c = Math.cos(-cell.base.yaw);
  const s = Math.sin(-cell.base.yaw);
  return [c * d[0] - s * d[1], s * d[0] + c * d[1], d[2]];
}

/** Body ids for the elbow-up test. */
function elbowBodies(inst: MjInstance, model: string): [number, number, number] {
  const names = model === 'ur10e' ? ['upper_arm', 'forearm', 'wrist_1'] : ['link_2', 'link_3', 'link_5'];
  return names.map((n) => inst.mj.mj_name2id(inst.m, inst.mj.mjtObj.mjOBJ_BODY.value, n)) as [number, number, number];
}

/** Bring each continuous joint to the 2π-equivalent closest to `ref`, within limits. */
function unwrapNear(q: Float64Array, ref: ArrayLike<number>, lo: ArrayLike<number>, hi: ArrayLike<number>): void {
  for (let j = 0; j < 6; j++) {
    let best = q[j];
    for (const k of [-2, -1, 1, 2]) {
      const c = q[j] + k * 2 * Math.PI;
      if (c < lo[j] || c > hi[j]) continue;
      if (Math.abs(c - ref[j]) < Math.abs(best - ref[j])) best = c;
    }
    q[j] = best;
  }
}

function solveBest(ctx: BuildContext, target: IkTarget, seeds: number[][], ref: ArrayLike<number>, weights: ArrayLike<number>, stats: { pos: number; rot: number }): Float64Array {
  const { inst, P, tool } = ctx;
  const bodies = elbowBodies(inst, P.model);
  let best: Float64Array | null = null;
  let bestCost = Infinity;
  let bestErr = { pos: Infinity, rot: Infinity };
  for (const s of seeds) {
    const r = solveIk(inst, tool.tcpOffset, target, s, P.planLower, P.planUpper);
    if (!r.ok) continue;
    unwrapNear(r.q, ref, P.planLower, P.planUpper);
    const lift = elbowLift(inst, r.q, bodies);
    let cost = lift < 0 ? 100 : 0;
    for (let j = 0; j < 6; j++) cost += weights[j] * (r.q[j] - ref[j]) ** 2;
    // keep the wrist away from its singularity (UR q5 ≈ 0 / π, ABB q5 ≈ 0)
    const q5 = r.q[4];
    const sing = P.model === 'ur10e' ? Math.min(Math.abs(Math.sin(q5)), 1) : Math.min(Math.abs(Math.sin(q5)), 1);
    if (sing < 0.25) cost += (0.25 - sing) * 40;
    if (cost < bestCost) {
      bestCost = cost;
      best = r.q;
      bestErr = { pos: r.posErr, rot: r.rotErr };
    }
  }
  if (!best) throw new Error(`IK failed for ${ctx.cell.robotId} target (${Array.from(target.p).map((v) => v.toFixed(3)).join(', ')})`);
  stats.pos = Math.max(stats.pos, bestErr.pos);
  stats.rot = Math.max(stats.rot, bestErr.rot);
  return best;
}

function seedsFor(model: string, target: ArrayLike<number>, prev: ArrayLike<number> | null): number[][] {
  const out: number[][] = [];
  if (prev) out.push(Array.from(prev));
  const phi = Math.atan2(target[1], target[0]);
  if (model === 'ur10e') {
    // the UR arm points along −X of its base at q1 = 0
    for (const q1 of [phi - Math.PI, phi + Math.PI, phi])
      for (const q2 of [-1.3, -1.9, -0.8])
        for (const q3 of [1.6, 2.1, 1.1]) out.push([q1, q2, q3, -Math.PI / 2 - (q2 + q3) + -Math.PI / 2 + Math.PI / 2, -Math.PI / 2, 0]);
  } else {
    for (const q2 of [0.3, 0.7, 0.0])
      for (const q3 of [-0.2, 0.3, 0.7])
        for (const q5 of [0.6, -0.6, 1.2]) out.push([phi, q2, q3, 0, q5, 0]);
  }
  return out;
}

/** Torque check of a segment with the twin's inverse dynamics; returns peak |τ| / allowed. */
function torqueRatio(ctx: Pick<BuildContext, 'inst' | 'P' | 'setLoad'>, q0: Float64Array, dq: Float64Array, T: number, alpha: number, holding: boolean, frac: number): number {
  const { inst, P } = ctx;
  ctx.setLoad(holding);
  const q = new Float64Array(6);
  const v = new Float64Array(6);
  const a = new Float64Array(6);
  const pr = new Float64Array(3);
  let worst = 0;
  for (let k = 1; k < 16; k++) {
    profile((T * k) / 16, T, alpha, pr);
    for (let j = 0; j < 6; j++) {
      q[j] = q0[j] + dq[j] * pr[0];
      v[j] = dq[j] * pr[1];
      a[j] = dq[j] * pr[2];
    }
    const tau = inst.inverseAt(q, v, a);
    for (let j = 0; j < 6; j++) {
      let t = tau[j] + P.joints.coulomb[j] * Math.sign(v[j]) + P.joints.viscous[j] * v[j];
      if (P.model === 'irb6700' && j === 1) t -= balancerTorque(q[1]);
      worst = Math.max(worst, Math.abs(t) / (frac * P.joints.torquePeak[j]));
    }
  }
  return worst;
}

/** Build the program for a cell. */
export function buildProgram(ctx: BuildContext): Program {
  const { cell, P, tool } = ctx;
  const stats = { pos: 0, rot: 0 };
  const approach = dirToBase(cell, cell.approach);
  const lineX = dirToBase(cell, [1, 0, 0]);
  const fullFrame = P.model === 'ur10e';
  const tgt = (pw: Vec3, offset: number): IkTarget => {
    const p = worldToBase(cell, pw);
    return { p: [p[0] - approach[0] * offset, p[1] - approach[1] * offset, p[2] - approach[2] * offset], z: approach, x: fullFrame ? lineX : null };
  };
  const ur = P.model === 'ur10e';
  const refPose = ur ? [Math.PI, -1.4, 1.7, -1.87, -Math.PI / 2, 0] : [0, 0.3, 0.1, 0, 0.6, 0];
  const wPref = ur ? [0.05, 0.3, 0.3, 0.2, 0.5, 0.05] : [0.1, 0.3, 0.3, 0.5, 0.2, 0.5];
  const wCont = [1, 1, 1, 1, 1, 1];

  const variants: { slot: number; wps: Map<string, Waypoint>; steps: Step[] }[] = [];

  if (cell.task === 'spot-weld') {
    const wps = new Map<string, Waypoint>();
    const ready = tgt(cell.pick, 0);
    const qReady = solveBest(ctx, ready, seedsFor(P.model, ready.p, null), refPose, wPref, stats);
    wps.set('R', { name: 'R', q: qReady });
    // weld order: along the sill, up the pillar, back along the roof rail
    const order = cell.place.length >= 6 ? [0, 1, 2, 3, 5, 4] : cell.place.map((_, i) => i);
    let prev = qReady;
    const steps: Step[] = [];
    const back = 0.22; // stand-off before / after each spot, m
    order.forEach((k, n) => {
      const off = tgt(cell.place[k], back);
      const on = tgt(cell.place[k], 0);
      const qOff = solveBest(ctx, off, seedsFor(P.model, off.p, prev), prev, wCont, stats);
      const qOn = solveBest(ctx, on, [Array.from(qOff)], qOff, wCont, stats);
      wps.set(`S${k}o`, { name: `S${k}o`, q: qOff });
      wps.set(`S${k}`, { name: `S${k}`, q: qOn });
      prev = qOff;
      steps.push({ kind: 'move', to: `S${k}o`, speed: n === 0 ? 0.92 : 0.75, accel: 1, phase: 'approach', holding: false, slot: k });
      steps.push({ kind: 'move', to: `S${k}`, speed: 0.3, accel: 0.6, phase: 'approach', holding: false, slot: k });
      steps.push({ kind: 'dwell', T: 1.3, phase: `weld-${k + 1}`, holding: false, slot: k });
      steps.push({ kind: 'move', to: `S${k}o`, speed: 0.3, accel: 0.6, phase: 'retract', holding: false, slot: k });
    });
    steps.push({ kind: 'move', to: 'R', speed: 0.92, accel: 1, phase: 'return', holding: false, slot: order[order.length - 1] });
    variants.push({ slot: 0, wps, steps });
  } else {
    // pick-and-place (palletise / machine-tend)
    const lift = cell.task === 'palletise' ? 0.35 : 0.2;
    const placeLift = cell.task === 'palletise' ? 0.35 : 0.22;
    const pickUp = tgt(cell.pick, lift);
    const pickAt = tgt(cell.pick, 0);
    const qPickUp = solveBest(ctx, pickUp, seedsFor(P.model, pickUp.p, null), refPose, wPref, stats);
    const qPick = solveBest(ctx, pickAt, [Array.from(qPickUp)], qPickUp, wCont, stats);
    cell.place.forEach((pl, slot) => {
      const wps = new Map<string, Waypoint>();
      wps.set('AP', { name: 'AP', q: qPickUp });
      wps.set('P', { name: 'P', q: qPick });
      const up = tgt(pl, placeLift);
      const at = tgt(pl, 0);
      const qUp = solveBest(ctx, up, seedsFor(P.model, up.p, qPickUp), qPickUp, [0.2, 1, 1, 1, 1, 0.2], stats);
      const qAt = solveBest(ctx, at, [Array.from(qUp)], qUp, wCont, stats);
      wps.set('AL', { name: 'AL', q: qUp });
      wps.set('L', { name: 'L', q: qAt });
      const grip = cell.task === 'palletise' ? 0.25 : 0.35;
      const steps: Step[] = [
        { kind: 'move', to: 'P', speed: 0.6, accel: 1, phase: 'approach', holding: false, slot },
        { kind: 'dwell', T: grip, phase: 'pick', holding: true, slot },
        { kind: 'move', to: 'AP', speed: 0.6, accel: 1, phase: 'pick', holding: true, slot },
        { kind: 'move', to: 'AL', speed: 0.9, accel: 1, phase: 'transfer', holding: true, slot },
        { kind: 'move', to: 'L', speed: 0.6, accel: 1, phase: 'place', holding: true, slot },
        { kind: 'dwell', T: grip, phase: 'place', holding: true, slot },
        { kind: 'move', to: 'AL', speed: 0.6, accel: 1, phase: 'place', holding: false, slot },
        { kind: 'move', to: 'AP', speed: 0.9, accel: 1, phase: 'return', holding: false, slot },
      ];
      if (cell.task === 'machine-tend') steps.splice(6, 0, { kind: 'dwell', T: 0.6, phase: 'place', holding: false, slot });
      variants.push({ slot, wps, steps });
    });
  }

  // time the segments
  const built: CycleVariant[] = [];
  const startName = cell.task === 'spot-weld' ? 'R' : 'AP';
  for (const v of variants) {
    let cur = v.wps.get(startName)!.q;
    const segs: Segment[] = [];
    for (const st of v.steps) {
      if (st.kind === 'dwell') {
        segs.push({ t0: 0, T: st.T, alpha: 0.5, q0: cur, dq: new Float64Array(6), dwell: true, phase: st.phase, holding: st.holding, slot: st.slot, speedFrac: 0 });
        continue;
      }
      const to = v.wps.get(st.to)!.q;
      const dq = new Float64Array(6);
      for (let j = 0; j < 6; j++) dq[j] = to[j] - cur[j];
      const vlim = Array.from(ctx.maxSpeed, (m) => m * st.speed);
      const alim = Array.from(P.accel, (a) => a * st.accel);
      let { T, alpha } = segmentTiming(dq, vlim, alim);
      // drive torque feasibility: ≤ 90 % of peak, ≤ 80 % while carrying the part (margin for ageing, cold grease, override)
      for (let it = 0; it < 8; it++) {
        const r = torqueRatio(ctx, cur, dq, T, alpha, st.holding, st.holding ? 0.8 : 0.9);
        if (r <= 1) break;
        T *= Math.min(1.6, Math.sqrt(r) * 1.03);
      }
      let speedFrac = 0;
      for (let j = 0; j < 6; j++) speedFrac = Math.max(speedFrac, Math.abs(dq[j]) / (T * (1 - alpha)) / ctx.maxSpeed[j]);
      segs.push({ t0: 0, T, alpha, q0: cur, dq, dwell: false, phase: st.phase, holding: st.holding, slot: st.slot, speedFrac });
      cur = to;
    }
    let t = 0;
    for (const s of segs) {
      s.t0 = t;
      t += s.T;
    }
    built.push({ slot: v.slot, segments: segs, duration: t, busy: t });
  }
  ctx.setLoad(false);

  // fill every variant to the same cycle duration
  const busyMax = Math.max(...built.map((b) => b.busy));
  const planned = Math.max(cell.plannedCycleS, Math.ceil(busyMax * 10) / 10);
  for (const b of built) {
    const slack = planned - b.busy;
    if (cell.task !== 'spot-weld' && slack > 0) {
      // pick-and-place: use part of the slack to move more gently, keep a short wait for the next part
      const moveT = b.segments.reduce((s, g) => s + (g.dwell ? 0 : g.T), 0);
      const f = Math.min(1.3, 1 + (0.6 * slack) / Math.max(1e-6, moveT));
      for (const s of b.segments) {
        if (s.dwell) continue;
        s.T *= f;
        s.speedFrac /= f;
      }
    }
    let t = 0;
    for (const s of b.segments) {
      s.t0 = t;
      t += s.T;
    }
    const last = b.segments[b.segments.length - 1];
    const endQ = new Float64Array(6);
    for (let j = 0; j < 6; j++) endQ[j] = last.q0[j] + (last.dwell ? 0 : last.dq[j]);
    const wait = planned - t;
    if (wait > 1e-6) b.segments.push({ t0: t, T: wait, alpha: 0.5, q0: endQ, dq: new Float64Array(6), dwell: true, phase: 'wait', holding: false, slot: last.slot, speedFrac: 0 });
    b.duration = planned;
  }

  const qMin = new Float64Array(6).fill(Infinity);
  const qMax = new Float64Array(6).fill(-Infinity);
  for (const b of built)
    for (const s of b.segments)
      for (let j = 0; j < 6; j++) {
        const a = s.q0[j];
        const e = s.q0[j] + s.dq[j];
        qMin[j] = Math.min(qMin[j], a, e);
        qMax[j] = Math.max(qMax[j], a, e);
      }
  return { variants: built, duration: planned, busyMax, qMin, qMax, ikPosErrMax: stats.pos, ikRotErrMax: stats.rot };
}

/** Stretch a move until the drive torques stay within `frac` of peak (same rule as the planner). */
export function stretchForTorque(ctx: Pick<BuildContext, 'inst' | 'P' | 'setLoad'>, seg: Segment, holding: boolean, frac = 0.9): void {
  for (let it = 0; it < 8; it++) {
    const r = torqueRatio(ctx, seg.q0, seg.dq, seg.T, seg.alpha, holding, frac);
    if (r <= 1) break;
    const f = Math.min(1.6, Math.sqrt(r) * 1.03);
    seg.T *= f;
    seg.speedFrac /= f;
  }
}

/** Single point-to-point move (maintenance, recovery) at a fraction of max speed. */
export function makeMove(q0: ArrayLike<number>, q1: ArrayLike<number>, maxSpeed: ArrayLike<number>, accel: ArrayLike<number>, speed: number, phase: string): Segment {
  const a = new Float64Array(q0);
  const dq = new Float64Array(6);
  for (let j = 0; j < 6; j++) dq[j] = q1[j] - q0[j];
  const vlim = Array.from(maxSpeed, (m) => m * speed);
  const alim = Array.from(accel, (x) => x * Math.min(1, speed * 1.5));
  const { T, alpha } = segmentTiming(dq, vlim, alim, 0.4);
  return { t0: 0, T, alpha, q0: a, dq, dwell: false, phase, holding: false, slot: 0, speedFrac: speed };
}
