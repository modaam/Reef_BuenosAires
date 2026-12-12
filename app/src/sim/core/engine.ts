/** The physics engine: owns the robots, the clock and the event bus. */
import type { ControllerEvent, Engine, LabSession, RobotSim, SimClock } from '../contract';
import { CoreLab } from './lab';
import { LAYOUT } from '../layout';
import type { Mj } from './mujoco';
import { loadMjcf, loadMujoco } from './mujoco';
import { CoreRobot, DT } from './robot';

export interface EngineOptions {
  /** Only create these robots (tests). Default: every cell of the layout. */
  robots?: string[];
  /** Initial time scale, sim seconds per real second. */
  timeScale?: number;
}

/** At most this many 2 ms steps per frame (50 ms of motion); slower frames drop time instead of spiralling. */
const MAX_STEPS = 25;

export class CoreEngine implements Engine {
  ready = false;
  readonly robots: CoreRobot[] = [];
  readonly clock: SimClock = { realS: 0, simHours: 0, timeScale: 60, paused: false };
  private readonly listeners = new Set<(e: ControllerEvent) => void>();
  private readonly emitFn: (e: ControllerEvent) => void;
  private acc = 0;
  private labSession: CoreLab | null = null;
  /** Last frame's physics cost, ms (for the dev overlay / tests). */
  lastStepMs = 0;

  constructor(
    private readonly mj: Mj,
    private readonly xml: Record<string, string>,
    opts: EngineOptions = {},
  ) {
    if (opts.timeScale) this.clock.timeScale = opts.timeScale;
    const cells = LAYOUT.cells.filter((c) => !opts.robots || opts.robots.includes(c.robotId));
    const emit = (e: ControllerEvent) => {
      for (const l of this.listeners) {
        try {
          l(e);
        } catch (err) {
          console.error('[reef] event listener failed', err);
        }
      }
    };
    this.emitFn = emit;
    cells.forEach((cell) => {
      const index = LAYOUT.cells.indexOf(cell);
      this.robots.push(new CoreRobot(mj, xml[cell.model], cell, index, { emit, clock: this.clock }));
    });
    this.ready = true;
  }

  getRobot(id: string): RobotSim | undefined {
    const lab = this.labSession;
    if (lab && id.startsWith('LAB:')) {
      if (id === lab.test.id) return lab.test;
      if (id === lab.baseline.id) return lab.baseline;
      return undefined;
    }
    return this.robots.find((r) => r.id === id);
  }

  get lab(): LabSession | null {
    return this.labSession;
  }

  openLab(sourceRobotId: string): LabSession {
    const src = this.robots.find((r) => r.id === sourceRobotId);
    if (!src) throw new Error(`openLab: no fleet robot ${sourceRobotId}`);
    this.closeLab();
    this.labSession = new CoreLab(this.mj, this.xml[src.model], src, this.clock, this.emitFn);
    return this.labSession;
  }

  closeLab(): void {
    if (!this.labSession) return;
    this.labSession.dispose();
    this.labSession = null;
  }

  step(realDt: number): void {
    if (this.clock.paused) return;
    const dt = Math.min(0.05, Math.max(0, Number.isFinite(realDt) ? realDt : 0));
    if (dt <= 0) return;
    const t0 = performance.now();
    const realStart = this.clock.realS;
    this.acc += dt;
    let n = Math.floor(this.acc / DT + 1e-9);
    if (n > MAX_STEPS) n = MAX_STEPS;
    this.acc -= n * DT;
    if (this.acc > DT * MAX_STEPS) this.acc = 0;
    const simDt = dt * this.clock.timeScale;
    this.clock.realS += dt;
    this.clock.simHours += simDt / 3600;
    for (const r of this.robots) r.advance(n, dt, simDt, realStart);
    if (this.labSession) this.labSession.step(n, dt, simDt, realStart, this.clock);
    this.lastStepMs = performance.now() - t0;
  }

  setTimeScale(x: number): void {
    if (Number.isFinite(x) && x > 0) this.clock.timeScale = Math.min(86400 * 7, x);
  }

  setPaused(p: boolean): void {
    this.clock.paused = !!p;
  }

  onEvent(cb: (e: ControllerEvent) => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  dispose(): void {
    this.closeLab();
    for (const r of this.robots) r.dispose();
    this.robots.length = 0;
    this.listeners.clear();
    this.ready = false;
  }
}

export async function createCoreEngine(opts: EngineOptions = {}): Promise<CoreEngine> {
  const mj = await loadMujoco();
  const models = Array.from(new Set(LAYOUT.cells.filter((c) => !opts.robots || opts.robots.includes(c.robotId)).map((c) => c.model)));
  const xml: Record<string, string> = {};
  for (const m of models) xml[m] = await loadMjcf(m);
  return new CoreEngine(mj, xml, opts);
}
