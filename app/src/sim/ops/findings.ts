/**
 * Findings: identity, stage with hysteresis, indicator history and remaining-life window.
 */
import type { Finding, FindingStage, RobotSim } from '../contract';
import type { FindingKind } from './util';
import { KIND_COMPONENT, clamp01, linearFit } from './util';

/** Health at or below which a stage is entered. */
export const STAGE_ENTER: Record<Exclude<FindingStage, 'watch'>, number> & { watch: number } = {
  watch: 0.88,
  degrading: 0.65,
  critical: 0.35,
  failed: 0.1,
};
/** A stage is left only when health recovers this far above its entry level. */
export const STAGE_HYSTERESIS = 0.05;
export const INDICATOR_ALERT = STAGE_ENTER.degrading;
export const INDICATOR_FAILURE = STAGE_ENTER.failed;

const ORDER: FindingStage[] = ['watch', 'degrading', 'critical', 'failed'];
const rank = (s: FindingStage) => ORDER.indexOf(s);

function stageFromHealth(h: number): FindingStage {
  if (h <= STAGE_ENTER.failed) return 'failed';
  if (h <= STAGE_ENTER.critical) return 'critical';
  if (h <= STAGE_ENTER.degrading) return 'degrading';
  return 'watch';
}

/** Next stage: escalate at once, step down only once health is clearly above the entry level. */
export function nextStage(current: FindingStage, health: number): FindingStage {
  const target = stageFromHealth(health);
  if (rank(target) >= rank(current)) return target;
  let s = current;
  while (s !== 'watch' && health > STAGE_ENTER[s as Exclude<FindingStage, 'watch'>] + STAGE_HYSTERESIS) {
    s = ORDER[rank(s) - 1];
  }
  return s;
}

export interface FindingRec {
  readonly f: Finding;
  readonly key: string;
  readonly kind: FindingKind;
  readonly robot: RobotSim;
  /** Line for line-level findings. */
  readonly lineId: string | null;
  subtype: string | null;
  health: number;
  /** Forced minimum stage from controller evidence (a seized joint is failed whatever the estimate). */
  floor: FindingStage | null;
  /** Indicator history, sim hours. */
  readonly histT: number[];
  readonly histV: number[];
  /** Consecutive evaluations that looked healthy. */
  okCount: number;
  wave: { dt: number; measured: Float32Array; healthy: Float32Array; synthetic: Float32Array } | null;
  /** True once a waveform fit has backed this finding. */
  fitted: boolean;
  /** Highest stage written to the plant log so far. */
  loggedStage: FindingStage | null;
}

const HIST_CAP = 240;
const SETTLE_POINTS = 3;
/** Minimum sim-time span of history before a remaining-life window is given. */
const MIN_SPAN_H = 2;

export class FindingStore {
  readonly list: Finding[] = [];
  private readonly byKey = new Map<string, FindingRec>();
  private readonly byId = new Map<string, FindingRec>();
  private seq = 0;

  get(key: string): FindingRec | undefined {
    return this.byKey.get(key);
  }

  getById(id: string): FindingRec | undefined {
    return this.byId.get(id);
  }

  *records(): IterableIterator<FindingRec> {
    yield* this.byKey.values();
  }

  get size(): number {
    return this.byKey.size;
  }

  open(args: {
    key: string;
    kind: FindingKind;
    robot: RobotSim;
    joint: number;
    lineId: string | null;
    title: string;
    diagnosis: string;
    action: string;
    health: number;
    confidence: number;
    simHours: number;
  }): FindingRec {
    const id = `f${++this.seq}`;
    const f: Finding = {
      id,
      robotId: args.robot.id,
      joint: args.joint,
      component: KIND_COMPONENT[args.kind],
      title: args.title,
      diagnosis: args.diagnosis,
      stage: stageFromHealth(args.health),
      confidence: clamp01(args.confidence),
      rulHours: null,
      action: args.action,
      evidence: [],
      indicator: { name: 'Health', value: clamp01(args.health), alert: INDICATOR_ALERT, failure: INDICATOR_FAILURE },
      codes: [],
      firstSeenSimHours: args.simHours,
      confirmed: false,
      workOrderId: null,
    };
    const rec: FindingRec = {
      f,
      key: args.key,
      kind: args.kind,
      robot: args.robot,
      lineId: args.lineId,
      subtype: null,
      health: clamp01(args.health),
      floor: null,
      histT: [args.simHours],
      histV: [clamp01(args.health)],
      okCount: 0,
      wave: null,
      fitted: false,
      loggedStage: null,
    };
    rec.loggedStage = f.stage;
    this.list.push(f);
    this.byKey.set(args.key, rec);
    this.byId.set(id, rec);
    return rec;
  }

  close(rec: FindingRec): void {
    this.byKey.delete(rec.key);
    this.byId.delete(rec.f.id);
    const i = this.list.indexOf(rec.f);
    if (i >= 0) this.list.splice(i, 1);
  }

  clear(): void {
    this.byKey.clear();
    this.byId.clear();
    this.list.length = 0;
  }

  /**
   * Set a new health value: updates indicator, stage (hysteresis), history and the remaining-life window.
   * Returns true if the stage changed.
   */
  setHealth(rec: FindingRec, health: number, simHours: number): boolean {
    const h = clamp01(health);
    rec.health = h;
    rec.f.indicator.value = h;
    const before = rec.f.stage;
    let stage = nextStage(before, h);
    if (rec.floor && rank(rec.floor) > rank(stage)) stage = rec.floor;
    rec.f.stage = stage;
    const lastT = rec.histT[rec.histT.length - 1];
    const lastV = rec.histV[rec.histV.length - 1];
    if (simHours - lastT >= 0.05 || Math.abs(h - lastV) >= 0.01) {
      if (simHours < lastT) {
        rec.histT.length = 0;
        rec.histV.length = 0;
      }
      rec.histT.push(simHours);
      rec.histV.push(h);
      if (rec.histT.length > HIST_CAP) {
        rec.histT.splice(0, rec.histT.length - HIST_CAP);
        rec.histV.splice(0, rec.histV.length - HIST_CAP);
      }
    }
    rec.f.rulHours = rulWindow(rec, simHours);
    return stage !== before;
  }
}

/** Remaining-life window (sim hours) from a straight-line fit of the recent indicator history. */
export function rulWindow(rec: FindingRec, now: number): { low: number; high: number } | null {
  const h = rec.health;
  if (rec.f.stage === 'failed' || h <= INDICATOR_FAILURE) return null;
  const n = rec.histT.length;
  // Skip the first points while the estimate settles after the finding opened; then use the most
  // recent part of the history (last 60 points) so the fit follows the bend.
  const from = Math.max(SETTLE_POINTS, n - 60);
  if (n - from < 4) return null;
  const span = rec.histT[n - 1] - rec.histT[from];
  if (span < MIN_SPAN_H) return null;
  const fit = linearFit(rec.histT, rec.histV, from, n);
  if (!fit || fit.slope >= -1e-5) return null;
  const margin = h - INDICATOR_FAILURE;
  const fast = -(fit.slope - 1.5 * fit.se);
  const slow = Math.max(-(fit.slope + 1.5 * fit.se), -fit.slope * 0.5);
  // Degradation tends to speed up, so the straight line is the optimistic end.
  const low = Math.max(0, (margin / fast) * 0.75);
  const high = Math.max(low, (margin / slow) * 1.1);
  if (!Number.isFinite(low) || !Number.isFinite(high)) return null;
  void now;
  return { low, high };
}

/** Indicator history plus a straight projection to the failure threshold. */
export function trendOf(rec: FindingRec, now: number): { t: number[]; v: number[]; projection: { t: number[]; v: number[] } | null } {
  const t = rec.histT.slice();
  const v = rec.histV.slice();
  let projection: { t: number[]; v: number[] } | null = null;
  const rul = rec.f.rulHours;
  if (rul) {
    const mid = (rul.low + rul.high) / 2;
    projection = { t: [now, now + mid], v: [rec.health, INDICATOR_FAILURE] };
  }
  return { t, v, projection };
}
