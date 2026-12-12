/**
 * Minimal reproductions of the defects the fuzz run found (each prints what happens; none of them edits the core).
 * Run: npx vitest run --config verification/vitest.config.ts verification/repro.test.ts
 */
import { describe, it } from 'vitest';
import { createEngine } from '../src/sim/core/index';
import type { CoreEngine } from '../src/sim/core/engine';
import type { EnvState } from '../src/sim/contract';
import { LAYOUT } from '../src/sim/layout';

const step = (eng: CoreEngine, frames: number) => {
  for (let i = 0; i < frames; i++) eng.step(1 / 60);
};

describe('repro', () => {
  it('1. a NaN joint index throws from replaceComponent (other levers ignore it)', async () => {
    const eng = (await createEngine({ robots: ['B3'] })) as CoreEngine;
    const r = eng.robots[0];
    for (const c of ['motor', 'gearbox', 'bearing', 'encoder', 'brake', 'cable'] as const) {
      try {
        r.replaceComponent(NaN, c);
        console.log(`[repro1] replaceComponent(NaN, ${c}) ok`);
      } catch (e) {
        console.log(`[repro1] replaceComponent(NaN, ${c}) THROWS ${String(e)}`);
      }
    }
    for (const [name, fn] of [
      ['setDamage', () => r.setDamage(NaN, 'gearbox', 0.5)],
      ['setDamageRate', () => r.setDamageRate(NaN, 'gearbox', 0.5)],
      ['setCooling', () => r.setCooling(NaN, 0.5)],
      ['setLubrication', () => r.setLubrication(NaN, 0.5)],
      ['setCalibrationOffset', () => r.setCalibrationOffset(NaN, 0.01)],
      ['setBrakeFailureMode', () => r.setBrakeFailureMode(NaN, 'slip')],
      ['seizeJoint', () => r.seizeJoint(NaN)],
      ['replaceComponent(2.5)', () => r.replaceComponent(2.5, 'motor')],
    ] as const) {
      try {
        fn();
        step(eng, 5);
        console.log(`[repro1] ${name}(NaN …) ok`);
      } catch (e) {
        console.log(`[repro1] ${name}(NaN …) THROWS ${String(e)}`);
      }
    }
    eng.dispose();
  });

  it('2. a non-finite floor vibration leaves vibrationMmS NaN for the rest of the session', async () => {
    const eng = (await createEngine({ robots: ['B4'] })) as CoreEngine;
    const r = eng.robots[0];
    step(eng, 30);
    r.env.floorVibrationMmS = Infinity;
    step(eng, 2);
    console.log(`[repro2] floor = Infinity → J1 vibration ${r.state.joints[0].vibrationMmS}, tcpError ${r.state.tcpErrorMm}`);
    r.env.floorVibrationMmS = LAYOUT.environment.floorVibrationMmS;
    step(eng, 600);
    console.log(`[repro2] floor restored, 10 s later → J1 vibration ${r.state.joints[0].vibrationMmS} (mode ${r.state.mode})`);
    for (const c of ['gearbox', 'bearing', 'mount'] as const) r.replaceComponent(0, c);
    r.reset();
    step(eng, 600);
    console.log(`[repro2] after replacing parts and reset → J1 vibration ${r.state.joints[0].vibrationMmS}`);
    r.env.floorVibrationMmS = 1e12;
    step(eng, 2);
    console.log(`[repro2] floor = 1e12 → tcpErrorMm ${r.state.tcpErrorMm.toExponential(2)}`);
    eng.dispose();
  });

  it('3. which source-robot environment value makes the lab copies report NaN energy', async () => {
    const fields: (keyof EnvState)[] = ['ambientC', 'humidityPct', 'dust', 'floorVibrationMmS', 'supplyVoltagePu', 'phaseUnbalancePct'];
    for (const f of fields) {
      for (const bad of [NaN, Infinity]) {
        const eng = (await createEngine({ robots: ['A1'] })) as CoreEngine;
        const src = eng.robots[0];
        step(eng, 10);
        (src.env as unknown as Record<string, number>)[f] = bad;
        step(eng, 10);
        const lab = eng.openLab('A1');
        step(eng, 30);
        const e1 = lab.test.state.energyKWh;
        lab.fastForward(24);
        const e2 = lab.test.state.energyKWh;
        const srcE = src.state.energyKWh;
        if (!Number.isFinite(e1) || !Number.isFinite(e2) || !Number.isFinite(srcE)) console.log(`[repro3] source env.${f} = ${bad}: lab energy after open ${e1}, after fastForward(24) ${e2}; fleet robot energy ${srcE}`);
        eng.dispose();
      }
    }
    // lab copy's own environment
    for (const f of fields) {
      const eng = (await createEngine({ robots: ['A1'] })) as CoreEngine;
      const lab = eng.openLab('A1');
      (lab.test.env as unknown as Record<string, number>)[f] = NaN;
      step(eng, 10);
      lab.fastForward(24);
      if (!Number.isFinite(lab.test.state.energyKWh)) console.log(`[repro3] lab.test env.${f} = NaN → lab test energy ${lab.test.state.energyKWh}`);
      eng.dispose();
    }
    // time scale / fast-forward garbage
    for (const h of [NaN, Infinity, -1, 1e9]) {
      const eng = (await createEngine({ robots: ['A1'] })) as CoreEngine;
      const lab = eng.openLab('A1');
      lab.fastForward(h);
      step(eng, 10);
      if (!Number.isFinite(lab.test.state.energyKWh)) console.log(`[repro3] fastForward(${h}) → NaN energy`);
      eng.dispose();
    }
    console.log('[repro3] done');
  });
});
