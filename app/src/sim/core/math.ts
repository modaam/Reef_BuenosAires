/** Small numeric helpers for the physics core (allocation-free where it matters). */

export const clamp = (x: number, lo: number, hi: number): number => (x < lo ? lo : x > hi ? hi : x);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const finite = (x: number, fallback = 0): number => (Number.isFinite(x) ? x : fallback);
export const sq = (x: number): number => x * x;
export const DEG = Math.PI / 180;
export const ARCMIN = Math.PI / (180 * 60);

/** Deterministic PRNG (mulberry32) with a Gaussian helper. */
export class Rng {
  private s: number;
  private spare = 0;
  private hasSpare = false;
  constructor(seed: number) {
    this.s = seed >>> 0 || 1;
  }
  copyFrom(o: Rng): void {
    this.s = o.s;
    this.spare = o.spare;
    this.hasSpare = o.hasSpare;
  }
  next(): number {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  gauss(): number {
    if (this.hasSpare) {
      this.hasSpare = false;
      return this.spare;
    }
    let u = 0;
    let v = 0;
    while (u <= 1e-12) u = this.next();
    v = this.next();
    const r = Math.sqrt(-2 * Math.log(u));
    this.spare = r * Math.sin(2 * Math.PI * v);
    this.hasSpare = true;
    return r * Math.cos(2 * Math.PI * v);
  }
}

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Solve A x = b in place for a small dense n×n system (Gaussian elimination, partial pivoting). */
export function solveInPlace(a: Float64Array, b: Float64Array, n: number): boolean {
  for (let c = 0; c < n; c++) {
    let p = c;
    let best = Math.abs(a[c * n + c]);
    for (let r = c + 1; r < n; r++) {
      const v = Math.abs(a[r * n + c]);
      if (v > best) {
        best = v;
        p = r;
      }
    }
    if (best < 1e-14) return false;
    if (p !== c) {
      for (let k = 0; k < n; k++) {
        const t = a[c * n + k];
        a[c * n + k] = a[p * n + k];
        a[p * n + k] = t;
      }
      const t = b[c];
      b[c] = b[p];
      b[p] = t;
    }
    const piv = a[c * n + c];
    for (let r = c + 1; r < n; r++) {
      const f = a[r * n + c] / piv;
      if (f === 0) continue;
      for (let k = c; k < n; k++) a[r * n + k] -= f * a[c * n + k];
      b[r] -= f * b[c];
    }
  }
  for (let r = n - 1; r >= 0; r--) {
    let s = b[r];
    for (let k = r + 1; k < n; k++) s -= a[r * n + k] * b[k];
    b[r] = s / a[r * n + r];
  }
  return true;
}

/** Rotation matrix (row-major 3×3) → rotation vector (axis·angle). */
export function rotLog(R: ArrayLike<number>, out: Float64Array): void {
  const tr = R[0] + R[4] + R[8];
  const c = clamp((tr - 1) / 2, -1, 1);
  const ang = Math.acos(c);
  const x = R[7] - R[5];
  const y = R[2] - R[6];
  const z = R[3] - R[1];
  if (ang < 1e-6) {
    out[0] = x / 2;
    out[1] = y / 2;
    out[2] = z / 2;
    return;
  }
  if (Math.PI - ang < 1e-4) {
    // near π: axis from the diagonal
    const ax = Math.sqrt(Math.max(0, (R[0] + 1) / 2));
    const ay = Math.sqrt(Math.max(0, (R[4] + 1) / 2)) * (R[1] >= 0 ? 1 : -1);
    const az = Math.sqrt(Math.max(0, (R[8] + 1) / 2)) * (R[2] >= 0 ? 1 : -1);
    out[0] = ax * ang;
    out[1] = ay * ang;
    out[2] = az * ang;
    return;
  }
  const s = ang / (2 * Math.sin(ang));
  out[0] = x * s;
  out[1] = y * s;
  out[2] = z * s;
}

/** Wrap an angle into (−π, π]. */
export function wrapPi(a: number): number {
  a = (a + Math.PI) % (2 * Math.PI);
  if (a < 0) a += 2 * Math.PI;
  return a - Math.PI;
}
