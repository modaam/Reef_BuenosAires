/**
 * Independent check A: recursive Newton–Euler inverse dynamics written from the textbook algorithm
 * (Craig / Siciliano, world-frame form), reading the MJCF files directly (no MuJoCo code), compared
 * with MuJoCo WASM `mj_inverse` (qfrc_inverse) on random states, plus hand-calculated gravity torques.
 *
 * Run from /Users/mobzy/Reef/app:   node verification/rnea_check.ts
 * Output: console table + verification/results/rnea_check.json
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

type V3 = [number, number, number];
type M3 = number[]; // row-major 3x3

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = join(here, '..');

/* ───────────── small linear algebra ───────────── */
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scl = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mv = (R: M3, v: V3): V3 => [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]];
const mm = (A: M3, B: M3): M3 => {
  const C = new Array(9).fill(0);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) C[3 * i + j] += A[3 * i + k] * B[3 * k + j];
  return C;
};
const tr = (A: M3): M3 => [A[0], A[3], A[6], A[1], A[4], A[7], A[2], A[5], A[8]];
const I3: M3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
function quatMat(q: number[]): M3 {
  const n = Math.hypot(q[0], q[1], q[2], q[3]);
  const [w, x, y, z] = q.map((v) => v / n);
  return [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)];
}
/** Rodrigues rotation about a unit axis. */
function axisAngle(a: V3, th: number): M3 {
  const c = Math.cos(th), s = Math.sin(th), C = 1 - c;
  const [x, y, z] = a;
  return [c + x * x * C, x * y * C - z * s, x * z * C + y * s, y * x * C + z * s, c + y * y * C, y * z * C - x * s, z * x * C - y * s, z * y * C + x * s, c + z * z * C];
}

/* ───────────── MJCF parsing (only what these two files use) ───────────── */
interface Body {
  name: string;
  parent: number;
  pos: V3;
  R: M3; // body frame in parent frame at q = 0
  mass: number;
  com: V3; // in body frame
  I: M3; // about the CoM, body-frame axes
  joint: { axis: V3; lo: number; hi: number } | null;
}
const nums = (s: string | undefined, d: number[]) => (s ? s.trim().split(/\s+/).map(Number) : d);
const attr = (tag: string, k: string) => {
  const m = new RegExp(`\\s${k}="([^"]*)"`).exec(tag);
  return m ? m[1] : undefined;
};
function parseMjcf(xml: string): Body[] {
  const bodies: Body[] = [];
  const stack: number[] = [];
  const tagRe = /<(\/?)(body|inertial|joint)\b([^>]*?)(\/?)>/g;
  const src = xml.replace(/<!--[\s\S]*?-->/g, '');
  let m: RegExpExecArray | null;
  while ((m = tagRe.exec(src))) {
    const [, close, kind, rest] = m;
    if (kind === 'body' && close) {
      stack.pop();
      continue;
    }
    if (kind === 'body') {
      const b: Body = {
        name: attr(rest, 'name') ?? `b${bodies.length}`,
        parent: stack.length ? stack[stack.length - 1] : -1,
        pos: nums(attr(rest, 'pos'), [0, 0, 0]) as V3,
        R: attr(rest, 'quat') ? quatMat(nums(attr(rest, 'quat'), [1, 0, 0, 0])) : I3,
        mass: 0,
        com: [0, 0, 0],
        I: [0, 0, 0, 0, 0, 0, 0, 0, 0],
        joint: null,
      };
      bodies.push(b);
      if (!m[4]) stack.push(bodies.length - 1);
    } else if (!stack.length) {
      continue; // <default> joint settings, not a body's joint
    } else if (kind === 'inertial') {
      const b = bodies[stack[stack.length - 1]];
      b.mass = Number(attr(rest, 'mass'));
      b.com = nums(attr(rest, 'pos'), [0, 0, 0]) as V3;
      const f = nums(attr(rest, 'fullinertia'), [0, 0, 0, 0, 0, 0]); // ixx iyy izz ixy ixz iyz
      b.I = [f[0], f[3], f[4], f[3], f[1], f[5], f[4], f[5], f[2]];
    } else if (kind === 'joint') {
      const b = bodies[stack[stack.length - 1]];
      const ax = nums(attr(rest, 'axis'), [0, 0, 1]);
      const n = Math.hypot(ax[0], ax[1], ax[2]);
      const r = nums(attr(rest, 'range'), [-1e9, 1e9]);
      b.joint = { axis: [ax[0] / n, ax[1] / n, ax[2] / n], lo: r[0], hi: r[1] };
    }
  }
  return bodies;
}

/* ───────────── recursive Newton–Euler (world frame) ───────────── */
interface Kin {
  R: M3[];
  p: V3[];
  axis: (V3 | null)[];
}
function forwardKin(bodies: Body[], q: number[]): Kin {
  const R: M3[] = [];
  const p: V3[] = [];
  const axis: (V3 | null)[] = [];
  let k = 0;
  bodies.forEach((b, i) => {
    const Rp = b.parent >= 0 ? R[b.parent] : I3;
    const pp: V3 = b.parent >= 0 ? p[b.parent] : [0, 0, 0];
    let Rb = mm(Rp, b.R);
    p[i] = add(pp, mv(Rp, b.pos));
    if (b.joint) {
      axis[i] = mv(Rb, b.joint.axis);
      Rb = mm(Rb, axisAngle(b.joint.axis, q[k++]));
    } else axis[i] = null;
    R[i] = Rb;
  });
  return { R, p, axis };
}

/** Joint torques τ = M(q) q̈ + C(q, q̇) q̇ + g(q) (+ armature·q̈). gravity along −z. */
export function rnea(bodies: Body[], q: number[], qd: number[], qdd: number[], g = 9.81, armature?: number[]): number[] {
  const { R, p, axis } = forwardKin(bodies, q);
  const n = bodies.length;
  const w: V3[] = [], wd: V3[] = [], a: V3[] = [];
  const F: V3[] = [], N: V3[] = [], rc: V3[] = [];
  const jidx: number[] = [];
  let k = 0;
  for (let i = 0; i < n; i++) {
    const b = bodies[i];
    const par = b.parent;
    const w0: V3 = par >= 0 ? w[par] : [0, 0, 0];
    const wd0: V3 = par >= 0 ? wd[par] : [0, 0, 0];
    const a0: V3 = par >= 0 ? a[par] : [0, 0, g]; // base acceleration = −gravity
    const r: V3 = par >= 0 ? sub(p[i], p[par]) : p[i];
    // origin acceleration of body i (revolute joints sit at the body origin, so the origin moves with the parent)
    a[i] = add(a0, add(cross(wd0, r), cross(w0, cross(w0, r))));
    if (b.joint) {
      const z = axis[i]!;
      jidx[i] = k;
      w[i] = add(w0, scl(z, qd[k]));
      wd[i] = add(wd0, add(scl(z, qdd[k]), cross(w0, scl(z, qd[k]))));
      k++;
    } else {
      jidx[i] = -1;
      w[i] = w0;
      wd[i] = wd0;
    }
    rc[i] = mv(R[i], b.com);
    const ac = add(a[i], add(cross(wd[i], rc[i]), cross(w[i], cross(w[i], rc[i]))));
    const Iw = mm(mm(R[i], b.I), tr(R[i]));
    F[i] = scl(ac, b.mass);
    N[i] = add(mv(Iw, wd[i]), cross(w[i], mv(Iw, w[i])));
  }
  // backward pass: force f and moment n about each body origin, from the subtree
  const f: V3[] = F.map((x) => [...x] as V3);
  const nn: V3[] = bodies.map((_, i) => add(N[i], cross(rc[i], F[i])));
  const tau: number[] = new Array(k).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    if (jidx[i] >= 0) tau[jidx[i]] = dot(axis[i]!, nn[i]) + (armature ? armature[jidx[i]] * qdd[jidx[i]] : 0);
    const par = bodies[i].parent;
    if (par >= 0) {
      f[par] = add(f[par], f[i]);
      nn[par] = add(nn[par], add(nn[i], cross(sub(p[i], p[par]), f[i])));
    }
  }
  return tau;
}

/* ───────────── random states and the comparison ───────────── */
let seed = 12345;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const uni = (lo: number, hi: number) => lo + (hi - lo) * rnd();

interface Payload {
  kg: number;
  comZ: number; // along the payload body z (= tool z out of the flange)
  I: V3; // diagonal about the CoM, payload axes
}

async function main() {
  const mj: any = await (await import('@mujoco/mujoco')).default();
  const DEG = Math.PI / 180;
  const robots = [
    {
      id: 'ur10e',
      speed: [120, 120, 180, 180, 180, 180].map((x) => x * DEG),
      acc: [9, 9, 12, 16, 16, 16], // 2 × the planner's limits
      armature: [6.02, 6.02, 1.915, 0.612, 0.612, 0.612],
      payloads: [
        { kg: 0, comZ: 0, I: [0, 0, 0] },
        { kg: 5, comZ: 0.05, I: [0.01, 0.01, 0.01] },
        { kg: 12.5, comZ: 0.1, I: [0.05, 0.05, 0.03] },
      ] as Payload[],
    },
    {
      id: 'irb6700',
      speed: [100, 90, 90, 170, 120, 190].map((x) => x * DEG),
      acc: [5.2, 4.6, 5.2, 12, 12, 16],
      armature: [200, 220, 200, 120, 160, 100].map((N, j) => [49.3e-4, 49.3e-4, 49.3e-4, 10.74e-4, 10.74e-4, 7.5e-4][j] * N * N),
      payloads: [
        { kg: 0, comZ: 0, I: [0, 0, 0] },
        { kg: 120, comZ: 0.2, I: [3, 3, 2] },
        { kg: 235, comZ: 0.3, I: [15, 15, 10] },
      ] as Payload[],
    },
  ];
  const out: any = { states: 0, robots: {} };
  for (const rb of robots) {
    const xml = readFileSync(join(appRoot, 'public', 'mujoco', `${rb.id}.xml`), 'utf8');
    const bodies = parseMjcf(xml);
    const m = mj.MjModel.from_xml_string(xml);
    const d = new mj.MjData(m);
    const pb = mj.mj_name2id(m, mj.mjtObj.mjOBJ_BODY.value, 'payload');
    const pIdx = bodies.findIndex((b) => b.name === 'payload');
    const jointBodies = bodies.filter((b) => b.joint);
    const nj = jointBodies.length;
    const res: any = { perArmature: {} };
    for (const useArm of [false, true]) {
      for (let j = 0; j < nj; j++) m.dof_armature[j] = useArm ? rb.armature[j] : 0;
      const maxAbs = new Array(nj).fill(0);
      const sumSq = new Array(nj).fill(0);
      const tauSq = new Array(nj).fill(0);
      const tauMax = new Array(nj).fill(0);
      let nStates = 0;
      for (let s = 0; s < 60; s++) {
        const pl = rb.payloads[s % rb.payloads.length];
        // same payload in both: MuJoCo (body_mass / ipos / principal inertia, iquat = identity) and mine
        m.body_mass[pb] = Math.max(1e-3, pl.kg);
        m.body_ipos[3 * pb + 2] = pl.comZ;
        for (let k = 0; k < 3; k++) m.body_inertia[3 * pb + k] = Math.max(1e-7, pl.I[k]);
        mj.mj_setConst(m, d);
        bodies[pIdx].mass = Math.max(1e-3, pl.kg);
        bodies[pIdx].com = [0, 0, pl.comZ];
        bodies[pIdx].I = [Math.max(1e-7, pl.I[0]), 0, 0, 0, Math.max(1e-7, pl.I[1]), 0, 0, 0, Math.max(1e-7, pl.I[2])];
        const q = jointBodies.map((b) => uni(Math.max(b.joint!.lo, -2 * Math.PI), Math.min(b.joint!.hi, 2 * Math.PI)));
        const qd = rb.speed.map((v) => uni(-v, v));
        const qdd = rb.acc.map((v) => uni(-v, v));
        const qpos = d.qpos, qvel = d.qvel, qacc = d.qacc;
        for (let j = 0; j < nj; j++) {
          qpos[j] = q[j];
          qvel[j] = qd[j];
          qacc[j] = qdd[j];
        }
        mj.mj_inverse(m, d);
        const tm = Array.from(d.qfrc_inverse as Float64Array);
        const tr2 = rnea(bodies, q, qd, qdd, 9.81, useArm ? rb.armature : undefined);
        for (let j = 0; j < nj; j++) {
          const e = Math.abs(tm[j] - tr2[j]);
          maxAbs[j] = Math.max(maxAbs[j], e);
          sumSq[j] += e * e;
          tauSq[j] += tm[j] * tm[j];
          tauMax[j] = Math.max(tauMax[j], Math.abs(tm[j]));
        }
        nStates++;
      }
      out.states += nStates;
      res.perArmature[useArm ? 'appArmature' : 'noArmature'] = {
        states: nStates,
        maxAbsErrNm: maxAbs,
        rmsErrNm: sumSq.map((x) => Math.sqrt(x / nStates)),
        rmsTorqueNm: tauSq.map((x) => Math.sqrt(x / nStates)),
        maxTorqueNm: tauMax,
        maxRelErr: maxAbs.map((e, j) => e / Math.max(1e-9, tauMax[j])),
      };
    }

    // gravity hold at the stretched pose q = 0, rated payload at the flange (CoM on the flange), armature irrelevant
    const kg = rb.id === 'ur10e' ? 12.5 : 235;
    m.body_mass[pb] = kg;
    m.body_ipos[3 * pb + 2] = 0;
    for (let k = 0; k < 3; k++) m.body_inertia[3 * pb + k] = 1e-7;
    mj.mj_setConst(m, d);
    bodies[pIdx].mass = kg;
    bodies[pIdx].com = [0, 0, 0];
    bodies[pIdx].I = [1e-7, 0, 0, 0, 1e-7, 0, 0, 0, 1e-7];
    for (let j = 0; j < nj; j++) {
      d.qpos[j] = 0;
      d.qvel[j] = 0;
      d.qacc[j] = 0;
    }
    mj.mj_inverse(m, d);
    const gMj = Array.from(d.qfrc_inverse as Float64Array);
    const gMine = rnea(bodies, new Array(nj).fill(0), new Array(nj).fill(0), new Array(nj).fill(0));
    // hand calculation: τ = g · Σ m_i · x_i (horizontal lever of each CoM about the joint axis), CoM world positions at q = 0
    const { R, p } = forwardKin(bodies, new Array(nj).fill(0));
    const hand: any[] = [];
    const jointsToCheck = rb.id === 'ur10e' ? [1, 2] : [1, 2];
    for (const jj of jointsToCheck) {
      const jb = bodies.indexOf(jointBodies[jj]);
      const origin = p[jb];
      const ax = mv(R[jb], jointBodies[jj].joint!.axis);
      // descendants of jb (including welded bodies)
      const desc = bodies.map((_, i) => i).filter((i) => {
        let c = i;
        while (c >= 0) {
          if (c === jb) return true;
          c = bodies[c].parent;
        }
        return false;
      });
      const terms = desc
        .filter((i) => bodies[i].mass > 0.01)
        .map((i) => {
          const c = add(p[i], mv(R[i], bodies[i].com));
          const r = sub(c, origin);
          // gravity torque about the axis: (r × (0,0,−m g))·axis = lever × m g ; lever = (r × (0,0,−1))·axis
          const lever = dot(cross(r, [0, 0, -1]), ax);
          return { body: bodies[i].name, m: bodies[i].mass, leverM: lever, mTimesLever: bodies[i].mass * lever };
        });
      const sum = terms.reduce((s, t) => s + t.mTimesLever, 0);
      hand.push({
        joint: jj + 1,
        terms: terms.map((t) => `${t.body}: ${t.m.toFixed(3)} kg × ${t.leverM.toFixed(5)} m = ${t.mTimesLever.toFixed(4)} kg·m`),
        sumKgM: sum,
        handTorqueNm: -9.81 * sum, // torque the joint must supply = −gravity torque
        mujocoNm: gMj[jj],
        mineNm: gMine[jj],
      });
    }
    res.gravityHoldQ0 = { payloadKg: kg, hand };
    out.robots[rb.id] = res;
    d.delete();
    m.delete();
  }
  mkdirSync(join(here, 'results'), { recursive: true });
  writeFileSync(join(here, 'results', 'rnea_check.json'), JSON.stringify(out, null, 2));

  const f = (a: number[], dgt = 3) => a.map((x) => x.toExponential(dgt > 2 ? 2 : dgt)).join('  ');
  for (const [id, r] of Object.entries<any>(out.robots)) {
    console.log(`\n=== ${id} ===`);
    for (const [k, v] of Object.entries<any>(r.perArmature)) {
      console.log(`[${k}] ${v.states} random states (q in joint range, |q̇| ≤ max speed, |q̈| ≤ 2× planner accel, 3 payloads)`);
      console.log(`  max |τ_mujoco − τ_mine| N·m : ${f(v.maxAbsErrNm)}`);
      console.log(`  rms error N·m               : ${f(v.rmsErrNm)}`);
      console.log(`  max |τ| N·m                 : ${v.maxTorqueNm.map((x: number) => x.toFixed(1)).join('  ')}`);
      console.log(`  max error / max |τ|         : ${f(v.maxRelErr)}`);
    }
    console.log(`  gravity hold at q = 0, ${r.gravityHoldQ0.payloadKg} kg at the flange:`);
    for (const h of r.gravityHoldQ0.hand) {
      console.log(`   joint ${h.joint}: 9.81 × Σ m·lever = 9.81 × ${h.sumKgM.toFixed(4)} kg·m → hand ${h.handTorqueNm.toFixed(2)} N·m | mine ${h.mineNm.toFixed(2)} | MuJoCo ${h.mujocoNm.toFixed(2)}`);
      for (const t of h.terms) console.log(`      ${t}`);
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
