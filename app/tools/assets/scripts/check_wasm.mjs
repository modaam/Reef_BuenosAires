// End-to-end check in the app's own runtime libraries:
//  * @mujoco/mujoco 4.1.0 (WASM, same version the app pins) loads public/mujoco/<model>.xml, steps, runs mj_inverse;
//  * a three.js Object3D hierarchy is built from src/sim/robots/<model>.geometry.json exactly as the contract says
//    (pos/quat, then rotation about `axis` by the joint angle) and compared with MuJoCo xpos/xquat.
// usage: node scripts/check_wasm.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import loadMujoco from '@mujoco/mujoco';

const TOOLS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP = path.resolve(TOOLS, '..', '..');
const mujoco = await loadMujoco();
const out = {};

let seed = 7;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);

for (const model of ['ur10e', 'irb6700']) {
  const g = JSON.parse(fs.readFileSync(path.join(APP, 'src/sim/robots', `${model}.geometry.json`), 'utf8'));
  const xml = fs.readFileSync(path.join(APP, 'public', g.mjcf), 'utf8');
  const m = mujoco.MjModel.from_xml_string(xml);
  const d = new mujoco.MjData(m);

  // three.js hierarchy from the JSON
  const root = new THREE.Group();
  const moving = {};
  for (const L of g.links) {
    const fixed = new THREE.Object3D();
    fixed.position.fromArray(L.pos);
    fixed.quaternion.set(L.quat[1], L.quat[2], L.quat[3], L.quat[0]);
    const mv = new THREE.Object3D();
    fixed.add(mv);
    (L.parent ? moving[L.parent] : root).add(fixed);
    moving[L.name] = mv;
  }
  const bodyId = {};
  for (const L of g.links) bodyId[L.name] = m.body(L.name).id;

  let maxDp = 0, maxDr = 0, n = 0;
  const tmpP = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3();
  for (let k = 0; k < 300; k++) {
    const q = g.jointLimits.map((l) => l.lower + rand() * (l.upper - l.lower));
    for (const L of g.links) if (L.joint) moving[L.name].quaternion.setFromAxisAngle(new THREE.Vector3(...L.joint.axis).normalize(), q[L.joint.index]);
    root.updateMatrixWorld(true);
    for (let i = 0; i < 6; i++) d.qpos[i] = q[i];
    mujoco.mj_kinematics(m, d);
    const xpos = d.xpos, xquat = d.xquat;
    for (const L of g.links) {
      if (L.aim) continue;   // aimed links are welded in MuJoCo; checked by check.py at q = 0
      const b = bodyId[L.name];
      moving[L.name].matrixWorld.decompose(tmpP, tmpQ, tmpS);
      const dp = Math.hypot(tmpP.x - xpos[3 * b], tmpP.y - xpos[3 * b + 1], tmpP.z - xpos[3 * b + 2]);
      const mq = new THREE.Quaternion(xquat[4 * b + 1], xquat[4 * b + 2], xquat[4 * b + 3], xquat[4 * b]);
      const dr = tmpQ.angleTo(mq);
      maxDp = Math.max(maxDp, dp); maxDr = Math.max(maxDr, dr); n++;
    }
  }

  // passive stepping from home for 2 s
  for (let i = 0; i < 6; i++) { d.qpos[i] = g.home[i]; d.qvel[i] = 0; }
  for (let s = 0; s < 1000; s++) mujoco.mj_step(m, d);
  const finite = Array.from(d.qpos).every(Number.isFinite) && Array.from(d.qvel).every(Number.isFinite);

  // gravity holding torque at the zero pose with the rated payload (body_mass write + mj_setConst)
  const payload = model === 'ur10e' ? 12.5 : 235.0;
  const pb = bodyId.payload;
  m.body_mass[pb] = payload;
  mujoco.mj_setConst(m, d);
  for (let i = 0; i < 6; i++) { d.qpos[i] = 0; d.qvel[i] = 0; d.qacc[i] = 0; }
  mujoco.mj_inverse(m, d);
  const tau = Array.from(d.qfrc_inverse).map((x) => +x.toFixed(1));
  let massSum = 0;
  for (let b = 1; b < m.nbody; b++) massSum += m.body_mass[b];

  out[model] = { comparisons: n, maxPosErr_m: maxDp, maxRotErr_rad: maxDr, step2sFinite: finite,
    tauAtZeroWithPayload_Nm: tau, totalMassWithPayload_kg: +massSum.toFixed(3), nbody: m.nbody, njnt: m.njnt, nu: m.nu };
  d.delete();
  m.delete();
}
console.log(JSON.stringify(out, null, 2));
fs.writeFileSync(path.join(TOOLS, 'build', 'check_wasm_report.json'), JSON.stringify(out, null, 2));
