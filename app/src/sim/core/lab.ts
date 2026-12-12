/**
 * Test Lab: two copies of one fleet robot (`LAB:<id>:test`, `LAB:<id>:base`) with the source's present condition,
 * running the same program in phase on their own lab clock. The UI tweaks `test` through the normal levers and `env`.
 */
import type { ControllerEvent, LabSession, SimClock } from '../contract';
import type { Mj } from './mujoco';
import { CoreRobot } from './robot';
import { clamp, finite, hashString } from './math';

export class CoreLab implements LabSession {
  readonly sourceRobotId: string;
  readonly test: CoreRobot;
  readonly baseline: CoreRobot;
  /** Lab clock: real time follows the engine, sim hours count lab time (stepping + fast-forward). */
  readonly clock: SimClock;

  constructor(
    mj: Mj,
    xml: string,
    private readonly source: CoreRobot,
    engineClock: SimClock,
    emit: (e: ControllerEvent) => void,
  ) {
    this.sourceRobotId = source.id;
    this.clock = { realS: engineClock.realS, simHours: 0, timeScale: engineClock.timeScale, paused: false };
    const hooks = { emit, clock: this.clock };
    const seed = hashString(`LAB:${source.id}`);
    const mk = (kind: 'test' | 'base', label: string) =>
      new CoreRobot(mj, xml, source.cell, 0, hooks, { id: `LAB:${source.id}:${kind}`, name: `${source.name} · ${label}`, program: source.program, seed });
    this.test = mk('test', 'Lab test');
    this.baseline = mk('base', 'Lab baseline');
    this.resync();
  }

  get simHours(): number {
    return this.clock.simHours;
  }

  /** Called by the engine every frame with the same physics steps as the fleet. */
  step(n: number, realDt: number, simDt: number, realStart: number, engineClock: SimClock): void {
    this.clock.realS = engineClock.realS;
    this.clock.timeScale = engineClock.timeScale;
    this.clock.simHours += simDt / 3600;
    this.test.advance(n, realDt, simDt, realStart);
    this.baseline.advance(n, realDt, simDt, realStart);
  }

  fastForward(simHours: number): void {
    const h = clamp(finite(simHours), 0, 24 * 366);
    if (h <= 0) return;
    // chunks small enough for stops to fire on the way and for a smooth slow-signal trend (≤ 240 per jump)
    const chunks = Math.min(240, Math.max(1, Math.ceil(h / 0.25)));
    const dh = h / chunks;
    for (let i = 0; i < chunks; i++) {
      this.clock.simHours += dh;
      this.test.ffChunk(dh);
      this.baseline.ffChunk(dh);
    }
  }

  resetTest(): void {
    this.test.copyConditionFrom(this.baseline, { rates: true, energy: true });
    this.test.copyDynamicsFrom(this.baseline);
  }

  resync(): void {
    const v = this.source.variantIndex();
    for (const r of [this.test, this.baseline]) {
      r.copyConditionFrom(this.source, { rates: false, energy: false });
      r.restartProgram(v);
      r.copyLastCycleFrom(this.source);
    }
    // identical starting point (noise generator included)
    this.test.copyDynamicsFrom(this.baseline);
  }

  dispose(): void {
    this.test.dispose();
    this.baseline.dispose();
  }
}

