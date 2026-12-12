/** Tiny trend line for tiles. Optional normal band (pale) and alert colouring. */
import { useRef } from 'react';
import type { Series } from '../../sim/contract';
import { C } from '../lib/theme';
import { StableRange, dot, seriesFirstT, seriesLastT, seriesRange, strokeSeries, useChartCanvas } from './core';

export function Sparkline({
  get,
  band,
  tone = 'ink',
  height = 24,
  minSpan = 1,
  k = 1,
}: {
  get: () => Series | undefined;
  band?: [number, number];
  tone?: 'ink' | 'warn' | 'alert';
  height?: number;
  minSpan?: number;
  k?: number;
}) {
  const range = useRef(new StableRange(0.25, minSpan));
  const p = useRef({ get, band, tone, k });
  p.current = { get, band, tone, k };
  const ref = useChartCanvas((ctx, w, h) => {
    const { get: g, band: b, tone: tn, k: kk } = p.current;
    const s = g();
    const tA = seriesFirstT(s);
    const tB = seriesLastT(s);
    const col = tn === 'alert' ? C.orange : tn === 'warn' ? C.amber : C.ink;
    if (!s || s.length < 2 || !Number.isFinite(tA) || tB <= tA) {
      ctx.strokeStyle = C.rule;
      ctx.beginPath();
      ctx.moveTo(0, h / 2 + 0.5);
      ctx.lineTo(w, h / 2 + 0.5);
      ctx.stroke();
      return;
    }
    const acc = seriesRange(s, tA, tB, kk);
    const [lo, hi] = range.current.update(acc[0], acc[1]);
    const y = (v: number) => h - 3 - ((v - lo) / (hi - lo || 1)) * (h - 6);
    const x = (t: number) => ((t - tA) / (tB - tA)) * (w - 4);
    if (b) {
      const ya = Math.max(0, Math.min(h, y(b[1])));
      const yb = Math.max(0, Math.min(h, y(b[0])));
      if (yb - ya > 0.5) {
        ctx.fillStyle = 'rgba(31, 34, 38, 0.035)';
        ctx.fillRect(0, ya, w, yb - ya);
      }
    }
    ctx.strokeStyle = col;
    ctx.lineWidth = 1;
    ctx.lineJoin = 'round';
    strokeSeries(ctx, s, x, y, tA, tB, kk);
    const last = s.v[(s.head - 1 + s.capacity) % s.capacity] * kk;
    if (Number.isFinite(last)) dot(ctx, x(tB), y(last), 1.75, col);
  }, 2);
  return <canvas ref={ref} className="spark" style={{ height }} />;
}
