/**
 * Integration with the REAL operations layer (src/sim/ops): scenarios → physics causes → effects →
 * diagnosis findings → work order → repair → back to production. Read-only use of ops.
 */
import { describe, expect, it } from 'vitest';
import { createOps } from '../ops';
import { createCoreEngine } from './engine';

describe('core + ops', () => {
  it('scenarios produce findings on the right component; a work order restores the robot', async () => {
    const eng = await createCoreEngine({ timeScale: 1 });
    const ops = createOps(eng);
    const frame = () => {
      eng.step(1 / 60);
      ops.update(1 / 60);
    };
    for (let f = 0; f < 60 * 60; f++) frame(); // commissioning: healthy baselines (ABB cycle 46 s)
    const acts = [
      ops.activate('gearbox-wear', { robotId: 'A2', joint: 1 }, 45),
      ops.activate('bearing-defect', { robotId: 'A3', joint: 2 }, 50),
      ops.activate('winding-insulation', { robotId: 'B2', joint: 1 }, 50),
      ops.activate('brake-drag', { robotId: 'B1', joint: 0 }, 70),
      ops.activate('motor-cooling', { robotId: 'B3', joint: 1 }, 90),
      ops.activate('balancer-loss', { robotId: 'A4' }, 60),
      ops.activate('loose-bolts', { robotId: 'B4' }, 60),
      ops.activate('encoder-fault', { robotId: 'A1', joint: 3 }, 70),
    ];
    expect(acts.every(Boolean)).toBe(true);
    eng.setTimeScale(600);
    const t0 = performance.now();
    let frames = 0;
    for (let f = 0; f < 60 * 150; f++) {
      frame();
      frames++;
    }
    const msPerFrame = (performance.now() - t0) / frames;
    const show = () =>
      ops.findings.map((f) => `${f.robotId} J${f.joint + 1} ${f.component} ${f.stage} conf ${f.confidence.toFixed(2)} "${f.title}"`).join('\n  ');
    console.log(`[integration] sim ${eng.clock.simHours.toFixed(1)} h, core+ops ${msPerFrame.toFixed(3)} ms/frame\n  modes: ${eng.robots.map((r) => `${r.id}:${r.state.mode}${r.state.stopReason ? '/' + r.state.stopReason : ''}`).join(' ')}\n  findings:\n  ${show()}\n  events:\n  ${ops.events.slice(-12).map((e) => `${e.robotId ?? '-'} ${e.code ?? ''} ${e.title}`).join('\n  ')}`);
    const has = (robotId: string, comp: string) => ops.findings.some((f) => f.robotId === robotId && f.component === comp);
    const report = {
      gearbox: has('A2', 'gearbox'),
      bearing: has('A3', 'bearing'),
      motor: has('B2', 'motor'),
      brake: has('B1', 'brake'),
      cooling: has('B3', 'motor'),
      balancer: has('A4', 'balancer'),
      mount: has('B4', 'mount'),
      encoder: has('A1', 'encoder'),
    };
    console.log('[integration] found', JSON.stringify(report));
    for (const [k, v] of Object.entries(report)) expect(v, k).toBe(true);

    // repair the gearbox through a work order
    const f = ops.findings.find((x) => x.robotId === 'A2' && x.component === 'gearbox')!;
    const wo = ops.scheduleWorkOrder(f.id, 'now')!;
    expect(wo).toBeTruthy();
    const a2 = eng.getRobot('A2')!;
    let sawService = false;
    for (let i = 0; i < 60 * 120 && wo.status !== 'done'; i++) {
      frame();
      if (a2.state.mode === 'maintenance' && a2.state.task.phase === 'service') sawService = true;
    }
    for (let i = 0; i < 60 * 30; i++) frame();
    console.log(`[integration] work order ${wo.title}: ${wo.status}; A2 ${a2.state.mode}, gearbox damage ${a2.state.joints[1].damage.gearbox?.toFixed(3)}, finding open: ${has('A2', 'gearbox')}`);
    expect(sawService).toBe(true);
    expect(wo.status).toBe('done');
    expect(a2.state.joints[1].damage.gearbox!).toBeLessThan(0.01);
    expect(a2.state.mode === 'running' || a2.state.mode === 'reduced').toBe(true);
    eng.dispose();
  }, 300_000);
});
