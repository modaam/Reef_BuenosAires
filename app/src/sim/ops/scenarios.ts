/**
 * Scenario engine: activate / deactivate / severity / growth in sim time, composed onto the
 * robots' levers and environments every frame (see levers.ts).
 */
import type { ActiveScenario, Engine, EnvState, RobotSim, ScenarioTarget } from '../contract';
import { LAYOUT } from '../layout';
import { CATALOG_BY_ID, growthConstant, levelOf, severityOf, type ScenarioInstance, type ScenarioSpec } from './catalog';
import { RobotLevers, healthyEnv, writeEnv } from './levers';
import type { FindingKind } from './util';
import { isProducing, jointLabel } from './util';

export interface ScenarioHooks {
  bump(): void;
  /** A scenario was switched off by the presenter (not repaired): forget evidence latched for it. */
  removed?(inst: ScenarioInstance): void;
  info(robotId: string | null, title: string, detail: string, severity?: 'info' | 'ok'): void;
}

const CLOG_WEEKS = 4; // filters fully clogged after about 4 weeks at full exposure (UR checks filters monthly)

export class ScenarioEngine {
  readonly active: ActiveScenario[] = [];
  private readonly insts: ScenarioInstance[] = [];
  readonly levers = new Map<string, RobotLevers>();
  private readonly envScratch: EnvState = healthyEnv({} as EnvState);
  private readonly lastBumpLevel = new Map<string, number>();
  private readonly pubById = new Map<string, ActiveScenario>();
  private seq = 0;

  constructor(
    private readonly engine: Engine,
    private readonly hooks: ScenarioHooks,
  ) {
    for (const r of engine.robots) this.levers.set(r.id, new RobotLevers(r));
  }

  get instances(): readonly ScenarioInstance[] {
    return this.insts;
  }

  private applicable(spec: ScenarioSpec, r: RobotSim): boolean {
    if (spec.models && !spec.models.includes(r.model)) return false;
    return spec.appliesTo ? spec.appliesTo(r) : true;
  }

  private resolveRobot(spec: ScenarioSpec, target: ScenarioTarget): RobotSim | null {
    if (target.robotId) {
      const r = this.engine.getRobot(target.robotId);
      // Scenarios act on the fleet only (Test Lab copies are driven by the lab, not by scenarios).
      return r && this.engine.robots.includes(r) && this.applicable(spec, r) ? r : null;
    }
    const cands = this.engine.robots.filter((r) => this.applicable(spec, r) && (!target.lineId || r.lineId === target.lineId));
    if (cands.length === 0) return null;
    return cands.find((r) => r.id === spec.defaultRobot) ?? cands[0];
  }

  private resolveJoint(spec: ScenarioSpec, robot: RobotSim, target: ScenarioTarget): number {
    if (spec.fixedJoint !== undefined) return spec.fixedJoint;
    const has = (j: number) => {
      if (!Number.isInteger(j) || j < 0 || j > 5) return false;
      const comps = robot.spec?.joints?.[j]?.components;
      return !spec.component || !comps || comps.includes(spec.component);
    };
    if (target.joint !== undefined && has(target.joint)) return target.joint;
    const def = spec.defaultJoint?.[robot.model];
    if (def !== undefined && has(def)) return def;
    for (let j = 0; j < 6; j++) if (has(j)) return j;
    return -1;
  }

  activate(defId: string, target: ScenarioTarget = {}, severity?: number): ActiveScenario | null {
    const spec = CATALOG_BY_ID.get(defId);
    if (!spec) return null;
    let robots: RobotSim[];
    let joint = -1;
    let lineId: string | null = null;
    let pubTarget: ScenarioTarget;
    let label: string;
    if (spec.scope === 'joint' || spec.scope === 'robot') {
      const robot = this.resolveRobot(spec, target);
      if (!robot) return null;
      robots = [robot];
      if (spec.scope === 'joint' || spec.fixedJoint !== undefined) {
        joint = this.resolveJoint(spec, robot, target);
        if (joint < 0) return null;
      }
      pubTarget = spec.scope === 'joint' ? { robotId: robot.id, joint } : { robotId: robot.id };
      label = spec.scope === 'joint' ? `${spec.title} · ${robot.id} · ${jointLabel(robot, joint)}` : `${spec.title} · ${robot.id}`;
    } else {
      lineId = target.lineId ?? (target.robotId ? this.engine.getRobot(target.robotId)?.lineId ?? null : null);
      if (spec.scope === 'line' && !lineId) {
        const firstWithRobots = LAYOUT.lines.find((l) => this.engine.robots.some((r) => r.lineId === l.id && this.applicable(spec, r)));
        lineId = firstWithRobots?.id ?? null;
      }
      if (lineId && !LAYOUT.lines.some((l) => l.id === lineId) && !this.engine.robots.some((r) => r.lineId === lineId)) return null;
      robots = this.engine.robots.filter((r) => this.applicable(spec, r) && (!lineId || r.lineId === lineId));
      if (robots.length === 0) return null;
      pubTarget = lineId ? { lineId } : {};
      label = `${spec.title} · ${lineId ? `Line ${lineId}` : 'Plant'}`;
    }

    // Same scenario on the same target: adjust it instead of stacking a copy.
    const dup = this.insts.find(
      (i) => i.spec.id === spec.id && i.joint === joint && i.lineId === lineId && i.robots.length === robots.length && i.robots.every((r, k) => r === robots[k]),
    );
    if (dup) {
      if (severity !== undefined) this.setSeverity(dup.id, severity);
      return this.active.find((a) => a.id === dup.id) ?? null;
    }

    const sev = severity ?? spec.severityDefault ?? spec.severityMax ?? 1;
    const level = levelOf(spec, sev);
    const id = `sc${++this.seq}`;
    const inst: ScenarioInstance = {
      id,
      spec,
      robots,
      joint,
      lineId,
      level,
      k: spec.growth ? growthConstant(levelOf(spec, spec.severityDefault ?? 25), spec.growth.weeksToCritical) : 0,
      elapsedH: 0,
      aux: 0,
    };
    const pub: ActiveScenario = {
      id,
      defId: spec.id,
      target: pubTarget,
      severity: spec.adjustable ? severityOf(spec, level) : sev,
      level,
      startedSimHours: this.engine.clock.simHours,
      label,
    };
    this.insts.push(inst);
    this.active.push(pub);
    this.pubById.set(id, pub);
    this.lastBumpLevel.set(id, level);
    this.compose();
    if (spec.start) for (const r of robots) spec.start(inst, r);
    this.hooks.bump();
    return pub;
  }

  deactivate(activeId: string, repaired = false): void {
    const i = this.insts.findIndex((x) => x.id === activeId);
    if (i < 0) return;
    const inst = this.insts[i];
    this.insts.splice(i, 1);
    const ai = this.active.findIndex((a) => a.id === activeId);
    if (ai >= 0) this.active.splice(ai, 1);
    this.lastBumpLevel.delete(activeId);
    this.pubById.delete(activeId);
    this.compose();
    if (inst.spec.stop) for (const r of inst.robots) inst.spec.stop(inst, r);
    if (!repaired) {
      // Undo: a stop this cause produced is cleared (the controller would pass its next check).
      const reasons = inst.spec.stopReasons;
      if (reasons) for (const r of inst.robots) if ((r.state.mode === 'protective_stop' || r.state.mode === 'fault') && r.state.stopReason && reasons.includes(r.state.stopReason)) r.reset();
      this.hooks.removed?.(inst);
    }
    this.hooks.bump();
  }

  setSeverity(activeId: string, severity: number): void {
    const inst = this.insts.find((x) => x.id === activeId);
    const pub = this.active.find((a) => a.id === activeId);
    if (!inst || !pub || !Number.isFinite(severity)) return;
    inst.level = levelOf(inst.spec, severity);
    pub.level = inst.level;
    pub.severity = inst.spec.adjustable ? severityOf(inst.spec, inst.level) : severity;
    this.lastBumpLevel.set(activeId, inst.level);
    this.compose();
    this.hooks.bump();
  }

  /** Stop every scenario and write healthy values to every lever and environment. */
  resetAll(): void {
    const all = [...this.insts];
    this.insts.length = 0;
    this.active.length = 0;
    this.lastBumpLevel.clear();
    this.pubById.clear();
    for (const inst of all) if (inst.spec.stop) for (const r of inst.robots) inst.spec.stop(inst, r);
    for (const r of this.engine.robots) {
      this.levers.get(r.id)?.forceHealthy(r);
      writeEnv(r.env, healthyEnv(this.envScratch));
    }
    this.hooks.bump();
  }

  /** Advance growth in sim time and re-apply all causes. */
  update(simDtH: number): void {
    let ended: ScenarioInstance[] | null = null;
    for (const inst of this.insts) {
      inst.elapsedH += simDtH;
      const spec = inst.spec;
      if (spec.progressive && spec.growth && inst.level < 1 && simDtH > 0) {
        const gate = spec.scope === 'joint' || spec.scope === 'robot' ? isProducing(inst.robots[0]) : true;
        if (gate) {
          // Exact solution of dℓ/dt = k (1 + 2ℓ) over the step (stable at any time scale).
          const next = ((1 + 2 * inst.level) * Math.exp(2 * inst.k * simDtH) - 1) / 2;
          inst.level = Math.min(1, next);
          const pub = this.pubById.get(inst.id);
          if (pub) {
            pub.level = inst.level;
            pub.severity = severityOf(spec, inst.level);
          }
          if (Math.abs(inst.level - (this.lastBumpLevel.get(inst.id) ?? 0)) >= 0.005) {
            this.lastBumpLevel.set(inst.id, inst.level);
            this.hooks.bump();
          }
        }
      }
      if (spec.id === 'humidity-dust' && simDtH > 0) inst.aux = Math.min(1, inst.aux + (simDtH * inst.level) / (CLOG_WEEKS * 168));
      if (spec.durationH && inst.elapsedH >= spec.durationH(inst)) (ended ??= []).push(inst);
    }
    if (ended) {
      for (const inst of ended) {
        this.deactivate(inst.id);
        if (inst.spec.id === 'power-cut') this.hooks.info(null, `Power restored${inst.lineId ? ` · Line ${inst.lineId}` : ''}`, 'Mains supply is back. Robots restart once their controllers are up.', 'ok');
      }
    }
    this.compose();
  }

  /** Rebuild every robot's levers and environment from the active scenarios and write the changes. */
  compose(): void {
    for (const r of this.engine.robots) {
      const lv = this.levers.get(r.id);
      if (!lv) continue;
      lv.clear();
      const env = healthyEnv(this.envScratch);
      for (const inst of this.insts) {
        if (!inst.robots.includes(r)) continue;
        if (inst.spec.levers) inst.spec.levers(inst, r, lv);
        if (inst.spec.env) inst.spec.env(inst, r, env);
      }
      lv.sync(r);
      writeEnv(r.env, env);
    }
  }

  /** Scenario instances that cause a finding of `kind` on this robot (and joint, for joint scenarios). */
  causesOf(kind: FindingKind, robot: RobotSim, joint: number, lineLevel: boolean): ScenarioInstance[] {
    return this.insts.filter((inst) => {
      if (!inst.spec.causes.includes(kind)) return false;
      if (lineLevel) return inst.robots.some((r) => r.lineId === robot.lineId);
      if (!inst.robots.includes(robot)) return false;
      if (inst.spec.scope === 'joint' && joint >= 0 && inst.joint !== joint) return false;
      return true;
    });
  }

  /** The repair for a finding removes its causes so they do not grow back. */
  repair(kind: FindingKind, robot: RobotSim, joint: number, lineLevel: boolean): number {
    const causes = this.causesOf(kind, robot, joint, lineLevel);
    for (const inst of causes) {
      if (inst.spec.id === 'humidity-dust' && kind === 'cabinet') inst.aux = 0; // filters cleaned; the room stays dusty
      else this.deactivate(inst.id, true);
    }
    this.compose();
    return causes.length;
  }

  forgetDamage(robotId: string, joint: number, component: Parameters<RobotLevers['forgetDamage']>[1]): void {
    this.levers.get(robotId)?.forgetDamage(joint, component);
  }
}
