/**
 * Findings that are not a worn part: supply, room, floor, payload, cycle time, energy, accuracy and
 * the controller cabinet. Evaluated twice a second from measured values (controller state and
 * plant sensors). Thresholds come from the maker limits in the research.
 */
import type { RobotSim } from '../contract';
import { LAYOUT } from '../layout';
import type { Diagnosis, Evidence } from './diagnosis';
import { pw } from './diagnosis';
import { fmt, fmtSignedPct, isFiniteNum, isProducing } from './util';

const num = (x: unknown, f: number) => (isFiniteNum(x) ? x : f);
const H = [1, 0.88, 0.65, 0.35, 0.1];

function plannedCycle(robot: RobotSim): number {
  const nominal = num(robot.state.cycleTimeNominalS, 0);
  if (nominal > 0) return nominal;
  return LAYOUT.cells.find((c) => c.robotId === robot.id)?.plannedCycleS ?? 0;
}

function supplyTol(robot: RobotSim): { minus: number; plus: number } {
  const s = robot.spec?.supply;
  if (s && s.tolMinusPct > 0 && s.tolPlusPct > 0) return { minus: s.tolMinusPct / 100, plus: s.tolPlusPct / 100 };
  // ABB IRC5 +10 / −15 %; UR control box 90–264 VAC on 230 V nominal.
  return robot.model === 'ur10e' ? { minus: 0.6, plus: 0.15 } : { minus: 0.15, plus: 0.1 };
}

function supplyPu(robot: RobotSim): number {
  const nominal = num(robot.spec?.supply?.nominalV, 0);
  const v = num(robot.state.supplyV, NaN);
  if (nominal > 0 && Number.isFinite(v) && robot.env.powerOn) return v / nominal;
  return robot.env.powerOn ? num(robot.env.supplyVoltagePu, 1) : 0;
}

function hotHealth(robot: RobotSim, t: number): number {
  // UR slows above 35 °C, limit 50 °C. ABB arm limit 50 °C but IRC5 cabinet 45 °C.
  return robot.model === 'ur10e' ? pw(t, [28, 30, 35, 45, 50], H) : pw(t, [28, 30, 38, 42, 45], H);
}

function coldHealth(robot: RobotSim, t: number): number {
  // UR min 0 °C. ABB: warm-up advised below 10 °C, min 5 °C.
  // UR: maker range from 0 °C, stop below −10 °C. ABB: warm-up below 10 °C, range from 5 °C, stop below −5 °C (physics core).
  return robot.model === 'ur10e' ? pw(t, [-10, 0, 5, 12, 15], [0.1, 0.35, 0.65, 0.88, 1]) : pw(t, [-5, 5, 10, 15, 16], [0.1, 0.35, 0.65, 0.88, 1]);
}

export function evaluateConditions(d: Diagnosis): void {
  for (const rd of d.rds.values()) {
    const robot = rd.robot;
    if (robot.state.mode === 'maintenance') continue;
    // Before a commissioning baseline exists: healthy tool error about 0.1 mm, cabinet about 8 °C above the room.
    robotConditions(d, robot, rd.baseN > 0 || rd.baseCab > 0 ? rd.baseCab : 8);
  }
  for (const line of LAYOUT.lines) {
    const robots = d.engine.robots.filter((r) => r.lineId === line.id);
    if (robots.length) lineConditions(d, line.id, robots);
  }
}

function robotConditions(d: Diagnosis, robot: RobotSim, baseCab: number): void {
  const st = robot.state;
  const producing = isProducing(robot);
  const rated = num(robot.spec?.payloadKg, robot.model === 'ur10e' ? 12.5 : 235);
  const actual = num(st.payloadActualKg, 0);
  const configured = num(st.payloadConfiguredKg, actual);
  const over = actual / rated - 1;
  const mis = (actual - configured) / rated;
  const overload = over > 0.02 && Math.abs(mis) < 0.03;
  let hPayload = overload ? pw(over, [0, 0.03, 0.15, 0.35, 0.6], H) : pw(Math.abs(mis), [0.03, 0.08, 0.25, 0.5, 0.8], H);
  // Stopped by it: at least critical.
  if (hPayload < 0.93 && st.mode === 'protective_stop' && (st.stopReason === 'overload' || st.stopReason === 'payload_mismatch')) hPayload = Math.min(hPayload, 0.3);
  d.evalCondition({
    key: `${robot.id}:-1:payload`,
    kind: 'payload',
    robot,
    joint: -1,
    lineId: null,
    health: hPayload,
    confidence: 0.85,
    subtype: overload ? 'overload' : 'setting',
    evidence: () => [
      { label: 'Load from joint torques', value: `${fmt(actual, 1)} kg`, expected: overload ? `≤ ${fmt(rated, 1)} kg rated` : `${fmt(configured, 1)} kg set`, deviationPct: overload ? over * 100 : configured > 0 ? (actual / configured - 1) * 100 : undefined },
      { label: 'Payload setting', value: `${fmt(configured, 1)} kg` },
      { label: 'Rated payload', value: `${fmt(rated, 1)} kg` },
    ],
  });

  const lineExplains = d.lineHasOpen(robot.lineId, ['supply', 'phase', 'power', 'hot', 'cold'], 'watch');
  const robotExplains = d.hasOpen(robot.id, ['payload', 'cooling', 'cabinet', 'gearbox', 'bearing', 'brake', 'motor', 'balancer', 'mount', 'encoder', 'cable', 'collision']);

  const planned = plannedCycle(robot);
  const ct = num(st.cycleTimeS, 0);
  // The first recorded cycle can be partial (robots start part-way through their program).
  const settled = d.cyclesSeen(robot.id) >= 2;
  if (planned > 0 && ct > 0 && producing && settled) {
    const slow = ct / planned - 1;
    // Faster than planned (override above 100 %) is a duty problem too: more heat and wear.
    const fast = slow < -0.03;
    d.evalCondition({
      key: `${robot.id}:-1:cycle`,
      kind: 'cycle',
      robot,
      joint: -1,
      lineId: null,
      health: fast ? pw(-slow, [0.03, 0.06, 0.12, 0.2, 0.3], H) : pw(slow, [0.03, 0.08, 0.25, 0.6, 1.5], H),
      confidence: 0.95,
      subtype: fast ? 'fast' : null,
      suppressed: lineExplains || robotExplains,
      evidence: () => [
        { label: 'Cycle time', value: `${fmt(ct, 1)} s`, expected: `${fmt(planned, 1)} s`, deviationPct: slow * 100 },
        { label: 'Speed scaling', value: `${fmt(num(st.speedScale, 1) * 100)} %`, expected: '100 %' },
      ],
    });
  }

  const eExp = num(st.cycleEnergyExpectedWh, 0);
  const eNow = num(st.cycleEnergyWh, 0);
  if (eExp > 0 && eNow > 0 && producing && settled) {
    const r = eNow / eExp - 1;
    d.evalCondition({
      key: `${robot.id}:-1:energy`,
      kind: 'energy',
      robot,
      joint: -1,
      lineId: null,
      health: pw(r, [0.05, 0.1, 0.3, 0.7, 1.5], H),
      confidence: 0.9,
      subtype: null,
      suppressed: robotExplains || lineExplains,
      evidence: () => [
        { label: 'Energy per cycle', value: `${fmt(eNow, 1)} Wh`, expected: `${fmt(eExp, 1)} Wh`, deviationPct: r * 100 },
        { label: 'Power now', value: `${fmt(num(st.powerW, 0))} W`, expected: `${fmt(num(st.powerExpectedW, 0))} W` },
      ],
    });
  }

  const tcpCycle = d.tcpOf(robot.id);
  const tcp = tcpCycle ? tcpCycle.mean : 0;
  const baseTcp = tcpCycle ? tcpCycle.base : 0;
  const excess = tcp - baseTcp;
  if (producing && tcpCycle) {
    d.evalCondition({
      key: `${robot.id}:-1:accuracy`,
      kind: 'accuracy',
      robot,
      joint: -1,
      lineId: null,
      health: pw(excess, [0.1, 0.3, 0.8, 1.6, 3], H),
      confidence: 0.8,
      subtype: null,
      // Worn gears, a loose base or a knock already explain a tool error.
      suppressed: d.hasOpen(robot.id, ['mount', 'collision', 'gearbox', 'bearing', 'balancer', 'encoder']) || d.lineHasOpen(robot.lineId, ['vibration', 'cold'], 'degrading'),
      evidence: () => [
        { label: 'Tool position error (cycle mean)', value: `${fmt(tcp, 2)} mm`, expected: `${fmt(Math.max(baseTcp, 0.02), 2)} mm`, deviationPct: baseTcp > 0 ? (tcp / baseTcp - 1) * 100 : undefined },
        { label: 'Calibration pass limit', value: '1 mm mean' },
      ],
    });
  }

  const amb = num(robot.env.ambientC, 23);
  const cab = num(st.controllerTempC, amb + baseCab);
  const cabEx = cab - amb - baseCab;
  d.evalCondition({
    key: `${robot.id}:-1:cabinet`,
    kind: 'cabinet',
    robot,
    joint: -1,
    lineId: null,
    health: pw(cabEx, [3, 5, 10, 18, 25], H),
    confidence: 0.85,
    subtype: null,
    suppressed: !robot.env.powerOn,
    evidence: () => [
      { label: robot.model === 'ur10e' ? 'Control box' : 'Controller cabinet', value: `${fmt(cab)} °C`, expected: `${fmt(amb + baseCab)} °C`, deviationPct: amb + baseCab > 0 ? (cabEx / (amb + baseCab)) * 100 : undefined },
      { label: 'Room', value: `${fmt(amb)} °C`, expected: robot.model === 'ur10e' ? '≤ 50 °C' : '≤ 45 °C' },
    ],
  });
}

function worst<T>(robots: RobotSim[], f: (r: RobotSim) => number): { robot: RobotSim; h: number } {
  let best = robots[0];
  let h = Infinity;
  for (const r of robots) {
    const v = f(r);
    if (v < h) {
      h = v;
      best = r;
    }
  }
  return { robot: best, h };
}

function lineConditions(d: Diagnosis, lineId: string, robots: RobotSim[]): void {
  const stopped = (reasons: readonly string[]) => robots.filter((r) => (r.state.mode === 'protective_stop' || r.state.mode === 'fault' || r.state.mode === 'powered_off') && r.state.stopReason !== null && reasons.includes(r.state.stopReason)).length;

  /* Supply voltage */
  const sup = worst(robots, (r) => {
    if (!r.env.powerOn) return 1;
    const dev = supplyPu(r) - 1;
    const tol = supplyTol(r);
    const ratio = dev < 0 ? -dev / tol.minus : dev / tol.plus;
    let h = Math.abs(dev) < 0.02 ? 1 : pw(ratio, [0.15, 0.3, 0.8, 1.2, 2], H);
    if ((r.state.mode === 'protective_stop' || r.state.mode === 'fault') && (r.state.stopReason === 'undervoltage' || r.state.stopReason === 'overvoltage')) h = Math.min(h, 0.3);
    return h;
  });
  const supPu = supplyPu(sup.robot);
  const nStopV = stopped(['undervoltage', 'overvoltage']);
  d.evalCondition({
    key: `line:${lineId}:supply`,
    kind: 'supply',
    robot: sup.robot,
    joint: -1,
    lineId,
    health: sup.h,
    confidence: 0.95,
    subtype: supPu > 1 ? 'high' : 'low',
    evidence: () => {
      const nominal = num(sup.robot.spec?.supply?.nominalV, sup.robot.model === 'ur10e' ? 230 : 400);
      const tol = supplyTol(sup.robot);
      const ev: Evidence[] = [
        { label: 'Mains voltage', value: `${fmt(supPu * nominal)} V`, expected: `${fmt(nominal)} V`, deviationPct: (supPu - 1) * 100 },
        { label: 'Allowed range', value: `${fmtSignedPct(-tol.minus)} to ${fmtSignedPct(tol.plus)}` },
      ];
      const bus = num(sup.robot.state.busV, 0);
      const busNom = num(sup.robot.spec?.busNominalV, 0);
      if (bus > 0 && busNom > 0) ev.push({ label: sup.robot.model === 'ur10e' ? '48 V bus' : 'DC link', value: `${fmt(bus)} V`, expected: `${fmt(busNom)} V`, deviationPct: (bus / busNom - 1) * 100 });
      ev.push({ label: 'Robots stopped by it', value: `${nStopV} of ${robots.length}` });
      return ev;
    },
  });

  /* Phases (three-phase robots only; the UR10e control box is single-phase) */
  const three = robots.filter((r) => (r.spec?.supply?.phases ?? (r.model === 'ur10e' ? 1 : 3)) === 3);
  if (three.length) {
    const lost = three.find((r) => r.env.phaseLoss && r.env.powerOn);
    const unb = worst(three, (r) => -num(r.env.phaseUnbalancePct, 0));
    const u = -unb.h;
    const nStopP = stopped(['phase_loss']);
    const h = lost ? (nStopP > 0 ? 0.2 : 0.3) : pw(u, [0.8, 1, 2.5, 4, 6], H);
    d.evalCondition({
      key: `line:${lineId}:phase`,
      kind: 'phase',
      robot: lost ?? unb.robot,
      joint: -1,
      lineId,
      health: h,
      confidence: 0.95,
      subtype: lost ? 'loss' : 'unbalance',
      evidence: () =>
        lost
          ? [
              { label: 'Mains phases', value: '2 of 3', expected: '3 of 3' },
              { label: 'Robots stopped by it', value: `${nStopP} of ${three.length}` },
            ]
          : [
              { label: 'Voltage unbalance', value: `${fmt(u, 1)} %`, expected: '≤ 1 %', deviationPct: (u - 1) * 100 },
              { label: 'Motor heating', value: `about +${fmt(2 * u * u)} % temperature rise` }, // rule of thumb: 2 % unbalance → +8 %,
            ],
    });
  }

  /* Power */
  const off = robots.filter((r) => !r.env.powerOn);
  d.evalCondition({
    key: `line:${lineId}:power`,
    kind: 'power',
    robot: off[0] ?? robots[0],
    joint: -1,
    lineId,
    health: off.length ? 0.05 : 1,
    confidence: 0.99,
    subtype: null,
    evidence: () => [{ label: 'Robots without power', value: `${off.length} of ${robots.length}` }],
  });

  /* Room temperature */
  const hot = worst(robots, (r) => hotHealth(r, num(r.env.ambientC, 23)));
  const cold = worst(robots, (r) => coldHealth(r, num(r.env.ambientC, 23)));
  const tempEvidence = (r: RobotSim, expected: string) => () => {
    const ev: Evidence[] = [{ label: 'Room temperature', value: `${fmt(num(r.env.ambientC, 0))} °C`, expected }];
    ev.push({ label: r.model === 'ur10e' ? 'Control box' : 'Controller cabinet', value: `${fmt(num(r.state.controllerTempC, 0))} °C` });
    const slowed = robots.filter((x) => num(x.state.speedScale, 1) < 0.98 && isProducing(x)).length;
    if (slowed) ev.push({ label: 'Robots slowed down', value: `${slowed} of ${robots.length}` });
    return ev;
  };
  d.evalCondition({
    key: `line:${lineId}:hot`,
    kind: 'hot',
    robot: hot.robot,
    joint: -1,
    lineId,
    health: hot.h,
    confidence: 0.95,
    subtype: null,
    evidence: tempEvidence(hot.robot, hot.robot.model === 'ur10e' ? '≤ 35 °C for full speed' : '≤ 45 °C for the controller'),
  });
  d.evalCondition({
    key: `line:${lineId}:cold`,
    kind: 'cold',
    robot: cold.robot,
    joint: -1,
    lineId,
    health: cold.h,
    confidence: 0.95,
    subtype: null,
    evidence: tempEvidence(cold.robot, cold.robot.model === 'ur10e' ? '≥ 0 °C' : '≥ 10 °C without warm-up'),
  });

  /* Humidity and dust */
  const hum = worst(robots, (r) => Math.min(pw(num(r.env.humidityPct, 45), [65, 70, 85, 90, 95], H), pw(num(r.env.dust, 0), [0.2, 0.3, 0.5, 0.75, 0.95], H)));
  d.evalCondition({
    key: `line:${lineId}:humidity`,
    kind: 'humidity',
    robot: hum.robot,
    joint: -1,
    lineId,
    health: hum.h,
    confidence: 0.9,
    subtype: null,
    evidence: () => [
      { label: 'Humidity', value: `${fmt(num(hum.robot.env.humidityPct, 0))} %`, expected: hum.robot.model === 'ur10e' ? '≤ 90 % (control box)' : '≤ 85 % (controller)' },
      { label: 'Airborne dust', value: `${fmt(num(hum.robot.env.dust, 0) * 100)} %`, expected: '≤ 20 %' },
    ],
  });

  /* Floor vibration */
  const vib = worst(robots, (r) => pw(num(r.env.floorVibrationMmS, 0), [0.6, 1, 2, 4.5, 9], H));
  d.evalCondition({
    key: `line:${lineId}:vibration`,
    kind: 'vibration',
    robot: vib.robot,
    joint: -1,
    lineId,
    health: vib.h,
    confidence: 0.9,
    subtype: null,
    evidence: () => {
      const ev: Evidence[] = [{ label: `Floor at ${vib.robot.id}`, value: `${fmt(num(vib.robot.env.floorVibrationMmS, 0), 1)} mm/s`, expected: '≤ 1 mm/s' }];
      for (const r of robots) if (r !== vib.robot) ev.push({ label: `Floor at ${r.id}`, value: `${fmt(num(r.env.floorVibrationMmS, 0), 1)} mm/s` });
      if (vib.robot.model === 'irb6700') ev.push({ label: 'Arm resonance', value: '10–20 Hz', expected: 'foundation ≥ 22 Hz' });
      return ev.slice(0, 6);
    },
  });
}
