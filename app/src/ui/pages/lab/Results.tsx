/**
 * Right column: the live before/after board. React draws the structure; every figure is written by
 * the live loop (eased, only when its text changes), so nothing here re-renders per frame.
 */
import { useRef, type ReactNode } from 'react';
import type { RobotSim } from '../../../sim/contract';
import { DASH, NB, money, num } from '../../lib/format';
import { cx } from '../../components/Primitives';
import { useLab } from './context';
import { Eased, deltaParts, setClass, setText, shortDelta, useLive, verdict, type Rule, type Verdict } from './live';
import {
  RULES,
  costPerCycle,
  costPerHour,
  costPerYear,
  cycleEnergy,
  cyclePower,
  cycleTime,
  hoursPerYear,
  lifeText,
  pricePerKWh,
  secondsToCycleEnd,
  stale,
  testDown,
} from './metrics';
import type { LabContext } from './session';

type Pair = (ctx: LabContext) => [number, number];

export function Results() {
  const ctx = useLab();
  const abb = ctx.m.abb;
  const { price, currency } = pricePerKWh();
  const line = ctx.source.lineId;
  const pw = (v: number) => (abb ? num(v / 1000, 2) : num(v, 0));
  const pwUnit = abb ? 'kW' : 'W';
  const pwRule: Rule = abb ? { ...RULES.powerK } : RULES.power;
  const pwK = abb ? 1 / 1000 : 1;
  return (
    <div className="lab-results">
      <header className="lab-results__head">
        <span className="micro">Results</span>
        <span className="lab-key mono">
          <span className="lab-key__t">test</span>
          <span className="lab-key__b">baseline</span>
          <span className="lab-key__d">change</span>
        </span>
      </header>

      <section className="lab-block">
        <MetricRow label="Controller speed" live unit="%" rule={RULES.speed} get={(c) => [c.test.state.speedScale * 100, c.base.state.speedScale * 100]} fmt={(v) => num(v, 0)} />
        <MetricRow label="Tool-point error" sub="Peak deviation from the path over the last 10 s" live unit="mm" rule={RULES.tcp} get={(c) => [c.snap.t.tcpPeak, c.snap.b.tcpPeak]} fmt={(v) => num(v, 2)} />
        <MetricRow label="Power now" sub="Mean electrical power over the last 5 s" live unit={pwUnit} rule={abb ? RULES.powerNowK : RULES.powerNow} get={(c) => [c.snap.t.power * pwK, c.snap.b.power * pwK]} fmt={(v) => (abb ? num(v, 2) : num(v, 0))} />
        <MetricRow label="Cycle time" perCycle unit="s" rule={RULES.cycle} get={(c) => [cycleTime(c.test), cycleTime(c.base)]} fmt={(v) => num(v, 1)} />
        <MetricRow
          label="Energy per cycle"
          perCycle
          unit="Wh"
          rule={abb ? RULES.energy : RULES.energyS}
          get={(c) => [cycleEnergy(c.test), cycleEnergy(c.base)]}
          fmt={(v) => num(v, abb ? 1 : 2)}
        />
        <MetricRow label="Power, cycle mean" sub="Energy of the last cycle over its duration" perCycle unit={pwUnit} rule={pwRule} get={(c) => [cyclePower(c.test) * pwK, cyclePower(c.base) * pwK]} fmt={(v) => pw(v / pwK)} />
      </section>

      <section className="lab-cost">
        <header className="lab-cost__head">
          <span className="micro">Energy cost</span>
          <span className="lab-cost__price mono">
            {money(price, currency, 3)}/kWh · {num(hoursPerYear(line), 0)}
            {NB}h a year
          </span>
        </header>
        <div className="lab-cost__grid">
          <CostFig label="Per cycle" get={(c) => [costPerCycle(c.test), costPerCycle(c.base)]} fmt={(v) => money(v, currency, v < 0.1 ? 4 : 3)} />
          <CostFig label="Per hour" get={(c) => [costPerHour(c.test), costPerHour(c.base)]} fmt={(v) => money(v, currency, 2)} />
          <CostFig label="Per year" get={(c) => [costPerYear(c.test, line), costPerYear(c.base, line)]} fmt={(v) => money(v, currency, 0)} big />
        </div>
      </section>

      <JointTable />
    </div>
  );
}

/** While the test copy stands still, lower figures are not an improvement. */
function calm(v: Verdict, ctx: LabContext): Verdict {
  return v === 'better' && testDown(ctx) ? 'same' : v;
}

/** "in 34 s": shown where a per-cycle figure waits for the first completed cycle. */
function waitText(ctx: LabContext): string {
  if (testDown(ctx)) return DASH;
  const t = ctx.session?.test;
  const sec = t ? secondsToCycleEnd(t) : NaN;
  return Number.isFinite(sec) ? `in ${num(Math.max(1, sec), 0)}${NB}s` : DASH;
}

/* ── Cycle ring: progress to the next per-cycle update ─────────────────────── */

const R = 5.5;
const CIRC = 2 * Math.PI * R;

function CycleRing() {
  const ctx = useLab();
  const arc = useRef<SVGCircleElement>(null);
  const wrap = useRef<SVGSVGElement>(null);
  useLive(() => {
    const t = ctx.session?.test;
    if (!t || !arc.current) return;
    const p = t.state.task.progress;
    const v = Number.isFinite(p) ? Math.max(0, Math.min(1, p)) : 0;
    arc.current.style.strokeDashoffset = String(CIRC * (1 - v));
    setClass(wrap.current, cx('lab-ring', stale(ctx) && 'is-stale'));
  });
  return (
    <svg ref={wrap} className="lab-ring" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <circle cx="7" cy="7" r={R} className="lab-ring__bg" />
      <circle ref={arc} cx="7" cy="7" r={R} className="lab-ring__arc" strokeDasharray={CIRC} strokeDashoffset={CIRC} transform="rotate(-90 7 7)" />
    </svg>
  );
}

function Kind({ perCycle }: { perCycle?: boolean }) {
  return perCycle ? (
    <span className="lab-kind" title="Updates once per completed cycle. The ring shows the cycle in progress.">
      <CycleRing />
    </span>
  ) : (
    <span className="lab-kind" title="Live: reacts at once">
      <span className="lab-live" />
    </span>
  );
}

/* ── One robot figure: test · baseline · change ────────────────────────────── */

function MetricRow({
  label,
  sub,
  unit,
  get,
  fmt,
  rule,
  perCycle,
  live,
}: {
  label: string;
  sub?: string;
  unit: string;
  get: Pair;
  fmt: (v: number) => string;
  rule: Rule;
  perCycle?: boolean;
  live?: boolean;
}) {
  const ctx = useLab();
  const row = useRef<HTMLDivElement>(null);
  const tEl = useRef<HTMLSpanElement>(null);
  const bEl = useRef<HTMLSpanElement>(null);
  const dEl = useRef<HTMLSpanElement>(null);
  const rEl = useRef<HTMLSpanElement>(null);
  const et = useRef(new Eased());
  const eb = useRef(new Eased());
  useLive((now, dt) => {
    if (!ctx.session) return;
    ctx.snap.update(now);
    const [t, b] = get(ctx);
    const vt = et.current.step(t, dt);
    const vb = eb.current.step(b, dt);
    setText(tEl.current, Number.isFinite(vt) ? fmt(vt) : perCycle ? waitText(ctx) : DASH);
    setText(bEl.current, Number.isFinite(vb) ? fmt(vb) : DASH);
    const v = calm(verdict(t, b, rule), ctx);
    const parts = deltaParts(vt, vb, rule);
    const showAbs = rule.absFirst || !parts.rel;
    const main = showAbs ? parts.abs : parts.rel;
    const zero = !/^[+−]/.test(main);
    setText(dEl.current, zero ? '' : main);
    setText(rEl.current, showAbs || v === 'same' ? '' : parts.abs);
    setClass(row.current, cx('lab-m', `is-${v}`, perCycle && stale(ctx) && 'is-stale', live && 'is-live', !Number.isFinite(vt) && 'is-wait'));
  });
  return (
    <div className="lab-m" ref={row}>
      <span className="lab-m__label" title={sub}>
        <Kind perCycle={perCycle} />
        <span>{label}</span>
      </span>
      <span className="lab-m__t">
        <span ref={tEl}>{DASH}</span>
        <span className="lab-m__u">{unit}</span>
      </span>
      <span className="lab-m__b" ref={bEl}>
        {DASH}
      </span>
      <span className="lab-m__d">
        <span className="lab-m__dot" />
        <span className="lab-m__dm" ref={dEl} />
        <span className="lab-m__r" ref={rEl} />
      </span>
    </div>
  );
}

function CostFig({ label, get, fmt, big }: { label: string; get: Pair; fmt: (v: number) => string; big?: boolean }) {
  const ctx = useLab();
  const box = useRef<HTMLDivElement>(null);
  const tEl = useRef<HTMLSpanElement>(null);
  const bEl = useRef<HTMLSpanElement>(null);
  const dEl = useRef<HTMLSpanElement>(null);
  const et = useRef(new Eased());
  const eb = useRef(new Eased());
  useLive((_now, dt) => {
    if (!ctx.session) return;
    const [t, b] = get(ctx);
    const vt = et.current.step(t, dt);
    const vb = eb.current.step(b, dt);
    setText(tEl.current, Number.isFinite(vt) ? fmt(vt) : waitText(ctx));
    setText(bEl.current, Number.isFinite(vb) ? fmt(vb) : DASH);
    const v = calm(verdict(t, b, RULES.money), ctx);
    const parts = deltaParts(vt, vb, RULES.money);
    setText(dEl.current, /^[+−×]/.test(parts.rel) ? parts.rel : '');
    setClass(box.current, cx('lab-cfig', big && 'lab-cfig--big', `is-${v}`, stale(ctx) && 'is-stale', !Number.isFinite(vt) && 'is-wait'));
  });
  return (
    <div className="lab-cfig" ref={box}>
      <span className="micro">{label}</span>
      <span className="lab-cfig__t" ref={tEl}>
        {DASH}
      </span>
      <span className="lab-cfig__row">
        <span className="lab-cfig__b mono" ref={bEl} />
        <span className="lab-cfig__d mono">
          <span className="lab-m__dot" />
          <span ref={dEl} />
        </span>
      </span>
    </div>
  );
}

/* ── Joints ────────────────────────────────────────────────────────────────── */

function JointTable() {
  const ctx = useLab();
  const sel = ctx.view((s) => s.joint);
  const spec = ctx.m.spec;
  const abb = ctx.m.abb;
  return (
    <section className="lab-jt">
      <header className="lab-jt__head">
        <span className="micro">Joints</span>
        <span className="lab-jt__hint mono">click a joint for every figure</span>
      </header>
      <div className="lab-jt__cols mono" aria-hidden="true">
        <span />
        <span>Load vs limit</span>
        <span>Current</span>
        <span>Winding</span>
        <span className="lab-jc--fric">Friction</span>
        <span>Gear life</span>
      </div>
      {spec.joints.map((js) => {
        const j = js.index;
        const open = sel === j;
        return (
          <div key={j} className={cx('lab-jrow', open && 'is-open')}>
            <button type="button" className="lab-jrow__main" onClick={() => ctx.view.setState(open ? { joint: -1, focus: false } : { joint: j, focus: true })} aria-expanded={open}>
              <span className="lab-jrow__tag mono">{js.tag}</span>
              <LoadBar j={j} />
              <JCell get={(c) => [c.snap.t.joints[j].current, c.snap.b.joints[j].current]} fmt={(v) => num(v, v < 10 ? 2 : 1)} unit="A" rule={RULES.current} />
              <JCell get={(c) => [c.test.state.joints[j].tempWinding, c.base.state.joints[j].tempWinding]} fmt={(v) => num(v, 1)} unit="°C" rule={RULES.temp} limit={j} />
              <JCell cls="lab-jc--fric" get={(c) => [c.snap.t.joints[j].friction, c.snap.b.joints[j].friction]} fmt={(v) => num(v, abb ? 0 : 1)} unit="N·m" rule={abb ? RULES.frictionK : RULES.friction} />
              <JCell get={(c) => [c.test.state.joints[j].gearLifeHours, c.base.state.joints[j].gearLifeHours]} fmt={lifeShort} unit="h" rule={RULES.life} perCycle />
            </button>
            {open && <JointDetail j={j} />}
          </div>
        );
      })}
    </section>
  );
}

function lifeShort(h: number): string {
  if (!Number.isFinite(h)) return DASH;
  if (h >= 999_000) return '≥1M';
  if (h >= 10_000) return `${num(h / 1000, h >= 100_000 ? 0 : 1)}k`;
  return num(h, 0);
}

function JCell({
  get,
  fmt,
  unit,
  rule,
  perCycle,
  limit,
  cls,
}: {
  get: Pair;
  fmt: (v: number) => string;
  unit: string;
  rule: Rule;
  perCycle?: boolean;
  limit?: number;
  cls?: string;
}) {
  const ctx = useLab();
  const box = useRef<HTMLSpanElement>(null);
  const tEl = useRef<HTMLSpanElement>(null);
  const bEl = useRef<HTMLSpanElement>(null);
  const dEl = useRef<HTMLSpanElement>(null);
  const et = useRef(new Eased());
  const eb = useRef(new Eased());
  useLive((now, dt) => {
    if (!ctx.session) return;
    ctx.snap.update(now);
    const [t, b] = get(ctx);
    const vt = et.current.step(t, dt);
    const vb = eb.current.step(b, dt);
    setText(tEl.current, Number.isFinite(vt) ? fmt(vt) : DASH);
    setText(bEl.current, Number.isFinite(vb) ? fmt(vb) : DASH);
    const v = calm(verdict(t, b, rule), ctx);
    setText(dEl.current, v === 'same' ? '' : shortDelta(vt, vb, rule));
    let lim = '';
    if (limit !== undefined) {
      const js = ctx.m.spec.joints[limit];
      if (Number.isFinite(t) && js) lim = t >= js.tempStopC - 0.5 ? 'is-over' : t >= js.tempWarnC ? 'is-warn' : '';
    }
    setClass(box.current, cx('lab-jc', cls, `is-${v}`, perCycle && stale(ctx) && 'is-stale', lim));
  });
  return (
    <span className={cx('lab-jc', cls)} ref={box}>
      <span className="lab-jc__t">
        <span ref={tEl}>{DASH}</span>
        {unit && <span className="lab-jc__u">{unit}</span>}
      </span>
      <span className="lab-jc__sub mono">
        <span className="lab-jc__b" ref={bEl} />
        <span className="lab-jc__d" ref={dEl} />
      </span>
    </span>
  );
}

/** Load as RMS torque over 3 s against the rating; the peak against the torque limit. */
function LoadBar({ j }: { j: number }) {
  const ctx = useLab();
  const js = ctx.m.spec.joints[j];
  const maxR = js && js.ratedTorque > 0 ? js.maxTorque / js.ratedTorque : 2;
  const scale = Math.max(1.2, maxR * 1.04);
  const fill = useRef<HTMLSpanElement>(null);
  const pk = useRef<HTMLSpanElement>(null);
  const bt = useRef<HTMLSpanElement>(null);
  const txt = useRef<HTMLSpanElement>(null);
  const box = useRef<HTMLSpanElement>(null);
  const et = useRef(new Eased());
  const ep = useRef(new Eased());
  const eb = useRef(new Eased());
  useLive((now, dt) => {
    if (!ctx.session) return;
    ctx.snap.update(now);
    const t = ctx.snap.t.joints[j];
    const b = ctx.snap.b.joints[j];
    const vt = et.current.step(t.load, dt, 0.3);
    const vp = ep.current.step(t.peak, dt, 0.3);
    const vb = eb.current.step(b.load, dt, 0.3);
    const f = (x: number) => (Number.isFinite(x) ? Math.max(0, Math.min(1, x / scale)) : 0);
    if (fill.current) fill.current.style.transform = `scaleX(${f(vt).toFixed(4)})`;
    if (pk.current) pk.current.style.left = `${(f(vp) * 100).toFixed(2)}%`;
    if (bt.current) bt.current.style.left = `${(f(vb) * 100).toFixed(2)}%`;
    setText(txt.current, Number.isFinite(vt) ? `${num(vt * 100, 0)}${NB}%` : DASH);
    const over = vp >= maxR * 0.98 ? 'is-stop' : vt >= 1.05 ? 'is-warn' : verdict(t.load, b.load, RULES.load) === 'worse' ? 'is-worse' : '';
    setClass(box.current, cx('lab-load', over));
  });
  return (
    <span className="lab-load" ref={box} title={`RMS torque over 3 s as % of the rated ${num(js?.ratedTorque, 0)} N·m. Ticks: rated (amber) and peak torque limit (orange); blue = baseline; thin line = test peak.`}>
      <span className="lab-load__track">
        <span className="lab-load__fill" ref={fill} />
        <span className="lab-load__mark lab-load__mark--warn" style={{ left: `${(1 / scale) * 100}%` }} />
        <span className="lab-load__mark lab-load__mark--stop" style={{ left: `${(maxR / scale) * 100}%` }} />
        <span className="lab-load__base" ref={bt} />
        <span className="lab-load__peak" ref={pk} />
      </span>
      <span className="lab-load__v" ref={txt}>
        {DASH}
      </span>
    </span>
  );
}

/* ── Selected joint, every figure in full ──────────────────────────────────── */

function JointDetail({ j }: { j: number }) {
  const ctx = useLab();
  const js = ctx.m.spec.joints[j];
  const abb = ctx.m.abb;
  const health = (r: RobotSim) => {
    let w = 0;
    const d = r.state.joints[j]?.damage ?? {};
    for (const k in d) {
      const x = d[k as keyof typeof d];
      if (typeof x === 'number' && x > w) w = x;
    }
    return (1 - Math.min(1, w)) * 100;
  };
  return (
    <div className="lab-jd">
      <p className="lab-jd__title">
        {js.label}
        <span className="mono">
          {' '}
          · rated {num(js.ratedTorque, 0)}
          {NB}N·m · limit {num(js.maxTorque, 0)}
          {NB}N·m · winding warn {js.tempWarnC}
          {NB}°C, stop {js.tempStopC}
          {NB}°C
        </span>
      </p>
      <WindingGauge j={j} />
      <div className="lab-jd__grid">
        <DFig label="Load, last cycle" perCycle unit="%" rule={RULES.load} get={(c) => [c.test.state.joints[j].loadFactor * 100, c.base.state.joints[j].loadFactor * 100]} fmt={(v) => num(v, 0)} />
        <DFig label="Peak torque" unit="% of limit" rule={RULES.load} get={(c) => [(c.snap.t.joints[j].peak / (js.maxTorque / js.ratedTorque)) * 100, (c.snap.b.joints[j].peak / (js.maxTorque / js.ratedTorque)) * 100]} fmt={(v) => num(v, 0)} />
        <DFig label="Following error" unit="mrad" rule={RULES.follow} get={(c) => [c.snap.t.joints[j].follow, c.snap.b.joints[j].follow]} fmt={(v) => num(v, v < 1 ? 3 : 2)} />
        <DFig label="Housing" unit="°C" rule={RULES.temp} get={(c) => [c.test.state.joints[j].tempHousing, c.base.state.joints[j].tempHousing]} fmt={(v) => num(v, 1)} />
        <DFig label="Friction" unit="N·m" rule={abb ? RULES.frictionK : RULES.friction} get={(c) => [c.snap.t.joints[j].friction, c.snap.b.joints[j].friction]} fmt={(v) => num(v, abb ? 0 : 1)} />
        <DFig label="Backlash" unit="arcmin" rule={RULES.backlash} get={(c) => [c.test.state.joints[j].backlashArcmin, c.base.state.joints[j].backlashArcmin]} fmt={(v) => num(v, 2)} />
        <DFig label="Vibration" unit="mm/s" rule={RULES.vibration} get={(c) => [c.test.state.joints[j].vibrationMmS, c.base.state.joints[j].vibrationMmS]} fmt={(v) => num(v, 2)} />
        <DFig label="Gear life" perCycle unit="h" rule={RULES.life} get={(c) => [c.test.state.joints[j].gearLifeHours, c.base.state.joints[j].gearLifeHours]} fmt={(v) => lifeText(v).replace(/\s?h$/, '')} />
        <DFig label="Rated life used" unit="%" rule={{ worse: 'up', abs: 0.5, dp: 1, unit: '%', absFirst: true }} get={(c) => [c.test.state.joints[j].gearLifeUsed * 100, c.base.state.joints[j].gearLifeUsed * 100]} fmt={(v) => num(v, 1)} />
        <DFig label="Condition" unit="%" rule={RULES.health} get={(c) => [health(c.test), health(c.base)]} fmt={(v) => num(v, 0)} />
      </div>
      {abb && j === 1 && <p className="lab-jd__note">Axis 2 carries the balancer: its force shows in this joint's load.</p>}
    </div>
  );
}

function DFig({ label, unit, get, fmt, rule, perCycle }: { label: ReactNode; unit: string; get: Pair; fmt: (v: number) => string; rule: Rule; perCycle?: boolean }) {
  const ctx = useLab();
  const box = useRef<HTMLDivElement>(null);
  const tEl = useRef<HTMLSpanElement>(null);
  const bEl = useRef<HTMLSpanElement>(null);
  const dEl = useRef<HTMLSpanElement>(null);
  const et = useRef(new Eased());
  const eb = useRef(new Eased());
  useLive((now, dt) => {
    if (!ctx.session) return;
    ctx.snap.update(now);
    const [t, b] = get(ctx);
    const vt = et.current.step(t, dt);
    const vb = eb.current.step(b, dt);
    setText(tEl.current, Number.isFinite(vt) ? fmt(vt) : DASH);
    setText(bEl.current, Number.isFinite(vb) ? fmt(vb) : DASH);
    const v = calm(verdict(t, b, rule), ctx);
    const p = deltaParts(vt, vb, rule);
    setText(dEl.current, v === 'same' ? '' : rule.absFirst || !p.rel ? p.abs : p.rel);
    setClass(box.current, cx('lab-df', `is-${v}`, perCycle && stale(ctx) && 'is-stale'));
  });
  return (
    <div className="lab-df" ref={box}>
      <span className="lab-df__label">
        {label}
        {perCycle && (
          <span className="lab-df__pc">
            <CycleRing />
          </span>
        )}
      </span>
      <span className="lab-df__t">
        <span ref={tEl}>{DASH}</span>
        <span className="lab-df__u">{unit}</span>
      </span>
      <span className="lab-df__sub mono">
        <span className="lab-df__b" ref={bEl} />
        <span className="lab-df__d" ref={dEl} />
      </span>
    </div>
  );
}

/** Winding temperature on a scale from the room to the stop limit, with the warn and stop marks. */
function WindingGauge({ j }: { j: number }) {
  const ctx = useLab();
  const js = ctx.m.spec.joints[j];
  const fill = useRef<HTMLSpanElement>(null);
  const base = useRef<HTMLSpanElement>(null);
  const txt = useRef<HTMLSpanElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const et = useRef(new Eased());
  const eb = useRef(new Eased());
  const lo = Math.min(0, Math.floor(ctx.store.nominalNum('ambient', 20) - 20));
  const hi = js.tempStopC + 10;
  const f = (v: number) => (Number.isFinite(v) ? Math.max(0, Math.min(1, (v - lo) / (hi - lo))) : 0);
  useLive((_n, dt) => {
    if (!ctx.session) return;
    const t = et.current.step(ctx.test.state.joints[j].tempWinding, dt);
    const b = eb.current.step(ctx.base.state.joints[j].tempWinding, dt);
    if (fill.current) fill.current.style.transform = `scaleX(${f(t).toFixed(4)})`;
    if (base.current) base.current.style.left = `${(f(b) * 100).toFixed(2)}%`;
    setText(txt.current, Number.isFinite(t) ? `${num(t, 1)}${NB}°C` : DASH);
    setClass(box.current, cx('lab-wg', t >= js.tempStopC - 0.5 ? 'is-over' : t >= js.tempWarnC ? 'is-warn' : ''));
  });
  return (
    <div className="lab-wg" ref={box}>
      <span className="lab-wg__label micro">Winding</span>
      <span className="lab-wg__track">
        <span className="lab-wg__fill" ref={fill} />
        <span className="lab-wg__mark lab-wg__mark--warn" style={{ left: `${f(js.tempWarnC) * 100}%` }} title={`Warning at ${js.tempWarnC} °C`} />
        <span className="lab-wg__mark lab-wg__mark--stop" style={{ left: `${f(js.tempStopC) * 100}%` }} title={`Stop at ${js.tempStopC} °C`} />
        <span className="lab-wg__base" ref={base} />
      </span>
      <span className="lab-wg__v" ref={txt}>
        {DASH}
      </span>
    </div>
  );
}
