/**
 * Fault-hypothesis fitting: "what would the current look like if component c had damage d?"
 * For each candidate component a coarse grid then a golden-section search finds the damage whose
 * synthetic waveform (from the twin, `robot.synthesizeCurrent`) best matches the measured one.
 * Match quality R² = 1 − SSE(measured, synthetic) / SSE(measured, healthy twin): the share of the
 * deviation from the healthy twin that the hypothesis explains.
 *
 * Written as a generator that yields after every twin query, so the caller can spread the work
 * over several frames with a fixed query budget.
 */
import type { ComponentKind, CycleRecord, RobotSim } from '../contract';
import { sse } from './util';

export interface Hypothesis {
  component: ComponentKind;
  damage: number;
  /** Share of the deviation explained, 0…1 (can be negative for a hypothesis worse than healthy). */
  r2: number;
  sse: number;
  /** Synthetic waveform at the fitted damage. */
  wave: Float32Array | null;
}

export interface JointFit {
  joint: number;
  cycle: number;
  /** SSE between measured and healthy twin, and its RMS relative to the healthy signal. */
  sse0: number;
  rho: number;
  /** All candidates, best first. */
  ranking: Hypothesis[];
  /** Synthetic waveform of the best candidate. */
  best: Hypothesis | null;
  bestSynthetic: Float32Array | null;
}

const GRID = [0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1];
const GOLDEN_STEPS = 4;
const PHI = (Math.sqrt(5) - 1) / 2;

/** Residual of the measured current against the healthy twin over one cycle. */
export function residualOf(rec: CycleRecord, joint: number, floorA: number): { sse0: number; rho: number } {
  const m = rec.current[joint];
  const e = rec.currentExpected[joint];
  const n = Math.min(rec.n, m?.length ?? 0, e?.length ?? 0);
  if (n === 0) return { sse0: 0, rho: 0 };
  const s0 = sse(m, e, n);
  let ee = 0;
  for (let i = 0; i < n; i++) ee += e[i] * e[i];
  const scale = Math.max(Math.sqrt(ee / n), floorA);
  return { sse0: s0, rho: Math.sqrt(s0 / n) / scale };
}

/**
 * Fit every candidate component on one joint. Yields once per twin query.
 * Returns null if the robot recorded a newer cycle meanwhile (the twin answers for its latest cycle).
 */
export function* fitJoint(robot: RobotSim, rec: CycleRecord, joint: number, candidates: readonly ComponentKind[], floorA: number): Generator<void, JointFit | null> {
  const m = rec.current[joint];
  const n = Math.min(rec.n, m?.length ?? 0);
  const { sse0, rho } = residualOf(rec, joint, floorA);
  const result: JointFit = { joint, cycle: rec.cycle, sse0, rho, ranking: [], best: null, bestSynthetic: null };
  if (n === 0 || sse0 <= 0) return result;

  let bestSse = Infinity;
  for (const component of candidates) {
    // SSE per damage level; the best waveform is copied because the twin may reuse its output buffer.
    const cache = new Map<number, number>();
    let bestWave: Float32Array | null = null;
    let bestWaveSse = Infinity;
    let stale = false;
    // Evaluate one damage level (one twin query).
    const evalAt = function* (d: number): Generator<void, number> {
      const key = Math.round(d * 1e4);
      const hit = cache.get(key);
      if (hit !== undefined) return hit;
      if (robot.lastCycle?.cycle !== rec.cycle) {
        stale = true;
        return Infinity;
      }
      const wave = robot.synthesizeCurrent({ joint, component, damage: d });
      const s = wave && wave.length >= n ? sse(m, wave, n) : Infinity;
      if (wave && s < bestWaveSse) {
        bestWaveSse = s;
        bestWave = wave.slice(0, n);
      }
      cache.set(key, s);
      yield;
      return s;
    };

    let bi = -1;
    let bs = Infinity;
    for (let i = 0; i < GRID.length; i++) {
      const s = yield* evalAt(GRID[i]);
      if (stale) return null;
      if (s < bs) {
        bs = s;
        bi = i;
      }
    }
    if (bi < 0 || !Number.isFinite(bs)) continue;
    // Golden-section refinement around the best grid point.
    let a = bi > 0 ? GRID[bi - 1] : 0;
    let b = bi < GRID.length - 1 ? GRID[bi + 1] : 1;
    let x1 = b - PHI * (b - a);
    let x2 = a + PHI * (b - a);
    let f1 = yield* evalAt(x1);
    let f2 = yield* evalAt(x2);
    for (let k = 0; k < GOLDEN_STEPS - 2 && !stale; k++) {
      if (f1 < f2) {
        b = x2;
        x2 = x1;
        f2 = f1;
        x1 = b - PHI * (b - a);
        f1 = yield* evalAt(x1);
      } else {
        a = x1;
        x1 = x2;
        f1 = f2;
        x2 = a + PHI * (b - a);
        f2 = yield* evalAt(x2);
      }
    }
    if (stale) return null;
    // Parabolic step through the best sample and its neighbours: a continuous estimate, not a grid value.
    {
      const pts = [...cache.entries()].filter(([, v]) => Number.isFinite(v)).map(([k, v]) => [k / 1e4, v] as const).sort((p, q) => p[0] - q[0]);
      let m = 0;
      for (let i = 1; i < pts.length; i++) if (pts[i][1] < pts[m][1]) m = i;
      if (m > 0 && m < pts.length - 1) {
        const [xa, fa] = pts[m - 1];
        const [xb, fb] = pts[m];
        const [xc, fc] = pts[m + 1];
        const den = (xb - xa) * (fb - fc) - (xb - xc) * (fb - fa);
        if (Math.abs(den) > 1e-12) {
          const xv = xb - 0.5 * (((xb - xa) ** 2) * (fb - fc) - ((xb - xc) ** 2) * (fb - fa)) / den;
          if (xv > xa && xv < xc && Math.abs(xv - xb) > 1e-4) {
            yield* evalAt(xv);
            if (stale) return null;
          }
        }
      }
    }
    let bestD = GRID[bi];
    let bestS = bs;
    for (const [key, v] of cache) {
      if (v < bestS) {
        bestS = v;
        bestD = key / 1e4;
      }
    }
    const wave = bestWave;
    const h: Hypothesis = { component, damage: bestD, r2: 1 - bestS / sse0, sse: bestS, wave };
    result.ranking.push(h);
    if (bestS < bestSse) {
      bestSse = bestS;
      result.best = h;
      result.bestSynthetic = wave;
    }
  }
  result.ranking.sort((x, y) => x.sse - y.sse);
  return result;
}
