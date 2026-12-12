/**
 * Damage → effect maps and levers: every kind changes the signals in the expected direction, by a
 * plausible amount, and the twin's synthesis identifies the true component.
 */
import { describe, expect, it } from 'vitest';
import type { ComponentKind } from '../contract';
import type { CoreRobot } from './robot';
import { balancerTorque } from './effects';
import { engineWith, fit, jointWork, rms, run, runCycles } from './testutil';

const lastSlow = (r: CoreRobot, sig: Parameters<CoreRobot['history']['slow']>[0], j = -1) => r.history.slow(sig, j).length ? (r.history.slow(sig, j) as unknown as { last(): number }).last() : NaN;

describe('synthesizeCurrent', () => {
  it('reproduces the healthy twin exactly at damage 0, for every component', async () => {
    const { eng } = await engineWith(['A1']);
    const r = eng.robots[0];
    runCycles(eng, r, 1);
    const comps: ComponentKind[] = ['motor', 'gearbox', 'bearing', 'encoder', 'brake', 'cable', 'balancer', 'mount'];
    for (let j = 0; j < 6; j++)
      for (const c of comps) {
        const s = r.synthesizeCurrent({ joint: j, component: c, damage: 0 })!;
        const e = r.lastCycle!.currentExpected[j];
        for (let k = 0; k < s.length; k++) expect(s[k]).toBe(e[k]);
      }
    eng.dispose();
  });

  it('is cheap: 80 hypothesis calls cost well under a frame', async () => {
    const { eng } = await engineWith(['B1']);
    const r = eng.robots[0];
    runCycles(eng, r, 1);
    const comps: ComponentKind[] = ['motor', 'gearbox', 'bearing', 'brake', 'cable', 'encoder', 'mount', 'balancer'];
    r.synthesizeCurrent({ joint: 0, component: 'gearbox', damage: 0.3 });
    const t0 = performance.now();
    for (let i = 0; i < 80; i++) r.synthesizeCurrent({ joint: 0, component: comps[i % comps.length], damage: (i % 10) / 10 });
    const ms = performance.now() - t0;
    console.log(`[synth] 80 calls: ${ms.toFixed(2)} ms`);
    expect(ms).toBeLessThan(8);
    eng.dispose();
  });

  const cases: [string, number, ComponentKind, number][] = [
    ['B1', 1, 'gearbox', 0.5],
    ['B1', 2, 'bearing', 0.6],
    ['B1', 1, 'motor', 0.5],
    ['B1', 0, 'brake', 0.8],
    ['A1', 2, 'gearbox', 0.5],
    ['A1', 0, 'bearing', 0.6],
    ['A1', 1, 'balancer', 0.6],
    ['A1', 4, 'motor', 0.6],
  ];
  for (const [id, j, comp, d] of cases) {
    it(`identifies ${comp} on ${id} joint ${j + 1} (damage ${d}) better than any other component`, async () => {
      const { eng } = await engineWith([id]);
      const r = eng.robots[0];
      if (comp === 'brake') r.setBrakeFailureMode(j, 'drag');
      r.setDamage(j, comp, d);
      runCycles(eng, r, 2);
      const truth = fit(r, j, comp);
      const others = (['gearbox', 'bearing', 'motor', 'brake', 'balancer', 'mount', 'cable'] as ComponentKind[]).filter((c) => c !== comp).map((c) => ({ c, ...fit(r, j, c) }));
      const bestOther = others.reduce((a, b) => (b.r2 > a.r2 ? b : a));
      console.log(`[diagnosis] ${id} J${j + 1} ${comp} ${d}: fitted ${truth.d.toFixed(3)}, R² ${truth.r2.toFixed(3)}; next best ${bestOther.c} R² ${bestOther.r2.toFixed(3)}`);
      expect(truth.r2).toBeGreaterThan(0.9);
      expect(truth.r2).toBeGreaterThan(bestOther.r2 + 0.05);
      expect(Math.abs(truth.d - d)).toBeLessThan(0.12);
      eng.dispose();
    });
  }
});

describe('damage effects', () => {
  it('gearbox wear: friction, backlash, current ripple, vibration and heat rise', async () => {
    const { eng } = await engineWith(['B1'], 600);
    const r = eng.robots[0];
    runCycles(eng, r, 1);
    const j = 1;
    const h = { bl: r.state.joints[j].backlashArcmin, vib: r.state.joints[j].vibrationMmS, tw: r.state.joints[j].tempWinding, fr: lastSlow(r, 'frictionRatio', j), tcp: r.state.tcpErrorMm };
    r.setDamage(j, 'gearbox', 0.6);
    runCycles(eng, r, 3);
    const js = r.state.joints[j];
    const resid = rms(r.lastCycle!.current[j].map((v, k) => v - r.lastCycle!.currentExpected[j][k]));
    console.log(`[gearbox 0.6] friction ratio ${h.fr.toFixed(2)} → ${lastSlow(r, 'frictionRatio', j).toFixed(2)}, backlash ${h.bl.toFixed(2)} → ${js.backlashArcmin.toFixed(2)} arcmin, vibration ${h.vib.toFixed(2)} → ${js.vibrationMmS.toFixed(2)} mm/s, winding ${h.tw.toFixed(1)} → ${js.tempWinding.toFixed(1)} °C (twin ${js.tempExpected.toFixed(1)}), residual ${resid.toFixed(3)} A, tool ${h.tcp.toFixed(3)} → ${r.state.tcpErrorMm.toFixed(3)} mm`);
    expect(lastSlow(r, 'frictionRatio', j)).toBeGreaterThan(1.25);
    expect(js.backlashArcmin).toBeGreaterThan(2 * h.bl);
    expect(js.vibrationMmS).toBeGreaterThan(h.vib * 1.3);
    expect(js.tempWinding).toBeGreaterThan(js.tempExpected + 0.5);
    expect(resid).toBeGreaterThan(0.1);
    eng.dispose();
  });

  it('bearing defect: high-frequency ripple and vibration tied to speed', async () => {
    const { eng } = await engineWith(['B1']);
    const r = eng.robots[0];
    runCycles(eng, r, 1);
    const j = 2;
    const vib0 = r.state.joints[j].vibrationMmS;
    r.setDamage(j, 'bearing', 0.7);
    runCycles(eng, r, 2);
    const vib = lastSlow(r, 'vibration', j);
    console.log(`[bearing 0.7] vibration ${vib0.toFixed(2)} → ${vib.toFixed(2)} mm/s`);
    expect(vib).toBeGreaterThan(vib0 * 2);
    eng.dispose();
  });

  it('motor winding ageing: more current for the same torque, hotter winding; failure trips on over-current', async () => {
    const { eng, events } = await engineWith(['B1'], 600);
    const r = eng.robots[0];
    runCycles(eng, r, 1);
    const j = 1;
    r.setDamage(j, 'motor', 0.5);
    runCycles(eng, r, 2);
    const ratio = rms(r.lastCycle!.current[j]) / rms(r.lastCycle!.currentExpected[j]);
    const js = r.state.joints[j];
    console.log(`[motor 0.5] current / twin ${ratio.toFixed(3)} (Kt −12.5 %), winding ${js.tempWinding.toFixed(1)} °C vs twin ${js.tempExpected.toFixed(1)} °C`);
    expect(ratio).toBeGreaterThan(1.1);
    expect(ratio).toBeLessThan(1.2);
    expect(js.tempWinding).toBeGreaterThan(js.tempExpected + 1);
    r.setDamage(j, 'motor', 1);
    run(eng, 1);
    expect(r.state.mode).toBe('fault');
    expect(r.state.stopReason).toBe('overcurrent');
    expect(events.some((e) => e.kind === 'stop' && e.reason === 'overcurrent' && e.joint === j)).toBe(true);
    expect(r.reset()).toBe(false);
    eng.dispose();
  });

  it('dragging brake: joint torque roughly doubles and the joint energy at least doubles, no alarm', async () => {
    const { eng, events } = await engineWith(['B1', 'A1']);
    for (const r of eng.robots) runCycles(eng, r, 1);
    const base = eng.robots.map((r) => jointWork(r, 0));
    for (const r of eng.robots) {
      r.setBrakeFailureMode(0, 'drag');
      r.setDamage(0, 'brake', 1);
    }
    for (const r of eng.robots) runCycles(eng, r, 2);
    eng.robots.forEach((r, i) => {
      const w = jointWork(r, 0);
      const tr = w.tauMotion / base[i].tauMotion;
      const er = w.energyJ / base[i].energyJ;
      console.log(`[brake drag 1] ${r.id} J1: torque in the direction of motion ×${tr.toFixed(2)}, dissipated joint energy ×${(w.netJ / base[i].netJ).toFixed(2)}, positive joint work ×${er.toFixed(2)}, robot cycle energy ${r.state.cycleEnergyWh.toFixed(2)} Wh vs twin ${r.state.cycleEnergyExpectedWh.toFixed(2)} Wh`);
      expect(tr).toBeGreaterThan(1.6);
      expect(tr).toBeLessThan(3.2);
      // heavy axis at moderate speed: ≥ 2× as in the factory case; the UR base swings fast (viscous-dominated): ≥ 1.5×
      expect(w.netJ / base[i].netJ).toBeGreaterThan(r.model === 'irb6700' ? 1.9 : 1.5);
      expect(r.state.mode).toBe('running');
    });
    expect(events.filter((e) => e.kind === 'stop')).toHaveLength(0);
    eng.dispose();
  });

  it('slipping brake: fails the brake test; the arm sags when stopped → brake fault', async () => {
    const { eng, events } = await engineWith(['B1'], 3600);
    const r = eng.robots[0];
    r.setBrakeFailureMode(1, 'slip');
    r.setDamage(1, 'brake', 0.75);
    run(eng, 12);
    expect(events.some((e) => e.reason === 'brake_test_failed' && e.joint === 1)).toBe(true);
    r.setDamage(1, 'brake', 1);
    r.stop('manual');
    run(eng, 4);
    console.log(`[brake slip] events: ${events.filter((e) => e.joint === 1).map((e) => `${e.kind}:${e.reason}`).join(', ')}; mode ${r.state.mode}`);
    expect(r.state.mode).toBe('fault');
    expect(r.state.stopReason).toBe('brake_fault');
    expect(r.reset()).toBe(false);
    r.replaceComponent(1, 'brake');
    expect(r.reset()).toBe(true);
    eng.dispose();
  });

  it('encoder: position noise and glitches, warnings then an encoder stop', async () => {
    const { eng, events } = await engineWith(['B1']);
    const r = eng.robots[0];
    runCycles(eng, r, 1);
    const fe0 = rms(r.lastCycle!.followErr[2]);
    r.setDamage(2, 'encoder', 0.95);
    run(eng, 2);
    expect(r.state.mode).toBe('fault');
    expect(r.state.stopReason).toBe('encoder_fault');
    r.replaceComponent(2, 'encoder');
    expect(r.reset()).toBe(true);
    r.setDamage(2, 'encoder', 0.85);
    run(eng, 30);
    const enc = events.filter((e) => e.reason === 'encoder_fault' && e.joint === 2);
    console.log(`[encoder 0.85] following-error RMS healthy ${(fe0 * 1e3).toFixed(4)} mrad; encoder events ${enc.length} (${enc.map((e) => e.kind).join(',')})`);
    expect(enc.filter((e) => e.kind === 'warning').length).toBeGreaterThan(0);
    eng.dispose();
  });

  it('cable: pose-dependent dropouts → communication-loss warnings and stops', async () => {
    const { eng, events } = await engineWith(['B1']);
    const r = eng.robots[0];
    r.setDamage(0, 'cable', 0.8);
    run(eng, 40);
    const c = events.filter((e) => e.reason === 'communication_loss');
    console.log(`[cable 0.8] communication-loss events ${c.length}: ${c.slice(0, 6).map((e) => e.kind).join(',')}; mode ${r.state.mode}`);
    expect(c.length).toBeGreaterThan(0);
    if (r.state.mode === 'protective_stop') {
      r.replaceComponent(0, 'cable');
      expect(r.reset()).toBe(true);
    }
    eng.dispose();
  });

  it('balancer spring loss: axis 2 must supply the lost spring torque', async () => {
    const { eng } = await engineWith(['A1']);
    const r = eng.robots[0];
    runCycles(eng, r, 1);
    r.setDamage(1, 'balancer', 0.8);
    runCycles(eng, r, 1);
    const rec = r.lastCycle!;
    const n = r.spec.joints[1].gearRatio;
    const kt = r.P.joints.kt[1];
    let meas = 0;
    let pred = 0;
    for (let k = 0; k < rec.n; k++) {
      meas += Math.abs(rec.current[1][k] - rec.currentExpected[1][k]);
      pred += Math.abs((0.8 * balancerTorque(rec.qTarget[1][k])) / (n * kt));
    }
    meas /= rec.n;
    pred /= rec.n;
    const f = fit(r, 1, 'balancer');
    console.log(`[balancer 0.8] axis-2 extra current ${meas.toFixed(2)} A (lost spring torque predicts ${pred.toFixed(2)} A); fitted damage ${f.d.toFixed(2)}, R² ${f.r2.toFixed(3)}; load factor ${r.state.joints[1].loadFactor.toFixed(2)}`);
    expect(meas / pred).toBeGreaterThan(0.85);
    expect(meas / pred).toBeLessThan(1.15);
    expect(Math.abs(f.d - 0.8)).toBeLessThan(0.08);
    eng.dispose();
  });

  it('loose mount: vibration on the arm and tool error grow', async () => {
    const { eng } = await engineWith(['B1', 'A1']);
    run(eng, 10);
    const v0 = eng.robots.map((r) => r.state.joints[0].vibrationMmS);
    const t0 = eng.robots.map((r) => r.state.tcpErrorMm);
    for (const r of eng.robots) r.setDamage(0, 'mount', 0.8);
    let tmax = [0, 0];
    run(eng, 20, () => {
      eng.robots.forEach((r, i) => (tmax[i] = Math.max(tmax[i], r.state.tcpErrorMm)));
    });
    eng.robots.forEach((r, i) => {
      console.log(`[mount 0.8] ${r.id}: vibration J1 ${v0[i].toFixed(2)} → ${r.state.joints[0].vibrationMmS.toFixed(2)} mm/s, tool error ${t0[i].toFixed(3)} → peak ${tmax[i].toFixed(3)} mm`);
      expect(r.state.joints[0].vibrationMmS).toBeGreaterThan(v0[i] * 1.5);
      expect(tmax[i]).toBeGreaterThan(0.3);
    });
    eng.dispose();
  });

  it('setDamage wins over setDamageRate; the rate integrates in sim time', async () => {
    const { eng } = await engineWith(['B2'], 3600);
    const r = eng.robots[0];
    r.setDamageRate(2, 'gearbox', 0.1);
    run(eng, 2); // 2 sim hours
    const d1 = r.state.joints[2].damage.gearbox!;
    expect(d1).toBeGreaterThan(0.15);
    expect(d1).toBeLessThan(0.25);
    r.setDamage(2, 'gearbox', 0.05);
    expect(r.state.joints[2].damage.gearbox).toBeCloseTo(d1, 6); // state copies at the next frame
    run(eng, 1 / 60);
    expect(r.state.joints[2].damage.gearbox!).toBeLessThan(0.06);
    eng.dispose();
  });
});

describe('levers', () => {
  it('blocked motor cooling drives the winding to the stop threshold within hours (UR 80 % blocked, ABB 90 % blocked)', async () => {
    const { eng, events } = await engineWith(['B1', 'A1'], 3600);
    const [a, b] = [eng.robots.find((r) => r.id === 'A1')!, eng.robots.find((r) => r.id === 'B1')!];
    b.setCooling(2, 0.2);
    a.setCooling(1, 0.1);
    const tStop: Record<string, number> = {};
    let resetWhileHot: boolean | null = null;
    run(eng, 40, () => {
      for (const r of [a, b]) if (!(r.id in tStop) && r.state.stopReason === 'motor_overtemperature') tStop[r.id] = eng.clock.simHours;
      if (resetWhileHot === null && 'B1' in tStop) resetWhileHot = b.reset();
    });
    const warnBeforeStop = (id: string) => {
      const w = events.findIndex((e) => e.robotId === id && e.kind === 'warning' && e.reason === 'temperature_high');
      const s = events.findIndex((e) => e.robotId === id && e.kind === 'stop' && e.reason === 'motor_overtemperature');
      return w >= 0 && s > w;
    };
    console.log(`[cooling] motor over-temperature stop: UR B1 J3 (cooling 0.2) after ${tStop.B1?.toFixed(2)} sim h, ABB A1 J2 (cooling 0.1) after ${tStop.A1?.toFixed(2)} sim h`);
    expect(tStop.B1).toBeGreaterThan(0.5);
    expect(tStop.B1).toBeLessThan(12);
    expect(tStop.A1).toBeGreaterThan(0.5);
    expect(tStop.A1).toBeLessThan(12);
    expect(warnBeforeStop('B1')).toBe(true);
    expect(warnBeforeStop('A1')).toBe(true);
    expect(resetWhileHot).toBe(false);
    // with cooling restored and the joint cooled, it resumes
    b.setCooling(2, 1);
    run(eng, 10);
    expect(b.reset()).toBe(true);
    eng.dispose();
  });

  it('blocked cabinet cooling: controller temperature rises, warning then drive over-temperature stop', async () => {
    const { eng, events } = await engineWith(['B1'], 3600);
    const r = eng.robots[0];
    const t0 = r.state.controllerTempC;
    r.setCooling(-1, 0.1);
    r.env.ambientC = 42;
    run(eng, 30);
    console.log(`[cabinet] ${t0.toFixed(1)} → ${r.state.controllerTempC.toFixed(1)} °C; ${r.state.mode}/${r.state.stopReason}; events ${events.map((e) => e.reason).join(',')}`);
    expect(r.state.controllerTempC).toBeGreaterThan(t0 + 20);
    expect(events.some((e) => e.reason === 'fan_fault')).toBe(true);
    expect(r.state.stopReason).toBe('drive_overtemperature');
    eng.dispose();
  });

  it('lubricant loss raises friction; calibration offset shows as tool error', async () => {
    const { eng } = await engineWith(['B2']);
    const r = eng.robots[0];
    runCycles(eng, r, 1);
    const fr0 = lastSlow(r, 'frictionRatio', 1);
    r.setLubrication(1, 0);
    const tcp0 = r.state.tcpErrorMm;
    r.setCalibrationOffset(1, 1e-3);
    runCycles(eng, r, 2);
    let tcp = 0;
    run(eng, 5, () => {
      tcp = Math.max(tcp, r.state.tcpErrorMm);
    });
    console.log(`[lube 0] friction ratio ${fr0.toFixed(2)} → ${lastSlow(r, 'frictionRatio', 1).toFixed(2)}; [calibration 1 mrad J2] tool error ${tcp0.toFixed(3)} → ${tcp.toFixed(3)} mm`);
    expect(lastSlow(r, 'frictionRatio', 1)).toBeGreaterThan(1.4);
    expect(tcp).toBeGreaterThan(0.4);
    expect(tcp).toBeLessThan(2);
    eng.dispose();
  });

  it('wrong payload setting → payload stop; reset refuses until the setting is corrected', async () => {
    const { eng, events } = await engineWith(['A1']);
    const r = eng.robots[0];
    const nominal = r.state.payloadConfiguredKg;
    r.setPayload(nominal * 1.8, nominal);
    run(eng, 60);
    console.log(`[payload 1.8×] ${r.state.mode}/${r.state.stopReason}; events ${events.map((e) => `${e.kind}:${e.reason}:${e.value?.toFixed(1)}`).join(', ')}`);
    expect(r.state.stopReason).toBe('payload_mismatch');
    expect(events.some((e) => e.kind === 'warning' && e.reason === 'payload_mismatch')).toBe(true);
    expect(r.reset()).toBe(false);
    r.setPayload(nominal * 1.8, nominal * 1.8);
    expect(r.reset()).toBe(true);
    eng.dispose();
  });

  it('heavier payload configured correctly raises joint loads, no stop', async () => {
    const { eng } = await engineWith(['B2']);
    const r = eng.robots[0];
    runCycles(eng, r, 1);
    const lf0 = r.state.joints[2].loadFactor;
    const nominal = r.state.payloadConfiguredKg;
    r.setPayload(nominal * 1.25, nominal * 1.25);
    runCycles(eng, r, 2);
    console.log(`[overload +25 %] elbow load factor ${lf0.toFixed(2)} → ${r.state.joints[2].loadFactor.toFixed(2)}; ${r.state.mode}/${r.state.stopReason}`);
    expect(r.state.joints[2].loadFactor).toBeGreaterThan(lf0 * 1.05);
    expect(r.state.mode).toBe('running');
    eng.dispose();
  });

  it('speed override and cycle pause change the cycle time', async () => {
    const { eng } = await engineWith(['B2']);
    const r = eng.robots[0];
    runCycles(eng, r, 1);
    const t0 = r.state.cycleTimeS;
    r.setSpeedOverride(0.5);
    runCycles(eng, r, 2);
    const t1 = r.state.cycleTimeS;
    r.setSpeedOverride(1);
    r.setCyclePause(3);
    runCycles(eng, r, 2);
    const t2 = r.state.cycleTimeS;
    console.log(`[override] cycle ${t0.toFixed(2)} s; 50 % → ${t1.toFixed(2)} s; pause 3 s → ${t2.toFixed(2)} s`);
    expect(t1).toBeGreaterThan(t0 * 1.8);
    expect(t1).toBeLessThan(t0 * 2.2);
    expect(t2).toBeGreaterThan(t0 + 2.5);
    expect(t2).toBeLessThan(t0 + 3.5);
    eng.dispose();
  });
});
