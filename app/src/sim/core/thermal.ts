/**
 * Lumped thermal models with exact (exponential) integration, stable for any step length, so the slow
 * physics is correct at every time scale (1× … 86 400×).
 */

/** Two-node model: winding (Cw) –Rwh– housing (Ch) –Rha– ambient. Losses Pw into the winding, Ph into the housing. */
export interface TwoNode {
  tw: number;
  th: number;
}

export function stepTwoNode(st: TwoNode, ambient: number, pw: number, ph: number, cw: number, ch: number, rwh: number, rha: number, dt: number): void {
  if (!(dt > 0)) return;
  pw = Number.isFinite(pw) ? Math.max(0, pw) : 0;
  ph = Number.isFinite(ph) ? Math.max(0, ph) : 0;
  const a = 1 / (rwh * cw);
  const b = 1 / (rwh * ch);
  const c = 1 / (rha * ch);
  // steady state relative to ambient
  const x2s = (pw + ph) * rha;
  const x1s = x2s + pw * rwh;
  const x1 = st.tw - ambient - x1s;
  const x2 = st.th - ambient - x2s;
  // A = [[−a, a], [b, −(b + c)]]
  const tr = -(a + b + c);
  const det = a * c;
  const disc = Math.sqrt(Math.max(0, tr * tr - 4 * det));
  const l1 = (tr + disc) / 2;
  const l2 = (tr - disc) / 2;
  let y1: number;
  let y2: number;
  if (Math.abs(l1 - l2) < 1e-12) {
    const e = Math.exp(l1 * dt);
    // e^{At} ≈ e^{λt}(I + (A − λI)t)
    y1 = e * (x1 + ((-a - l1) * x1 + a * x2) * dt);
    y2 = e * (x2 + (b * x1 + (-(b + c) - l1) * x2) * dt);
  } else {
    const e1 = Math.exp(l1 * dt);
    const e2 = Math.exp(l2 * dt);
    const f0 = (l1 * e2 - l2 * e1) / (l1 - l2);
    const f1 = (e1 - e2) / (l1 - l2);
    y1 = f0 * x1 + f1 * (-a * x1 + a * x2);
    y2 = f0 * x2 + f1 * (b * x1 - (b + c) * x2);
  }
  const tw = ambient + x1s + y1;
  const th = ambient + x2s + y2;
  st.tw = Number.isFinite(tw) ? tw : ambient;
  st.th = Number.isFinite(th) ? th : ambient;
}

/** One node: C dT/dt = P − (T − Ta)/R. */
export function stepOneNode(t: number, ambient: number, p: number, c: number, r: number, dt: number): number {
  if (!(dt > 0)) return t;
  p = Number.isFinite(p) ? Math.max(0, p) : 0;
  const ts = ambient + p * r;
  const out = ts + (t - ts) * Math.exp(-dt / (r * c));
  return Number.isFinite(out) ? out : ambient;
}
