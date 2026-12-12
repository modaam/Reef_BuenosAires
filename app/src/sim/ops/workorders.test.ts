import { describe, expect, it } from 'vitest';
import type { Ops } from '../contract';
import { createOps } from './index';
import { createFakeEngine, run, type FakeEngine } from './testkit';
import { nextShiftEnd } from './workorders';

const FORBIDDEN = /simulated|mock|demo|illustrative|assumption/i;

function withFinding(robotId: string, joint: number, def = 'gearbox-wear', severity = 55): { engine: FakeEngine; ops: Ops; findingId: string } {
  const engine = createFakeEngine({ ids: [robotId], timeScale: 60, cycleS: 4 });
  const ops = createOps(engine);
  run(engine, ops, 4);
  ops.activate(def, { robotId, joint }, severity);
  run(engine, ops, 20);
  const f = ops.findings.find((x) => x.robotId === robotId && x.joint === joint);
  expect(f, `finding on ${robotId}`).toBeTruthy();
  return { engine, ops, findingId: f!.id };
}

describe('work orders', () => {
  for (const scale of [1, 60, 3600, 86400]) {
    it(`runs the whole life cycle at time scale ${scale}`, () => {
      const { engine, ops, findingId } = withFinding('B3', 2);
      const robot = engine.getRobot('B3')!;
      const proc = ops.getProcedure(findingId)!;
      expect(proc.title).toBe('Replace the elbow joint (Size 3 joint module)');
      engine.setTimeScale(scale);
      const wo = ops.scheduleWorkOrder(findingId, 'now')!;
      expect(wo.status).toBe('in_progress');
      expect(robot.state.mode).toBe('maintenance');
      expect(ops.findings.find((f) => f.id === findingId)!.workOrderId).toBe(wo.id);
      const dt = scale === 1 ? 1 : 0.05;
      let lastStep = 0;
      let lastProgress = 0;
      let guard = 0;
      while (wo.status !== 'done' && guard++ < 100000) {
        engine.step(dt);
        ops.update(dt);
        expect(wo.stepIndex).toBeGreaterThanOrEqual(lastStep);
        expect(wo.progress).toBeGreaterThanOrEqual(lastProgress);
        lastStep = wo.stepIndex;
        lastProgress = wo.progress;
      }
      expect(wo.status).toBe('done');
      expect(wo.progress).toBe(1);
      expect(wo.finishedSimHours! - wo.startedSimHours!).toBeGreaterThanOrEqual(proc.steps.reduce((a, s) => a + s.minutes, 0) / 60 - 1e-6);
      expect(robot.calls).toContain('replaceComponent:2:gearbox');
      expect(robot.calls).toContain('endMaintenance');
      expect(robot.state.mode).toBe('running');
      expect(robot.dmg(2, 'gearbox')).toBe(0);
      expect(ops.active.length).toBe(0); // the cause was removed, so it cannot grow back
      expect(ops.findings.find((f) => f.id === findingId)).toBeUndefined();
      run(engine, ops, 3); // hand-back is confirmed a moment later
      expect(ops.events.some((e) => e.severity === 'ok' && e.title.startsWith('Work done') && /returned to production/.test(e.detail))).toBe(true);
      // Never faster than the real-time floor.
      if (scale >= 3600) expect(engine.clock.realS).toBeGreaterThan(10);
      // Back in production and stays healthy.
      engine.setTimeScale(60);
      run(engine, ops, 20);
      expect(ops.findings.filter((f) => f.component !== 'process')).toEqual([]);
    });
  }

  it('waits for the next planned stop (shift end)', () => {
    const { engine, ops, findingId } = withFinding('A2', 1);
    engine.setTimeScale(3600);
    const t0 = engine.clock.simHours;
    const wo = ops.scheduleWorkOrder(findingId, 'next_stop')!;
    expect(wo.status).toBe('scheduled');
    expect(engine.getRobot('A2')!.state.mode).toBe('running');
    const due = nextShiftEnd(t0);
    while (wo.status === 'scheduled') {
      engine.step(0.05);
      ops.update(0.05);
    }
    expect(wo.startedSimHours!).toBeGreaterThanOrEqual(due - 1e-9);
    expect(wo.startedSimHours! - due).toBeLessThan(0.1);
    expect(engine.getRobot('A2')!.state.mode).toBe('maintenance');
  });

  it('starts at once if the robot stops by itself before the shift ends', () => {
    const { engine, ops, findingId } = withFinding('A2', 1);
    const wo = ops.scheduleWorkOrder(findingId, 'next_stop')!;
    engine.getRobot('A2')!.stop('manual');
    ops.update(0.01);
    expect(wo.status).toBe('in_progress');
  });

  it('builds the ABB gearbox procedure with lifting, oil, leak test, counters and calibration', () => {
    const { ops, findingId } = withFinding('A2', 1);
    const p = ops.getProcedure(findingId)!;
    expect(p.title).toBe('Replace the axis 2 gearbox');
    const kinds = p.steps.map((s) => s.kind);
    for (const k of ['safety', 'access', 'replace', 'adjust', 'calibrate', 'restart'] as const) expect(kinds).toContain(k);
    expect(p.steps.some((s) => /balancing-device springs/.test(s.detail))).toBe(true);
    expect(p.steps.some((s) => /leak-down/.test(s.detail))).toBe(true);
    expect(p.steps.some((s) => s.title === 'Update revolution counters')).toBe(true);
    expect(p.parts.some((x) => x.name === 'Gearbox, axis 2')).toBe(true);
    expect(p.crew).toBe(3);
    expect(p.runToFailureCost).toBeGreaterThan(p.totalCost);
    expect(p.totalCost).toBe(p.partsCost + p.labourCost + p.downtimeCost);
    for (const s of p.steps) for (const t of [s.title, s.detail]) expect(t).not.toMatch(FORBIDDEN);
  });

  it('fixes a non-part finding through the levers (cooling restored, scenario removed)', () => {
    const { engine, ops, findingId } = withFinding('B2', 1, 'motor-cooling', 70);
    const f = ops.findings.find((x) => x.id === findingId)!;
    expect(f.title).toBe('Shoulder · Motor cooling');
    engine.setTimeScale(3600);
    const wo = ops.scheduleWorkOrder(findingId, 'now')!;
    while (wo.status !== 'done') {
      engine.step(0.05);
      ops.update(0.05);
    }
    expect(engine.getRobot('B2')!.cooling[1]).toBe(1);
    expect(ops.active.length).toBe(0);
  });
});

describe('economics', () => {
  it('returns finite, sensible numbers for every robot', () => {
    const engine = createFakeEngine({ timeScale: 60, cycleS: 4 });
    const ops = createOps(engine);
    run(engine, ops, 6);
    for (const r of engine.robots) {
      const e = ops.economics(r.id);
      for (const v of [e.ageHours, e.currentValue, e.replacementCost, e.keepCostYear, e.replaceCostYear, e.energyCostHour, e.energyWasteHour]) {
        expect(Number.isFinite(v)).toBe(true);
        expect(v).toBeGreaterThanOrEqual(0);
      }
      expect(e.currentValue).toBeLessThanOrEqual(e.replacementCost);
      expect(e.recommendation).toBe('keep');
      expect(e.reason).not.toMatch(FORBIDDEN);
      expect(e.energyCostHour).toBeGreaterThan(0);
      expect(e.energyCostHour).toBeLessThan(5);
    }
    expect(ops.economics('B1').replacementCost).toBe(35736);
  });

  it('recommends a repair when a part is degrading', () => {
    const { ops } = withFinding('A2', 1, 'gearbox-wear', 60);
    const e = ops.economics('A2');
    expect(e.recommendation).toBe('repair');
    expect(e.reason).toMatch(/gearbox/);
    expect(e.keepCostYear).toBeGreaterThan(0);
  });
});

describe('kpis and recovery', () => {
  it('counts modes, throughput, power and environment', () => {
    const engine = createFakeEngine({ timeScale: 60, cycleS: 4 });
    const ops = createOps(engine);
    run(engine, ops, 6);
    const k = ops.kpis;
    expect(k.robotsTotal).toBe(8);
    expect(k.robotsRunning).toBe(8);
    expect(k.throughput.A.actual).toBeCloseTo(k.throughput.A.planned, 0);
    expect(k.powerKW).toBeGreaterThan(5);
    expect(k.ambientC).toBe(23);
    ops.activate('speed-reduction', { robotId: 'B2' }, 50);
    run(engine, ops, 10);
    expect(ops.kpis.throughput.B.actual).toBeLessThan(ops.kpis.throughput.B.planned * 0.6);
    expect(ops.kpis.throughput.A.actual).toBeCloseTo(ops.kpis.throughput.A.planned, 0);
  });

  it('restarts robots stopped by under-voltage once the supply is back, and logs the real code', () => {
    const engine = createFakeEngine({ timeScale: 60, cycleS: 4 });
    const ops = createOps(engine);
    run(engine, ops, 2);
    const sag = ops.activate('under-voltage', { lineId: 'A' }, 80)!;
    run(engine, ops, 2);
    const a1 = engine.getRobot('A1')!;
    expect(a1.state.mode).toBe('protective_stop');
    expect(engine.getRobot('B1')!.state.mode).toBe('running');
    expect(ops.events.some((e) => e.code === '34402' && e.robotId === 'A1')).toBe(true);
    expect(ops.kpis.throughput.A.actual).toBeLessThan(ops.kpis.throughput.A.planned * 0.25);
    ops.deactivate(sag.id);
    run(engine, ops, 0.5);
    expect(a1.state.mode).toBe('protective_stop'); // short realistic delay first
    run(engine, ops, 3);
    expect(a1.state.mode).toBe('running');
    expect(ops.events.some((e) => e.title === 'A1 · Restarted')).toBe(true);
  });

  it('does not auto-reset a stop that needs a human', () => {
    const engine = createFakeEngine({ ids: ['A1'], timeScale: 60, cycleS: 4 });
    const ops = createOps(engine);
    run(engine, ops, 2);
    ops.activate('collision', { robotId: 'A1' }, 60);
    run(engine, ops, 30);
    expect(engine.getRobot('A1')!.state.mode).toBe('protective_stop');
    expect(ops.findings.some((f) => f.title === 'Collision')).toBe(true);
  });

  it('bumps the revision when things change', () => {
    const engine = createFakeEngine({ ids: ['A1'] });
    const ops = createOps(engine);
    const r0 = ops.revision;
    const a = ops.activate('hot-room')!;
    expect(ops.revision).toBeGreaterThan(r0);
    const r1 = ops.revision;
    ops.setSeverity(a.id, 45);
    expect(ops.revision).toBeGreaterThan(r1);
  });
});
