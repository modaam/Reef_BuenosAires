/**
 * Trend over sim time from `history.slow` (or any Series stamped in sim hours), with threshold lines
 * and direct end-of-line labels. Redraws a few times per second.
 */
import { useRef } from 'react';
import type { Series } from '../../sim/contract';
import { num, relTime } from '../lib/format';
import { C } from '../lib/theme';
import {
  StableRange,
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

export type LineTone = 'ink' | 'twin' | 'alert' | 'muted';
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
  tone: 'warn' | 'alert' | 'twin' | 'muted';
}

const TONE: Record<LineTone | Threshold['tone'], string> = {
  ink: C.ink,
  twin: C.blue,
  alert: C.orange,
  muted: C.grey,
  warn: C.amber,
};

export function TrendChart({
  lines,
  thresholds = [],
  dp = 1,
  height = 120,
  minSpan = 1,
  fps = 4,
  emptyText = 'Collecting trend',
}: {
  lines: TrendLine[];
  thresholds?: Threshold[];
  dp?: number;
  height?: number;
  minSpan?: number;
  fps?: number;
  emptyText?: string;
}) {
  const range = useRef(new StableRange(0.15, minSpan));
  const props = useRef({ lines, thresholds, dp });
  props.current = { lines, thresholds, dp };

  const ref = useChartCanvas((ctx, w, h) => {
    const { lines: ls, thresholds: th, dp: valueDp } = props.current;
    const padL = 34;
    const padR = 64;
    const padT = 8;
    const padB = 16;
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
      label(ctx, relTime(t - tB, span), px, y1 + 9, { align: i === 0 ? 'left' : i === nx ? 'right' : 'center', color: C.faint });
    }

    // Thresholds in view are drawn and labelled; the ones far off the data stay in the chart's key.
    for (const t of th) {
      const col = TONE[t.tone];
      const py = y(t.value);
      if (py >= y0 && py <= y1) {
        hairline(ctx, x0, py, x1, py, col, [4, 3]);
        label(ctx, t.label, x0 + 4, py - 6, { color: col, bg: 'rgba(255,255,255,0.85)' });
      }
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
      ctx.lineWidth = l.tone === 'ink' || l.tone === 'alert' ? 1.25 : 1;
      if (l.dashed) ctx.setLineDash([4, 3]);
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
      12,
      y0 + 4,
      y1 - 4,
    );
    ls.forEach((l, i) => {
      if (!Number.isFinite(endY[i])) return;
      const col = TONE[l.tone];
      dot(ctx, x1, endY[i], 2, col);
      label(ctx, [l.label, num(endV[i], valueDp)].filter(Boolean).join(' '), x1 + 6, spread[i], { color: col });
    });
  }, fps);

  return <canvas ref={ref} className="chart-canvas" style={{ height }} />;
}

/** Small key of a chart's thresholds, for the title row (covers the ones outside the visible range). */
export function ThresholdKey({ items }: { items: Threshold[] }) {
  if (!items.length) return null;
  return (
    <span className="tkey mono">
      {items.map((t) => (
        <span key={t.label} className={`tkey__item tkey__item--${t.tone}`}>
          {t.label}
        </span>
      ))}
    </span>
  );
}
