/**
 * Lever composition. Every frame the scenario engine clears one accumulator per robot, lets each
 * active scenario add its causes, then `sync` writes only what changed to the robot. Removing a
 * scenario therefore restores exactly what it changed, and several scenarios can share a lever.
 */
import type { ComponentKind, EnvState, RobotSim } from '../contract';
import { LAYOUT } from '../layout';
import { ALL_COMPONENTS, COMPONENT_INDEX, NC, NJ, clamp } from './util';

const CAB = NJ; // cooling index of the controller cabinet (lever joint = -1)

export class RobotLevers {
  /* accumulators, rebuilt every recompute */
  readonly dmg = new Float64Array(NJ * NC);
  readonly rate = new Float64Array(NJ * NC);
  readonly brake: ('drag' | 'slip' | null)[] = new Array(NJ).fill(null);
  readonly cooling = new Float64Array(NJ + 1);
  readonly lube = new Float64Array(NJ);
  readonly calib = new Float64Array(NJ);
  payloadExtraKg = 0;
  /** Multiplier on the configured payload (1 = set correctly). */
  payloadConfigFactor = 1;
  /** If set, the configured payload follows the real one (overload with correct setting). */
  payloadConfigTracksActual = false;
  speed = 1;
  pause = 0;

  /* last written values */
  private wDmg = new Float64Array(NJ * NC).fill(NaN);
  private wRate = new Float64Array(NJ * NC).fill(0);
  private touched = new Uint8Array(NJ * NC);
  private wBrake: ('drag' | 'slip' | null)[] = new Array(NJ).fill(null);
  private wCooling = new Float64Array(NJ + 1).fill(1);
  private wLube = new Float64Array(NJ).fill(1);
  private wCalib = new Float64Array(NJ).fill(0);
  private wPayloadActual: number;
  private wPayloadConfigured: number;
  private wSpeed = 1;
  private wPause = 0;

  /** Healthy payload (tool + part), kg, as the robot reported it when operations started. */
  readonly nominalPayloadKg: number;

  constructor(robot: RobotSim) {
    const cell = LAYOUT.cells.find((c) => c.robotId === robot.id);
    const fromState = robot.state.payloadConfiguredKg;
    this.nominalPayloadKg = Number.isFinite(fromState) && fromState > 0 ? fromState : cell ? cell.payloadKg + cell.toolKg : 0;
    this.wPayloadActual = this.nominalPayloadKg;
    this.wPayloadConfigured = this.nominalPayloadKg;
    this.clear();
  }

  clear(): void {
    this.dmg.fill(0);
    this.rate.fill(0);
    this.brake.fill(null);
    this.cooling.fill(1);
    this.lube.fill(1);
    this.calib.fill(0);
    this.payloadExtraKg = 0;
    this.payloadConfigFactor = 1;
    this.payloadConfigTracksActual = false;
    this.speed = 1;
    this.pause = 0;
  }

  addDamage(joint: number, c: ComponentKind, damage: number, ratePerH: number): void {
    if (joint < 0 || joint >= NJ) return;
    const k = joint * NC + COMPONENT_INDEX[c];
    this.dmg[k] += damage;
    this.rate[k] += ratePerH;
  }

  /** Cooling factor multiplies; joint -1 = controller cabinet. */
  mulCooling(joint: number, f: number): void {
    const i = joint < 0 ? CAB : joint;
    if (i <= NJ) this.cooling[i] *= f;
  }

  /** Write every changed lever to the robot. */
  sync(robot: RobotSim): void {
    for (let j = 0; j < NJ; j++) {
      for (let ci = 0; ci < NC; ci++) {
        const k = j * NC + ci;
        const c = ALL_COMPONENTS[ci];
        const d = this.dmg[k];
        const r = this.rate[k];
        if (d > 0 || r > 0) {
          this.touched[k] = 1;
          const v = clamp(d, 0, 1);
          const rr = v >= 1 ? 0 : r;
          if (!(Math.abs(v - this.wDmg[k]) < 5e-4)) {
            robot.setDamage(j, c, v);
            this.wDmg[k] = v;
          }
          if (Math.abs(rr - this.wRate[k]) > 1e-9) {
            robot.setDamageRate(j, c, rr);
            this.wRate[k] = rr;
          }
        } else if (this.touched[k]) {
          robot.setDamageRate(j, c, 0);
          robot.setDamage(j, c, 0);
          this.touched[k] = 0;
          this.wDmg[k] = NaN;
          this.wRate[k] = 0;
        }
      }
      const b = this.brake[j];
      if (b && b !== this.wBrake[j]) robot.setBrakeFailureMode(j, b);
      this.wBrake[j] = b ?? this.wBrake[j];
      if (Math.abs(this.cooling[j] - this.wCooling[j]) > 1e-4) {
        robot.setCooling(j, this.cooling[j]);
        this.wCooling[j] = this.cooling[j];
      }
      if (Math.abs(this.lube[j] - this.wLube[j]) > 1e-4) {
        robot.setLubrication(j, this.lube[j]);
        this.wLube[j] = this.lube[j];
      }
      if (Math.abs(this.calib[j] - this.wCalib[j]) > 1e-7) {
        robot.setCalibrationOffset(j, this.calib[j]);
        this.wCalib[j] = this.calib[j];
      }
    }
    if (Math.abs(this.cooling[CAB] - this.wCooling[CAB]) > 1e-4) {
      robot.setCooling(-1, this.cooling[CAB]);
      this.wCooling[CAB] = this.cooling[CAB];
    }
    const actual = this.nominalPayloadKg + this.payloadExtraKg;
    const configured = this.payloadConfigTracksActual ? actual : this.nominalPayloadKg * this.payloadConfigFactor;
    if (Math.abs(actual - this.wPayloadActual) > 1e-3 || Math.abs(configured - this.wPayloadConfigured) > 1e-3) {
      robot.setPayload(actual, configured);
      this.wPayloadActual = actual;
      this.wPayloadConfigured = configured;
    }
    const sp = clamp(this.speed, 0.1, 1.2);
    if (Math.abs(sp - this.wSpeed) > 1e-4) {
      robot.setSpeedOverride(sp);
      this.wSpeed = sp;
    }
    if (Math.abs(this.pause - this.wPause) > 1e-4) {
      robot.setCyclePause(this.pause);
      this.wPause = this.pause;
    }
  }

  /** Forget a component's written damage after it was replaced (the physics set it to 0). */
  forgetDamage(joint: number, c: ComponentKind): void {
    if (joint < 0 || joint >= NJ) return;
    const k = joint * NC + COMPONENT_INDEX[c];
    this.touched[k] = 0;
    this.wDmg[k] = NaN;
    this.wRate[k] = 0;
  }

  /** Write healthy values to every lever regardless of what was written before (plant reset). */
  forceHealthy(robot: RobotSim): void {
    this.clear();
    for (let j = 0; j < NJ; j++) {
      const comps = robot.spec?.joints?.[j]?.components ?? [];
      for (const c of comps) {
        robot.setDamageRate(j, c, 0);
        robot.setDamage(j, c, 0);
      }
      robot.setCooling(j, 1);
      robot.setLubrication(j, 1);
      robot.setCalibrationOffset(j, 0);
    }
    robot.setCooling(-1, 1);
    robot.setPayload(this.nominalPayloadKg, this.nominalPayloadKg);
    robot.setSpeedOverride(1);
    robot.setCyclePause(0);
    this.wDmg.fill(NaN);
    this.wRate.fill(0);
    this.touched.fill(0);
    this.wBrake.fill(null);
    this.wCooling.fill(1);
    this.wLube.fill(1);
    this.wCalib.fill(0);
    this.wPayloadActual = this.nominalPayloadKg;
    this.wPayloadConfigured = this.nominalPayloadKg;
    this.wSpeed = 1;
    this.wPause = 0;
  }
}

/** Copy the healthy plant environment into `out`. */
export function healthyEnv(out: EnvState): EnvState {
  const e = LAYOUT.environment;
  out.ambientC = e.ambientC;
  out.humidityPct = e.humidityPct;
  out.dust = e.dust;
  out.floorVibrationMmS = e.floorVibrationMmS;
  out.supplyVoltagePu = e.supplyVoltagePu;
  out.phaseUnbalancePct = e.phaseUnbalancePct;
  out.phaseLoss = e.phaseLoss;
  out.powerOn = e.powerOn;
  return out;
}

/** Assign `src` into `dst` field by field, only where different. Returns true if anything changed. */
export function writeEnv(dst: EnvState, src: EnvState): boolean {
  let changed = false;
  if (dst.ambientC !== src.ambientC) (dst.ambientC = src.ambientC), (changed = true);
  if (dst.humidityPct !== src.humidityPct) (dst.humidityPct = src.humidityPct), (changed = true);
  if (dst.dust !== src.dust) (dst.dust = src.dust), (changed = true);
  if (dst.floorVibrationMmS !== src.floorVibrationMmS) (dst.floorVibrationMmS = src.floorVibrationMmS), (changed = true);
  if (dst.supplyVoltagePu !== src.supplyVoltagePu) (dst.supplyVoltagePu = src.supplyVoltagePu), (changed = true);
  if (dst.phaseUnbalancePct !== src.phaseUnbalancePct) (dst.phaseUnbalancePct = src.phaseUnbalancePct), (changed = true);
  if (dst.phaseLoss !== src.phaseLoss) (dst.phaseLoss = src.phaseLoss), (changed = true);
  if (dst.powerOn !== src.powerOn) (dst.powerOn = src.powerOn), (changed = true);
  return changed;
}
