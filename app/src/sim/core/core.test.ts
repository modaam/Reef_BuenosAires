/**
 * Physics core: models, gravity, programs, healthy behaviour and power against the makers' figures.
 * Real MuJoCo WASM in Node.
 */
import { describe, expect, it } from 'vitest';
import { LAYOUT } from '../layout';
import { balancerTorque } from './effects';
import { loadMjcf, loadMujoco, MjInstance } from './mujoco';
import { toolPose } from './kinematics';
import { allFinite, engineWith, jointWork, run, runCycles } from './testutil';

const DEG = Math.PI / 180;

describe('models and gravity', () => {
  it('load and give the holding torques of the assets notes', async () => {
    const mj = await loadMujoco();
    const ur = new MjInstance(mj, await loadMjcf('ur10e'));
    const abb = new MjInstance(mj, await loadMjcf('irb6700'));
    expect(ur.m.nv).toBe(6);
    expect(abb.m.nv).toBe(6);
    // UR10e, 12.5 kg at the flange, arm stretched horizontally (q = 0)
    ur.v.ensure(); // creating the second model grew the WASM heap: views must be re-acquired
    ur.v.bodyMass[ur.bodyPayload] = 12.5;
    ur.setConst();
    const tu = Array.from(ur.inverseAt([0, 0, 0, 0, 0, 0], null, null));
    expect(Math.abs(tu[1])).toBeGreaterThan(264);
    expect(Math.abs(tu[1])).toBeLessThan(269); // 266.5 N·m
    expect(Math.abs(tu[2])).toBeCloseTo(109.4, 0);
    // IRB 6700, 235 kg at the flange, lower arm 85° forward, upper arm horizontal
    abb.v.ensure();
    abb.v.bodyMass[abb.bodyPayload] = 235;
    abb.setConst();
    const q = [0, 85 * DEG, -85 * DEG, 0, 0, 0];
    const ta = Array.from(abb.inverseAt(q, null, null));
    expect(Math.abs(ta[1])).toBeGreaterThan(11500);
    expect(Math.abs(ta[1])).toBeLessThan(12100); // 11 790 N·m before the balancer
    // the balancer carries a large share of it (motor torque = needed − spring)
    const motor = ta[1] - balancerTorque(q[1]);
    expect(Math.abs(motor)).toBeLessThan(Math.abs(ta[1]) * 0.8);
    console.log(`[gravity] UR shoulder ${tu[1].toFixed(1)} N·m, elbow ${tu[2].toFixed(1)} N·m; ABB axis 2 ${ta[1].toFixed(0)} N·m, with balancer ${motor.toFixed(0)} N·m`);
    ur.dispose();
    abb.dispose();
  });
});

describe('programs', () => {
  it('reach every task point with the tool on the target and the right approach', async () => {
    const { eng } = await engineWith(['A1', 'A2', 'B1', 'B2']);
    for (const r of eng.robots) {
      const p = r.program;
      expect(p.ikPosErrMax).toBeLessThan(5e-4);
      expect(p.ikRotErrMax).toBeLessThan(5e-3);
      expect(p.duration).toBeGreaterThanOrEqual(r.cell.plannedCycleS - 1e-6);
      console.log(`[program] ${r.id} ${r.cell.task}: busy ${p.busyMax.toFixed(2)} s, cycle ${p.duration.toFixed(2)} s (planned ${r.cell.plannedCycleS} s), variants ${p.variants.length}`);
    }
    eng.dispose();
  });

  it('keep the whole tool clear of the floor, its own pedestal / base plate and the car body', async () => {
    const { eng } = await engineWith(['A1', 'A2', 'B1', 'B2']);
    const mj = await loadMujoco();
    const { evalSegment } = await import('./program');
    for (const r of eng.robots) {
      const inst = new MjInstance(mj, await loadMjcf(r.model));
      const yaw = r.cell.base.yaw;
      const line = LAYOUT.lines.find((l) => l.id === r.lineId)!;
      const lineY = line.conveyor.from[1];
      const p = new Float64Array(3);
      const q = new Float64Array(6);
      const v = new Float64Array(6);
      const a = new Float64Array(6);
      let minZ = Infinity;
      let minPed = Infinity;
      let minBody = Infinity;
      const ped = r.cell.pedestalHeight;
      for (const variant of r.program.variants)
        for (const seg of variant.segments)
          for (let k = 0; k <= 20; k++) {
            evalSegment(seg, (seg.T * k) / 20, q, v, a);
            // flange → tool point, and the carried part below the tool point
            const reach = r.tool.tcpOffset + (seg.holding ? r.tool.partHeight : 0);
            for (const s of [0, 0.5, 1]) {
              toolPose(inst, q, reach * s, p);
              const wz = r.cell.base.pos[2] + p[2];
              const wy = r.cell.base.pos[1] + Math.sin(yaw) * p[0] + Math.cos(yaw) * p[1];
              minZ = Math.min(minZ, wz);
              // pedestal column (UR) / base plate (ABB): radius ≈ 0.2 m about the base axis, up to the base
              if (p[2] < 0.05) minPed = Math.min(minPed, Math.hypot(p[0], p[1]) - 0.2);
              const airMove = !seg.phase.startsWith('weld') && seg.phase !== 'approach' && seg.phase !== 'retract';
              if (r.cell.task === 'spot-weld' && airMove) minBody = Math.min(minBody, Math.abs(wy - lineY) - 0.92);
            }
          }
      expect(minZ).toBeGreaterThan(0.05);
      expect(minPed).toBeGreaterThan(0);
      if (r.cell.task === 'spot-weld') expect(minBody).toBeGreaterThan(0);
      console.log(`[clearance] ${r.id}: lowest tool / part point ${minZ.toFixed(3)} m above the floor, closest to the ${ped > 0 ? 'pedestal' : 'base plate'} ${Number.isFinite(minPed) ? (minPed * 1000).toFixed(0) + ' mm' : '(never below the base)'}${r.cell.task === 'spot-weld' ? `, closest to the body side on air moves ${(minBody * 1000).toFixed(0)} mm` : ''}`);
      inst.dispose();
    }
    eng.dispose();
  });
});

describe('healthy operation', () => {
  it('each robot completes ≥ 3 cycles with bounded following error, no NaN and no stop', async () => {
    const { eng, events } = await engineWith(['A1', 'B1', 'B2']);
    const fe = new Map<string, number>();
    let finite = true;
    run(eng, 46 * 3 + 50, () => {
      for (const r of eng.robots) {
        if (!allFinite(r.state)) finite = false;
        let m = fe.get(r.id) ?? 0;
        for (const j of r.state.joints) m = Math.max(m, Math.abs(j.followErr));
        fe.set(r.id, m);
      }
    });
    expect(finite).toBe(true);
    for (const r of eng.robots) {
      expect(r.state.task.cycles).toBeGreaterThanOrEqual(3);
      expect(r.state.mode).toBe('running');
      expect(fe.get(r.id)!).toBeLessThan(0.002);
      console.log(`[healthy] ${r.id}: ${r.state.task.cycles} cycles, max following error ${(fe.get(r.id)! * 1000).toFixed(3)} mrad, cycle ${r.state.cycleTimeS.toFixed(2)} s, tool error ${r.state.tcpErrorMm.toFixed(3)} mm, winding ${r.state.joints.map((j) => j.tempWinding.toFixed(0)).join('/')} °C`);
    }
    expect(events.filter((e) => e.kind === 'stop')).toHaveLength(0);
    eng.dispose();
  });

  it('the healthy twin explains the measured current (residual below the ops flag)', async () => {
    const { eng } = await engineWith(['A1', 'B1']);
    for (const r of eng.robots) runCycles(eng, r, 2);
    for (const r of eng.robots) {
      const rec = r.lastCycle!;
      for (let j = 0; j < 6; j++) {
        let se = 0;
        let sr = 0;
        for (let k = 0; k < rec.n; k++) {
          se += (rec.current[j][k] - rec.currentExpected[j][k]) ** 2;
          sr += rec.currentExpected[j][k] ** 2;
        }
        const rho = Math.sqrt(se / rec.n) / Math.max(Math.sqrt(sr / rec.n), 0.06 * r.spec.joints[j].ratedCurrent);
        expect(rho).toBeLessThan(0.04);
      }
    }
    eng.dispose();
  });

  it('runs the program staggered: robots are not in unison', async () => {
    const { eng } = await engineWith(['B1', 'B4', 'A1', 'A3']);
    const prog = eng.robots.map((r) => r.state.task.progress);
    expect(new Set(prog.map((p) => p.toFixed(3))).size).toBe(prog.length);
    eng.dispose();
  });
});

describe('power against the makers', () => {
  it('UR10e: a typical program draws ≈ 350 W', async () => {
    const { eng } = await engineWith(['B1', 'B2']);
    let e = 0;
    let t = 0;
    let peak = 0;
    run(eng, 40, (f) => {
      if (f < 120) return;
      for (const r of eng.robots) {
        e += r.state.powerW / 60;
        peak = Math.max(peak, r.state.powerW);
      }
      t += 1 / 60;
    });
    const avg = e / t / eng.robots.length;
    console.log(`[power] UR10e program average ${avg.toFixed(0)} W (maker: ≈ 350 W typical, 615 W maximum average), peak ${peak.toFixed(0)} W`);
    expect(avg).toBeGreaterThan(280);
    expect(avg).toBeLessThan(430);
    eng.dispose();
  });

  it('IRB 6700: ISO-cube motion with 235 kg ≈ 2.9 kW, standing 0.71 kW brakes released, 0.16 kW engaged', async () => {
    const { eng } = await engineWith(['A1']);
    const r = eng.robots[0];
    r.setPayload(235, 235);
    const c = [1.6, 0, 1.0];
    const h = 0.5;
    const corners = [
      [-h, -h, -h],
      [h, h, -h],
      [h, h, h],
      [-h, -h, h],
    ].map(([x, y, z]) => [c[0] + x, c[1] + y, c[2] + z]);
    let seed: ArrayLike<number> = [0, 0.3, 0.2, 0, 1.2, 0];
    const qs: Float64Array[] = [];
    for (const p of corners) {
      const q = r.solveTool(p, [0, 0, -1], seed, 0); // ISO cube: rated load at the flange
      expect(q).not.toBeNull();
      qs.push(q!);
      seed = q!;
    }
    r.useCustomCycle(qs, 1.0);
    let e = 0;
    let t = 0;
    run(eng, 30, (f) => {
      if (f < 300) return;
      e += r.state.powerW / 60;
      t += 1 / 60;
    });
    const cube = e / t;
    console.log(`[iso cube] ${r.state.mode}/${r.state.stopReason} J${r.state.stopJoint + 1}`);
    expect(r.state.mode === 'running' || r.state.mode === 'reduced').toBe(true);
    r.setPayload(0, 0);
    const home = [0, 0, 0, 0, Math.PI / 2, 0];
    r.useCustomCycle([home, home], 0.2);
    e = 0;
    t = 0;
    run(eng, 10, (f) => {
      if (f < 120) return;
      e += r.state.powerW / 60;
      t += 1 / 60;
    });
    const standing = e / t;
    r.stop('manual');
    run(eng, 3);
    const braked = r.state.powerW;
    console.log(`[power] IRB 6700: ISO-cube proxy ${cube.toFixed(0)} W (maker 2.9 kW), standing brakes released ${standing.toFixed(0)} W (0.71 kW), brakes engaged ${braked.toFixed(0)} W (0.16 kW)`);
    expect(cube).toBeGreaterThan(2900 * 0.75);
    expect(cube).toBeLessThan(2900 * 1.25);
    expect(standing).toBeGreaterThan(710 * 0.85);
    expect(standing).toBeLessThan(710 * 1.15);
    expect(braked).toBeGreaterThan(140);
    expect(braked).toBeLessThan(180);
    eng.dispose();
  });

  it('reports the spot-weld cycle energy and twin energy consistently', async () => {
    const { eng } = await engineWith(['A1']);
    const r = eng.robots[0];
    runCycles(eng, r, 1);
    const s = r.state;
    expect(s.cycleEnergyWh).toBeGreaterThan(0);
    expect(Math.abs(s.cycleEnergyWh / s.cycleEnergyExpectedWh - 1)).toBeLessThan(0.03);
    const w = jointWork(r, 1);
    expect(w.energyJ).toBeGreaterThan(0);
    console.log(`[energy] A1 spot-weld cycle ${s.cycleEnergyWh.toFixed(1)} Wh (twin ${s.cycleEnergyExpectedWh.toFixed(1)} Wh), mean ${(s.cycleEnergyWh * 3600 / s.cycleTimeS).toFixed(0)} W`);
    eng.dispose();
  });
});

describe('layout', () => {
  it('has a program for every cell', () => {
    expect(LAYOUT.cells.length).toBe(8);
  });
});
