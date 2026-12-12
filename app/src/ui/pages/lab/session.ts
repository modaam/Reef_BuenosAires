/**
 * One open lab: the engine's LabSession plus everything the page keeps beside it (variable values,
 * preset ramp, controller events of the two copies, the slow samples for the time chart, view state).
 * Created when the page opens a robot and disposed when it leaves, so re-entering always starts clean.
 */
import { create, type StoreApi, type UseBoundStore } from 'zustand';
import { getEngine, getOps } from '../../../app/runtime';
import type { ControllerEvent, LabSession, PlantEvent, RobotSim } from '../../../sim/contract';
import { closeLabSession, openLabSession } from './labApi';
import { Snapshot } from './live';
import { LabStore, Ramp, buildModel, readCondition, type LabModel } from './settings';

export interface LabEvent {
  id: number;
  /** Lab hours when it happened. */
  labH: number;
  who: 'test' | 'baseline';
  raw: ControllerEvent;
  pe: PlantEvent | null;
}

export type ChartQty = 'winding' | 'health' | 'gearlife' | 'energy';

export interface LabView {
  /** Selected joint, or -1 for "all joints" in the condition group. */
  joint: number;
  /** The 3D view follows the selected joint (set by an explicit pick; Recentre clears it). */
  focus: boolean;
  ghost: boolean;
  traces: boolean;
  chartQty: ChartQty;
  impulse: 0 | 1 | 2;
  /** Last answer of the controller to "Reset controller" (null = none to show). */
  resetNote: string | null;
  busy: string | null;
  /** Joints seized from the Events group (cleared by Reset all / re-sync). */
  seized: number[];
  /** Last preset applied (cleared by Reset all / re-sync). */
  preset: string | null;
}

/** One sample of the slow quantities, for the time chart. */
export interface Sample {
  t: number;
  test: Record<ChartQty, number>;
  base: Record<ChartQty, number>;
}

export class LabContext {
  readonly sourceId: string;
  readonly source: RobotSim;
  readonly m: LabModel;
  readonly store: LabStore;
  readonly ramp: Ramp;
  readonly view: UseBoundStore<StoreApi<LabView>>;
  /** Windowed live quantities of both copies (refreshed once per live tick). */
  readonly snap = new Snapshot(() => this.session);
  session: LabSession | null;
  events: LabEvent[] = [];
  samples: Sample[] = [];
  /** Bumped whenever events or samples change. */
  rev = 0;
  private listeners = new Set<() => void>();
  private offEvents: () => void;
  private sampleTimer = 0;
  private eventSeq = 0;
  private energy0 = { test: 0, base: 0 };
  /** Engine real time of the last reset / re-sync: warnings raised before it no longer apply to the copy. */
  private cleanSinceRealS = -Infinity;

  constructor(sourceId: string) {
    const engine = getEngine();
    const src = engine.robots.find((r) => r.id === sourceId);
    if (!src) throw new Error(`No fleet robot ${sourceId}`);
    this.sourceId = sourceId;
    this.source = src;
    this.m = buildModel(src.spec);
    this.session = openLabSession(sourceId);
    this.store = new LabStore(this.m, () => this.session);
    this.store.load(readCondition(this.m, this.session.baseline, sourceId));
    this.ramp = new Ramp(this.store);
    this.view = create<LabView>(() => ({
      joint: hottestJoint(this.session!.baseline),
      focus: false,
      ghost: true,
      // Short screens keep the 3D twin big; the traces drawer opens with one click.
      traces: window.innerHeight >= 820,
      chartQty: 'winding',
      impulse: 1,
      resetNote: null,
      busy: null,
      seized: [],
      preset: null,
    }));
    this.offEvents = engine.onEvent((e) => this.onEvent(e));
    this.markEnergy();
    this.sample();
    this.sampleTimer = window.setInterval(() => this.sample(), 1000);
  }

  get lab(): LabSession {
    if (!this.session) throw new Error('Lab closed');
    return this.session;
  }
  get test(): RobotSim {
    return this.lab.test;
  }
  get base(): RobotSim {
    return this.lab.baseline;
  }

  subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }
  private bump() {
    this.rev++;
    this.listeners.forEach((l) => l());
  }

  private onEvent(e: ControllerEvent) {
    const s = this.session;
    if (!s) return;
    const who = e.robotId === s.test.id ? 'test' : e.robotId === s.baseline.id ? 'baseline' : null;
    if (!who) return;
    let pe: PlantEvent | null = null;
    try {
      pe = getOps().describeEvent(e);
    } catch {
      pe = null;
    }
    this.events.push({ id: ++this.eventSeq, labH: safeHours(s), who, raw: e, pe });
    if (this.events.length > 60) this.events.splice(0, this.events.length - 60);
    this.bump();
  }

  private markEnergy() {
    const s = this.session;
    if (!s) return;
    this.energy0 = { test: s.test.state.energyKWh, base: s.baseline.state.energyKWh };
  }

  /**
   * The maker codes the test copy's controller shows now: the stop code while stopped, plus warnings raised since
   * the last reset (the operations layer keeps a warning for a minute, also across a reset of the copy).
   */
  codes(): { code: string; text: string }[] {
    const s = this.session;
    if (!s) return [];
    let raw: { code: string; text: string }[] = [];
    try {
      raw = getOps().codesFor(s.test.id);
    } catch {
      return [];
    }
    const m = s.test.state.mode;
    const stopped = m === 'protective_stop' || m === 'fault' || m === 'powered_off';
    const fresh = new Set<string>();
    for (const e of this.events) if (e.who === 'test' && e.raw.realS >= this.cleanSinceRealS && e.pe?.code) fresh.add(e.pe.code);
    return raw.filter((c, i) => (stopped && i === 0) || fresh.has(c.code));
  }

  /** Record the slow quantities now (also called right after a time jump). */
  sample(): void {
    const s = this.session;
    if (!s) return;
    const t = safeHours(s);
    const last = this.samples[this.samples.length - 1];
    const pt: Sample = { t, test: slowOf(s.test, this.energy0.test), base: slowOf(s.baseline, this.energy0.base) };
    if (last && Math.abs(t - last.t) < 1e-6) this.samples[this.samples.length - 1] = pt;
    else this.samples.push(pt);
    if (this.samples.length > 900) {
      // Thin the older half so a long session keeps its whole history at a bounded size.
      const keep: Sample[] = [];
      const half = this.samples.length >> 1;
      for (let i = 0; i < half; i += 2) keep.push(this.samples[i]);
      this.samples = keep.concat(this.samples.slice(half));
    }
    this.bump();
  }

  /** Jump both copies ahead. Synchronous in the core; the page shows a busy note around it. */
  jump(hours: number): void {
    const s = this.session;
    if (!s) return;
    this.store.flush();
    this.sample();
    s.fastForward(hours);
    this.snap.clear(getEngine().clock.realS);
    this.sample();
  }

  /** Put the test copy back to the baseline. */
  resetAll(): void {
    const s = this.session;
    if (!s) return;
    this.ramp.cancel();
    s.resetTest();
    this.cleanSinceRealS = getEngine().clock.realS;
    this.snap.clear(getEngine().clock.realS);
    this.store.load(readCondition(this.m, s.baseline, this.sourceId));
    this.view.setState({ resetNote: null, seized: [], preset: null });
    this.sample();
  }

  /** Re-copy both from the fleet robot's present condition and start the record again. */
  resync(): void {
    const s = this.session;
    if (!s) return;
    this.ramp.cancel();
    s.resync();
    this.cleanSinceRealS = getEngine().clock.realS;
    this.snap.clear(getEngine().clock.realS);
    this.store.load(readCondition(this.m, s.baseline, this.sourceId));
    this.events = [];
    this.samples = [];
    this.markEnergy();
    this.view.setState({ resetNote: null, seized: [], preset: null });
    this.sample();
  }

  dispose(): void {
    window.clearInterval(this.sampleTimer);
    this.offEvents();
    this.ramp.cancel();
    this.store.dispose();
    this.listeners.clear();
    const s = this.session;
    this.session = null;
    if (s) {
      try {
        closeLabSession(s);
      } catch (err) {
        console.error('[reef lab] closing the lab failed', err);
      }
    }
  }
}

function safeHours(s: LabSession): number {
  const h = s.simHours;
  return Number.isFinite(h) ? h : 0;
}

export function hottestJoint(r: RobotSim): number {
  let best = 1;
  let bv = -Infinity;
  r.state.joints.forEach((j, i) => {
    const v = j.tempWinding - (r.spec.joints[i]?.tempWarnC ?? 100);
    if (Number.isFinite(v) && v > bv) {
      bv = v;
      best = i;
    }
  });
  return best;
}

/** Worst component health of a robot: 1 − highest damage (the physics' condition, not a diagnosis). */
export function worstHealth(r: RobotSim): number {
  let worst = 0;
  for (const j of r.state.joints) {
    for (const k in j.damage) {
      const d = j.damage[k as keyof typeof j.damage];
      if (typeof d === 'number' && Number.isFinite(d) && d > worst) worst = d;
    }
  }
  return 1 - Math.min(1, worst);
}

function slowOf(r: RobotSim, energy0: number): Record<ChartQty, number> {
  let hot = -Infinity;
  let life = 0;
  for (const j of r.state.joints) {
    if (Number.isFinite(j.tempWinding) && j.tempWinding > hot) hot = j.tempWinding;
    if (Number.isFinite(j.gearLifeUsed) && j.gearLifeUsed > life) life = j.gearLifeUsed;
  }
  return {
    winding: Number.isFinite(hot) ? hot : NaN,
    health: worstHealth(r) * 100,
    gearlife: life * 100,
    energy: Number.isFinite(r.state.energyKWh) ? r.state.energyKWh - energy0 : NaN,
  };
}
