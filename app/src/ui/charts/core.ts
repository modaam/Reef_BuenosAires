/**
 * Canvas chart kit — shared frame loop, DPR-aware canvas hook, stable auto-scaling, tick maths and
 * drawing helpers. Charts read live data at draw time; React never re-renders per frame.
 */
import { useEffect, useRef } from 'react';
import type { Series } from '../../sim/contract';
import { C, sansFont } from '../lib/theme';

/** Axis and tick text: 12 px (the type floor), tertiary ink. */
export const AXIS_PX = 12;

/**
 * Text colours for labels drawn beside a series: each status's ink (AA on white), mirroring
 * --alert-ink, --stop-ink and --watch-ink. Lines keep the solid colours from `C`. Twin values are
 * text, so they take tertiary ink (--ink-3), never blue: blue text reads as a link. The twin's line
 * stays blue and dashed.
 */
export const TEXT = {
  ink: C.ink,
  muted: C.faint,
  twin: C.faint,
  warn: '#8A5A06',
  alert: '#B03D0A',
  stop: '#B42323',
} as const;

/** Dash pattern of every twin line (and of its legend swatch in CSS: 4 px dash, 3 px gap). */
export const TWIN_DASH = [4, 3];

/* ── One requestAnimationFrame for every chart ─────────────────────────────── */

type FrameCb = (now: number) => void;
const frameCbs = new Set<FrameCb>();
let rafId = 0;

function loop(now: number) {
  rafId = 0;
  frameCbs.forEach((cb) => cb(now));
  if (frameCbs.size) rafId = requestAnimationFrame(loop);
}

export function onFrame(cb: FrameCb): () => void {
  frameCbs.add(cb);
  if (!rafId) rafId = requestAnimationFrame(loop);
  return () => {
    frameCbs.delete(cb);
  };
}

/* ── Canvas hook ───────────────────────────────────────────────────────────── */

export type DrawFn = (ctx: CanvasRenderingContext2D, w: number, h: number, now: number) => void;

/**
 * Attach to a <canvas>. `fps` > 0 redraws continuously at that rate while visible (60 for live traces);
 * 0 redraws only when `deps` change, on resize and when fonts finish loading.
 */
export function useChartCanvas(draw: DrawFn, fps: number, deps: unknown[] = []) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);
  drawRef.current = draw;
  const fpsRef = useRef(fps);
  fpsRef.current = fps;
  const dirty = useRef(true);

  useEffect(() => {
    dirty.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let visible = true;
    let last = 0;

    const measure = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(3, window.devicePixelRatio || 1);
      w = Math.max(0, Math.round(r.width));
      h = Math.max(0, Math.round(r.height));
      const pw = Math.round(w * dpr);
      const ph = Math.round(h * dpr);
      if (cv.width !== pw || cv.height !== ph) {
        cv.width = pw;
        cv.height = ph;
      }
      dirty.current = true;
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(cv);
    const io = new IntersectionObserver((entries) => {
      visible = entries.some((e) => e.isIntersecting);
      if (visible) dirty.current = true;
    });
    io.observe(cv);
    const fontsDone = () => {
      dirty.current = true;
    };
    document.fonts?.addEventListener?.('loadingdone', fontsDone);
    void document.fonts?.ready.then(fontsDone);

    const off = onFrame((now) => {
      if (!visible || document.hidden || w < 2 || h < 2) return;
      const f = fpsRef.current;
      const due = f > 0 && now - last >= 1000 / f - 2;
      if (!dirty.current && !due) return;
      dirty.current = false;
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      try {
        drawRef.current(ctx, w, h, now);
      } catch (err) {
        // A chart must never take the panel down.
        console.error('[reef ui] chart draw failed', err);
      }
    });
    return () => {
      off();
      ro.disconnect();
      io.disconnect();
      document.fonts?.removeEventListener?.('loadingdone', fontsDone);
    };
  }, []);

  return ref;
}

/* ── Scaling ───────────────────────────────────────────────────────────────── */

/**
 * Auto-range that expands quickly and contracts slowly, so axes never jump every frame.
 */
export class StableRange {
  lo = NaN;
  hi = NaN;
  constructor(
    private pad = 0.12,
    private minSpan = 1e-6,
    private includeZero = false,
  ) {}

  update(min: number, max: number, fixedLo?: number, fixedHi?: number): [number, number] {
    if (!Number.isFinite(min) || !Number.isFinite(max)) {
      if (!Number.isFinite(this.lo)) {
        this.lo = fixedLo ?? 0;
        this.hi = fixedHi ?? 1;
      }
      return [this.lo, this.hi];
    }
    if (this.includeZero) {
      min = Math.min(min, 0);
      max = Math.max(max, 0);
    }
    const span = Math.max(max - min, this.minSpan);
    const mid = (max + min) / 2;
    let tLo = mid - span / 2 - span * this.pad;
    let tHi = mid + span / 2 + span * this.pad;
    if (this.includeZero && min >= 0) tLo = Math.max(tLo, 0);
    if (fixedLo !== undefined) tLo = fixedLo;
    if (fixedHi !== undefined) tHi = fixedHi;
    if (!Number.isFinite(this.lo)) {
      this.lo = tLo;
      this.hi = tHi;
      return [this.lo, this.hi];
    }
    // Expand fast (a few frames), contract slowly when the range is far larger than needed.
    if (tLo < this.lo) this.lo += (tLo - this.lo) * 0.45;
    if (tHi > this.hi) this.hi += (tHi - this.hi) * 0.45;
    const cur = this.hi - this.lo;
    const need = tHi - tLo;
    if (cur > need * 1.6) {
      this.lo += (tLo - this.lo) * 0.02;
      this.hi += (tHi - this.hi) * 0.02;
    }
    return [this.lo, this.hi];
  }

  reset() {
    this.lo = NaN;
    this.hi = NaN;
  }
}

export function niceStep(span: number, count: number): number {
  if (!(span > 0)) return 1;
  const raw = span / Math.max(1, count);
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const r = raw / mag;
  const nice = r <= 1 ? 1 : r <= 2 ? 2 : r <= 2.5 ? 2.5 : r <= 5 ? 5 : 10;
  return nice * mag;
}

export function ticks(lo: number, hi: number, count = 3): number[] {
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi <= lo) return [];
  const step = niceStep(hi - lo, count);
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-6; v += step) out.push(Math.abs(v) < step * 1e-6 ? 0 : v);
  return out;
}

export function decimalsFor(step: number): number {
  if (!(step > 0)) return 0;
  return Math.max(0, Math.min(4, -Math.floor(Math.log10(step) + 1e-9)));
}

/* ── Series helpers ────────────────────────────────────────────────────────── */

/** Min/max of a series within [t0, t1], after scaling by `k`. */
export function seriesRange(s: Series | undefined, t0: number, t1: number, k = 1, acc: [number, number] = [Infinity, -Infinity]): [number, number] {
  if (!s || s.length === 0) return acc;
  const start = (s.head - s.length + s.capacity) % s.capacity;
  for (let i = 0; i < s.length; i++) {
    const idx = (start + i) % s.capacity;
    const t = s.t[idx];
    if (t < t0 || t > t1) continue;
    const v = s.v[idx] * k;
    if (!Number.isFinite(v)) continue;
    if (v < acc[0]) acc[0] = v;
    if (v > acc[1]) acc[1] = v;
  }
  return acc;
}

export function seriesLastT(s: Series | undefined): number {
  if (!s || s.length === 0) return NaN;
  return s.t[(s.head - 1 + s.capacity) % s.capacity];
}

export function seriesFirstT(s: Series | undefined): number {
  if (!s || s.length === 0) return NaN;
  return s.t[(s.head - s.length + s.capacity) % s.capacity];
}

/** Stroke a series as a polyline mapped into the plot box. */
export function strokeSeries(
  ctx: CanvasRenderingContext2D,
  s: Series | undefined,
  x: (t: number) => number,
  y: (v: number) => number,
  t0: number,
  t1: number,
  k = 1,
): void {
  if (!s || s.length < 2) return;
  const start = (s.head - s.length + s.capacity) % s.capacity;
  ctx.beginPath();
  let started = false;
  for (let i = 0; i < s.length; i++) {
    const idx = (start + i) % s.capacity;
    const t = s.t[idx];
    if (t < t0) continue;
    if (t > t1) break;
    const v = s.v[idx] * k;
    if (!Number.isFinite(v)) {
      started = false;
      continue;
    }
    const px = x(t);
    const py = y(v);
    if (!started) {
      ctx.moveTo(px, py);
      started = true;
    } else ctx.lineTo(px, py);
  }
  ctx.stroke();
}

/** Stroke plain arrays (x from index or from a t array). */
export function strokeArray(ctx: CanvasRenderingContext2D, v: ArrayLike<number>, x: (i: number) => number, y: (v: number) => number): void {
  if (!v || v.length < 2) return;
  ctx.beginPath();
  let started = false;
  for (let i = 0; i < v.length; i++) {
    const val = v[i];
    if (!Number.isFinite(val)) {
      started = false;
      continue;
    }
    if (!started) {
      ctx.moveTo(x(i), y(val));
      started = true;
    } else ctx.lineTo(x(i), y(val));
  }
  ctx.stroke();
}

export function arrRange(v: ArrayLike<number> | undefined | null, acc: [number, number] = [Infinity, -Infinity]): [number, number] {
  if (!v) return acc;
  for (let i = 0; i < v.length; i++) {
    const x = v[i];
    if (!Number.isFinite(x)) continue;
    if (x < acc[0]) acc[0] = x;
    if (x > acc[1]) acc[1] = x;
  }
  return acc;
}

/* ── Primitives ────────────────────────────────────────────────────────────── */

export function hairline(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, color: string = C.rule, dash?: number[]) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  // Snap to half pixels for crisp 1 px lines.
  const sx = (v: number) => Math.round(v) + 0.5;
  if (y0 === y1) {
    ctx.moveTo(x0, sx(y0));
    ctx.lineTo(x1, sx(y1));
  } else if (x0 === x1) {
    ctx.moveTo(sx(x0), y0);
    ctx.lineTo(sx(x1), y1);
  } else {
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
  }
  ctx.stroke();
  ctx.restore();
}

export function label(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  opts: { color?: string; align?: CanvasTextAlign; baseline?: CanvasTextBaseline; size?: number; bg?: string } = {},
) {
  ctx.save();
  ctx.font = sansFont(Math.max(AXIS_PX, opts.size ?? AXIS_PX), 400);
  ctx.textAlign = opts.align ?? 'left';
  ctx.textBaseline = opts.baseline ?? 'middle';
  if (opts.bg) {
    const m = ctx.measureText(text);
    const wpx = m.width + 6;
    const hpx = Math.max(AXIS_PX, opts.size ?? AXIS_PX) + 4;
    let bx = x - 3;
    if (ctx.textAlign === 'right' || ctx.textAlign === 'end') bx = x - m.width - 3;
    else if (ctx.textAlign === 'center') bx = x - m.width / 2 - 3;
    let by = y - hpx / 2;
    if (ctx.textBaseline === 'top') by = y - 2;
    else if (ctx.textBaseline === 'bottom' || ctx.textBaseline === 'alphabetic') by = y - hpx + 2;
    ctx.fillStyle = opts.bg;
    ctx.fillRect(bx, by, wpx, hpx);
  }
  ctx.fillStyle = opts.color ?? C.faint;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** Place end-of-line labels so they never overlap: returns adjusted y positions (same order as input). */
export function spreadLabels(ys: number[], minGap: number, top: number, bottom: number): number[] {
  const idx = ys.map((y, i) => ({ y: Math.min(bottom, Math.max(top, y)), i })).sort((a, b) => a.y - b.y);
  for (let k = 1; k < idx.length; k++) if (idx[k].y - idx[k - 1].y < minGap) idx[k].y = idx[k - 1].y + minGap;
  const over = idx.length ? idx[idx.length - 1].y - bottom : 0;
  if (over > 0) for (const it of idx) it.y -= over;
  for (let k = idx.length - 2; k >= 0; k--) if (idx[k + 1].y - idx[k].y < minGap) idx[k].y = idx[k + 1].y - minGap;
  const out = new Array<number>(ys.length);
  for (const it of idx) out[it.i] = it.y;
  return out;
}

export function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, stroke?: string) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.25;
    ctx.stroke();
  }
  ctx.restore();
}
