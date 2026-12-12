/**
 * Operations layer on the REAL physics core (MuJoCo plant + twin): every scenario at its default
 * severity at 3600×, a healthy plant at 86 400× for a month, a work order, reset, Test Lab copies and
 * the frame cost. Results are also written to a table for handoff/ops.md when REEF_REPORT is set.
 */
import { appendFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Engine, Finding, Ops } from '../contract';
import { createEngine } from '../core';
import { createOps } from './index';

const REPORT = process.env.REEF_REPORT;

async function plant(robots: string[]): Promise<{ eng: Engine; ops: Ops; frame: () => void; run: (s: number, until?: () => boolean) => boolean }> {
  const eng = await createEngine({ robots, timeScale: 1 });
  const ops = createOps(eng);
  const frame = () => {
    eng.step(1 / 60);
    ops.update(1 / 60);
  };
  const run = (s: number, until?: () => boolean) => {
    for (let i = 0; i < s * 60; i++) {
      frame();
      if (until && i % 15 === 0 && until()) return true;
    }
    return until ? until() : false;
  };
  return { eng, ops, frame, run };
}

interface Case {
  def: string;
  robots: string[];
  target?: { robotId?: string; lineId?: string };
  /** The finding that must appear. */
  want: (f: Finding) => boolean;
  label: string;
  /** Other findings that may be open at the same time. */
  allow?: (f: Finding) => boolean;
  codes?: string[];
  maxS?: number;
}

const comp = (robotId: string, joint: number, component: Finding['component']) => (f: Finding) => f.robotId === robotId && f.joint === joint && f.component === component;
const title = (robotId: string | null, t: string) => (f: Finding) => (robotId === null || f.robotId === robotId) && f.title.startsWith(t);

const CASES: Case[] = [
  { def: 'gearbox-wear', robots: ['A2'], target: { robotId: 'A2' }, want: comp('A2', 1, 'gearbox'), label: 'A2 Axis 2 · Gearbox' },
  { def: 'lubricant-loss', robots: ['B2'], target: { robotId: 'B2' }, want: comp('B2', 1, 'gearbox'), label: 'B2 Shoulder · Gearbox (lubricant)' },
  { def: 'bearing-defect', robots: ['A3'], target: { robotId: 'A3' }, want: comp('A3', 2, 'bearing'), label: 'A3 Axis 3 · Bearing' },
  { def: 'motor-cooling', robots: ['B3'], target: { robotId: 'B3' }, want: title('B3', 'Shoulder · Motor cooling'), label: 'B3 Shoulder · Motor cooling' },
  { def: 'winding-insulation', robots: ['B2'], target: { robotId: 'B2' }, want: comp('B2', 2, 'motor'), label: 'B2 Elbow · Motor winding' },
  { def: 'brake-drag', robots: ['B1'], target: { robotId: 'B1' }, want: comp('B1', 1, 'brake'), label: 'B1 Shoulder · Brake' },
  { def: 'brake-slip', robots: ['A1'], target: { robotId: 'A1' }, want: comp('A1', 1, 'brake'), label: 'A1 Axis 2 · Brake', codes: ['37230'] },
  { def: 'encoder-fault', robots: ['A1'], target: { robotId: 'A1' }, want: comp('A1', 3, 'encoder'), label: 'A1 Axis 4 · Encoder', maxS: 320 },
  { def: 'calibration-drift', robots: ['B4'], target: { robotId: 'B4' }, want: title('B4', 'Tool accuracy'), label: 'B4 Tool accuracy' },
  { def: 'cable-damage', robots: ['B1'], target: { robotId: 'B1' }, want: comp('B1', 2, 'cable'), label: 'B1 Elbow · Cable' },
  { def: 'loose-bolts', robots: ['B4'], target: { robotId: 'B4' }, want: comp('B4', 0, 'mount'), label: 'B4 Base mounting', allow: title('B4', 'Tool accuracy'), maxS: 420 },
  { def: 'balancer-loss', robots: ['A4'], target: { robotId: 'A4' }, want: comp('A4', 1, 'balancer'), label: 'A4 Axis 2 · Balancing device' },
  { def: 'seized-joint', robots: ['A2'], target: { robotId: 'A2' }, want: (f) => comp('A2', 1, 'gearbox')(f) && f.stage === 'failed', label: 'A2 Axis 2 · Gearbox (failed)', codes: ['50056'] },
  { def: 'cabinet-cooling', robots: ['B2'], target: { robotId: 'B2' }, want: (f) => f.robotId === 'B2' && f.component === 'controller', label: 'B2 Control box temperature' },
  { def: 'payload-setting', robots: ['B3'], target: { robotId: 'B3' }, want: title('B3', 'Payload'), label: 'B3 Payload', codes: ['C162'] },
  { def: 'overload', robots: ['B1'], target: { robotId: 'B1' }, want: title('B1', 'Payload'), label: 'B1 Payload (overload)', codes: ['C155'] },
  { def: 'collision', robots: ['A1'], target: { robotId: 'A1' }, want: title('A1', 'Collision'), label: 'A1 Collision', codes: ['50056'] },
  { def: 'overtime-duty', robots: ['B4'], target: { robotId: 'B4' }, want: title('B4', 'Cycle time'), label: 'B4 Cycle time (above speed)' },
  { def: 'speed-reduction', robots: ['B2'], target: { robotId: 'B2' }, want: title('B2', 'Cycle time'), label: 'B2 Cycle time' },
  { def: 'under-voltage', robots: ['A1', 'B1'], target: { lineId: 'A' }, want: title(null, 'Supply voltage · Line A'), label: 'Supply voltage · Line A', codes: ['34401'] },
  { def: 'over-voltage', robots: ['A1', 'B1'], target: { lineId: 'A' }, want: title(null, 'Supply voltage · Line A'), label: 'Supply voltage · Line A', codes: ['34400'] },
  { def: 'phase-loss', robots: ['A1', 'B1'], target: {}, want: title(null, 'Mains phases · Line A'), label: 'Mains phases · Line A', codes: ['34251'] },
  { def: 'phase-unbalance', robots: ['A1', 'B1'], target: {}, want: title(null, 'Mains phases · Line A'), label: 'Mains phases · Line A' },
  { def: 'hot-room', robots: ['A1', 'B1'], target: {}, want: title(null, 'Room temperature · Line A'), allow: title(null, 'Room temperature · Line B'), label: 'Room temperature · Line A and B' },
  { def: 'cold-start', robots: ['A1', 'B1'], target: {}, want: title(null, 'Room temperature · Line B'), allow: title(null, 'Room temperature · Line A'), label: 'Room temperature · Line A and B', codes: ['C261A5'] },
  { def: 'humidity-dust', robots: ['A1', 'B1'], target: {}, want: title(null, 'Humidity and dust'), label: 'Humidity and dust · Line A and B' },
  { def: 'floor-vibration', robots: ['A1', 'B1'], target: {}, want: title(null, 'Floor vibration'), label: 'Floor vibration · Line A and B' },
];

if (REPORT) writeFileSync(REPORT, '| Scenario | Expected finding | Observed (stage, confidence) | First finding | Critical | Codes |\n|---|---|---|---|---|---|\n');

describe('ops on the real physics core, default severity at 3600×', () => {
  for (const c of CASES) {
    it(c.def, async () => {
      const { eng, ops, run } = await plant(c.robots);
      run(50); // commissioning at 1×: healthy baselines
      expect(ops.findings).toEqual([]);
      const a = ops.activate(c.def, c.target ?? {});
      expect(a).not.toBeNull();
      eng.setTimeScale(3600);
      const t0 = eng.clock.simHours;
      let firstH: number | null = null;
      let critH: number | null = null;
      const found = run(c.maxS ?? 300, () => {
        const f = ops.findings.find(c.want);
        if (f && firstH === null) firstH = eng.clock.simHours - t0;
        if (f && critH === null && (f.stage === 'critical' || f.stage === 'failed')) critH = eng.clock.simHours - t0;
        return !!f;
      });
      expect(found, `${c.def}: ${ops.findings.map((f) => f.title).join(', ')}`).toBe(true);
      run(10);
      const f = ops.findings.find(c.want);
      const wrong = ops.findings.filter((x) => !c.want(x) && !(c.allow?.(x) ?? false));
      expect(wrong.map((x) => `${x.robotId} ${x.title}`), c.def).toEqual([]);
      const codes = [...new Set(ops.events.filter((e) => e.code).map((e) => e.code!))];
      for (const code of c.codes ?? []) expect(codes, c.def).toContain(code);
      if (REPORT) {
        const obs = f ? `${f.title} (${f.stage}, ${Math.round(f.confidence * 100)} %)` : 'closed again';
        appendFileSync(REPORT, `| ${c.def} | ${c.label} | ${obs} | ${firstH === null ? '–' : `${Math.round(firstH)} h`} | ${critH === null ? '–' : `${Math.round(critH)} h`} | ${codes.join(', ') || '–'} |\n`);
      }
      // Undo: everything back to healthy, no finding left.
      ops.deactivate(a!.id);
      const clean = run(120, () => ops.findings.length === 0);
      expect(clean, `${c.def} leftover: ${ops.findings.map((x) => x.title).join(', ')}`).toBe(true);
      eng.dispose();
    }, 240_000);
  }

  it('power cut: stops with the maker codes, then the robots restart by themselves', async () => {
    const { eng, ops, run } = await plant(['A1', 'B1']);
    run(20);
    ops.activate('power-cut', {}, 15);
    eng.setTimeScale(60);
    run(5);
    expect(eng.robots.every((r) => r.state.mode === 'powered_off')).toBe(true);
    const back = run(120, () => eng.robots.every((r) => r.state.mode === 'running' || r.state.mode === 'reduced'));
    expect(back).toBe(true);
    const codes = ops.events.map((e) => e.code);
    expect(codes).toContain('34252');
    expect(codes).toContain('C192A25');
    run(10);
    expect(ops.findings).toEqual([]);
    eng.dispose();
  }, 240_000);
});

describe('ops on the real physics core: plant level', () => {
  it('a healthy plant stays quiet for a month at 86 400×', async () => {
    const { eng, ops, run } = await plant(['A1', 'A2', 'A3', 'A4', 'B1', 'B2', 'B3', 'B4']);
    run(50);
    eng.setTimeScale(86_400);
    run(32); // 32 sim days
    expect(eng.clock.simHours).toBeGreaterThan(30 * 24);
    expect(ops.findings.map((f) => `${f.robotId} ${f.title}`)).toEqual([]);
    expect(ops.events.filter((e) => e.severity === 'alarm' || e.severity === 'warning').map((e) => e.title)).toEqual([]);
    eng.dispose();
  }, 240_000);

  it('a work order really restores the robot; resetAll returns everything to healthy', async () => {
    const { eng, ops, run } = await plant(['A2', 'B1', 'B3']);
    run(50);
    eng.setTimeScale(3600);
    ops.activate('gearbox-wear', { robotId: 'A2' }, 50);
    ops.activate('brake-drag', { robotId: 'B1' });
    ops.activate('payload-setting', { robotId: 'B3' });
    expect(run(200, () => ops.findings.some((f) => f.robotId === 'A2' && f.component === 'gearbox'))).toBe(true);
    const f = ops.findings.find((x) => x.robotId === 'A2' && x.component === 'gearbox')!;
    const wo = ops.scheduleWorkOrder(f.id, 'now')!;
    const a2 = eng.getRobot('A2')!;
    expect(run(120, () => wo.status === 'done')).toBe(true);
    run(5);
    expect(a2.state.joints[1].damage.gearbox ?? 0).toBeLessThan(0.01);
    expect(a2.state.mode === 'running' || a2.state.mode === 'reduced').toBe(true);
    const onA2 = () => ops.findings.filter((x) => x.robotId === 'A2').map((x) => `${x.title} ${x.stage} ${x.indicator.value.toFixed(2)}`);
    expect(onA2()).toEqual([]);
    run(120);
    expect(onA2()).toEqual([]);
    ops.resetAll();
    run(60, () => ops.findings.length === 0);
    expect(ops.findings).toEqual([]);
    expect(ops.active).toEqual([]);
    for (const r of eng.robots) expect(r.state.mode === 'running' || r.state.mode === 'reduced' || r.state.mode === 'idle').toBe(true);
    eng.dispose();
  }, 240_000);

  for (const scale of [3600, 86_400]) {
    it(`work orders at ${scale}×: steps take real time, the robot returns to production, nothing left open`, async () => {
      const { eng, ops, run } = await plant(['A2', 'B2']);
      run(50);
      eng.setTimeScale(3600);
      ops.activate('gearbox-wear', { robotId: 'A2', joint: 1 }, 55);
      ops.activate('gearbox-wear', { robotId: 'B2', joint: 2 }, 55);
      const has = (id: string, j: number) => ops.findings.find((f) => f.robotId === id && f.joint === j && f.component === 'gearbox');
      expect(run(200, () => !!has('A2', 1) && !!has('B2', 2))).toBe(true);
      eng.setTimeScale(scale);
      const orders = [ops.scheduleWorkOrder(has('A2', 1)!.id, 'now')!, ops.scheduleWorkOrder(has('B2', 2)!.id, 'now')!];
      const t0 = eng.clock.realS;
      const steps = new Set<number>();
      expect(run(120, () => { steps.add(orders[1].stepIndex); return orders.every((w) => w.status === 'done'); })).toBe(true);
      expect(eng.clock.realS - t0).toBeGreaterThanOrEqual(9.9); // at least ~10 real seconds
      expect(steps.size).toBeGreaterThan(3); // the steps tick one after another
      const nEvents = ops.events.length;
      run(15);
      for (const id of ['A2', 'B2']) expect(eng.getRobot(id)!.state.mode, id).toBe('running');
      expect(ops.findings.map((f) => `${f.robotId} ${f.title}`)).toEqual([]);
      const after = ops.events.slice(nEvents - Math.min(nEvents, 6));
      expect(ops.events.filter((e) => /returned to production/.test(e.detail)).length).toBe(2);
      expect(after.filter((e) => e.severity === 'alarm').map((e) => e.title)).toEqual([]);
      eng.dispose();
    }, 240_000);
  }

  it('Test Lab copies are described and coded but never logged, diagnosed or counted', async () => {
    const { eng, ops, run } = await plant(['B2', 'A1']);
    run(10);
    const lab = eng.openLab('B2');
    expect(lab.test.id).toBe('LAB:B2:test');
    lab.test.env.supplyVoltagePu = 0.3; // 69 VAC: the UR power supply drops out
    lab.test.setDamage(1, 'gearbox', 0.8);
    run(30);
    expect(ops.events.some((e) => e.robotId?.startsWith('LAB:'))).toBe(false);
    expect(ops.findings.some((f) => f.robotId.startsWith('LAB:'))).toBe(false);
    expect(ops.kpis.robotsTotal).toBe(2);
    expect(ops.activate('gearbox-wear', { robotId: 'LAB:B2:test' })).toBeNull();
    const ev = ops.describeEvent({ simHours: 1, realS: 1, robotId: 'LAB:B2:test', kind: 'stop', reason: 'undervoltage', joint: -1, value: 38, limit: 40, unit: 'V' });
    expect(ev.code).toBe('C740A33');
    expect(ev.title).toBe('Test copy · 48V voltage is below the minimum allowed limit: 38.0');
    const st = lab.test.state;
    if (st.mode === 'protective_stop' || st.mode === 'fault' || st.mode === 'powered_off') expect(ops.codesFor('LAB:B2:test').length).toBeGreaterThan(0);
    expect(ops.codesFor('B2')).toEqual([]);
    expect(ops.describeEvent({ simHours: 0, realS: 0, robotId: 'A1', kind: 'stop', reason: 'phase_loss', joint: -1 }).code).toBe('34251');
    eng.closeLab();
    eng.dispose();
  }, 240_000);

  it('update() stays well under 1 ms per frame with eight robots', async () => {
    const { eng, ops } = await plant(['A1', 'A2', 'A3', 'A4', 'B1', 'B2', 'B3', 'B4']);
    for (let i = 0; i < 60 * 50; i++) {
      eng.step(1 / 60);
      ops.update(1 / 60);
    }
    ops.activate('gearbox-wear', { robotId: 'A2' }, 50);
    ops.activate('bearing-defect', { robotId: 'B1' }, 60);
    ops.activate('hot-room', {}, 38);
    eng.setTimeScale(3600);
    let t = 0;
    const n = 60 * 60;
    for (let i = 0; i < n; i++) {
      eng.step(1 / 60);
      const t0 = performance.now();
      ops.update(1 / 60);
      t += performance.now() - t0;
    }
    const mean = t / n;
    if (REPORT) appendFileSync(REPORT, `\nops.update mean ${mean.toFixed(3)} ms per frame (8 robots, 3 scenarios, 3600×)\n`);
    expect(mean).toBeLessThan(1);
    eng.dispose();
  }, 240_000);
});
