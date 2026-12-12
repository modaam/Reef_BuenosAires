/** Regression tests for the verification-pass fixes (bad inputs, long-run ageing, cable supervision, clearing events). */
import { describe, expect, it } from 'vitest';
import type { ControllerEvent } from '../contract';
import { createCoreEngine } from './engine';
import { allFinite, run } from './testutil';

describe('verification fixes', () => {
  it('1. bad joint indices are ignored or truncated by every lever (no throw)', async () => {
    const eng = await createCoreEngine({ robots: ['B3'] });
    const r = eng.robots[0];
    for (const c of ['motor', 'gearbox', 'bearing', 'encoder', 'brake', 'cable'] as const) {
      expect(() => r.replaceComponent(NaN, c)).not.toThrow();
      expect(() => r.replaceComponent(Infinity, c)).not.toThrow();
    }
    expect(() => {
      r.setDamage(NaN, 'gearbox', 0.5);
      r.setDamageRate(NaN, 'gearbox', 0.5);
      r.setCooling(NaN, 0.5);
      r.setLubrication(NaN, 0.5);
      r.setCalibrationOffset(NaN, 0.01);
      r.setBrakeFailureMode(NaN, 'slip');
      r.seizeJoint(NaN);
      r.synthesizeCurrent({ joint: NaN, component: 'gearbox', damage: 0.5 });
    }).not.toThrow();
    r.setDamage(2.7, 'gearbox', 0.4);
    expect(r.state.joints[2].damage.gearbox).toBe(0); // state copies at the next frame
    run(eng, 0.1);
    expect(r.state.joints[2].damage.gearbox).toBeCloseTo(0.4, 6);
    r.replaceComponent(2.5, 'gearbox');
    run(eng, 0.1);
    expect(r.state.joints[2].damage.gearbox!).toBeLessThan(1e-6);
    expect(allFinite(r.state)).toBe(true);
    eng.dispose();
  });

  it('2/3. non-finite or huge environment values are sanitised; nothing stays NaN', async () => {
    const eng = await createCoreEngine({ robots: ['A1', 'B4'] });
    run(eng, 1);
    eng.robots[0].env.floorVibrationMmS = 1e6; // finite but absurd → clamped
    eng.robots[1].env.floorVibrationMmS = Infinity; // non-finite → layout default
    for (const r of eng.robots) {
      r.env.phaseUnbalancePct = NaN;
      r.env.ambientC = NaN;
      r.env.supplyVoltagePu = -3;
    }
    run(eng, 1);
    for (const r of eng.robots) {
      expect(allFinite(r.state)).toBe(true);
      expect(Number.isFinite(r.state.energyKWh)).toBe(true);
      expect(r.env.floorVibrationMmS).toBeLessThanOrEqual(100);
      expect(r.state.tcpErrorMm).toBeLessThan(10);
    }
    const lab = eng.openLab('A1');
    run(eng, 1);
    expect(allFinite(lab.test.state) && Number.isFinite(lab.test.state.energyKWh)).toBe(true);
    eng.dispose();
  });

  it('4. two simulated years of natural ageing: no warning or stop, energy per cycle drifts only a few percent', async () => {
    const eng = await createCoreEngine({ robots: ['A2', 'B1'] });
    const out: string[] = [];
    for (const id of ['A2', 'B1']) {
      const lab = eng.openLab(id);
      const events: ControllerEvent[] = [];
      const off = eng.onEvent((e) => {
        if (e.robotId === lab.test.id) events.push(e);
      });
      const cycle = () => {
        const c0 = lab.test.state.task.cycles;
        run(eng, 120, () => lab.test.state.task.cycles >= c0 + 2);
        return lab.test.state.cycleEnergyWh;
      };
      const e0 = cycle();
      lab.fastForward(2 * 8760);
      const e1 = cycle();
      const bad = events.filter((e) => e.kind === 'warning' || e.kind === 'stop');
      out.push(`${id}: cycle energy ${e0.toFixed(3)} → ${e1.toFixed(3)} Wh after 2 years; ${lab.test.state.mode}; ${bad.map((e) => e.reason).join(',') || 'no warnings'}`);
      expect(bad).toHaveLength(0);
      expect(lab.test.state.mode).toBe('running');
      expect(e1 / e0).toBeLessThan(1.1);
      off();
    }
    console.log(`[ageing] ${out.join('; ')}`);
    eng.dispose();
  });

  it('5. a cable fault raises communication loss, never a collision', async () => {
    const eng = await createCoreEngine({ robots: ['B1', 'B2'] });
    const events: ControllerEvent[] = [];
    eng.onEvent((e) => events.push(e));
    for (const r of eng.robots) r.setDamage(0, 'cable', 0.85);
    run(eng, 60);
    expect(events.some((e) => e.reason === 'communication_loss')).toBe(true);
    expect(events.some((e) => e.reason === 'collision' || e.reason === 'following_error')).toBe(false);
    eng.dispose();
  });

  it('6. a latched warning that clears emits an info event with the same reason (brake test passes again)', async () => {
    const eng = await createCoreEngine({ robots: ['B1'], timeScale: 3600 });
    const events: ControllerEvent[] = [];
    eng.onEvent((e) => events.push(e));
    const r = eng.robots[0];
    r.setBrakeFailureMode(1, 'slip');
    r.setDamage(1, 'brake', 0.75);
    run(eng, 12);
    expect(events.some((e) => e.kind === 'warning' && e.reason === 'brake_test_failed')).toBe(true);
    r.replaceComponent(1, 'brake');
    run(eng, 12);
    expect(events.some((e) => e.kind === 'info' && e.reason === 'brake_test_failed')).toBe(true);
    eng.dispose();
  });

  it('7. mains phase unbalance heats the cabinet, not the servo windings', async () => {
    const a = await createCoreEngine({ robots: ['A1'], timeScale: 3600 });
    const b = await createCoreEngine({ robots: ['A1'], timeScale: 3600 });
    b.robots[0].env.phaseUnbalancePct = 6;
    run(a, 5);
    run(b, 5);
    const [ra, rb] = [a.robots[0].state, b.robots[0].state];
    expect(rb.controllerTempC).toBeGreaterThan(ra.controllerTempC);
    expect(Math.abs(rb.joints[1].tempWinding - ra.joints[1].tempWinding)).toBeLessThan(0.5);
    a.dispose();
    b.dispose();
  });
});
