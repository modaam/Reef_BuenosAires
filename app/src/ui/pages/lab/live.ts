/**
 * Live figures without React re-renders: one 30 Hz callback list on the charts' shared animation
 * frame, eased numbers written straight into text nodes (only when the text changes), and one
 * snapshot per tick of the windowed quantities (RMS load, current, power…) for both copies.
 */
import { useEffect, useRef } from 'react';
import type { LabSession, RobotSim, Series } from '../../../sim/contract';
import { onFrame } from '../../charts/core';
import { DASH, NB, num } from '../../lib/format';

/* ── Loop ──────────────────────────────────────────────────────────────────── */

export type LiveFn = (now: number, dt: number) => void;
const fns = new Set<LiveFn>();
let off: (() => void) | null = null;
let last = 0;
const PERIOD = 1000 / 30;

export function onLive(fn: LiveFn): () => void {
  fns.add(fn);
  if (!off) {
    off = onFrame((now) => {
      if (now - last < PERIOD - 2) return;
      const dt = last ? Math.min(0.25, (now - last) / 1000) : PERIOD / 1000;
      last = now;
      fns.forEach((f) => {
        try {
          f(now, dt);
        } catch (err) {
          console.error('[reef lab] live update failed', err);
        }
      });
    });
  }
  return () => {
    fns.delete(fn);
    if (!fns.size && off) {
      off();
      off = null;
      last = 0;
    }
  };
}

/** Run `fn` on the live loop while mounted (the latest closure is always used). */
export function useLive(fn: LiveFn): void {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => onLive((now, dt) => ref.current(now, dt)), []);
}

/* ── Easing and text ───────────────────────────────────────────────────────── */

export class Eased {
  v = NaN;
  step(target: number, dt: number, tau = 0.22): number {
    if (!Number.isFinite(target)) {
      this.v = NaN;
      return NaN;
    }
    if (!Number.isFinite(this.v)) this.v = target;
    else {
      this.v += (target - this.v) * (1 - Math.exp(-dt / tau));
      if (Math.abs(target - this.v) <= Math.abs(target) * 2e-4 + 1e-9) this.v = target;
    }
    return this.v;
  }
  snap(v: number) {
    this.v = v;
  }
}

const textCache = new WeakMap<Element, string>();
export function setText(el: Element | null, s: string): void {
  if (!el) return;
  if (textCache.get(el) === s) return;
  textCache.set(el, s);
  el.textContent = s;
}
const clsCache = new WeakMap<Element, string>();
export function setClass(el: Element | null, s: string): void {
  if (!el) return;
  if (clsCache.get(el) === s) return;
  clsCache.set(el, s);
  el.setAttribute('class', s);
}

/* ── Comparison rule: which way is worse, and when a change counts ─────────── */

export interface Rule {
  worse: 'up' | 'down' | 'none';
  /** Relative change (fraction of the baseline) that counts. */
  rel?: number;
  /** Absolute change that counts (display units). */
  abs?: number;
  /** Decimals and unit for the absolute delta. */
  dp: number;
  unit: string;
  /** Prefer the absolute delta (temperatures, percentages) over the relative one. */
  absFirst?: boolean;
}

export type Verdict = 'worse' | 'better' | 'same';

export function verdict(t: number, b: number, r: Rule): Verdict {
  if (!Number.isFinite(t) || !Number.isFinite(b)) return 'same';
  const d = t - b;
  const relOk = r.rel !== undefined && Math.abs(b) > 1e-9 && Math.abs(d / b) >= r.rel;
  const absOk = r.abs !== undefined && Math.abs(d) >= r.abs;
  if (!relOk && !absOk) return 'same';
  if (r.worse === 'none') return 'same';
  const up = d > 0;
  return (r.worse === 'up') === up ? 'worse' : 'better';
}

const MINUS = '−';
export function signed(v: number, dp: number): string {
  if (!Number.isFinite(v)) return DASH;
  const s = num(Math.abs(v), dp);
  if (Number(s.replace(/[^\d.]/g, '')) === 0) return s;
  return (v > 0 ? '+' : MINUS) + s;
}

/** "+1.2 kW", "+18 %" — the two halves of a delta. Empty strings when there is nothing to say. */
export function deltaParts(t: number, b: number, r: Rule): { abs: string; rel: string } {
  if (!Number.isFinite(t) || !Number.isFinite(b)) return { abs: '', rel: '' };
  const d = t - b;
  const abs = `${signed(d, r.dp)}${r.unit ? NB + r.unit : ''}`;
  let rel = '';
  if (Math.abs(b) > 1e-9) {
    const f = d / Math.abs(b);
    rel = Math.abs(f) >= 9.995 && t / b > 0 ? `×${num(t / b, 0)}` : `${signed(f * 100, Math.abs(f) < 0.1 ? 1 : 0)}${NB}%`;
  }
  return { abs, rel };
}

/** Compact delta for tight cells: "+18", "−44%". */
export function shortDelta(t: number, b: number, r: Rule): string {
  if (!Number.isFinite(t) || !Number.isFinite(b)) return '';
  const d = t - b;
  if (r.absFirst || Math.abs(b) < 1e-9) return signed(d, r.dp > 1 ? 1 : 0);
  const p = (d / Math.abs(b)) * 100;
  if (Math.abs(p) >= 999.5 && t / b > 0) return `×${num(t / b, 0)}`;
  return `${signed(p, Math.abs(p) < 10 ? 1 : 0)}%`;
}

/* ── Windowed quantities, both copies, refreshed once per live tick ────────── */

export interface JointLive {
  /** RMS torque over the last 4 s / rated torque. */
  load: number;
  /** Peak |torque| over the last 4 s / rated torque. */
  peak: number;
  /** RMS motor current over the last 4 s, A. */
  current: number;
  /** RMS following error over the last 2 s, mrad. */
  follow: number;
  /** Mean |friction torque| (exponential, ≈ 4 s), N·m. */
  friction: number;
}
export interface RobotLive {
  joints: JointLive[];
  /** Mean electrical power over the last 5 s, W. */
  power: number;
  /** Peak tool-point error over the last 10 s, mm. */
  tcpPeak: number;
}

function emptyRobot(): RobotLive {
  return { joints: Array.from({ length: 6 }, () => ({ load: NaN, peak: NaN, current: NaN, follow: NaN, friction: NaN })), power: NaN, tcpPeak: NaN };
}

/** RMS, mean and peak |v| of the last `seconds` of a series (no allocation). */
const acc = { rms: NaN, mean: NaN, peak: NaN };
function stats(s: Series | undefined, seconds: number, since = -Infinity): typeof acc {
  acc.rms = NaN;
  acc.mean = NaN;
  acc.peak = NaN;
  if (!s || s.length === 0) return acc;
  const cap = s.capacity;
  const lastI = (s.head - 1 + cap) % cap;
  const tEnd = s.t[lastI];
  let sum = 0;
  let sq = 0;
  let pk = 0;
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const k = (lastI - i + cap) % cap;
    if (tEnd - s.t[k] > seconds || s.t[k] < since) break;
    const v = s.v[k];
    if (!Number.isFinite(v)) continue;
    sum += v;
    sq += v * v;
    const a = Math.abs(v);
    if (a > pk) pk = a;
    n++;
  }
  if (n) {
    acc.rms = Math.sqrt(sq / n);
    acc.mean = sum / n;
    acc.peak = pk;
  }
  return acc;
}

function fill(r: RobotSim, out: RobotLive, dt: number, since: number) {
  const h = r.history;
  const k = 1 - Math.exp(-dt / 4);
  for (let j = 0; j < 6; j++) {
    const js = r.spec.joints[j];
    const o = out.joints[j];
    const rated = js?.ratedTorque || NaN;
    const tq = stats(h.fast('torque', j), 4, since);
    o.load = tq.rms / rated;
    o.peak = tq.peak / rated;
    o.current = stats(h.fast('current', j), 4, since).rms;
    o.follow = stats(h.fast('followErr', j), 2, since).rms * 1000;
    const f = Math.abs(r.state.joints[j]?.friction ?? NaN);
    if (Number.isFinite(f)) o.friction = Number.isFinite(o.friction) ? o.friction + (f - o.friction) * k : f;
  }
  out.power = stats(h.fast('power', -1), 5, since).mean;
  out.tcpPeak = stats(h.fast('tcpError', -1), 10, since).peak;
}

export class Snapshot {
  t = emptyRobot();
  b = emptyRobot();
  /** Only samples stamped at or after this (real s) count: set by `clear`. */
  private since = -Infinity;
  /** Forget the averages and the samples so far (after a reset, a re-sync or a time jump). */
  clear(realS: number): void {
    this.t = emptyRobot();
    this.b = emptyRobot();
    this.since = Number.isFinite(realS) ? realS : -Infinity;
  }
  private at = -1;
  constructor(private session: () => LabSession | null) {}
  update(now: number): void {
    if (now === this.at) return;
    const dt = this.at < 0 ? 0.033 : Math.min(0.5, Math.max(0, (now - this.at) / 1000));
    this.at = now;
    const s = this.session();
    if (!s) return;
    try {
      fill(s.test, this.t, dt, this.since);
      fill(s.baseline, this.b, dt, this.since);
    } catch {
      /* a copy being re-created mid-frame: keep the previous values */
    }
  }
}
