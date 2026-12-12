/**
 * Test Lab variables: what each slider is, its range, the lever it drives on the test copy, and the
 * store that holds the values. Values live outside React; each slider row subscribes to its own key,
 * and lever writes are coalesced into one flush per animation frame.
 *
 * Every range and hint follows handoff/core.md (what the physics actually responds to).
 */
import type { ComponentKind, LabSession, RobotModelId, RobotSim, RobotSpec } from '../../../sim/contract';
import { cellOf } from '../../../sim/layout';

export type Val = number | boolean | string;

/* ── Keys ──────────────────────────────────────────────────────────────────── */

export const K = {
  payload: 'payload',
  payloadKnown: 'payloadKnown',
  speed: 'speed',
  pause: 'pause',
  supply: 'supply',
  unbalance: 'unbalance',
  phaseLoss: 'phaseLoss',
  powerOn: 'powerOn',
  ambient: 'ambient',
  dust: 'dust',
  floorVib: 'floorVib',
  cabCooling: 'cabCooling',
  cooling: (j: number) => `cooling.${j}`,
  lube: (j: number) => `lube.${j}`,
  wear: (j: number, c: ComponentKind) => `wear.${j}.${c}`,
  brake: (j: number) => `brake.${j}`,
  calib: (j: number) => `calib.${j}`,
} as const;

/** Wear kinds shown per joint, in this order. `mount` and `balancer` are robot-level (see ROBOT_WEAR). */
export const JOINT_WEAR: ComponentKind[] = ['gearbox', 'bearing', 'motor', 'encoder', 'brake', 'cable'];
export const ROBOT_WEAR: { c: ComponentKind; joint: number }[] = [
  { c: 'mount', joint: 0 },
  { c: 'balancer', joint: 1 },
];

/* ── Definitions ───────────────────────────────────────────────────────────── */

export interface RangeDef {
  kind: 'range';
  key: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  dp: number;
  hint: string;
}
export interface ChoiceDef {
  kind: 'choice';
  key: string;
  label: string;
  options: { value: string | boolean; label: string }[];
  hint: string;
}
export interface SwitchDef {
  kind: 'switch';
  key: string;
  label: string;
  hint: string;
  /** "On" is the abnormal state (phase lost): drawn in orange. */
  onIsFault?: boolean;
}
export type VarDef = RangeDef | ChoiceDef | SwitchDef;

const WEAR_LABEL: Record<ComponentKind, string> = {
  gearbox: 'Gearbox wear',
  bearing: 'Bearing damage',
  motor: 'Motor winding ageing',
  encoder: 'Encoder faults',
  brake: 'Brake wear',
  cable: 'Cable damage',
  mount: 'Base bolts loosened',
  balancer: 'Balancer force lost',
};
const WEAR_HINT: Record<ComponentKind, string> = {
  gearbox: 'Friction, play and gear ripple grow.',
  bearing: 'Vibration; near 100 % the joint seizes.',
  motor: 'More current and heat for the same torque.',
  encoder: 'Position jumps; bursts stop the robot.',
  brake: 'Set how it fails below: drags or slips.',
  cable: 'Short dropouts of power or signal.',
  mount: 'The base rocks: vibration and tool error.',
  balancer: 'Axis 2 carries more of the arm weight.',
};

export interface LabModel {
  model: RobotModelId;
  spec: RobotSpec;
  abb: boolean;
  defs: Map<string, VarDef>;
  /** Payload the controller is set to at the start (kept while "controller knows" is off). */
  configuredKg: number;
}

export function buildModel(spec: RobotSpec): LabModel {
  const abb = spec.model === 'irb6700';
  const defs = new Map<string, VarDef>();
  const add = (d: VarDef) => defs.set(d.key, d);
  const payMax = abb ? Math.round((spec.payloadKg * 1.5) / 10) * 10 : Math.round(spec.payloadKg * 1.5);
  add({
    kind: 'range',
    key: K.payload,
    label: 'Payload',
    unit: 'kg',
    min: 0,
    max: payMax,
    step: abb ? 1 : 0.1,
    dp: abb ? 0 : 1,
    hint: `Tool and part. Rated ${spec.payloadKg} kg: more load, more torque and heat.`,
  });
  add({
    kind: 'choice',
    key: K.payloadKnown,
    label: 'Controller payload setting',
    options: [
      { value: true, label: 'Follows the payload' },
      { value: false, label: 'Left as it was' },
    ],
    hint: 'A setting far from the real load makes the controller stop.',
  });
  add({
    kind: 'range',
    key: K.speed,
    label: 'Speed',
    unit: '%',
    min: 10,
    max: 120,
    step: 1,
    dp: 0,
    hint: 'Faster cycles cost heat, energy and gear life.',
  });
  add({
    kind: 'range',
    key: K.pause,
    label: 'Pause between cycles',
    unit: 's',
    min: 0,
    max: 30,
    step: 0.5,
    dp: 1,
    hint: 'Wait at each cycle start: motors cool, output drops.',
  });
  add({
    kind: 'range',
    key: K.supply,
    label: 'Supply voltage',
    unit: '%',
    min: abb ? 60 : 35,
    max: abb ? 130 : 125,
    step: 1,
    dp: 0,
    hint: abb
      ? 'IRC5 accepts −15 % to +10 %. Lower, it slows, then stops.'
      : 'Its 48 V supply holds from 90 to 264 V (39–115 %).',
  });
  if (abb) {
    add({
      kind: 'range',
      key: K.unbalance,
      label: 'Phase unbalance',
      unit: '%',
      min: 0,
      max: 6,
      step: 0.1,
      dp: 1,
      hint: 'Uneven phases make the motors run hotter.',
    });
    add({ kind: 'switch', key: K.phaseLoss, label: 'Phase lost', hint: 'One phase missing: the drive trips at once.', onIsFault: true });
  }
  add({
    kind: 'choice',
    key: K.powerOn,
    label: 'Mains power',
    options: [
      { value: true, label: 'On' },
      { value: false, label: 'Off' },
    ],
    hint: 'Cut the mains, then bring it back.',
  });
  add({
    kind: 'range',
    key: K.ambient,
    label: 'Room temperature',
    unit: '°C',
    min: -10,
    max: 60,
    step: 0.5,
    dp: 1,
    hint: abb
      ? 'Rated 5–50 °C. Cold stiffens the grease.'
      : 'Rated 0–50 °C. Above 35 °C it slows down.',
  });
  add({ kind: 'range', key: K.dust, label: 'Dust in the air', unit: '%', min: 0, max: 100, step: 1, dp: 0, hint: 'Clogs motor cooling, wears the bearings.' });
  add({
    kind: 'range',
    key: K.floorVib,
    label: 'Floor vibration',
    unit: 'mm/s',
    min: 0,
    max: 10,
    step: 0.1,
    dp: 1,
    hint: 'From presses nearby: shakes the tool point.',
  });
  add({
    kind: 'range',
    key: K.cabCooling,
    label: 'Cabinet cooling',
    unit: '%',
    min: 5,
    max: 100,
    step: 1,
    dp: 0,
    hint: `Fan and filters of the ${spec.controller}.`,
  });
  for (const { c, joint } of ROBOT_WEAR) {
    if (!spec.joints[joint]?.components.includes(c)) continue;
    add({ kind: 'range', key: K.wear(joint, c), label: WEAR_LABEL[c], unit: '%', min: 0, max: 100, step: 1, dp: 0, hint: WEAR_HINT[c] });
  }
  for (let j = 0; j < spec.joints.length; j++) {
    add({
      kind: 'range',
      key: K.cooling(j),
      label: 'Motor cooling',
      unit: '%',
      min: 5,
      max: 100,
      step: 1,
      dp: 0,
      hint: 'Blocked fins or a dead fan trap the heat.',
    });
    add({ kind: 'range', key: K.lube(j), label: 'Lubricant condition', unit: '%', min: 0, max: 100, step: 1, dp: 0, hint: 'Old grease: more friction, faster gear wear.' });
    for (const c of JOINT_WEAR) {
      if (!spec.joints[j].components.includes(c)) continue;
      add({ kind: 'range', key: K.wear(j, c), label: WEAR_LABEL[c], unit: '%', min: 0, max: 100, step: 1, dp: 0, hint: WEAR_HINT[c] });
    }
    add({
      kind: 'choice',
      key: K.brake(j),
      label: 'Brake failure mode',
      options: [
        { value: 'drag', label: 'Drags' },
        { value: 'slip', label: 'Slips' },
      ],
      hint: 'Drags while moving, or no longer holds the arm.',
    });
    add({
      kind: 'range',
      key: K.calib(j),
      label: 'Calibration offset',
      unit: 'mrad',
      min: -5,
      max: 5,
      step: 0.05,
      dp: 2,
      hint: 'Tool point off the path, without any alarm.',
    });
  }
  return { model: spec.model, spec, abb, defs, configuredKg: spec.payloadKg };
}

/* ── Reading the present condition (the baseline = nominal) ────────────────── */

/**
 * Lever values the contract does not expose (cooling, lubricant, override, pause, calibration, brake mode)
 * are read from the physics object when it carries them, else assumed healthy. See handoff/lab.md.
 */
function hidden(r: RobotSim, name: string, i?: number): number | undefined {
  const v = (r as unknown as Record<string, unknown>)[name];
  if (i === undefined) return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
  if (v && typeof v === 'object' && typeof (v as ArrayLike<number>).length === 'number') {
    const x = (v as ArrayLike<number>)[i];
    return typeof x === 'number' && Number.isFinite(x) ? x : undefined;
  }
  return undefined;
}

const fin = (v: number, d: number) => (Number.isFinite(v) ? v : d);

export function readCondition(m: LabModel, r: RobotSim, sourceId: string): Map<string, Val> {
  const out = new Map<string, Val>();
  const clampTo = (key: string, v: number) => {
    const d = m.defs.get(key);
    if (!d || d.kind !== 'range') return v;
    return Math.max(d.min, Math.min(d.max, v));
  };
  const setN = (key: string, v: number) => {
    if (m.defs.has(key)) out.set(key, clampTo(key, v));
  };
  const cell = cellOf(sourceId);
  const fullLoad = cell ? cell.payloadKg + cell.toolKg : m.spec.payloadKg * 0.6;
  const actual = fin(r.state.payloadActualKg, fullLoad) || fullLoad;
  const configured = fin(r.state.payloadConfiguredKg, actual) || actual;
  m.configuredKg = configured;
  setN(K.payload, actual);
  out.set(K.payloadKnown, Math.abs(configured - actual) < Math.max(0.05, actual * 0.01));
  setN(K.speed, (hidden(r, 'override') ?? 1) * 100);
  setN(K.pause, hidden(r, 'cyclePause') ?? 0);
  setN(K.supply, fin(r.env.supplyVoltagePu, 1) * 100);
  setN(K.unbalance, fin(r.env.phaseUnbalancePct, 0));
  if (m.defs.has(K.phaseLoss)) out.set(K.phaseLoss, !!r.env.phaseLoss);
  out.set(K.powerOn, r.env.powerOn !== false);
  setN(K.ambient, fin(r.env.ambientC, 23));
  setN(K.dust, fin(r.env.dust, 0) * 100);
  setN(K.floorVib, fin(r.env.floorVibrationMmS, 0));
  setN(K.cabCooling, (hidden(r, 'cabCooling') ?? 1) * 100);
  for (let j = 0; j < m.spec.joints.length; j++) {
    setN(K.cooling(j), (hidden(r, 'cooling', j) ?? 1) * 100);
    setN(K.lube(j), (hidden(r, 'lube', j) ?? 1) * 100);
    setN(K.calib(j), (hidden(r, 'calib', j) ?? 0) * 1000);
    out.set(K.brake(j), (hidden(r, 'slipMode', j) ?? 0) > 0 ? 'slip' : 'drag');
    const dmg = r.state.joints[j]?.damage ?? {};
    for (const c of m.spec.joints[j].components) setN(K.wear(j, c), fin(dmg[c] ?? 0, 0) * 100);
  }
  return out;
}

/* ── Applying a value to the test copy ─────────────────────────────────────── */

const n = (v: Val | undefined, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

export function applyKey(m: LabModel, lab: LabSession, key: string, get: (k: string) => Val | undefined): void {
  const t = lab.test;
  const v = get(key);
  switch (key) {
    case K.payload:
    case K.payloadKnown: {
      const actual = Math.max(0, n(get(K.payload), m.configuredKg));
      t.setPayload(actual, get(K.payloadKnown) === false ? m.configuredKg : actual);
      return;
    }
    case K.speed:
      t.setSpeedOverride(Math.max(0.1, Math.min(1.2, n(v, 100) / 100)));
      return;
    case K.pause:
      t.setCyclePause(Math.max(0, n(v, 0)));
      return;
    case K.supply:
      t.env.supplyVoltagePu = Math.max(0, n(v, 100) / 100);
      return;
    case K.unbalance:
      t.env.phaseUnbalancePct = Math.max(0, n(v, 0));
      return;
    case K.phaseLoss:
      t.env.phaseLoss = v === true;
      return;
    case K.powerOn:
      t.env.powerOn = v !== false;
      return;
    case K.ambient:
      t.env.ambientC = n(v, 23);
      return;
    case K.dust:
      t.env.dust = Math.max(0, Math.min(1, n(v, 0) / 100));
      return;
    case K.floorVib:
      t.env.floorVibrationMmS = Math.max(0, n(v, 0));
      return;
    case K.cabCooling:
      t.setCooling(-1, Math.max(0.05, n(v, 100) / 100));
      return;
  }
  const [kind, js, comp] = key.split('.');
  const j = Number(js);
  if (!Number.isInteger(j) || j < 0 || j > 5) return;
  switch (kind) {
    case 'cooling':
      t.setCooling(j, Math.max(0.05, n(v, 100) / 100));
      return;
    case 'lube':
      t.setLubrication(j, Math.max(0, Math.min(1, n(v, 100) / 100)));
      return;
    case 'wear':
      t.setDamage(j, comp as ComponentKind, Math.max(0, Math.min(1, n(v, 0) / 100)));
      return;
    case 'brake':
      t.setBrakeFailureMode(j, v === 'slip' ? 'slip' : 'drag');
      return;
    case 'calib':
      t.setCalibrationOffset(j, n(v, 0) / 1000);
      return;
  }
}

/* ── Store ─────────────────────────────────────────────────────────────────── */

const same = (a: Val | undefined, b: Val | undefined) =>
  typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-9 : a === b;

export class LabStore {
  private vals = new Map<string, Val>();
  private nom = new Map<string, Val>();
  private subs = new Map<string, Set<() => void>>();
  private anySubs = new Set<() => void>();
  private dirty = new Set<string>();
  private raf = 0;
  /** Test-copy cycle count at the last change (per-cycle results are stale until the next cycle ends). */
  changedAtCycle = -1;
  /** Bumped on every change, for cheap change detection. */
  version = 0;

  constructor(
    readonly m: LabModel,
    private session: () => LabSession | null,
  ) {}

  load(nominal: Map<string, Val>): void {
    this.dirty.clear();
    this.nom = new Map(nominal);
    this.vals = new Map(nominal);
    this.changedAtCycle = -1;
    this.version++;
    this.subs.forEach((set) => set.forEach((cb) => cb()));
    this.anySubs.forEach((cb) => cb());
  }

  has(k: string): boolean {
    return this.vals.has(k);
  }
  get(k: string): Val | undefined {
    return this.vals.get(k);
  }
  num(k: string, d = 0): number {
    return n(this.vals.get(k), d);
  }
  nominal(k: string): Val | undefined {
    return this.nom.get(k);
  }
  nominalNum(k: string, d = 0): number {
    return n(this.nom.get(k), d);
  }
  isChanged(k: string): boolean {
    return this.vals.has(k) && !same(this.vals.get(k), this.nom.get(k));
  }
  changedKeys(): string[] {
    const out: string[] = [];
    this.vals.forEach((_, k) => {
      if (this.isChanged(k)) out.push(k);
    });
    return out;
  }

  /** Set a value (clamped to its range) and schedule the lever write for the next frame. */
  set(k: string, v: Val): void {
    if (!this.vals.has(k)) return;
    const d = this.m.defs.get(k);
    if (typeof v === 'number') {
      if (!Number.isFinite(v)) return;
      if (d?.kind === 'range') v = Math.max(d.min, Math.min(d.max, v));
    }
    if (same(this.vals.get(k), v)) return;
    this.vals.set(k, v);
    this.version++;
    const s = this.session();
    if (s) this.changedAtCycle = s.test.state.task.cycles;
    this.dirty.add(k);
    if (!this.raf) this.raf = requestAnimationFrame(() => this.flush());
    this.subs.get(k)?.forEach((cb) => cb());
    this.anySubs.forEach((cb) => cb());
  }

  /** Write pending values to the test copy now. */
  flush(): void {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    const s = this.session();
    if (!s) {
      this.dirty.clear();
      return;
    }
    const get = (k: string) => this.vals.get(k);
    for (const k of this.dirty) {
      try {
        applyKey(this.m, s, k, get);
      } catch (err) {
        console.error('[reef lab] lever write failed', k, err);
      }
    }
    this.dirty.clear();
  }

  subscribe(k: string, cb: () => void): () => void {
    let set = this.subs.get(k);
    if (!set) this.subs.set(k, (set = new Set()));
    set.add(cb);
    return () => set!.delete(cb);
  }
  subscribeAny(cb: () => void): () => void {
    this.anySubs.add(cb);
    return () => this.anySubs.delete(cb);
  }
  dispose(): void {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.dirty.clear();
    this.subs.clear();
    this.anySubs.clear();
  }
}

/* ── Animated ramps (presets) ──────────────────────────────────────────────── */

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

export class Ramp {
  private raf = 0;
  private items = new Map<string, { from: number; to: number; ms: number }>();
  private t0 = 0;
  private done: (() => void) | null = null;

  constructor(private store: LabStore) {}

  get running(): boolean {
    return this.raf !== 0;
  }

  /**
   * Move every listed key to its target: numbers glide, switches and choices change at once.
   * Wear and lubricant glide slower: a sudden friction step would look like a collision to the controller.
   */
  start(targets: Map<string, Val>, ms = 900, onDone?: () => void): void {
    this.cancel();
    targets.forEach((to, k) => {
      const from = this.store.get(k);
      if (typeof to === 'number' && typeof from === 'number') {
        const slow = k.startsWith('wear.') || k.startsWith('lube.');
        if (Math.abs(to - from) > 1e-9) this.items.set(k, { from, to, ms: slow ? Math.max(ms, 3000) : ms });
      } else this.store.set(k, to);
    });
    this.t0 = performance.now();
    this.done = onDone ?? null;
    if (!this.items.size) {
      this.finish();
      return;
    }
    const tick = (now: number) => {
      let open = false;
      this.items.forEach((it, k) => {
        const x = Math.min(1, (now - this.t0) / it.ms);
        this.store.set(k, it.from + (it.to - it.from) * ease(x));
        if (x < 1) open = true;
      });
      if (open) this.raf = requestAnimationFrame(tick);
      else this.finish();
    };
    this.raf = requestAnimationFrame(tick);
  }

  /** The user grabbed this control: stop animating it. */
  release(k: string): void {
    this.items.delete(k);
  }

  cancel(): void {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.items.clear();
    this.done = null;
  }

  private finish() {
    this.raf = 0;
    const d = this.done;
    this.done = null;
    this.items.clear();
    d?.();
  }
}

/* ── Presets ───────────────────────────────────────────────────────────────── */

export interface PresetResult {
  targets: Map<string, Val>;
  /** Joint to select after the preset. */
  joint?: number;
  /** Also glide the 3D view to that joint. */
  focus?: boolean;
  view?: 'solid' | 'twin' | 'heat';
}

export interface PresetDef {
  id: string;
  label: string;
  hint: (m: LabModel) => string;
  build: (m: LabModel, store: LabStore, hot: number) => PresetResult;
}

/** Every changed key back to nominal, then the preset's own values on top. */
function fromNominal(store: LabStore, own: [string, Val][]): Map<string, Val> {
  const t = new Map<string, Val>();
  for (const k of store.changedKeys()) {
    const v = store.nominal(k);
    if (v !== undefined) t.set(k, v);
  }
  for (const [k, v] of own) if (store.has(k)) t.set(k, v);
  return t;
}

export const PRESETS: PresetDef[] = [
  {
    id: 'overload',
    label: 'Overload',
    hint: (m) => `${Math.round(m.spec.payloadKg * (m.abb ? 1.25 : 1.2))} kg on the tool, ${m.abb ? 25 : 20} % above the rating`,
    build: (m, s) => ({
      targets: fromNominal(s, [
        [K.payload, Math.round(m.spec.payloadKg * (m.abb ? 1.25 : 1.2) * 10) / 10],
        [K.payloadKnown, true],
      ]),
      joint: 2,
    }),
  },
  {
    id: 'brownout',
    label: 'Brownout',
    hint: (m) => (m.abb ? 'Mains sags to 85 % of 400 V' : 'Mains sags to 41 % of 230 V (94 V)'),
    build: (m, s) => ({ targets: fromNominal(s, [[K.supply, m.abb ? 85 : 41]]) }),
  },
  {
    id: 'heat',
    label: 'Heat wave',
    hint: () => 'Room at 45 °C, dusty air',
    build: (_m, s, hot) => ({
      targets: fromNominal(s, [
        [K.ambient, 45],
        [K.dust, 35],
      ]),
      joint: hot,
      view: 'heat',
    }),
  },
  {
    id: 'gearbox',
    label: 'Worn gearbox',
    // On the UR shoulder a gear past ≈ 65 % wear trips the collision detection, so it stops short of that.
    hint: (m) => `${m.spec.joints[1].label}: gear ${m.abb ? 70 : 60} % worn, old grease`,
    build: (m, s) => ({
      targets: fromNominal(s, [
        [K.wear(1, 'gearbox'), m.abb ? 70 : 60],
        [K.lube(1), m.abb ? 45 : 55],
      ]),
      joint: 1,
    }),
  },
  {
    id: 'cold',
    label: 'Cold start',
    hint: (m) => (m.abb ? 'Hall at 2 °C after a winter weekend' : 'Hall at −2 °C after a winter weekend'),
    build: (m, s) => ({ targets: fromNominal(s, [[K.ambient, m.abb ? 2 : -2]]) }),
  },
  {
    id: 'cooling',
    label: 'Blocked cooling',
    hint: () => 'Fins of the hottest motor clogged. Jump ahead to see the heat build.',
    build: (_m, s, hot) => ({ targets: fromNominal(s, [[K.cooling(hot), 12]]), joint: hot, view: 'heat' }),
  },
];
