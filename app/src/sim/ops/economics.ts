/**
 * Repair-or-replace view per robot, and plant KPIs.
 */
import type { Engine, FindingStage, PlantKpis, RobotEconomics, RobotSim } from '../contract';
import { LAYOUT } from '../layout';
import {
  CURRENCY,
  DEPRECIATION_PER_YEAR,
  LABOUR_RATE,
  MTBF_HOURS,
  OVERHAUL_COST,
  OVERHAUL_HOURS,
  PRICE_PER_KWH,
  REPLACEMENT_INSTALL,
  RESIDUAL_FLOOR,
  ROBOT_PRICE,
  ROUTINE_PER_YEAR,
  TAX_LIFE_YEARS,
  UNPLANNED_WAIT_HOURS,
  downtimeRate,
  hoursPerYear,
  plannedLostHours,
} from './costs';
import type { Diagnosis } from './diagnosis';
import { buildProcedure } from './procedures';
import { clamp, clamp01, fmtMoney, isFiniteNum } from './util';

const num = (x: unknown, f: number) => (isFiniteNum(x) ? x : f);
const COST_OF_CAPITAL = 0.05; // estimate, per year

/** Average electrical power over the last cycle (kW), measured and twin. */
function cyclePowerKW(robot: RobotSim): { kw: number; kwExp: number } {
  const st = robot.state;
  const ct = num(st.cycleTimeS, 0);
  const e = num(st.cycleEnergyWh, 0);
  const ee = num(st.cycleEnergyExpectedWh, 0);
  if (ct > 0 && e > 0) return { kw: (e * 3.6) / ct, kwExp: ee > 0 ? (ee * 3.6) / ct : (e * 3.6) / ct };
  const typical = num(robot.spec?.typicalPowerW, robot.model === 'ur10e' ? 350 : 2900) / 1000;
  return { kw: num(st.powerW, typical * 1000) / 1000, kwExp: num(st.powerExpectedW, typical * 1000) / 1000 };
}

/**
 * Price of a new robot from costs.ts (the single money source). The physics spec carries the ABB
 * dealer-surplus listing (EUR 15,900, 2019 stock), which understates a configured new robot.
 */
export function priceNew(robot: RobotSim): number {
  return ROBOT_PRICE[robot.model] ?? num(robot.spec?.priceNew, 0);
}

export function economicsOf(robot: RobotSim, diag: Diagnosis): RobotEconomics {
  const hpy = hoursPerYear(robot.lineId);
  const rate = downtimeRate(robot.lineId);
  const price = priceNew(robot);
  const age = Math.max(0, num(robot.state.operatingHours, 0));
  const years = age / hpy;
  const currentValue = price * Math.max(RESIDUAL_FLOOR, Math.pow(1 - DEPRECIATION_PER_YEAR, years));

  const { kw, kwExp } = cyclePowerKW(robot);
  const energyCostHour = kw * PRICE_PER_KWH;
  const energyWasteHour = Math.max(0, kw - kwExp) * PRICE_PER_KWH;
  const energyKeepYear = energyCostHour * hpy;
  const energyNewYear = kwExp * PRICE_PER_KWH * hpy;

  // Expected repairs in the next 12 months from our own open findings.
  let repairsYear = 0;
  let downtimeRiskYear = 0;
  let openRepairPartsLabour = 0;
  let worst: { title: string; cost: number; stage: FindingStage } | null = null;
  const rank: Record<FindingStage, number> = { watch: 0, degrading: 1, critical: 2, failed: 3 };
  for (const rec of diag.store.records()) {
    if (rec.robot !== robot || rec.lineId) continue;
    const proc = buildProcedure(rec);
    const rul = rec.f.rulHours;
    let p: number;
    if (rec.f.stage === 'failed' || rec.f.stage === 'critical') p = 1;
    else if (rul) p = clamp01(hpy / Math.max(1, (rul.low + rul.high) / 2));
    else p = rec.f.stage === 'degrading' ? 0.7 : 0.3;
    repairsYear += p * (proc.partsCost + proc.labourCost);
    downtimeRiskYear += p * proc.downtimeCost;
    if (rank[rec.f.stage] >= 1) {
      openRepairPartsLabour += proc.partsCost + proc.labourCost;
      if (!worst || rank[rec.f.stage] > rank[worst.stage] || (rank[rec.f.stage] === rank[worst.stage] && proc.totalCost > worst.cost)) worst = { title: proc.title, cost: proc.totalCost, stage: rec.f.stage };
    }
  }

  // Wear-out and random failures (rise with age past the overhaul point).
  const overhaulH = OVERHAUL_HOURS[robot.model];
  const overhaulP = clamp((age + hpy - overhaulH) / hpy, 0, 1);
  const overhaulYear = overhaulP * OVERHAUL_COST[robot.model];
  const ageFactor = 1 + Math.pow(age / overhaulH, 3);
  const failuresYear = (hpy / MTBF_HOURS[robot.model]) * ageFactor;
  const wait = robot.model === 'ur10e' ? UNPLANNED_WAIT_HOURS.ur10e.joint : UNPLANNED_WAIT_HOURS.irb6700.motor;
  const perFailure = (wait + 6) * rate + 6 * 2 * LABOUR_RATE + 0.15 * price;
  const randomKeep = failuresYear * perFailure;
  const randomNew = (hpy / MTBF_HOURS[robot.model]) * perFailure;
  const routine = ROUTINE_PER_YEAR[robot.model];

  const keepCostYear = repairsYear + downtimeRiskYear + overhaulYear + randomKeep + routine + energyKeepYear;

  const inst = REPLACEMENT_INSTALL[robot.model];
  const install = inst.labourHours * LABOUR_RATE + plannedLostHours(inst.downtimeHours) * rate;
  const capitalCharge = (price - currentValue) / TAX_LIFE_YEARS + COST_OF_CAPITAL * price;
  const replaceRunningYear = energyNewYear + routine + randomNew;
  const replaceCostYear = capitalCharge + install + replaceRunningYear;

  // Break-even: cumulative cost of keeping (growing with age) against replacing now.
  let breakEvenMonth: number | null = null;
  const upfront = price - currentValue + install;
  let cumKeep = 0;
  let cumRep = upfront;
  for (let m = 1; m <= 120; m++) {
    cumKeep += (keepCostYear / 12) * (1 + 0.004 * m);
    cumRep += replaceRunningYear / 12;
    if (cumRep <= cumKeep) {
      breakEvenMonth = m;
      break;
    }
  }

  let recommendation: RobotEconomics['recommendation'];
  let reason: string;
  if (openRepairPartsLabour > 0.5 * price) {
    recommendation = 'replace';
    reason = `Open repairs cost ${fmtMoney(openRepairPartsLabour)}, more than half of a new robot (${fmtMoney(price)}).`;
  } else if (keepCostYear > replaceCostYear) {
    recommendation = 'replace';
    reason = `Keeping it costs ${fmtMoney(keepCostYear)} a year against ${fmtMoney(replaceCostYear)} for a new one.`;
  } else if (worst) {
    recommendation = 'repair';
    reason = `${worst.title}: ${fmtMoney(worst.cost)} planned, far below ${fmtMoney(price)} for a new robot.`;
  } else {
    recommendation = 'keep';
    reason = age > overhaulH ? 'Past its overhaul hours but running costs are still below a new robot.' : 'Healthy; running costs are well below the cost of a new robot.';
  }

  const fin = (x: number) => (Number.isFinite(x) ? Math.round(x) : 0);
  return {
    robotId: robot.id,
    ageHours: fin(age),
    currentValue: fin(currentValue),
    replacementCost: fin(price),
    keepCostYear: fin(keepCostYear),
    replaceCostYear: fin(replaceCostYear),
    recommendation,
    reason,
    breakEvenMonth,
    energyCostHour: Number.isFinite(energyCostHour) ? Math.round(energyCostHour * 1000) / 1000 : 0,
    energyWasteHour: Number.isFinite(energyWasteHour) ? Math.round(energyWasteHour * 1000) / 1000 : 0,
  };
}

/* ── KPIs ─────────────────────────────────────────────────────────────── */

export function createKpis(engine: Engine): PlantKpis {
  const throughput: PlantKpis['throughput'] = {};
  for (const l of LAYOUT.lines) throughput[l.id] = { actual: l.plannedUnitsPerHour, planned: l.plannedUnitsPerHour };
  return {
    robotsTotal: engine.robots.length,
    robotsRunning: engine.robots.length,
    robotsReduced: 0,
    robotsStopped: 0,
    robotsInMaintenance: 0,
    throughput,
    powerKW: 0,
    powerExpectedKW: 0,
    energyCostHour: 0,
    availability: 1,
    performance: 1,
    findings: { watch: 0, degrading: 0, critical: 0, failed: 0 },
    ambientC: LAYOUT.environment.ambientC,
    humidityPct: LAYOUT.environment.humidityPct,
    supplyPu: LAYOUT.environment.supplyVoltagePu,
    floorVibrationMmS: LAYOUT.environment.floorVibrationMmS,
    currency: CURRENCY,
    pricePerKWh: PRICE_PER_KWH,
  };
}

const PLANNED_CYCLE = new Map(LAYOUT.cells.map((c) => [c.robotId, c.plannedCycleS]));

/** 0…1 speed of a robot against its plan (0 when not producing). */
function robotRate(r: RobotSim): number {
  const m = r.state.mode;
  if (m !== 'running' && m !== 'reduced') return 0;
  const planned = PLANNED_CYCLE.get(r.id) ?? num(r.state.cycleTimeNominalS, 0);
  const ct = num(r.state.cycleTimeS, 0);
  let f = planned > 0 && ct > 0 ? Math.min(1, planned / ct) : 1;
  f = Math.min(f, clamp(num(r.state.speedScale, 1), 0, 1));
  return f;
}

/** Update the KPI object in place (no allocation). `tau` smoothing in real seconds. */
export function updateKpis(k: PlantKpis, engine: Engine, findings: { stage: FindingStage }[], realDt: number): void {
  const a = realDt > 0 ? 1 - Math.exp(-realDt / 1.2) : 0;
  const ema = (old: number, x: number) => (Number.isFinite(old) ? old + (x - old) * a : x);
  let running = 0;
  let reduced = 0;
  let stopped = 0;
  let maint = 0;
  let p = 0;
  let pe = 0;
  let perf = 0;
  let amb = 0;
  let hum = 0;
  let sup = 0;
  let vib = 0;
  const n = engine.robots.length;
  for (const r of engine.robots) {
    const m = r.state.mode;
    if (m === 'running') running++;
    else if (m === 'reduced') reduced++;
    else if (m === 'maintenance') maint++;
    else stopped++;
    p += num(r.state.powerW, 0);
    pe += num(r.state.powerExpectedW, 0);
    if (m === 'running' || m === 'reduced') perf += robotRate(r);
    amb += num(r.env.ambientC, 0);
    hum += num(r.env.humidityPct, 0);
    sup += r.env.powerOn ? num(r.env.supplyVoltagePu, 1) : 0;
    vib += num(r.env.floorVibrationMmS, 0);
  }
  k.robotsTotal = n;
  k.robotsRunning = running;
  k.robotsReduced = reduced;
  k.robotsStopped = stopped;
  k.robotsInMaintenance = maint;
  k.powerKW = ema(k.powerKW, p / 1000);
  k.powerExpectedKW = ema(k.powerExpectedKW, pe / 1000);
  k.energyCostHour = k.powerKW * PRICE_PER_KWH;
  k.availability = ema(k.availability, n ? (running + reduced) / n : 0);
  k.performance = ema(k.performance, running + reduced > 0 ? perf / (running + reduced) : 0);
  if (n) {
    k.ambientC = amb / n;
    k.humidityPct = hum / n;
    k.supplyPu = sup / n;
    k.floorVibrationMmS = vib / n;
  }
  for (const l of LAYOUT.lines) {
    let f = Infinity;
    for (const r of engine.robots) if (r.lineId === l.id) f = Math.min(f, robotRate(r));
    if (!Number.isFinite(f)) f = 1;
    const t = k.throughput[l.id] ?? (k.throughput[l.id] = { actual: l.plannedUnitsPerHour, planned: l.plannedUnitsPerHour });
    t.planned = l.plannedUnitsPerHour;
    t.actual = ema(t.actual, l.plannedUnitsPerHour * f);
  }
  k.findings.watch = 0;
  k.findings.degrading = 0;
  k.findings.critical = 0;
  k.findings.failed = 0;
  for (const f of findings) k.findings[f.stage]++;
}
