/**
 * What the results board compares, how each figure is read from the two copies, and the one-line
 * headline generated from the numbers.
 */
import { getOps } from '../../../app/runtime';
import type { RobotSim } from '../../../sim/contract';
import { HOURS_PER_YEAR } from '../../../sim/ops/costs';
import { NB, money, num } from '../../lib/format';
import { STOP_REASON } from '../../lib/words';
import { deltaParts, verdict, type Rule } from './live';
import type { LabContext } from './session';

const pos = (v: number) => (Number.isFinite(v) && v > 0 ? v : NaN);

export function pricePerKWh(): { price: number; currency: string } {
  try {
    const k = getOps().kpis;
    return { price: k.pricePerKWh, currency: k.currency };
  } catch {
    return { price: NaN, currency: 'EUR' };
  }
}

export function hoursPerYear(lineId: string): number {
  return HOURS_PER_YEAR[lineId] ?? 5000;
}

/* ── Per-cycle robot figures ──────────────────────────────────────────────── */

export const cycleTime = (r: RobotSim) => pos(r.state.cycleTimeS);
export const cycleEnergy = (r: RobotSim) => pos(r.state.cycleEnergyWh);
/** Average electrical power over the last completed cycle, W. */
export const cyclePower = (r: RobotSim) => (cycleEnergy(r) * 3600) / cycleTime(r);
export function costPerCycle(r: RobotSim): number {
  return (cycleEnergy(r) / 1000) * pricePerKWh().price;
}
export function costPerHour(r: RobotSim): number {
  return (cyclePower(r) / 1000) * pricePerKWh().price;
}
export function costPerYear(r: RobotSim, lineId: string): number {
  return costPerHour(r) * hoursPerYear(lineId);
}

function testDownMode(m: string): boolean {
  return m === 'protective_stop' || m === 'fault' || m === 'powered_off' || m === 'idle' || m === 'maintenance';
}

/** The test copy is not producing (stopped, faulted, off): "better" figures then only mean "not moving". */
export function testDown(ctx: LabContext): boolean {
  const m = ctx.session?.test.state.mode;
  return m === 'protective_stop' || m === 'fault' || m === 'powered_off' || m === 'idle' || m === 'maintenance';
}

/** True while the test copy has not finished a cycle since the last change (per-cycle figures are older). */
export function stale(ctx: LabContext): boolean {
  const s = ctx.session;
  if (!s) return false;
  return ctx.store.changedAtCycle >= 0 && s.test.state.task.cycles <= ctx.store.changedAtCycle;
}

/** Seconds until the test copy finishes its current cycle (rough). */
export function secondsToCycleEnd(r: RobotSim): number {
  const p = r.state.task.progress;
  const len = pos(r.state.cycleTimeS) || pos(r.state.cycleTimeNominalS);
  if (!Number.isFinite(p) || !Number.isFinite(len)) return NaN;
  return Math.max(0, (1 - p) * len);
}

/* ── Rules ─────────────────────────────────────────────────────────────────── */

export const RULES = {
  speed: { worse: 'down', abs: 2, dp: 0, unit: '%', absFirst: true } as Rule,
  tcp: { worse: 'up', abs: 0.05, dp: 2, unit: 'mm', absFirst: true } as Rule,
  power: { worse: 'up', rel: 0.03, dp: 0, unit: 'W' } as Rule,
  powerK: { worse: 'up', rel: 0.03, dp: 2, unit: 'kW' } as Rule,
  /** Momentary power depends on where each copy is in its cycle: shown, never judged. */
  powerNow: { worse: 'none', rel: 0.03, dp: 0, unit: 'W' } as Rule,
  powerNowK: { worse: 'none', rel: 0.03, dp: 2, unit: 'kW' } as Rule,
  cycle: { worse: 'up', rel: 0.02, dp: 1, unit: 's' } as Rule,
  energy: { worse: 'up', rel: 0.02, dp: 1, unit: 'Wh' } as Rule,
  energyS: { worse: 'up', rel: 0.02, dp: 2, unit: 'Wh' } as Rule,
  load: { worse: 'up', rel: 0.05, abs: 0.03, dp: 0, unit: '%' } as Rule,
  current: { worse: 'up', rel: 0.05, abs: 0.05, dp: 1, unit: 'A' } as Rule,
  temp: { worse: 'up', abs: 2, dp: 1, unit: 'K', absFirst: true } as Rule,
  friction: { worse: 'up', rel: 0.05, dp: 1, unit: 'N·m' } as Rule,
  frictionK: { worse: 'up', rel: 0.05, dp: 0, unit: 'N·m' } as Rule,
  life: { worse: 'down', rel: 0.05, dp: 0, unit: 'h' } as Rule,
  backlash: { worse: 'up', rel: 0.1, abs: 0.1, dp: 2, unit: 'arcmin' } as Rule,
  vibration: { worse: 'up', rel: 0.15, abs: 0.05, dp: 2, unit: 'mm/s' } as Rule,
  follow: { worse: 'up', rel: 0.25, abs: 0.05, dp: 2, unit: 'mrad' } as Rule,
  health: { worse: 'down', abs: 2, dp: 0, unit: '%', absFirst: true } as Rule,
  money: { worse: 'up', rel: 0.02, dp: 2, unit: '' } as Rule,
};

/* ── Gear life formatting ──────────────────────────────────────────────────── */

/** "41 000 h", "≥ 1 M h" (the core caps the life at 1e6 h). */
export function lifeText(h: number): string {
  if (!Number.isFinite(h)) return '–';
  if (h >= 999_000) return `≥${NB}1${NB}M${NB}h`;
  if (h >= 100_000) return `${num(Math.round(h / 1000) * 1000, 0)}${NB}h`;
  if (h >= 10_000) return `${num(Math.round(h / 100) * 100, 0)}${NB}h`;
  return `${num(h, 0)}${NB}h`;
}

/* ── Headline ──────────────────────────────────────────────────────────────── */

export interface HeadPart {
  text: string;
  tone: 'alert' | 'warn' | 'ok' | 'ink';
}

export function headline(ctx: LabContext): { parts: HeadPart[]; note: string | null } {
  const s = ctx.session;
  if (!s) return { parts: [], note: null };
  const t = s.test;
  const b = s.baseline;
  const parts: HeadPart[] = [];
  const js = t.spec.joints;
  const jl = (j: number) => (js[j]?.label ?? `joint ${j + 1}`).toLowerCase().replace(/^axis/, 'axis');
  const mode = t.state.mode;

  if (mode === 'protective_stop' || mode === 'fault') {
    const why = t.state.stopReason ? STOP_REASON[t.state.stopReason] : 'Stopped';
    const where = t.state.stopJoint >= 0 ? ` on ${jl(t.state.stopJoint)}` : '';
    const codes = ctx
      .codes()
      .map((c) => c.code)
      .join(', ');
    parts.push({ text: `${mode === 'fault' ? 'Fault' : 'Controller stops the robot'}: ${lc(why)}${where}${codes ? ` (${codes})` : ''}`, tone: 'alert' });
    // While stopped, live comparisons only say "it is not moving".
    return { parts, note: null };
  } else if (mode === 'powered_off') {
    parts.push({ text: 'No power: the robot is off', tone: 'alert' });
    return { parts, note: null };
  }

  const sp = t.state.speedScale;
  if (Number.isFinite(sp) && sp < 0.97 && sp < (b.state.speedScale || 1) - 0.02) {
    parts.push({ text: `controller reduces speed to ${num(sp * 100, 0)}${NB}%`, tone: 'warn' });
  }

  // Warnings the real controller would show now (the robot keeps running).
  const warn = ctx.codes()[0];
  if (warn) parts.push({ text: `controller warns: ${lc(warn.text).replace(/\.$/, '')} (${warn.code})`, tone: 'warn' });

  const eT = cycleEnergy(t);
  const eB = cycleEnergy(b);
  if (verdict(eT, eB, RULES.energy) !== 'same') {
    parts.push({ text: `${deltaParts(eT, eB, RULES.energy).rel} energy per cycle`, tone: eT > eB ? 'alert' : 'ok' });
  }

  // Gear life: the joint that changed most.
  let gj = -1;
  let gr = 1;
  for (let j = 0; j < 6; j++) {
    const lt = t.state.joints[j]?.gearLifeHours;
    const lb = b.state.joints[j]?.gearLifeHours;
    if (!Number.isFinite(lt) || !Number.isFinite(lb) || lb <= 0) continue;
    const r = lt / lb;
    if (Math.abs(Math.log(r)) > Math.abs(Math.log(gr))) {
      gr = r;
      gj = j;
    }
  }
  if (gj >= 0 && (gr < 0.92 || gr > 1.08)) {
    const lt = t.state.joints[gj].gearLifeHours;
    const lb = b.state.joints[gj].gearLifeHours;
    parts.push({ text: `gearbox life on ${jl(gj)} ${gr < 1 ? 'from' : 'up from'} ${lifeText(lb)} to ${lifeText(lt)}`, tone: gr < 1 ? 'alert' : 'ok' });
  }

  // Hottest winding difference.
  let hj = -1;
  let hd = 0;
  for (let j = 0; j < 6; j++) {
    const d = (t.state.joints[j]?.tempWinding ?? NaN) - (b.state.joints[j]?.tempWinding ?? NaN);
    if (Number.isFinite(d) && Math.abs(d) > Math.abs(hd)) {
      hd = d;
      hj = j;
    }
  }
  if (hj >= 0 && Math.abs(hd) >= 3) {
    parts.push({ text: `${jl(hj)} winding ${hd > 0 ? '+' : '−'}${num(Math.abs(hd), 0)}${NB}K (${num(t.state.joints[hj].tempWinding, 0)}${NB}°C)`, tone: hd > 0 ? 'alert' : 'ok' });
  }

  // Live load above the rating.
  ctx.snap.update(performance.now());
  let lj = -1;
  let lv = 0;
  ctx.snap.t.joints.forEach((jl0, j) => {
    if (Number.isFinite(jl0.load) && jl0.load > lv) {
      lv = jl0.load;
      lj = j;
    }
  });
  const lb = lj >= 0 ? ctx.snap.b.joints[lj].load : NaN;
  if (lj >= 0 && lv > 0.95 && (!Number.isFinite(lb) || lv > lb * 1.05)) {
    parts.push({ text: `${jl(lj)} at ${num(lv * 100, 0)}${NB}% of rated load`, tone: lv > 1.05 ? 'alert' : 'warn' });
  }

  // Before the first full cycle the live load tells the story: the joint whose load changed most.
  if (lj < 0 || lv <= 0.95) {
    let cj = -1;
    let cr = 0;
    ctx.snap.t.joints.forEach((x, j) => {
      const y = ctx.snap.b.joints[j].load;
      if (!Number.isFinite(x.load) || !Number.isFinite(y) || y < 0.05) return;
      const r = x.load / y - 1;
      if (Math.abs(r) > Math.abs(cr)) {
        cr = r;
        cj = j;
      }
    });
    if (cj >= 0 && Math.abs(cr) >= 0.08 && !testDownMode(mode)) {
      parts.push({ text: `${jl(cj)} load ${cr > 0 ? '+' : '−'}${num(Math.abs(cr) * 100, 0)}${NB}% (live)`, tone: cr > 0 ? 'warn' : 'ok' });
    }
  }

  const cT = cycleTime(t);
  const cB = cycleTime(b);
  if (verdict(cT, cB, RULES.cycle) !== 'same') {
    parts.push({ text: `cycle ${num(cB, 1)} → ${num(cT, 1)}${NB}s`, tone: cT > cB ? 'warn' : 'ok' });
  }

  const pT = ctx.snap.t.tcpPeak;
  const pB = ctx.snap.b.tcpPeak;
  if (Number.isFinite(pT) && Number.isFinite(pB) && pT - pB >= 0.1) {
    parts.push({ text: `tool point up to ${num(pT, 2)}${NB}mm off the path`, tone: 'alert' });
  }

  const yT = costPerYear(t, ctx.source.lineId);
  const yB = costPerYear(b, ctx.source.lineId);
  if (Number.isFinite(yT) && Number.isFinite(yB) && Math.abs(yT - yB) >= 1 && Math.abs(yT - yB) / yB >= 0.02) {
    const cur = pricePerKWh().currency;
    parts.push({ text: `${yT > yB ? '+' : '−'}${money(Math.abs(yT - yB), cur, 0)} a year in energy`, tone: yT > yB ? 'alert' : 'ok' });
  }

  let note: string | null = null;
  if (stale(ctx)) {
    const sec = secondsToCycleEnd(t);
    note = Number.isFinite(sec) ? `Per-cycle figures update in about ${num(Math.max(1, sec), 0)}${NB}s` : 'Per-cycle figures update at the end of this cycle';
  }
  return { parts: parts.slice(0, 4), note };
}

function lc(s: string): string {
  return s ? s[0].toLowerCase() + s.slice(1) : s;
}
