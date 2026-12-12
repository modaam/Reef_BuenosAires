/**
 * Health indicator — trend + projection. Measured trend in ink, alert and failure thresholds dashed,
 * projection to the failure threshold dashed orange. History and projection each get their own part
 * of the width, split at a "now" rule, so a long projection never squashes the measured trend.
 */
import { useRef } from 'react';
import { relTime } from '../lib/format';
import { C } from '../lib/theme';
import { TEXT, dot, hairline, label, useChartCanvas } from './core';

export interface IndicatorData {
  t: number[];
  v: number[];
  projection: { t: number[]; v: number[] } | null;
  alert: number;
  failure: number;
  /** Window text at the end of the projection: "in 2–3 weeks". */
  endText?: string | null;
}

export function IndicatorChart({ get, height = 170 }: { get: () => IndicatorData | null; height?: number }) {
  const getRef = useRef(get);
  getRef.current = get;
  const ref = useChartCanvas((ctx, w, h) => {
    const d = getRef.current();
    const padL = 40;
    const padR = 14;
    const padT = 12;
    const padB = 22;
    const x0 = padL;
    const x1 = w - padR;
    const y0 = padT;
    const y1 = h - padB;
    hairline(ctx, x0, y1, x1, y1, C.rule);
    if (!d || d.t.length < 2) {
      label(ctx, 'Building the trend', (x0 + x1) / 2, (y0 + y1) / 2, { align: 'center', color: C.faint });
      return;
    }
    const lo = Math.min(0, d.failure - 0.05);
    const hi = 1.02;
    const y = (v: number) => y1 - ((v - lo) / (hi - lo)) * (y1 - y0);

    const tA = d.t[0];
    const tNow = d.t[d.t.length - 1];
    const proj = d.projection && d.projection.t.length >= 2 ? d.projection : null;
    const tEnd = proj ? proj.t[proj.t.length - 1] : tNow;
    const histSpan = Math.max(1e-6, tNow - tA);
    const projSpan = Math.max(1e-6, tEnd - tNow);
    const xNow = proj ? x0 + (x1 - x0) * 0.62 : x1;
    const x = (t: number) => (t <= tNow ? x0 + ((t - tA) / histSpan) * (xNow - x0) : xNow + ((t - tNow) / projSpan) * (x1 - xNow));

    // y ticks
    for (const v of [0, 0.5, 1]) {
      const py = y(v);
      if (v !== 0 && py > y0) hairline(ctx, x0, py, x1, py, C.ruleSoft);
      label(ctx, `${Math.round(v * 100)}`, x0 - 6, py, { align: 'right', color: C.faint });
    }

    // thresholds
    hairline(ctx, x0, y(d.failure), x1, y(d.failure), C.ink, [4, 3]);
    label(ctx, 'failure threshold', x0 + 4, y(d.failure) - 9, { color: TEXT.ink, bg: 'rgba(255,255,255,0.9)' });
    hairline(ctx, x0, y(d.alert), x1, y(d.alert), C.orange, [4, 3]);
    label(ctx, 'alert threshold', x0 + 4, y(d.alert) - 9, { color: TEXT.alert, bg: 'rgba(255,255,255,0.9)' });

    // now rule
    if (proj) {
      hairline(ctx, xNow, y0, xNow, y1, C.rule);
      label(ctx, 'now', xNow, y1 + 12, { align: 'center', color: C.muted });
      label(ctx, relTime(tA - tNow, histSpan), x0, y1 + 12, { align: 'left', color: C.faint });
      label(ctx, relTime(tEnd - tNow, projSpan), x1, y1 + 12, { align: 'right', color: C.faint });
    } else {
      label(ctx, relTime(tA - tNow, histSpan), x0, y1 + 12, { align: 'left', color: C.faint });
      label(ctx, 'now', x1, y1 + 12, { align: 'right', color: C.muted });
    }

    // measured trend
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    d.t.forEach((t, i) => {
      const px = x(t);
      const py = y(d.v[i]);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.restore();

    const vNow = d.v[d.v.length - 1];
    // projection
    if (proj) {
      ctx.save();
      ctx.strokeStyle = C.orange;
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(x(tNow), y(vNow));
      proj.t.forEach((t, i) => {
        if (t < tNow) return;
        ctx.lineTo(x(t), y(proj.v[i]));
      });
      ctx.stroke();
      ctx.restore();
      const ex = x(tEnd);
      const ey = y(proj.v[proj.v.length - 1]);
      dot(ctx, ex, ey, 3, '#FFFFFF', C.orange);
      if (d.endText) label(ctx, d.endText, ex - 6, ey + 14, { align: 'right', color: TEXT.alert });
    }
    dot(ctx, x(tNow), y(vNow), 2.5, vNow <= d.alert ? C.orange : C.ink);
  }, 2);

  return <canvas ref={ref} className="chart-canvas" style={{ height }} />;
}
