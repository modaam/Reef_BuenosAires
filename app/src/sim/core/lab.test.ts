/** Test Lab: copies, isolation, lab variables, fast-forward, open/close hygiene, performance. */
import { describe, expect, it } from 'vitest';
import type { RobotSim } from '../contract';
import { createCoreEngine } from './engine';
import { MjOwner } from './mujoco';
import { allFinite, run } from './testutil';

const cond = (r: RobotSim) =>
  JSON.stringify({
    d: r.state.joints.map((j) => j.damage),
    t: r.state.joints.map((j) => +j.tempWinding.toFixed(6)),
    life: r.state.joints.map((j) => +j.gearLifeUsed.toFixed(9)),
    p: [r.state.payloadActualKg, r.state.payloadConfiguredKg],
    h: +r.state.operatingHours.toFixed(6),
    env: r.env,
  });

/** Run until the robot has completed `k` more cycles. */
function cycles(eng: Awaited<ReturnType<typeof createCoreEngine>>, r: RobotSim, k: number) {
  const c0 = r.state.task.cycles;
  run(eng, 60, () => r.state.task.cycles >= c0 + k);
}

describe('Test Lab', () => {
  it('copies start identical to the source condition and to each other, and stay identical', async () => {
    const eng = await createCoreEngine({ robots: ['A2', 'B2'] });
    run(eng, 3);
    const src = eng.getRobot('A2')!;
    src.setDamage(1, 'gearbox', 0.3);
    src.setLubrication(2, 0.6);
    src.setPayload(180, 150);
    run(eng, 1);
    const lab = eng.openLab('A2');
    expect(eng.robots.length).toBe(2);
    expect(eng.getRobot('LAB:A2:test')).toBe(lab.test);
    expect(eng.getRobot('LAB:A2:base')).toBe(lab.baseline);
    expect(cond(lab.test)).toBe(cond(src));
    expect(cond(lab.baseline)).toBe(cond(src));
    // per-cycle figures available at once; settings readable through the public accessor
    expect(lab.test.lastCycle).toBe(src.lastCycle);
    expect(lab.test.state.cycleEnergyWh).toBe(src.state.cycleEnergyWh);
    const set = (lab.test as unknown as { getSettings(): { payloadActualKg: number; joints: { lubrication: number }[] } }).getSettings();
    expect(set.payloadActualKg).toBe(180);
    expect(set.joints[2].lubrication).toBeCloseTo(0.6, 3);
    run(eng, 8);
    lab.test.state.joints.forEach((j, i) => expect(j.q).toBe(lab.baseline.state.joints[i].q));
    expect(lab.test.state.task.phase).toBe(lab.baseline.state.task.phase);
    eng.dispose();
  });

  it('tweaking the test copy changes neither the baseline nor the fleet', async () => {
    const eng = await createCoreEngine({ robots: ['B2'] });
    const lab = eng.openLab('B2');
    const fleet = eng.getRobot('B2')!;
    const before = { b: cond(lab.baseline), f: cond(fleet) };
    lab.test.setPayload(9, 9);
    lab.test.setDamage(1, 'gearbox', 0.8);
    lab.test.env.supplyVoltagePu = 0.6;
    lab.test.setSpeedOverride(0.5);
    lab.test.setCooling(1, 0.2);
    expect(cond(lab.baseline)).toBe(before.b);
    expect(cond(fleet)).toBe(before.f);
    run(eng, 2);
    expect(lab.baseline.state.payloadActualKg).toBe(fleet.state.payloadActualKg);
    expect(lab.baseline.env.supplyVoltagePu).toBe(1);
    expect(fleet.state.joints[1].damage.gearbox).toBeLessThan(0.01);
    lab.resetTest();
    expect(cond(lab.test)).toBe(cond(lab.baseline));
    run(eng, 3);
    lab.test.state.joints.forEach((j, i) => expect(j.q).toBe(lab.baseline.state.joints[i].q));
    eng.dispose();
  });

  it('lab variables change the outputs in the expected direction within one or two cycles', async () => {
    const eng = await createCoreEngine({ robots: ['B2'] });
    const lab = eng.openLab('B2');
    const t = lab.test;
    const b = lab.baseline;
    cycles(eng, b, 1);
    const out: string[] = [];
    const check = (name: string, apply: () => void, measure: (r: RobotSim) => number, dir: 1 | -1, n = 2, ff = 0) => {
      lab.resetTest();
      apply();
      if (ff) lab.fastForward(ff);
      cycles(eng, t, n);
      const a = measure(t);
      const r = measure(b);
      out.push(`${name}: ${r.toFixed(3)} → ${a.toFixed(3)}`);
      expect(Math.sign(a - r)).toBe(dir);
    };
    const life = (r: RobotSim) => Math.min(...r.state.joints.map((j) => j.gearLifeHours));
    check('payload +60 % → elbow load factor', () => t.setPayload(t.state.payloadActualKg * 1.6, t.state.payloadActualKg * 1.6), (r) => r.state.joints[2].loadFactor, 1);
    check('payload +60 % → shortest gearbox life h', () => t.setPayload(t.state.payloadActualKg * 1.6, t.state.payloadActualKg * 1.6), life, -1);
    check('speed 60 % → cycle time s', () => t.setSpeedOverride(0.6), (r) => r.state.cycleTimeS, 1);
    check('pause 2 s → cycle time s', () => t.setCyclePause(2), (r) => r.state.cycleTimeS, 1);
    check('room 45 °C → speed scale', () => (t.env.ambientC = 45), (r) => r.state.speedScale, -1, 1);
    check('supply 0.35 pu → running (1/0)', () => (t.env.supplyVoltagePu = 0.35), (r) => (r.state.mode === 'running' ? 1 : 0), -1, 1);
    check('cooling 0.2 + 24 h → shoulder winding °C', () => t.setCooling(1, 0.2), (r) => r.state.joints[1].tempWinding, 1, 1, 24);
    check('lubricant 0 → elbow friction ratio', () => t.setLubrication(2, 0), (r) => r.state.joints[2].friction / Math.max(1e-6, r.state.joints[2].frictionExpected), 1);
    check('lubricant 0.2 → elbow gearbox life h', () => t.setLubrication(2, 0.2), (r) => r.state.joints[2].gearLifeHours, -1, 1);
    check('gearbox wear 0.6 → backlash arcmin', () => t.setDamage(2, 'gearbox', 0.6), (r) => r.state.joints[2].backlashArcmin, 1, 1);
    check('bearing 0.6 → vibration mm/s', () => t.setDamage(2, 'bearing', 0.6), (r) => r.state.joints[2].vibrationMmS, 1);
    check('motor 0.6 → shoulder current A', () => t.setDamage(1, 'motor', 0.6), (r) => Math.abs(r.state.joints[1].current) + 0 * r.state.cycleEnergyWh, 1, 0);
    check('calibration 1 mrad → tool error mm', () => t.setCalibrationOffset(1, 1e-3), (r) => r.state.tcpErrorMm, 1, 1);
    check('brake drag → cycle energy Wh', () => {
      t.setBrakeFailureMode(0, 'drag');
      t.setDamage(0, 'brake', 1);
    }, (r) => r.state.cycleEnergyWh, 1);
    console.log(`[lab variables] B2\n  ${out.join('\n  ')}`);
    expect(allFinite(t.state)).toBe(true);
    eng.dispose();
  }, 120_000);

  it('fast-forward is finite, fast, and lands close to stepping at a high time scale', async () => {
    const a = await createCoreEngine({ robots: ['B1'] });
    const b = await createCoreEngine({ robots: ['B1'], timeScale: 3600 });
    const la = a.openLab('B1');
    const lb = b.openLab('B1');
    for (const l of [la, lb]) l.test.setCooling(2, 0.3);
    run(a, 2);
    run(b, 2); // b: 2 sim hours
    const t0 = performance.now();
    la.fastForward(2);
    const ms = performance.now() - t0;
    const sa = la.test.state;
    const sb = lb.test.state;
    const rel = (x: number, y: number) => Math.abs(x - y) / Math.max(1e-9, Math.abs(y));
    console.log(`[fast-forward] 2 h: winding J3 ${sa.joints[2].tempWinding.toFixed(1)} vs stepped ${sb.joints[2].tempWinding.toFixed(1)} °C, energy ${sa.energyKWh.toFixed(3)} vs ${sb.energyKWh.toFixed(3)} kWh, hours +${(sa.operatingHours - lb.baseline.state.operatingHours + 2).toFixed(2)}`);
    expect(Math.abs(sa.joints[2].tempWinding - sb.joints[2].tempWinding)).toBeLessThan(4);
    expect(rel(sa.energyKWh, sb.energyKWh)).toBeLessThan(0.15);
    expect(Math.abs(la.simHours - lb.simHours)).toBeLessThan(0.05);
    for (const h of [24, 168, 720]) {
      const t1 = performance.now();
      la.fastForward(h);
      const dt = performance.now() - t1;
      console.log(`[fast-forward] ${h} h in ${dt.toFixed(1)} ms; lab ${la.simHours.toFixed(0)} h; test ${la.test.state.mode}/${la.test.state.stopReason ?? '-'}; gear life used J3 ${la.test.state.joints[2].gearLifeUsed.toFixed(4)}`);
      expect(dt).toBeLessThan(100);
      expect(allFinite(la.test.state) && allFinite(la.baseline.state)).toBe(true);
    }
    expect(ms).toBeLessThan(100);
    run(a, 2);
    expect(allFinite(la.test.state)).toBe(true);
    a.dispose();
    b.dispose();
  });

  it('open / close repeatedly does not leak WASM objects; resync re-copies the source', async () => {
    const eng = await createCoreEngine({ robots: ['A1', 'B1'] });
    run(eng, 1);
    const live0 = MjOwner.live;
    for (let i = 0; i < 12; i++) {
      const lab = eng.openLab(i % 2 ? 'A1' : 'B1');
      run(eng, 0.2);
      lab.test.setDamage(1, 'gearbox', 0.5);
      lab.resync();
      expect(lab.test.state.joints[1].damage.gearbox).toBeLessThan(0.01);
    }
    eng.closeLab();
    expect(eng.lab).toBeNull();
    expect(MjOwner.live).toBe(live0);
    run(eng, 1);
    for (const r of eng.robots) expect(allFinite(r.state)).toBe(true);
    eng.dispose();
  });

  it('performance: 8 robots + a lab (10 robots) per frame', async () => {
    const eng = await createCoreEngine();
    eng.openLab('A2');
    run(eng, 2);
    const n = 300;
    const t0 = performance.now();
    for (let f = 0; f < n; f++) eng.step(1 / 60);
    const ms = (performance.now() - t0) / n;
    console.log(`[performance] 8 robots + lab: ${ms.toFixed(3)} ms per step(1/60)`);
    expect(ms).toBeLessThan(6);
    const life = (id: string) => eng.getRobot(id)!.state.joints.map((j) => Math.round(j.gearLifeHoursExpected)).join(' / ');
    console.log(`[gear life, healthy nominal duty] A1: ${life('A1')} h; B1: ${life('B1')} h; B2: ${life('B2')} h`);
    eng.dispose();
  });
});
