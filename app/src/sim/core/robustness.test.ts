/** Stage safety: extreme settings never produce NaN or exceptions; performance with 8 robots. */
import { describe, expect, it } from 'vitest';
import type { ComponentKind } from '../contract';
import { createEngine } from './index';
import { allFinite, engineWith, run } from './testutil';

const ALL: ComponentKind[] = ['motor', 'gearbox', 'bearing', 'encoder', 'brake', 'cable', 'balancer', 'mount'];

describe('extreme settings', () => {
  const settings: [string, (r: import('./robot').CoreRobot) => void][] = [
    ['damage 1 everywhere', (r) => { for (let j = 0; j < 6; j++) for (const c of ALL) r.setDamage(j, c, 1); }],
    ['damage 0.9 everywhere (slip brakes)', (r) => { for (let j = 0; j < 6; j++) { r.setBrakeFailureMode(j, 'slip'); for (const c of ALL) r.setDamage(j, c, 0.9); } }],
    ['supply 0.5 pu', (r) => (r.env.supplyVoltagePu = 0.5)],
    ['supply 1.3 pu', (r) => (r.env.supplyVoltagePu = 1.3)],
    ['supply 0', (r) => (r.env.supplyVoltagePu = 0)],
    ['ambient −10 °C', (r) => (r.env.ambientC = -10)],
    ['ambient 60 °C', (r) => (r.env.ambientC = 60)],
    ['payload ×3', (r) => r.setPayload(r.state.payloadConfiguredKg * 3)],
    ['payload ×3 configured', (r) => r.setPayload(r.state.payloadConfiguredKg * 3, r.state.payloadConfiguredKg * 3)],
    ['cooling 0.05 everywhere', (r) => { for (let j = -1; j < 6; j++) r.setCooling(j, 0.05); }],
    ['lubricant 0, calibration ±0.1 rad', (r) => { for (let j = 0; j < 6; j++) { r.setLubrication(j, 0); r.setCalibrationOffset(j, j % 2 ? 0.1 : -0.1); } }],
    ['floor vibration 25 mm/s, dust 1, humidity 100 %, unbalance 6 %', (r) => Object.assign(r.env, { floorVibrationMmS: 25, dust: 1, humidityPct: 100, phaseUnbalancePct: 6 })],
    ['speed override 1.2, pause 0', (r) => { r.setSpeedOverride(1.2); r.setCyclePause(0); }],
    ['huge collision', (r) => r.triggerCollision(1e9)],
    ['garbage inputs', (r) => { r.setDamage(2, 'gearbox', NaN); r.setPayload(NaN, Infinity); r.setSpeedOverride(-5); r.setCooling(1, NaN); r.env.ambientC = NaN; r.env.supplyVoltagePu = Infinity; }],
  ];
  for (const [name, apply] of settings) {
    it(`${name}: no NaN, no exception, at 1× and 86 400×`, async () => {
      const { eng } = await engineWith(['A1', 'B1']);
      run(eng, 2);
      for (const r of eng.robots) apply(r);
      let ok = true;
      for (const scale of [1, 86400]) {
        eng.setTimeScale(scale);
        run(eng, 8, () => {
          for (const r of eng.robots) if (!allFinite(r.state)) ok = false;
        });
        for (const r of eng.robots) {
          r.reset();
          r.beginMaintenance();
          run(eng, 0.5);
          r.endMaintenance();
          r.reset();
        }
        run(eng, 2, () => {
          for (const r of eng.robots) if (!allFinite(r.state)) ok = false;
        });
      }
      for (const r of eng.robots) {
        const s = r.synthesizeCurrent({ joint: 1, component: 'gearbox', damage: 0.5 });
        if (s) for (const v of s) if (!Number.isFinite(v)) ok = false;
      }
      expect(ok).toBe(true);
      console.log(`[extreme] ${name}: ${eng.robots.map((r) => `${r.id} ${r.state.mode}/${r.state.stopReason ?? '-'}`).join(', ')}`);
      eng.dispose();
    });
  }

  it('long run at 86 400× keeps every value finite and temperatures bounded', async () => {
    const { eng } = await engineWith(['A1', 'B2'], 86400);
    let ok = true;
    let tMax = -Infinity;
    run(eng, 30, () => {
      for (const r of eng.robots) {
        if (!allFinite(r.state)) ok = false;
        for (const j of r.state.joints) tMax = Math.max(tMax, j.tempWinding);
      }
    });
    expect(ok).toBe(true);
    expect(tMax).toBeLessThan(150);
    console.log(`[86 400×] 30 real s = ${eng.clock.simHours.toFixed(0)} sim h; energy ${eng.robots.map((r) => `${r.id} ${r.state.energyKWh.toFixed(0)} kWh`).join(', ')}; gear life used A1 J2 ${eng.robots[0].state.joints[1].gearLifeUsed.toFixed(3)}`);
    eng.dispose();
  });
});

describe('performance', () => {
  it('8 robots: ms per engine.step(1/60)', async () => {
    const eng = await createEngine();
    for (let f = 0; f < 120; f++) eng.step(1 / 60);
    const n = 600;
    const t0 = performance.now();
    for (let f = 0; f < n; f++) eng.step(1 / 60);
    const ms = (performance.now() - t0) / n;
    console.log(`[performance] 8 robots, Node: ${ms.toFixed(3)} ms per step(1/60) (≈ 8.3 physics steps × 8 robots)`);
    expect(ms).toBeLessThan(6);
    eng.dispose();
  });
});
