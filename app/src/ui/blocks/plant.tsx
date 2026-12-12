/**
 * Plant blocks for the Overview: the robot tiles, the data panel (status line or open findings, key
 * numbers, closest to a limit), the plant power chart and the room strip.
 */
import { getOps } from '../../app/runtime';
import { useUi } from '../../app/uiStore';
import type { Finding, RobotSim } from '../../sim/contract';
import { LAYOUT } from '../../sim/layout';
import { RobotThumb } from '../../scene';
import { TrendChart } from '../charts/TrendChart';
import { NB, dev, devFrac, money, num, pct } from '../lib/format';
import { goRobot, goToFinding } from '../lib/nav';
import { plantSeries, type PlantSignal } from '../lib/plantHistory';
import { cycleResidual, jointLabel, robotShort, robots, sortFindings, useRevision } from '../lib/sim';
import { STAGE_ORDER, type Tone } from '../lib/words';
import { Card, Dot, Micro, cx } from '../components/Primitives';
import { statusText } from './robot';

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

/* ── Robot tiles ───────────────────────────────────────────────────────────── */

type TileState = { word: 'Running' | 'Paused' | 'Stopped'; tone: Tone; flag: 'stop' | 'warn' | null; rank: number };

function isStopped(r: RobotSim): boolean {
  const m = r.state.mode;
  return m === 'protective_stop' || m === 'fault' || m === 'powered_off';
}

/** Worst open finding of a robot, if any. */
function worstFinding(r: RobotSim, findings: Finding[]): Finding | undefined {
  return sortFindings(findings.filter((f) => f.robotId === r.id))[0];
}

/**
 * The three words a tile can say, and whether it is flagged. Red is only for stopped robots; an open
 * finding or reduced speed is amber. `rank` orders the grid: stopped first, then flagged, then the rest.
 */
function tileState(r: RobotSim, f: Finding | undefined): TileState {
  const m = r.state.mode;
  if (isStopped(r)) return { word: 'Stopped', tone: 'stop', flag: 'stop', rank: 100 };
  const paused = m === 'idle' || m === 'maintenance';
  const word = paused ? 'Paused' : 'Running';
  if (f) return { word, tone: 'warn', flag: 'warn', rank: 50 + STAGE_ORDER[f.stage] };
  if (m === 'reduced') return { word, tone: 'warn', flag: 'warn', rank: 40 };
  return { word, tone: paused ? 'off' : 'ok', flag: null, rank: 0 };
}

/** One robot: its live picture (the Fleet card's `RobotThumb`), its name and its state. Click → the robot. */
function RobotTile({ r, f, st }: { r: RobotSim; f: Finding | undefined; st: TileState }) {
  const hover = useUi((s) => s.hoverRobotId === r.id);
  const open = () => (f ? goToFinding(f) : goRobot(r.id, 'summary'));
  return (
    <article
      className={cx('mtile', st.flag && `mtile--${st.flag}`, hover && 'is-hover')}
      role="link"
      tabIndex={0}
      aria-label={`${robotShort(r)}, ${st.word}${st.flag === 'warn' ? ', needs attention' : ''}`}
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === 'Enter') open();
      }}
      onMouseEnter={() => useUi.getState().setHover(r.id)}
      onMouseLeave={() => useUi.getState().setHover(null)}
    >
      <div className="mtile__pic">
        <RobotThumb robotId={r.id} />
      </div>
      <div className="mtile__foot">
        <span className="mtile__name">{robotShort(r)}</span>
        <span className="mtile__state">
          <Dot tone={st.tone} />
          {st.word}
        </span>
      </div>
    </article>
  );
}

/** The machines: one tile per robot, four per row; robots that need attention move to the front. */
export function MachineGrid() {
  useRevision();
  const findings = getOps().findings;
  const list = robots().map((r, i) => {
    const f = worstFinding(r, findings);
    return { r, f, st: tileState(r, f), i };
  });
  list.sort((a, b) => b.st.rank - a.st.rank || a.i - b.i);
  return (
    <section className="machines" aria-label="Robots">
      {list.map(({ r, f, st }) => (
        <RobotTile key={r.id} r={r} f={f} st={st} />
      ))}
    </section>
  );
}

/* ── Status panel ──────────────────────────────────────────────────────────── */

type StatusItem = { key: string; tone: 'stop' | 'warn'; robot: string; part: string; text: string; rank: number; open: () => void; robotId: string; joint: number | null };

/** Everything that is wrong right now, most severe first: open findings, plus robots that stopped or slowed without one. */
function statusItems(): StatusItem[] {
  const findings = getOps().findings;
  const items: StatusItem[] = [];
  for (const f of findings) {
    const r = robots().find((x) => x.id === f.robotId);
    const stopped = !!r && isStopped(r);
    items.push({
      key: f.id,
      tone: stopped ? 'stop' : 'warn',
      robot: robotShort(r),
      part: f.title,
      text: f.diagnosis,
      rank: (stopped ? 100 : 0) + STAGE_ORDER[f.stage] * 10 + (f.rulHours ? 1 : 0),
      open: () => goToFinding(f),
      robotId: f.robotId,
      joint: f.joint >= 0 ? f.joint : null,
    });
  }
  for (const r of robots()) {
    if (findings.some((f) => f.robotId === r.id)) continue;
    const stopped = isStopped(r);
    if (!stopped && r.state.mode !== 'reduced') continue;
    const j = r.state.stopJoint;
    items.push({
      key: `mode:${r.id}`,
      tone: stopped ? 'stop' : 'warn',
      robot: robotShort(r),
      part: j >= 0 ? jointLabel(r, j) : '',
      text: statusText(r).text,
      rank: stopped ? 90 : 5,
      open: () => goRobot(r.id, 'summary'),
      robotId: r.id,
      joint: j >= 0 ? j : null,
    });
  }
  return items.sort((a, b) => b.rank - a.rank);
}

/** The message of the page: one calm line when all is well, otherwise what is wrong, most severe first. */
function StatusBlock() {
  const items = statusItems();
  if (!items.length)
    return (
      <div className="dstatus dstatus--ok" aria-live="polite">
        <span className="dstatus__mark" aria-hidden="true" />
        <h2 className="dstatus__all">Every robot matches its twin.</h2>
      </div>
    );
  return (
    <ul className="dstatus status__list" aria-live="polite" aria-label="Open findings">
      {items.map((it) => (
        <li key={it.key}>
          <button
            type="button"
            className={`status__row status__row--${it.tone}`}
            onClick={it.open}
            onMouseEnter={() => useUi.getState().setHover(it.robotId, it.joint)}
            onMouseLeave={() => useUi.getState().setHover(null)}
          >
            <Dot tone={it.tone} />
            <span className="status__main">
              <span className="status__head">
                <span className="status__robot">{it.robot}</span>
                {it.part && <span className="status__part">{it.part}</span>}
              </span>
              <span className="status__text">{it.text}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/* ── Data panel ────────────────────────────────────────────────────────────── */

/** The key numbers in a tight grid: plant power against the twin, energy cost, availability, throughput per line. */
function KeyNumbers() {
  const k = getOps().kpis;
  const powerDev = devFrac(k.powerKW, k.powerExpectedKW);
  const avTone: Tone = k.availability < 0.85 ? 'stop' : k.availability < 0.97 ? 'warn' : 'ok';
  return (
    <div className="dnums">
      <div className="dnum dnum--wide">
        <Micro>Plant power</Micro>
        <span className="dnum__v num">
          {num(k.powerKW, k.powerKW < 100 ? 1 : 0)}
          <span className="dnum__u">kW</span>
          <span className={cx('dnum__sub', Math.abs(powerDev) > 0.08 && 't-warn')}>
            <span className="t-twin">twin {num(k.powerExpectedKW, 1)}</span> · {dev(k.powerKW, k.powerExpectedKW)}
          </span>
        </span>
      </div>
      <div className="dnum">
        <Micro>Energy cost</Micro>
        <span className="dnum__v num">
          {money(k.energyCostHour, k.currency, 2)}
          <span className="dnum__u">/h</span>
        </span>
      </div>
      <div className="dnum">
        <Micro>Availability</Micro>
        <span className={cx('dnum__v num', avTone !== 'ok' && `t-${avTone}`)}>{pct(k.availability)}</span>
      </div>
      {LAYOUT.lines.map((l) => {
        const t = k.throughput[l.id];
        const actual = t?.actual ?? NaN;
        const planned = t?.planned ?? l.plannedUnitsPerHour;
        const ratio = planned > 0 ? actual / planned : NaN;
        const tone: Tone = !Number.isFinite(ratio) || ratio >= 0.97 ? 'ok' : ratio >= 0.85 ? 'warn' : 'stop';
        return (
          <div key={l.id} className="dnum">
            <Micro>Line {l.id} · per hour</Micro>
            <span className={cx('dnum__v num', tone !== 'ok' && `t-${tone}`)}>
              {num(actual, 0)}
              <span className="dnum__u">/ {num(planned, 0)}</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** The right-hand panel: the status line (or the findings), the key numbers, and what is closest to a limit. */
export function DataPanel() {
  useRevision();
  return (
    <section className="dpanel">
      <StatusBlock />
      <KeyNumbers />
      <div className="dclosest">
        <Micro>Closest to a limit</Micro>
        <ClosestToLimit />
      </div>
    </section>
  );
}

/* ── Room strip ────────────────────────────────────────────────────────────── */

/** Room temperature and humidity in one line. */
export function RoomStrip() {
  const tiles = envTiles().filter((t) => t.key === 'amb' || t.key === 'hum');
  return (
    <section className="roomstrip" aria-label="Room">
      {tiles.map((t) => (
        <span key={t.key} className="roomstrip__item">
          <Dot tone={t.tone === 'alert' ? 'stop' : t.tone} />
          <span className="roomstrip__label">{t.label}</span>
          <span className={cx('roomstrip__v num', t.tone !== 'ok' && `t-${t.tone === 'alert' ? 'stop' : t.tone}`)}>
            {t.value}
            {NB}
            {t.unit}
          </span>
        </span>
      ))}
    </section>
  );
}

/**
 * What is closest to a limit right now, one line per kind: highest load, hottest winding (against its
 * warning level), most used gearbox, largest deviation of the motor current from the twin.
 */
/** A bar is full at 1.25 × the item's limit, so the limit tick always sits at 80 % of the bar. */
const BAR_SCALE = 1.25;

export function ClosestToLimit() {
  /** `frac` is the share of the item's own limit; `warnAt` / `alertAt` are real thresholds on that share (Infinity = never). */
  type Item = { key: string; kind: string; robot: RobotSim; joint: number; value: string; frac: number; warnAt: number; alertAt: number; limit?: number };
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
      offer({ key: `d:${r.id}:${i}`, kind: 'Furthest from its twin', robot: r, joint: i, value: `current ${capPct(res, 1)} off the twin`, frac: res / 0.2, warnAt: 0.5, alertAt: 1, limit: 0.5 });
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
              <span className="closest__bar" title="The tick marks the limit">
                <span className={`closest__fill t-bg-${tone === 'ok' ? 'ink' : tone}`} style={{ transform: `scaleX(${Math.max(0.02, Math.min(1, it.frac / ((it.limit ?? 1) * BAR_SCALE)))})` }} />
                <span className="closest__tick" />
              </span>
              <span className={cx('closest__v num', tone !== 'ok' && `t-${tone}`)}>{it.value}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/* ── Plant power over time ─────────────────────────────────────────────────── */

/**
 * Plant power over time, measured against the twin. The y-axis always spans at least half of the plant's power, so
 * ordinary noise stays small, and the gap between the two lines is shaded.
 */
export function PlantPowerCard({ height = 170 }: { height?: number }) {
  return (
    <Card label="Plant power · kW" className="card--quiet">
      <TrendChart
        dp={1}
        minSpan={1}
        relSpan={0.5}
        band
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
