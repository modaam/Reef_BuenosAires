/**
 * Work orders: schedule (now / next planned stop), run the procedure's steps in sim time, apply the
 * fix through the robot's levers, remove the cause, close the finding.
 */
import type { ComponentKind, Engine, PlantEvent, RobotSim, WorkOrder } from '../contract';
import type { Diagnosis } from './diagnosis';
import type { FindingRec } from './findings';
import { buildProcedure, isRobotWork, procedureHours } from './procedures';
import type { ScenarioEngine } from './scenarios';
import type { FindingKind } from './util';
import { LINE_KINDS, brandOf, fmt, isStopped } from './util';

export const SHIFT_HOURS = 8;
/** A work order never finishes faster than this in real time, so the steps tick visibly at any time scale. */
export const MIN_REAL_S = 10;
/** The robot must have been in maintenance this long (real s) before parts are swapped and it is handed back. */
const MIN_MAINT_REAL_S = 3;
/** After hand-back: check production after this delay, retry `reset()` this many times, this far apart. */
const RETURN_CHECK_S = 2;
const RETURN_TRIES = 3;
/** If the arm cannot reach its service pose (seized, no power) the work goes on after this long (real s). */
const SERVICE_POSE_TIMEOUT_S = 25;

/** The arm is at rest in its service pose. */
function atServicePose(robot: RobotSim): boolean {
  const pose = robot.geometry?.service;
  if (!pose || !pose.length) return true;
  const js = robot.state.joints;
  for (let j = 0; j < js.length && j < pose.length; j++) {
    if (Math.abs(js[j].q - pose[j]) > 0.03 || Math.abs(js[j].qd) > 0.02) return false;
  }
  return true;
}

export interface WorkOrderHooks {
  bump(): void;
  log(e: { robotId: string | null; joint?: number; severity: PlantEvent['severity']; title: string; detail: string }): void;
}

interface Entry {
  wo: WorkOrder;
  rec: FindingRec;
  robotWork: boolean;
  dueSimH: number;
  lastTryRealS: number;
  startRealS: number;
  /** Real time the robot was first seen in maintenance mode, or -1. */
  maintSinceRealS: number;
}

/** A finished robot job waiting to confirm the robot is back in production. */
interface Returning {
  wo: WorkOrder;
  robot: RobotSim;
  joint: number;
  sinceRealS: number;
  tries: number;
  lastTryRealS: number;
}

/** Next planned stop: end of the current 8-hour shift. */
export function nextShiftEnd(simHours: number): number {
  return (Math.floor(simHours / SHIFT_HOURS + 1e-9) + 1) * SHIFT_HOURS;
}

/** Components a repair renews, by finding kind and brand (a UR joint module renews the whole joint). */
function renewedComponents(kind: FindingKind, subtype: string | null, robot: RobotSim): ComponentKind[] {
  const ur = brandOf(robot) === 'ur';
  switch (kind) {
    case 'gearbox':
      if (ur) return ['motor', 'gearbox', 'bearing', 'encoder', 'brake'];
      return subtype === 'lube' ? [] : ['gearbox'];
    case 'bearing':
    case 'motor':
    case 'brake':
    case 'encoder':
      return ur ? ['motor', 'gearbox', 'bearing', 'encoder', 'brake'] : kind === 'encoder' ? ['encoder'] : ['motor', 'bearing', 'brake', 'encoder'];
    case 'cable':
      return ['cable'];
    case 'balancer':
      return ['balancer'];
    case 'mount':
      return ['mount'];
    default:
      return [];
  }
}

export class WorkOrders {
  readonly list: WorkOrder[] = [];
  private readonly entries: Entry[] = [];
  private seq = 0;

  constructor(
    private readonly engine: Engine,
    private readonly diag: Diagnosis,
    private readonly scen: ScenarioEngine,
    private readonly hooks: WorkOrderHooks,
  ) {}

  private get now(): number {
    return this.engine.clock.simHours;
  }

  procedureFor(findingId: string) {
    const e = this.entries.find((x) => x.wo.findingId === findingId && x.wo.status !== 'done');
    return e?.wo.procedure ?? null;
  }

  schedule(findingId: string, when: 'now' | 'next_stop'): WorkOrder | null {
    const rec = this.diag.store.getById(findingId);
    if (!rec) return null;
    const existing = this.entries.find((x) => x.wo.findingId === findingId && x.wo.status !== 'done');
    if (existing) {
      if (when === 'now' && existing.wo.status === 'scheduled') {
        existing.wo.when = 'now';
        this.start(existing);
      }
      return existing.wo;
    }
    const procedure = buildProcedure(rec);
    const wo: WorkOrder = {
      id: `wo${++this.seq}`,
      findingId,
      robotId: rec.robot.id,
      title: procedure.title,
      status: 'scheduled',
      when,
      stepIndex: 0,
      progress: 0,
      procedure,
      startedSimHours: null,
      finishedSimHours: null,
    };
    const entry: Entry = { wo, rec, robotWork: isRobotWork(rec.kind), dueSimH: when === 'now' ? this.now : nextShiftEnd(this.now), lastTryRealS: -1e9, startRealS: 0, maintSinceRealS: -1 };
    this.entries.push(entry);
    this.list.push(wo);
    rec.f.workOrderId = wo.id;
    this.hooks.log({
      robotId: rec.lineId ? null : rec.robot.id,
      joint: rec.f.joint,
      severity: 'info',
      title: `Work order: ${wo.title}`,
      detail: when === 'now' ? `Starts now. About ${fmt(procedureHours(procedure), 1)} h of work.` : `Planned for the next stop, in ${fmt(entry.dueSimH - this.now, 1)} h at the latest.`,
    });
    if (when === 'now') this.start(entry);
    this.trim();
    this.hooks.bump();
    return wo;
  }

  private start(e: Entry): void {
    e.wo.status = 'in_progress';
    e.wo.startedSimHours = this.now;
    e.wo.stepIndex = 0;
    e.wo.progress = 0;
    e.startRealS = this.engine.clock.realS;
    e.maintSinceRealS = -1;
    if (e.robotWork) {
      e.rec.robot.beginMaintenance();
      e.lastTryRealS = this.engine.clock.realS;
    }
    this.hooks.log({
      robotId: e.rec.lineId ? null : e.rec.robot.id,
      joint: e.rec.f.joint,
      severity: 'info',
      title: `Work started: ${e.wo.title}`,
      detail: e.robotWork ? `${e.rec.robot.id} moves to its service pose. First step: ${e.wo.procedure.steps[0]?.title.toLowerCase() ?? 'start'}.` : `Crew on site. First step: ${e.wo.procedure.steps[0]?.title.toLowerCase() ?? 'start'}.`,
    });
    this.hooks.bump();
  }

  update(): void {
    const now = this.now;
    const real = this.engine.clock.realS;
    for (let i = this.entries.length - 1; i >= 0; i--) {
      const e = this.entries[i];
      const wo = e.wo;
      if (wo.status === 'scheduled') {
        if (!this.diag.store.getById(wo.findingId)) {
          // The fault cleared before the work began.
          this.entries.splice(i, 1);
          wo.status = 'cancelled';
          wo.finishedSimHours = now;
          this.hooks.log({ robotId: wo.robotId, joint: e.rec.f.joint, severity: 'info', title: `Work order cancelled: ${wo.title}`, detail: 'The fault is no longer present.' });
          this.hooks.bump();
          continue;
        }
        const robot = e.rec.robot;
        const stoppedByItself = e.robotWork && isStopped(robot) && robot.env.powerOn;
        if (now >= e.dueSimH - 1e-9 || stoppedByItself) this.start(e);
        continue;
      }
      if (wo.status !== 'in_progress' || wo.startedSimHours === null) continue;
      const robot = e.rec.robot;
      if (e.robotWork && robot.state.mode !== 'maintenance' && robot.env.powerOn && real - e.lastTryRealS > 2) {
        robot.beginMaintenance();
        e.lastTryRealS = real;
      }
      if (e.robotWork && robot.state.mode === 'maintenance' && e.maintSinceRealS < 0) e.maintSinceRealS = real;
      const totalMin = Math.max(1e-6, procedureHours(wo.procedure) * 60);
      // The slower of sim-time and real-time progress: never faster than MIN_REAL_S real seconds.
      const simFrac = Math.max(0, (now - wo.startedSimHours) * 60) / totalMin;
      const realFrac = Math.max(0, real - e.startRealS) / MIN_REAL_S;
      const elapsedMin = Math.min(simFrac, realFrac) * totalMin;
      let acc = 0;
      let idx = wo.procedure.steps.length - 1;
      for (let s = 0; s < wo.procedure.steps.length; s++) {
        acc += wo.procedure.steps[s].minutes;
        if (elapsedMin < acc) {
          idx = s;
          break;
        }
      }
      let progress = Math.min(1, elapsedMin / totalMin);
      // Parts are swapped only once the robot has really been held in its service pose for a moment.
      const inMaint = e.maintSinceRealS >= 0 ? real - e.maintSinceRealS : -1;
      const held = !e.robotWork || !robot.env.powerOn || (inMaint >= MIN_MAINT_REAL_S && (atServicePose(robot) || inMaint >= SERVICE_POSE_TIMEOUT_S));
      if (progress >= 1 && !held) progress = 0.999;
      if (idx !== wo.stepIndex) {
        wo.stepIndex = idx;
        this.hooks.bump();
      }
      wo.progress = progress;
      if (progress >= 1) this.complete(e);
    }
    this.checkReturns(real);
  }

  private readonly returning: Returning[] = [];

  /** Confirm robots handed back after a repair are really producing; reset a stop from the hand-over. */
  private checkReturns(real: number): void {
    for (let i = this.returning.length - 1; i >= 0; i--) {
      const r = this.returning[i];
      const mode = r.robot.state.mode;
      if (real - r.sinceRealS < RETURN_CHECK_S) continue;
      if (mode === 'running' || mode === 'reduced') {
        this.returning.splice(i, 1);
        this.hooks.log({ robotId: r.robot.id, joint: r.joint, severity: 'ok', title: `Work done: ${r.wo.title}`, detail: `${r.robot.id} returned to production after ${fmt((r.wo.finishedSimHours ?? 0) - (r.wo.startedSimHours ?? 0), 1)} h of work.` });
        this.hooks.bump();
        continue;
      }
      if (real - r.lastTryRealS < RETURN_CHECK_S) continue;
      if (r.tries < RETURN_TRIES) {
        r.tries++;
        r.lastTryRealS = real;
        if (mode === 'maintenance') r.robot.endMaintenance();
        else r.robot.reset();
        continue;
      }
      this.returning.splice(i, 1);
      const why = r.robot.state.stopReason ? ` (${r.robot.state.stopReason.replace(/_/g, ' ')})` : '';
      this.hooks.log({ robotId: r.robot.id, joint: r.joint, severity: 'warning', title: `Work done, ${r.robot.id} did not restart: ${r.wo.title}`, detail: `The repair is finished but the robot is ${mode.replace(/_/g, ' ')}${why}. Check it and reset by hand.` });
      this.hooks.bump();
    }
  }

  private complete(e: Entry): void {
    const { wo, rec } = e;
    const robot = rec.robot;
    const joint = rec.f.joint;
    const lineLevel = LINE_KINDS.has(rec.kind);
    // 1. Remove the cause so it does not grow back.
    this.scen.repair(rec.kind, robot, joint, lineLevel);
    // 2. Renew parts.
    const renewed = renewedComponents(rec.kind, rec.subtype, robot);
    const targets = rec.kind === 'cable' ? [0, 1, 2, 3, 4, 5] : rec.kind === 'mount' ? [0] : rec.kind === 'balancer' ? [1] : [joint];
    for (const j of targets) {
      if (j < 0) continue;
      const comps = robot.spec?.joints?.[j]?.components;
      for (const c of renewed) {
        if (comps && !comps.includes(c)) continue;
        robot.replaceComponent(j, c);
        this.scen.forgetDamage(robot.id, j, c);
      }
    }
    // 3. Back to production.
    if (e.robotWork) {
      this.diag.noteHandover(robot.id);
      robot.endMaintenance();
    } else {
      for (const r of this.engine.robots) {
        if (r.lineId === robot.lineId && (r.state.mode === 'protective_stop' || r.state.mode === 'powered_off')) r.reset();
      }
    }
    // 4. Close this finding and any other finding the same repair cleared (a joint module renews the whole joint).
    this.diag.onRepaired(rec, 'Repaired');
    if (renewed.length && joint >= 0) {
      for (const other of [...this.diag.store.records()]) {
        if (other.robot === robot && other.f.joint === joint && (renewed.includes(other.f.component as ComponentKind) || (other.kind === 'cooling' && renewed.includes('motor')))) {
          this.scen.repair(other.kind, robot, joint, false);
          this.diag.onRepaired(other, 'Repaired');
        }
      }
    }
    wo.status = 'done';
    wo.progress = 1;
    wo.stepIndex = wo.procedure.steps.length - 1;
    wo.finishedSimHours = this.now;
    const i = this.entries.indexOf(e);
    if (i >= 0) this.entries.splice(i, 1);
    if (e.robotWork) this.returning.push({ wo, robot, joint, sinceRealS: this.engine.clock.realS, tries: 0, lastTryRealS: this.engine.clock.realS });
    else this.hooks.log({ robotId: null, joint, severity: 'ok', title: `Work done: ${wo.title}`, detail: `Line ${robot.lineId} back to normal.` });
    this.trim();
    this.hooks.bump();
  }

  private trim(): void {
    while (this.list.length > 60) {
      const k = this.list.findIndex((w) => w.status === 'done' || w.status === 'cancelled');
      if (k < 0) break;
      this.list.splice(k, 1);
    }
  }

  resetAll(): void {
    this.returning.length = 0;
    for (const e of this.entries) if (e.wo.status === 'in_progress' && e.robotWork && e.rec.robot.state.mode === 'maintenance') e.rec.robot.endMaintenance();
    this.entries.length = 0;
    this.list.length = 0;
    this.hooks.bump();
  }
}
