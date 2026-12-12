/**
 * Live scrolling traces read from `history.fast` every animation frame (measured in ink, twin in blue).
 * Each row has a DOM header (label, unit, live readouts) and its own canvas.
 */
import { useRef } from 'react';
import type { Series } from '../../sim/contract';
import { num } from '../lib/format';
import { C } from '../lib/theme';
import { StableRange, decimalsFor, dot, hairline, label, niceStep, seriesLastT, seriesRange, strokeSeries, ticks, useChartCanvas } from './core';

export interface TraceRow {
  key: string;
  label: string;
  unit: string;
  /** Called at draw time, so the subject can change without re-mounting. */
  get: () => { measured?: Series; expected?: Series };
  /** Display scale (e.g. rad → °). */
  k?: number;
  /** Decimals for the live readout. */
  dp?: number;
  /** Smallest y span, in display units (keeps noise from filling the row). */
  minSpan?: number;
  /** Show a dashed zero line. */
  zero?: boolean;
  /** Colour of the measured line (orange when this is the faulty signal). */
  tone?: 'ink' | 'alert';
  /** Word in front of the reference readout ("twin", "command"). */
  refLabel?: string;
}

export function LiveTraces({
  rows,
  windowS = 10,
  height = 54,
  axis = true,
  head = true,
}: {
  rows: TraceRow[];
  windowS?: number;
  height?: number;
  axis?: boolean;
  head?: boolean;
}) {
  return (
    <div className="traces">
      {rows.map((r) => (
        <TraceRowView key={r.key} row={r} windowS={windowS} height={height} head={head} />
      ))}
      {axis && (
        <div className="traces__axis mono">
          <span>{`−${windowS} s`}</span>
          <span>{`−${windowS / 2} s`}</span>
          <span>now</span>
        </div>
      )}
    </div>
  );
}

function TraceRowView({ row, windowS, height, head }: { row: TraceRow; windowS: number; height: number; head: boolean }) {
  const range = useRef(new StableRange(0.14, row.minSpan ?? 1e-6, false));
  const mRef = useRef<HTMLSpanElement>(null);
  const eRef = useRef<HTMLSpanElement>(null);
  const textAt = useRef(0);
  const rowRef = useRef(row);
  rowRef.current = row;

  const canvas = useChartCanvas((ctx, w, h, now) => {
    const r = rowRef.current;
    const { measured, expected } = r.get();
    const k = r.k ?? 1;
    const padR = 40;
    const plotW = w - padR;
    const top = 3;
    const bottom = h - 3;
    const tEnd = seriesLastT(measured);

    // Baseline rule
    hairline(ctx, 0, h - 1, w, h - 1, C.ruleSoft);
    if (!Number.isFinite(tEnd)) {
      label(ctx, 'Waiting for signal', 0, h / 2, { color: C.faint });
      return;
    }
    const t0 = tEnd - windowS;
    const acc = seriesRange(measured, t0, tEnd, k);
    if (expected) seriesRange(expected, t0, tEnd, k, acc);
    const [lo, hi] = range.current.update(acc[0], acc[1]);
    const y = (v: number) => bottom - ((v - lo) / (hi - lo || 1)) * (bottom - top);
    const x = (t: number) => ((t - t0) / windowS) * plotW;

    // Ticks at the right edge
    const tk = ticks(lo, hi, 2);
    const dp = decimalsFor(niceStep(hi - lo, 2));
    for (const v of tk) {
      const py = y(v);
      if (py < top + 4 || py > bottom - 4) continue;
      hairline(ctx, 0, py, plotW, py, C.ruleSoft);
      label(ctx, num(v, dp), w - 2, py, { align: 'right', color: C.faint });
    }
    if (r.zero && lo < 0 && hi > 0) hairline(ctx, 0, y(0), plotW, y(0), C.rule, [2, 3]);

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (expected) {
      ctx.strokeStyle = C.blue;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 1;
      strokeSeries(ctx, expected, x, y, t0, tEnd, k);
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = r.tone === 'alert' ? C.orange : C.ink;
    ctx.lineWidth = 1.25;
    strokeSeries(ctx, measured, x, y, t0, tEnd, k);

    const mv = lastOf(measured) * k;
    if (Number.isFinite(mv)) dot(ctx, plotW, y(mv), 2, r.tone === 'alert' ? C.orange : C.ink);

    // Live readouts, throttled so the digits stay readable.
    if (now - textAt.current > 160) {
      textAt.current = now;
      if (mRef.current) mRef.current.textContent = num(mv, r.dp ?? 1);
      if (eRef.current) eRef.current.textContent = expected ? num(lastOf(expected) * k, r.dp ?? 1) : '';
    }
  }, 60);

  const hasTwin = !!row.get().expected;
  return (
    <div className="trace">
      {head && (
        <div className="trace__head">
          <span className="trace__label">{row.label}</span>
          <span className="trace__unit mono">{row.unit}</span>
          <span className="trace__vals mono">
            <span className={row.tone === 'alert' ? 'v-alert' : 'v-ink'} ref={mRef}>
              –
            </span>
            {hasTwin && (
              <>
                <span className="trace__sep">{row.refLabel ?? 'twin'}</span>
                <span className="v-twin" ref={eRef}>
                  –
                </span>
              </>
            )}
          </span>
        </div>
      )}
      <canvas ref={canvas} className="trace__canvas" style={{ height }} />
    </div>
  );
}

function lastOf(s: Series | undefined): number {
  if (!s || s.length === 0) return NaN;
  return s.v[(s.head - 1 + s.capacity) % s.capacity];
}
