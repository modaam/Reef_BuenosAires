/** Maintenance hand-overs at any moment and any time scale: back to running, no stop, no jump in the command. */
import { describe, expect, it } from 'vitest';
import type { ControllerEvent } from '../contract';
import { START_HOURS } from '../robots/params';
import { createCoreEngine } from './engine';
import { run } from './testutil';

describe('maintenance transitions', () => {
  for (const scale of [1, 3600, 86400])
    for (const tEnd of [0.5, 2, 10])
      it(`begin, repair, end after ${tEnd} s at ${scale}× (UR and ABB): running, no stop, no jump`, async () => {
        const eng = await createCoreEngine({ robots: ['A2', 'B2'], timeScale: scale });
        const events: ControllerEvent[] = [];
        eng.onEvent((e) => events.push(e));
        run(eng, 3);
        for (const r of eng.robots) r.setDamage(2, 'gearbox', 0.4);
        run(eng, 1);
        const prev = eng.robots.map((r) => r.state.joints.map((j) => j.qTarget));
        let maxJump = 0;
        const track = () =>
          eng.robots.forEach((r, i) =>
            r.state.joints.forEach((j, k) => {
              maxJump = Math.max(maxJump, Math.abs(j.qTarget - prev[i][k]) / r.geometry.jointLimits[k].maxSpeed);
              prev[i][k] = j.qTarget;
            }),
          );
        for (const r of eng.robots) r.beginMaintenance();
        run(eng, tEnd, track);
        for (const r of eng.robots) {
          r.replaceComponent(2, 'gearbox');
          r.endMaintenance();
          r.endMaintenance(); // twice: idempotent
        }
        run(eng, 45, () => {
          track();
          return eng.robots.every((r) => r.state.mode === 'running' && !['return', 'service'].includes(r.state.task.phase));
        });
        run(eng, 3, track);
        for (const r of eng.robots) {
          expect(r.state.mode === 'running' || r.state.mode === 'reduced').toBe(true);
          expect(['return', 'service']).not.toContain(r.state.task.phase);
        }
        expect(events.filter((e) => e.kind === 'stop').map((e) => `${e.robotId}:${e.reason}`)).toEqual([]);
        // commanded position never moves faster than 1.6 × the joint's max speed between frames
        expect(maxJump).toBeLessThan((1.6 * 1) / 60);
        eng.dispose();
      }, 60_000);

  it('a stop during the return is an ordinary protective stop that reset() recovers; during travel it stays in maintenance', async () => {
    const eng = await createCoreEngine({ robots: ['B2'] });
    const r = eng.robots[0];
    run(eng, 2);
    r.beginMaintenance();
    run(eng, 1.5);
    r.triggerCollision(60); // while travelling to the service pose
    run(eng, 2);
    expect(r.state.mode).toBe('maintenance');
    r.endMaintenance();
    run(eng, 1.5);
    r.triggerCollision(60); // on the way back
    run(eng, 1);
    expect(r.state.mode).toBe('protective_stop');
    expect(r.state.stopReason).toBe('collision');
    expect(r.reset()).toBe(true);
    run(eng, 25, () => r.state.mode === 'running' && r.state.task.phase !== 'return');
    expect(r.state.mode).toBe('running');
    eng.dispose();
  });

  it('healthy fleet robots start below 75 % gearbox life used, consistent with their age', async () => {
    const eng = await createCoreEngine();
    for (const r of eng.robots) {
      const used = Math.max(...r.state.joints.map((j) => j.gearLifeUsed));
      expect(used).toBeLessThan(0.75);
      expect(r.state.operatingHours).toBeLessThanOrEqual(START_HOURS[r.id]);
    }
    eng.dispose();
  });
});
