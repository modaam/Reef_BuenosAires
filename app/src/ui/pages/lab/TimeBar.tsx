/**
 * Time bar: the lab clock, jumps ahead (both copies run that much longer at their present duty),
 * a two-line chart of one slow quantity over lab time (test vs baseline) and re-sync with the robot.
 */
import { useRef } from 'react';
import { useTick } from '../../../app/runtime';
import { NB, elapsed, num } from '../../lib/format';
import { C } from '../../lib/theme';
import { StableRange, TWIN_DASH, decimalsFor, dot, hairline, label, niceStep, spreadLabels, ticks, useChartCanvas } from '../../charts/core';
import { IconReset } from '../../components/Icons';
import { Button, Seg, cx } from '../../components/Primitives';
import { useLab, useLabRev } from './context';
import type { ChartQty, Sample } from './session';

const JUMPS: { h: number; label: string; words: string }[] = [
  { h: 1, label: '1 hour', words: 'an hour' },
  { h: 24, label: '1 day', words: 'a day' },
  { h: 168, label: '1 week', words: 'a week' },
  { h: 720, label: '1 month', words: 'a month' },
];

const QTY: Record<ChartQty, { label: string; unit: string; dp: number; minSpan: number }> = {
  winding: { label: 'Hottest winding', unit: '°C', dp: 1, minSpan: 4 },
  health: { label: 'Worst part', unit: '%', dp: 1, minSpan: 2 },
  gearlife: { label: 'Gear life used', unit: '%', dp: 2, minSpan: 0.05 },
  energy: { label: 'Energy used', unit: 'kWh', dp: 1, minSpan: 0.5 },
};

export function TimeBar() {
  const ctx = useLab();
  useTick(2);
  const busy = ctx.view((s) => s.busy);
  const qty = ctx.view((s) => s.chartQty);
  const s = ctx.session;
  const h = s ? s.simHours : NaN;
  const jump = (j: (typeof JUMPS)[number]) => {
    if (ctx.view.getState().busy) return;
    ctx.view.setState({ busy: `Running ${j.words} ahead…` });
    // Let the note paint before the synchronous run.
    window.setTimeout(() => {
      try {
        ctx.jump(j.h);
      } catch (err) {
        console.error('[reef lab] jump failed', err);
      }
      ctx.view.setState({ busy: null });
    }, 40);
  };
  return (
    <div className={cx('lab-time', busy && 'is-busy')}>
      <div className="lab-time__clock">
        <span className="micro">Lab time</span>
        <span className="lab-time__v">{elapsed(h)}</span>
        <span className="lab-time__sub">{busy ?? `${num(h, h < 10 ? 2 : 0)}${NB}h of running`}</span>
      </div>
      <div className="lab-time__jumps">
        <span className="micro">Jump ahead</span>
        <div className="lab-time__btns">
          {JUMPS.map((j) => (
            <Button key={j.h} size="s" variant="secondary" disabled={!!busy} onClick={() => jump(j)} title={`Run both copies ${j.words} at their present duty`}>
              +{NB}
              {j.label}
            </Button>
          ))}
        </div>
      </div>
      <div className="lab-time__chart">
        <div className="lab-time__chead">
          <Seg<ChartQty>
            size="s"
            label="Quantity"
            value={qty}
            onChange={(v) => ctx.view.setState({ chartQty: v })}
            options={(Object.keys(QTY) as ChartQty[]).map((k) => ({ value: k, label: QTY[k].label }))}
          />
          <span className="lab-time__key">
            <span className="lab-key__t">test</span>
            <span className="lab-key__b">baseline</span>
          </span>
        </div>
        <SlowChart qty={qty} />
      </div>
      <div className="lab-time__sync">
        <Button size="s" variant="ghost" icon={<IconReset size={13} />} onClick={() => ctx.resync()} title={`Copy ${ctx.source.name.split('·')[0].trim()}'s present condition again`}>
          Re-sync with the robot
        </Button>
      </div>
    </div>
  );
}

function hoursLabel(h: number): string {
  if (!Number.isFinite(h)) return '–';
  if (h < 1) return `${num(h * 60, 0)}${NB}min`;
  if (h < 48) return `${num(h, h < 10 ? 1 : 0)}${NB}h`;
  if (h < 24 * 60) return `${num(h / 24, h < 240 ? 1 : 0)}${NB}d`;
  return `${num(h / 168, 0)}${NB}wk`;
}

function SlowChart({ qty }: { qty: ChartQty }) {
  const ctx = useLab();
  const rev = useLabRev();
  const range = useRef(new StableRange(0.18, QTY[qty].minSpan));
  const qRef = useRef(qty);
  if (qRef.current !== qty) {
    qRef.current = qty;
    range.current = new StableRange(0.18, QTY[qty].minSpan);
  }
  const ref = useChartCanvas(
    (g, w, h) => {
      const q = qRef.current;
      const meta = QTY[q];
      const data: Sample[] = ctx.samples;
      const padL = 34;
      const padR = 92;
      const padT = 6;
      const padB = 14;
      const x0 = padL;
      const x1 = w - padR;
      const y0 = padT;
      const y1 = h - padB;
      hairline(g, x0, y1, x1, y1, C.rule);
      if (data.length < 2) {
        label(g, 'Recording…', (x0 + x1) / 2, (y0 + y1) / 2, { align: 'center', color: C.faint });
        return;
      }
      const tA = data[0].t;
      const tB = data[data.length - 1].t;
      const span = Math.max(1e-6, tB - tA);
      let lo = Infinity;
      let hi = -Infinity;
      for (const d of data) {
        for (const v of [d.test[q], d.base[q]]) {
          if (!Number.isFinite(v)) continue;
          if (v < lo) lo = v;
          if (v > hi) hi = v;
        }
      }
      const [a, b] = range.current.update(lo, hi);
      const y = (v: number) => y1 - ((v - a) / (b - a || 1)) * (y1 - y0);
      const x = (t: number) => x0 + ((t - tA) / span) * (x1 - x0);
      const tk = ticks(a, b, 2);
      const dp = decimalsFor(niceStep(b - a, 2));
      for (const v of tk) {
        const py = y(v);
        if (py < y0 - 0.5 || py > y1 + 0.5) continue;
        if (Math.abs(py - y1) > 1) hairline(g, x0, py, x1, py, C.ruleSoft);
        label(g, num(v, dp), x0 - 6, py, { align: 'right', color: C.faint });
      }
      label(g, '0', x0, y1 + 8, { color: C.faint });
      label(g, hoursLabel(span), x1, y1 + 8, { align: 'right', color: C.faint });
      const line = (key: 'test' | 'base', col: string, lw: number) => {
        g.save();
        g.strokeStyle = col;
        g.lineWidth = lw;
        // The baseline (the twin) is dashed blue, so a blue line never reads as a link.
        if (key === 'base') g.setLineDash(TWIN_DASH);
        g.lineJoin = 'round';
        g.beginPath();
        let started = false;
        for (const d of data) {
          const v = d[key][q];
          if (!Number.isFinite(v)) {
            started = false;
            continue;
          }
          if (!started) {
            g.moveTo(x(d.t), y(v));
            started = true;
          } else g.lineTo(x(d.t), y(v));
        }
        g.stroke();
        g.restore();
      };
      line('base', C.blue, 1);
      line('test', C.ink, 1.25);
      const last = data[data.length - 1];
      const ends = [last.test[q], last.base[q]];
      const ys = spreadLabels(
        ends.map((v) => (Number.isFinite(v) ? y(v) : y1)),
        11,
        y0 + 4,
        y1 - 2,
      );
      const cols = [C.ink, C.blue];
      // Values are text: the baseline's in tertiary ink, never blue.
      const texts = [C.ink, C.faint];
      ends.forEach((v, i) => {
        if (!Number.isFinite(v)) return;
        dot(g, x1, y(v), 2, cols[i]);
        label(g, `${num(v, meta.dp)} ${meta.unit}`, x1 + 6, ys[i], { color: texts[i] });
      });
    },
    2,
    [qty, rev],
  );
  return <canvas ref={ref} className="lab-time__canvas" />;
}
