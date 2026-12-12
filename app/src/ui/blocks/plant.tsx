/**
 * Plant blocks for the Overview: KPI cards, needs attention (or the calm "closest to a limit" view),
 * fleet health tiles, plant power over time, environment cards, lines, recent events.
 */
import type { ReactNode } from 'react';
import { getEngine, getOps } from '../../app/runtime';
import { useUi } from '../../app/uiStore';
import type { PlantEvent, RobotSim } from '../../sim/contract';
import { LAYOUT } from '../../sim/layout';
import { Sparkline } from '../charts/Sparkline';
import { TrendChart } from '../charts/TrendChart';
import { NB, dev, devFrac, money, num, pct, stamp, u } from '../lib/format';
import { goRobot } from '../lib/nav';
import { plantSeries, type PlantSignal } from '../lib/plantHistory';
import { cycleResidual, lineName, robotShort, robots, safe, sortFindings, useRevision } from '../lib/sim';
import { MODE, healthTone, type Tone } from '../lib/words';
import { Card, Dot, HealthBar, JointStrip, Micro, cx } from '../components/Primitives';
import { FindingsList } from './findings';

/* ── Counts ────────────────────────────────────────────────────────────────── */

export function modeCounts(list: RobotSim[] = robots()) {
  let running = 0;
  let reduced = 0;
  let stopped = 0;
  let service = 0;
  for (const r of list) {
    const m = r.state.mode;
    if (m === 'running') running++;
    else if (m === 'reduced') reduced++;
    else if (m === 'maintenance') service++;
    else stopped++;
  }
  return { running, reduced, stopped, service, total: list.length };
}

/* ── KPI cards ─────────────────────────────────────────────────────────────── */

function Kpi({ label, children, tone, className }: { label: string; children: ReactNode; tone?: Tone; className?: string }) {
  return (
    <section className={cx('kcard', tone && tone !== 'ok' && `kcard--${tone}`, className)}>
      <Micro>{label}</Micro>
      {children}
    </section>
  );
}

export function KpiCards() {
  const k = getOps().kpis;
  const all = robots();
  const c = modeCounts(all);
  const moving = c.running + c.reduced;
  const powerDev = devFrac(k.powerKW, k.powerExpectedKW);
  const cur = k.currency;
  return (
    <>
      <Kpi label="Robots running" tone={c.stopped > 0 ? 'alert' : c.reduced > 0 ? 'warn' : 'ok'}>
        <span className="kcard__value">
          {moving}
          <span className="kcard__of">/{all.length}</span>
        </span>
        <span className="kcard__robots" aria-hidden="true">
          {all.map((r) => (
            <span key={r.id} className={`kcard__robot kcard__robot--${MODE[r.state.mode].tone}`} title={`${r.id} · ${MODE[r.state.mode].label}`} />
          ))}
        </span>
        <span className="kcard__sub">
          {c.reduced || c.stopped || c.service
            ? [c.reduced && `${c.reduced} at reduced speed`, c.stopped && `${c.stopped} stopped`, c.service && `${c.service} in service`]
                .filter(Boolean)
                .join(' · ')
            : 'all at programmed speed'}
        </span>
      </Kpi>
      <Kpi label="Availability" tone={k.availability < 0.85 ? 'alert' : k.availability < 0.97 ? 'warn' : 'ok'}>
        <span className="kcard__value">
          {num(k.availability * 100, 0)}
          <span className="kcard__unit">%</span>
        </span>
        <span className="kbar">
          <span style={{ transform: `scaleX(${Number.isFinite(k.availability) ? Math.max(0, Math.min(1, k.availability)) : 0})` }} />
        </span>
        <span className="kcard__sub">performance {pct(k.performance)}</span>
      </Kpi>
      <Kpi label="Plant power" tone={Math.abs(powerDev) > 0.1 ? 'alert' : 'ok'}>
        <span className="kcard__value">
          {num(k.powerKW, k.powerKW < 100 ? 1 : 0)}
          <span className="kcard__unit">kW</span>
        </span>
        <span className={cx('kcard__sub', Math.abs(powerDev) > 0.08 && 't-alert')}>
          twin {num(k.powerExpectedKW, 1)}
          {NB}kW · {dev(k.powerKW, k.powerExpectedKW)}
        </span>
        <Sparkline get={() => plantSeries('powerKW')} height={22} minSpan={0.5} />
      </Kpi>
      <Kpi label="Energy cost">
        <span className="kcard__value">
          {money(k.energyCostHour, cur, 2)}
          <span className="kcard__unit">/h</span>
        </span>
        <span className="kcard__sub">
          {money(k.energyCostHour * 24, cur, 0)} per day at this rate · {money(k.pricePerKWh, cur, 3)}/kWh
        </span>
      </Kpi>
      <Kpi label="Throughput · per hour" className="kcard--wide">
        <div className="tput">
          {LAYOUT.lines.map((l) => {
            const t = k.throughput[l.id];
            const actual = t?.actual ?? NaN;
            const planned = t?.planned ?? l.plannedUnitsPerHour;
            const ratio = planned > 0 ? actual / planned : NaN;
            const tone: Tone = !Number.isFinite(ratio) ? 'off' : ratio >= 0.97 ? 'ok' : ratio >= 0.85 ? 'warn' : 'alert';
            return (
              <div key={l.id} className="tput__row">
                <span className="tput__line mono">{l.id}</span>
                <span className="tput__nums">
                  <span className={cx('tput__actual', tone !== 'ok' && `t-${tone}`)}>{num(actual, 0)}</span>
                  <span className="tput__plan">/ {num(planned, 0)}</span>
                </span>
                <span className="tput__bar">
                  <span className={`t-bg-${tone}`} style={{ transform: `scaleX(${Number.isFinite(ratio) ? Math.min(1, Math.max(0, ratio)) : 0})` }} />
                </span>
                <span className="tput__prod">{l.product.toLowerCase()}</span>
              </div>
            );
          })}
        </div>
      </Kpi>
    </>
  );
}

/* ── Needs attention ───────────────────────────────────────────────────────── */

/** Open findings ranked by stage; when there are none, the measurements closest to a limit. */
export function AttentionCard() {
  useRevision();
  const findings = sortFindings(getOps().findings);
  return (
    <Card
      label="Needs attention"
      meta={<span className={cx('mono card__meta-text', findings.length > 0 && 't-alert')}>{findings.length ? `${findings.length} open` : 'all clear'}</span>}
      flush
      className="attention"
    >
      {findings.length > 0 ? (
        <>
          <FindingsList list={findings.slice(0, 6)} />
          {findings.length < 4 && (
            <div className="allclear allclear--more">
              <span className="micro">Closest to a limit elsewhere</span>
              <ClosestToLimit />
            </div>
          )}
        </>
      ) : (
        <div className="allclear">
          <div className="allclear__head">
            <span className="allclear__mark">
              <Dot tone="ok" />
            </span>
            <span>
              <span className="allclear__title">Every robot matches its twin.</span>
              <span className="allclear__sub">No open findings. Closest to a limit right now:</span>
            </span>
          </div>
          <ClosestToLimit />
        </div>
      )}
    </Card>
  );
}

/**
 * What is closest to a limit right now, one line per kind: highest load, hottest winding (against its
 * warning level), most used gearbox, largest deviation of the motor current from the twin.
 */
export function ClosestToLimit() {
  /** `frac` is the share of the item's own limit; `warnAt` / `alertAt` are real thresholds on that share (Infinity = never). */
  type Item = { key: string; kind: string; robot: RobotSim; joint: number; value: string; frac: number; warnAt: number; alertAt: number };
  const best: Record<string, Item> = {};
  const offer = (it: Item) => {
    if (!Number.isFinite(it.frac)) return;
    const cur = best[it.kind];
    if (!cur || it.frac > cur.frac) best[it.kind] = it;
  };
  const capPct = (x: number, max = 2) => (x > max ? `over ${pct(max)}` : pct(x));
  for (const r of robots()) {
    r.state.joints.forEach((j, i) => {
      const js = r.spec.joints[i];
      if (!js) return;
      const amb = r.env.ambientC;
      // Load against the continuous rating: amber above it, orange well above it.
      offer({ key: `l:${r.id}:${i}`, kind: 'Highest load', robot: r, joint: i, value: `${capPct(j.loadFactor)} of rating`, frac: j.loadFactor, warnAt: 1, alertAt: 1.25 });
      // Winding against the controller's warning level: amber close to it, orange at it.
      offer({
        key: `t:${r.id}:${i}`,
        kind: 'Hottest winding',
        robot: r,
        joint: i,
        value: `${num(j.tempWinding, 0)} of ${js.tempWarnC}${NB}°C warning`,
        frac: (j.tempWinding - amb) / Math.max(1, js.tempWarnC - amb),
        warnAt: 0.9,
        alertAt: 1,
      });
      // Gear life used is a planning figure, not an alarm: always calm.
      offer({
        key: `g:${r.id}:${i}`,
        kind: 'Most used gearbox',
        robot: r,
        joint: i,
        value: j.gearLifeUsed >= 1 ? 'rated life reached' : `${pct(j.gearLifeUsed)} of rated life`,
        frac: j.gearLifeUsed,
        warnAt: Infinity,
        alertAt: Infinity,
      });
      // Motor current against the twin: amber from 10 %, orange from 20 % off.
      const res = cycleResidual(r, i);
      offer({ key: `d:${r.id}:${i}`, kind: 'Furthest from its twin', robot: r, joint: i, value: `current ${capPct(res, 1)} off the twin`, frac: res / 0.2, warnAt: 0.5, alertAt: 1 });
    });
  }
  const order = ['Highest load', 'Hottest winding', 'Most used gearbox', 'Furthest from its twin'];
  const top = order.map((k) => best[k]).filter(Boolean) as Item[];
  return (
    <ul className="closest">
      {top.map((it) => {
        const tone: Tone = it.frac >= it.alertAt ? 'alert' : it.frac >= it.warnAt ? 'warn' : 'ok';
        return (
          <li key={it.kind}>
            <button type="button" className="closest__row" onClick={() => goRobot(it.robot.id, 'signals')}>
              <span className="closest__kind">{it.kind}</span>
              <span className="closest__where">
                <span className="mono">{it.robot.id}</span> {it.robot.spec.joints[it.joint]?.label}
              </span>
              <span className="closest__bar">
                <span className={`t-bg-${tone === 'ok' ? 'ink' : tone}`} style={{ transform: `scaleX(${Math.max(0.02, Math.min(1, it.frac))})` }} />
              </span>
              <span className={cx('closest__v num', tone !== 'ok' && `t-${tone}`)}>{it.value}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/* ── Fleet health tiles ────────────────────────────────────────────────────── */

export function FleetHealthCard() {
  useRevision();
  const ops = getOps();
  const hover = useUi((s) => s.hoverRobotId);
  return (
    <Card label="Fleet health" meta={<span className="mono card__meta-text">health · joints</span>}>
      <div className="fhealth">
        {robots().map((r) => {
          const h = safe(() => ops.robotHealth(r.id), NaN);
          const joints = r.state.joints.map((_, i) => safe(() => ops.jointHealth(r.id, i), NaN));
          const m = MODE[r.state.mode];
          const f = sortFindings(ops.findings.filter((x) => x.robotId === r.id))[0];
          const bad = f && f.stage !== 'watch';
          return (
            <button
              key={r.id}
              type="button"
              className={cx('fhealth__tile', (bad || m.tone === 'alert') && 'is-alert', hover === r.id && 'is-hover')}
              onClick={() => goRobot(r.id, f ? 'health' : 'summary')}
              onMouseEnter={() => useUi.getState().setHover(r.id)}
              onMouseLeave={() => useUi.getState().setHover(null)}
            >
              <span className="fhealth__top">
                <span className="fhealth__id mono">{r.id}</span>
                <span className="fhealth__name">{robotShort(r)}</span>
                <Dot tone={m.tone} />
              </span>
              <span className={cx('fhealth__h num', `t-${healthTone(h)}`)}>{pct(h)}</span>
              <HealthBar value={h} thin />
              <JointStrip values={joints} />
              <span className={cx('fhealth__state', m.tone !== 'ok' && `t-${m.tone}`, bad && 't-alert')}>{f ? f.title : m.short}</span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}

/* ── Plant power over time ─────────────────────────────────────────────────── */

export function PlantPowerCard({ height = 180 }: { height?: number }) {
  const k = getOps().kpis;
  return (
    <Card
      label="Plant power · measured vs twin"
      meta={
        <span className="mono card__meta-text">
          now {num(k.powerKW, 1)} kW · twin {num(k.powerExpectedKW, 1)} kW
        </span>
      }
    >
      <TrendChart
        dp={1}
        minSpan={1}
        height={height}
        fps={2}
        emptyText="Collecting plant power"
        lines={[
          { get: () => plantSeries('powerKW'), tone: 'ink', label: '' },
          { get: () => plantSeries('powerExpectedKW'), tone: 'twin', label: 'twin' },
        ]}
      />
    </Card>
  );
}

/* ── Environment ───────────────────────────────────────────────────────────── */

function envLimits() {
  const rs = robots();
  return {
    ambMax: rs.length ? Math.min(...rs.map((r) => r.spec.ambientMaxC)) : 45,
    ambMin: rs.length ? Math.max(...rs.map((r) => r.spec.ambientMinC)) : 5,
    tolMinus: rs.length ? Math.min(...rs.map((r) => r.spec.supply.tolMinusPct)) : 10,
    tolPlus: rs.length ? Math.min(...rs.map((r) => r.spec.supply.tolPlusPct)) : 10,
  };
}

export interface EnvTileDef {
  key: string;
  label: string;
  value: string;
  unit: string;
  state: string;
  tone: Tone;
  series: PlantSignal;
  band: [number, number];
  k?: number;
  minSpan: number;
  range: string;
}

export function envTiles(): EnvTileDef[] {
  const k = getOps().kpis;
  const lim = envLimits();
  const supplyPct = k.supplyPu * 100;
  const amb = k.ambientC;
  const ambTone: Tone = amb > lim.ambMax || amb < lim.ambMin ? 'alert' : amb > 35 || amb < 10 ? 'warn' : 'ok';
  const hum = k.humidityPct;
  const humTone: Tone = hum >= 90 ? 'alert' : hum >= 80 || hum < 15 ? 'warn' : 'ok';
  const supOut = supplyPct < 100 - lim.tolMinus || supplyPct > 100 + lim.tolPlus;
  const supTone: Tone = supOut ? 'alert' : Math.abs(supplyPct - 100) > 5 ? 'warn' : 'ok';
  const vib = k.floorVibrationMmS;
  const vibTone: Tone = vib >= 4.5 ? 'alert' : vib >= 2.8 ? 'warn' : 'ok';
  return [
    {
      key: 'amb',
      label: 'Room temperature',
      value: num(amb, 1),
      unit: '°C',
      state: ambTone === 'alert' ? 'Out of range' : ambTone === 'warn' ? (amb > 35 ? 'Hot' : 'Cold') : 'Normal',
      tone: ambTone,
      series: 'ambientC',
      band: [15, 30],
      minSpan: 2,
      range: `robots rated ${lim.ambMin}–${lim.ambMax}${NB}°C`,
    },
    {
      key: 'hum',
      label: 'Humidity',
      value: num(hum, 0),
      unit: '%',
      state: humTone === 'alert' ? 'Condensing risk' : humTone === 'warn' ? (hum < 15 ? 'Dry' : 'Humid') : 'Normal',
      tone: humTone,
      series: 'humidityPct',
      band: [30, 70],
      minSpan: 4,
      range: 'relative, below 90 % non-condensing',
    },
    {
      key: 'sup',
      label: 'Supply voltage',
      value: num(supplyPct, 1),
      unit: '% of nominal',
      state: supTone === 'alert' ? (supplyPct < 100 ? 'Under-voltage' : 'Over-voltage') : supTone === 'warn' ? (supplyPct < 100 ? 'Low' : 'High') : 'Normal',
      tone: supTone,
      series: 'supplyPu',
      band: [95, 105],
      k: 100,
      minSpan: 2,
      range: `tolerance −${lim.tolMinus} / +${lim.tolPlus}${NB}%`,
    },
    {
      key: 'vib',
      label: 'Floor vibration',
      value: num(vib, vib < 10 ? 2 : 1),
      unit: 'mm/s',
      state: vibTone === 'alert' ? 'Severe' : vibTone === 'warn' ? 'Raised' : 'Calm',
      tone: vibTone,
      series: 'floorVibrationMmS',
      band: [0, 1.4],
      minSpan: 0.6,
      range: 'RMS at the robot bases',
    },
  ];
}

/** One environment card (room temperature, humidity, supply, floor vibration) with its trend. */
export function EnvCard({ t }: { t: EnvTileDef }) {
  return (
    <section className={cx('envcard', t.tone !== 'ok' && `envcard--${t.tone}`)}>
      <div className="envcard__top">
        <Micro>{t.label}</Micro>
        <span className={cx('envcard__state', t.tone !== 'ok' && `t-${t.tone}`)}>
          <Dot tone={t.tone} />
          {t.state}
        </span>
      </div>
      <span className="envcard__value">
        {t.value}
        <span className="envcard__unit">{t.unit}</span>
      </span>
      <Sparkline
        get={() => plantSeries(t.series)}
        band={t.band}
        tone={t.tone === 'ok' ? 'ink' : t.tone === 'warn' ? 'warn' : 'alert'}
        height={30}
        minSpan={t.minSpan}
        k={t.k ?? 1}
      />
      <span className="envcard__range">{t.range}</span>
    </section>
  );
}

/* ── Lines ─────────────────────────────────────────────────────────────────── */

export function LinesCard() {
  const k = getOps().kpis;
  return (
    <Card label="Lines" meta={<span className="mono card__meta-text">{LAYOUT.lines.length} lines</span>} flush>
      <ul className="lines">
        {LAYOUT.lines.map((l) => {
          const list = robots().filter((r) => r.lineId === l.id);
          const c = modeCounts(list);
          const power = list.reduce((a, r) => a + r.state.powerW, 0) / 1000;
          const t = k.throughput[l.id];
          return (
            <li key={l.id} className="lines__row">
              <span className="lines__name">
                <span className="lines__title">{lineName(l.id)}</span>
                <span className="lines__sub">
                  {list.length} × {list[0]?.spec.displayName ?? '–'} · {l.product.toLowerCase()}
                </span>
              </span>
              <span className="lines__fig">
                <Micro>Running</Micro>
                <span className={cx('num', c.stopped > 0 && 't-alert')}>
                  {c.running + c.reduced}/{list.length}
                </span>
              </span>
              <span className="lines__fig">
                <Micro>Units/h</Micro>
                <span className="num">
                  {num(t?.actual, 0)} <span className="muted">/ {num(t?.planned ?? l.plannedUnitsPerHour, 0)}</span>
                </span>
              </span>
              <span className="lines__fig">
                <Micro>Power</Micro>
                <span className="num">{u(power, 1, 'kW')}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/* ── Events ────────────────────────────────────────────────────────────────── */

const SEV_TONE: Record<PlantEvent['severity'], 'info' | 'warn' | 'alert' | 'ok'> = { info: 'info', warning: 'warn', alarm: 'alert', ok: 'ok' };

/** Event log, newest first, with maker codes. Rows for a robot open its page. */
export function EventLog({ filter, max = 30, compact }: { filter?: (e: PlantEvent) => boolean; max?: number; compact?: boolean }) {
  useRevision();
  const all = getOps().events;
  const now = getEngine().clock.simHours;
  const list: PlantEvent[] = [];
  for (let i = all.length - 1; i >= 0 && list.length < max; i--) if (!filter || filter(all[i])) list.push(all[i]);
  if (!list.length)
    return (
      <div className="empty">
        <span className="empty__title">Quiet so far</span>
        <span className="empty__body">Warnings, stops, repairs and scenario changes appear here as they happen.</span>
      </div>
    );
  return (
    <ol className={cx('elog', compact && 'elog--compact')}>
      {list.map((e) => (
        <li key={e.id}>
          <button
            type="button"
            className={cx('elog__row', `elog__row--${e.severity}`)}
            title={e.detail}
            disabled={!e.robotId}
            onClick={() => e.robotId && goRobot(e.robotId, e.severity === 'alarm' || e.severity === 'warning' ? 'health' : 'summary')}
          >
            <span className="elog__time mono">{stamp(e.simHours, now)}</span>
            <Dot tone={SEV_TONE[e.severity]} />
            <span className="elog__robot mono">{e.robotId ?? 'Plant'}</span>
            <span className="elog__text">
              <span className="elog__title">{e.title}</span>
              {e.detail && !compact && <span className="elog__detail">{e.detail}</span>}
            </span>
            {e.code ? <span className="elog__code mono">{e.code}</span> : <span />}
          </button>
        </li>
      ))}
    </ol>
  );
}
