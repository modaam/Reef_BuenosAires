/**
 * TEST ONLY. A small deterministic fake Engine / RobotSim that responds to the levers in a simple
 * way, so the operations layer can be tested without the physics core or asset files.
 * Not imported by production code.
 */
import type {
  LabSession,
  ComponentKind,
  ControllerEvent,
  CycleRecord,
  Engine,
  EnvState,
  FaultHypothesis,
  JointSpec,
  JointState,
  RobotGeometry,
  RobotHistory,
  RobotModelId,
  RobotSim,
  RobotSpec,
  RobotState,
  Series,
  SimClock,
  StopReason,
} from '../contract';
import { LAYOUT } from '../layout';
import { RingSeries } from '../ring';

const COMPS: ComponentKind[] = ['motor', 'gearbox', 'bearing', 'encoder', 'brake', 'cable'];

function spec(model: RobotModelId): RobotSpec {
  const ur = model === 'ur10e';
  const labels = ur ? ['Base', 'Shoulder', 'Elbow', 'Wrist 1', 'Wrist 2', 'Wrist 3'] : ['Axis 1', 'Axis 2', 'Axis 3', 'Axis 4', 'Axis 5', 'Axis 6'];
  const joints: JointSpec[] = labels.map((label, index) => ({
    index,
    label,
    tag: `J${index + 1}`,
    maxSpeed: 2,
    maxTorque: ur ? [330, 330, 150, 54, 54, 54][index] : [9000, 12000, 7000, 1324, 1324, 650][index],
    ratedTorque: 100,
    gearType: ur ? 'strain-wave' : 'rv',
    gearRatio: ur ? 101 : 180,
    ratedCurrent: ur ? 3 : 15,
    peakCurrent: ur ? 12 : 60,
    tempWarnC: ur ? 80 : 120,
    tempStopC: ur ? 85 : 140,
    components: index === 0 ? [...COMPS, 'mount'] : index === 1 && !ur ? [...COMPS, 'balancer'] : [...COMPS],
  }));
  return {
    model,
    brand: ur ? 'Universal Robots' : 'ABB',
    displayName: ur ? 'UR10e' : 'IRB 6700-235/2.65',
    controller: ur ? 'e-Series Control Box' : 'IRC5',
    payloadKg: ur ? 12.5 : 235,
    reachM: ur ? 1.3 : 2.65,
    massKg: ur ? 33.5 : 1300,
    repeatabilityMm: 0.05,
    supply: ur ? { phases: 1, nominalV: 230, tolPlusPct: 15, tolMinusPct: 60, frequencyHz: 50 } : { phases: 3, nominalV: 400, tolPlusPct: 10, tolMinusPct: 15, frequencyHz: 50 },
    busNominalV: ur ? 48 : 560,
    typicalPowerW: ur ? 350 : 2900,
    ambientMinC: ur ? 0 : 5,
    ambientMaxC: 50,
    designLifeHours: 40000,
    priceNew: ur ? 35736 : 95000,
    joints,
  };
}

class StubHistory implements RobotHistory {
  private s = new RingSeries(4);
  fast(): Series {
    return this.s;
  }
  slow(): Series {
    return this.s;
  }
}

/** Deterministic pseudo-random numbers (mulberry32). */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class FakeRobot implements RobotSim {
  readonly id: string;
  readonly name: string;
  readonly model: RobotModelId;
  readonly lineId: string;
  readonly spec: RobotSpec;
  readonly geometry = {} as RobotGeometry;
  readonly base: { pos: [number, number, number]; yaw: number };
  readonly state: RobotState;
  readonly env: EnvState;
  readonly history = new StubHistory();
  lastCycle: CycleRecord | null = null;

  /** Every lever call, for assertions. */
  readonly calls: string[] = [];
  readonly rates = new Map<string, number>();
  readonly cooling = [1, 1, 1, 1, 1, 1, 1];
  readonly lube = [1, 1, 1, 1, 1, 1];
  readonly calib = [0, 0, 0, 0, 0, 0];
  readonly brakeMode: ('drag' | 'slip')[] = ['drag', 'drag', 'drag', 'drag', 'drag', 'drag'];
  readonly seized = [false, false, false, false, false, false];
  speed = 1;
  pause = 0;
  /** Gain error of the healthy twin against the plant (structural mismatch), e.g. 0.06 = 6 %. */
  mismatch = 0;
  readonly amp: number[];
  readonly n = 200;
  cycleS: number;
  private phase = 0;
  private cycleIdx = 0;
  private readonly planned: number;
  constructor(
    id: string,
    model: RobotModelId,
    lineId: string,
    private readonly emit: (e: ControllerEvent) => void,
    private readonly clock: SimClock,
    cycleS: number,
  ) {
    this.id = id;
    this.model = model;
    this.lineId = lineId;
    this.name = `${id} · Line ${lineId}`;
    this.spec = spec(model);
    this.cycleS = cycleS;
    this.planned = cycleS;
    const cell = LAYOUT.cells.find((c) => c.robotId === id);
    this.base = { pos: cell ? [...cell.base.pos] : [0, 0, 0], yaw: 0 };
    this.env = { ...LAYOUT.environment };
    this.amp = model === 'ur10e' ? [2.5, 3, 2, 1, 1, 0.6] : [12, 15, 10, 4, 4, 2];
    const payload = cell ? cell.payloadKg + cell.toolKg : 5;
    const joints: JointState[] = this.spec.joints.map((js) => ({
      q: 0,
      qTarget: 0,
      qd: 0,
      followErr: 0,
      torque: 0,
      torqueExpected: 0,
      current: 0,
      currentExpected: 0,
      voltage: 0,
      tempWinding: 43,
      tempHousing: 35,
      tempExpected: 43,
      friction: 10,
      frictionExpected: 10,
      backlashArcmin: 0.6,
      backlashExpectedArcmin: 0.6,
      vibrationMmS: 0.5,
      vibrationExpectedMmS: 0.5,
      loadFactor: 0.5,
      damage: Object.fromEntries(js.components.map((c) => [c, 0])),
      gearLifeUsed: 0.1,
      gearLifeHours: 40000,
      gearLifeHoursExpected: 40000,
    }));
    this.state = {
      mode: 'running',
      stopReason: null,
      stopJoint: -1,
      joints,
      task: { program: 'test', phase: 'transfer', progress: 0, holding: false, slot: 0, cycles: 0 },
      speedScale: 1,
      supplyV: this.spec.supply.nominalV,
      busV: this.spec.busNominalV,
      powerW: this.spec.typicalPowerW,
      powerExpectedW: this.spec.typicalPowerW,
      energyKWh: 0,
      operatingHours: 12000,
      cycleTimeS: cycleS,
      cycleTimeNominalS: cycleS,
      cycleEnergyWh: (this.spec.typicalPowerW * cycleS) / 3600,
      cycleEnergyExpectedWh: (this.spec.typicalPowerW * cycleS) / 3600,
      tcp: [0.5, 0, 0.5],
      tcpErrorMm: 0.03,
      payloadConfiguredKg: payload,
      payloadActualKg: payload,
      controllerTempC: 31,
      recentStops: 0,
    };
  }

  dmg(j: number, c: ComponentKind): number {
    return this.state.joints[j]?.damage[c] ?? 0;
  }

  /** Fault signature of one component at damage d, sample k. */
  private sig(j: number, c: ComponentKind, d: number, k: number, e: number): number {
    if (d <= 0) return 0;
    const A = this.amp[j];
    const w = (2 * Math.PI * k) / this.n;
    const s = Math.cos(w + j) >= 0 ? 1 : -1;
    switch (c) {
      case 'motor':
        return 0.35 * d * e;
      case 'gearbox':
        return A * (0.3 * d * s + 0.12 * d * Math.sin(23 * w));
      case 'bearing':
        return A * 0.25 * d * Math.sin(61 * w + j) * (0.5 + Math.abs(Math.cos(w + j)));
      case 'brake':
        return this.brakeMode[j] === 'drag' ? A * 0.4 * d * s : A * 0.04 * d * s;
      case 'encoder':
        return k % 17 === 0 ? A * 0.6 * d * (k % 34 === 0 ? 1 : -1) : 0;
      case 'cable':
        return k % 40 < 4 ? -0.8 * d * e : 0;
      case 'balancer':
        return j === 1 ? A * 0.5 * d * Math.cos(w) : 0;
      case 'mount':
        return j === 0 ? A * 0.3 * d * Math.sin(3 * w) : 0;
    }
  }

  private expected(j: number, k: number): number {
    const A = this.amp[j];
    const w = (2 * Math.PI * k) / this.n;
    return A * (0.6 * Math.sin(w + j) + 0.3 * Math.sin(2 * w + 0.5 * j) + 0.2);
  }

  private recordCycle(): void {
    this.cycleIdx++;
    const rand = rng(1000 + this.cycleIdx * 7 + this.id.charCodeAt(1));
    const n = this.n;
    const mk = () => Array.from({ length: 6 }, () => new Float32Array(n));
    const rec: CycleRecord = { cycle: this.cycleIdx, dt: this.cycleS / n, n, qTarget: mk(), current: mk(), currentExpected: mk(), followErr: mk() };
    const rated = this.spec.payloadKg;
    const payErr = (this.state.payloadActualKg - this.state.payloadConfiguredKg) / rated;
    for (let j = 0; j < 6; j++) {
      const A = this.amp[j];
      const comps = this.spec.joints[j].components;
      for (let k = 0; k < n; k++) {
        const e = this.expected(j, k);
        const w = (2 * Math.PI * k) / n;
        const s = Math.cos(w + j) >= 0 ? 1 : -1;
        let m = e * (1 + this.mismatch);
        for (const c of comps) m += this.sig(j, c, this.dmg(j, c), k, e);
        m += A * 0.25 * (1 - this.lube[j]) * s;
        if (j === 1 || j === 2) m += A * 0.3 * payErr * Math.cos(w + 0.3);
        m += A * 0.01 * (rand() - 0.5) * 2;
        rec.currentExpected[j][k] = e;
        rec.current[j][k] = m;
        rec.qTarget[j][k] = Math.sin(w + j);
        rec.followErr[j][k] = 1e-4 * Math.sin(3 * w) + (this.dmg(j, 'encoder') > 0 && k % 17 === 0 ? 0.004 * this.dmg(j, 'encoder') : 0);
      }
    }
    this.lastCycle = rec;
    this.state.task.cycles = this.cycleIdx;
  }

  /** One reused output buffer, as a performance-minded twin might do. */
  private synthBuf = new Float32Array(0);

  synthesizeCurrent(h: FaultHypothesis): Float32Array | null {
    const rec = this.lastCycle;
    if (!rec) return null;
    if (this.synthBuf.length !== rec.n) this.synthBuf = new Float32Array(rec.n);
    const out = this.synthBuf;
    for (let k = 0; k < rec.n; k++) {
      const e = rec.currentExpected[h.joint][k];
      out[k] = e + this.sig(h.joint, h.component, h.damage, k, e);
    }
    return out;
  }

  private stopWith(reason: StopReason, joint = -1, mode: RobotState['mode'] = 'protective_stop', value?: number, limit?: number): void {
    if (this.state.mode === mode && this.state.stopReason === reason) return;
    this.state.mode = mode;
    this.state.stopReason = reason;
    this.state.stopJoint = joint;
    this.emit({ simHours: this.clock.simHours, realS: this.clock.realS, robotId: this.id, kind: 'stop', reason, joint, value, limit, unit: value !== undefined ? 'V' : undefined });
  }

  step(dt: number, simDtH: number): void {
    const st = this.state;
    const env = this.env;
    const three = this.spec.supply.phases === 3;
    if (st.mode !== 'maintenance') {
      if (!env.powerOn) this.stopWith('power_loss', -1, 'powered_off');
      else if (three && env.phaseLoss) this.stopWith('phase_loss');
      else if (three && env.supplyVoltagePu < 0.85) this.stopWith('undervoltage', -1, 'protective_stop', env.supplyVoltagePu * 560 * 1.35 / 1.35, 0.85 * 560);
    }
    const running = st.mode === 'running' || st.mode === 'reduced';
    for (const [key, r] of this.rates) {
      if (r <= 0) continue;
      const [j, c] = key.split(':');
      const js = st.joints[Number(j)];
      js.damage[c as ComponentKind] = Math.min(1, (js.damage[c as ComponentKind] ?? 0) + r * simDtH);
    }
    for (let j = 0; j < 6; j++) {
      const js = st.joints[j];
      const g = this.dmg(j, 'gearbox');
      const drag = this.brakeMode[j] === 'drag' ? this.dmg(j, 'brake') : 0;
      js.frictionExpected = 10;
      js.friction = 10 * (1 + 0.6 * g + 0.8 * drag + 0.4 * (1 - this.lube[j]) + 0.1 * this.dmg(j, 'bearing'));
      js.backlashArcmin = 0.6 + 4 * g;
      js.vibrationMmS = 0.5 + 0.8 * g + 4 * this.dmg(j, 'bearing') + 0.5 * (env.floorVibrationMmS - 0.2) + 3 * this.dmg(0, 'mount');
      js.tempExpected = env.ambientC + 20;
      js.tempWinding = js.tempExpected + (running ? 30 * (1 - this.cooling[j]) + 10 * this.dmg(j, 'motor') + 6 * drag : 0);
      js.loadFactor = 0.5 * (1 + (j === 1 ? 0.4 * this.dmg(1, 'balancer') : 0));
    }
    st.controllerTempC = env.ambientC + 8 + 25 * (1 - this.cooling[6]);
    st.tcpErrorMm = 0.03 + this.calib.reduce((a, x) => a + Math.abs(x), 0) * this.spec.reachM * 1000 + this.dmg(0, 'mount');
    st.supplyV = env.powerOn ? this.spec.supply.nominalV * env.supplyVoltagePu : 0;
    st.busV = env.powerOn ? this.spec.busNominalV * Math.min(1, env.supplyVoltagePu) : 0;
    st.speedScale = this.speed;
    if (running) {
      st.operatingHours += simDtH;
      this.cycleS = this.planned / Math.max(0.1, this.speed) + this.pause;
      st.cycleTimeS = this.cycleS;
      let extra = 0;
      for (let j = 0; j < 6; j++) extra += 0.15 * this.dmg(j, 'gearbox') + 0.3 * (this.brakeMode[j] === 'drag' ? this.dmg(j, 'brake') : 0);
      st.cycleEnergyWh = st.cycleEnergyExpectedWh * (1 + extra);
      st.powerW = this.spec.typicalPowerW * (1 + extra);
      st.powerExpectedW = this.spec.typicalPowerW;
      this.phase += (dt * this.speed) / this.cycleS;
      while (this.phase >= 1) {
        this.phase -= 1;
        this.recordCycle();
      }
      st.task.progress = this.phase;
    } else {
      st.powerW = this.spec.typicalPowerW * 0.1;
      st.powerExpectedW = st.powerW;
    }
  }

  /* levers */
  setDamage(joint: number, component: ComponentKind, damage: number) {
    this.calls.push(`setDamage:${joint}:${component}:${damage.toFixed(3)}`);
    const js = this.state.joints[joint];
    if (js) js.damage[component] = Math.max(0, Math.min(1, damage));
  }
  setDamageRate(joint: number, component: ComponentKind, perSimHour: number) {
    this.calls.push(`setDamageRate:${joint}:${component}`);
    this.rates.set(`${joint}:${component}`, perSimHour);
  }
  setBrakeFailureMode(joint: number, mode: 'drag' | 'slip') {
    this.calls.push(`setBrakeFailureMode:${joint}:${mode}`);
    this.brakeMode[joint] = mode;
  }
  setCooling(joint: number, factor: number) {
    this.calls.push(`setCooling:${joint}:${factor.toFixed(3)}`);
    this.cooling[joint < 0 ? 6 : joint] = factor;
  }
  setLubrication(joint: number, quality: number) {
    this.calls.push(`setLubrication:${joint}`);
    this.lube[joint] = quality;
  }
  setCalibrationOffset(joint: number, offsetRad: number) {
    this.calls.push(`setCalibrationOffset:${joint}`);
    this.calib[joint] = offsetRad;
  }
  setPayload(actualKg: number, configuredKg?: number) {
    this.calls.push(`setPayload`);
    this.state.payloadActualKg = actualKg;
    if (configuredKg !== undefined) this.state.payloadConfiguredKg = configuredKg;
  }
  setSpeedOverride(factor: number) {
    this.calls.push(`setSpeedOverride:${factor.toFixed(2)}`);
    this.speed = factor;
  }
  setCyclePause(seconds: number) {
    this.calls.push(`setCyclePause`);
    this.pause = seconds;
  }
  triggerCollision(impulseNs: number) {
    this.calls.push(`triggerCollision:${impulseNs.toFixed(0)}`);
    if (impulseNs > 10) this.stopWith('collision', 2);
  }
  seizeJoint(joint: number) {
    this.calls.push(`seizeJoint:${joint}`);
    this.seized[joint] = true;
    this.stopWith('joint_seized', joint, 'fault');
  }
  reset(): boolean {
    this.calls.push('reset');
    const st = this.state;
    if (st.mode === 'running' || st.mode === 'reduced') return true;
    if (st.mode === 'maintenance') return false;
    if (this.seized.some(Boolean)) return false;
    const env = this.env;
    if (!env.powerOn) return false;
    if (this.spec.supply.phases === 3 && (env.supplyVoltagePu < 0.85 || env.phaseLoss)) return false;
    st.mode = 'running';
    st.stopReason = null;
    st.stopJoint = -1;
    return true;
  }
  stop(reason: StopReason) {
    this.stopWith(reason);
  }
  beginMaintenance() {
    this.calls.push('beginMaintenance');
    this.state.mode = 'maintenance';
  }
  endMaintenance() {
    this.calls.push('endMaintenance');
    if (this.state.mode === 'maintenance') {
      this.state.mode = this.seized.some(Boolean) ? 'fault' : 'running';
      this.state.stopReason = this.seized.some(Boolean) ? 'joint_seized' : null;
    }
  }
  replaceComponent(joint: number, component: ComponentKind) {
    this.calls.push(`replaceComponent:${joint}:${component}`);
    const js = this.state.joints[joint];
    if (js) js.damage[component] = 0;
    this.rates.delete(`${joint}:${component}`);
    if (component === 'gearbox') this.seized[joint] = false;
  }
}

export interface FakeEngine extends Engine {
  readonly robots: FakeRobot[];
  getRobot(id: string): FakeRobot | undefined;
  readonly lab: (LabSession & { test: FakeRobot; baseline: FakeRobot }) | null;
  emit(e: ControllerEvent): void;
}

/** Fake plant. `ids` limits the robots (default: all eight cells from the layout). */
export function createFakeEngine(opts: { ids?: string[]; cycleS?: number; timeScale?: number } = {}): FakeEngine {
  const clock: SimClock = { realS: 0, simHours: 0, timeScale: opts.timeScale ?? 60, paused: false };
  const listeners = new Set<(e: ControllerEvent) => void>();
  const emit = (e: ControllerEvent) => listeners.forEach((l) => l(e));
  const cells = LAYOUT.cells.filter((c) => !opts.ids || opts.ids.includes(c.robotId));
  const robots = cells.map((c) => new FakeRobot(c.robotId, c.model, c.lineId, emit, clock, opts.cycleS ?? 4));
  let lab: (LabSession & { test: FakeRobot; baseline: FakeRobot }) | null = null;
  const makeLab = (src: FakeRobot) => {
    const mk = (kind: string) => new FakeRobot(`LAB:${src.id}:${kind}`, src.model, src.lineId, emit, clock, opts.cycleS ?? 4);
    const session = {
      sourceRobotId: src.id,
      test: mk('test'),
      baseline: mk('base'),
      simHours: 0,
      fastForward(h: number) {
        session.simHours += h;
      },
      resetTest() {},
      resync() {},
    };
    return session;
  };
  return {
    ready: true,
    robots,
    clock,
    get lab() {
      return lab;
    },
    openLab(sourceRobotId: string) {
      const src = robots.find((r) => r.id === sourceRobotId);
      if (!src) throw new Error(`unknown robot ${sourceRobotId}`);
      lab = makeLab(src);
      return lab;
    },
    closeLab() {
      lab = null;
    },
    getRobot: (id) => robots.find((r) => r.id === id) ?? (lab && (lab.test.id === id ? lab.test : lab.baseline.id === id ? lab.baseline : undefined)) ?? undefined,
    step(dt) {
      if (clock.paused) return;
      clock.realS += dt;
      const simDtH = (dt * clock.timeScale) / 3600;
      clock.simHours += simDtH;
      for (const r of robots) r.step(dt, simDtH);
      if (lab) {
        lab.test.step(dt, simDtH);
        lab.baseline.step(dt, simDtH);
      }
    },
    setTimeScale(x) {
      clock.timeScale = x;
    },
    setPaused(p) {
      clock.paused = p;
    },
    onEvent(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    dispose() {},
    emit,
  };
}

/** Step engine + ops together for `seconds` of real time. */
export function run(engine: Engine, ops: { update(dt: number): void }, seconds: number, dt = 0.1): void {
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i++) {
    engine.step(dt);
    ops.update(dt);
  }
}
