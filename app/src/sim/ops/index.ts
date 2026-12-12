/**
 * Operations layer: scenarios (causes), diagnosis, maker codes, procedures, work orders, money, KPIs.
 * OWNER: operations engineer. See handoff/ops.md.
 */
import type { ControllerEvent, Engine, Ops, PlantEvent, Procedure, RobotSim, ScenarioDef, StopReason } from '../contract';
import { CATALOG } from './catalog';
import { REASON_TITLE, resolveCode } from './codes';
import { Diagnosis } from './diagnosis';
import { createKpis, economicsOf, updateKpis } from './economics';
import { buildProcedure } from './procedures';
import { ScenarioEngine } from './scenarios';
import { brandOf, fmt, isFiniteNum, jointLabel } from './util';
import { WorkOrders } from './workorders';

const EVENT_CAP = 300;
const NOT_HEALTH: ReadonlySet<string> = new Set(['payload', 'collision', 'cycle', 'energy']);
const DEDUPE_S = 10;

/** Stops that clear by themselves once the plant condition is back to normal (delay in sim seconds). */
const AUTO_RESET: Partial<Record<StopReason, number>> = {
  undervoltage: 10, // DC link recharges, drives re-enable
  overvoltage: 10,
  phase_loss: 10,
  power_loss: 75, // controller boot after power return (ABB keeps 20 s backup; UR reboots)
  ambient_out_of_range: 30,
};

function toDef(s: ScenarioDef): ScenarioDef {
  const d: ScenarioDef = {
    id: s.id,
    title: s.title,
    group: s.group,
    scope: s.scope,
    summary: s.summary,
    develops: s.develops,
    adjustable: s.adjustable,
    progressive: s.progressive,
  };
  if (s.component) d.component = s.component;
  if (s.models) d.models = [...s.models];
  if (s.severityLabel !== undefined) d.severityLabel = s.severityLabel;
  if (s.severityUnit !== undefined) d.severityUnit = s.severityUnit;
  if (s.severityMin !== undefined) d.severityMin = s.severityMin;
  if (s.severityMax !== undefined) d.severityMax = s.severityMax;
  if (s.severityDefault !== undefined) d.severityDefault = s.severityDefault;
  if (s.defaultJoint) d.defaultJoint = { ...s.defaultJoint };
  return d;
}

function conditionNormal(robot: RobotSim, reason: StopReason): boolean {
  const env = robot.env;
  if (!env.powerOn) return false;
  switch (reason) {
    case 'undervoltage':
    case 'overvoltage': {
      const s = robot.spec?.supply;
      const minus = (s?.tolMinusPct ?? (robot.model === 'ur10e' ? 60 : 15)) / 100;
      const plus = (s?.tolPlusPct ?? (robot.model === 'ur10e' ? 15 : 10)) / 100;
      const pu = env.supplyVoltagePu;
      return pu >= 1 - 0.8 * minus && pu <= 1 + 0.8 * plus && !env.phaseLoss;
    }
    case 'phase_loss':
      return !env.phaseLoss;
    case 'power_loss':
      return true;
    case 'ambient_out_of_range': {
      const lo = robot.spec?.ambientMinC ?? (robot.model === 'ur10e' ? 0 : 5);
      const hi = robot.spec?.ambientMaxC ?? 50;
      return env.ambientC >= lo + 1 && env.ambientC <= hi - 1;
    }
    default:
      return false;
  }
}

export function createOps(engine: Engine): Ops {
  const events: PlantEvent[] = [];
  let revision = 0;
  let eventSeq = 0;
  const bump = () => {
    revision++;
  };
  const log = (e: { robotId: string | null; joint?: number; severity: PlantEvent['severity']; title: string; detail: string; code?: string }) => {
    const ev: PlantEvent = { id: `ev${++eventSeq}`, simHours: engine.clock.simHours, realS: engine.clock.realS, robotId: e.robotId, severity: e.severity, title: e.title, detail: e.detail };
    if (e.joint !== undefined && e.joint >= 0) ev.joint = e.joint;
    if (e.code) ev.code = e.code;
    events.push(ev);
    if (events.length > EVENT_CAP) events.splice(0, events.length - EVENT_CAP);
    revision++;
  };

  let diagRef: Diagnosis | null = null;
  const scen = new ScenarioEngine(engine, {
    bump,
    info: (robotId, title, detail, severity = 'info') => log({ robotId, severity, title, detail }),
    removed: (inst) => {
      for (const r of inst.robots) diagRef?.forgetLatched(r, inst.joint);
    },
  });
  const diag = new Diagnosis(engine, {
    bump,
    log,
    // Commissioned state: no machine or operation cause on this robot (room and supply shift plant and twin alike).
    quiet: (robot) => !scen.instances.some((i) => (i.spec.scope === 'joint' || i.spec.scope === 'robot') && i.robots.includes(robot)),
  });
  diagRef = diag;
  const wos = new WorkOrders(engine, diag, scen, { bump, log });
  const kpis = createKpis(engine);
  const catalog = CATALOG.map(toDef);
  /** Fleet robots only: Test Lab copies (`LAB:…`) are resolvable by the engine but never managed here. */
  const fleet = (id: string): RobotSim | undefined => {
    const r = engine.getRobot(id);
    return r && engine.robots.includes(r) ? r : undefined;
  };

  /* controller events */
  const queue: ControllerEvent[] = [];
  const unsubscribe = engine.onEvent((e) => queue.push(e));
  void unsubscribe;
  const lastLogged = new Map<string, number>();
  const lastReset = new Map<string, number>();
  /** Last stop / warning events per robot (fleet and lab), for the codes the controller shows now. */
  const recent = new Map<string, ControllerEvent[]>();
  let describeSeq = 0;

  /** Pure: a controller event as a readable plant event with the maker code (no logging). */
  const describe = (e: ControllerEvent): PlantEvent => {
    const robot = engine.getRobot(e.robotId);
    const code = robot ? resolveCode(brandOf(robot), e) : null;
    const where = e.joint >= 0 ? `${robot ? jointLabel(robot, e.joint) : `Joint ${e.joint + 1}`}: ` : '';
    const unit = e.unit ? ` ${e.unit}` : '';
    const measured = isFiniteNum(e.value) ? `${fmt(e.value, Math.abs(e.value) < 10 ? 2 : 0)}${unit}` : '';
    const limit = isFiniteNum(e.limit) ? `, limit ${fmt(e.limit, Math.abs(e.limit) < 10 ? 2 : 0)}${unit}` : '';
    const what = measured ? `${where}${measured}${limit}. ` : where ? `${where.slice(0, -2)}. ` : '';
    const outcome = e.kind === 'stop' ? 'Robot stopped.' : e.kind === 'warning' ? 'Robot keeps running.' : e.kind === 'resume' ? 'Back in production.' : '';
    const label = robot ? (engine.robots.includes(robot) ? robot.id : 'Test copy') : e.robotId;
    const ev: PlantEvent = {
      id: `ce${++describeSeq}`,
      simHours: e.simHours,
      realS: e.realS,
      robotId: e.robotId,
      severity: code?.severity ?? (e.kind === 'stop' ? 'alarm' : e.kind === 'warning' ? 'warning' : e.kind === 'resume' ? 'ok' : 'info'),
      title: `${label} · ${code ? code.text : REASON_TITLE[e.reason]}`,
      detail: `${what}${outcome}`.trim() || REASON_TITLE[e.reason],
    };
    if (e.joint >= 0) ev.joint = e.joint;
    if (code) ev.code = code.code;
    return ev;
  };

  const remember = (e: ControllerEvent) => {
    if (e.kind !== 'stop' && e.kind !== 'warning') {
      if (e.kind === 'resume') recent.delete(e.robotId);
      return;
    }
    let list = recent.get(e.robotId);
    if (!list) recent.set(e.robotId, (list = []));
    list.push(e);
    if (list.length > 12) list.shift();
  };

  const handleEvent = (e: ControllerEvent) => {
    remember(e);
    const robot = fleet(e.robotId);
    if (!robot) return; // Test Lab copies: never logged, never diagnosed
    const code = resolveCode(brandOf(robot), e);
    diag.onControllerEvent(robot, e, code);
    if (e.reason === 'maintenance_started' || e.reason === 'maintenance_done') return; // work orders log these
    if (e.reason === 'resumed' && engine.clock.realS - (lastReset.get(robot.id) ?? -1e9) < 5) return;
    const key = `${e.robotId}:${e.reason}:${e.joint}:${e.kind}`;
    const t = engine.clock.realS;
    if (t - (lastLogged.get(key) ?? -1e9) < DEDUPE_S) return;
    lastLogged.set(key, t);
    const ev = describe(e);
    log({ robotId: robot.id, joint: ev.joint, severity: ev.severity, code: ev.code, title: ev.title, detail: ev.detail });
  };

  /** Codes the controller shows now: the present stop first, then warnings still standing (last 60 s / 1 sim h). */
  const presentCodes = (robotId: string): { code: string; text: string }[] => {
    const robot = engine.getRobot(robotId);
    if (!robot) return [];
    const brand = brandOf(robot);
    const st = robot.state;
    const out: { code: string; text: string }[] = [];
    const list = recent.get(robotId) ?? [];
    const stopped = st.mode === 'protective_stop' || st.mode === 'fault' || st.mode === 'powered_off' || (st.mode === 'idle' && st.stopReason !== null);
    if (stopped && st.stopReason) {
      let ev: ControllerEvent | undefined;
      for (let i = list.length - 1; i >= 0; i--) if (list[i].kind === 'stop' && list[i].reason === st.stopReason) (ev = list[i]), (i = -1);
      const c = resolveCode(brand, ev ?? { simHours: engine.clock.simHours, realS: engine.clock.realS, robotId, kind: 'stop', reason: st.stopReason, joint: st.stopJoint });
      if (c) out.push({ code: c.code, text: c.text });
    } else if (st.mode === 'powered_off') {
      const c = resolveCode(brand, { simHours: 0, realS: 0, robotId, kind: 'stop', reason: 'power_loss', joint: -1 });
      if (c) out.push({ code: c.code, text: c.text });
    }
    if (st.mode === 'running' || st.mode === 'reduced' || stopped) {
      const now = engine.clock.simHours;
      const real = engine.clock.realS;
      for (let i = list.length - 1; i >= 0 && out.length < 3; i--) {
        const e = list[i];
        if (e.kind !== 'warning') continue;
        if (real - e.realS > 60 && now - e.simHours > 1) continue;
        const c = resolveCode(brand, e);
        if (c && !out.some((x) => x.code === c.code)) out.push({ code: c.code, text: c.text });
      }
    }
    return out;
  };

  /* automatic restart when the plant condition that stopped a robot is back to normal */
  const pending = new Map<string, { sinceSim: number; sinceReal: number; lastTry: number }>();
  const recovery = () => {
    const now = engine.clock.simHours;
    const real = engine.clock.realS;
    for (const r of engine.robots) {
      const st = r.state;
      const reason = st.stopReason ?? (st.mode === 'powered_off' || st.mode === 'idle' ? 'power_loss' : null);
      const stopped = st.mode === 'protective_stop' || st.mode === 'powered_off' || (st.mode === 'idle' && reason !== null);
      const delayS = reason ? AUTO_RESET[reason] : undefined;
      if (!stopped || !reason || delayS === undefined || !conditionNormal(r, reason)) {
        pending.delete(r.id);
        continue;
      }
      let p = pending.get(r.id);
      if (!p) {
        p = { sinceSim: now, sinceReal: real, lastTry: -1e9 };
        pending.set(r.id, p);
      }
      if ((now - p.sinceSim) * 3600 >= delayS && real - p.sinceReal >= 1 && real - p.lastTry >= 2) {
        p.lastTry = real;
        if (r.reset()) {
          lastReset.set(r.id, real);
          pending.delete(r.id);
          const why =
            reason === 'power_loss'
              ? 'Power is back; the controller restarted.'
              : reason === 'ambient_out_of_range'
                ? `Room back to ${fmt(r.env.ambientC)} °C.`
                : `Supply back to ${fmt(r.env.supplyVoltagePu * 100)} % of nominal.`;
          recent.delete(r.id);
          log({ robotId: r.id, severity: 'ok', title: `${r.id} · Restarted`, detail: `${why} Stop cleared after ${fmt(delayS)} s.` });
        }
      }
    }
  };

  const procCache = new Map<string, { key: string; proc: Procedure }>();
  let lastSim = engine.clock.simHours;

  const ops: Ops = {
    catalog,
    active: scen.active,
    findings: diag.store.list,
    workOrders: wos.list,
    events,
    kpis,
    get revision() {
      return revision;
    },

    update(realDt: number) {
      const now = engine.clock.simHours;
      const simDtH = now >= lastSim ? now - lastSim : 0;
      lastSim = now;
      scen.update(simDtH);
      if (queue.length) {
        for (let i = 0; i < queue.length; i++) handleEvent(queue[i]);
        queue.length = 0;
      }
      diag.update(Math.max(0, realDt));
      wos.update();
      recovery();
      updateKpis(kpis, engine, diag.store.list, Math.max(0, realDt));
    },

    activate(defId, target, severity) {
      return scen.activate(defId, target ?? {}, severity);
    },
    deactivate(activeId) {
      scen.deactivate(activeId);
    },
    setSeverity(activeId, severity) {
      scen.setSeverity(activeId, severity);
    },
    resetAll() {
      wos.resetAll();
      scen.resetAll();
      for (const r of engine.robots) {
        if (r.state.mode === 'maintenance') r.endMaintenance();
        if (r.state.mode !== 'running' && r.state.mode !== 'reduced') r.reset();
      }
      diag.resetAll();
      pending.clear();
      procCache.clear();
      queue.length = 0;
      log({ robotId: null, severity: 'ok', title: 'Plant back to normal', detail: 'All robots, the supply and the room are back to healthy settings.' });
    },

    robotHealth(robotId) {
      const r = engine.getRobot(robotId);
      if (!r) return 1;
      let h = 1;
      for (let j = 0; j < 6; j++) h = Math.min(h, ops.jointHealth(robotId, j));
      // Machine condition only: an operator's speed setting or a payload entry is not robot health.
      for (const rec of diag.store.records()) if (rec.robot === r && !rec.lineId && !NOT_HEALTH.has(rec.kind)) h = Math.min(h, rec.health);
      return h;
    },
    jointHealth(robotId, joint) {
      const r = engine.getRobot(robotId);
      if (!r || joint < 0 || joint > 5) return 1;
      const comps = r.spec?.joints?.[joint]?.components ?? ['motor', 'gearbox', 'bearing', 'encoder', 'brake', 'cable'];
      let h = 1;
      for (const c of comps) h = Math.min(h, ops.componentHealth(robotId, joint, c));
      return h;
    },
    componentHealth(robotId, joint, component) {
      return 1 - diag.estimatedDamage(robotId, joint, component);
    },

    confirmFinding(findingId) {
      const rec = diag.store.getById(findingId);
      if (rec && !rec.f.confirmed) {
        rec.f.confirmed = true;
        log({ robotId: rec.lineId ? null : rec.robot.id, severity: 'info', title: `Confirmed: ${rec.f.title}`, detail: 'A technician confirmed the finding.' });
      }
    },
    getProcedure(findingId) {
      const wo = wos.procedureFor(findingId);
      if (wo) return wo;
      const rec = diag.store.getById(findingId);
      if (!rec) return null;
      const key = `${rec.kind}:${rec.subtype}:${rec.f.stage}`;
      const hit = procCache.get(findingId);
      if (hit && hit.key === key) return hit.proc;
      const proc = buildProcedure(rec);
      procCache.set(findingId, { key, proc });
      if (procCache.size > 200) procCache.delete(procCache.keys().next().value as string);
      return proc;
    },
    scheduleWorkOrder(findingId, when) {
      return wos.schedule(findingId, when);
    },
    economics(robotId) {
      const r = engine.getRobot(robotId) ?? engine.robots[0];
      return economicsOf(r, diag);
    },
    evidenceWaveform(findingId) {
      return diag.waveform(findingId);
    },
    indicatorTrend(findingId) {
      return diag.trend(findingId);
    },
    describeEvent(e) {
      return describe(e);
    },
    codesFor(robotId) {
      return presentCodes(robotId);
    },
  };
  return ops;
}
