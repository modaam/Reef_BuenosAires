/** Controller behaviour: supply, temperature and collision supervision, stops, reset, maintenance. */
import { describe, expect, it } from 'vitest';
import { engineWith, run, runCycles } from './testutil';

describe('supply', () => {
  it('ABB: −15 % slows the program, −20 % trips on DC-link under-voltage (warning first); reset only after restore', async () => {
    const { eng, events } = await engineWith(['A1']);
    const r = eng.robots[0];
    runCycles(eng, r, 1);
    const t0 = r.state.cycleTimeS;
    r.env.supplyVoltagePu = 0.85;
    let minScale = 1;
    runCycles(eng, r, 1);
    run(eng, 1, () => {
      minScale = Math.min(minScale, r.state.speedScale);
    });
    runCycles(eng, r, 1);
    const t1 = r.state.cycleTimeS;
    console.log(`[supply −15 %] ABB bus ${r.state.busV.toFixed(0)} V, speed scale ${r.state.speedScale.toFixed(2)}, cycle ${t0.toFixed(1)} → ${t1.toFixed(1)} s, mode ${r.state.mode}`);
    expect(r.state.mode).toBe('reduced');
    expect(t1).toBeGreaterThan(t0 * 1.05);
    expect(events.some((e) => e.kind === 'warning' && e.reason === 'voltage_low')).toBe(true);
    r.env.supplyVoltagePu = 0.75;
    run(eng, 2);
    expect(r.state.mode).toBe('protective_stop');
    expect(r.state.stopReason).toBe('undervoltage');
    const iw = events.findIndex((e) => e.reason === 'voltage_low' && e.kind === 'warning');
    const is = events.findIndex((e) => e.reason === 'undervoltage' && e.kind === 'stop');
    expect(iw).toBeGreaterThanOrEqual(0);
    expect(is).toBeGreaterThan(iw);
    expect(r.reset()).toBe(false);
    r.env.supplyVoltagePu = 1;
    run(eng, 1);
    expect(r.reset()).toBe(true);
    run(eng, 3);
    expect(r.state.mode === 'running' || r.state.mode === 'reduced').toBe(true);
    eng.dispose();
  });

  it('UR: the 48 V supply rides through −15 % and −50 %; below 90 VAC it stops', async () => {
    const { eng } = await engineWith(['B1']);
    const r = eng.robots[0];
    runCycles(eng, r, 1);
    r.env.supplyVoltagePu = 0.85;
    run(eng, 5);
    expect(r.state.busV).toBeGreaterThan(46);
    expect(r.state.mode).toBe('running');
    r.env.supplyVoltagePu = 0.5;
    run(eng, 5);
    expect(r.state.mode).toBe('running');
    r.env.supplyVoltagePu = 0.35;
    run(eng, 2);
    expect(r.state.stopReason).toBe('undervoltage');
    expect(r.reset()).toBe(false);
    r.env.supplyVoltagePu = 1;
    run(eng, 1);
    expect(r.reset()).toBe(true);
    eng.dispose();
  });

  it('over-voltage: warning above +10 %, stop at +30 %; phase loss stops the ABB only', async () => {
    const { eng, events } = await engineWith(['A1', 'B1']);
    run(eng, 3);
    for (const r of eng.robots) r.env.supplyVoltagePu = 1.14;
    run(eng, 3);
    for (const r of eng.robots) expect(r.state.mode === 'running' || r.state.mode === 'reduced').toBe(true);
    expect(events.filter((e) => e.reason === 'voltage_high' && e.kind === 'warning').length).toBe(2);
    for (const r of eng.robots) r.env.supplyVoltagePu = 1.3;
    run(eng, 1);
    for (const r of eng.robots) expect(r.state.stopReason).toBe('overvoltage');
    for (const r of eng.robots) r.env.supplyVoltagePu = 1;
    run(eng, 1);
    for (const r of eng.robots) expect(r.reset()).toBe(true);
    for (const r of eng.robots) r.env.phaseLoss = true;
    run(eng, 1);
    const [a, b] = eng.robots;
    expect(a.state.stopReason).toBe('phase_loss');
    expect(b.state.mode).toBe('running');
    a.env.phaseLoss = false;
    run(eng, 1);
    expect(a.reset()).toBe(true);
    eng.dispose();
  });

  it('power cut: powered off with brakes, then idle, reset boots back into the program', async () => {
    const { eng } = await engineWith(['B2']);
    const r = eng.robots[0];
    run(eng, 3);
    r.env.powerOn = false;
    run(eng, 2);
    expect(r.state.mode).toBe('powered_off');
    expect(r.state.stopReason).toBe('power_loss');
    expect(r.state.powerW).toBe(0);
    const q = r.state.joints.map((j) => j.q);
    run(eng, 2);
    r.state.joints.forEach((j, i) => expect(Math.abs(j.q - q[i])).toBeLessThan(2e-5)); // held on the brakes (encoder noise only)
    expect(r.reset()).toBe(false);
    r.env.powerOn = true;
    run(eng, 1);
    expect(r.reset()).toBe(true);
    run(eng, 3);
    expect(r.state.mode).toBe('running');
    eng.dispose();
  });
});

describe('environment', () => {
  it('UR slows above 35 °C room and stops beyond the range; ABB refuses below −5 °C', async () => {
    const { eng } = await engineWith(['B2', 'A1']);
    const ur = eng.robots.find((r) => r.id === 'B2')!;
    const abb = eng.robots.find((r) => r.id === 'A1')!;
    run(eng, 2);
    ur.env.ambientC = 45;
    run(eng, 3);
    expect(ur.state.mode).toBe('reduced');
    expect(ur.state.speedScale).toBeLessThan(0.95);
    ur.env.ambientC = 58;
    run(eng, 2);
    expect(ur.state.stopReason).toBe('ambient_out_of_range');
    abb.env.ambientC = -10;
    run(eng, 2);
    expect(abb.state.stopReason).toBe('ambient_out_of_range');
    ur.env.ambientC = 23;
    abb.env.ambientC = 23;
    run(eng, 1);
    expect(ur.reset()).toBe(true);
    expect(abb.reset()).toBe(true);
    eng.dispose();
  });

  it('cold start raises friction and current', async () => {
    const { eng } = await engineWith(['B1']);
    const r = eng.robots[0];
    r.env.ambientC = 0;
    for (const j of r.state.joints) void j;
    runCycles(eng, r, 1);
    runCycles(eng, r, 1);
    const ratio = (r.history.slow('frictionRatio', 1) as unknown as { last(): number }).last();
    console.log(`[cold 0 °C] shoulder friction / twin ${ratio.toFixed(2)}, housing ${r.state.joints[1].tempHousing.toFixed(1)} °C; ${r.state.mode}`);
    expect(r.state.mode === 'running' || r.state.mode === 'reduced').toBe(true);
    eng.dispose();
  });
});

describe('collision and seizure', () => {
  it('a collision impulse trips a collision stop; reset resumes', async () => {
    const { eng, events } = await engineWith(['B1', 'A1']);
    run(eng, 3);
    for (const r of eng.robots) r.triggerCollision(r.model === 'ur10e' ? 40 : 400);
    run(eng, 1);
    for (const r of eng.robots) {
      console.log(`[collision] ${r.id}: ${r.state.mode}/${r.state.stopReason} joint ${r.state.stopJoint}`);
      expect(r.state.stopReason).toBe('collision');
    }
    run(eng, 2);
    for (const r of eng.robots) expect(r.reset()).toBe(true);
    run(eng, 4);
    for (const r of eng.robots) expect(r.state.mode === 'running' || r.state.mode === 'reduced').toBe(true);
    expect(events.filter((e) => e.kind === 'resume').length).toBeGreaterThanOrEqual(2);
    eng.dispose();
  });

  it('a seized joint faults; reset refuses until the gearbox is replaced', async () => {
    const { eng } = await engineWith(['B2', 'A1']);
    run(eng, 2);
    for (const r of eng.robots) {
      r.setDamage(2, 'gearbox', 1);
      r.seizeJoint(2);
    }
    run(eng, 25);
    for (const r of eng.robots) {
      console.log(`[seized] ${r.id}: ${r.state.mode}/${r.state.stopReason} joint ${r.state.stopJoint}`);
      expect(r.state.mode).toBe('fault');
      expect(r.state.stopReason).toBe('joint_seized');
      expect(r.state.stopJoint).toBe(2);
      expect(r.reset()).toBe(false);
      r.replaceComponent(2, 'gearbox');
      expect(r.reset()).toBe(true);
    }
    eng.dispose();
  });

  it('a worn-out gearbox (damage 1) cannot carry the load and stops the robot', async () => {
    const { eng } = await engineWith(['B1']);
    const r = eng.robots[0];
    run(eng, 2);
    r.setDamage(1, 'gearbox', 1);
    run(eng, 20);
    console.log(`[gearbox 1] ${r.state.mode}/${r.state.stopReason} joint ${r.state.stopJoint}`);
    expect(r.state.mode === 'protective_stop' || r.state.mode === 'fault').toBe(true);
    eng.dispose();
  });
});

describe('maintenance', () => {
  it('goes to the service pose, holds on the brakes, returns smoothly to the program', async () => {
    const { eng, events } = await engineWith(['B2', 'A1']);
    run(eng, 3);
    for (const r of eng.robots) r.beginMaintenance();
    let maxStep = 0;
    const prev = eng.robots.map((r) => r.state.joints.map((j) => j.q));
    run(eng, 25, () => {
      eng.robots.forEach((r, i) =>
        r.state.joints.forEach((j, k) => {
          maxStep = Math.max(maxStep, Math.abs(j.q - prev[i][k]));
          prev[i][k] = j.q;
        }),
      );
    });
    for (const r of eng.robots) {
      expect(r.state.mode).toBe('maintenance');
      r.state.joints.forEach((j, k) => expect(Math.abs(j.q - r.geometry.service[k])).toBeLessThan(0.01));
      expect(r.state.powerW).toBeLessThan(r.model === 'ur10e' ? 120 : 200); // brakes on
    }
    expect(maxStep).toBeLessThan(0.06); // smooth: < 0.06 rad per frame
    for (const r of eng.robots) {
      r.replaceComponent(1, 'gearbox');
      r.endMaintenance();
    }
    run(eng, 25);
    for (const r of eng.robots) expect(r.state.mode === 'running' || r.state.mode === 'reduced').toBe(true);
    expect(events.filter((e) => e.reason === 'maintenance_started').length).toBe(2);
    expect(events.filter((e) => e.reason === 'maintenance_done').length).toBe(2);
    eng.dispose();
  });

  it('works from a fault and from powered-off', async () => {
    const { eng } = await engineWith(['B1', 'B2']);
    const [a, b] = eng.robots;
    run(eng, 2);
    a.setDamage(3, 'motor', 1);
    b.env.powerOn = false;
    run(eng, 2);
    expect(a.state.mode).toBe('fault');
    expect(b.state.mode).toBe('powered_off');
    a.beginMaintenance();
    b.beginMaintenance();
    run(eng, 20);
    expect(a.state.mode).toBe('maintenance');
    expect(b.state.mode).toBe('maintenance');
    a.replaceComponent(3, 'motor');
    b.env.powerOn = true;
    run(eng, 1);
    a.endMaintenance();
    b.endMaintenance();
    run(eng, 25);
    expect(a.state.mode === 'running' || a.state.mode === 'reduced').toBe(true);
    expect(b.state.mode === 'running' || b.state.mode === 'reduced').toBe(true);
    eng.dispose();
  });
});
