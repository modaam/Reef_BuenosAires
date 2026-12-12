/** Helpers shared by the physics-core tests (test-only module). */
import type { ControllerEvent, RobotState } from '../contract';
import type { CoreEngine } from './engine';
import { createCoreEngine } from './engine';
import type { CoreRobot } from './robot';

export async function engineWith(robots: string[], timeScale = 1): Promise<{ eng: CoreEngine; events: ControllerEvent[] }> {
  const eng = await createCoreEngine({ robots, timeScale });
  const events: ControllerEvent[] = [];
  eng.onEvent((e) => events.push(e));
  return { eng, events };
}

/** Step the engine at 60 fps for `seconds` of real time, calling `each` after every frame. */
export function run(eng: CoreEngine, seconds: number, each?: (frame: number) => void | boolean): void {
  const n = Math.round(seconds * 60);
  for (let f = 0; f < n; f++) {
    eng.step(1 / 60);
    if (each && each(f) === true) return;
  }
}

/** Run until the robot has recorded `k` more complete cycles. */
export function runCycles(eng: CoreEngine, r: CoreRobot, k: number): void {
  const start = r.lastCycle?.cycle ?? 0;
  const limit = (r.program.duration * (k + 2) + 5) * 60;
  for (let f = 0; f < limit; f++) {
    eng.step(1 / 60);
    if ((r.lastCycle?.cycle ?? 0) >= start + k) return;
  }
}

export function allFinite(s: RobotState): boolean {
  const nums: number[] = [s.speedScale, s.supplyV, s.busV, s.powerW, s.powerExpectedW, s.energyKWh, s.operatingHours, s.cycleTimeS, s.cycleEnergyWh, s.tcpErrorMm, s.controllerTempC, ...s.tcp];
  for (const j of s.joints)
    nums.push(j.q, j.qTarget, j.qd, j.followErr, j.torque, j.torqueExpected, j.current, j.currentExpected, j.voltage, j.tempWinding, j.tempHousing, j.tempExpected, j.friction, j.frictionExpected, j.backlashArcmin, j.vibrationMmS, j.loadFactor, j.gearLifeUsed);
  return nums.every(Number.isFinite);
}

export function rms(a: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * a[i];
  return Math.sqrt(s / Math.max(1, a.length));
}

/** Best damage and R² of a hypothesis against the last measured cycle (same metric as ops). */
export function fit(r: CoreRobot, joint: number, component: Parameters<CoreRobot['synthesizeCurrent']>[0]['component']): { d: number; r2: number } {
  const rec = r.lastCycle!;
  const m = rec.current[joint];
  const sse = (x: ArrayLike<number>) => {
    let s = 0;
    for (let k = 0; k < rec.n; k++) s += (m[k] - x[k]) ** 2;
    return s;
  };
  const e0 = sse(rec.currentExpected[joint]);
  let best = Infinity;
  let bd = 0;
  for (let d = 0; d <= 1.0001; d += 0.025) {
    const e = sse(r.synthesizeCurrent({ joint, component, damage: d })!);
    if (e < best) {
      best = e;
      bd = d;
    }
  }
  return { d: bd, r2: 1 - best / Math.max(1e-12, e0) };
}

/** Mean torque in the direction of motion (work-producing torque) of a joint over the last cycle, and its energy. */
export function jointWork(r: CoreRobot, j: number, measured = true): { tauMotion: number; energyJ: number; netJ: number } {
  const rec = r.lastCycle!;
  const n = r.spec.joints[j].gearRatio;
  const kt = r.P.joints.kt[j];
  let s = 0;
  let c = 0;
  let e = 0;
  let net = 0;
  for (let k = 0; k < rec.n; k++) {
    const qd = k > 0 ? (rec.qTarget[j][k] - rec.qTarget[j][k - 1]) / rec.dt : 0;
    const tau = (measured ? rec.current[j][k] : rec.currentExpected[j][k]) * n * kt;
    if (Math.abs(qd) > 0.05) {
      s += tau * Math.sign(qd);
      c++;
    }
    e += Math.max(0, tau * qd) * rec.dt;
    net += tau * qd * rec.dt;
  }
  return { tauMotion: c ? s / c : 0, energyJ: e, netJ: net };
}
