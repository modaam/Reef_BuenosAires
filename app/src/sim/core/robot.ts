/**
 * One robot: MuJoCo plant ("real robot" with hidden faults) + MuJoCo twin (healthy, configured payload)
 * + controller (computed-torque feed-forward from the twin, PID feedback on the motor-side encoder,
 * torque / gear / voltage saturation, speed scaling, supervision and stops) + drive, bus, thermal, wear,
 * energy and accuracy models.
 *
 * Real time drives the motion (fixed 2 ms physics step); sim time (real × timeScale) drives heat, wear,
 * energy and hour counters, integrated per frame from cycle-averaged losses with exact exponential steps.
 */
import type {
  CellDef,
  ComponentKind,
  ControllerEvent,
  CycleRecord,
  EnvState,
  FaultHypothesis,
  JointState,
  RobotGeometry,
  RobotModelId,
  RobotSim,
  RobotSpec,
  RobotState,
  SimClock,
  StopReason,
  Vec3,
  WarningReason,
} from '../contract';
import { LAYOUT } from '../layout';
import type { JointPhysics, ProtectionLimits, RobotPhysics, ToolDef } from '../robots/params';
import { DUTY_FRACTION, PHYSICS, START_HOURS, TOOLS } from '../robots/params';
import { GEOMETRY, SPECS } from '../robots/specs';
import type { FrictionCoeffs, MountState } from './effects';
import {
  backlashArcmin,
  balancerTorque,
  balancerTorqueDamaged,
  bearingRipple,
  bearingRippleShape,
  frictionTempFactor,
  gearFatigueLife,
  gearLifeHours,
  gearLubeLife,
  gearRippleShape,
  mountCompliance,
  smoothSign,
  brakeDrag,
  brakeHolding,
  cableBend,
  cableDropDuty,
  cableDropProb,
  encoderGlitchProb,
  encoderNoise,
  frictionCoeffs,
  frictionTorque,
  gearCapacity,
  gearRipple,
  ktTempFactor,
  motorKtFactor,
  motorRFactor,
  mountStep,
  rTempFactor,
  vibration,
  wearDeflection,
} from './effects';
import { CoreHistory } from './history';
import { clamp, finite, hashString, Rng } from './math';
import type { Mj } from './mujoco';
import { MjInstance } from './mujoco';
import type { CycleVariant, Program, Segment } from './program';
import { solveIk } from './kinematics';
import { buildProgram, evalSegment, findSegment, makeMove, stretchForTorque } from './program';
import type { TwoNode } from './thermal';
import { stepOneNode, stepTwoNode } from './thermal';

export const DT = 0.002;
const NJ = 6;
const REC_N = 400;
const FAST_EVERY = 10; // 50 Hz

const CK: ComponentKind[] = ['motor', 'gearbox', 'bearing', 'encoder', 'brake', 'cable', 'balancer', 'mount'];
const NC = CK.length;
const C_MOTOR = 0;
const C_GEAR = 1;
const C_BEAR = 2;
const C_ENC = 3;
const C_BRAKE = 4;
const C_CABLE = 5;
const C_BAL = 6;
const C_MOUNT = 7;
const cIndex = (c: ComponentKind) => CK.indexOf(c);

/** Condition arrays copied by `copyConditionFrom`. */
const COND_ARRAYS = ['emaPw', 'emaPh', 'emaPwExp', 'emaPhExp', 'emaFric', 'emaFricExp', 'gearLife', 'lifeRate', 'loadFactor', 'meanW', 'meanWx', 'tAv', 'tAvx', 'lifeFat', 'lifeFatx', 'gearLifeH', 'gearLifeHx'] as const;
/** Motion / controller arrays copied by `copyDynamicsFrom`. */
const DYN_ARRAYS = [
  'integ', 'qRef', 'qdRef', 'qddRef', 'qRefCtl', 'vFric', 'qdRefCtl', 'vRaw', 'aRaw', 'locked', 'lockPos', 'sagStart', 'slipVel',
  'qMeas', 'qdMeas', 'tauRb', 'tauFF', 'tauCmd', 'tauMotor', 'current', 'torqueMeas', 'voltage', 'tauExp', 'curExp', 'fricAct',
  'fricExp', 'satTime', 'satFlag', 'satVolt', 'uVolt', 'glitchOff', 'glitchLeft', 'dropLeft', 'resSlow', 'colCount', 'resDwell',
  'fwTime', 'colF', 'lifeW', 'lifeWT', 'lifeT', 'lifeWx', 'lifeWTx', 'lifeTx', 'rmsAcc', 'dropAge', 'calibEff',
] as const;
/** Motion / controller scalars copied by `copyDynamicsFrom` (program objects are shared, so references are fine). */
const DYN_SCALARS = [
  'refMode', 'variant', 'segIdx', 'progT', 'pauseLeft', 'ctrlScale', 'ctrlTarget', 'voltScale', 's', 'sdot', 'move', 'moveT',
  'afterMove', 'holdingNow', 'servo', 'stopping', 'stopRate', 'braking', 'brakingT', 'frozen', 'afterStop', 'maint', 'payloadEst',
  'payloadEstAge', 'colT', 'colDur', 'busV', 'mainsV', 'pDc', 'pDcExp', 'pMains', 'pMainsExp', 'psuOk', 'busPeak', 'busAvg',
  'cycleStartReal', 'cycleEnergyJ', 'cycleEnergyExpJ', 'rmsT', 'tcpErrAcc', 'tcpErrN', 'tcpErrCycle', 'powerCycleAvg', 'recK',
  'recValid', 'brakeCheckH', 'tReal', 'stepCount', 'tcpErr', 'tcpDevHeld', 'slowAcc', 'cyclesFrac', 'watchdogCount', 'blankT',
] as const;
/** Controller arrays cleared by `restartProgram`. */
const RESET_ARRAYS = [
  'integ', 'qdRef', 'qddRef', 'vFric', 'qdRefCtl', 'locked', 'lockPos', 'slipVel', 'qdMeas', 'tauRb', 'tauFF', 'tauCmd', 'tauMotor',
  'current', 'torqueMeas', 'voltage', 'tauExp', 'curExp', 'fricAct', 'fricExp', 'satTime', 'satFlag', 'satVolt', 'uVolt',
  'glitchOff', 'glitchLeft', 'dropLeft', 'resSlow', 'colCount', 'resDwell', 'fwTime', 'lifeW', 'lifeWT', 'lifeT', 'lifeWx',
  'lifeWTx', 'lifeTx', 'rmsAcc',
] as const;

/** Running averages that `heal()` resets if they ever become non-finite. */
const HEAL_ARRAYS = ['emaPw', 'emaPh', 'emaPwExp', 'emaPhExp', 'emaFric', 'emaFricExp', 'lifeW', 'lifeWT', 'lifeT', 'lifeWx', 'lifeWTx', 'lifeTx', 'rmsAcc', 'gearLife', 'integ', 'resSlow', 'resDwell'] as const;

const ENV_DEFAULT = LAYOUT.environment;
/** Every environment field finite and in a sane range (written by scenarios and the UI). */
export function sanitizeEnv(e: EnvState): void {
  const f = (v: unknown, d: number, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) ? (v < lo ? lo : v > hi ? hi : v) : d);
  e.ambientC = f(e.ambientC, ENV_DEFAULT.ambientC, -40, 90);
  e.humidityPct = f(e.humidityPct, ENV_DEFAULT.humidityPct, 0, 100);
  e.dust = f(e.dust, ENV_DEFAULT.dust, 0, 1);
  e.floorVibrationMmS = f(e.floorVibrationMmS, ENV_DEFAULT.floorVibrationMmS, 0, 100);
  e.supplyVoltagePu = f(e.supplyVoltagePu, ENV_DEFAULT.supplyVoltagePu, 0, 2);
  e.phaseUnbalancePct = f(e.phaseUnbalancePct, ENV_DEFAULT.phaseUnbalancePct, 0, 20);
  if (typeof e.phaseLoss !== 'boolean') e.phaseLoss = !!e.phaseLoss;
  if (typeof e.powerOn !== 'boolean') e.powerOn = e.powerOn === undefined ? true : !!e.powerOn;
}

const REF_PROGRAM = 0;
const REF_MOVE = 1;

type AfterMove = 'resume' | 'service-hold' | 'program-start';
type MaintPhase = 'none' | 'stopping' | 'to-service' | 'hold' | 'returning';

/** Always hardware faults (need repair). encoder_fault / communication_loss are faults only when the part has failed. */
const FAULT_REASONS: StopReason[] = ['overcurrent', 'joint_seized', 'brake_fault', 'too_many_stops'];

/** Extra per-cycle arrays kept for the twin's synthesis (not part of the contract record). */
interface CycleExtra {
  qdRef: Float32Array[];
  tauExp: Float32Array[]; // twin expected joint torque (rigid body − balancer + nominal friction)
  ktTw: Float32Array[]; // twin torque constant at its winding temperature (current = τ / (N·kt))
  tempH: Float32Array[]; // measured housing (grease) temperature
  react0: Float32Array; // feed-forward torque of joints 0 / 1 (base reaction, mount model)
  react1: Float32Array;
}

/** Per joint, per cycle: hypothesis-independent terms of the synthesis (built once, reused by every call). */
interface SynthCache {
  cycle: number;
  kn: Float64Array; // 1 / (N·kt_twin)
  sgn: Float64Array; // smoothed sign of the commanded speed
  qd: Float64Array;
  absTau: Float64Array;
  tau: Float64Array;
  fcT: Float64Array; // healthy Coulomb at the measured grease temperature
  fvT: Float64Array; // healthy viscous at the measured grease temperature
  gearSin: Float64Array;
  bearSin: Float64Array;
  speedFrac: Float64Array;
  bal: Float64Array; // balancer torque (ABB axis 2)
  bend: Float64Array; // cable bend factor
  reactDD: Float64Array; // second derivative of the reaction torque (mount)
}

function f32rows(n: number): Float32Array[] {
  return Array.from({ length: NJ }, () => new Float32Array(n));
}

export interface RobotHooks {
  emit(e: ControllerEvent): void;
  clock: SimClock;
}

/** Present lever settings of a robot (read-only snapshot for the UI; not part of the shared contract). */
export interface RobotSettings {
  speedOverride: number;
  cyclePauseS: number;
  payloadActualKg: number;
  payloadConfiguredKg: number;
  cabinetCooling: number;
  joints: {
    cooling: number;
    lubrication: number;
    calibrationOffsetRad: number;
    brakeMode: 'drag' | 'slip';
    /** Damage growth rates set through `setDamageRate`, per sim hour (only non-zero entries). */
    damageRates: Partial<Record<ComponentKind, number>>;
  }[];
}

/** Construction options for copies (Test Lab). */
export interface RobotOptions {
  id?: string;
  name?: string;
  /** Reuse an already built program (read-only), e.g. the source robot's. */
  program?: Program;
  /** Noise seed (copies that must stay identical share it). */
  seed?: number;
}

export class CoreRobot implements RobotSim {
  readonly id: string;
  readonly name: string;
  readonly model: RobotModelId;
  readonly lineId: string;
  readonly spec: RobotSpec;
  readonly geometry: RobotGeometry;
  readonly base: { pos: Vec3; yaw: number };
  readonly state: RobotState;
  readonly env: EnvState;
  readonly history = new CoreHistory(NJ);
  lastCycle: CycleRecord | null = null;
  /** Twin-side extras of `lastCycle` (same sampling). */
  private lastExtra: CycleExtra | null = null;

  readonly P: RobotPhysics;
  private readonly jp: JointPhysics;
  private readonly lim: ProtectionLimits;
  readonly tool: ToolDef;
  readonly cell: CellDef;
  readonly program: Program;
  private readonly plant: MjInstance;
  private readonly twin: MjInstance;
  private readonly hooks: RobotHooks;
  private readonly rng: Rng;
  private readonly abb: boolean;
  private readonly maxSpeed = new Float64Array(NJ);

  /* ── controller gains ── */
  private readonly kp = new Float64Array(NJ);
  private readonly kd = new Float64Array(NJ);
  private readonly ki = new Float64Array(NJ);
  private readonly iMax = new Float64Array(NJ);
  private readonly integ = new Float64Array(NJ);

  /* ── reference / program ── */
  private refMode = REF_PROGRAM;
  private variant: CycleVariant;
  private segIdx = 0;
  private progT = 0;
  private pauseLeft = 0;
  private cyclePause = 0;
  private override = 1;
  private ctrlScale = 1;
  private ctrlTarget = 1;
  private voltScale = 1;
  private s = 1;
  private sdot = 0;
  private move: Segment | null = null;
  private moveT = 0;
  private afterMove: AfterMove = 'resume';
  private readonly qRef = new Float64Array(NJ);
  private readonly qdRef = new Float64Array(NJ);
  private readonly qddRef = new Float64Array(NJ);
  private readonly qRefCtl = new Float64Array(NJ);
  /** Velocity the plant integrator carries (half a step behind the continuous reference) — used for friction. */
  private readonly vFric = new Float64Array(NJ);
  /** Coulomb smoothing width per joint, shared by plant, twin and synthesis (explicit-friction stability). */
  private readonly epsF = new Float64Array(NJ);
  private readonly qdRefCtl = new Float64Array(NJ);
  private readonly vRaw = new Float64Array(NJ);
  private readonly aRaw = new Float64Array(NJ);
  private holdingNow = false;

  /* ── servo / brakes ── */
  private servo = true;
  private stopping = false;
  private stopRate = 3;
  private braking = false;
  private brakingT = 0;
  private frozen = false;
  private afterStop: 'brake' | 'service' | 'return' = 'brake';
  /** Seconds left in which fast supervision ignores our own hand-over transients (maintenance, reset, repair, lab). */
  private blankT = 0;
  private readonly locked = new Uint8Array(NJ);
  private readonly lockPos = new Float64Array(NJ);
  private maint: MaintPhase = 'none';
  private readonly sagStart = new Float64Array(NJ);
  private readonly slipVel = new Float64Array(NJ);

  /* ── measurement / drive ── */
  private readonly qMeas = new Float64Array(NJ);
  private readonly qdMeas = new Float64Array(NJ);
  private readonly tauRb = new Float64Array(NJ);
  private readonly tauFF = new Float64Array(NJ);
  private readonly tauCmd = new Float64Array(NJ);
  private readonly tauMotor = new Float64Array(NJ);
  private readonly current = new Float64Array(NJ);
  private readonly torqueMeas = new Float64Array(NJ);
  private readonly voltage = new Float64Array(NJ);
  private readonly tauExp = new Float64Array(NJ);
  private readonly curExp = new Float64Array(NJ);
  private readonly fricAct = new Float64Array(NJ);
  private readonly fricExp = new Float64Array(NJ);
  private readonly satTime = new Float64Array(NJ);
  private readonly satFlag = new Uint8Array(NJ);
  private readonly satVolt = new Uint8Array(NJ);
  private readonly uVolt = new Float64Array(NJ);
  private readonly glitchOff = new Float64Array(NJ);
  private readonly glitchLeft = new Uint16Array(NJ);
  private readonly dropLeft = new Uint16Array(NJ);
  /** Seconds since the last communication dropout per joint. */
  private readonly dropAge = new Float64Array(NJ).fill(1e9);
  private readonly heldQ = new Float64Array(NJ);
  private readonly fcScratch: FrictionCoeffs = { fc: 0, fv: 0, mu: 0 };
  private readonly fcNom: FrictionCoeffs = { fc: 0, fv: 0, mu: 0 };
  private readonly fcTw: FrictionCoeffs = { fc: 0, fv: 0, mu: 0 };

  /* ── faults and levers ── */
  private readonly dmg = new Float64Array(NJ * NC);
  private readonly rate = new Float64Array(NJ * NC);
  private readonly slipMode = new Uint8Array(NJ);
  private readonly cooling = new Float64Array(NJ).fill(1);
  private cabCooling = 1;
  private readonly lube = new Float64Array(NJ).fill(1);
  private readonly calib = new Float64Array(NJ);
  /** Calibration offset actually applied by the controller (follows `calib` gradually while the servo runs). */
  private readonly calibEff = new Float64Array(NJ);
  private readonly seized = new Uint8Array(NJ);
  private readonly seizedPos = new Float64Array(NJ);

  /* ── payload ── */
  private readonly toolKg: number;
  private readonly partKg: number;
  private actualFactor = 1;
  private cfgFactor = 1;
  private plantHolding = false;
  private twinHolding = false;
  private payloadEst = 0;
  private payloadEstAge = 0;

  /* ── collision pulse ── */
  private colT = -1;
  private colDur = 0.02;
  private readonly colF = new Float64Array(3);
  private readonly resSlow = new Float64Array(NJ);
  private readonly colCount = new Uint8Array(NJ);
  private readonly resDwell = new Float64Array(NJ);

  /* ── thermal ── */
  private readonly th: TwoNode[];
  private readonly thTwin: TwoNode[];
  private cabT: number;
  private readonly emaPw = new Float64Array(NJ);
  private readonly emaPh = new Float64Array(NJ);
  private readonly emaPwExp = new Float64Array(NJ);
  private readonly emaPhExp = new Float64Array(NJ);
  private emaCab = 0;
  private emaPower = 0;
  private emaPowerExp = 0;
  private readonly emaFric = new Float64Array(NJ);
  private readonly emaFricExp = new Float64Array(NJ);
  private emaTau: number;

  /* ── electrical ── */
  private busV: number;
  private mainsV: number;
  private pDc = 0;
  private pDcExp = 0;
  private pMains = 0;
  private pMainsExp = 0;
  private psuOk = true;
  private busPeak = 0;
  /** DC-link voltage averaged over ≈ 0.4 s (supervision warnings). */
  private busAvg = 0;

  /* ── mount rocking ── */
  private readonly mount0: MountState = { th: 0, thd: 0, thdd: 0 };
  private readonly mount1: MountState = { th: 0, thd: 0, thdd: 0 };

  /* ── cycle statistics ── */
  private cycleStartReal = 0;
  private cycleEnergyJ = 0;
  private cycleEnergyExpJ = 0;
  private readonly lifeW = new Float64Array(NJ);
  private readonly lifeWT = new Float64Array(NJ);
  private readonly lifeT = new Float64Array(NJ);
  private readonly lifeRate = new Float64Array(NJ);
  private readonly gearLife = new Float64Array(NJ);
  /* twin (expected) duty accumulators and the life projection */
  private readonly lifeWx = new Float64Array(NJ);
  private readonly lifeWTx = new Float64Array(NJ);
  private readonly lifeTx = new Float64Array(NJ);
  private readonly meanW = new Float64Array(NJ);
  private readonly meanWx = new Float64Array(NJ);
  private readonly tAv = new Float64Array(NJ);
  private readonly tAvx = new Float64Array(NJ);
  private readonly lifeFat = new Float64Array(NJ);
  private readonly lifeFatx = new Float64Array(NJ);
  private readonly gearLifeH = new Float64Array(NJ);
  private readonly gearLifeHx = new Float64Array(NJ);
  private cyclesFrac = 0;
  private startHours = 0;
  private readonly rmsAcc = new Float64Array(NJ);
  private rmsT = 0;
  private readonly loadFactor = new Float64Array(NJ);
  private tcpErrAcc = 0;
  private tcpErrN = 0;
  private tcpErrCycle = 0;
  private powerCycleAvg = 0;
  private recK = 0;
  private recValid = true;
  private rec: { qTarget: Float32Array[]; current: Float32Array[]; currentExpected: Float32Array[]; followErr: Float32Array[] } & CycleExtra;
  private readonly cableMid = new Float64Array(NJ);
  private readonly cableHalf = new Float64Array(NJ);
  private synthOut: Float32Array;
  private synthCache: SynthCache[];

  /* ── supervision ── */
  private readonly warnings = new Set<string>();
  private readonly stopLog: { h: number; joint: number }[] = [];
  private readonly glitchTimes: number[][] = Array.from({ length: NJ }, () => []);
  private readonly dropTimes: number[][] = Array.from({ length: NJ }, () => []);
  private readonly fwTime = new Float64Array(NJ);
  private brakeTestFailed = false;
  private brakeCheckH = 0;
  private tReal = 0;
  private stepCount = 0;
  private tcpErr = 0;
  private tcpDevHeld = 0;
  private readonly tcpVec = new Float64Array(3);
  private watchdogCount = 0;

  constructor(mj: Mj, plantXml: string, cell: CellDef, index: number, hooks: RobotHooks, opts: RobotOptions = {}) {
    this.hooks = hooks;
    this.cell = cell;
    this.id = opts.id ?? cell.robotId;
    this.name = opts.name ?? `${cell.name} · Line ${cell.lineId}`;
    this.model = cell.model;
    this.lineId = cell.lineId;
    this.spec = SPECS[cell.model];
    this.geometry = GEOMETRY[cell.model];
    this.base = { pos: [...cell.base.pos] as Vec3, yaw: cell.base.yaw };
    this.env = { ...LAYOUT.environment };
    this.P = PHYSICS[cell.model];
    this.jp = this.P.joints;
    this.lim = this.P.limits;
    this.tool = TOOLS[cell.task];
    this.abb = cell.model === 'irb6700';
    this.rng = new Rng(opts.seed ?? hashString(cell.robotId) ^ 0x5eed);
    this.toolKg = cell.toolKg;
    this.partKg = cell.payloadKg;
    for (let j = 0; j < NJ; j++) this.maxSpeed[j] = this.geometry.jointLimits[j].maxSpeed;

    this.plant = new MjInstance(mj, plantXml);
    this.twin = new MjInstance(mj, plantXml);
    for (const inst of [this.plant, this.twin]) for (let j = 0; j < NJ; j++) inst.m.dof_armature[j] = this.jp.armature[j];
    this.applyPayload(this.plant, this.toolKg, this.partKg, false);
    this.applyPayload(this.twin, this.toolKg, this.partKg, false);

    // program (planned on the twin with the configured payload), or shared from the robot this one copies
    this.program =
      opts.program ??
      buildProgram({
        cell,
        P: this.P,
        tool: this.tool,
        inst: this.twin,
        setLoad: (h) => this.applyPayload(this.twin, this.toolKg, this.partKg, h),
        maxSpeed: this.maxSpeed,
      });
    for (let j = 0; j < NJ; j++) {
      this.cableMid[j] = (this.program.qMin[j] + this.program.qMax[j]) / 2;
      this.cableHalf[j] = Math.max(0.05, (this.program.qMax[j] - this.program.qMin[j]) / 2);
    }

    // gains from the reflected inertia (velocity loop well inside the 2 ms explicit stability limit)
    const sv = this.P.servo;
    for (let j = 0; j < NJ; j++) {
      this.kd[j] = sv.kdOverArmature * this.jp.armature[j];
      this.kp[j] = this.kd[j] * sv.kpOverKd;
      this.ki[j] = this.kp[j] * sv.kiOverKp;
      this.iMax[j] = (0.25 * this.jp.torquePeak[j]) / Math.max(1e-9, this.ki[j]);
      this.epsF[j] = Math.max(0.002, (2.5 * (2 * this.jp.coulomb[j] + 0.5 * this.jp.loadFriction * this.jp.torquePeak[j]) * DT) / this.jp.armature[j]);
    }

    // stagger: start somewhere in the cycle
    const nv = this.program.variants.length;
    const frac = (index * 0.6180339887 + 0.13) % 1;
    const startCycle = index % nv;
    this.variant = this.program.variants[startCycle];
    this.progT = frac * this.program.duration;
    this.segIdx = findSegment(this.variant.segments, this.progT, 0);

    const seg = this.variant.segments[this.segIdx];
    evalSegment(seg, this.progT - seg.t0, this.qRef, this.vRaw, this.aRaw);
    this.holdingNow = seg.holding;
    this.setHolding(seg.holding);
    const pv = this.plant.v;
    pv.ensure();
    for (let j = 0; j < NJ; j++) {
      pv.qpos[j] = this.qRef[j];
      pv.qvel[j] = this.vRaw[j];
      this.qdRef[j] = this.vRaw[j];
      this.qMeas[j] = this.qRef[j];
      this.qdMeas[j] = this.vRaw[j];
    }
    mj.mj_forward(this.plant.m, this.plant.d);

    // electrical
    this.mainsV = this.spec.supply.nominalV;
    this.busV = this.P.supply.busNominalV;
    this.busAvg = this.busV;

    // thermal and life from the nominal duty of the program
    this.th = Array.from({ length: NJ }, () => ({ tw: this.env.ambientC, th: this.env.ambientC }));
    this.thTwin = Array.from({ length: NJ }, () => ({ tw: this.env.ambientC, th: this.env.ambientC }));
    this.cabT = this.env.ambientC;
    this.emaTau = Math.max(4, this.program.duration);
    this.initDuty();

    // recording buffers
    this.rec = {
      qTarget: f32rows(REC_N),
      current: f32rows(REC_N),
      currentExpected: f32rows(REC_N),
      followErr: f32rows(REC_N),
      qdRef: f32rows(REC_N),
      tauExp: f32rows(REC_N),
      ktTw: f32rows(REC_N),
      tempH: f32rows(REC_N),
      react0: new Float32Array(REC_N),
      react1: new Float32Array(REC_N),
    };
    this.synthOut = new Float32Array(REC_N);
    this.synthCache = Array.from({ length: NJ }, () => ({
      cycle: -1,
      kn: new Float64Array(REC_N),
      sgn: new Float64Array(REC_N),
      qd: new Float64Array(REC_N),
      absTau: new Float64Array(REC_N),
      tau: new Float64Array(REC_N),
      fcT: new Float64Array(REC_N),
      fvT: new Float64Array(REC_N),
      gearSin: new Float64Array(REC_N),
      bearSin: new Float64Array(REC_N),
      speedFrac: new Float64Array(REC_N),
      bal: new Float64Array(REC_N),
      bend: new Float64Array(REC_N),
      reactDD: new Float64Array(REC_N),
    }));
    this.recK = Math.ceil((this.progT / this.program.duration) * REC_N);
    this.recValid = false; // first (partial) cycle is not recorded

    // live state
    const joints: JointState[] = this.spec.joints.map((js) => ({
      q: this.qRef[js.index],
      qTarget: this.qRef[js.index],
      qd: 0,
      followErr: 0,
      torque: 0,
      torqueExpected: 0,
      current: 0,
      currentExpected: 0,
      voltage: 0,
      tempWinding: this.th[js.index].tw,
      tempHousing: this.th[js.index].th,
      tempExpected: this.thTwin[js.index].tw,
      friction: 0,
      frictionExpected: 0,
      backlashArcmin: this.jp.gear.backlashArcmin,
      backlashExpectedArcmin: this.jp.gear.backlashArcmin,
      vibrationMmS: this.P.vibrationBase,
      vibrationExpectedMmS: this.P.vibrationBase,
      loadFactor: this.loadFactor[js.index],
      damage: Object.fromEntries(js.components.map((c) => [c, 0])) as Partial<Record<ComponentKind, number>>,
      gearLifeUsed: this.gearLife[js.index],
      gearLifeHours: this.gearLifeH[js.index],
      gearLifeHoursExpected: this.gearLifeHx[js.index],
    }));
    const nominalTotal = this.toolKg + this.partKg;
    this.state = {
      mode: 'running',
      stopReason: null,
      stopJoint: -1,
      joints,
      task: { program: cell.task, phase: seg.phase, progress: this.progT / this.program.duration, holding: seg.holding, slot: seg.slot, cycles: 0 },
      speedScale: 1,
      supplyV: this.mainsV,
      busV: this.busV,
      powerW: 0,
      powerExpectedW: 0,
      energyKWh: 0,
      operatingHours: this.startHours,
      cycleTimeS: this.program.duration,
      cycleTimeNominalS: this.program.duration,
      cycleEnergyWh: 0,
      cycleEnergyExpectedWh: 0,
      tcp: [0, 0, 0],
      tcpErrorMm: 0,
      payloadConfiguredKg: nominalTotal,
      payloadActualKg: nominalTotal,
      controllerTempC: this.cabT,
      recentStops: 0,
    };
    this.cycleStartReal = 0;
  }

  /* ═════════════════════════════════════ setup helpers ═════════════════════════════════════ */

  private applyPayload(inst: MjInstance, toolKg: number, partKg: number, holding: boolean): void {
    const b = inst.bodyPayload;
    const t = this.tool;
    const mt = Math.max(0, toolKg);
    const mp = holding ? Math.max(0, partKg) : 0;
    const m = Math.max(1e-3, mt + mp);
    const com = (mt * t.toolCom + mp * t.partCom) / m;
    const ix = mt * (t.toolGyration[0] + (t.toolCom - com) ** 2) + mp * (t.partGyration[0] + (t.partCom - com) ** 2);
    const iy = mt * (t.toolGyration[1] + (t.toolCom - com) ** 2) + mp * (t.partGyration[1] + (t.partCom - com) ** 2);
    const iz = mt * t.toolGyration[2] + mp * t.partGyration[2];
    const v = inst.v;
    v.ensure();
    v.bodyMass[b] = m;
    v.bodyIpos[3 * b] = 0;
    v.bodyIpos[3 * b + 1] = 0;
    v.bodyIpos[3 * b + 2] = com;
    // keep the triangle inequality with a small floor
    const ixx = Math.max(1e-6, ix);
    const iyy = Math.max(1e-6, iy);
    const izz = Math.max(1e-6, Math.min(iz, ixx + iyy));
    v.bodyInertia[3 * b] = ixx;
    v.bodyInertia[3 * b + 1] = iyy;
    v.bodyInertia[3 * b + 2] = izz;
    inst.setConst();
  }

  private setHolding(h: boolean): void {
    if (h !== this.plantHolding) {
      this.plantHolding = h;
      this.applyPlantPayload();
    }
    if (h !== this.twinHolding) {
      this.twinHolding = h;
      this.applyPayload(this.twin, this.toolKg * this.cfgFactor, this.partKg * this.cfgFactor, h);
    }
  }

  private applyPlantPayload(): void {
    // mj_setConst uses the scratch data, so the plant state is untouched
    this.applyPayload(this.plant, this.toolKg * this.actualFactor, this.partKg * this.actualFactor, this.plantHolding);
  }

  /** Nominal duty from the program: steady temperatures, loss averages and gear life rate. */
  private initDuty(): void {
    const jp = this.jp;
    const n = 240;
    const T = this.program.duration;
    const q = new Float64Array(NJ);
    const v = new Float64Array(NJ);
    const a = new Float64Array(NJ);
    const pw = new Float64Array(NJ);
    const ph = new Float64Array(NJ);
    const sumW = new Float64Array(NJ);
    const sumWT = new Float64Array(NJ);
    const rms = new Float64Array(NJ);
    let pdc = 0;
    let fric = new Float64Array(NJ);
    for (const vnt of [this.variant]) {
      let cur = 0;
      for (let k = 0; k < n; k++) {
        const t = ((k + 0.5) / n) * T;
        cur = findSegment(vnt.segments, t, cur);
        const seg = vnt.segments[cur];
        evalSegment(seg, t - seg.t0, q, v, a);
        this.applyPayload(this.twin, this.toolKg, this.partKg, seg.holding);
        const tau = this.twin.inverseAt(q, v, a);
        let p = 0;
        for (let j = 0; j < NJ; j++) {
          frictionCoeffs(jp, j, jp.frictionRefC, 1, 0, 0, this.fcScratch);
          const tf = frictionTorque(this.fcScratch, v[j], Math.abs(tau[j]), 0.01);
          let tj = tau[j] + tf;
          if (this.abb && j === 1) tj -= balancerTorque(q[1]);
          const I = tj / (jp.ratio[j] * jp.kt[j]);
          pw[j] += I * I * jp.rCu[j] * rTempFactor(60) + jp.kIron[j] * (jp.ratio[j] * v[j]) ** 2;
          ph[j] += jp.gearHeatToHousing * Math.abs(tf * v[j]);
          fric[j] += Math.abs(tf);
          rms[j] += tj * tj;
          const w = Math.abs(v[j]);
          sumW[j] += w;
          sumWT[j] += w * Math.abs(tj) ** jp.gear.exponent;
          const pm = tj * v[j];
          p += pm + I * I * jp.rCu[j] * rTempFactor(50) + jp.kIron[j] * (jp.ratio[j] * v[j]) ** 2 + this.P.driveLossFrac * Math.abs(pm) + this.P.driveIdleW;
        }
        pdc += Math.max(0, p);
      }
    }
    this.applyPayload(this.twin, this.toolKg, this.partKg, false);
    this.twinHolding = false;
    this.setHolding(this.holdingNow);
    const amb = this.env.ambientC;
    for (let j = 0; j < NJ; j++) {
      pw[j] /= n;
      ph[j] /= n;
      this.emaPw[j] = pw[j];
      this.emaPh[j] = ph[j];
      this.emaPwExp[j] = pw[j];
      this.emaPhExp[j] = ph[j];
      this.emaFric[j] = fric[j] / n;
      this.emaFricExp[j] = fric[j] / n;
      const x2 = (pw[j] + ph[j]) * jp.rthHousingAmbient[j];
      this.th[j].th = amb + x2;
      this.th[j].tw = amb + x2 + pw[j] * jp.rthWindingHousing[j];
      this.thTwin[j].th = this.th[j].th;
      this.thTwin[j].tw = this.th[j].tw;
      this.loadFactor[j] = Math.sqrt(rms[j] / n) / jp.torqueRated[j];
      // nominal duty: measured and expected are the same
      const mw = sumW[j] / n;
      const ta = mw > 1e-9 ? (sumWT[j] / n / mw) ** (1 / jp.gear.exponent) : 0;
      this.meanW[j] = mw;
      this.meanWx[j] = mw;
      this.tAv[j] = ta;
      this.tAvx[j] = ta;
      this.lifeFat[j] = gearFatigueLife(jp, j, mw, ta);
      this.lifeFatx[j] = this.lifeFat[j];
    }
    this.updateLife();
    // starting age: the plant's value, capped so that no gearbox of a healthy robot starts above 70 % of its life
    let maxRate = 0;
    for (let j = 0; j < NJ; j++) maxRate = Math.max(maxRate, this.lifeRate[j]);
    const hours0 = START_HOURS[this.cell.robotId] ?? 10000;
    this.startHours = Math.min(hours0, maxRate > 0 ? 0.7 / (maxRate * DUTY_FRACTION) : hours0);
    for (let j = 0; j < NJ; j++) {
      this.gearLife[j] = this.lifeRate[j] * this.startHours * DUTY_FRACTION;
    }
    this.cabT = amb + this.P.cabinet.baseLossW * this.P.cabinet.rth;
    const pAvg = pdc / n;
    this.emaPower = this.mainsFromDc(pAvg, true);
    this.emaPowerExp = this.emaPower;
    this.emaCab = this.P.cabinet.baseLossW;
  }

  /**
   * Projected gearbox life (operating hours) at the duty of the last completed cycle, the present grease temperature,
   * lubricant and wear; and the twin's value for the healthy nominal duty. Also the life-consumption rate.
   */
  private updateLife(): void {
    const jp = this.jp;
    for (let j = 0; j < NJ; j++) {
      const lube = gearLubeLife(jp, j, this.meanW[j], this.tAv[j], this.th[j].th, this.lube[j]);
      this.gearLifeH[j] = gearLifeHours(this.lifeFat[j], lube, this.d(j, C_GEAR));
      const lubeX = gearLubeLife(jp, j, this.meanWx[j], this.tAvx[j], this.thTwin[j].th, 1);
      this.gearLifeHx[j] = gearLifeHours(this.lifeFatx[j], lubeX, 0);
      this.lifeRate[j] = 1 / Math.max(1, this.gearLifeH[j]);
    }
  }

  private d(j: number, c: number): number {
    return this.dmg[j * NC + c];
  }

  /* ═════════════════════════════════════ per-frame driver ═════════════════════════════════════ */

  /** Advance `n` physics steps of 2 ms and then the per-frame slow physics. */
  advance(n: number, realDt: number, simDt: number, t0: number): void {
    for (let i = 0; i < n; i++) {
      this.tReal = t0 + (i + 1) * DT;
      try {
        this.physicsStep();
      } catch (err) {
        this.watchdog(String(err));
      }
    }
    this.frameUpdate(realDt, simDt);
  }

  /* ═════════════════════════════════════ physics step ═════════════════════════════════════ */

  private physicsStep(): void {
    const pv = this.plant.v;
    const tv = this.twin.v;
    pv.ensure();
    tv.ensure();
    sanitizeEnv(this.env);
    const jp = this.jp;
    const mj = this.plant.mj;
    this.stepCount++;

    this.updateBus();
    const active = this.servo;

    if (active) {
      // twin inverse dynamics on the commanded motion at this instant (configured payload)
      for (let j = 0; j < NJ; j++) {
        tv.qpos[j] = this.qRef[j];
        tv.qvel[j] = this.qdRef[j];
        tv.qacc[j] = this.qddRef[j];
      }
      mj.mj_inverse(this.twin.m, this.twin.d);
      tv.ensure();
      for (let j = 0; j < NJ; j++) {
        let t = tv.qfrcInverse[j];
        if (this.abb && j === 1) t -= balancerTorque(this.qRef[1]);
        this.tauRb[j] = t;
        this.vFric[j] = this.qdRef[j] - 0.5 * DT * this.qddRef[j];
      }
      this.controlAndStep();
    } else if (this.braking) {
      this.brakeStep();
    } else {
      this.frozenStep();
    }
    pv.ensure();

    // watchdog
    for (let j = 0; j < NJ; j++) {
      const q = pv.qpos[j];
      const v = pv.qvel[j];
      if (!Number.isFinite(q) || !Number.isFinite(v) || Math.abs(v) > 6 * this.maxSpeed[j] + 2) {
        this.watchdog('non-finite or runaway state');
        break;
      }
    }

    this.measure();
    this.electrical();
    // the commanded point the control used (time t), then advance the reference to t + dt (aligned with the measurement)
    for (let j = 0; j < NJ; j++) {
      this.qRefCtl[j] = this.qRef[j];
      this.qdRefCtl[j] = this.qdRef[j];
    }
    if (active && this.servo) {
      this.updateReference();
      if (this.servo) this.superviseFast();
    }
    this.recordStep();
  }

  /** Reset the plant to the commanded pose when a state goes non-finite (stage safety). */
  private watchdog(why: string): void {
    this.watchdogCount++;
    const pv = this.plant.v;
    pv.ensure();
    for (let j = 0; j < NJ; j++) {
      const q = Number.isFinite(this.qRef[j]) ? this.qRef[j] : this.geometry.home[j];
      pv.qpos[j] = q;
      pv.qvel[j] = 0;
      pv.qacc[j] = 0;
      pv.qfrcApplied[j] = 0;
      this.integ[j] = 0;
      this.qMeas[j] = q;
      this.qdMeas[j] = 0;
      this.tauMotor[j] = 0;
    }
    for (let i = 0; i < pv.xfrcApplied.length; i++) pv.xfrcApplied[i] = 0;
    this.colT = -1;
    this.plant.mj.mj_forward(this.plant.m, this.plant.d);
    if (this.watchdogCount < 5) this.emit('info', 'resumed', -1);
    void why;
  }

  /* ── reference generation ── */

  private updateReference(): void {
    const dt = DT;
    let target: number;
    if (this.stopping) target = 0;
    else if (this.refMode === REF_PROGRAM) {
      const seg = this.variant.segments[this.segIdx];
      const cap = seg.speedFrac > 1e-6 ? 1 / seg.speedFrac : 2;
      target = Math.min(this.override * this.ctrlScale, cap, 1.2);
    } else target = this.ctrlScale;
    const rate = this.stopping ? this.stopRate : target > this.s ? 0.8 : 2.0;
    let sNew = this.s;
    if (sNew < target) sNew = Math.min(target, sNew + rate * dt);
    else if (sNew > target) sNew = Math.max(target, sNew - rate * dt);
    this.sdot = (sNew - this.s) / dt;
    this.s = sNew;

    if (this.refMode === REF_PROGRAM) {
      if (this.pauseLeft > 0) {
        if (!this.stopping) this.pauseLeft -= dt;
        const seg0 = this.variant.segments[0];
        evalSegment(seg0, 0, this.qRef, this.vRaw, this.aRaw);
        for (let j = 0; j < NJ; j++) {
          this.vRaw[j] = 0;
          this.aRaw[j] = 0;
        }
        this.state.task.phase = 'wait';
      } else {
        this.progT += this.s * dt;
        if (this.progT >= this.variant.duration) this.endCycle();
        const segs = this.variant.segments;
        this.segIdx = findSegment(segs, this.progT, this.segIdx);
        const seg = segs[this.segIdx];
        evalSegment(seg, this.progT - seg.t0, this.qRef, this.vRaw, this.aRaw);
        if (seg.holding !== this.holdingNow) {
          this.holdingNow = seg.holding;
          this.setHolding(seg.holding);
        }
      }
    } else if (this.move) {
      this.moveT += this.s * dt;
      const m = this.move;
      evalSegment(m, Math.min(this.moveT, m.T), this.qRef, this.vRaw, this.aRaw);
      if (this.moveT >= m.T && !this.stopping) this.finishMove();
    }
    const s = this.s;
    for (let j = 0; j < NJ; j++) {
      this.qdRef[j] = this.vRaw[j] * s;
      this.qddRef[j] = this.aRaw[j] * s * s + this.vRaw[j] * this.sdot;
    }

    // controlled stop finished?
    if (this.stopping && this.s <= 0) {
      const pv = this.plant.v;
      let vmax = 0;
      for (let j = 0; j < NJ; j++) vmax = Math.max(vmax, Math.abs(pv.qvel[j]));
      if (vmax < 0.01) {
        this.stopping = false;
        if (this.afterStop === 'service') this.startServiceMove();
        else if (this.afterStop === 'return') this.startReturnMove();
        else this.engageBrakes();
      }
    }
  }

  private finishMove(): void {
    const next = this.afterMove;
    this.blank(0.4);
    this.move = null;
    if (next === 'service-hold') {
      this.maint = 'hold';
      this.engageBrakes();
      this.state.task.phase = 'service';
    } else if (next === 'program-start') {
      this.maint = 'none';
      this.refMode = REF_PROGRAM;
      this.progT = 0;
      this.segIdx = 0;
      this.s = 0;
      this.recValid = true;
      this.recK = 0;
      this.cycleStartReal = this.tReal;
      this.cycleEnergyJ = 0;
      this.cycleEnergyExpJ = 0;
      this.state.mode = 'running';
      this.emit('resume', 'resumed', -1);
    } else {
      this.refMode = REF_PROGRAM;
      this.s = 0;
    }
  }

  private endCycle(): void {
    const T = this.variant.duration;
    this.finalizeRecord();
    this.progT -= T;
    if (this.progT < 0 || this.progT >= T) this.progT = 0;
    this.state.task.cycles++;
    const nv = this.program.variants.length;
    this.variant = this.program.variants[(this.variant.slot + 1) % nv] ?? this.program.variants[0];
    this.segIdx = 0;
    // cycle statistics
    const realT = Math.max(1e-3, this.tReal - this.cycleStartReal);
    this.state.cycleTimeS = realT;
    this.state.cycleTimeNominalS = T;
    this.state.cycleEnergyWh = this.cycleEnergyJ / 3600;
    this.state.cycleEnergyExpectedWh = this.cycleEnergyExpJ / 3600;
    this.powerCycleAvg = this.cycleEnergyJ / realT;
    this.cycleStartReal = this.tReal;
    this.cycleEnergyJ = 0;
    this.cycleEnergyExpJ = 0;
    for (let j = 0; j < NJ; j++) {
      const p = this.jp.gear.exponent;
      if (this.lifeT[j] > 0) {
        const mw = this.lifeW[j] / this.lifeT[j];
        this.meanW[j] = mw;
        this.tAv[j] = this.lifeW[j] > 1e-9 ? (this.lifeWT[j] / this.lifeW[j]) ** (1 / p) : 0;
        this.lifeFat[j] = gearFatigueLife(this.jp, j, mw, this.tAv[j]);
        this.loadFactor[j] = Math.sqrt(this.rmsAcc[j] / Math.max(1e-6, this.rmsT)) / this.jp.torqueRated[j];
      }
      if (this.lifeTx[j] > 0) {
        const mw = this.lifeWx[j] / this.lifeTx[j];
        this.meanWx[j] = mw;
        this.tAvx[j] = this.lifeWx[j] > 1e-9 ? (this.lifeWTx[j] / this.lifeWx[j]) ** (1 / p) : 0;
        this.lifeFatx[j] = gearFatigueLife(this.jp, j, mw, this.tAvx[j]);
      }
      this.lifeW[j] = 0;
      this.lifeWT[j] = 0;
      this.lifeT[j] = 0;
      this.lifeWx[j] = 0;
      this.lifeWTx[j] = 0;
      this.lifeTx[j] = 0;
      this.rmsAcc[j] = 0;
    }
    this.updateLife();
    this.rmsT = 0;
    this.tcpErrCycle = this.tcpErrN > 0 ? this.tcpErrAcc / this.tcpErrN : this.tcpErr;
    this.tcpErrAcc = 0;
    this.tcpErrN = 0;
    if (this.cyclePause > 0) this.pauseLeft = this.cyclePause;
  }

  /** Nominal joint friction for the commanded motion; the mesh loss sees the transmitted torque (fixed point). */
  private twinFriction(f: FrictionCoeffs, j: number, tauRb: number): number {
    const v = this.vFric[j];
    const eps = this.epsF[j];
    const f0 = frictionTorque(f, v, Math.abs(tauRb), eps);
    return frictionTorque(f, v, Math.abs(tauRb + f0), eps);
  }

  /* ── controller + plant (servo on) ── */

  private controlAndStep(): void {
    const pv = this.plant.v;
    const jp = this.jp;
    const dt = DT;
    const mj = this.plant.mj;
    const abb = this.abb;
    const vAvail = this.P.supply.modulation * this.busV;
    // mount rocking (driven by the reaction of the base / shoulder motor torques)
    mountStep(this.P, this.d(0, C_MOUNT), this.tauFF[0], dt, this.mount0);
    mountStep(this.P, this.d(0, C_MOUNT), this.tauFF[1], dt, this.mount1);
    let uMax = 0;
    for (let j = 0; j < NJ; j++) {
      const n = jp.ratio[j];
      const th = this.th[j];
      const qd = pv.qvel[j];
      const q = pv.qpos[j];
      // controller feed-forward: twin rigid body + nominal friction at the measured gear temperature
      frictionCoeffs(jp, j, th.th, 1, 0, 0, this.fcNom);
      const ff = this.tauRb[j] + this.twinFriction(this.fcNom, j, this.tauRb[j]);
      this.tauFF[j] = ff;
      const e = this.qRef[j] - this.qMeas[j];
      // semi-implicit Euler carries the velocity of the half step behind: compare against that
      const ed = this.qdRef[j] - 0.5 * dt * this.qddRef[j] - this.qdMeas[j];
      this.integ[j] = clamp(this.integ[j] + e * dt, -this.iMax[j], this.iMax[j]);
      let cmd = ff + this.kp[j] * e + this.kd[j] * ed + this.ki[j] * this.integ[j];
      if (!Number.isFinite(cmd)) cmd = 0;
      // limits: drive peak, worn-gear capacity, voltage headroom (motoring only)
      const dg = this.d(j, C_GEAR);
      const dm = this.d(j, C_MOTOR);
      let lim = Math.min(jp.torquePeak[j], gearCapacity(jp, j, dg));
      const ktEff = jp.kt[j] * ktTempFactor(th.tw) * motorKtFactor(dm);
      const rEff = jp.rCu[j] * rTempFactor(th.tw) * motorRFactor(dm);
      const wm = n * qd;
      const emf = jp.ke[j] * Math.abs(wm);
      const iV = Math.max(0, (vAvail - emf) / rEff);
      const limV = n * ktEff * iV;
      let limPos = lim;
      let limNeg = lim;
      if (qd > 0) limPos = Math.min(limPos, limV);
      else if (qd < 0) limNeg = Math.min(limNeg, limV);
      const sat = cmd > limPos || cmd < -limNeg;
      this.satFlag[j] = sat ? 1 : 0;
      this.satVolt[j] = sat && ((cmd > 0 && limPos < lim) || (cmd < 0 && limNeg < lim)) ? 1 : 0;
      const cmdS = clamp(cmd, -limNeg, limPos);
      this.tauCmd[j] = cmdS;
      // gear-mesh and bearing ripple: compensated by the fast inner current/velocity loop while there is headroom
      const ripple = gearRipple(jp, j, dg, q, this.tauMotor[j]) + bearingRipple(jp, j, this.d(j, C_BEAR), q, qd, this.maxSpeed[j]);
      let tm = clamp(cmdS + ripple, -limNeg, limPos);
      if (this.dropLeft[j] > 0) tm = 0; // communication dropout: drive gets no setpoint
      // voltage demand (for the speed-scaling controller)
      const I = tm / (n * ktEff);
      const u = (rEff * Math.abs(I) + emf) / Math.max(1, vAvail);
      this.uVolt[j] = tm * qd > 0 ? u : emf / Math.max(1, vAvail);
      if (this.uVolt[j] > uMax) uMax = this.uVolt[j];
      // plant forces
      const lq = this.lube[j];
      const db = this.d(j, C_BEAR);
      frictionCoeffs(jp, j, th.th, lq, dg, db, this.fcScratch);
      const dragD = this.slipMode[j] ? 0 : this.d(j, C_BRAKE) * jp.brakeDragMax[j];
      const fTot = this.fcScratch.fc + this.fcScratch.mu * Math.abs(this.tauMotor[j]) + dragD;
      const eps = Math.max(this.epsF[j], (2.5 * fTot * dt) / jp.armature[j]);
      const fric = frictionTorque(this.fcScratch, qd, Math.abs(this.tauMotor[j]), eps);
      const drag = brakeDrag(jp, j, this.d(j, C_BRAKE), this.slipMode[j] === 1, qd, eps);
      this.fricAct[j] = fric + drag;
      let gen = tm - ripple - fric - drag;
      if (abb && j === 1) gen += balancerTorqueDamaged(q, this.d(j, C_BAL));
      if (j === 0) gen -= this.P.mount.inertia * this.mount0.thdd;
      if (j === 1) gen -= this.P.mount.inertia * this.mount1.thdd;
      pv.qfrcApplied[j] = finite(gen);
      this.tauMotor[j] = tm;
      if (this.dropLeft[j] > 0) this.dropLeft[j]--;
    }
    this.voltageScaleUpdate(uMax);

    // collision impulse (half-sine force pulse on the tool)
    const b = this.plant.bodyPayload;
    if (this.colT >= 0) {
      const sh = Math.sin((Math.PI * this.colT) / this.colDur);
      for (let k = 0; k < 3; k++) pv.xfrcApplied[6 * b + k] = this.colF[k] * sh;
      this.colT += dt;
      if (this.colT > this.colDur) {
        this.colT = -1;
        for (let k = 0; k < 3; k++) pv.xfrcApplied[6 * b + k] = 0;
      }
    }

    mj.mj_step(this.plant.m, this.plant.d);
    pv.ensure();
    // seized joints do not move
    for (let j = 0; j < NJ; j++) {
      if (this.seized[j]) {
        pv.qpos[j] = this.seizedPos[j];
        pv.qvel[j] = 0;
      }
    }
  }

  private voltageScaleUpdate(uMax: number): void {
    const dt = DT;
    const lim = this.lim;
    // DC-link minimum-voltage limiter (heavy drives): less speed → less acceleration power → less droop.
    let target = 1;
    if (this.P.dcLink) {
      const vr = this.P.dcLink.rectifierFactor * this.mainsV * (this.env.phaseLoss ? 0.85 : 1);
      const margin = clamp((vr - lim.busStopLowV) / Math.max(1, lim.busWarnLowV - lim.busStopLowV), 0, 1);
      target = 0.35 + 0.65 * margin;
      if (this.busV < lim.busStopLowV + 8) target = Math.min(target, this.voltScale - 0.05);
    }
    // motor back-EMF headroom (any drive): saturating motors force the program slower
    if (uMax > 0.965) target = Math.min(target, this.voltScale - 0.05);
    else if (uMax > 0.93) target = Math.min(target, this.voltScale);
    target = clamp(target, 0.25, 1);
    if (this.voltScale > target) this.voltScale = Math.max(target, this.voltScale - 1.2 * dt);
    else this.voltScale = Math.min(target, this.voltScale + 0.1 * dt);
    const c = Math.min(this.ctrlTarget, this.voltScale);
    // smooth change of the controller scale
    if (this.ctrlScale < c) this.ctrlScale = Math.min(c, this.ctrlScale + 0.3 * dt);
    else this.ctrlScale = Math.max(c, this.ctrlScale - 1.5 * dt);
  }

  /* ── category-0 braking (servo off, brakes closing on a moving arm) ── */

  private brakeStep(): void {
    const pv = this.plant.v;
    const jp = this.jp;
    const dt = DT;
    this.brakingT += dt;
    let allLocked = true;
    for (let j = 0; j < NJ; j++) {
      const qd = pv.qvel[j];
      if (this.locked[j] || this.seized[j]) continue;
      const hold = brakeHolding(jp, j, this.d(j, C_BRAKE), this.slipMode[j] === 1);
      if (Math.abs(qd) < 0.01 && hold > 0.3 * jp.brakeHold[j]) {
        this.locked[j] = 1;
        this.lockPos[j] = pv.qpos[j];
        continue;
      }
      allLocked = false;
      frictionCoeffs(jp, j, this.th[j].th, this.lube[j], this.d(j, C_GEAR), this.d(j, C_BEAR), this.fcScratch);
      const f = hold + this.fcScratch.fc;
      let gen = -Math.sign(qd) * f - this.fcScratch.fv * qd;
      if (this.abb && j === 1) gen += balancerTorqueDamaged(pv.qpos[1], this.d(1, C_BAL));
      pv.qfrcApplied[j] = gen;
      this.tauMotor[j] = 0;
    }
    for (let j = 0; j < NJ; j++) if (this.locked[j] || this.seized[j]) pv.qfrcApplied[j] = 0;
    if (allLocked || this.brakingT > 2) {
      this.braking = false;
      this.freeze();
      return;
    }
    const before = this.heldQ;
    for (let j = 0; j < NJ; j++) before[j] = pv.qvel[j];
    this.plant.mj.mj_step(this.plant.m, this.plant.d);
    pv.ensure();
    for (let j = 0; j < NJ; j++) {
      if (this.locked[j] || this.seized[j]) {
        pv.qpos[j] = this.seized[j] ? this.seizedPos[j] : this.lockPos[j];
        pv.qvel[j] = 0;
      } else if (before[j] * pv.qvel[j] < 0) {
        // brake friction reversed the joint within the step: it sticks
        this.locked[j] = 1;
        this.lockPos[j] = pv.qpos[j];
        pv.qvel[j] = 0;
      }
    }
  }

  private freeze(): void {
    const pv = this.plant.v;
    pv.ensure();
    this.frozen = true;
    for (let j = 0; j < NJ; j++) {
      pv.qvel[j] = 0;
      pv.qacc[j] = 0;
      pv.qfrcApplied[j] = 0;
      this.locked[j] = 0;
      this.slipVel[j] = 0;
      this.sagStart[j] = pv.qpos[j];
      this.tauMotor[j] = 0;
    }
    this.checkBrakes(true);
  }

  /* ── brakes engaged: arm frozen, a slipping brake lets its joint sag (1-DOF, other joints held) ── */

  private frozenStep(): void {
    const pv = this.plant.v;
    const jp = this.jp;
    const dt = DT;
    let any = false;
    for (let j = 0; j < NJ; j++) if (this.slipMode[j] && this.d(j, C_BRAKE) > 0.3 && !this.seized[j]) any = true;
    if (!any) return;
    // gravity torque and diagonal inertia at the current pose (actual payload)
    const q = this.heldQ;
    for (let j = 0; j < NJ; j++) q[j] = pv.qpos[j];
    const tau0 = this.plant.inverseAt(q, null, null);
    const g = this.qdMeas; // reuse as scratch (overwritten by measure())
    for (let j = 0; j < NJ; j++) g[j] = tau0[j];
    for (let j = 0; j < NJ; j++) {
      if (!this.slipMode[j] || this.d(j, C_BRAKE) <= 0.3 || this.seized[j]) continue;
      const unit = this.aRaw;
      for (let k = 0; k < NJ; k++) unit[k] = k === j ? 1 : 0;
      const t1 = this.plant.inverseAt(q, null, unit);
      const M = Math.max(jp.armature[j], t1[j] - g[j]);
      let net = -g[j];
      if (this.abb && j === 1) net += balancerTorqueDamaged(q[1], this.d(1, C_BAL));
      frictionCoeffs(jp, j, this.th[j].th, this.lube[j], this.d(j, C_GEAR), this.d(j, C_BEAR), this.fcScratch);
      const hold = brakeHolding(jp, j, this.d(j, C_BRAKE), true) + this.fcScratch.fc;
      let v = this.slipVel[j];
      if (Math.abs(v) < 1e-5) {
        if (Math.abs(net) <= hold) {
          this.slipVel[j] = 0;
          continue;
        }
        v = 0;
      }
      const dir = Math.abs(v) > 1e-5 ? Math.sign(v) : Math.sign(net);
      const acc = (net - hold * dir - this.fcScratch.fv * v) / M;
      let vn = v + acc * dt;
      if (v !== 0 && vn * v < 0) vn = 0;
      let qn = q[j] + vn * dt;
      const lo = this.P.planLower[j];
      const hi = this.P.planUpper[j];
      if (qn < lo || qn > hi) {
        qn = clamp(qn, lo, hi);
        vn = 0;
      }
      this.slipVel[j] = vn;
      pv.qpos[j] = qn;
      q[j] = qn;
      const sag = Math.abs(qn - this.sagStart[j]);
      if (sag > 0.0175 && this.state.mode !== 'fault') {
        this.warn('brake', true, false, 'brake_test_failed', j, 0, 100, '%');
        this.brakeTestFailed = true;
        this.raiseStop('brake_fault', j, true, 1, sag, 0.0175, 'rad');
      }
    }
    this.plant.mj.mj_kinematics(this.plant.m, this.plant.d);
  }

  /* ── measurement (motor-side encoder, current sensor) ── */

  private measure(): void {
    const pv = this.plant.v;
    const jp = this.jp;
    const rng = this.rng;
    const servo = this.servo;
    for (let j = 0; j < NJ; j++) {
      const tau = this.tauMotor[j];
      const de = this.d(j, C_ENC);
      const sig = encoderNoise(jp, j === j ? de : 0, this.model);
      if (this.glitchLeft[j] > 0) {
        this.glitchLeft[j]--;
        if (this.glitchLeft[j] === 0) this.glitchOff[j] = 0;
      } else if (de > 0 && rng.next() < encoderGlitchProb(de)) {
        this.glitchOff[j] = (rng.next() < 0.5 ? -1 : 1) * (0.004 + 0.02 * rng.next()) * de;
        this.glitchLeft[j] = 2 + Math.floor(rng.next() * 4);
        this.noteGlitch(j);
      }
      const dropping = this.dropLeft[j] > 0;
      if (!dropping) {
        const dc = this.calib[j] - this.calibEff[j];
        this.calibEff[j] = servo ? this.calibEff[j] + clamp(dc, -0.05 * DT, 0.05 * DT) : this.calib[j];
        this.qMeas[j] = pv.qpos[j] + wearDeflection(jp, j, this.d(j, C_GEAR), tau) + this.calibEff[j] + sig * rng.gauss() + this.glitchOff[j];
        this.qdMeas[j] = pv.qvel[j] + sig * 40 * rng.gauss();
      }
      // cable fatigue: pose-dependent communication dropouts
      const dc = this.d(j, C_CABLE);
      if (servo && dc > 0 && !dropping) {
        const bend = cableBend(pv.qpos[j], this.cableMid[j], this.cableHalf[j]);
        if (rng.next() < cableDropProb(dc, bend)) {
          this.dropLeft[j] = 3 + Math.floor(rng.next() * 6);
          this.dropAge[j] = 0;
          this.noteDrop(j);
        }
      }
      const n = jp.ratio[j];
      const th = this.th[j];
      const ktEff = jp.kt[j] * ktTempFactor(th.tw) * motorKtFactor(this.d(j, C_MOTOR));
      const rEff = jp.rCu[j] * rTempFactor(th.tw) * motorRFactor(this.d(j, C_MOTOR));
      const I = servo ? tau / (n * ktEff) : 0;
      const In = servo ? I + jp.currentNoiseA[j] * rng.gauss() : 0;
      this.current[j] = In;
      this.torqueMeas[j] = In * n * jp.kt[j] * ktTempFactor(th.tw);
      this.voltage[j] = servo ? rEff * I + jp.ke[j] * n * pv.qvel[j] : 0;
    }
  }

  /* ── electrical: joint power, bus, mains, expected (twin) values ── */

  private electrical(): void {
    const pv = this.plant.v;
    const jp = this.jp;
    const P = this.P;
    const servo = this.servo;
    // mains unbalance loads the rectifier (cabinet), not the inverter-fed servo windings: 2·u² % extra rectifier loss
    const unbExtra = this.abb ? (2 * this.env.phaseUnbalancePct ** 2) / 100 : 0;
    const unb = 1;
    let pdc = 0;
    let pdcExp = 0;
    let i2 = 0;
    const dt = DT;
    const ke = dt / this.emaTau;
    for (let j = 0; j < NJ; j++) {
      const n = jp.ratio[j];
      const th = this.th[j];
      const qd = pv.qvel[j];
      const wm = n * qd;
      if (servo) {
        const ktEff = jp.kt[j] * ktTempFactor(th.tw) * motorKtFactor(this.d(j, C_MOTOR));
        const rEff = jp.rCu[j] * rTempFactor(th.tw) * motorRFactor(this.d(j, C_MOTOR));
        const tm = this.tauMotor[j];
        const I = tm / (n * ktEff);
        const pMech = tm * qd;
        const pCu = I * I * rEff * unb;
        const pFe = jp.kIron[j] * wm * wm;
        pdc += pMech + pCu + pFe + P.driveLossFrac * Math.abs(pMech) + P.driveIdleW;
        i2 += I * I;
        this.emaPw[j] += (pCu + pFe - this.emaPw[j]) * ke;
        const fl = jp.gearHeatToHousing * Math.abs(this.fricAct[j] * qd);
        this.emaPh[j] += (fl - this.emaPh[j]) * ke;
        this.emaFric[j] += (Math.abs(this.fricAct[j]) - this.emaFric[j]) * ke;
        // twin: expected torque / current / losses for the commanded motion
        const tt = this.thTwin[j];
        frictionCoeffs(jp, j, tt.th, 1, 0, 0, this.fcTw);
        const fe = this.twinFriction(this.fcTw, j, this.tauRb[j]);
        this.fricExp[j] = fe;
        const te = this.tauRb[j] + fe;
        this.tauExp[j] = te;
        const ktN = jp.kt[j] * ktTempFactor(tt.tw);
        const Ie = te / (n * ktN);
        this.curExp[j] = Ie;
        const pe = te * this.qdRef[j] + Ie * Ie * jp.rCu[j] * rTempFactor(tt.tw) + jp.kIron[j] * (n * this.qdRef[j]) ** 2;
        pdcExp += pe + P.driveLossFrac * Math.abs(te * this.qdRef[j]) + P.driveIdleW;
        this.emaPwExp[j] += (Ie * Ie * jp.rCu[j] * rTempFactor(tt.tw) + jp.kIron[j] * (n * this.qdRef[j]) ** 2 - this.emaPwExp[j]) * ke;
        this.emaPhExp[j] += (jp.gearHeatToHousing * Math.abs(fe * this.qdRef[j]) - this.emaPhExp[j]) * ke;
        this.emaFricExp[j] += (Math.abs(fe) - this.emaFricExp[j]) * ke;
        // duty statistics for gear life and load factor
        const w = Math.abs(qd);
        const ta = Math.abs(tm);
        this.lifeW[j] += w * dt;
        this.lifeWT[j] += w * ta ** jp.gear.exponent * dt;
        this.lifeT[j] += dt;
        this.rmsAcc[j] += tm * tm * dt;
        const wx = Math.abs(this.qdRef[j]);
        this.lifeWx[j] += wx * dt;
        this.lifeWTx[j] += wx * Math.abs(te) ** jp.gear.exponent * dt;
        this.lifeTx[j] += dt;
      } else {
        this.emaPw[j] -= this.emaPw[j] * ke;
        this.emaPh[j] -= this.emaPh[j] * ke;
        this.emaPwExp[j] -= this.emaPwExp[j] * ke;
        this.emaPhExp[j] -= this.emaPhExp[j] * ke;
        this.tauExp[j] = 0;
        this.curExp[j] = 0;
        this.fricExp[j] = 0;
        this.fricAct[j] = 0;
      }
    }
    if (servo) this.rmsT += dt;
    this.pDc = pdc;
    this.pDcExp = pdcExp;
    const pm = this.env.powerOn ? this.mainsFromDc(pdc, servo) : 0;
    const pmExp = this.env.powerOn ? this.mainsFromDc(pdcExp, servo) : 0;
    this.pMains = pm;
    this.pMainsExp = pmExp;
    if (Number.isFinite(pm)) {
      this.cycleEnergyJ += pm * dt;
      this.emaPower += (pm - this.emaPower) * ke;
    }
    if (Number.isFinite(pmExp)) {
      this.cycleEnergyExpJ += pmExp * dt;
      this.emaPowerExp += (pmExp - this.emaPowerExp) * ke;
    }
    // controller cabinet / control box losses (incl. energy eater / bleeder share)
    const regen = Math.max(0, -pdc);
    const cab = P.cabinet.baseLossW + P.cabinet.currentLossW_A2 * i2 + 0.02 * Math.max(0, pdc) * unbExtra + (this.abb ? 0.05 : 0.6) * regen;
    void unb;
    this.emaCab += (cab - this.emaCab) * ke;
  }

  /** Mains power from the DC-side demand (regeneration is burnt in the energy eater / bleeder). */
  private mainsFromDc(pdc: number, servoOn: boolean): number {
    const P = this.P;
    let brakes = 0;
    if (servoOn) for (let j = 0; j < NJ; j++) brakes += P.brakeCoilW[j];
    if (P.psu) return P.controllerBaseW + Math.max(0, pdc) / P.psu.efficiency;
    return P.controllerBaseW + brakes + Math.max(0, pdc) / 0.97;
  }

  /** DC bus: UR 48 V supply with power limit; ABB rectifier + DC-link capacitor + chopper. */
  private updateBus(): void {
    const P = this.P;
    const env = this.env;
    const pu = clamp(finite(env.supplyVoltagePu, 1), 0, 2);
    this.mainsV = env.powerOn ? this.spec.supply.nominalV * pu : 0;
    const pdc = this.pDc;
    if (P.psu) {
      const ps = P.psu;
      const ok = env.powerOn && this.mainsV >= ps.minV && this.mainsV <= ps.maxV * 1.05;
      this.psuOk = ok;
      if (!ok) {
        this.busV = Math.max(0, this.busV - 400 * DT);
        return;
      }
      const pMax = ps.powerW * Math.min(1, this.mainsV / ps.fullPowerV);
      let v = P.supply.busNominalV - (ps.droopOhm * Math.max(0, pdc)) / Math.max(10, this.busV);
      if (pdc > pMax) v = Math.min(v, (P.supply.busNominalV * pMax) / pdc);
      if (pdc < 0) v = P.supply.busNominalV + 3 * (1 - Math.exp(pdc / 300));
      this.busV = v + (this.busV - v) * 0.8;
      return;
    }
    const dl = P.dcLink!;
    let vr = dl.rectifierFactor * this.mainsV;
    if (env.phaseLoss) vr *= 0.85;
    if (!env.powerOn) vr = 0;
    let v = this.busV;
    const iLoad = pdc / Math.max(50, v);
    if (pdc >= 0 && v <= vr + 0.5) {
      v = vr - dl.sourceOhm * iLoad;
    } else {
      const iChop = v > dl.chopperV ? v / dl.chopperOhm : 0;
      v += (DT * (-iLoad - iChop)) / dl.capacitanceF;
      const floor = vr - dl.sourceOhm * Math.max(0, iLoad);
      if (v < floor) v = floor;
    }
    this.busV = clamp(v, 0, 900);
    if (this.busV > this.busPeak) this.busPeak = this.busV;
    // supply-side level for the low-voltage supervision (regeneration bumps above the rectifier ignored)
    this.busAvg += (Math.min(this.busV, vr) - this.busAvg) * (DT / 0.4);
  }

  /* ── fast supervision (per step) ── */

  private superviseFast(): void {
    if (this.state.mode === 'maintenance' && this.maint !== 'to-service' && this.maint !== 'returning') return;
    const jp = this.jp;
    const lim = this.lim;
    const dt = DT;
    const pv = this.plant.v;
    if (this.blankT > 0) {
      this.blankT -= dt;
      for (let j = 0; j < NJ; j++) {
        this.resSlow[j] = this.tauCmd[j] - this.tauFF[j];
        this.colCount[j] = 0;
        this.satTime[j] = 0;
        this.fwTime[j] = 0;
      }
      return;
    }
    // a communication dropout (cable) disturbs the servo; any trip during or right after it is a communication loss
    let comm = -1;
    for (let j = 0; j < NJ; j++) {
      this.dropAge[j] += dt;
      if (this.dropAge[j] < 0.15) comm = j;
    }
    if (comm >= 0) {
      for (let j = 0; j < NJ; j++) {
        const afe = Math.abs(this.qMeas[j] - this.qRef[j]);
        if (afe > lim.followStopRad) {
          this.raiseStop('communication_loss', comm, this.d(comm, C_CABLE) >= 0.95, 0, afe, lim.followStopRad, 'rad');
          return;
        }
        this.colCount[j] = 0;
        this.satTime[j] = 0;
      }
      return;
    }
    for (let j = 0; j < NJ; j++) {
      const fe = this.qMeas[j] - this.qRef[j];
      const afe = Math.abs(fe);
      const qdAbs = Math.abs(pv.qvel[j]);
      // a jammed joint: no motion although motion is commanded and the drive pushes at its limit
      const jammed = qdAbs < 0.002 && Math.abs(this.qdRef[j]) > 0.005;
      if (this.satFlag[j]) this.satTime[j] += dt;
      else this.satTime[j] = 0;
      if (this.satTime[j] > 0.06 && jammed && afe > lim.followWarnRad * 0.5) {
        this.raiseStop('joint_seized', j, true, 0, afe, lim.followStopRad, 'rad');
        return;
      }
      // collision: high-passed residual of the feedback torque (voltage saturation excluded: that is a supply problem)
      const res = this.tauCmd[j] - this.tauFF[j];
      this.resSlow[j] += (res - this.resSlow[j]) * (dt / 1.0);
      const hp = res - this.resSlow[j];
      if (!this.satVolt[j] && Math.abs(hp) > this.P.collisionFrac * jp.torquePeak[j]) {
        this.colCount[j]++;
        if (this.colCount[j] >= 4) {
          if (jammed) {
            this.raiseStop('joint_seized', j, true, 0, Math.abs(hp), this.P.collisionFrac * jp.torquePeak[j], 'N·m');
            return;
          }
          const est = Math.abs(this.payloadEst);
          const cfg = (this.toolKg + this.partKg) * this.cfgFactor;
          const payload = this.colT < 0 && est > Math.max(lim.payloadWarnKg, lim.payloadWarnFrac * cfg);
          this.raiseStop(payload ? 'payload_mismatch' : 'collision', j, false, 0, Math.abs(hp), this.P.collisionFrac * jp.torquePeak[j], 'N·m');
          return;
        }
      } else this.colCount[j] = 0;
      if (afe > lim.followStopRad) {
        // a deviation that comes with a collision-size torque residual is reported as the collision it is
        const hit = this.colCount[j] > 0 && !jammed;
        this.raiseStop(jammed ? 'joint_seized' : hit ? 'collision' : 'following_error', j, jammed, 0, afe, lim.followStopRad, 'rad');
        return;
      }
      if (afe > lim.followWarnRad) this.fwTime[j] += dt;
      else this.fwTime[j] = Math.max(0, this.fwTime[j] - dt);
      if (this.satTime[j] > lim.overloadS && !this.satVolt[j]) {
        this.raiseStop('overload', j, false, 0, Math.abs(this.tauCmd[j]), jp.torquePeak[j], 'N·m');
        return;
      }
      // static residual (integral action) during dwells → payload estimate
      if (Math.abs(this.qdRef[j]) < 1e-4) this.resDwell[j] += (res - this.resDwell[j]) * (dt / 0.15);
    }
  }

  /* ═════════════════════════════════════ cycle recording ═════════════════════════════════════ */

  private recordStep(): void {
    // fast history at 50 Hz
    if (this.stepCount % FAST_EVERY === 0) this.pushFast();
    if (!this.servo || this.refMode !== REF_PROGRAM || this.pauseLeft > 0) return;
    const T = this.variant.duration;
    const dtRec = T / REC_N;
    while (this.recK < REC_N && this.progT >= this.recK * dtRec) {
      const k = this.recK++;
      if (!this.recValid) continue;
      const r = this.rec;
      for (let j = 0; j < NJ; j++) {
        r.qTarget[j][k] = this.qRefCtl[j];
        r.current[j][k] = this.current[j];
        r.currentExpected[j][k] = this.curExp[j];
        r.followErr[j][k] = this.qMeas[j] - this.qRef[j];
        r.qdRef[j][k] = this.vFric[j];
        r.tauExp[j][k] = this.tauExp[j];
        r.ktTw[j][k] = this.jp.kt[j] * ktTempFactor(this.thTwin[j].tw);
        r.tempH[j][k] = this.th[j].th;
      }
      r.react0[k] = this.tauFF[0];
      r.react1[k] = this.tauFF[1];
    }
  }

  private finalizeRecord(): void {
    const ok = this.recValid && this.recK >= REC_N;
    if (ok) {
      const r = this.rec;
      const cp = (rows: Float32Array[]) => rows.map((a) => new Float32Array(a));
      this.lastCycle = {
        cycle: this.state.task.cycles + 1,
        dt: this.variant.duration / REC_N,
        n: REC_N,
        qTarget: cp(r.qTarget),
        current: cp(r.current),
        currentExpected: cp(r.currentExpected),
        followErr: cp(r.followErr),
      };
      this.lastExtra = {
        qdRef: cp(r.qdRef),
        tauExp: cp(r.tauExp),
        ktTw: cp(r.ktTw),
        tempH: cp(r.tempH),
        react0: new Float32Array(r.react0),
        react1: new Float32Array(r.react1),
      };
    }
    this.recK = 0;
    this.recValid = true;
  }

  private pushFast(): void {
    const h = this.history;
    const t = this.tReal;
    const pv = this.plant.v;
    const q = h.fastRow('q');
    const qt = h.fastRow('qTarget');
    const qd = h.fastRow('qd');
    const fe = h.fastRow('followErr');
    const tq = h.fastRow('torque');
    const tqe = h.fastRow('torqueExpected');
    const cu = h.fastRow('current');
    const cue = h.fastRow('currentExpected');
    const vo = h.fastRow('voltage');
    this.computeTcpError();
    for (let j = 0; j < NJ; j++) {
      const i = j + 1;
      q[i].push(t, this.qMeas[j]);
      qt[i].push(t, this.qRef[j]);
      qd[i].push(t, pv.qvel[j]);
      fe[i].push(t, this.servo ? this.qMeas[j] - this.qRef[j] : 0);
      tq[i].push(t, this.torqueMeas[j]);
      tqe[i].push(t, this.tauExp[j]);
      cu[i].push(t, this.current[j]);
      cue[i].push(t, this.curExp[j]);
      vo[i].push(t, this.voltage[j]);
    }
    h.fastRow('power')[0].push(t, this.pMains);
    h.fastRow('powerExpected')[0].push(t, this.pMainsExp);
    h.fastRow('busV')[0].push(t, this.busV);
    h.fastRow('tcpError')[0].push(t, this.tcpErr);
  }

  /** Tool-point deviation from the commanded path, mm (plant vs twin at the same instant + base tilt, heat growth, floor). */
  private computeTcpError(): void {
    const pv = this.plant.v;
    const tv = this.twin.v;
    const sid = this.plant.siteTcp;
    const L = this.tool.tcpOffset;
    const px = pv.siteXpos[3 * sid] + L * pv.siteXmat[9 * sid + 2];
    const py = pv.siteXpos[3 * sid + 1] + L * pv.siteXmat[9 * sid + 5];
    const pz = pv.siteXpos[3 * sid + 2] + L * pv.siteXmat[9 * sid + 8];
    this.tcpVec[0] = px;
    this.tcpVec[1] = py;
    this.tcpVec[2] = pz;
    let dev = this.tcpDevHeld;
    if (this.servo) {
      const tx = tv.siteXpos[3 * sid] + L * tv.siteXmat[9 * sid + 2];
      const ty = tv.siteXpos[3 * sid + 1] + L * tv.siteXmat[9 * sid + 5];
      const tz = tv.siteXpos[3 * sid + 2] + L * tv.siteXmat[9 * sid + 8];
      dev = Math.hypot(px - tx, py - ty, pz - tz);
      this.tcpDevHeld = dev;
    }
    const rh = Math.hypot(px, py);
    const r = Math.hypot(px, py, pz);
    const mount = Math.hypot(this.mount0.th * rh, this.mount1.th * r);
    let tMeas = 0;
    let tExp = 0;
    for (let j = 0; j < NJ; j++) {
      tMeas += this.th[j].th;
      tExp += this.thTwin[j].th;
    }
    const growth = this.P.thermalGrowthMPerK * ((tMeas - tExp) / NJ);
    const floor = (this.env.floorVibrationMmS * this.P.floorTransmissibility[5] * (1 + 4 * this.d(0, C_MOUNT))) / (2 * Math.PI * 15) / 1000;
    const e = Math.sqrt((dev + Math.abs(growth)) ** 2 + mount * mount + floor * floor) * 1000;
    this.tcpErr = finite(e);
    if (this.servo && this.refMode === REF_PROGRAM) {
      this.tcpErrAcc += this.tcpErr;
      this.tcpErrN++;
    }
  }

  /* ═════════════════════════════════════ per-frame (slow) ═════════════════════════════════════ */

  private frameUpdate(realDt: number, simDt: number): void {
    this.plant.v.ensure();
    this.twin.v.ensure();
    sanitizeEnv(this.env);
    this.heal();
    const amb = clamp(finite(this.env.ambientC, 23), -60, 120);
    const running = this.servo && !this.stopping && this.state.mode !== 'maintenance';
    this.slowPhysics(simDt, running);
    this.superviseSlow(amb, realDt);
    this.updateCtrlTarget(amb);
    this.fillState(realDt, amb);
    this.pushSlow(false);
  }

  /** Heat, energy, hours, wear, life and damage growth over `simDt` sim seconds (exact for any step length). */
  private slowPhysics(simDt: number, running: boolean): void {
    const env = this.env;
    const jp = this.jp;
    const P = this.P;
    const dtH = simDt / 3600;
    const amb = clamp(finite(env.ambientC, 23), -60, 120);
    const dust = clamp(finite(env.dust, 0), 0, 1);
    const dustF = 1 - 0.45 * dust;

    // thermal (exact exponential step in sim time)
    for (let j = 0; j < NJ; j++) {
      const rha = jp.rthHousingAmbient[j] / Math.max(0.05, this.cooling[j] * dustF);
      stepTwoNode(this.th[j], amb, this.emaPw[j], this.emaPh[j], jp.cWinding[j], jp.cHousing[j], jp.rthWindingHousing[j], rha, simDt);
      const rhaT = jp.rthHousingAmbient[j] / (1 - 0.45 * LAYOUT.environment.dust);
      stepTwoNode(this.thTwin[j], amb, this.emaPwExp[j], this.emaPhExp[j], jp.cWinding[j], jp.cHousing[j], jp.rthWindingHousing[j], rhaT, simDt);
    }
    this.cabT = stepOneNode(this.cabT, amb, this.emaCab, P.cabinet.c, P.cabinet.rth / Math.max(0.05, this.cabCooling * dustF), simDt);
    this.updateLife();

    // energy and hours (sim time)
    if (env.powerOn) {
      const e = (this.emaPower / 1000) * dtH;
      if (Number.isFinite(e) && e >= 0) this.state.energyKWh += e;
      if (Number.isFinite(dtH)) this.state.operatingHours += dtH;
    }

    // wear, life and damage growth (sim time)
    for (let j = 0; j < NJ; j++) {
      if (running) this.gearLife[j] += this.lifeRate[j] * dtH;
      const k = j * NC;
      const th = this.th[j];
      const lq = this.lube[j];
      // natural degradation (tiny at healthy duty)
      // natural (non-scenario) ageing: a few percent per year at healthy duty, never enough to trip a protection
      if (running) {
        this.dmg[k + C_GEAR] += 0.1 * this.lifeRate[j] * (1 + (1 - lq)) * dtH;
        this.dmg[k + C_BEAR] += ((0.05 * (1 + 4 * dust)) / 40000) * dtH;
        this.dmg[k + C_CABLE] += (0.05 / 40000) * dtH;
        const lGrease = 20000 * 2 ** ((40 - th.th) / 15);
        this.lube[j] = Math.max(0, lq - (0.08 / lGrease) * dtH);
      }
      const lIns = 30000 * 2 ** ((130 - th.tw) / 10);
      this.dmg[k + C_MOTOR] += (0.5 / lIns) * dtH;
      if (th.th > 80) this.dmg[k + C_BRAKE] += ((th.th - 80) / 40 / 8000) * dtH;
      for (let c = 0; c < NC; c++) {
        const r = this.rate[k + c];
        if (r !== 0) this.dmg[k + c] += r * dtH;
        const v = this.dmg[k + c];
        this.dmg[k + c] = v > 1 ? 1 : v < 0 ? 0 : v;
      }
      if (this.dmg[k + C_BEAR] >= 0.98 && !this.seized[j]) this.seizeJoint(j);
    }
  }

  /**
   * Fast-forward one chunk of `hours` of continuous operation at the present duty (Test Lab time jumps): the loss
   * averages of the last cycle drive heat; wear, damage growth, energy and hours accumulate; the slow supervision runs,
   * and a stop that fires completes at once (the arm stays where it is, losses drop to standstill).
   */
  ffChunk(hours: number): void {
    this.plant.v.ensure();
    this.twin.v.ensure();
    sanitizeEnv(this.env);
    this.heal();
    const h = clamp(finite(hours), 0, 1e5);
    if (h <= 0) return;
    const amb = clamp(finite(this.env.ambientC, 23), -60, 120);
    const running = this.servo && !this.stopping && this.state.mode !== 'maintenance';
    if (!this.servo) {
      for (let j = 0; j < NJ; j++) {
        this.emaPw[j] = 0;
        this.emaPh[j] = 0;
        this.emaPwExp[j] = 0;
        this.emaPhExp[j] = 0;
      }
      this.emaPower = this.env.powerOn ? this.mainsFromDc(0, false) : 0;
      this.emaPowerExp = this.emaPower;
      this.emaCab = this.P.cabinet.baseLossW;
    }
    this.slowPhysics(h * 3600, running);
    if (running) {
      this.cyclesFrac += (h * 3600 * clamp(this.override * this.ctrlScale, 0.05, 1.2)) / Math.max(1, this.program.duration + this.cyclePause);
      const whole = Math.floor(this.cyclesFrac);
      this.state.task.cycles += whole;
      this.cyclesFrac -= whole;
    }
    this.superviseSlow(amb, 0);
    if (this.stopping || this.braking) this.engageBrakes();
    this.updateCtrlTarget(amb);
    this.ctrlScale = Math.min(this.ctrlTarget, this.voltScale);
    this.fillState(1e3, amb);
    this.pushSlow(true);
    this.blank(0.4);
  }

  /** Self-healing: a non-finite running average or total never survives a frame. */
  private heal(): void {
    for (const k of HEAL_ARRAYS) {
      const a = this[k] as Float64Array;
      for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) a[i] = 0;
    }
    if (!Number.isFinite(this.emaCab)) this.emaCab = this.P.cabinet.baseLossW;
    if (!Number.isFinite(this.emaPower)) this.emaPower = 0;
    if (!Number.isFinite(this.emaPowerExp)) this.emaPowerExp = 0;
    if (!Number.isFinite(this.cycleEnergyJ)) this.cycleEnergyJ = 0;
    if (!Number.isFinite(this.cycleEnergyExpJ)) this.cycleEnergyExpJ = 0;
    if (!Number.isFinite(this.busV)) this.busV = this.P.supply.busNominalV;
    if (!Number.isFinite(this.busAvg)) this.busAvg = this.busV;
    if (!Number.isFinite(this.cabT)) this.cabT = this.env.ambientC;
    const st = this.state;
    if (!Number.isFinite(st.energyKWh)) st.energyKWh = 0;
    if (!Number.isFinite(st.operatingHours)) st.operatingHours = START_HOURS[this.cell.robotId] ?? 0;
    for (const js of st.joints) {
      if (!Number.isFinite(js.vibrationMmS)) js.vibrationMmS = this.P.vibrationBase;
      if (!Number.isFinite(js.vibrationExpectedMmS)) js.vibrationExpectedMmS = this.P.vibrationBase;
    }
  }

  private updateCtrlTarget(amb: number): void {
    const lim = this.lim;
    let t = 1;
    for (let j = 0; j < NJ; j++) {
      const tw = this.th[j].tw;
      if (tw > lim.windingWarnC) t = Math.min(t, 1 - (0.5 * (tw - lim.windingWarnC)) / Math.max(1, lim.windingStopC - lim.windingWarnC));
    }
    if (lim.ambientSlowC !== undefined && amb > lim.ambientSlowC) {
      const f = clamp((amb - lim.ambientSlowC) / Math.max(1, lim.ambientWarnHighC - lim.ambientSlowC), 0, 1);
      t = Math.min(t, 1 - f * (1 - (lim.ambientSlowScale ?? 0.7)));
    }
    if (this.brakeTestFailed && this.abb) t = Math.min(t, 0.25);
    this.ctrlTarget = clamp(t, 0.2, 1);
  }

  /* ── slow supervision: temperatures, ambient, supply, payload, brakes, counters ── */

  private superviseSlow(amb: number, realDt: number): void {
    const lim = this.lim;
    const env = this.env;
    const st = this.state;
    const pu = this.spec.supply.nominalV > 0 ? this.mainsV / this.spec.supply.nominalV : 0;

    // power
    if (!env.powerOn) {
      if (st.mode === 'maintenance') {
        if (this.servo) this.stopNow(null, -1, null, 0);
      } else if (st.mode !== 'powered_off') {
        this.stopNow('power_loss', -1, 'powered_off', 0);
      }
      return;
    }
    if (st.mode === 'powered_off') {
      st.mode = 'idle';
      st.stopReason = 'power_loss';
      this.emit('info', 'power_loss', -1);
    }

    // warnings
    let hot = false;
    for (let j = 0; j < NJ; j++) {
      const tw = this.th[j].tw;
      this.warn(`temp${j}`, tw > lim.windingWarnC, tw < lim.windingWarnC - 3, 'temperature_high', j, tw, lim.windingWarnC, '°C');
      if (tw > lim.windingWarnC) hot = true;
    }
    this.warn('cab', this.cabT > lim.cabinetWarnC, this.cabT < lim.cabinetWarnC - 3, 'temperature_high', -1, this.cabT, lim.cabinetWarnC, '°C');
    this.warn('fan', this.cabCooling < 0.5, this.cabCooling >= 0.5, 'fan_fault', -1, this.cabCooling * 100, 50, '%');
    const ambOut = amb > lim.ambientWarnHighC || amb < lim.ambientWarnLowC;
    this.warn('amb', ambOut, !ambOut, 'ambient_out_of_range', -1, amb, amb > lim.ambientWarnHighC ? lim.ambientWarnHighC : lim.ambientWarnLowC, '°C');
    if (this.abb) {
      const vLow = this.busAvg < lim.busWarnLowV || this.voltScale < 0.97;
      const clear = this.busAvg > lim.busWarnLowV + 12 && this.voltScale > 0.995;
      this.warn('vlow', vLow, clear, 'voltage_low', -1, Math.min(this.busAvg, this.busV), lim.busWarnLowV, 'V');
    } else {
      const vLow = pu < lim.mainsWarnLowPu || this.busV < lim.busWarnLowV;
      const clear = pu > lim.mainsWarnLowPu + 0.03 && this.busV > lim.busWarnLowV + 1;
      this.warn('vlow', vLow, clear, 'voltage_low', -1, pu < lim.mainsWarnLowPu ? this.mainsV : this.busV, pu < lim.mainsWarnLowPu ? this.spec.supply.nominalV * lim.mainsWarnLowPu : lim.busWarnLowV, 'V');
    }
    const vHigh = pu > lim.mainsWarnHighPu || this.busPeak > lim.busWarnHighV;
    const vHighClear = pu < lim.mainsWarnHighPu - 0.02 && this.busPeak < lim.busWarnHighV - 10;
    this.warn('vhigh', vHigh, vHighClear, 'voltage_high', -1, this.abb ? Math.max(this.busPeak, this.busV) : this.mainsV, this.abb ? lim.busWarnHighV : this.spec.supply.nominalV * lim.mainsWarnHighPu, 'V');
    this.busPeak = this.busV;
    for (let j = 0; j < NJ; j++) {
      this.warn(`fe${j}`, this.fwTime[j] > 0.05, this.fwTime[j] <= 0, 'position_deviation', j, Math.abs(this.qMeas[j] - this.qRef[j]), lim.followWarnRad, 'rad');
      this.warn(`load${j}`, this.loadFactor[j] > 1.05, this.loadFactor[j] < 1.0, 'overload', j, this.loadFactor[j] * 100, 100, '%');
    }
    const reduced = this.ctrlScale < 0.97;
    this.warn('slow', reduced && (st.mode === 'running' || st.mode === 'reduced'), !reduced, 'speed_reduced', -1, this.ctrlScale * 100, 100, '%');

    // payload estimate from the static residual during dwells
    this.updatePayloadEstimate(realDt);
    const cfg = (this.toolKg + this.partKg) * this.cfgFactor;
    const est = Math.abs(this.payloadEst);
    const pWarn = Math.max(lim.payloadWarnKg, lim.payloadWarnFrac * cfg);
    const pStop = Math.max(lim.payloadStopKg, lim.payloadStopFrac * cfg);
    this.warn('payload', est > pWarn, est < pWarn * 0.8, 'payload_mismatch', -1, this.payloadEst, pWarn, 'kg');

    // periodic brake check (every 8 sim hours) and after each stop
    const h = this.hooks.clock.simHours;
    if (h - this.brakeCheckH > 8) this.checkBrakes(false);

    // stops (only while operating)
    const operating = st.mode === 'running' || st.mode === 'reduced';
    if (!operating) return;
    const cause = this.standingCause(false);
    if (cause) {
      this.raiseStop(cause.reason, cause.joint, cause.fault, cause.cat, cause.value, cause.limit, cause.unit);
      return;
    }
    if (est > pStop && this.payloadEstAge > 0.5) {
      this.raiseStop('payload_mismatch', -1, false, 1, this.payloadEst, pStop, 'kg');
      return;
    }
    // mode running / reduced
    st.mode = reduced || hot ? 'reduced' : 'running';
  }

  private updatePayloadEstimate(realDt: number): void {
    // only when the program is in a process dwell and the arm is still
    if (!this.servo || this.refMode !== REF_PROGRAM) return;
    const seg = this.variant.segments[this.segIdx];
    if (!seg.dwell || this.progT - seg.t0 < 0.2) {
      this.payloadEstAge = 0;
      return;
    }
    const joints = this.abb ? [2, 4] : [1, 2];
    const { jacp } = this.twin.jacobianAt(this.qRef);
    let num = 0;
    let den = 0;
    for (const j of joints) {
      const g = 9.81 * jacp[12 + j];
      num += this.resDwell[j] * g;
      den += g * g;
    }
    if (den > 1e-6) {
      const e = num / den;
      this.payloadEst += (e - this.payloadEst) * Math.min(1, realDt / 0.3);
      this.payloadEstAge += realDt;
    }
  }

  /**
   * The cause that keeps (or would put) the robot stopped right now, if any.
   * `forReset` uses the hysteresis (clear) thresholds.
   */
  private standingCause(forReset: boolean): { reason: StopReason; joint: number; fault: boolean; cat: 0 | 1; value?: number; limit?: number; unit?: string } | null {
    const lim = this.lim;
    const env = this.env;
    const amb = env.ambientC;
    const pu = this.mainsV / this.spec.supply.nominalV;
    this.plant.v.ensure();
    if (!env.powerOn) return { reason: 'power_loss', joint: -1, fault: false, cat: 0 };
    if (this.abb && env.phaseLoss) return { reason: 'phase_loss', joint: -1, fault: false, cat: 0, value: 2, limit: 3, unit: 'phases' };
    // supply
    if (this.P.psu) {
      if (!this.psuOk && this.mainsV < this.P.psu.minV) return { reason: 'undervoltage', joint: -1, fault: false, cat: 0, value: this.mainsV, limit: this.P.psu.minV, unit: 'V' };
      if (pu > lim.mainsStopHighPu) return { reason: 'overvoltage', joint: -1, fault: false, cat: 0, value: this.mainsV, limit: lim.mainsStopHighPu * this.spec.supply.nominalV, unit: 'V' };
      if (!forReset && this.busV < lim.busStopLowV) return { reason: 'undervoltage', joint: -1, fault: false, cat: 0, value: this.busV, limit: lim.busStopLowV, unit: 'V' };
    } else {
      const vr = this.P.dcLink!.rectifierFactor * this.mainsV;
      const lowV = forReset ? vr : this.busV;
      if (lowV < lim.busStopLowV + (forReset ? 10 : 0)) return { reason: 'undervoltage', joint: -1, fault: false, cat: 0, value: lowV, limit: lim.busStopLowV, unit: 'V' };
      if (pu > lim.mainsStopHighPu || (!forReset && this.busV > lim.busStopHighV)) return { reason: 'overvoltage', joint: -1, fault: false, cat: 0, value: Math.max(vr, this.busV), limit: lim.busStopHighV, unit: 'V' };
    }
    // ambient
    if (amb > lim.ambientStopHighC || amb < lim.ambientStopLowC)
      return { reason: 'ambient_out_of_range', joint: -1, fault: false, cat: 1, value: amb, limit: amb > lim.ambientStopHighC ? lim.ambientStopHighC : lim.ambientStopLowC, unit: '°C' };
    // temperatures
    for (let j = 0; j < NJ; j++) {
      const tw = this.th[j].tw;
      const thr = forReset ? lim.windingWarnC - 2 : lim.windingStopC;
      if (tw > thr) return { reason: 'motor_overtemperature', joint: j, fault: false, cat: 1, value: tw, limit: lim.windingStopC, unit: '°C' };
    }
    const cthr = forReset ? lim.cabinetWarnC - 2 : lim.cabinetStopC;
    if (this.cabT > cthr) return { reason: 'drive_overtemperature', joint: -1, fault: false, cat: 1, value: this.cabT, limit: lim.cabinetStopC, unit: '°C' };
    // hardware faults
    for (let j = 0; j < NJ; j++) {
      if (this.d(j, C_MOTOR) >= 0.97) return { reason: 'overcurrent', joint: j, fault: true, cat: 0, value: this.d(j, C_MOTOR), limit: 0.97, unit: '' };
      if (this.d(j, C_ENC) >= 0.95) return { reason: 'encoder_fault', joint: j, fault: true, cat: 0 };
      if (this.d(j, C_CABLE) >= 0.95) return { reason: 'communication_loss', joint: j, fault: true, cat: 0 };
      if (this.seized[j] && forReset) return { reason: 'joint_seized', joint: j, fault: true, cat: 0 };
    }
    if (forReset) {
      // brake that let the arm sag
      for (let j = 0; j < NJ; j++)
        if (this.slipMode[j] && this.d(j, C_BRAKE) > 0.5 && Math.abs(this.plant.v.qpos[j] - this.sagStart[j]) > 0.0175) return { reason: 'brake_fault', joint: j, fault: true, cat: 1 };
      // payload setting still wrong
      const nominal = this.toolKg + this.partKg;
      const act = nominal * this.actualFactor;
      const cfg = nominal * this.cfgFactor;
      const pStop = Math.max(lim.payloadStopKg, lim.payloadStopFrac * cfg);
      if (Math.abs(act - cfg) > pStop) return { reason: 'payload_mismatch', joint: -1, fault: false, cat: 1, value: act - cfg, limit: pStop, unit: 'kg' };
      // too many stops on one joint within 8 h (C163)
      const tooMany = this.tooManyStopsJoint();
      if (tooMany >= 0) return { reason: 'too_many_stops', joint: tooMany, fault: true, cat: 1 };
    }
    return null;
  }

  private tooManyStopsJoint(): number {
    const counts = new Array(NJ).fill(0);
    for (const s of this.stopLog) if (s.joint >= 0) counts[s.joint]++;
    for (let j = 0; j < NJ; j++) if (counts[j] > this.lim.stopsPer8h) return j;
    return -1;
  }

  /** Brake check: holding torque against the static load at the current pose (ABB cyclic brake check / UR self test). */
  private checkBrakes(atStop: boolean): void {
    this.plant.v.ensure();
    this.brakeCheckH = this.hooks.clock.simHours;
    const pv = this.plant.v;
    const q = this.heldQ;
    for (let j = 0; j < NJ; j++) q[j] = pv.qpos[j];
    const tau = this.plant.inverseAt(q, null, null);
    let failed = false;
    let worst = -1;
    let ratio = 99;
    for (let j = 0; j < NJ; j++) {
      if (!this.slipMode[j]) continue;
      let need = Math.abs(tau[j]);
      if (this.abb && j === 1) need = Math.abs(tau[1] - balancerTorqueDamaged(q[1], this.d(1, C_BAL)));
      need = Math.max(need, 0.2 * this.jp.brakeHold[j]);
      const hold = brakeHolding(this.jp, j, this.d(j, C_BRAKE), true);
      const r = hold / Math.max(1e-6, 1.2 * need);
      if (r < 1) {
        failed = true;
        if (r < ratio) {
          ratio = r;
          worst = j;
        }
      }
    }
    this.warn('brake', failed, !failed, 'brake_test_failed', worst, Math.min(ratio, 99) * 100, 100, '%');
    this.brakeTestFailed = failed;
    // far below the static need: the controller declares the brake failed (UR C350, ABB 37101)
    if (failed && ratio < 0.6) this.raiseStop('brake_fault', worst, true, 1, ratio * 100, 60, '%');
    void atStop;
  }

  /* ═════════════════════════════════════ stops and modes ═════════════════════════════════════ */

  private raiseStop(reason: StopReason, joint: number, fault: boolean, cat: 0 | 1, value?: number, limit?: number, unit?: string): void {
    const st = this.state;
    if (FAULT_REASONS.includes(reason)) fault = true;
    if (st.mode === 'maintenance') {
      // during service moves a supervision trip only halts the move (the robot stays in maintenance; endMaintenance resumes)
      this.emit('stop', reason, joint, value, limit, unit);
      if (this.servo) this.stopNow(null, joint, null, 0);
      if (this.maint === 'stopping' || this.maint === 'to-service') this.maint = 'hold';
      return;
    }
    // a stop on the way back to production is an ordinary protective stop (reset() recovers it)
    if (this.maint === 'returning') {
      this.maint = 'none';
      this.refMode = REF_PROGRAM;
      this.move = null;
    }
    if (st.mode === 'protective_stop' || st.mode === 'fault' || st.mode === 'idle' || st.mode === 'powered_off') {
      if (fault && st.mode !== 'fault') {
        st.mode = 'fault';
        st.stopReason = reason;
        st.stopJoint = joint;
        this.emit('stop', reason, joint, value, limit, unit);
      }
      return;
    }
    st.mode = fault ? 'fault' : 'protective_stop';
    st.stopReason = reason;
    st.stopJoint = joint;
    this.stopLog.push({ h: this.hooks.clock.simHours, joint });
    this.emit('stop', reason, joint, value, limit, unit);
    if (cat === 0 || !this.servo) this.stopNow(null, joint, null, 0);
    else {
      this.stopping = true;
      this.stopRate = 1 / this.P.stopRampS;
      this.afterStop = 'brake';
    }
    // C163: too many stops on one joint
    if (!fault && joint >= 0 && this.tooManyStopsJoint() === joint) {
      st.mode = 'fault';
      st.stopReason = 'too_many_stops';
      this.emit('stop', 'too_many_stops', joint, this.lim.stopsPer8h + 1, this.lim.stopsPer8h, 'stops');
    }
  }

  /** Category-0 stop: servo off, brakes close on the moving arm. */
  private stopNow(reason: StopReason | null, joint: number, mode: 'powered_off' | null, _cat: 0): void {
    const st = this.state;
    if (reason) {
      st.stopReason = reason;
      st.stopJoint = joint;
      if (mode) st.mode = mode;
      this.emit('stop', reason, joint);
      if (mode !== 'powered_off') this.stopLog.push({ h: this.hooks.clock.simHours, joint });
    }
    this.stopping = false;
    this.plant.v.ensure();
    if (this.servo) {
      this.servo = false;
      this.braking = true;
      this.brakingT = 0;
      this.locked.fill(0);
      for (let j = 0; j < NJ; j++) {
        this.integ[j] = 0;
        this.tauMotor[j] = 0;
      }
      this.colT = -1;
      const pv = this.plant.v;
      const b = this.plant.bodyPayload;
      for (let k = 0; k < 6; k++) pv.xfrcApplied[6 * b + k] = 0;
    }
  }

  private engageBrakes(): void {
    this.servo = false;
    this.braking = false;
    for (let j = 0; j < NJ; j++) {
      this.integ[j] = 0;
      this.tauMotor[j] = 0;
    }
    this.freeze();
  }

  private releaseBrakes(): void {
    const pv = this.plant.v;
    pv.ensure();
    this.servo = true;
    this.frozen = false;
    this.braking = false;
    for (let j = 0; j < NJ; j++) {
      pv.qvel[j] = 0;
      this.integ[j] = 0;
      this.qRef[j] = this.qMeas[j];
      this.qdRef[j] = 0;
      this.qddRef[j] = 0;
      this.resSlow[j] = 0;
      this.colCount[j] = 0;
      this.satTime[j] = 0;
      this.fwTime[j] = 0;
    }
  }

  /** Whether a failed component prevents any controlled motion. */
  private canMove(): boolean {
    if (!this.env.powerOn) return false;
    if (this.abb && this.env.phaseLoss) return false;
    if (this.P.psu && !this.psuOk) return false;
    for (let j = 0; j < NJ; j++) {
      if (this.seized[j]) return false;
      if (this.d(j, C_ENC) >= 0.95 || this.d(j, C_CABLE) >= 0.95 || this.d(j, C_MOTOR) >= 0.97) return false;
    }
    return true;
  }

  private startMove(target: ArrayLike<number>, after: AfterMove, phase: string, speed = 0.25): void {
    this.plant.v.ensure();
    this.blank(0.4);
    if (!this.servo) this.releaseBrakes();
    const q0 = new Float64Array(NJ);
    for (let j = 0; j < NJ; j++) q0[j] = this.qMeas[j]; // the controller's own reading: no step in the reference
    this.move = makeMove(q0, target, this.maxSpeed, this.P.accel, speed, phase);
    this.moveT = 0;
    this.afterMove = after;
    this.refMode = REF_MOVE;
    this.s = 1;
    this.stopping = false;
    this.state.task.phase = phase;
  }

  private startServiceMove(): void {
    this.maint = 'to-service';
    this.startMove(this.geometry.service, 'service-hold', 'service');
  }

  /* ═════════════════════════════════════ state fill / slow history ═════════════════════════════════════ */

  private fillState(realDt: number, amb: number): void {
    const st = this.state;
    const pv = this.plant.v;
    const jp = this.jp;
    const moving = this.servo ? 1 : 0;
    const rockV0 = Math.abs(this.mount0.thd) * 1000 * Math.hypot(this.tcpVec[0], this.tcpVec[1]);
    const rockV1 = Math.abs(this.mount1.thd) * 1000 * Math.hypot(this.tcpVec[0], this.tcpVec[1], this.tcpVec[2]);
    for (let j = 0; j < NJ; j++) {
      const js = st.joints[j];
      js.q = finite(this.qMeas[j], pv.qpos[j]);
      js.qTarget = this.servo ? this.qRef[j] : js.q;
      js.qd = finite(pv.qvel[j]);
      js.followErr = this.servo ? finite(this.qMeas[j] - this.qRef[j]) : 0;
      js.torque = finite(this.torqueMeas[j]);
      js.torqueExpected = finite(this.tauExp[j]);
      js.current = finite(this.current[j]);
      js.currentExpected = finite(this.curExp[j]);
      js.voltage = finite(this.voltage[j]);
      js.tempWinding = this.th[j].tw;
      js.tempHousing = this.th[j].th;
      js.tempExpected = this.thTwin[j].tw;
      js.friction = Math.abs(finite(this.fricAct[j]));
      js.frictionExpected = Math.abs(finite(this.fricExp[j]));
      js.backlashArcmin = backlashArcmin(jp, this.d(j, C_GEAR));
      const speedFrac = Math.min(1.5, Math.abs(js.qd) / this.maxSpeed[j]);
      const loadFrac = Math.min(2, Math.abs(this.tauMotor[j]) / jp.torquePeak[j]);
      const rock = j === 0 ? rockV0 : j === 1 ? rockV1 : 0;
      const vib = vibration(this.P, j, moving, this.env.floorVibrationMmS, this.d(j, C_GEAR), this.d(j, C_BEAR), this.d(0, C_MOUNT), this.d(1, C_BAL), speedFrac, loadFrac, rock);
      js.vibrationMmS += (vib - js.vibrationMmS) * Math.min(1, realDt / 0.5);
      // healthy twin: commanded motion, nominal floor, no damage
      const sfx = Math.min(1.5, Math.abs(this.qdRef[j]) / this.maxSpeed[j]);
      const lfx = Math.min(2, Math.abs(this.tauExp[j]) / jp.torquePeak[j]);
      const vibx = vibration(this.P, j, moving, LAYOUT.environment.floorVibrationMmS, 0, 0, 0, 0, this.servo ? sfx : 0, lfx, 0);
      js.vibrationExpectedMmS += (vibx - js.vibrationExpectedMmS) * Math.min(1, realDt / 0.5);
      js.backlashExpectedArcmin = jp.gear.backlashArcmin;
      js.loadFactor = this.loadFactor[j];
      for (const c of this.spec.joints[j].components) js.damage[c] = this.dmg[j * NC + cIndex(c)];
      js.gearLifeUsed = this.gearLife[j];
      js.gearLifeHours = this.gearLifeH[j];
      js.gearLifeHoursExpected = this.gearLifeHx[j];
    }
    const seg = this.refMode === REF_PROGRAM ? this.variant.segments[this.segIdx] : null;
    if (seg && this.pauseLeft <= 0) {
      st.task.phase = seg.phase;
      st.task.slot = seg.slot;
      st.task.holding = seg.holding;
    } else if (!seg && this.maint !== 'none') {
      st.task.phase = this.maint === 'returning' ? 'return' : 'service';
      st.task.holding = false;
    }
    st.task.progress = clamp(this.progT / this.program.duration, 0, 1);
    st.speedScale = this.servo ? clamp(this.override * this.ctrlScale, 0, 1.2) : 0;
    st.supplyV = this.mainsV;
    st.busV = this.busV;
    st.powerW = this.pMains;
    st.powerExpectedW = this.pMainsExp;
    st.tcp[0] = this.tcpVec[0];
    st.tcp[1] = this.tcpVec[1];
    st.tcp[2] = this.tcpVec[2];
    st.tcpErrorMm = this.tcpErr;
    st.controllerTempC = this.cabT;
    // recent stops in the last 8 sim hours
    const h = this.hooks.clock.simHours;
    while (this.stopLog.length && h - this.stopLog[0].h > 8) this.stopLog.shift();
    st.recentStops = this.stopLog.length;
    void amb;
  }

  private slowAcc = 0;
  private pushSlow(force: boolean): void {
    this.slowAcc++;
    // ≈ 2 Hz of real time at 60 fps (also fine at other frame rates: pushes every 30 frames)
    if (!force && this.slowAcc < 30 && this.history.slowS[0][1].length > 0) return;
    this.slowAcc = 0;
    const h = this.history;
    const t = this.hooks.clock.simHours;
    const st = this.state;
    const tw = h.slowRow('tempWinding');
    const te = h.slowRow('tempExpected');
    const thh = h.slowRow('tempHousing');
    const fr = h.slowRow('frictionRatio');
    const bl = h.slowRow('backlash');
    const vb = h.slowRow('vibration');
    const lf = h.slowRow('loadFactor');
    const dm = [h.slowRow('damageMotor'), h.slowRow('damageGearbox'), h.slowRow('damageBearing'), h.slowRow('damageEncoder'), h.slowRow('damageBrake'), h.slowRow('damageCable')];
    for (let j = 0; j < NJ; j++) {
      const js = st.joints[j];
      const i = j + 1;
      tw[i].push(t, js.tempWinding);
      te[i].push(t, js.tempExpected);
      thh[i].push(t, js.tempHousing);
      fr[i].push(t, this.emaFric[j] / Math.max(1e-3, this.emaFricExp[j]));
      bl[i].push(t, js.backlashArcmin);
      vb[i].push(t, js.vibrationMmS);
      lf[i].push(t, js.loadFactor);
      for (let c = 0; c < 6; c++) dm[c][i].push(t, this.dmg[j * NC + c]);
    }
    h.slowRow('cycleTime')[0].push(t, st.cycleTimeS);
    h.slowRow('cycleEnergy')[0].push(t, st.cycleEnergyWh);
    h.slowRow('cycleEnergyExpected')[0].push(t, st.cycleEnergyExpectedWh);
    h.slowRow('power')[0].push(t, this.emaPower);
    h.slowRow('tcpError')[0].push(t, this.tcpErrCycle || this.tcpErr);
    h.slowRow('supplyPu')[0].push(t, this.env.supplyVoltagePu);
    h.slowRow('ambientC')[0].push(t, this.env.ambientC);
    h.slowRow('controllerTemp')[0].push(t, this.cabT);
  }

  /* ═════════════════════════════════════ events ═════════════════════════════════════ */

  private emit(kind: ControllerEvent['kind'], reason: ControllerEvent['reason'], joint: number, value?: number, limit?: number, unit?: string): void {
    const c = this.hooks.clock;
    const e: ControllerEvent = { simHours: c.simHours, realS: c.realS, robotId: this.id, kind, reason, joint };
    if (value !== undefined && Number.isFinite(value)) e.value = value;
    if (limit !== undefined && Number.isFinite(limit)) e.limit = limit;
    if (unit !== undefined) e.unit = unit;
    this.hooks.emit(e);
  }

  /** Warning with hysteresis: emits once on entry; `clear` re-arms it. */
  private warn(key: string, on: boolean, clear: boolean, reason: WarningReason, joint: number, value: number, limit: number, unit: string): void {
    if (on && !this.warnings.has(key)) {
      this.warnings.add(key);
      this.emit('warning', reason, joint, value, limit, unit);
    } else if (clear && this.warnings.has(key)) {
      this.warnings.delete(key);
      this.emit('info', reason, joint, value, limit, unit);
    }
  }

  private noteGlitch(j: number): void {
    const t = this.tReal;
    const a = this.glitchTimes[j];
    a.push(t);
    while (a.length && t - a[0] > 10) a.shift();
    this.emit('warning', 'encoder_fault', j, a.length, 3, 'glitches');
    if (a.length >= 3 && this.servo) this.raiseStop('encoder_fault', j, false, 0, a.length, 3, 'glitches');
  }

  private noteDrop(j: number): void {
    const t = this.tReal;
    const a = this.dropTimes[j];
    a.push(t);
    while (a.length && t - a[0] > 5) a.shift();
    this.emit('warning', 'communication_loss', j, a.length, 3, 'dropouts');
    if (a.length >= 3 && this.servo) this.raiseStop('communication_loss', j, false, 0, a.length, 3, 'dropouts');
  }

  /* ═════════════════════════════════════ levers (RobotSim) ═════════════════════════════════════ */

  /** Finite joint index truncated to an integer in range, or −1 (bad calls are ignored like any other lever). */
  private jointIndex(joint: number): number {
    if (typeof joint !== 'number' || !Number.isFinite(joint)) return -1;
    const j = Math.trunc(joint);
    return j >= 0 && j < NJ ? j : -1;
  }

  private mapJoint(joint: number, component: ComponentKind): number {
    if (component === 'mount') return 0;
    if (component === 'balancer') return 1;
    return this.jointIndex(joint);
  }

  setDamage(joint: number, component: ComponentKind, damage: number): void {
    const j = this.mapJoint(joint, component);
    if (j < 0 || j >= NJ) return;
    if (component === 'balancer' && !this.abb) return;
    const c = cIndex(component);
    if (c < 0) return;
    this.dmg[j * NC + c] = clamp(finite(damage), 0, 1);
    if (component === 'bearing' && this.dmg[j * NC + c] >= 0.98) this.seizeJoint(j);
  }

  setDamageRate(joint: number, component: ComponentKind, perSimHour: number): void {
    const j = this.mapJoint(joint, component);
    if (j < 0 || j >= NJ) return;
    const c = cIndex(component);
    if (c < 0) return;
    this.rate[j * NC + c] = clamp(finite(perSimHour), -10, 10);
  }

  setBrakeFailureMode(joint: number, mode: 'drag' | 'slip'): void {
    const j = this.jointIndex(joint);
    if (j < 0) return;
    this.slipMode[j] = mode === 'slip' ? 1 : 0;
  }

  setCooling(joint: number, factor: number): void {
    if (typeof joint !== 'number' || Number.isNaN(joint)) return;
    const f = clamp(finite(factor, 1), 0.05, 1.5);
    if (joint < 0) {
      this.cabCooling = f;
      return;
    }
    const j = this.jointIndex(joint);
    if (j >= 0) this.cooling[j] = f;
  }

  setLubrication(joint: number, quality: number): void {
    const j = this.jointIndex(joint);
    if (j < 0) return;
    this.lube[j] = clamp(finite(quality, 1), 0, 1);
  }

  setCalibrationOffset(joint: number, offsetRad: number): void {
    const j = this.jointIndex(joint);
    if (j < 0) return;
    this.calib[j] = clamp(finite(offsetRad), -0.1, 0.1);
  }

  setPayload(actualKg: number, configuredKg?: number): void {
    const nominal = this.toolKg + this.partKg;
    const a = clamp(finite(actualKg, nominal), 0, 5 * nominal + 50);
    const aF = a / nominal;
    let changed = false;
    if (Math.abs(aF - this.actualFactor) > 1e-6) {
      this.actualFactor = aF;
      this.state.payloadActualKg = a;
      this.applyPlantPayload();
      changed = true;
    }
    if (configuredKg !== undefined) {
      const cKg = clamp(finite(configuredKg, nominal), 0, 5 * nominal + 50);
      const cF = cKg / nominal;
      if (Math.abs(cF - this.cfgFactor) > 1e-6) {
        this.cfgFactor = cF;
        this.state.payloadConfiguredKg = cKg;
        this.applyPayload(this.twin, this.toolKg * this.cfgFactor, this.partKg * this.cfgFactor, this.twinHolding);
        changed = true;
      }
    }
    if (changed) {
      this.payloadEst = 0;
      this.payloadEstAge = 0;
    }
  }

  setSpeedOverride(factor: number): void {
    this.override = clamp(finite(factor, 1), 0.1, 1.2);
  }

  setCyclePause(seconds: number): void {
    this.cyclePause = clamp(finite(seconds), 0, 600);
  }

  triggerCollision(impulseNs: number): void {
    if (!this.servo) return;
    const J = clamp(finite(impulseNs), 0, this.abb ? 3000 : 300);
    if (J <= 0) return;
    // direction: against the tool's motion, or horizontally towards the base
    const pv = this.plant.v;
    pv.ensure();
    const vx = this.qdRef;
    void vx;
    let dx = -this.tcpVec[0];
    let dy = -this.tcpVec[1];
    let dz = 0;
    const l = Math.hypot(dx, dy, dz) || 1;
    dx /= l;
    dy /= l;
    dz /= l;
    // half-sine pulse: ∫F = J  →  F_peak = π J / (2 T)
    this.colDur = 0.02;
    const peak = (Math.PI * J) / (2 * this.colDur);
    this.colF[0] = dx * peak;
    this.colF[1] = dy * peak;
    this.colF[2] = dz * peak;
    this.colT = 0;
  }

  seizeJoint(joint: number): void {
    const j = this.jointIndex(joint);
    if (j < 0) return;
    this.plant.v.ensure();
    if (!this.seized[j]) {
      this.seized[j] = 1;
      this.seizedPos[j] = this.plant.v.qpos[j];
    }
  }

  /* ── operation ── */

  reset(): boolean {
    sanitizeEnv(this.env);
    const st = this.state;
    if (st.mode === 'powered_off' && this.env.powerOn) st.mode = 'idle';
    if (st.mode === 'maintenance' || st.mode === 'powered_off') return false;
    if (st.mode === 'running' || st.mode === 'reduced') return true;
    const cause = this.standingCause(true);
    if (cause) {
      if (cause.fault) st.mode = 'fault';
      st.stopReason = cause.reason;
      st.stopJoint = cause.joint;
      return false;
    }
    if (!this.canMove()) return false;
    // clear supervision state
    for (let j = 0; j < NJ; j++) {
      this.glitchTimes[j].length = 0;
      this.dropTimes[j].length = 0;
    }
    st.mode = 'running';
    st.stopReason = null;
    st.stopJoint = -1;
    this.voltScale = 1;
    // back on the path: if the arm moved away (sag, push), return to the stopped path point first
    const pv = this.plant.v;
    pv.ensure();
    let dev = 0;
    const segs = this.variant.segments;
    this.segIdx = findSegment(segs, this.progT, this.segIdx);
    const seg = segs[this.segIdx];
    const target = new Float64Array(NJ);
    const v = new Float64Array(NJ);
    const a = new Float64Array(NJ);
    evalSegment(seg, this.progT - seg.t0, target, v, a);
    for (let j = 0; j < NJ; j++) dev = Math.max(dev, Math.abs(this.qMeas[j] - target[j]));
    this.releaseBrakes();
    this.blank(0.4);
    if (dev > 0.002) this.startMove(target, 'resume', seg.phase, 0.2);
    else {
      this.refMode = REF_PROGRAM;
      this.s = 0;
    }
    this.recValid = false;
    this.emit('resume', 'resumed', -1);
    return true;
  }

  stop(reason: StopReason): void {
    const st = this.state;
    if (st.mode !== 'running' && st.mode !== 'reduced') return;
    this.raiseStop(reason, -1, false, 1);
  }

  beginMaintenance(): void {
    const st = this.state;
    if (st.mode === 'maintenance' && this.maint !== 'returning') return;
    this.plant.v.ensure();
    st.mode = 'maintenance';
    st.stopReason = null;
    st.stopJoint = -1;
    this.recValid = false;
    this.emit('info', 'maintenance_started', -1);
    if (!this.canMove()) {
      // the arm cannot be moved under power: hold where it is on the brakes
      if (this.servo) this.stopNow(null, -1, null, 0);
      this.maint = 'hold';
      return;
    }
    if (this.servo && this.isMoving()) {
      // controlled stop along the present path (program or return move), then travel to the service pose
      this.maint = 'stopping';
      this.stopping = true;
      this.stopRate = 1 / this.P.stopRampS;
      this.afterStop = 'service';
      return;
    }
    this.startServiceMove();
  }

  /**
   * Back to production from any point of maintenance (stopping, travelling, parked, already returning): the robot never
   * jumps — a moving arm first stops along its present path, then a smooth move from rest returns it to the program.
   */
  endMaintenance(): void {
    const st = this.state;
    if (st.mode !== 'maintenance') return;
    this.plant.v.ensure();
    this.emit('info', 'maintenance_done', -1);
    const cause = this.standingCause(true);
    if (cause) {
      this.maint = 'none';
      st.mode = cause.fault ? 'fault' : 'protective_stop';
      st.stopReason = cause.reason;
      st.stopJoint = cause.joint;
      this.refMode = REF_PROGRAM;
      this.move = null;
      if (this.servo) this.stopNow(null, -1, null, 0);
      return;
    }
    if (!this.canMove()) {
      this.maint = 'none';
      st.mode = this.env.powerOn ? 'protective_stop' : 'powered_off';
      st.stopReason = 'power_loss';
      st.stopJoint = -1;
      return;
    }
    st.mode = 'running';
    st.stopReason = null;
    st.stopJoint = -1;
    this.blank(0.4);
    if (this.maint === 'stopping' && this.refMode === REF_PROGRAM && this.servo) {
      // still on the program path: cancel the stop and ramp the program back up
      this.stopping = false;
      this.maint = 'none';
      return;
    }
    this.maint = 'returning';
    if (this.servo && this.isMoving()) {
      this.stopping = true;
      this.stopRate = 1 / this.P.stopRampS;
      this.afterStop = 'return';
      return;
    }
    this.startReturnMove();
  }

  /** From rest: move to the start of the current cycle and run the program again. */
  private startReturnMove(): void {
    this.maint = 'returning';
    const seg0 = this.variant.segments[0];
    this.progT = 0;
    this.segIdx = 0;
    this.pauseLeft = 0;
    this.startMove(seg0.q0, 'program-start', 'return');
    if (seg0.holding !== this.holdingNow) {
      this.holdingNow = seg0.holding;
      this.setHolding(seg0.holding);
    }
  }

  private isMoving(): boolean {
    if (this.s > 1e-3 && (this.refMode === REF_PROGRAM ? this.pauseLeft <= 0 : !!this.move)) return true;
    const pv = this.plant.v;
    for (let j = 0; j < NJ; j++) if (Math.abs(pv.qvel[j]) > 0.01) return true;
    return false;
  }

  /** Ignore fast-supervision transients caused by our own hand-over for `s` seconds. */
  private blank(s: number): void {
    this.blankT = Math.max(this.blankT, s);
  }

  replaceComponent(joint: number, component: ComponentKind): void {
    this.plant.v.ensure();
    this.blank(0.4);
    const j = this.mapJoint(joint, component);
    if (j < 0 || j >= NJ) return;
    const c = cIndex(component);
    if (c < 0) return;
    this.dmg[j * NC + c] = 0;
    this.rate[j * NC + c] = 0;
    switch (component) {
      case 'motor':
        this.calib[j] = 0;
        this.th[j].tw = this.th[j].th;
        break;
      case 'gearbox':
        this.gearLife[j] = 0;
        this.lube[j] = 1;
        this.calib[j] = 0;
        this.seized[j] = 0;
        break;
      case 'bearing':
        this.seized[j] = 0;
        break;
      case 'encoder':
        this.calib[j] = 0;
        this.glitchTimes[j].length = 0;
        break;
      case 'brake':
        this.slipMode[j] = 0;
        this.brakeTestFailed = false;
        break;
      case 'cable':
        this.dropTimes[j].length = 0;
        break;
      default:
        break;
    }
    if (component === 'motor' || component === 'gearbox') this.seized[j] = 0;
    // a repaired joint starts a fresh stop count (C163)
    for (let i = this.stopLog.length - 1; i >= 0; i--) if (this.stopLog[i].joint === j) this.stopLog.splice(i, 1);
    this.sagStart[j] = this.plant.v.qpos[j];
  }

  /* ═════════════════════════════════════ twin queries ═════════════════════════════════════ */

  synthesizeCurrent(h: FaultHypothesis): Float32Array | null {
    const rec = this.lastCycle;
    const ex = this.lastExtra;
    if (!rec || !ex) return null;
    const j = this.jointIndex(h?.joint);
    if (j < 0) return null;
    const comp = h.component;
    const d = clamp(finite(h.damage), 0, 1);
    const n = rec.n;
    const base = rec.currentExpected[j];
    const out = this.synthOut;
    // damage 0 (or a kind with no deterministic current signature) → exactly the healthy twin
    const applies =
      d > 0 &&
      (comp === 'gearbox' ||
        comp === 'bearing' ||
        comp === 'motor' ||
        comp === 'cable' ||
        (comp === 'brake' && this.slipMode[j] === 0) ||
        (comp === 'balancer' && this.abb && j === 1) ||
        (comp === 'mount' && (j === 0 || j === 1)));
    if (!applies) {
      out.set(base);
      return out;
    }
    const c = this.synthTerms(j, rec, ex);
    const jp = this.jp;
    switch (comp) {
      case 'motor': {
        const f = 1 / motorKtFactor(d);
        for (let k = 0; k < n; k++) out[k] = base[k] * f;
        break;
      }
      case 'cable': {
        for (let k = 0; k < n; k++) out[k] = base[k] * (1 - cableDropDuty(d, c.bend[k]));
        break;
      }
      case 'gearbox': {
        const kc = 0.3 * d + 1.2 * d * d;
        const kv = 0.6 * d;
        const dmu = jp.loadFriction * 2.5 * d;
        const amp = 0.25 * d * d;
        const r0 = 0.1 * jp.torqueRated[j];
        for (let k = 0; k < n; k++) {
          const df = (c.fcT[k] * kc + dmu * c.absTau[k]) * c.sgn[k] + c.fvT[k] * kv * c.qd[k];
          const rip = amp * (Math.abs(c.tau[k] + df) + r0) * c.gearSin[k];
          out[k] = base[k] + (df + rip) * c.kn[k];
        }
        break;
      }
      case 'bearing': {
        const amp = 0.06 * d * d * jp.torquePeak[j];
        for (let k = 0; k < n; k++) {
          const df = c.fcT[k] * 0.25 * d * c.sgn[k] + c.fvT[k] * 0.15 * d * c.qd[k];
          const rip = amp * (0.15 + c.speedFrac[k]) * c.bearSin[k];
          out[k] = base[k] + (df + rip) * c.kn[k];
        }
        break;
      }
      case 'brake': {
        const drag = d * jp.brakeDragMax[j];
        for (let k = 0; k < n; k++) out[k] = base[k] + drag * c.sgn[k] * c.kn[k];
        break;
      }
      case 'balancer': {
        for (let k = 0; k < n; k++) out[k] = base[k] + d * c.bal[k] * c.kn[k];
        break;
      }
      case 'mount': {
        const g = this.P.mount.inertia * d * d * mountCompliance(this.P);
        for (let k = 0; k < n; k++) out[k] = base[k] + g * c.reactDD[k] * c.kn[k];
        break;
      }
      default:
        out.set(base);
    }
    for (let k = 0; k < n; k++) if (!Number.isFinite(out[k])) out[k] = base[k];
    return out;
  }

  /** Hypothesis-independent terms of the synthesis for joint j of the last cycle (cached per cycle). */
  private synthTerms(j: number, rec: CycleRecord, ex: CycleExtra): SynthCache {
    const c = this.synthCache[j];
    if (c.cycle === rec.cycle) return c;
    const jp = this.jp;
    const n = rec.n;
    const N = jp.ratio[j];
    for (let k = 0; k < n; k++) {
      const q = rec.qTarget[j][k];
      const qd = ex.qdRef[j][k];
      const tH = ex.tempH[j][k];
      c.kn[k] = 1 / (N * Math.max(1e-6, ex.ktTw[j][k]));
      c.sgn[k] = smoothSign(qd, this.epsF[j]);
      c.qd[k] = qd;
      c.tau[k] = ex.tauExp[j][k];
      c.absTau[k] = Math.abs(c.tau[k]);
      c.fcT[k] = jp.coulomb[j] * frictionTempFactor(jp, tH, false);
      c.fvT[k] = jp.viscous[j] * frictionTempFactor(jp, tH, true);
      c.gearSin[k] = gearRippleShape(jp, j, q);
      c.bearSin[k] = bearingRippleShape(jp, j, q);
      c.speedFrac[k] = Math.min(1.5, Math.abs(qd) / this.maxSpeed[j]);
      c.bal[k] = this.abb && j === 1 ? balancerTorque(q) : 0;
      c.bend[k] = cableBend(q, this.cableMid[j], this.cableHalf[j]);
    }
    const react = j === 0 ? ex.react0 : ex.react1;
    const dt2 = rec.dt * rec.dt;
    for (let k = 0; k < n; k++) {
      const a = react[(k - 1 + n) % n];
      const b = react[k];
      const e = react[(k + 1) % n];
      c.reactDD[k] = j <= 1 ? (e - 2 * b + a) / dt2 : 0;
    }
    c.cycle = rec.cycle;
    return c;
  }

  /* ═════════════════════════════════════ diagnostics for tests ═════════════════════════════════════ */

  /** Present lever settings (a fresh snapshot; cheap enough to call a few times per second). */
  getSettings(): RobotSettings {
    return {
      speedOverride: this.override,
      cyclePauseS: this.cyclePause,
      payloadActualKg: this.state.payloadActualKg,
      payloadConfiguredKg: this.state.payloadConfiguredKg,
      cabinetCooling: this.cabCooling,
      joints: Array.from({ length: NJ }, (_, j) => {
        const damageRates: Partial<Record<ComponentKind, number>> = {};
        for (let c = 0; c < NC; c++) if (this.rate[j * NC + c] !== 0) damageRates[CK[c]] = this.rate[j * NC + c];
        return {
          cooling: this.cooling[j],
          lubrication: this.lube[j],
          calibrationOffsetRad: this.calib[j],
          brakeMode: this.slipMode[j] ? ('slip' as const) : ('drag' as const),
          damageRates,
        };
      }),
    };
  }

  /* ═════════════════════════════════════ copies (Test Lab) ═════════════════════════════════════ */

  /** Take over another robot's last-cycle figures (cycle time and energy, the last record) so per-cycle results show at once. */
  copyLastCycleFrom(src: CoreRobot): void {
    const a = this.state;
    const b = src.state;
    a.cycleTimeS = b.cycleTimeS;
    a.cycleTimeNominalS = b.cycleTimeNominalS;
    a.cycleEnergyWh = b.cycleEnergyWh;
    a.cycleEnergyExpectedWh = b.cycleEnergyExpectedWh;
    this.tcpErrCycle = src.tcpErrCycle;
    this.powerCycleAvg = src.powerCycleAvg;
    this.loadFactor.set(src.loadFactor);
    this.lastCycle = src.lastCycle;
    this.lastExtra = src.lastExtra;
    for (const c of this.synthCache) c.cycle = -1;
    for (let j = 0; j < NJ; j++) a.joints[j].loadFactor = this.loadFactor[j];
  }

  /**
   * Copy another robot's present condition: damage (rates on/off), brake modes, cooling, lubricant, calibration,
   * seizure, payload actual/configured, speed override and pause, temperatures and loss averages, gear life and duty,
   * hours (and energy), environment.
   */
  copyConditionFrom(src: CoreRobot, opts: { rates: boolean; energy: boolean }): void {
    this.plant.v.ensure();
    this.twin.v.ensure();
    this.dmg.set(src.dmg);
    if (opts.rates) this.rate.set(src.rate);
    else this.rate.fill(0);
    this.slipMode.set(src.slipMode);
    this.cooling.set(src.cooling);
    this.cabCooling = src.cabCooling;
    this.lube.set(src.lube);
    this.calib.set(src.calib);
    this.calibEff.set(src.calibEff);
    this.seized.set(src.seized);
    this.seizedPos.set(src.seizedPos);
    this.override = src.override;
    this.cyclePause = src.cyclePause;
    this.actualFactor = src.actualFactor;
    this.cfgFactor = src.cfgFactor;
    this.state.payloadActualKg = src.state.payloadActualKg;
    this.state.payloadConfiguredKg = src.state.payloadConfiguredKg;
    this.applyPlantPayload();
    this.applyPayload(this.twin, this.toolKg * this.cfgFactor, this.partKg * this.cfgFactor, this.twinHolding);
    for (let j = 0; j < NJ; j++) {
      this.th[j].tw = src.th[j].tw;
      this.th[j].th = src.th[j].th;
      this.thTwin[j].tw = src.thTwin[j].tw;
      this.thTwin[j].th = src.thTwin[j].th;
    }
    this.cabT = src.cabT;
    for (const k of COND_ARRAYS) (this[k] as Float64Array).set(src[k] as Float64Array);
    this.emaCab = src.emaCab;
    this.emaPower = src.emaPower;
    this.emaPowerExp = src.emaPowerExp;
    this.brakeTestFailed = src.brakeTestFailed;
    this.state.operatingHours = src.state.operatingHours;
    this.state.energyKWh = opts.energy ? src.state.energyKWh : 0;
    Object.assign(this.env, src.env);
    sanitizeEnv(this.env);
    for (let j = 0; j < NJ; j++) {
      const a = this.state.joints[j];
      const b = src.state.joints[j];
      a.tempWinding = b.tempWinding;
      a.tempHousing = b.tempHousing;
      a.tempExpected = b.tempExpected;
      a.backlashArcmin = b.backlashArcmin;
      a.vibrationMmS = b.vibrationMmS;
      a.vibrationExpectedMmS = b.vibrationExpectedMmS;
      a.loadFactor = b.loadFactor;
      a.gearLifeUsed = b.gearLifeUsed;
      a.gearLifeHours = this.gearLifeH[j];
      a.gearLifeHoursExpected = this.gearLifeHx[j];
      for (const c of this.spec.joints[j].components) a.damage[c] = this.dmg[j * NC + cIndex(c)];
    }
    this.state.controllerTempC = this.cabT;
  }

  /**
   * Copy the complete motion and controller state of a robot of the same cell and program (after
   * `copyConditionFrom`), so both continue bit-identically: program point, plant state, controller, supervision,
   * records and noise generator.
   */
  copyDynamicsFrom(src: CoreRobot): void {
    const pv = this.plant.v;
    const sp = src.plant.v;
    pv.ensure();
    sp.ensure();
    for (const k of DYN_ARRAYS) (this[k] as Float64Array).set(src[k] as Float64Array);
    const self = this as unknown as Record<string, unknown>;
    const other = src as unknown as Record<string, unknown>;
    for (const k of DYN_SCALARS) self[k] = other[k];
    Object.assign(this.mount0, src.mount0);
    Object.assign(this.mount1, src.mount1);
    for (let i = 0; i < NJ; i++) {
      pv.qpos[i] = sp.qpos[i];
      pv.qvel[i] = sp.qvel[i];
      pv.qacc[i] = sp.qacc[i];
      pv.qfrcApplied[i] = sp.qfrcApplied[i];
    }
    pv.xfrcApplied.set(sp.xfrcApplied);
    this.plantHolding = !src.plantHolding;
    this.twinHolding = !src.twinHolding;
    this.setHolding(src.plantHolding);
    this.plant.mj.mj_forward(this.plant.m, this.plant.d);
    this.rng.copyFrom(src.rng);
    // records and supervision memory
    const r = this.rec;
    const o = src.rec;
    for (let j = 0; j < NJ; j++) {
      r.qTarget[j].set(o.qTarget[j]);
      r.current[j].set(o.current[j]);
      r.currentExpected[j].set(o.currentExpected[j]);
      r.followErr[j].set(o.followErr[j]);
      r.qdRef[j].set(o.qdRef[j]);
      r.tauExp[j].set(o.tauExp[j]);
      r.ktTw[j].set(o.ktTw[j]);
      r.tempH[j].set(o.tempH[j]);
      this.glitchTimes[j] = [...src.glitchTimes[j]];
      this.dropTimes[j] = [...src.dropTimes[j]];
    }
    r.react0.set(o.react0);
    r.react1.set(o.react1);
    this.lastCycle = src.lastCycle;
    this.lastExtra = src.lastExtra;
    for (const c of this.synthCache) c.cycle = -1;
    this.warnings.clear();
    for (const w of src.warnings) this.warnings.add(w);
    this.stopLog.length = 0;
    for (const e of src.stopLog) this.stopLog.push({ ...e });
    // live state
    const a = this.state;
    const b = src.state;
    a.mode = b.mode;
    a.stopReason = b.stopReason;
    a.stopJoint = b.stopJoint;
    Object.assign(a.task, b.task);
    a.speedScale = b.speedScale;
    a.supplyV = b.supplyV;
    a.busV = b.busV;
    a.powerW = b.powerW;
    a.powerExpectedW = b.powerExpectedW;
    a.cycleTimeS = b.cycleTimeS;
    a.cycleTimeNominalS = b.cycleTimeNominalS;
    a.cycleEnergyWh = b.cycleEnergyWh;
    a.cycleEnergyExpectedWh = b.cycleEnergyExpectedWh;
    a.tcp[0] = b.tcp[0];
    a.tcp[1] = b.tcp[1];
    a.tcp[2] = b.tcp[2];
    a.tcpErrorMm = b.tcpErrorMm;
    a.recentStops = b.recentStops;
    for (let j = 0; j < NJ; j++) {
      const { damage: _d, ...rest } = b.joints[j];
      Object.assign(a.joints[j], rest);
      for (const c of this.spec.joints[j].components) a.joints[j].damage[c] = this.dmg[j * NC + cIndex(c)];
    }
  }

  /** Restart the program cleanly at the start of a cycle variant (servo on, running, controller state cleared). */
  restartProgram(variantIndex: number): void {
    const pv = this.plant.v;
    pv.ensure();
    this.twin.v.ensure();
    const nv = this.program.variants.length;
    this.variant = this.program.variants[((Math.floor(variantIndex) % nv) + nv) % nv];
    this.refMode = REF_PROGRAM;
    this.progT = 0;
    this.segIdx = 0;
    this.pauseLeft = 0;
    this.s = 1;
    this.sdot = 0;
    this.move = null;
    this.moveT = 0;
    this.servo = true;
    this.stopping = false;
    this.braking = false;
    this.frozen = false;
    this.maint = 'none';
    this.voltScale = 1;
    this.ctrlScale = 1;
    this.ctrlTarget = 1;
    const seg = this.variant.segments[0];
    evalSegment(seg, 0, this.qRef, this.vRaw, this.aRaw);
    for (const k of RESET_ARRAYS) (this[k] as Float64Array).fill(0);
    this.dropAge.fill(1e9);
    this.blankT = 0.4;
    for (let j = 0; j < NJ; j++) {
      this.qRefCtl[j] = this.qRef[j];
      this.qMeas[j] = this.qRef[j];
      this.calibEff[j] = this.calib[j];
      pv.qpos[j] = this.seized[j] ? this.seizedPos[j] : this.qRef[j] - this.calib[j];
      pv.qvel[j] = 0;
      pv.qacc[j] = 0;
      pv.qfrcApplied[j] = 0;
      this.glitchTimes[j].length = 0;
      this.dropTimes[j].length = 0;
    }
    pv.xfrcApplied.fill(0);
    this.colT = -1;
    Object.assign(this.mount0, { th: 0, thd: 0, thdd: 0 });
    Object.assign(this.mount1, { th: 0, thd: 0, thdd: 0 });
    this.payloadEst = 0;
    this.payloadEstAge = 0;
    this.holdingNow = seg.holding;
    this.setHolding(seg.holding);
    this.plant.mj.mj_forward(this.plant.m, this.plant.d);
    this.tReal = this.hooks.clock.realS;
    this.cycleStartReal = this.tReal;
    this.cycleEnergyJ = 0;
    this.cycleEnergyExpJ = 0;
    this.rmsT = 0;
    this.recK = 0;
    this.recValid = true;
    this.cyclesFrac = 0;
    this.brakeCheckH = this.hooks.clock.simHours;
    this.lastCycle = null;
    this.lastExtra = null;
    for (const c of this.synthCache) c.cycle = -1;
    this.warnings.clear();
    this.stopLog.length = 0;
    const st = this.state;
    st.mode = 'running';
    st.stopReason = null;
    st.stopJoint = -1;
    st.task.phase = seg.phase;
    st.task.progress = 0;
    st.task.holding = seg.holding;
    st.task.slot = seg.slot;
    st.task.cycles = 0;
    st.recentStops = 0;
    for (let j = 0; j < NJ; j++) {
      const js = st.joints[j];
      js.q = this.qRef[j];
      js.qTarget = this.qRef[j];
      js.qd = 0;
      js.followErr = 0;
    }
  }

  /** Index of the cycle variant the program is in. */
  variantIndex(): number {
    return Math.max(0, this.program.variants.indexOf(this.variant));
  }

  /**
   * Test helper: replace the program with a closed joint-space loop through `points` at `speed` × max joint
   * speed (full planner acceleration), used for the maker's power checks (ISO cube).
   */
  useCustomCycle(points: ArrayLike<number>[], speed: number, phase = 'test'): number {
    const segs: Segment[] = [];
    let t = 0;
    for (let i = 0; i < points.length; i++) {
      const m = makeMove(points[i], points[(i + 1) % points.length], this.maxSpeed, this.P.accel, speed, phase);
      stretchForTorque({ inst: this.twin, P: this.P, setLoad: (h) => this.applyPayload(this.twin, this.toolKg * this.cfgFactor, this.partKg * this.cfgFactor, h) }, m, false);
      m.t0 = t;
      t += m.T;
      segs.push(m);
    }
    const v: CycleVariant = { slot: 0, segments: segs, duration: t, busy: t };
    this.program.variants.length = 0;
    this.program.variants.push(v);
    (this.program as { duration: number }).duration = t;
    this.variant = v;
    this.progT = 0;
    this.segIdx = 0;
    this.recK = 0;
    this.recValid = false;
    const pv = this.plant.v;
    for (let j = 0; j < NJ; j++) {
      pv.qpos[j] = points[0][j];
      pv.qvel[j] = 0;
      this.qRef[j] = points[0][j];
      this.qdRef[j] = 0;
      this.qddRef[j] = 0;
      this.qMeas[j] = points[0][j];
      this.qdMeas[j] = 0;
      this.integ[j] = 0;
    }
    this.plant.mj.mj_forward(this.plant.m, this.plant.d);
    return t;
  }

  /** Test helper: IK on the twin for a tool point / tool axis in the base frame (tool = this cell's tool). */
  solveTool(p: ArrayLike<number>, z: ArrayLike<number>, seed: ArrayLike<number>, tcpOffset = this.tool.tcpOffset): Float64Array | null {
    const r = solveIk(this.twin, tcpOffset, { p, z, x: null }, seed, this.P.planLower, this.P.planUpper);
    return r.ok ? r.q : null;
  }

  /** Test helper: gravity holding torque of the plant at q (actual payload, balancer included for ABB axis 2). */
  holdingTorque(q: ArrayLike<number>): number[] {
    const t = Array.from(this.plant.inverseAt(q, null, null));
    if (this.abb) t[1] -= balancerTorque(q[1]);
    return t;
  }

  /** Internal values for tests and tools (not part of the contract). */
  debug() {
    return {
      busV: this.busV,
      mainsV: this.mainsV,
      pDc: this.pDc,
      pMains: this.pMains,
      emaPower: this.emaPower,
      emaPowerExp: this.emaPowerExp,
      ctrlScale: this.ctrlScale,
      voltScale: this.voltScale,
      servo: this.servo,
      frozen: this.frozen,
      payloadEst: this.payloadEst,
      lifeRate: Array.from(this.lifeRate),
      qpos: Array.from(this.plant.v.qpos),
      watchdog: this.watchdogCount,
      tauMotor: Array.from(this.tauMotor),
      seized: Array.from(this.seized),
      brakeTestFailed: this.brakeTestFailed,
      progT: this.progT,
      maint: this.maint,
    };
  }

  dispose(): void {
    this.plant.dispose();
    this.twin.dispose();
  }
}
