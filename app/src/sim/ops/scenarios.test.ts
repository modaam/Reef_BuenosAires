import { describe, expect, it } from 'vitest';
import { LAYOUT } from '../layout';
import { CATALOG, CRITICAL_LEVEL } from './catalog';
import { createOps } from './index';
import { createFakeEngine, run } from './testkit';

const FORBIDDEN = /simulated|mock|demo|illustrative|assumption/i;

describe('scenario catalogue', () => {
  it('has at least 20 scenarios with unique ids and valid defaults in all four groups', () => {
    expect(CATALOG.length).toBeGreaterThanOrEqual(20);
    const ids = new Set(CATALOG.map((d) => d.id));
    expect(ids.size).toBe(CATALOG.length);
    for (const g of ['machine', 'power', 'environment', 'operation'] as const) expect(CATALOG.some((d) => d.group === g)).toBe(true);
    for (const d of CATALOG) {
      expect(d.title.length).toBeGreaterThan(3);
      expect(d.summary.length).toBeGreaterThan(10);
      expect(d.develops.length).toBeGreaterThan(2);
      for (const text of [d.title, d.summary, d.develops, d.severityLabel ?? '']) expect(text).not.toMatch(FORBIDDEN);
      expect(d.title[0]).toBe(d.title[0].toUpperCase());
      if (d.adjustable) {
        expect(d.severityLabel).toBeTruthy();
        expect(d.severityMin).toBeTypeOf('number');
        expect(d.severityMax).toBeGreaterThan(d.severityMin!);
        expect(d.severityDefault).toBeGreaterThanOrEqual(d.severityMin!);
        expect(d.severityDefault).toBeLessThanOrEqual(d.severityMax!);
      }
      if (d.progressive) expect(d.growth).toBeTruthy();
      expect(d.causes.length).toBeGreaterThan(0);
    }
  });

  it('covers the required scenarios', () => {
    const need = [
      'gearbox-wear', 'lubricant-loss', 'bearing-defect', 'motor-cooling', 'winding-insulation', 'brake-drag', 'brake-slip',
      'encoder-fault', 'calibration-drift', 'cable-damage', 'loose-bolts', 'balancer-loss', 'seized-joint', 'cabinet-cooling',
      'under-voltage', 'over-voltage', 'phase-loss', 'phase-unbalance', 'power-cut', 'hot-room', 'cold-start', 'humidity-dust',
      'floor-vibration', 'payload-setting', 'overload', 'collision', 'overtime-duty', 'speed-reduction',
    ];
    for (const id of need) expect(CATALOG.find((d) => d.id === id), id).toBeTruthy();
  });

  it('every scenario pulls at least one lever when started with default target', () => {
    for (const def of CATALOG) {
      const engine = createFakeEngine();
      const ops = createOps(engine);
      run(engine, ops, 0.2);
      const envBefore = engine.robots.map((r) => JSON.stringify(r.env));
      const before = engine.robots.map((r) => r.calls.length);
      const a = ops.activate(def.id);
      expect(a, def.id).not.toBeNull();
      ops.update(0.016);
      const leverCalls = engine.robots.some((r, i) => r.calls.length > before[i]);
      const envChanged = engine.robots.some((r, i) => JSON.stringify(r.env) !== envBefore[i]);
      expect(leverCalls || envChanged, def.id).toBe(true);
    }
  });
});

describe('activate / setSeverity / deactivate / resetAll', () => {
  it('fills the target and labels it in plain words', () => {
    const engine = createFakeEngine();
    const ops = createOps(engine);
    const a = ops.activate('gearbox-wear')!;
    expect(a.target).toEqual({ robotId: 'A2', joint: 1 });
    expect(a.label).toBe('Gearbox wear · A2 · Axis 2');
    const b = ops.activate('gearbox-wear', { robotId: 'B3' })!;
    expect(b.target).toEqual({ robotId: 'B3', joint: 2 });
    expect(b.label).toBe('Gearbox wear · B3 · Elbow');
    expect(ops.activate('under-voltage')!.label).toBe('Under-voltage · Line A');
    expect(ops.activate('hot-room')!.label).toBe('Hot room · Plant');
    expect(ops.activate('nope')).toBeNull();
  });

  it('setSeverity works both ways and deactivate restores the lever', () => {
    const engine = createFakeEngine();
    const ops = createOps(engine);
    const a2 = engine.getRobot('A2')!;
    const a = ops.activate('gearbox-wear', { robotId: 'A2', joint: 1 }, 40)!;
    ops.update(0.016);
    expect(a2.dmg(1, 'gearbox')).toBeCloseTo(0.4, 2);
    ops.setSeverity(a.id, 70);
    expect(a2.dmg(1, 'gearbox')).toBeCloseTo(0.7, 2);
    ops.setSeverity(a.id, 10);
    expect(a2.dmg(1, 'gearbox')).toBeCloseTo(0.1, 2);
    expect(a.severity).toBeCloseTo(10, 5);
    ops.deactivate(a.id);
    expect(a2.dmg(1, 'gearbox')).toBe(0);
    expect(a2.rates.get('1:gearbox')).toBe(0);
    expect(ops.active.length).toBe(0);
  });

  it('several scenarios coexist; removing one leaves the others', () => {
    const engine = createFakeEngine();
    const ops = createOps(engine);
    const b1 = engine.getRobot('B1')!;
    const a1 = engine.getRobot('A1')!;
    const cool = ops.activate('motor-cooling', { robotId: 'B1', joint: 1 }, 60)!;
    ops.activate('payload-setting', { robotId: 'B1' }, 50);
    const hot = ops.activate('hot-room', {}, 42)!;
    const sag = ops.activate('under-voltage', { lineId: 'A' }, 80)!;
    ops.update(0.016);
    expect(b1.cooling[1]).toBeCloseTo(0.4, 2);
    expect(b1.state.payloadConfiguredKg).toBeCloseTo(b1.state.payloadActualKg * 0.5, 2);
    expect(a1.env.ambientC).toBeCloseTo(42, 5);
    expect(b1.env.ambientC).toBeCloseTo(42, 5);
    expect(a1.env.supplyVoltagePu).toBeCloseTo(0.8, 5);
    expect(b1.env.supplyVoltagePu).toBe(1);
    ops.deactivate(cool.id);
    expect(b1.cooling[1]).toBe(1);
    expect(b1.state.payloadConfiguredKg).toBeCloseTo(b1.state.payloadActualKg * 0.5, 2);
    ops.deactivate(sag.id);
    expect(a1.env.supplyVoltagePu).toBe(1);
    expect(a1.env.ambientC).toBeCloseTo(42, 5);
    ops.deactivate(hot.id);
    expect(a1.env.ambientC).toBe(LAYOUT.environment.ambientC);
    expect(ops.active.length).toBe(1);
  });

  it('three-phase scenarios never touch the single-phase UR10e', () => {
    const engine = createFakeEngine();
    const ops = createOps(engine);
    expect(ops.activate('phase-loss', { lineId: 'B' })).toBeNull();
    expect(ops.activate('balancer-loss', { robotId: 'B1' })).toBeNull();
    const pl = ops.activate('phase-loss', {});
    expect(pl).not.toBeNull();
    // A scope-line scenario with no line given goes to the first line with three-phase robots.
    ops.update(0.016);
    for (const r of engine.robots) expect(r.env.phaseLoss).toBe(r.model === 'irb6700');
  });

  it('resetAll returns the plant to healthy', () => {
    const engine = createFakeEngine();
    const ops = createOps(engine);
    run(engine, ops, 1);
    ops.activate('gearbox-wear', { robotId: 'A1', joint: 2 }, 60);
    ops.activate('seized-joint', { robotId: 'A3', joint: 1 });
    ops.activate('cabinet-cooling', { robotId: 'B2' }, 80);
    ops.activate('speed-reduction', { robotId: 'B4' }, 30);
    ops.activate('power-cut', { lineId: 'B' }, 30);
    ops.activate('calibration-drift', { robotId: 'A4', joint: 1 }, 3);
    run(engine, ops, 2);
    ops.resetAll();
    run(engine, ops, 0.5);
    expect(ops.active.length).toBe(0);
    expect(ops.findings.length).toBe(0);
    for (const r of engine.robots) {
      expect(r.env).toEqual(LAYOUT.environment);
      for (const j of r.state.joints) for (const v of Object.values(j.damage)) expect(v).toBe(0);
      expect(r.cooling.every((c) => c === 1)).toBe(true);
      expect(r.calib.every((c) => c === 0)).toBe(true);
      expect(r.speed).toBe(1);
      expect(r.state.payloadActualKg).toBeCloseTo(r.state.payloadConfiguredKg, 5);
      expect(r.state.mode).toBe('running');
    }
  });
});

describe('progressive growth in sim time', () => {
  it('default severity reaches critical in about 3 sim weeks and fails a little later, both ways adjustable', () => {
    for (const robotId of ['A2', 'B3']) {
      const engine = createFakeEngine({ ids: [robotId], timeScale: 3600 });
      const ops = createOps(engine);
      const a = ops.activate('gearbox-wear', { robotId })!;
      expect(a.level).toBeCloseTo(0.25, 5);
      const levelAt = (weeks: number) => {
        while (engine.clock.simHours < weeks * 168) {
          engine.step(0.5);
          ops.update(0.5);
        }
        return a.level;
      };
      expect(levelAt(2)).toBeLessThan(CRITICAL_LEVEL);
      const at4 = levelAt(4);
      expect(at4).toBeGreaterThanOrEqual(CRITICAL_LEVEL);
      expect(at4).toBeLessThan(1);
      expect(levelAt(5)).toBe(1);
      ops.setSeverity(a.id, 30);
      expect(a.level).toBeCloseTo(0.3, 5);
      expect(engine.getRobot(robotId)!.dmg(robotId === 'A2' ? 1 : 2, 'gearbox')).toBeCloseTo(0.3, 2);
    }
  });

  it('growth pauses while the robot is in maintenance', () => {
    const engine = createFakeEngine({ ids: ['A1'], timeScale: 3600 });
    const ops = createOps(engine);
    const a = ops.activate('bearing-defect', { robotId: 'A1' })!;
    engine.getRobot('A1')!.beginMaintenance();
    const l0 = a.level;
    run(engine, ops, 20, 0.5);
    expect(a.level).toBe(l0);
  });

  it('a power cut ends by itself after the set outage', () => {
    const engine = createFakeEngine({ timeScale: 60 });
    const ops = createOps(engine);
    ops.activate('power-cut', { lineId: 'B' }, 5);
    ops.update(0.01);
    expect(engine.getRobot('B1')!.env.powerOn).toBe(false);
    expect(engine.getRobot('A1')!.env.powerOn).toBe(true);
    run(engine, ops, 6 * 60 / 60 + 1, 0.1); // 5 sim minutes at 1 sim-minute per second
    expect(engine.getRobot('B1')!.env.powerOn).toBe(true);
    expect(ops.active.length).toBe(0);
    expect(ops.events.some((e) => e.title.startsWith('Power restored'))).toBe(true);
  });

  it('floor vibration is strongest near the press', () => {
    const engine = createFakeEngine();
    const ops = createOps(engine);
    ops.activate('floor-vibration', {}, 12);
    ops.update(0.01);
    const v = (id: string) => engine.getRobot(id)!.env.floorVibrationMmS;
    const press = LAYOUT.utilities.find((u) => u.kind === 'press')!.pos;
    const dist = (id: string) => Math.hypot(engine.getRobot(id)!.base.pos[0] - press[0], engine.getRobot(id)!.base.pos[1] - press[1]);
    // Ordered by distance from the press, vibration falls monotonically.
    const ids = engine.robots.map((r) => r.id).sort((a, b) => dist(a) - dist(b));
    for (let i = 1; i < ids.length; i++) expect(v(ids[i])).toBeLessThanOrEqual(v(ids[i - 1]));
    expect(v('A4')).toBeGreaterThan(v('A3'));
    expect(v('A3')).toBeGreaterThan(v('A1'));
    expect(v('B4')).toBeGreaterThan(v('B1'));
    expect(v(ids[0])).toBeGreaterThan(3);
  });
});
