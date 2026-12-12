/**
 * Trend over sim time from `history.slow` (or any Series stamped in sim hours), with threshold lines
 * and direct end-of-line labels. Redraws a few times per second.
 */
import { useRef } from 'react';
import type { Series } from '../../sim/contract';
import { num, relTime } from '../lib/format';
import { C } from '../lib/theme';
import {
  AXIS_PX,
  StableRange,
  TEXT,
  TWIN_DASH,
  decimalsFor,
  dot,
  hairline,
  label,
  niceStep,
  seriesFirstT,
  seriesLastT,
  seriesRange,
  spreadLabels,
  strokeSeries,
  ticks,
  useChartCanvas,
} from './core';

/** Series colours: measured in ink, the twin in dashed blue, a flagged signal orange (degrading) or red (critical). */
export type LineTone = 'ink' | 'twin' | 'alert' | 'stop' | 'muted';
export interface TrendLine {
  get: () => Series | undefined;
  tone: LineTone;
  label: string;
  k?: number;
  dashed?: boolean;
}
export interface Threshold {
  value: number;
  label: string;
  tone: 'warn' | 'alert' | 'stop' | 'twin' | 'muted';
}

const TONE: Record<LineTone | Threshold['tone'], string> = {
  ink: C.ink,
  twin: C.blue,
  alert: C.orange,
  stop: C.red,
  muted: C.grey,
  warn: C.amber,
};
/** Label text in the same hue, dark enough to read (AA). */
const TONE_TEXT: Record<LineTone | Threshold['tone'], string> = {
  ink: TEXT.ink,
  twin: TEXT.twin,
  alert: TEXT.alert,
  stop: TEXT.stop,
  muted: TEXT.muted,
  warn: TEXT.warn,
};

const BAND = 'rgba(31, 120, 209, 0.18)';

/** Add a series' points in [t0, t1] to the current path (optionally backwards, continuing the path). Returns the count. */
function tracePoints(
  ctx: CanvasRenderingContext2D,
  s: Series,
  x: (t: number) => number,
  y: (v: number) => number,
  t0: number,
  t1: number,
  k: number,
  reverse: boolean,
  joined: boolean,
): number {
  const start = (s.head - s.length + s.capacity) % s.capacity;
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const idx = (start + (reverse ? s.length - 1 - i : i)) % s.capacity;
    const t = s.t[idx];
    const v = s.v[idx] * k;
    if (t < t0 || t > t1 || !Number.isFinite(v)) continue;
    if (n === 0 && !joined) ctx.moveTo(x(t), y(v));
    else ctx.lineTo(x(t), y(v));
    n++;
  }
  return n;
}

export function TrendChart({
  lines,
  thresholds = [],
  dp = 1,
  height = 120,
  minSpan = 1,
  fps = 4,
  emptyText = 'Collecting trend',
  band = false,
  relSpan = 0,
}: {
  lines: TrendLine[];
  thresholds?: Threshold[];
  dp?: number;
  height?: number;
  minSpan?: number;
  fps?: number;
  emptyText?: string;
  /** Shade the gap between the first two lines (measured vs twin). */
  band?: boolean;
  /** The y-axis spans at least this share of the data's level (0.5 = half of it), so small noise stays small. */
  relSpan?: number;
}) {
  const range = useRef(new StableRange(0.15, minSpan));
  const props = useRef({ lines, thresholds, dp, band, relSpan });
  props.current = { lines, thresholds, dp, band, relSpan };

  const ref = useChartCanvas((ctx, w, h) => {
    const { lines: ls, thresholds: th, dp: valueDp, band: showBand, relSpan: rel } = props.current;
    const padL = 40;
    const padR = 72;
    const padT = 10;
    const padB = 22;
    const x0 = padL;
    const x1 = w - padR;
    const y0 = padT;
    const y1 = h - padB;

    const series = ls.map((l) => l.get());
    const main = series[0];
    let tA = seriesFirstT(main);
    let tB = seriesLastT(main);
    hairline(ctx, x0, y1, x1, y1, C.rule);
    if (!Number.isFinite(tA) || !Number.isFinite(tB) || (main?.length ?? 0) < 2) {
      label(ctx, emptyText, (x0 + x1) / 2, (y0 + y1) / 2, { align: 'center', color: C.faint });
      return;
    }
    if (tB - tA < 0.05) tA = tB - 0.05;
    const span = tB - tA;

    const acc: [number, number] = [Infinity, -Infinity];
    series.forEach((s, i) => seriesRange(s, tA, tB, ls[i].k ?? 1, acc));
    if (rel > 0 && Number.isFinite(acc[0])) {
      // Widen the range around the data to a share of its level.
      const mid = (acc[0] + acc[1]) / 2;
      const want = Math.abs(mid) * rel;
      if (acc[1] - acc[0] < want) {
        acc[0] = mid - want / 2;
        acc[1] = mid + want / 2;
      }
    }
    const dataSpan = Math.max(acc[1] - acc[0], minSpan);
    // Pull thresholds that are close to the data into view; others get an off-chart marker.
    for (const t of th) {
      const near = t.value >= acc[0] - dataSpan * 0.9 && t.value <= acc[1] + dataSpan * 0.9;
      if (near) {
        acc[0] = Math.min(acc[0], t.value);
        acc[1] = Math.max(acc[1], t.value);
      }
    }
    const [lo, hi] = range.current.update(acc[0], acc[1]);
    const y = (v: number) => y1 - ((v - lo) / (hi - lo || 1)) * (y1 - y0);
    const x = (t: number) => x0 + ((t - tA) / span) * (x1 - x0);

    // Grid + y ticks (left)
    const tk = ticks(lo, hi, 3);
    const tdp = decimalsFor(niceStep(hi - lo, 3));
    for (const v of tk) {
      const py = y(v);
      if (py < y0 - 0.5 || py > y1 + 0.5) continue;
      if (Math.abs(py - y1) > 1) hairline(ctx, x0, py, x1, py, C.ruleSoft);
      label(ctx, num(v, tdp), x0 - 6, py, { align: 'right', color: C.faint });
    }
    // x ticks (relative to now); fewer when the plot is narrow
    const nx = x1 - x0 < 260 ? 2 : 3;
    for (let i = 0; i <= nx; i++) {
      const t = tA + (span * i) / nx;
      const px = x(t);
      hairline(ctx, px, y1, px, y1 + 3, C.rule);
      label(ctx, relTime(t - tB, span), px, y1 + 12, { align: i === 0 ? 'left' : i === nx ? 'right' : 'center', color: C.faint });
    }

    // Thresholds in view are drawn and labelled; the ones far off the data stay in the chart's key.
    for (const t of th) {
      const col = TONE[t.tone];
      const py = y(t.value);
      if (py >= y0 && py <= y1) {
        hairline(ctx, x0, py, x1, py, col, [4, 3]);
        label(ctx, t.label, x0 + 4, py - 9, { color: TONE_TEXT[t.tone], bg: 'rgba(255,255,255,0.9)' });
      }
    }

    // Shaded gap between the first two lines
    if (showBand && series[0] && series[1]) {
      ctx.save();
      ctx.beginPath();
      const n = tracePoints(ctx, series[0], x, y, tA, tB, ls[0].k ?? 1, false, false);
      if (n > 1 && tracePoints(ctx, series[1], x, y, tA, tB, ls[1].k ?? 1, true, true) > 1) {
        ctx.closePath();
        ctx.fillStyle = BAND;
        ctx.fill();
      }
      ctx.restore();
    }

    // Lines (draw secondary first so measured sits on top)
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const endY: number[] = [];
    const endV: number[] = [];
    for (let i = ls.length - 1; i >= 0; i--) {
      const l = ls[i];
      const s = series[i];
      ctx.save();
      ctx.strokeStyle = TONE[l.tone];
      ctx.lineWidth = l.tone === 'ink' || l.tone === 'alert' || l.tone === 'stop' ? 1.5 : 1.25;
      // The twin is always dashed, so a blue line never reads as a link.
      if (l.dashed || l.tone === 'twin') ctx.setLineDash(TWIN_DASH);
      strokeSeries(ctx, s, x, y, tA, tB, l.k ?? 1);
      ctx.restore();
    }
    ls.forEach((l, i) => {
      const s = series[i];
      const v = s && s.length ? s.v[(s.head - 1 + s.capacity) % s.capacity] * (l.k ?? 1) : NaN;
      endV.push(v);
      endY.push(Number.isFinite(v) ? y(v) : NaN);
    });
    const spread = spreadLabels(
      endY.map((v) => (Number.isFinite(v) ? v : y1)),
      AXIS_PX + 3,
      y0 + 6,
      y1 - 6,
    );
    ls.forEach((l, i) => {
      if (!Number.isFinite(endY[i])) return;
      dot(ctx, x1, endY[i], 2.5, TONE[l.tone]);
      label(ctx, [l.label, num(endV[i], valueDp)].filter(Boolean).join(' '), x1 + 7, spread[i], { color: TONE_TEXT[l.tone] });
    });
  }, fps);

  return <canvas ref={ref} className="chart-canvas" style={{ height }} />;
}

/** Small key of a chart's thresholds, for the title row (covers the ones outside the visible range). */
export function ThresholdKey({ items }: { items: Threshold[] }) {
  if (!items.length) return null;
  return (
    <span className="tkey">
      {items.map((t) => (
        <span key={t.label} className={`tkey__item tkey__item--${t.tone}`}>
          {t.label}
        </span>
      ))}
    </span>
  );
}
