import { describe, expect, it } from 'vitest';
import type { ControllerEvent, Ops } from '../contract';
import { resolveCode } from './codes';
import { FindingStore, nextStage } from './findings';
import { createOps } from './index';
import { createFakeEngine, run, type FakeEngine } from './testkit';

const FORBIDDEN = /simulated|mock|demo|illustrative|assumption/i;

function setup(ids?: string[]): { engine: FakeEngine; ops: Ops } {
  const engine = createFakeEngine({ ids, timeScale: 60, cycleS: 4 });
  const ops = createOps(engine);
  run(engine, ops, 4); // healthy warm-up: learn baselines
  return { engine, ops };
}

function checkText(ops: Ops) {
  for (const f of ops.findings) {
    for (const t of [f.title, f.diagnosis, f.action, ...f.evidence.map((e) => `${e.label} ${e.value} ${e.expected ?? ''}`)]) {
      expect(t).not.toMatch(FORBIDDEN);
    }
    expect(f.diagnosis[0]).toBe(f.diagnosis[0].toUpperCase());
  }
}

describe('diagnosis', () => {
  it('raises no findings on a healthy plant', () => {
    const { engine, ops } = setup();
    run(engine, ops, 90);
    expect(ops.findings).toEqual([]);
    for (const r of engine.robots) expect(ops.robotHealth(r.id)).toBe(1);
  });

  it('tolerates a twin with a small structural mismatch on a healthy plant', () => {
    const engine = createFakeEngine({ ids: ['A1', 'B1'], timeScale: 60, cycleS: 4 });
    for (const r of engine.robots) r.mismatch = 0.07;
    const ops = createOps(engine);
    run(engine, ops, 120);
    expect(ops.findings).toEqual([]);
  });

  it('finds gearbox wear on the right joint by matching the twin’s synthetic waveform', () => {
    const { engine, ops } = setup(['A2', 'B3']);
    ops.activate('gearbox-wear', { robotId: 'A2', joint: 1 }, 50);
    run(engine, ops, 30);
    const f = ops.findings.find((x) => x.robotId === 'A2' && x.component === 'gearbox');
    expect(f).toBeTruthy();
    expect(f!.joint).toBe(1);
    expect(f!.title).toBe('Axis 2 · Gearbox');
    expect(f!.confidence).toBeGreaterThan(0.8);
    expect(f!.indicator.value).toBeGreaterThan(0.35);
    expect(f!.indicator.value).toBeLessThan(0.65);
    expect(f!.stage).toBe('degrading');
    expect(f!.evidence.some((e) => e.label === 'Motor current')).toBe(true);
    expect(f!.evidence.some((e) => e.label === 'Backlash')).toBe(true);
    // No other component is blamed, and the healthy robot stays clean.
    expect(ops.findings.filter((x) => x.robotId === 'A2' && x.component !== 'gearbox' && x.component !== 'process')).toEqual([]);
    expect(ops.findings.filter((x) => x.robotId === 'B3')).toEqual([]);
    const wave = ops.evidenceWaveform(f!.id)!;
    expect(wave.measured.length).toBe(wave.synthetic.length);
    expect(wave.healthy.length).toBe(wave.measured.length);
    // Health shown to the user comes from the estimate.
    expect(ops.componentHealth('A2', 1, 'gearbox')).toBeCloseTo(f!.indicator.value, 1);
    expect(ops.jointHealth('A2', 0)).toBe(1);
    checkText(ops);
  });

  it('still finds faults that were present from the very first second (no healthy baseline learned)', () => {
    const engine = createFakeEngine({ ids: ['A2', 'A3'], timeScale: 60, cycleS: 4 });
    const ops = createOps(engine);
    ops.activate('gearbox-wear', { robotId: 'A2', joint: 1 }, 50);
    ops.activate('motor-cooling', { robotId: 'A3', joint: 0 }, 70);
    run(engine, ops, 30);
    expect(ops.findings.find((f) => f.robotId === 'A2')?.component).toBe('gearbox');
    expect(ops.findings.find((f) => f.robotId === 'A3')?.title).toBe('Axis 1 · Motor cooling');
    expect(ops.findings.filter((f) => f.component === 'balancer' || f.component === 'mount')).toEqual([]);
  });

  it('finds a bearing defect', () => {
    const { engine, ops } = setup(['A3']);
    ops.activate('bearing-defect', { robotId: 'A3', joint: 2 }, 50);
    run(engine, ops, 30);
    const f = ops.findings.find((x) => x.component === 'bearing');
    expect(f).toBeTruthy();
    expect(f!.joint).toBe(2);
    expect(f!.confidence).toBeGreaterThan(0.8);
    expect(ops.findings.some((x) => x.component === 'gearbox')).toBe(false);
    expect(f!.action).toMatch(/axis 3 motor/i);
  });

  it('finds blocked motor cooling from winding temperature against the twin', () => {
    const { engine, ops } = setup(['B2']);
    ops.activate('motor-cooling', { robotId: 'B2', joint: 1 }, 70);
    run(engine, ops, 10);
    const f = ops.findings.find((x) => x.component === 'motor');
    expect(f).toBeTruthy();
    expect(f!.joint).toBe(1);
    expect(f!.title).toBe('Shoulder · Motor cooling');
    expect(f!.diagnosis).toMatch(/hotter than the twin/);
    const temp = f!.evidence.find((e) => e.label === 'Winding temperature')!;
    expect(temp.value).toMatch(/°C/);
    expect(temp.expected).toMatch(/°C/);
    expect(ops.findings.some((x) => x.component === 'gearbox' || x.component === 'bearing')).toBe(false);
  });

  it('separates a brake that drags and an encoder fault by their waveforms', () => {
    const { engine, ops } = setup(['A1']);
    ops.activate('brake-drag', { robotId: 'A1', joint: 4 }, 50);
    ops.activate('encoder-fault', { robotId: 'A1', joint: 3 }, 60);
    run(engine, ops, 30);
    expect(ops.findings.find((x) => x.component === 'brake')?.joint).toBe(4);
    expect(ops.findings.find((x) => x.component === 'encoder')?.joint).toBe(3);
  });

  it('raises supply, room and payload findings from measured values', () => {
    const { engine, ops } = setup();
    ops.activate('under-voltage', { lineId: 'A' }, 80);
    ops.activate('hot-room', {}, 44);
    ops.activate('payload-setting', { robotId: 'B3' }, 60);
    run(engine, ops, 5);
    const sup = ops.findings.find((f) => f.component === 'supply');
    expect(sup?.title).toBe('Supply voltage · Line A');
    expect(sup?.stage === 'critical' || sup?.stage === 'failed').toBe(true);
    expect(sup?.codes.some((c) => c.code === '34402')).toBe(true);
    expect(ops.findings.some((f) => f.title === 'Room temperature · Line B')).toBe(true);
    expect(ops.findings.some((f) => f.robotId === 'B3' && f.title === 'Payload')).toBe(true);
    // Line B's UR10e accept 90–264 V: no supply finding beyond watch there.
    const supB = ops.findings.find((f) => f.title === 'Supply voltage · Line B');
    expect(supB).toBeUndefined();
    checkText(ops);
  });

  it('closes findings when the cause is gone, with an ok event', () => {
    const { engine, ops } = setup(['B1']);
    const a = ops.activate('gearbox-wear', { robotId: 'B1', joint: 2 }, 50)!;
    run(engine, ops, 20);
    expect(ops.findings.length).toBeGreaterThan(0);
    ops.deactivate(a.id);
    run(engine, ops, 25);
    expect(ops.findings).toEqual([]);
    expect(ops.events.some((e) => e.severity === 'ok' && /back to normal/.test(e.title))).toBe(true);
  });

  it('marks a seized joint as failed from the controller', () => {
    const { engine, ops } = setup(['A4']);
    ops.activate('seized-joint', { robotId: 'A4', joint: 1 });
    run(engine, ops, 2);
    const f = ops.findings.find((x) => x.component === 'gearbox');
    expect(f?.stage).toBe('failed');
    expect(f?.codes[0]?.code).toBe('50056');
    expect(f?.rulHours).toBeNull();
  });

  it('gives a remaining-life window and a trend projection while wear grows', () => {
    const engine = createFakeEngine({ ids: ['A2'], timeScale: 3600, cycleS: 4 });
    const ops = createOps(engine);
    run(engine, ops, 4);
    const a = ops.activate('gearbox-wear', { robotId: 'A2', joint: 1 }, 30)!;
    run(engine, ops, 120);
    const f = ops.findings.find((x) => x.component === 'gearbox')!;
    expect(f).toBeTruthy();
    expect(f.rulHours).not.toBeNull();
    expect(f.rulHours!.low).toBeGreaterThan(0);
    expect(f.rulHours!.high).toBeGreaterThanOrEqual(f.rulHours!.low);
    // Health follows the hidden wear, and the window brackets the true time to the failure threshold.
    expect(f.indicator.value).toBeCloseTo(1 - a.level, 1);
    const k = Math.log((1 + 2 * 0.75) / (1 + 2 * 0.25)) / 2 / (3 * 168);
    const tTrue = Math.log((1 + 2 * 0.9) / (1 + 2 * a.level)) / 2 / k;
    expect(f.rulHours!.low).toBeLessThan(tTrue * 1.15);
    expect(f.rulHours!.high).toBeGreaterThan(tTrue * 0.85);
    const tr = ops.indicatorTrend(f.id)!;
    expect(tr.t.length).toBeGreaterThan(3);
    expect(tr.projection?.v[1]).toBeCloseTo(f.indicator.failure, 5);
    for (let i = 1; i < tr.t.length; i++) expect(tr.t[i]).toBeGreaterThanOrEqual(tr.t[i - 1]);
  });
});

describe('stage hysteresis', () => {
  it('escalates at once and steps down only past the band', () => {
    expect(nextStage('watch', 0.64)).toBe('degrading');
    expect(nextStage('degrading', 0.67)).toBe('degrading');
    expect(nextStage('degrading', 0.69)).toBe('degrading');
    expect(nextStage('degrading', 0.71)).toBe('watch');
    expect(nextStage('watch', 0.3)).toBe('critical');
    expect(nextStage('critical', 0.39)).toBe('critical');
    expect(nextStage('critical', 0.41)).toBe('degrading');
    expect(nextStage('failed', 0.12)).toBe('failed');
    expect(nextStage('failed', 0.8)).toBe('watch');
  });

  it('does not flicker on a noisy indicator near a threshold', () => {
    const store = new FindingStore();
    const robot = createFakeEngine({ ids: ['A1'] }).robots[0];
    const rec = store.open({ key: 'k', kind: 'gearbox', robot, joint: 1, lineId: null, title: 't', diagnosis: 'd', action: 'a', health: 0.8, confidence: 0.9, simHours: 0 });
    let changes = 0;
    for (let i = 0; i < 200; i++) {
      const h = 0.65 + 0.025 * Math.sin(i * 1.7);
      if (store.setHealth(rec, h, i * 0.1)) changes++;
    }
    expect(changes).toBeLessThanOrEqual(1);
    expect(rec.f.stage).toBe('degrading');
  });
});

describe('maker codes', () => {
  const ev = (reason: ControllerEvent['reason'], kind: ControllerEvent['kind'], joint = -1, value?: number, limit?: number): ControllerEvent => ({ simHours: 0, realS: 0, robotId: 'x', kind, reason, joint, value, limit });
  it('maps Universal Robots events', () => {
    expect(resolveCode('ur', ev('following_error', 'stop', 2))).toMatchObject({ code: 'C153A2', text: 'Position deviates from path' });
    expect(resolveCode('ur', ev('collision', 'stop', 1))?.code).toBe('C157A1');
    expect(resolveCode('ur', ev('too_many_stops', 'stop', 2))?.code).toBe('C163A2');
    expect(resolveCode('ur', ev('payload_mismatch', 'stop'))?.code).toBe('C162');
    expect(resolveCode('ur', ev('overload', 'stop'))?.code).toBe('C155');
    expect(resolveCode('ur', ev('motor_overtemperature', 'stop', 1, 86, 85))).toMatchObject({ code: 'C261A4', text: 'Temperature is too high (86.0 degrees Celsius)' });
    expect(resolveCode('ur', ev('ambient_out_of_range', 'stop', -1, -2, 0))?.code).toBe('C261A5');
    expect(resolveCode('ur', ev('undervoltage', 'stop'))?.code).toBe('C740A33');
    expect(resolveCode('ur', ev('voltage_low', 'warning'))?.code).toBe('C192A25');
    expect(resolveCode('ur', ev('overvoltage', 'stop'))?.code).toBe('C740A34');
    expect(resolveCode('ur', ev('encoder_fault', 'warning', 3))?.code).toBe('C74');
    expect(resolveCode('ur', ev('encoder_fault', 'stop', 3))?.code).toBe('C75');
    expect(resolveCode('ur', ev('communication_loss', 'stop', 3))?.code).toBe('C4A15');
    expect(resolveCode('ur', ev('brake_fault', 'stop', 1))?.code).toBe('C350A3');
    expect(resolveCode('ur', ev('drive_overtemperature', 'warning'))?.code).toBe('C742A1');
    expect(resolveCode('ur', ev('fan_fault', 'warning'))?.code).toBe('C274A1');
    expect(resolveCode('ur', ev('resumed', 'resume'))).toBeNull();
  });

  it('maps ABB IRC5 events', () => {
    expect(resolveCode('abb', ev('voltage_low', 'warning'))?.code).toBe('34401');
    expect(resolveCode('abb', ev('undervoltage', 'stop'))?.code).toBe('34402');
    expect(resolveCode('abb', ev('voltage_high', 'warning'))?.code).toBe('34405');
    expect(resolveCode('abb', ev('overvoltage', 'stop', -1, 800, 790))?.code).toBe('34400');
    expect(resolveCode('abb', ev('overvoltage', 'stop', -1, 860, 790))?.code).toBe('34404');
    expect(resolveCode('abb', ev('phase_loss', 'stop'))).toMatchObject({ code: '34251', text: 'Incoming mains phase missing' });
    expect(resolveCode('abb', ev('motor_overtemperature', 'stop', 0))?.code).toBe('20252');
    expect(resolveCode('abb', ev('drive_overtemperature', 'warning'))?.code).toBe('34307');
    expect(resolveCode('abb', ev('drive_overtemperature', 'stop', -1, 80, 75))?.code).toBe('34306');
    expect(resolveCode('abb', ev('drive_overtemperature', 'stop', -1, 90, 75))?.code).toBe('34308');
    expect(resolveCode('abb', ev('following_error', 'stop', 1))?.code).toBe('50204');
    expect(resolveCode('abb', ev('overload', 'stop', 1))?.code).toBe('50055');
    expect(resolveCode('abb', ev('collision', 'stop', 1))?.code).toBe('50056');
    expect(resolveCode('abb', ev('encoder_fault', 'stop', 1))?.code).toBe('38101');
    expect(resolveCode('abb', ev('communication_loss', 'stop', 1))?.code).toBe('38103');
    expect(resolveCode('abb', ev('brake_test_failed', 'warning', 1))?.code).toBe('37230');
    expect(resolveCode('abb', ev('brake_test_failed', 'stop', 1))?.code).toBe('37231');
    expect(resolveCode('abb', ev('brake_fault', 'stop', 1))?.code).toBe('37101');
    expect(resolveCode('abb', ev('overcurrent', 'warning', 1))?.code).toBe('34303');
    expect(resolveCode('abb', ev('overcurrent', 'stop', 1))?.code).toBe('34203');
    expect(resolveCode('abb', ev('power_loss', 'stop'))?.code).toBe('34252');
  });

  it('writes readable plant events with the code, value and limit, and caps the log', () => {
    const { engine, ops } = setup(['A1', 'B1']);
    engine.emit({ simHours: 1, realS: 1, robotId: 'A1', kind: 'stop', reason: 'following_error', joint: 2, value: 4.2, limit: 3, unit: 'mrad' });
    engine.emit({ simHours: 1, realS: 1, robotId: 'B1', kind: 'warning', reason: 'temperature_high', joint: 1, value: 81, limit: 80, unit: '°C' });
    ops.update(0.01);
    const a = ops.events.find((e) => e.code === '50204')!;
    expect(a.title).toBe('A1 · Motion supervision');
    expect(a.detail).toBe('Axis 3: 4.20 mrad, limit 3.00 mrad. Robot stopped.');
    expect(a.severity).toBe('alarm');
    const b = ops.events.find((e) => e.code === 'C261A4')!;
    expect(b.severity).toBe('warning');
    for (let i = 0; i < 400; i++) engine.emit({ simHours: 1, realS: 1, robotId: 'A1', kind: 'warning', reason: 'position_deviation', joint: i % 6, value: i });
    for (let i = 0; i < 400; i++) {
      engine.clock.realS += 11;
      engine.emit({ simHours: 1, realS: 1, robotId: 'A1', kind: 'warning', reason: 'position_deviation', joint: 0 });
      ops.update(0.01);
    }
    expect(ops.events.length).toBeLessThanOrEqual(300);
  });
});
