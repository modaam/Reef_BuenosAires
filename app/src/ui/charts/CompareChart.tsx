/**
 * Evidence overlay: healthy twin (grey), twin with the diagnosed fault (dashed blue), measured (ink),
 * over the last recorded cycle. Lines are labelled directly at their right end.
 */
import { useRef } from 'react';
import { num } from '../lib/format';
import { C } from '../lib/theme';
import { AXIS_PX, StableRange, TEXT, TWIN_DASH, arrRange, decimalsFor, hairline, label, niceStep, spreadLabels, strokeArray, ticks, useChartCanvas } from './core';

export interface CompareData {
  dt: number;
  measured: ArrayLike<number>;
  healthy: ArrayLike<number>;
  synthetic: ArrayLike<number>;
}

export function CompareChart({ get, height = 170, unit = 'A', fps = 2 }: { get: () => CompareData | null; height?: number; unit?: string; fps?: number }) {
  const getRef = useRef(get);
  getRef.current = get;
  const range = useRef(new StableRange(0.1, 0.5));
  const ref = useChartCanvas((ctx, w, h) => {
    const d = getRef.current();
    const padL = 40;
    const padR = 84;
    const padT = 16;
    const padB = 22;
    const x0 = padL;
    const x1 = w - padR;
    const y0 = padT;
    const y1 = h - padB;
    hairline(ctx, x0, y1, x1, y1, C.rule);
    if (!d || d.measured.length < 2) {
      label(ctx, 'Waiting for a full cycle', (x0 + x1) / 2, (y0 + y1) / 2, { align: 'center', color: C.faint });
      return;
    }
    const n = d.measured.length;
    const acc = arrRange(d.measured);
    arrRange(d.healthy, acc);
    arrRange(d.synthetic, acc);
    const [lo, hi] = range.current.update(acc[0], acc[1]);
    const y = (v: number) => y1 - ((v - lo) / (hi - lo || 1)) * (y1 - y0);
    const x = (i: number) => x0 + (i / (n - 1)) * (x1 - x0);

    const tk = ticks(lo, hi, 3);
    const tdp = decimalsFor(niceStep(hi - lo, 3));
    for (const v of tk) {
      const py = y(v);
      if (py < y0 - 0.5 || py > y1 + 0.5) continue;
      if (Math.abs(py - y1) > 1) hairline(ctx, x0, py, x1, py, C.ruleSoft);
      label(ctx, num(v, tdp), x0 - 6, py, { align: 'right', color: C.faint });
    }
    label(ctx, unit, x0 - 6, y0 - 10, { align: 'right', color: C.faint });
    const cycleS = d.dt * (n - 1);
    label(ctx, '0 s', x0, y1 + 12, { color: C.faint });
    label(ctx, `${num(cycleS / 2, cycleS < 20 ? 1 : 0)} s`, (x0 + x1) / 2, y1 + 12, { align: 'center', color: C.faint });
    label(ctx, `${num(cycleS, cycleS < 20 ? 1 : 0)} s`, x1, y1 + 12, { align: 'right', color: C.faint });

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = C.grey;
    ctx.lineWidth = 1.25;
    strokeArray(ctx, d.healthy, x, y);
    ctx.strokeStyle = C.blue;
    ctx.lineWidth = 1.25;
    ctx.setLineDash(TWIN_DASH);
    strokeArray(ctx, d.synthetic, x, y);
    ctx.setLineDash([]);
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 1.5;
    strokeArray(ctx, d.measured, x, y);
    ctx.restore();

    const ends = [d.healthy[n - 1], d.synthetic[d.synthetic.length - 1], d.measured[n - 1]].map((v) => (Number.isFinite(v) ? y(v) : y1));
    const ys = spreadLabels(ends, AXIS_PX + 3, y0 + 6, y1 - 6);
    const names: [string, string, string][] = [
      ['healthy', C.grey, TEXT.muted],
      ['synthetic', C.blue, TEXT.twin],
      ['measured', C.ink, TEXT.ink],
    ];
    names.forEach(([t, line, text], i) => {
      hairline(ctx, x1 + 2, ends[i], x1 + 6, ys[i], line);
      label(ctx, t, x1 + 9, ys[i], { color: text });
    });
  }, fps);
  return <canvas ref={ref} className="chart-canvas" style={{ height }} />;
}
