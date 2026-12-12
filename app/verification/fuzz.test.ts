/**
 * Independent check E (robustness only): can anything a presenter (or a bug in the UI / ops layer) does
 * break the physics during a live demo?
 *
 *  1. Random abuse: 8 robots + a Test Lab, ~20 000 frames; at random frames a random lever / environment value
 *     (in range, out of range, NaN, ±Infinity), stops, resets, maintenance, replacements, time-scale changes
 *     (1 … 604 800), odd frame lengths, lab open / close / fast-forward. After every frame every robot is checked
 *     for non-finite numbers, runaway temperature / speed / torque, negative or decreasing energy, damage outside 0…1.
 *  2. Recovery: everything is put back to healthy the way an operator would (environment, levers, replace parts,
 *     end maintenance, reset). Every robot must be running again.
 *  3. Long run: a fresh healthy plant for one simulated year at 86 400× (1 sim day per real second):
 *     no stop, no NaN, temperatures and energy per day steady; per-frame cost for 8 robots.
 *
 * Run from /Users/mobzy/Reef/app:  npx vitest run --config verification/vitest.config.ts verification/fuzz.test.ts
 * Results: verification/results/fuzz.json
 */
import { describe, expect, it } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import type { ComponentKind, ControllerEvent, RobotSim, StopReason } from '../src/sim/contract';
import { LAYOUT } from '../src/sim/layout';
import { createEngine } from '../src/sim/core/index';
import type { CoreEngine } from '../src/sim/core/engine';

const COMPONENTS: ComponentKind[] = ['motor', 'gearbox', 'bearing', 'encoder', 'brake', 'cable', 'balancer', 'mount'];
const STOP_REASONS: StopReason[] = ['manual', 'collision', 'following_error', 'overload'];
const MODES = new Set(['running', 'reduced', 'protective_stop', 'fault', 'maintenance', 'powered_off', 'idle']);
const results: Record<string, unknown> = {};
const outDir = new URL('./results/', import.meta.url);

let seed = 20261212;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const pick = <T,>(a: readonly T[]): T => a[Math.floor(rnd() * a.length)];
/** A value that is usually in range, sometimes beyond it, sometimes garbage. */
const val = (lo: number, hi: number) => {
  const r = rnd();
  if (r < 0.7) return lo + (hi - lo) * rnd();
  if (r < 0.9) return lo + (hi - lo) * (rnd() * 4 - 1.5); // beyond the range on both sides
  return pick([NaN, Infinity, -Infinity, 1e12, -1e12, 0]);
};

/** Every number in the live state, by name. */
function numbers(r: RobotSim): [string, number][] {
  const s = r.state;
  const out: [string, number][] = [
    ['speedScale', s.speedScale], ['supplyV', s.supplyV], ['busV', s.busV], ['powerW', s.powerW], ['powerExpectedW', s.powerExpectedW],
    ['energyKWh', s.energyKWh], ['operatingHours', s.operatingHours], ['cycleTimeS', s.cycleTimeS], ['cycleTimeNominalS', s.cycleTimeNominalS],
    ['cycleEnergyWh', s.cycleEnergyWh], ['cycleEnergyExpectedWh', s.cycleEnergyExpectedWh], ['tcpErrorMm', s.tcpErrorMm],
    ['payloadConfiguredKg', s.payloadConfiguredKg], ['payloadActualKg', s.payloadActualKg], ['controllerTempC', s.controllerTempC],
    ['recentStops', s.recentStops], ['tcp0', s.tcp[0]], ['tcp1', s.tcp[1]], ['tcp2', s.tcp[2]], ['progress', s.task.progress],
  ];
  s.joints.forEach((j, i) => {
    for (const [k, v] of Object.entries(j)) {
      if (typeof v === 'number') out.push([`J${i + 1}.${k}`, v]);
      else if (k === 'damage') for (const [c, d] of Object.entries(v as Record<string, number>)) out.push([`J${i + 1}.damage.${c}`, d]);
    }
  });
  return out;
}

interface Problem {
  frame: number;
  robot: string;
  what: string;
}

class Checker {
  problems: Problem[] = [];
  counts = new Map<string, number>();
  maxima = { tempWindingC: -Infinity, tempOverAmbientK: -Infinity, speedOverMax: 0, torqueOverPeak: 0, tcpErrorMm: 0, busV: 0, powerW: 0 };
  private lastEnergy = new Map<string, number>();
  private lastHours = new Map<string, number>();

  note(frame: number, robot: string, what: string) {
    const key = `${robot}: ${what.replace(/[-\d.e+]+/g, '#')}`;
    const n = (this.counts.get(key) ?? 0) + 1;
    this.counts.set(key, n);
    if (n <= 3) this.problems.push({ frame, robot, what });
  }

  check(frame: number, r: RobotSim) {
    const s = r.state;
    for (const [k, v] of numbers(r)) if (!Number.isFinite(v)) this.note(frame, r.id, `non-finite ${k} = ${v}`);
    if (!MODES.has(s.mode)) this.note(frame, r.id, `unknown mode ${s.mode}`);
    if (s.energyKWh < 0) this.note(frame, r.id, `negative energy ${s.energyKWh}`);
    const le = this.lastEnergy.get(r.id);
    if (le !== undefined && s.energyKWh < le - 1e-9) this.note(frame, r.id, `energy decreased ${le} → ${s.energyKWh}`);
    this.lastEnergy.set(r.id, s.energyKWh);
    const lh = this.lastHours.get(r.id);
    if (lh !== undefined && s.operatingHours < lh - 1e-9) this.note(frame, r.id, `hour meter decreased`);
    this.lastHours.set(r.id, s.operatingHours);
    if (s.powerW < 0) this.note(frame, r.id, `negative mains power ${s.powerW.toFixed(1)} W`);
    this.maxima.powerW = Math.max(this.maxima.powerW, s.powerW);
    this.maxima.busV = Math.max(this.maxima.busV, s.busV);
    this.maxima.tcpErrorMm = Math.max(this.maxima.tcpErrorMm, s.tcpErrorMm);
    const amb = Number.isFinite(r.env.ambientC) ? r.env.ambientC : 23;
    s.joints.forEach((j, i) => {
      const spec = r.spec.joints[i];
      this.maxima.tempWindingC = Math.max(this.maxima.tempWindingC, j.tempWinding);
      this.maxima.tempOverAmbientK = Math.max(this.maxima.tempOverAmbientK, j.tempWinding - Math.max(-60, Math.min(120, amb)));
      if (j.tempWinding > 300) this.note(frame, r.id, `runaway winding temperature J${i + 1} ${j.tempWinding.toFixed(0)} °C`);
      if (j.tempWinding < -70) this.note(frame, r.id, `winding below −70 °C J${i + 1} ${j.tempWinding.toFixed(0)} °C`);
      const sp = Math.abs(j.qd) / spec.maxSpeed;
      this.maxima.speedOverMax = Math.max(this.maxima.speedOverMax, sp);
      if (sp > 3) this.note(frame, r.id, `joint speed J${i + 1} ${sp.toFixed(1)} × max`);
      const tq = Math.abs(j.torque) / spec.maxTorque;
      this.maxima.torqueOverPeak = Math.max(this.maxima.torqueOverPeak, tq);
      if (tq > 2) this.note(frame, r.id, `reported torque J${i + 1} ${tq.toFixed(2)} × peak`);
      for (const [c, d] of Object.entries(j.damage)) if (!(d! >= 0 && d! <= 1)) this.note(frame, r.id, `damage ${c} J${i + 1} = ${d}`);
      if (j.gearLifeUsed < 0) this.note(frame, r.id, `negative gear life used`);
      if (!(j.gearLifeHours > 0) || !(j.gearLifeHoursExpected > 0)) this.note(frame, r.id, `gear life hours not positive J${i + 1}: ${j.gearLifeHours} / ${j.gearLifeHoursExpected}`);
    });
  }
}

function allRobots(eng: CoreEngine): RobotSim[] {
  const lab = eng.lab;
  return lab ? [...eng.robots, lab.test, lab.baseline] : [...eng.robots];
}

/** One random action; returns its description. */
function randomAction(eng: CoreEngine): string {
  const fleet = eng.robots;
  const lab = eng.lab;
  const r: RobotSim = lab && rnd() < 0.25 ? pick([lab.test, lab.baseline]) : pick(fleet);
  const j = rnd() < 0.9 ? Math.floor(rnd() * 6) : pick([-1, 6, 99, NaN]);
  const kind = Math.floor(rnd() * 26);
  switch (kind) {
    case 0: case 1: { const c = pick(COMPONENTS); const d = val(0, 1); r.setDamage(j, c, d); return `${r.id} setDamage(${j}, ${c}, ${d})`; }
    case 2: { const c = pick(COMPONENTS); const d = val(0, 0.5); r.setDamageRate(j, c, d); return `${r.id} setDamageRate(${j}, ${c}, ${d})`; }
    case 3: { const m = rnd() < 0.5 ? 'slip' : 'drag'; r.setBrakeFailureMode(j, m); return `${r.id} setBrakeFailureMode(${j}, ${m})`; }
    case 4: { const f = val(0, 1.5); r.setCooling(rnd() < 0.2 ? -1 : j, f); return `${r.id} setCooling(${j}, ${f})`; }
    case 5: { const q = val(0, 1); r.setLubrication(j, q); return `${r.id} setLubrication(${j}, ${q})`; }
    case 6: { const o = val(-0.1, 0.1); r.setCalibrationOffset(j, o); return `${r.id} setCalibrationOffset(${j}, ${o})`; }
    case 7: { const nom = r.state.payloadConfiguredKg || 10; const a = val(0, 2 * nom); const c = rnd() < 0.5 ? undefined : val(0, 2 * nom); r.setPayload(a, c); return `${r.id} setPayload(${a}, ${c})`; }
    case 8: { const f = val(0.1, 1.2); r.setSpeedOverride(f); return `${r.id} setSpeedOverride(${f})`; }
    case 9: { const p = val(0, 30); r.setCyclePause(p); return `${r.id} setCyclePause(${p})`; }
    case 10: { const J = val(0, r.model === 'irb6700' ? 400 : 80); r.triggerCollision(J); return `${r.id} triggerCollision(${J})`; }
    case 11: { if (rnd() < 0.3) { r.seizeJoint(j); return `${r.id} seizeJoint(${j})`; } return 'noop'; }
    case 12: { const a = val(-10, 50); r.env.ambientC = a; return `${r.id} env.ambientC = ${a}`; }
    case 13: { const v = val(0.7, 1.3); r.env.supplyVoltagePu = v; return `${r.id} env.supplyVoltagePu = ${v}`; }
    case 14: { const d = val(0, 1); r.env.dust = d; const f = val(0, 25); r.env.floorVibrationMmS = f; return `${r.id} env.dust = ${d}, floor = ${f}`; }
    case 15: { const u = val(0, 6); r.env.phaseUnbalancePct = u; r.env.humidityPct = val(0, 100); return `${r.id} env.phaseUnbalancePct = ${u}`; }
    case 16: { r.env.phaseLoss = rnd() < 0.5; return `${r.id} env.phaseLoss = ${r.env.phaseLoss}`; }
    case 17: { r.env.powerOn = rnd() < 0.7; return `${r.id} env.powerOn = ${r.env.powerOn}`; }
    case 18: case 19: { const ok = r.reset(); return `${r.id} reset() → ${ok}`; }
    case 20: { const s = pick(STOP_REASONS); r.stop(s); return `${r.id} stop(${s})`; }
    case 21: { if (rnd() < 0.5) { r.beginMaintenance(); return `${r.id} beginMaintenance()`; } r.endMaintenance(); return `${r.id} endMaintenance()`; }
    case 22: { const c = pick(COMPONENTS); r.replaceComponent(j, c); return `${r.id} replaceComponent(${j}, ${c})`; }
    case 23: { const t = pick([1, 60, 3600, 86400, 604800, 0, -5, NaN, 1e9]); eng.setTimeScale(t); return `engine.setTimeScale(${t})`; }
    case 24: {
      const x = rnd();
      if (x < 0.35) { const id = pick(fleet).id; eng.openLab(id); return `engine.openLab(${id})`; }
      if (x < 0.5) { eng.closeLab(); return 'engine.closeLab()'; }
      if (lab) {
        if (x < 0.75) { const h = pick([1, 24, 24 * 7, 24 * 30, 24 * 365, 1e6, NaN, -3]); lab.fastForward(h); return `lab.fastForward(${h})`; }
        if (x < 0.88) { lab.resetTest(); return 'lab.resetTest()'; }
        lab.resync(); return 'lab.resync()';
      }
      return 'noop';
    }
    default: { const p = rnd() < 0.5; eng.setPaused(p); return `engine.setPaused(${p})`; }
  }
}

/** Put a robot back to healthy the way an operator / the ops layer would. */
function restoreRobot(r: RobotSim) {
  Object.assign(r.env, LAYOUT.environment);
  const nominal = (r as unknown as { toolKg: number; partKg: number });
  const nom = nominal.toolKg + nominal.partKg;
  r.setPayload(nom, nom);
  r.setSpeedOverride(1);
  r.setCyclePause(0);
  r.setCooling(-1, 1);
  for (let j = 0; j < 6; j++) {
    r.setCooling(j, 1);
    r.setLubrication(j, 1);
    r.setCalibrationOffset(j, 0);
    r.setBrakeFailureMode(j, 'drag');
    for (const c of COMPONENTS) {
      r.setDamageRate(j, c, 0);
      r.replaceComponent(j, c);
    }
  }
}

describe('E — robustness (independent fuzz)', () => {
  it('random abuse, then recovery of every robot', async () => {
    const eng = (await createEngine({ timeScale: 60 })) as CoreEngine;
    const events: ControllerEvent[] = [];
    eng.onEvent((e) => events.push(e));
    const chk = new Checker();
    const actions: string[] = [];
    const exceptions: string[] = [];
    const FRAMES = 20000;
    let badEvents = 0;
    for (let f = 0; f < FRAMES; f++) {
      if (rnd() < 0.04) {
        try {
          actions.push(`${f}: ${randomAction(eng)}`);
        } catch (e) {
          exceptions.push(`frame ${f} action ${actions[actions.length - 1] ?? ''}: ${String(e)}`);
        }
      }
      if (eng.clock.paused && rnd() < 0.05) eng.setPaused(false);
      const dt = rnd() < 0.97 ? 1 / 60 : pick([0, 0.2, -1, NaN, 1 / 30, 1e-4]);
      try {
        eng.step(dt);
      } catch (e) {
        exceptions.push(`frame ${f} step: ${String(e)}`);
      }
      for (const r of allRobots(eng)) chk.check(f, r);
    }
    for (const e of events) {
      for (const k of ['simHours', 'realS', 'value', 'limit'] as const) {
        const v = e[k];
        if (v !== undefined && !Number.isFinite(v)) badEvents++;
      }
    }
    const modesAfterAbuse = Object.fromEntries(eng.robots.map((r) => [r.id, `${r.state.mode}${r.state.stopReason ? '/' + r.state.stopReason : ''}`]));
    const watchdogs = Object.fromEntries(eng.robots.map((r) => [r.id, (r as unknown as { debug(): { watchdog: number } }).debug().watchdog]));

    // ── recovery ──
    eng.closeLab();
    eng.setPaused(false);
    eng.setTimeScale(3600);
    for (const r of eng.robots) {
      restoreRobot(r);
      r.endMaintenance();
    }
    // cool down for ~30 sim min, then reset whoever is stopped; repeat
    const recoveryLog: string[] = [];
    let realS = 0;
    for (let round = 0; round < 20; round++) {
      for (let k = 0; k < 60; k++) {
        eng.step(1 / 60);
        realS += 1 / 60;
        for (const r of eng.robots) chk.check(FRAMES + round * 60 + k, r);
      }
      let allUp = true;
      for (const r of eng.robots) {
        const m = r.state.mode;
        if (m === 'running' || m === 'reduced') continue;
        allUp = false;
        if (m === 'maintenance') r.endMaintenance();
        const ok = r.reset();
        if (!ok) recoveryLog.push(`round ${round}: ${r.id} reset() refused (${m}/${r.state.stopReason})`);
      }
      if (allUp) break;
    }
    eng.setTimeScale(60);
    for (let k = 0; k < 600; k++) eng.step(1 / 60); // 10 s of real motion
    const modesAfterRecovery = Object.fromEntries(eng.robots.map((r) => [r.id, `${r.state.mode}${r.state.stopReason ? '/' + r.state.stopReason : ''}`]));
    const notRecovered = eng.robots.filter((r) => r.state.mode !== 'running' && r.state.mode !== 'reduced').map((r) => r.id);
    const stopsByReason: Record<string, number> = {};
    for (const e of events) if (e.kind === 'stop') stopsByReason[e.reason] = (stopsByReason[e.reason] ?? 0) + 1;

    results.abuse = {
      frames: FRAMES,
      actions: actions.length,
      exceptions,
      problems: chk.problems,
      problemCounts: Object.fromEntries(chk.counts),
      maxima: chk.maxima,
      events: events.length,
      nonFiniteEventFields: badEvents,
      stopsByReason,
      watchdogResets: watchdogs,
      modesAfterAbuse,
      recovery: { realSeconds: realS, log: recoveryLog.slice(0, 40), modesAfterRecovery, notRecovered },
      lastActions: actions.slice(-40),
    };
    mkdirSync(outDir, { recursive: true });
    writeFileSync(new URL('fuzz_abuse.json', outDir), JSON.stringify(results.abuse, null, 2));
    console.log('[fuzz] actions', actions.length, 'exceptions', exceptions.length, 'problems', chk.problems.length, JSON.stringify(Object.fromEntries(chk.counts)).slice(0, 2000));
    console.log('[fuzz] maxima', JSON.stringify(chk.maxima));
    console.log('[fuzz] after abuse', JSON.stringify(modesAfterAbuse));
    console.log('[fuzz] after recovery', JSON.stringify(modesAfterRecovery), 'log', recoveryLog.slice(0, 12).join(' | '));
    eng.dispose();
    expect(exceptions).toEqual([]);
    expect(notRecovered).toEqual([]);
  });

  it('one simulated year of healthy operation at 86 400×, and per-frame cost for 8 robots', async () => {
    const eng = (await createEngine({ timeScale: 86400 })) as CoreEngine;
    const events: ControllerEvent[] = [];
    eng.onEvent((e) => events.push(e));
    const chk = new Checker();
    const FRAMES = 365 * 60; // 1 real s = 1 sim day
    const cost: number[] = [];
    const daily: { day: number; energy: number[]; maxTw: number[]; modes: string[] }[] = [];
    for (let f = 0; f < FRAMES; f++) {
      const t0 = performance.now();
      eng.step(1 / 60);
      cost.push(performance.now() - t0);
      for (const r of eng.robots) chk.check(f, r);
      if (f % (30 * 60) === 0 || f === FRAMES - 1)
        daily.push({
          day: f / 60,
          energy: eng.robots.map((r) => r.state.energyKWh),
          maxTw: eng.robots.map((r) => Math.max(...r.state.joints.map((j) => j.tempWinding))),
          modes: eng.robots.map((r) => r.state.mode),
        });
    }
    cost.sort((a, b) => a - b);
    const stops = events.filter((e) => e.kind === 'stop');
    const warnings = events.filter((e) => e.kind === 'warning');
    const end = eng.robots.map((r) => ({
      id: r.id,
      mode: r.state.mode,
      energyKWh: +r.state.energyKWh.toFixed(1),
      hours: +r.state.operatingHours.toFixed(0),
      maxWindingC: +Math.max(...r.state.joints.map((j) => j.tempWinding)).toFixed(1),
      maxDamage: +Math.max(...r.state.joints.flatMap((j) => Object.values(j.damage) as number[])).toFixed(4),
      gearLifeUsed: r.state.joints.map((j) => +j.gearLifeUsed.toFixed(3)),
      gearLifeHours: r.state.joints.map((j) => Math.round(j.gearLifeHours)),
    }));
    // energy per sim day: first month vs last month (should be steady)
    const e = (k: number) => daily[k].energy;
    const firstRate = e(1).map((v, i) => (v - e(0)[i]) / (daily[1].day - daily[0].day));
    const lastRate = e(daily.length - 1).map((v, i) => (v - e(daily.length - 2)[i]) / (daily[daily.length - 1].day - daily[daily.length - 2].day));
    results.year = {
      simDays: eng.clock.simHours / 24,
      problems: chk.problems,
      problemCounts: Object.fromEntries(chk.counts),
      maxima: chk.maxima,
      stops: stops.slice(0, 30),
      warningsByReason: warnings.reduce<Record<string, number>>((a, w) => ((a[w.reason] = (a[w.reason] ?? 0) + 1), a), {}),
      energyKWhPerDayFirstMonth: firstRate.map((x) => +x.toFixed(2)),
      energyKWhPerDayLastMonth: lastRate.map((x) => +x.toFixed(2)),
      end,
      frameCostMs8Robots: { mean: cost.reduce((a, b) => a + b, 0) / cost.length, p50: cost[Math.floor(cost.length * 0.5)], p99: cost[Math.floor(cost.length * 0.99)], max: cost[cost.length - 1] },
    };
    mkdirSync(outDir, { recursive: true });
    writeFileSync(new URL('fuzz_year.json', outDir), JSON.stringify(results.year, null, 2));
    console.log('[year]', JSON.stringify(results.year, null, 1).slice(0, 4000));
    eng.dispose();
    expect(chk.problems).toEqual([]);
  });
});
