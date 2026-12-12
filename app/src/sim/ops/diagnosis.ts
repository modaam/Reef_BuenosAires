/**
 * Diagnosis: the twin simulates failures, and the synthetic failure signal is compared with the
 * measured signal.
 *
 * - On every new cycle of a robot, each joint's measured current is compared with the healthy twin.
 *   Joints with a significant residual (or slow-signal anomalies, or an open finding) are fitted
 *   against fault hypotheses from `robot.synthesizeCurrent` (fit.ts). Confidence = match quality R².
 * - Between cycles, a component's estimate follows its own fitted trend in sim time (fits only
 *   arrive once per cycle, and cycles are real-time).
 * - Slow signals are averaged over each cycle (they vary through the motion) and compared with the
 *   twin's expected values; they trigger fits, break ties, and carry the faults the current cannot
 *   show (bearing and loose-base vibration, motor cooling).
 * - Controller events add evidence the waveform cannot give (encoder faults, communication drops,
 *   brake tests, a seized joint).
 * The true damage in `state.joints[i].damage` is never read here.
 */
import type { ComponentKind, ControllerEvent, CycleRecord, Engine, Finding, FindingStage, PlantEvent, RobotSim } from '../contract';
import { evaluateConditions } from './conditions';
import { fitJoint, residualOf, type Hypothesis, type JointFit } from './fit';
import { FindingStore, STAGE_ENTER, trendOf, type FindingRec } from './findings';
import { actionText, diagnosisText, findingTitle, fixPhrase } from './text';
import type { FindingKind } from './util';
import { COMPONENT_INDEX, JOINT_COMPONENTS, LINE_KINDS, NC, NJ, brandOf, clamp, clamp01, fmt, fmtSignedPct, isFiniteNum, isProducing, rms } from './util';

export interface DiagHooks {
  bump(): void;
  log(e: { robotId: string | null; joint?: number; severity: PlantEvent['severity']; title: string; detail: string; code?: string }): void;
  /**
   * True while the robot is in its commissioned, known-healthy state (no machine or operation cause
   * acting on it). Healthy baselines are learned only then, like a commissioning record.
   */
  quiet?(robot: RobotSim): boolean;
}

export type Evidence = Finding['evidence'][number];

interface RecentEvent {
  reason: ControllerEvent['reason'];
  joint: number;
  simH: number;
  realS: number;
  code: string | null;
  text: string | null;
}

interface JointDiag {
  /* commissioning baselines (learned while quiet) */
  baseN: number;
  baseBacklash: number;
  baseVib: number;
  baseLoad: number;
  baseFe: number;
  baseFr: number;
  baseDT: number;
  baseDTN: number;
  baseRho: number;
  rhoN: number;
  /* per-frame accumulators over the running cycle */
  aN: number;
  aFr: number;
  aBl: number;
  aBlExp: number;
  aBlExpN: number;
  aVib: number;
  aVibExp: number;
  aVibExpN: number;
  aLoad: number;
  /* cycle features (relative to the twin or the baseline) */
  fr: number;
  bl: number;
  blMean: number;
  blRef: number;
  vib: number;
  vibMean: number;
  vibRef: number;
  /** Vibration above the healthy reference, mm/s. */
  vibEx: number;
  loadEx: number;
  dT: number;
  /* from the last cycle's waveform */
  rho: number;
  curEx: number;
  feRms: number;
  feSpike: number;
  /* per component */
  dHat: Float64Array;
  conf: Float64Array;
  fitT: Float64Array;
  rate: Float64Array;
  gap: Float64Array;
  histT: number[][];
  histD: number[][];
  support: Uint8Array;
  wave: ({ dt: number; measured: Float32Array; healthy: Float32Array; synthetic: Float32Array } | null)[];
  seized: boolean;
  /** Brake test result, latched until the brake is repaired: 0 passed, 1 warning, 2 failure. */
  brakeTest: number;
  events: RecentEvent[];
}

export interface RobotDiag {
  robot: RobotSim;
  joints: JointDiag[];
  /** Components considered per joint (cached). */
  cands: ComponentKind[][];
  lastCycleSeen: number;
  skipCycle: number;
  /* robot-level baselines and cycle means */
  baseTcp: number;
  baseCab: number;
  baseFloorVib: number;
  baseN: number;
  aTcp: number;
  aTcpN: number;
  tcpMean: number;
  hasTcp: boolean;
  /** Cycles completed since operations started (the first one can be partial). */
  cyclesSeen: number;
  /** Cycles to wait before trusting the tool error again (start-up, after a repair). */
  tcpSettle: number;
  codes: RecentEvent[];
  collisionSimH: number;
  collisionRealS: number;
  collisionJoint: number;
  /** Real time of the last maintenance hand-over (stops right after it are not collisions with the work). */
  handoverRealS: number;
}

const FIT_BUDGET = 40; // twin queries per frame across all robots
const RHO_FLAG = 0.04; // residual RMS / healthy RMS that triggers a fit
const OPEN_SUPPORT = 3;
const EVENT_WINDOW_H = 8;
const EVENT_WINDOW_S = 90;
const SLOW_PERIOD_S = 0.5;
/** Stops within this many real seconds of a maintenance hand-over are not reported as collisions. */
const HANDOVER_GRACE_S = 8;
/** A match is never shown as certain. */
const MAX_CONFIDENCE = 0.99;
/** Cap on the learned healthy residual, so a twin mismatch can never hide a real fault. */
const MAX_BASE_RHO = 0.03;
const H = [1, 0.88, 0.65, 0.35, 0.1];
/** Vibration above the healthy value (mm/s) → health, after the ISO 10816 zone boundaries 0.71 / 1.8 / 4.5 mm/s. */
const VIB_EX = [0.35, 0.7, 1.8, 4.5, 7.1];

/** Controller reasons that are evidence for each finding kind (for the codes shown on the finding). */
const RELATED: Record<FindingKind, readonly string[]> = {
  gearbox: ['following_error', 'position_deviation', 'overload', 'overcurrent', 'joint_seized', 'too_many_stops'],
  bearing: ['following_error', 'position_deviation', 'overcurrent', 'joint_seized', 'too_many_stops'],
  motor: ['motor_overtemperature', 'temperature_high', 'overcurrent'],
  cooling: ['motor_overtemperature', 'temperature_high'],
  brake: ['brake_test_failed', 'brake_fault', 'overcurrent', 'overload'],
  encoder: ['encoder_fault', 'communication_loss', 'following_error'],
  cable: ['communication_loss', 'overcurrent', 'encoder_fault'],
  balancer: ['overload', 'overcurrent'],
  mount: ['following_error', 'position_deviation'],
  cabinet: ['drive_overtemperature', 'fan_fault', 'temperature_high'],
  supply: ['undervoltage', 'overvoltage', 'voltage_low', 'voltage_high'],
  phase: ['phase_loss'],
  power: ['power_loss'],
  hot: ['ambient_out_of_range', 'temperature_high', 'drive_overtemperature', 'speed_reduced'],
  cold: ['ambient_out_of_range', 'following_error', 'overload'],
  humidity: ['drive_overtemperature', 'fan_fault'],
  vibration: ['following_error', 'position_deviation'],
  payload: ['payload_mismatch', 'overload', 'collision'],
  collision: ['collision'],
  cycle: ['speed_reduced'],
  energy: [],
  accuracy: ['position_deviation'],
};

const COMPONENT_NAME: Record<ComponentKind, string> = {
  motor: 'motor fault',
  gearbox: 'gear fault',
  bearing: 'bearing fault',
  encoder: 'encoder fault',
  brake: 'brake fault',
  cable: 'cable fault',
  balancer: 'balancer fault',
  mount: 'loose base',
};

const STAGE_RANK: Record<FindingStage, number> = { watch: 0, degrading: 1, critical: 2, failed: 3 };

function newJoint(): JointDiag {
  return {
    baseN: 0,
    baseBacklash: 0,
    baseVib: 0,
    baseLoad: 0,
    baseFe: 0,
    baseFr: 0,
    baseDT: 0,
    baseDTN: 0,
    baseRho: 0,
    rhoN: 0,
    aN: 0,
    aFr: 0,
    aBl: 0,
    aBlExp: 0,
    aBlExpN: 0,
    aVib: 0,
    aVibExp: 0,
    aVibExpN: 0,
    aLoad: 0,
    fr: 0,
    bl: 0,
    blMean: 0,
    blRef: 0,
    vib: 0,
    vibMean: 0,
    vibRef: 0,
    vibEx: 0,
    loadEx: 0,
    dT: 0,
    rho: 0,
    curEx: 0,
    feRms: 0,
    feSpike: 0,
    dHat: new Float64Array(NC),
    conf: new Float64Array(NC),
    fitT: new Float64Array(NC).fill(-1),
    rate: new Float64Array(NC),
    gap: new Float64Array(NC),
    histT: Array.from({ length: NC }, () => []),
    histD: Array.from({ length: NC }, () => []),
    support: new Uint8Array(NC),
    wave: new Array(NC).fill(null),
    seized: false,
    brakeTest: 0,
    events: [],
  };
}

/** Keep the commissioning baselines of a joint in a fresh record. */
function carryBaselines(from: JointDiag, to: JointDiag): void {
  to.baseN = from.baseN;
  to.baseBacklash = from.baseBacklash;
  to.baseVib = from.baseVib;
  to.baseLoad = from.baseLoad;
  to.baseFe = from.baseFe;
  to.baseFr = from.baseFr;
  to.baseDT = from.baseDT;
  to.baseDTN = from.baseDTN;
  to.baseRho = from.baseRho;
  to.rhoN = from.rhoN;
}

function num(x: unknown, fallback: number): number {
  return isFiniteNum(x) ? x : fallback;
}

/** Components on a joint that the diagnosis considers. */
export function candidatesFor(robot: RobotSim, joint: number): ComponentKind[] {
  const listed = robot.spec?.joints?.[joint]?.components;
  const base: ComponentKind[] = listed ? JOINT_COMPONENTS.filter((c) => listed.includes(c)) : [...JOINT_COMPONENTS];
  if (joint === 1 && robot.model === 'irb6700' && (!listed || listed.includes('balancer'))) base.push('balancer');
  if (joint === 0 && (!listed || listed.includes('mount'))) base.push('mount');
  return base;
}

/** Piecewise-linear map (xs increasing). */
export function pw(x: number, xs: readonly number[], hs: readonly number[]): number {
  if (!Number.isFinite(x)) return hs[0];
  if (x <= xs[0]) return hs[0];
  for (let i = 1; i < xs.length; i++) {
    if (x <= xs[i]) {
      const t = (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
      return hs[i - 1] + t * (hs[i] - hs[i - 1]);
    }
  }
  return hs[hs.length - 1];
}

export class Diagnosis {
  readonly store = new FindingStore();
  readonly rds = new Map<string, RobotDiag>();
  private rdList: RobotDiag[] = [];
  private jobs: { rd: RobotDiag; gen: Generator<void, void> }[] = [];
  private slowAcc = SLOW_PERIOD_S;
  private condSupport = new Map<string, number>();

  constructor(
    readonly engine: Engine,
    private readonly hooks: DiagHooks,
  ) {
    for (const r of engine.robots) this.rds.set(r.id, this.newRobot(r));
    this.rdList = [...this.rds.values()];
  }

  private newRobot(r: RobotSim): RobotDiag {
    return {
      robot: r,
      joints: Array.from({ length: NJ }, newJoint),
      cands: Array.from({ length: NJ }, (_, j) => candidatesFor(r, j)),
      lastCycleSeen: r.lastCycle?.cycle ?? -1,
      skipCycle: Number.NaN,
      baseTcp: 0,
      baseCab: 0,
      baseFloorVib: 0,
      baseN: 0,
      aTcp: 0,
      aTcpN: 0,
      tcpMean: 0,
      hasTcp: false,
      cyclesSeen: 0,
      tcpSettle: 2,
      codes: [],
      collisionSimH: -1,
      collisionRealS: -1,
      collisionJoint: -1,
      handoverRealS: -1e9,
    };
  }

  /** A robot is being handed back from maintenance now. */
  noteHandover(robotId: string): void {
    const rd = this.rds.get(robotId);
    if (rd) rd.handoverRealS = this.nowReal;
  }

  get nowSim(): number {
    return this.engine.clock.simHours;
  }
  get nowReal(): number {
    return this.engine.clock.realS;
  }

  /** Residual level above which a joint is fitted. */
  private rhoFlag(jd: JointDiag): number {
    return Math.max(RHO_FLAG, 2.5 * jd.baseRho);
  }

  /** Known healthy: no cause acting on it and no open finding. */
  private isQuiet(robot: RobotSim): boolean {
    if (this.hooks.quiet && !this.hooks.quiet(robot)) return false;
    return !this.robotHasFinding(robot);
  }

  private robotHasFinding(robot: RobotSim): boolean {
    for (const r of this.store.records()) if (r.robot === robot && !r.lineId) return true;
    return false;
  }

  private hasOpenOn(robot: RobotSim, joint: number, kinds: readonly FindingKind[]): boolean {
    for (const k of kinds) if (this.store.get(`${robot.id}:${joint}:${k}`)) return true;
    return false;
  }

  /* ── frame update ──────────────────────────────────────────────────── */

  update(realDt: number): void {
    for (let i = 0; i < this.rdList.length; i++) {
      const rd = this.rdList[i];
      const robot = rd.robot;
      if (isProducing(robot)) this.accumulate(rd);
      const rec = robot.lastCycle;
      if (rec && rec.cycle !== rd.lastCycleSeen) {
        rd.lastCycleSeen = rec.cycle;
        if (rec.cycle !== rd.skipCycle && robot.state.mode !== 'maintenance') this.onCycle(rd, rec);
        else this.clearAccumulators(rd);
      }
    }
    let budget = FIT_BUDGET;
    while (budget > 0 && this.jobs.length > 0) {
      const job = this.jobs[0];
      const r = job.gen.next();
      budget--;
      if (r.done) this.jobs.shift();
    }
    this.slowAcc += realDt;
    if (this.slowAcc >= SLOW_PERIOD_S) {
      this.slowAcc = 0;
      this.slowCheck();
    }
  }

  /** Per-frame sums of the slow signals over the running cycle (no allocation). */
  private accumulate(rd: RobotDiag): void {
    const st = rd.robot.state;
    const nj = Math.min(NJ, st.joints.length);
    for (let j = 0; j < nj; j++) {
      const js = st.joints[j];
      const jd = rd.joints[j];
      const fe = js.frictionExpected;
      if (!(Math.abs(fe) > 1e-9) || !Number.isFinite(js.friction)) continue;
      jd.aN++;
      jd.aFr += js.friction / fe;
      jd.aBl += num(js.backlashArcmin, 0);
      if (isFiniteNum(js.backlashExpectedArcmin) && js.backlashExpectedArcmin > 0) {
        jd.aBlExp += js.backlashExpectedArcmin;
        jd.aBlExpN++;
      }
      jd.aVib += num(js.vibrationMmS, 0);
      if (isFiniteNum(js.vibrationExpectedMmS) && js.vibrationExpectedMmS >= 0) {
        jd.aVibExp += js.vibrationExpectedMmS;
        jd.aVibExpN++;
      }
      jd.aLoad += Math.abs(num(js.loadFactor, 0));
    }
    if (isFiniteNum(st.tcpErrorMm)) {
      rd.aTcp += st.tcpErrorMm;
      rd.aTcpN++;
    }
  }

  private clearAccumulators(rd: RobotDiag): void {
    for (const jd of rd.joints) {
      jd.aN = jd.aFr = jd.aBl = jd.aBlExp = jd.aBlExpN = jd.aVib = jd.aVibExp = jd.aVibExpN = jd.aLoad = 0;
    }
    rd.aTcp = rd.aTcpN = 0;
  }

  /** Turn the cycle's sums into features; learn baselines while the robot is known healthy. */
  private finishCycleFeatures(rd: RobotDiag, quiet: boolean): void {
    const env = rd.robot.env;
    const floor = num(env.floorVibrationMmS, 0);
    for (const jd of rd.joints) {
      if (jd.aN < 5) continue;
      const frRaw = jd.aFr / jd.aN - 1;
      const bl = jd.aBl / jd.aN;
      const vib = jd.aVib / jd.aN;
      const load = jd.aLoad / jd.aN;
      if (quiet && jd.baseN < 3) {
        const k = jd.baseN;
        jd.baseFr = (jd.baseFr * k + frRaw) / (k + 1);
        jd.baseBacklash = (jd.baseBacklash * k + bl) / (k + 1);
        jd.baseVib = (jd.baseVib * k + vib) / (k + 1);
        jd.baseLoad = (jd.baseLoad * k + load) / (k + 1);
        jd.baseN++;
      }
      jd.fr = frRaw - (jd.baseN > 0 ? clamp(jd.baseFr, -0.1, 0.1) : 0);
      // Backlash and vibration: the twin's healthy values when the core gives them, else the commissioning baseline.
      jd.blMean = bl;
      jd.blRef = jd.aBlExpN > 0 ? jd.aBlExp / jd.aBlExpN : jd.baseN > 0 ? jd.baseBacklash : bl;
      jd.bl = bl / Math.max(jd.blRef, 0.2) - 1;
      jd.vibMean = vib;
      const floorShare = 0.5 * Math.max(0, floor - (rd.baseN > 0 ? rd.baseFloorVib : 0.2));
      jd.vibRef = (jd.aVibExpN > 0 ? jd.aVibExp / jd.aVibExpN : jd.baseN > 0 ? jd.baseVib : vib) + floorShare;
      jd.vibEx = vib - jd.vibRef;
      jd.vib = jd.vibEx / Math.max(jd.vibRef, 0.3);
      jd.loadEx = jd.baseN > 0 ? load / Math.max(jd.baseLoad, 0.05) - 1 : 0;
    }
    if (rd.aTcpN > 5 && rd.tcpSettle > 0) rd.tcpSettle--;
    else if (rd.aTcpN > 5) {
      rd.tcpMean = rd.aTcp / rd.aTcpN;
      rd.hasTcp = true;
      if (quiet && rd.baseN < 3) {
        rd.baseTcp = (rd.baseTcp * rd.baseN + rd.tcpMean) / (rd.baseN + 1);
        rd.baseFloorVib = (rd.baseFloorVib * rd.baseN + floor) / (rd.baseN + 1);
        rd.baseN++;
      }
    }
    this.clearAccumulators(rd);
  }

  /** A robot finished a cycle: features, residuals, and the hypothesis fits to queue. */
  private onCycle(rd: RobotDiag, rec: CycleRecord): void {
    const robot = rd.robot;
    rd.cyclesSeen++;
    const quiet = this.isQuiet(robot);
    this.finishCycleFeatures(rd, quiet);
    this.jobs = this.jobs.filter((j) => j.rd !== rd); // a newer cycle replaces a pending one
    const flagged: number[] = [];
    for (let j = 0; j < Math.min(NJ, rec.current.length); j++) {
      const jd = rd.joints[j];
      const spec = robot.spec?.joints?.[j];
      const floorA = 0.06 * num(spec?.ratedCurrent, 2);
      const { rho } = residualOf(rec, j, floorA);
      jd.rho = rho;
      if (jd.rhoN < 3 && quiet) {
        jd.baseRho = Math.min(MAX_BASE_RHO, (jd.baseRho * jd.rhoN + rho) / (jd.rhoN + 1));
        jd.rhoN++;
      }
      const m = rec.current[j];
      const e = rec.currentExpected[j];
      const n = Math.min(rec.n, m.length, e.length);
      const re = rms(e, n);
      jd.curEx = re > floorA * 0.25 ? rms(m, n) / re - 1 : 0;
      const fe = rec.followErr?.[j];
      if (fe && fe.length) {
        const nn = Math.min(n, fe.length);
        const fr = rms(fe, nn);
        let peak = 0;
        for (let i = 0; i < nn; i++) peak = Math.max(peak, Math.abs(fe[i]));
        jd.feRms = fr;
        jd.feSpike = fr > 1e-9 ? peak / fr : 0;
        if (jd.baseFe <= 0 && quiet) jd.baseFe = fr;
      }
      let hasFinding = false;
      for (const c of rd.cands[j]) if (this.store.get(`${robot.id}:${j}:${c}`)) hasFinding = true;
      const slowAnomaly = jd.fr > 0.1 || jd.bl > 0.5 || jd.vib > 0.6;
      if (rho >= this.rhoFlag(jd) || slowAnomaly || hasFinding) flagged.push(j);
      else this.decayJoint(rd, j);
    }
    if (flagged.length) this.jobs.push({ rd, gen: this.fitCycle(rd, rec, flagged) });
  }

  private *fitCycle(rd: RobotDiag, rec: CycleRecord, joints: number[]): Generator<void, void> {
    for (const j of joints) {
      const floorA = 0.06 * num(rd.robot.spec?.joints?.[j]?.ratedCurrent, 2);
      const fit = yield* fitJoint(rd.robot, rec, j, rd.cands[j], floorA);
      if (!fit) return; // a newer cycle arrived; it has its own job
      this.applyFit(rd, rec, fit);
    }
    this.hooks.bump();
  }

  private bonus(rd: RobotDiag, j: number, c: ComponentKind): number {
    const jd = rd.joints[j];
    switch (c) {
      case 'gearbox':
        return jd.bl > 0.4 ? 0.06 : 0;
      case 'bearing':
        return jd.vib > 0.6 && jd.bl < 0.4 ? 0.06 : 0;
      case 'motor':
        return jd.dT > 5 && jd.fr < 0.1 ? 0.04 : 0;
      case 'brake':
        return jd.brakeTest > 0 ? 0.08 : 0;
      case 'encoder':
        return this.countEvents(rd, j, ['encoder_fault']) > 0 || jd.feSpike > 6 ? 0.08 : 0;
      case 'cable':
        return this.countEvents(rd, j, ['communication_loss']) > 0 ? 0.08 : 0;
      default:
        return 0;
    }
  }

  /**
   * Share of the extra current that grows with speed (viscous) rather than staying constant while
   * moving (Coulomb-like). A dragging brake is constant; degraded lubricant is partly viscous.
   */
  private viscousShare(rec: CycleRecord, j: number): number {
    const q = rec.qTarget[j];
    const m = rec.current[j];
    const e = rec.currentExpected[j];
    const n = Math.min(rec.n, q?.length ?? 0, m.length, e.length);
    if (n < 5 || !(rec.dt > 0)) return 0;
    let ss = 0;
    let sv = 0;
    let vv = 0;
    let sr = 0;
    let vr = 0;
    let cnt = 0;
    for (let k = 1; k < n - 1; k++) {
      const v = (q[k + 1] - q[k - 1]) / (2 * rec.dt);
      if (Math.abs(v) < 0.02) continue;
      const s = v > 0 ? 1 : -1;
      const r = m[k] - e[k];
      ss += 1;
      sv += s * v;
      vv += v * v;
      sr += s * r;
      vr += v * r;
      cnt++;
    }
    if (cnt < 5) return 0;
    const det = ss * vv - sv * sv;
    if (Math.abs(det) < 1e-12) return 0;
    const a = (sr * vv - sv * vr) / det; // constant part
    const b = (ss * vr - sv * sr) / det; // per rad/s
    const vrms = Math.sqrt(vv / cnt);
    const visc = Math.abs(b) * vrms;
    return visc / (Math.abs(a) + visc + 1e-12);
  }

  private applyFit(rd: RobotDiag, rec: CycleRecord, fit: JointFit): void {
    const j = fit.joint;
    const jd = rd.joints[j];
    const robot = rd.robot;
    let chosen: Hypothesis | null = null;
    let bestScore = -Infinity;
    const visc = fit.ranking.some((h) => h.component === 'brake') ? this.viscousShare(rec, j) : 0;
    for (const h of fit.ranking) {
      let s = h.r2 + this.bonus(rd, j, h.component);
      if (visc > 0.15 && h.component === 'brake') s -= 0.15; // speed-dependent friction is the gear, not the brake
      if (visc > 0.15 && h.component === 'gearbox') s += 0.05;
      if (s > bestScore) {
        bestScore = s;
        chosen = h;
      }
    }
    // Opening needs a clear residual and match; keeping an open finding needs less (no flapping).
    const open = chosen ? !!this.store.get(`${robot.id}:${j}:${chosen.component}`) : false;
    const rhoMin = this.rhoFlag(jd) * (open ? 0.5 : 0.75);
    const accept = chosen !== null && fit.rho >= rhoMin && chosen.r2 >= (open ? 0.25 : 0.35) && chosen.damage >= (open ? 0.04 : 0.08);
    const now = this.nowSim;
    for (const c of rd.cands[j]) {
      const ci = COMPONENT_INDEX[c];
      if (accept && chosen && c === chosen.component) {
        // A good match replaces the old estimate; a weak one only nudges it.
        const alpha = clamp(chosen.r2, 0.5, 0.95);
        const prev = jd.dHat[ci];
        jd.dHat[ci] = prev > 0 ? (1 - alpha) * prev + alpha * chosen.damage : chosen.damage;
        jd.conf[ci] = jd.conf[ci] > 0 ? 0.6 * jd.conf[ci] + 0.4 * clamp01(chosen.r2) : clamp01(chosen.r2);
        this.recordFit(jd, ci, now, jd.dHat[ci]);
        const m = rec.current[j];
        const e = rec.currentExpected[j];
        const n = Math.min(rec.n, m.length, e.length);
        if (chosen.wave) jd.wave[ci] = { dt: rec.dt, measured: m.slice(0, n), healthy: e.slice(0, n), synthetic: chosen.wave.slice(0, n) };
      } else if (fit.rho < this.rhoFlag(jd) * 0.5) {
        this.decayComponent(jd, ci, false, true); // the current matches the healthy twin: clear evidence of health
      } else {
        this.decayComponent(jd, ci, !!this.store.get(`${robot.id}:${j}:${c}`));
      }
    }
    this.refreshJoint(rd, j, 'fit');
  }

  /** Remember a fitted damage and update the component's growth rate (damage per sim hour). */
  private recordFit(jd: JointDiag, ci: number, t: number, d: number): void {
    const ts = jd.histT[ci];
    const ds = jd.histD[ci];
    // A clear drop (severity lowered, part changed) starts a new trend.
    if (ds.length && d < ds[ds.length - 1] - 0.08) {
      ts.length = 0;
      ds.length = 0;
    }
    ts.push(t);
    ds.push(d);
    if (ts.length > 6) {
      ts.shift();
      ds.shift();
    }
    jd.gap[ci] = ts.length >= 2 ? ts[ts.length - 1] - ts[ts.length - 2] : 0;
    jd.fitT[ci] = t;
    let rate = 0;
    const n = ts.length;
    if (n >= 2 && ts[n - 1] - ts[0] > 0.05) {
      let mt = 0;
      let md = 0;
      for (let i = 0; i < n; i++) {
        mt += ts[i];
        md += ds[i];
      }
      mt /= n;
      md /= n;
      let sxx = 0;
      let sxy = 0;
      for (let i = 0; i < n; i++) {
        sxx += (ts[i] - mt) ** 2;
        sxy += (ts[i] - mt) * (ds[i] - md);
      }
      rate = sxx > 1e-12 ? Math.max(0, sxy / sxx) : 0;
    }
    jd.rate[ci] = rate;
  }

  private decayComponent(jd: JointDiag, ci: number, open: boolean, clear = false): void {
    jd.dHat[ci] *= clear ? 0 : open ? 0.6 : 0.4;
    jd.conf[ci] *= 0.85;
    jd.rate[ci] = 0;
    jd.histT[ci].length = 0;
    jd.histD[ci].length = 0;
    if (jd.dHat[ci] < 0.02) {
      jd.dHat[ci] = 0;
      jd.conf[ci] = 0;
      jd.wave[ci] = null;
      jd.fitT[ci] = -1;
    }
  }

  private decayJoint(rd: RobotDiag, j: number): void {
    const jd = rd.joints[j];
    for (const c of rd.cands[j]) {
      const ci = COMPONENT_INDEX[c];
      this.decayComponent(jd, ci, !!this.store.get(`${rd.robot.id}:${j}:${c}`));
    }
    this.refreshJoint(rd, j, 'cycle');
  }

  /* ── events ────────────────────────────────────────────────────────── */

  countEvents(rd: RobotDiag, j: number, reasons: readonly string[]): number {
    const now = this.nowSim;
    const real = this.nowReal;
    let n = 0;
    // Intermittent faults: evidence holds while either window is open (8 sim h, or 90 real s at high time scales).
    for (const e of rd.joints[j].events) if (reasons.includes(e.reason) && (now - e.simH < EVENT_WINDOW_H || real - e.realS < EVENT_WINDOW_S)) n++;
    return n;
  }

  onControllerEvent(robot: RobotSim, e: ControllerEvent, code: { code: string; text: string } | null): void {
    const rd = this.rds.get(robot.id);
    if (!rd) return;
    const ev: RecentEvent = { reason: e.reason, joint: e.joint, simH: this.nowSim, realS: this.nowReal, code: code?.code ?? null, text: code?.text ?? null };
    if (code) {
      rd.codes.push(ev);
      if (rd.codes.length > 40) rd.codes.shift();
    }
    if (e.joint >= 0 && e.joint < NJ) {
      const jd = rd.joints[e.joint];
      jd.events.push(ev);
      if (jd.events.length > 20) jd.events.shift();
      if (e.reason === 'joint_seized') jd.seized = true;
      if (e.reason === 'brake_test_failed') jd.brakeTest = Math.max(jd.brakeTest, e.kind === 'stop' ? 2 : 1);
      if (e.reason === 'brake_fault') jd.brakeTest = 2;
      if (e.reason === 'encoder_fault' || e.reason === 'communication_loss' || e.reason === 'brake_test_failed' || e.reason === 'brake_fault' || e.reason === 'joint_seized') this.refreshJoint(rd, e.joint, 'event');
    }
    if (e.reason === 'collision' && this.nowReal - rd.handoverRealS > HANDOVER_GRACE_S) {
      rd.collisionSimH = this.nowSim;
      rd.collisionRealS = this.nowReal;
      rd.collisionJoint = e.joint;
    }
  }

  /** Maker codes the controller is showing that relate to this finding. */
  codesFor(rec: FindingRec): Finding['codes'] {
    const kinds = RELATED[rec.kind];
    if (!kinds.length) return [];
    const out: Finding['codes'] = [];
    const now = this.nowSim;
    const real = this.nowReal;
    for (const rd of this.rdList) {
      if (rec.lineId ? rd.robot.lineId !== rec.lineId : rd.robot !== rec.robot) continue;
      for (let i = rd.codes.length - 1; i >= 0 && out.length < 3; i--) {
        const ev = rd.codes[i];
        if (!ev.code || !kinds.includes(ev.reason)) continue;
        if (now - ev.simH > EVENT_WINDOW_H && real - ev.realS > EVENT_WINDOW_S) continue;
        if (rec.f.joint >= 0 && ev.joint >= 0 && ev.joint !== rec.f.joint) continue;
        if (out.some((c) => c.code === ev.code)) continue;
        out.push({ code: ev.code, text: ev.text ?? '' });
      }
    }
    return out;
  }

  /* ── slow checks ───────────────────────────────────────────────────── */

  private slowCheck(): void {
    if (this.store.size > 0) this.hooks.bump(); // indicators, evidence and windows moved
    for (const rd of this.rdList) {
      const robot = rd.robot;
      const st = robot.state;
      if (st.mode === 'maintenance') continue;
      if (st.mode === 'fault' && st.stopReason === 'joint_seized' && st.stopJoint >= 0 && st.stopJoint < NJ) rd.joints[st.stopJoint].seized = true;
      const producing = isProducing(robot);
      const quiet = producing && this.isQuiet(robot);
      for (let j = 0; j < Math.min(NJ, st.joints.length); j++) {
        const jd = rd.joints[j];
        const js = st.joints[j];
        // Winding temperature is smooth (thermal time constants): read it directly.
        const dTRaw = num(js.tempWinding, 0) - num(js.tempExpected, num(js.tempWinding, 0));
        if (quiet && jd.baseDTN < 4) {
          jd.baseDT = (jd.baseDT * jd.baseDTN + dTRaw) / (jd.baseDTN + 1);
          jd.baseDTN++;
        }
        jd.dT = dTRaw - clamp(jd.baseDT, 0, 4);
        if (jd.seized && st.mode !== 'fault') jd.seized = false;
        if (producing || jd.seized) this.refreshJoint(rd, j, 'check');
      }
      if (quiet && rd.baseN < 3 && !rd.hasTcp) {
        const amb = num(robot.env.ambientC, 23);
        rd.baseCab = num(st.controllerTempC, amb + 8) - amb;
      } else if (quiet && rd.baseN < 3) {
        const amb = num(robot.env.ambientC, 23);
        rd.baseCab = 0.8 * rd.baseCab + 0.2 * (num(st.controllerTempC, amb + 8) - amb);
      }
    }
    evaluateConditions(this);
    this.updateCollisions();
  }

  /* ── joint component findings ──────────────────────────────────────── */

  private eventEstimate(rd: RobotDiag, j: number, c: ComponentKind): number {
    if (c === 'encoder') return Math.min(0.85, 0.18 * this.countEvents(rd, j, ['encoder_fault']));
    if (c === 'cable') return Math.min(0.85, 0.18 * this.countEvents(rd, j, ['communication_loss']));
    if (c === 'brake') return rd.joints[j].brakeTest === 2 ? 0.9 : rd.joints[j].brakeTest === 1 ? 0.45 : 0;
    if (c === 'gearbox' && rd.joints[j].seized) return 1;
    return 0;
  }

  /** Vibration pattern of a loose base: joints 1 and 2 shake together (rocking). */
  private rocking(rd: RobotDiag): boolean {
    const a = rd.joints[0];
    const b = rd.joints[1];
    return a.vibEx > 0.35 && b.vibEx > 0.35 && Math.min(a.vibEx, b.vibEx) > 0.4 * Math.max(a.vibEx, b.vibEx);
  }

  /** Damage estimate from slow signals alone, where the current waveform cannot see the fault. */
  private slowGuess(rd: RobotDiag, j: number, c: ComponentKind): { d: number; conf: number } {
    const jd = rd.joints[j];
    // A good waveform fit already explains this joint: slow signals alone do not blame another part.
    for (let ci = 0; ci < NC; ci++) if (ci !== COMPONENT_INDEX[c] && jd.dHat[ci] > 0 && jd.conf[ci] >= 0.5) return { d: 0, conf: 0 };
    switch (c) {
      case 'gearbox':
        return jd.fr > 0.1 && jd.bl > 0.4 ? { d: Math.min(0.5, 0.6 * jd.fr + 0.1 * jd.bl), conf: 0.4 } : { d: 0, conf: 0 };
      case 'bearing': {
        if (jd.bl > 0.3 || (j <= 1 && this.rocking(rd))) return { d: 0, conf: 0 };
        let others = 0;
        for (let k = 0; k < NJ; k++) if (k !== j) others = Math.max(others, rd.joints[k].vibEx);
        if (jd.vibEx < 0.35 || others > 0.6 * jd.vibEx) return { d: 0, conf: 0 };
        return { d: 1 - pw(jd.vibEx, VIB_EX, H), conf: 0.55 };
      }
      case 'mount': {
        if (j !== 0 || !this.rocking(rd)) return { d: 0, conf: 0 };
        const ex = Math.max(rd.joints[0].vibEx, rd.joints[1].vibEx);
        return { d: 1 - pw(ex, VIB_EX, H), conf: 0.5 };
      }
      default:
        return { d: 0, conf: 0 };
    }
  }

  /** Damage estimate now: the last fit carried along its fitted trend (sim time), capped. */
  private fitEstimate(jd: JointDiag, ci: number): number {
    const d = jd.dHat[ci];
    if (d <= 0 || jd.fitT[ci] < 0) return d;
    const horizon = Math.max(0.5, 1.5 * jd.gap[ci]);
    const dt = clamp(this.nowSim - jd.fitT[ci], 0, horizon);
    return Math.min(0.95, d + Math.min(0.25, jd.rate[ci] * dt));
  }

  /** Estimate, open, update or close every component finding on one joint. */
  private refreshJoint(rd: RobotDiag, j: number, why: 'fit' | 'cycle' | 'check' | 'event'): void {
    const robot = rd.robot;
    const jd = rd.joints[j];
    const now = this.nowSim;
    for (const c of rd.cands[j]) {
      const ci = COMPONENT_INDEX[c];
      const kind = c as FindingKind;
      let est = this.fitEstimate(jd, ci);
      let conf = est > 0 ? jd.conf[ci] : 0;
      const ev = this.eventEstimate(rd, j, c);
      if (ev > est) {
        est = ev;
        conf = Math.max(conf, c === 'gearbox' && jd.seized ? 0.9 : 0.6);
      }
      if (jd.dHat[ci] <= 0) {
        const sg = this.slowGuess(rd, j, c);
        if (sg.d > est) {
          est = sg.d;
          conf = Math.max(conf, sg.conf);
        }
      }
      const key = `${robot.id}:${j}:${kind}`;
      let rec = this.store.get(key);
      if (!rec) {
        if (why === 'check') continue; // new findings only from a cycle, a fit or an event
        const latched = (c === 'gearbox' && jd.seized) || (c === 'brake' && jd.brakeTest > 0);
        const inc = why === 'fit' && jd.dHat[ci] > 0 ? (conf >= 0.5 ? 3 : 2) : why === 'event' ? (latched ? 3 : 1) : 2;
        if (est >= 0.12) jd.support[ci] = Math.min(9, jd.support[ci] + inc);
        else jd.support[ci] = 0;
        if (jd.support[ci] < OPEN_SUPPORT || !this.openAllowed(rd, j, c, est, conf)) continue;
        rec = this.openFinding(kind, robot, j, null, 1 - est, conf, this.subtypeFor(rd, j, c, null));
      }
      rec.subtype = this.subtypeFor(rd, j, c, rec.subtype);
      rec.floor = c === 'gearbox' && jd.seized ? 'failed' : this.stopFloor(robot, j, c);
      rec.f.confidence = Math.min(MAX_CONFIDENCE, clamp01(conf));
      if (jd.wave[ci]) {
        rec.wave = jd.wave[ci];
        rec.fitted = true;
      }
      const stageChanged = this.store.setHealth(rec, 1 - est, now);
      if (est < 0.06 && !rec.floor) {
        if (++rec.okCount >= 3) {
          this.closeFinding(rec, 'Back to normal');
          jd.support[ci] = 0;
          continue;
        }
      } else rec.okCount = 0;
      this.refreshTexts(rec, stageChanged);
      rec.f.evidence = this.jointEvidence(rd, j, c, rec);
      rec.f.codes = this.codesFor(rec);
    }
    this.evalCooling(rd, j);
  }

  /** The controller has stopped the robot because of this part: at least critical (failed if a hardware fault). */
  private stopFloor(robot: RobotSim, j: number, c: ComponentKind): FindingStage | null {
    const st = robot.state;
    if (st.stopJoint !== j || !st.stopReason) return null;
    const match =
      (c === 'encoder' && st.stopReason === 'encoder_fault') ||
      (c === 'cable' && st.stopReason === 'communication_loss') ||
      (c === 'brake' && st.stopReason === 'brake_fault') ||
      (c === 'motor' && st.stopReason === 'overcurrent' && st.mode === 'fault') ||
      ((c === 'gearbox' || c === 'bearing') && st.stopReason === 'joint_seized');
    if (!match) return null;
    return st.mode === 'fault' ? 'failed' : st.mode === 'protective_stop' ? 'critical' : null;
  }

  private openAllowed(rd: RobotDiag, j: number, c: ComponentKind, est: number, conf: number): boolean {
    const robot = rd.robot;
    const st = robot.state;
    const jd = rd.joints[j];
    const rated = num(robot.spec?.payloadKg, robot.model === 'ur10e' ? 12.5 : 235);
    const payloadOff = Math.abs(num(st.payloadActualKg, 0) - num(st.payloadConfiguredKg, 0)) > 0.05 * rated || num(st.payloadActualKg, 0) > rated * 1.02;
    const friction = c === 'gearbox' || c === 'brake' || c === 'bearing' || c === 'balancer';
    // A wrong payload changes the current on every joint: no part is blamed while the payload is off.
    if (payloadOff && c !== 'encoder' && c !== 'cable' && c !== 'mount') return false;
    // Floor vibration from outside shakes the base too: not a loose base.
    if (c === 'mount' && (this.lineHasOpen(robot.lineId, ['vibration']) || num(robot.env.floorVibrationMmS, 0) > 1)) return false;
    if (num(robot.env.ambientC, 23) < 12 && friction && (conf < 0.6 || est < 0.3)) return false;
    // A hot winding with blocked cooling raises the current a little: cooling explains a small "motor" match.
    if (c === 'motor' && est < 0.35 && (this.hasOpenOn(robot, j, ['cooling']) || jd.dT > 10)) return false;
    // Rocking of a loose base shakes joints 1–2: not a bearing.
    if (c === 'bearing' && j <= 1 && this.rocking(rd)) return false;
    return true;
  }

  private subtypeFor(rd: RobotDiag, j: number, c: ComponentKind, current: string | null): string | null {
    const jd = rd.joints[j];
    if (c === 'gearbox') {
      if (current === 'lube') return jd.bl > 0.5 ? 'wear' : 'lube';
      if (current === 'wear') return 'wear';
      return jd.bl < 0.3 && jd.fr > 0.08 ? 'lube' : 'wear';
    }
    if (c === 'brake') {
      if (current === 'slip') return 'slip';
      return jd.brakeTest > 0 ? 'slip' : 'drag';
    }
    return null;
  }

  /** Motor running hotter than the twin: a cooling or duty problem (unless a worn part explains the heat). */
  private evalCooling(rd: RobotDiag, j: number): void {
    const robot = rd.robot;
    const js = robot.state.joints[j];
    const spec = robot.spec?.joints?.[j];
    if (!js) return;
    const jd = rd.joints[j];
    const tw = num(js.tempWinding, 0);
    const te = num(js.tempExpected, tw);
    const warn = num(spec?.tempWarnC, robot.model === 'ur10e' ? 80 : 125);
    const stop = num(spec?.tempStopC, warn + 5);
    // Health by how much of the margin between the twin's temperature and the warning limit is used up.
    const margin = Math.max(10, warn - te);
    const x = jd.dT / margin;
    let h = jd.dT < 3 ? 1 : pw(x, [0.08, 0.15, 0.35, 0.7, 1], H);
    if (tw >= warn) h = Math.min(h, 0.34);
    if (tw >= stop) h = Math.min(h, 0.1);
    const explained = this.hasOpenOn(robot, j, ['motor', 'gearbox', 'brake', 'bearing']) || this.lineHasOpen(robot.lineId, ['phase', 'humidity', 'hot']);
    const conf = clamp(0.5 + 0.6 * x, 0.5, 0.95) * (jd.curEx < 0.1 ? 1 : 0.8);
    this.evalCondition({
      key: `${robot.id}:${j}:cooling`,
      kind: 'cooling',
      robot,
      joint: j,
      lineId: null,
      health: h,
      confidence: conf,
      subtype: null,
      suppressed: explained || !isProducing(robot),
      keepWhenSuppressed: !explained && !isProducing(robot),
      evidence: () => {
        const ev: Evidence[] = [{ label: 'Winding temperature', value: `${fmt(tw)} °C`, expected: `${fmt(te)} °C`, deviationPct: te > 0 ? ((tw - te) / te) * 100 : undefined }];
        ev.push({ label: 'Motor current', value: `${fmtSignedPct(jd.curEx)} vs twin`, expected: 'twin', deviationPct: jd.curEx * 100 });
        ev.push({ label: 'Warning limit', value: `${fmt(warn)} °C`, expected: `stop at ${fmt(stop)} °C` });
        ev.push({ label: 'Room', value: `${fmt(num(robot.env.ambientC, 0))} °C` });
        return ev;
      },
    });
  }

  private jointEvidence(rd: RobotDiag, j: number, c: ComponentKind, rec: FindingRec): Evidence[] {
    const robot = rd.robot;
    const jd = rd.joints[j];
    const js = robot.state.joints[j];
    const ci = COMPONENT_INDEX[c];
    const ev: Evidence[] = [];
    if (jd.seized && c === 'gearbox') ev.push({ label: 'Joint motion', value: 'stopped', expected: 'moving', deviationPct: -100 });
    ev.push({ label: 'Motor current', value: `${fmtSignedPct(jd.curEx)} vs twin`, expected: 'twin', deviationPct: jd.curEx * 100 });
    if (rec.fitted && jd.dHat[ci] > 0) ev.push({ label: 'Waveform match', value: `${fmt(jd.conf[ci] * 100)} % ${COMPONENT_NAME[c]}`, expected: `${fmt(this.fitEstimate(jd, ci) * 100)} % damage` });
    if (js) {
      if (Math.abs(jd.fr) >= 0.05) ev.push({ label: 'Friction', value: `${(1 + jd.fr).toFixed(2)}× twin`, expected: '1.00×', deviationPct: jd.fr * 100 });
      if (jd.bl >= 0.2) ev.push({ label: 'Backlash', value: `${jd.blMean.toFixed(1)} arcmin`, expected: `${Math.max(jd.blRef, 0.2).toFixed(1)} arcmin`, deviationPct: jd.bl * 100 });
      if (jd.vibEx >= 0.2) ev.push({ label: 'Vibration', value: `${jd.vibMean.toFixed(1)} mm/s`, expected: `${Math.max(jd.vibRef, 0.1).toFixed(1)} mm/s`, deviationPct: jd.vib * 100 });
      if (jd.dT >= 2) ev.push({ label: 'Winding temperature', value: `${fmt(num(js.tempWinding, 0))} °C`, expected: `${fmt(num(js.tempExpected, 0))} °C` });
    }
    const st = robot.state;
    const eExp = num(st.cycleEnergyExpectedWh, 0);
    if (eExp > 0) {
      const r = num(st.cycleEnergyWh, eExp) / eExp - 1;
      if (r >= 0.03) ev.push({ label: 'Energy per cycle', value: `${fmt(num(st.cycleEnergyWh, 0), 1)} Wh`, expected: `${fmt(eExp, 1)} Wh`, deviationPct: r * 100 });
    }
    if (jd.baseFe > 0 && jd.feRms > jd.baseFe * 1.3) ev.push({ label: 'Following error', value: `${fmt(jd.feRms * 1000, 2)} mrad`, expected: `${fmt(jd.baseFe * 1000, 2)} mrad`, deviationPct: (jd.feRms / jd.baseFe - 1) * 100 });
    const nEnc = this.countEvents(rd, j, ['encoder_fault']);
    if (nEnc) ev.push({ label: 'Sensor faults', value: `${nEnc} recently` });
    const nCom = this.countEvents(rd, j, ['communication_loss']);
    if (nCom) ev.push({ label: 'Signal drop-outs', value: `${nCom} recently` });
    if (c === 'brake' && jd.brakeTest > 0) ev.push({ label: 'Brake test', value: jd.brakeTest === 2 ? 'failed: brake does not hold' : 'holding torque low', expected: 'passed' });
    return ev.slice(0, 7);
  }

  /* ── generic condition findings (used by conditions.ts) ────────────── */

  evalCondition(a: {
    key: string;
    kind: FindingKind;
    robot: RobotSim;
    joint: number;
    lineId: string | null;
    health: number;
    confidence: number;
    subtype: string | null;
    suppressed?: boolean;
    /** Keep (freeze) an open finding while suppressed instead of closing it. */
    keepWhenSuppressed?: boolean;
    evidence: () => Evidence[];
  }): void {
    let rec = this.store.get(a.key);
    if (a.suppressed) {
      this.condSupport.delete(a.key);
      if (rec && !a.keepWhenSuppressed) this.closeFinding(rec, null);
      return;
    }
    if (!rec) {
      const s = a.health <= STAGE_ENTER.watch ? (this.condSupport.get(a.key) ?? 0) + 1 : 0;
      this.condSupport.set(a.key, s);
      if (s < 2) return;
      this.condSupport.delete(a.key);
      rec = this.openFinding(a.kind, a.robot, a.joint, a.lineId, a.health, a.confidence, a.subtype);
    }
    rec.subtype = a.subtype;
    rec.f.confidence = Math.min(MAX_CONFIDENCE, clamp01(a.confidence));
    const changed = this.store.setHealth(rec, a.health, this.nowSim);
    if (a.health >= 0.93) {
      if (++rec.okCount >= 3) {
        this.closeFinding(rec, 'Back to normal');
        return;
      }
    } else rec.okCount = 0;
    this.refreshTexts(rec, changed);
    rec.f.evidence = a.evidence();
    rec.f.codes = this.codesFor(rec);
  }

  hasOpen(robotId: string, kinds: readonly FindingKind[], minStage: FindingStage = 'watch'): boolean {
    for (const r of this.store.records()) {
      if (r.robot.id === robotId && !r.lineId && kinds.includes(r.kind) && STAGE_RANK[r.f.stage] >= STAGE_RANK[minStage]) return true;
    }
    return false;
  }

  lineHasOpen(lineId: string, kinds: readonly FindingKind[], minStage: FindingStage = 'watch'): boolean {
    for (const r of this.store.records()) {
      if (r.lineId === lineId && kinds.includes(r.kind) && STAGE_RANK[r.f.stage] >= STAGE_RANK[minStage]) return true;
    }
    return false;
  }

  private updateCollisions(): void {
    for (const rd of this.rdList) {
      const robot = rd.robot;
      const key = `${robot.id}:-1:collision`;
      const stoppedByCollision = robot.state.mode === 'protective_stop' && robot.state.stopReason === 'collision' && this.nowReal - rd.handoverRealS > HANDOVER_GRACE_S;
      const recent = rd.collisionSimH >= 0 && (this.nowSim - rd.collisionSimH < 0.5 || this.nowReal - rd.collisionRealS < 20);
      if (!stoppedByCollision && !recent && !this.store.get(key)) continue;
      const h = stoppedByCollision ? 0.3 : recent ? 0.7 : 1;
      // Signal drop-outs or jumps trip the collision supervision too: the cable or encoder finding explains it.
      const explained = this.hasOpen(robot.id, ['cable', 'encoder']);
      this.evalCondition({
        key,
        suppressed: explained,
        kind: 'collision',
        robot,
        joint: -1,
        lineId: null,
        health: h,
        confidence: 0.95,
        subtype: null,
        evidence: () => [
          { label: 'Robot state', value: stoppedByCollision ? 'stopped' : 'running' },
          { label: 'Joint that detected it', value: rd.collisionJoint >= 0 ? (robot.spec?.joints?.[rd.collisionJoint]?.label ?? `Joint ${rd.collisionJoint + 1}`) : '–' },
        ],
      });
    }
  }

  /** Forget latched controller evidence (brake test, seizure) on a robot's joint, or all joints for -1. */
  forgetLatched(robot: RobotSim, joint: number): void {
    const rd = this.rds.get(robot.id);
    if (!rd) return;
    for (let j = 0; j < NJ; j++) {
      if (joint >= 0 && j !== joint) continue;
      rd.joints[j].brakeTest = 0;
      rd.joints[j].seized = false;
      rd.joints[j].events.length = 0;
    }
  }

  cyclesSeen(robotId: string): number {
    return this.rds.get(robotId)?.cyclesSeen ?? 0;
  }

  /** Robot-level cycle mean of the tool error and its commissioning baseline (null before the first cycle). */
  tcpOf(robotId: string): { mean: number; base: number } | null {
    const rd = this.rds.get(robotId);
    if (!rd || !rd.hasTcp) return null;
    return { mean: rd.tcpMean, base: rd.baseN > 0 ? rd.baseTcp : 0.1 };
  }

  /* ── open / close / texts ──────────────────────────────────────────── */

  private openFinding(kind: FindingKind, robot: RobotSim, joint: number, lineId: string | null, health: number, confidence: number, subtype: string | null = null): FindingRec {
    const key = LINE_KINDS.has(kind) ? `line:${lineId}:${kind}` : `${robot.id}:${joint}:${kind}`;
    const rec = this.store.open({
      key,
      kind,
      robot,
      joint,
      lineId,
      title: findingTitle(kind, robot, joint, lineId),
      diagnosis: diagnosisText(kind, subtype),
      action: '',
      health,
      confidence,
      simHours: this.nowSim,
    });
    rec.subtype = subtype;
    this.refreshTexts(rec, false);
    const sev = rec.f.stage === 'critical' || rec.f.stage === 'failed' ? 'alarm' : 'warning';
    this.hooks.log({
      robotId: lineId ? null : robot.id,
      joint,
      severity: sev,
      title: lineId ? rec.f.title : `${robot.id} · ${rec.f.title}`,
      detail: `${rec.f.diagnosis}. Confidence ${fmt(Math.min(MAX_CONFIDENCE, confidence) * 100)} %.`,
    });
    this.hooks.bump();
    return rec;
  }

  private refreshTexts(rec: FindingRec, stageChanged: boolean): void {
    const f = rec.f;
    f.diagnosis = diagnosisText(rec.kind, rec.subtype);
    f.action = actionText(f.stage, fixPhrase(rec.kind, rec.subtype, rec.robot, f.joint), rec.kind);
    if (!stageChanged) return;
    this.hooks.bump();
    // Log escalations only: a stage stepping back down is not news, and keeps the log readable.
    const last = rec.loggedStage;
    if (last !== null && STAGE_RANK[f.stage] <= STAGE_RANK[last]) return;
    rec.loggedStage = f.stage;
    this.hooks.log({
      robotId: rec.lineId ? null : rec.robot.id,
      joint: f.joint,
      severity: f.stage === 'critical' || f.stage === 'failed' ? 'alarm' : f.stage === 'degrading' ? 'warning' : 'info',
      title: `${rec.lineId ? '' : `${rec.robot.id} · `}${f.title}: ${f.stage}`,
      detail: `Health ${fmt(f.indicator.value * 100)} %. ${f.action}.`,
    });
  }

  /** Remove a finding. `okText` null = closed quietly (another finding explains it). */
  closeFinding(rec: FindingRec, okText: string | null): void {
    this.store.close(rec);
    if (okText) {
      this.hooks.log({
        robotId: rec.lineId ? null : rec.robot.id,
        joint: rec.f.joint,
        severity: 'ok',
        title: `${rec.lineId ? '' : `${rec.robot.id} · `}${rec.f.title}: ${okText.toLowerCase()}`,
        detail: okText === 'Back to normal' ? 'The signals match the twin again.' : okText,
      });
    }
    this.hooks.bump();
  }

  /** After a repair: close the finding and forget what was learned about that part. */
  onRepaired(rec: FindingRec, detail: string): void {
    if (this.store.getById(rec.f.id)) this.closeFinding(rec, detail);
    const rd = this.rds.get(rec.robot.id);
    if (!rd) return;
    rd.skipCycle = rd.robot.lastCycle?.cycle ?? Number.NaN;
    rd.lastCycleSeen = rd.skipCycle;
    this.jobs = this.jobs.filter((j) => j.rd !== rd);
    this.clearAccumulators(rd);
    rd.hasTcp = false;
    rd.tcpSettle = 2;
    const j = rec.f.joint;
    if (j >= 0 && j < NJ) {
      const fresh = newJoint();
      carryBaselines(rd.joints[j], fresh);
      rd.joints[j] = fresh;
    }
    if (rec.kind === 'mount') {
      const fresh = newJoint();
      carryBaselines(rd.joints[1], fresh);
      rd.joints[1] = fresh;
    }
    if (rec.kind === 'collision') rd.collisionSimH = -1;
  }

  resetAll(): void {
    this.store.clear();
    this.jobs.length = 0;
    this.condSupport.clear();
    for (const r of this.engine.robots) {
      const rd = this.newRobot(r);
      const old = this.rds.get(r.id);
      if (old) {
        for (let j = 0; j < NJ; j++) carryBaselines(old.joints[j], rd.joints[j]);
        rd.baseTcp = old.baseTcp;
        rd.baseCab = old.baseCab;
        rd.baseFloorVib = old.baseFloorVib;
        rd.baseN = old.baseN;
      }
      rd.skipCycle = r.lastCycle?.cycle ?? Number.NaN;
      this.rds.set(r.id, rd);
    }
    this.rdList = [...this.rds.values()];
    this.hooks.bump();
  }

  /* ── queries ───────────────────────────────────────────────────────── */

  /** Estimated damage of a component from our own diagnosis (0 when nothing is known). */
  estimatedDamage(robotId: string, joint: number, c: ComponentKind): number {
    let d = 0;
    for (const r of this.store.records()) {
      if (r.robot.id !== robotId || r.lineId) continue;
      if (r.f.component !== c) continue;
      const rj = r.f.joint;
      const matches = rj === joint || (c === 'balancer' && joint === 1) || (c === 'mount' && joint === 0);
      if (matches) d = Math.max(d, 1 - r.health);
    }
    return clamp01(d);
  }

  waveform(findingId: string): { dt: number; measured: Float32Array; healthy: Float32Array; synthetic: Float32Array } | null {
    return this.store.getById(findingId)?.wave ?? null;
  }

  trend(findingId: string): ReturnType<typeof trendOf> | null {
    const rec = this.store.getById(findingId);
    return rec ? trendOf(rec, this.nowSim) : null;
  }

  brandOf(robot: RobotSim) {
    return brandOf(robot);
  }
}
