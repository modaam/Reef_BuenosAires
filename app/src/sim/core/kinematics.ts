/**
 * Kinematics on the MuJoCo model: tool-point forward kinematics and damped-least-squares inverse
 * kinematics with joint limits. Used offline (program building), never in the per-step hot path.
 */
import type { MjInstance } from './mujoco';
import { clamp, rotLog, solveInPlace } from './math';

export interface IkTarget {
  /** Tool point, robot base frame, m. */
  p: ArrayLike<number>;
  /** Tool z axis (unit), base frame. */
  z: ArrayLike<number>;
  /** Preferred tool x axis (full-frame IK); null = only the tool axis is constrained. */
  x: ArrayLike<number> | null;
}

export interface IkResult {
  q: Float64Array;
  ok: boolean;
  posErr: number;
  rotErr: number;
}

const J = new Float64Array(36);
const A = new Float64Array(36);
const e = new Float64Array(6);
const y = new Float64Array(6);
const er = new Float64Array(3);
const Rt = new Float64Array(9);
const Rerr = new Float64Array(9);

/** Tool point and rotation (row-major 3×3, columns = tool axes) at q, base frame. */
export function toolPose(inst: MjInstance, q: ArrayLike<number>, tcpOffset: number, outP: Float64Array, outR?: Float64Array): void {
  inst.kinematicsAt(q);
  const sid = inst.siteTcp;
  const xp = inst.sv.siteXpos;
  const xm = inst.sv.siteXmat;
  const zx = xm[9 * sid + 2];
  const zy = xm[9 * sid + 5];
  const zz = xm[9 * sid + 8];
  outP[0] = xp[3 * sid] + tcpOffset * zx;
  outP[1] = xp[3 * sid + 1] + tcpOffset * zy;
  outP[2] = xp[3 * sid + 2] + tcpOffset * zz;
  if (outR) for (let i = 0; i < 9; i++) outR[i] = xm[9 * sid + i];
}

function targetRotation(z: ArrayLike<number>, x: ArrayLike<number>, out: Float64Array): void {
  const zl = Math.hypot(z[0], z[1], z[2]) || 1;
  const zx = z[0] / zl;
  const zy = z[1] / zl;
  const zz = z[2] / zl;
  const d = x[0] * zx + x[1] * zy + x[2] * zz;
  let xx = x[0] - d * zx;
  let xy = x[1] - d * zy;
  let xz = x[2] - d * zz;
  const xl = Math.hypot(xx, xy, xz) || 1;
  xx /= xl;
  xy /= xl;
  xz /= xl;
  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;
  out[0] = xx;
  out[1] = yx;
  out[2] = zx;
  out[3] = xy;
  out[4] = yy;
  out[5] = zy;
  out[6] = xz;
  out[7] = yz;
  out[8] = zz;
}

/** Damped least squares IK from `seed`. */
export function solveIk(
  inst: MjInstance,
  tcpOffset: number,
  target: IkTarget,
  seed: ArrayLike<number>,
  lower: ArrayLike<number>,
  upper: ArrayLike<number>,
  iters = 500,
): IkResult {
  const q = new Float64Array(6);
  for (let i = 0; i < 6; i++) q[i] = clamp(seed[i], lower[i], upper[i]);
  const w = 0.4; // m per rad: orientation weight
  const full = !!target.x;
  if (full) targetRotation(target.z, target.x!, Rt);
  let posErr = 1e9;
  let rotErr = 1e9;
  const sid = inst.siteTcp;
  for (let it = 0; it < iters; it++) {
    const { jacp, jacr } = inst.jacobianAt(q);
    const xp = inst.sv.siteXpos;
    const xm = inst.sv.siteXmat;
    const zx = xm[9 * sid + 2];
    const zy = xm[9 * sid + 5];
    const zz = xm[9 * sid + 8];
    const rx = tcpOffset * zx;
    const ry = tcpOffset * zy;
    const rz = tcpOffset * zz;
    const px = xp[3 * sid] + rx;
    const py = xp[3 * sid + 1] + ry;
    const pz = xp[3 * sid + 2] + rz;
    e[0] = target.p[0] - px;
    e[1] = target.p[1] - py;
    e[2] = target.p[2] - pz;
    if (full) {
      // R_err = R_t · R^T
      for (let r = 0; r < 3; r++)
        for (let c = 0; c < 3; c++) {
          let s = 0;
          for (let k = 0; k < 3; k++) s += Rt[r * 3 + k] * xm[9 * sid + c * 3 + k];
          Rerr[r * 3 + c] = s;
        }
      rotLog(Rerr, er);
    } else {
      const tz0 = target.z[0];
      const tz1 = target.z[1];
      const tz2 = target.z[2];
      const cx = zy * tz2 - zz * tz1;
      const cy = zz * tz0 - zx * tz2;
      const cz = zx * tz1 - zy * tz0;
      const sn = Math.hypot(cx, cy, cz);
      const cs = zx * tz0 + zy * tz1 + zz * tz2;
      const ang = Math.atan2(sn, cs);
      const k = sn > 1e-9 ? ang / sn : 1;
      er[0] = cx * k;
      er[1] = cy * k;
      er[2] = cz * k;
    }
    posErr = Math.hypot(e[0], e[1], e[2]);
    rotErr = Math.hypot(er[0], er[1], er[2]);
    if (posErr < 2e-5 && rotErr < 2e-4) break;
    e[3] = w * er[0];
    e[4] = w * er[1];
    e[5] = w * er[2];
    // J = [Jp + Jr × r ; w·Jr]  (v_tool = v_site + ω × r)
    for (let k = 0; k < 6; k++) {
      const wx = jacr[k];
      const wy = jacr[6 + k];
      const wz = jacr[12 + k];
      J[0 * 6 + k] = jacp[k] + (wy * rz - wz * ry);
      J[1 * 6 + k] = jacp[6 + k] + (wz * rx - wx * rz);
      J[2 * 6 + k] = jacp[12 + k] + (wx * ry - wy * rx);
      J[3 * 6 + k] = w * wx;
      J[4 * 6 + k] = w * wy;
      J[5 * 6 + k] = w * wz;
    }
    const lam2 = 1e-4 + 0.05 * Math.min(1, posErr + w * rotErr) * 1e-2;
    for (let r = 0; r < 6; r++)
      for (let c = 0; c < 6; c++) {
        let s = 0;
        for (let k = 0; k < 6; k++) s += J[r * 6 + k] * J[c * 6 + k];
        A[r * 6 + c] = s + (r === c ? lam2 : 0);
      }
    for (let i = 0; i < 6; i++) y[i] = e[i];
    if (!solveInPlace(A, y, 6)) break;
    let maxStep = 0;
    const dq = new Float64Array(6);
    for (let k = 0; k < 6; k++) {
      let s = 0;
      for (let r = 0; r < 6; r++) s += J[r * 6 + k] * y[r];
      dq[k] = s;
      maxStep = Math.max(maxStep, Math.abs(s));
    }
    const sc = maxStep > 0.25 ? 0.25 / maxStep : 1;
    for (let k = 0; k < 6; k++) q[k] = clamp(q[k] + dq[k] * sc, lower[k], upper[k]);
  }
  return { q, ok: posErr < 5e-4 && rotErr < 5e-3, posErr, rotErr };
}

/**
 * Signed elbow height above the shoulder→wrist line (m), using body origins. Positive = elbow up.
 * Body names: UR upper_arm / forearm / wrist_1; ABB link_2 / link_3 / link_5.
 */
export function elbowLift(inst: MjInstance, q: ArrayLike<number>, bodies: [number, number, number]): number {
  inst.kinematicsAt(q);
  const x = inst.sv.xpos;
  const [bs, be, bw] = bodies;
  const sx = x[3 * bs];
  const sy = x[3 * bs + 1];
  const sz = x[3 * bs + 2];
  const ux0 = x[3 * bw] - sx;
  const uy0 = x[3 * bw + 1] - sy;
  const uz0 = x[3 * bw + 2] - sz;
  const ul = Math.hypot(ux0, uy0, uz0) || 1;
  const ux = ux0 / ul;
  const uy = uy0 / ul;
  const uz = uz0 / ul;
  const ex = x[3 * be] - sx;
  const ey = x[3 * be + 1] - sy;
  const ez = x[3 * be + 2] - sz;
  const d = ex * ux + ey * uy + ez * uz;
  return ez - d * uz;
}
