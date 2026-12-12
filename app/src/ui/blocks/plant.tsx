/**
 * Plant blocks for the Overview: the robot tiles, the three small cards (Predict, Diagnose, Plant), the
 * watch list (closest to a limit) and the plant power chart.
 */
import { getOps } from '../../app/runtime';
import { useUi } from '../../app/uiStore';
import type { Finding, RobotSim } from '../../sim/contract';
import { LAYOUT } from '../../sim/layout';
import { RobotThumb } from '../../scene';
import { TrendChart } from '../charts/TrendChart';
import { NB, dev, lcFirst, money, num, pct } from '../lib/format';
import { goJoint, goMaintenance, goRobot, goToFinding } from '../lib/nav';
import { plantSeries, type PlantSignal } from '../lib/plantHistory';
import { cycleResidual, jointLabel, robotShort, robots, safe, sortFindings, useRevision } from '../lib/sim';
import { STAGE_ORDER, type Tone } from '../lib/words';
import { Card, Dot, Micro, cx } from '../components/Primitives';
import { predictText } from './findings';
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

/* ── Greeting ──────────────────────────────────────────────────────────────── */

/** Robots that need attention right now: stopped, flagged by a finding, or slowed down. */
export function attentionCount(): number {
  const findings = getOps().findings;
  return robots().filter((r) => tileState(r, worstFinding(r, findings)).flag !== null).length;
}

/* ── Plant card ────────────────────────────────────────────────────────────── */

/** The third small card: the plant right now. Availability, energy cost, throughput per line, room in one line. */
export function PlantCard() {
  const k = getOps().kpis;
  const avTone: Tone = k.availability < 0.85 ? 'stop' : k.availability < 0.97 ? 'warn' : 'ok';
  const room = envTiles().filter((t) => t.key === 'amb' || t.key === 'hum');
  return (
    <section className="pstrip" aria-label="Plant right now">
      <span className="pcard__label">
        Plant <span className="pcard__hint">right now</span>
      </span>
      <div className="pstats">
        <div className="pstat">
          <span className={cx('pstat__v num', avTone !== 'ok' && `t-${avTone}`)}>{pct(k.availability)}</span>
          <span className="pstat__k">availability</span>
        </div>
        <div className="pstat">
          <span className="pstat__v num">{money(k.energyCostHour, k.currency, 2)}</span>
          <span className="pstat__k">energy per hour</span>
        </div>
        {LAYOUT.lines.map((l) => {
          const t = k.throughput[l.id];
          const actual = t?.actual ?? NaN;
          const planned = t?.planned ?? l.plannedUnitsPerHour;
          const ratio = planned > 0 ? actual / planned : NaN;
          const tone: Tone = !Number.isFinite(ratio) || ratio >= 0.97 ? 'ok' : ratio >= 0.85 ? 'warn' : 'stop';
          return (
            <div key={l.id} className="pstat">
              <span className={cx('pstat__v num', tone !== 'ok' && `t-${tone}`)}>
                {num(actual, 0)}
                <span className="pstat__of"> of {num(planned, 0)}</span>
              </span>
              <span className="pstat__k">line {l.id} per hour</span>
            </div>
          );
        })}
        {room.map((t) => (
          <div key={t.key} className="pstat">
            <span className={cx('pstat__v num', t.tone !== 'ok' && `t-${t.tone === 'alert' ? 'stop' : t.tone}`)}>
              {t.value}
              {NB}
              {t.unit}
            </span>
            <span className="pstat__k">{lcFirst(t.label)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ── Predict and Diagnose ──────────────────────────────────────────────────── */

/** What Diagnose is about: a stopped robot first (with its finding, if any), otherwise the worst open finding. */
function diagnoseSubject(): { robot: RobotSim; finding: Finding | undefined; stopped: boolean } | null {
  const ops = getOps();
  const all = robots();
  const stopped = all.find(isStopped);
  if (stopped) return { robot: stopped, finding: worstFinding(stopped, ops.findings), stopped: true };
  const f = sortFindings(ops.findings)[0];
  const robot = f && all.find((x) => x.id === f.robotId);
  return robot ? { robot, finding: f, stopped: false } : null;
}

function largestGap(): { robot: RobotSim; joint: number; gap: number } | null {
  let best: { robot: RobotSim; joint: number; gap: number } | null = null;
  for (const robot of robots())
    robot.state.joints.forEach((_, joint) => {
      const gap = cycleResidual(robot, joint);
      if (Number.isFinite(gap) && (!best || gap > best.gap)) best = { robot, joint, gap };
    });
  return best;
}

/** Progress towards a limit: blue; at or over the limit the bar turns to the darkest tone. */
function limitTone(share: number): 'ok' | 'warn' | 'stop' {
  return share >= 1 ? 'stop' : share >= 0.8 ? 'warn' : 'ok';
}

function LimitBar({ share, label }: { share: number; label?: boolean }) {
  const tone = limitTone(share);
  return (
    <span className="lbar">
      <span className={`lbar__fill lbar__fill--${tone}`} style={{ transform: `scaleX(${Math.max(0.02, Math.min(1, share / BAR_SCALE))})` }} />
      <span className="lbar__tick">{label && <span className="lbar__tick-label">limit</span>}</span>
    </span>
  );
}

/**
 * PREDICT: the next part expected to need work. The part Diagnose already shows is left out, so the two
 * cards never repeat each other and Predict never says "nothing" while something is open.
 */
export function PredictCard() {
  useRevision();
  const ops = getOps();
  const taken = diagnoseSubject()?.finding?.id;
  // The next open finding on a robot that still runs…
  const f = sortFindings(ops.findings).find((x) => {
    const r = robots().find((y) => y.id === x.robotId);
    return x.id !== taken && x.stage !== 'failed' && !!r && !isStopped(r);
  });
  if (f) {
    const r = robots().find((y) => y.id === f.robotId);
    const pred = predictText(f);
    const life = f.joint >= 0 && f.component === 'gearbox' ? r?.state.joints[f.joint]?.gearLifeUsed : undefined;
    const hasLife = life !== undefined && Number.isFinite(life);
    // Without a life figure, show how far the health indicator has moved towards its failure threshold.
    const ind = f.indicator;
    const worn = Math.max(0, Math.min(1.25, (1 - ind.value) / Math.max(1e-6, 1 - ind.failure)));
    return (
      <section className="pcard">
        <div className="pcard__main">
          <span className="pcard__label">
          Predict <span className="pcard__hint">before a failure</span>
        </span>
          <h2 className="pcard__big num">{hasLife ? `${pct(life)} of gearbox life used` : `${pct(ind.value)} health`}</h2>
          <p className="pcard__line">
            {robotShort(r)} · {f.title}
            {f.rulHours ? ` · failure predicted ${pred.text}` : ''}
          </p>
        </div>
        <div className="pcard__side">
          <LimitBar share={hasLife ? life! : worn} label />
          <button type="button" className="btn btn--primary pcard__btn" onClick={() => goMaintenance(f.id)}>
            Plan maintenance
          </button>
        </div>
      </section>
    );
  }
  // …otherwise the gearbox with the least life left.
  let g: { robot: RobotSim; joint: number; used: number; hours: number } | null = null;
  const skip = diagnoseSubject()?.finding;
  for (const robot of robots())
    robot.state.joints.forEach((j, joint) => {
      if (skip && skip.robotId === robot.id && skip.joint === joint) return;
      if (Number.isFinite(j.gearLifeUsed) && (!g || j.gearLifeUsed > g.used)) g = { robot, joint, used: j.gearLifeUsed, hours: j.gearLifeHours };
    });
  const pick = g as { robot: RobotSim; joint: number; used: number; hours: number } | null;
  if (!pick) return <section className="pcard" />;
  // Life at the present duty × the share not yet used; the engine caps the life figure at 1e6 h.
  const left = Number.isFinite(pick.hours) && pick.hours < 999_999 && pick.used < 1 ? pick.hours * (1 - pick.used) : NaN;
  return (
    <section className="pcard">
      <div className="pcard__main">
        <span className="pcard__label">
          Predict <span className="pcard__hint">before a failure</span>
        </span>
        <h2 className="pcard__big num">{pct(pick.used)} of gearbox life used</h2>
        <p className="pcard__line">
          {robotShort(pick.robot)} · {jointLabel(pick.robot, pick.joint)}
          {Number.isFinite(left) ? ` · about ${num(left, 0)}${NB}h left at this duty` : ''}
        </p>
      </div>
      <div className="pcard__side">
        <LimitBar share={pick.used} label />
      </div>
    </section>
  );
}

/** DIAGNOSE: what broke, how sure the diagnosis is, and what repairing now saves against running to failure. */
export function DiagnoseCard() {
  useRevision();
  const ops = getOps();
  const cur = ops.kpis.currency;
  const sub = diagnoseSubject();
  if (!sub) {
    const gap = largestGap();
    return (
      <section className="pcard pcard--ok">
        <div className="pcard__main">
          <span className="pcard__label">
          Diagnose <span className="pcard__hint">after a failure</span>
        </span>
          <h2 className="pcard__big">Every robot matches its twin.</h2>
          {gap && (
            <p className="pcard__line">
              Largest gap: {robotShort(gap.robot)} {jointLabel(gap.robot, gap.joint)}, current {pct(Math.min(gap.gap, 1))} off its twin.
            </p>
          )}
        </div>
      </section>
    );
  }
  const { robot: r, finding: f, stopped } = sub;
  const codes = f?.codes.length ? f.codes : safe(() => ops.codesFor(r.id), [] as { code: string; text: string }[]);
  const proc = f ? safe(() => ops.getProcedure(f.id), null) : null;
  const save = proc ? proc.runToFailureCost - proc.totalCost : NaN;
  return (
    <section className={cx('pcard', stopped ? 'pcard--stop' : 'pcard--warn')}>
      <div className="pcard__main">
        <span className="pcard__label">
          Diagnose <span className="pcard__hint">after a failure</span>
        </span>
        <h2 className="pcard__big">
          {robotShort(r)} {stopped ? 'stopped' : 'needs attention'}
        </h2>
        <p className="pcard__line">
          {f ? `${f.title}, ${lcFirst(f.diagnosis)}` : statusText(r).text}
          <span className="pcard__small">
            {codes[0] && (
              <>
                {' '}
                · code <span className="pcard__code">{codes[0].code}</span>
              </>
            )}
            {f && ` · ${pct(f.confidence)} match`}
          </span>
        </p>
        {proc && (
          <p className="pcard__line pcard__money num">
            Repair now {money(proc.totalCost, cur, 0)}
            <span className="pcard__small"> · run to failure {money(proc.runToFailureCost, cur, 0)}</span>
            {save > 0 && <span className="pcard__save">Save {money(save, cur, 0)}</span>}
          </p>
        )}
      </div>
      <div className="pcard__side">
        <button type="button" className="btn btn--primary pcard__btn" onClick={() => (f ? goToFinding(f) : goRobot(r.id, 'health'))}>
          Open diagnosis
        </button>
      </div>
    </section>
  );
}

/* ── Watch list ────────────────────────────────────────────────────────────── */

/** A bar is full at 1.25 × the limit, so the limit tick always sits at 80 % of the bar. */
const BAR_SCALE = 1.25;

type WatchItem = { key: string; robot: RobotSim; joint: number; value: string; sentence: string; share: number };

/**
 * What is closest to a limit, one row per kind: highest load (limit: the continuous rating), hottest
 * winding (the controller's warning level), most used gearbox (rated life), motor current furthest from
 * the twin (10 % off). `share` is the distance to that limit: 1 = at the limit.
 */
function watchItems(): WatchItem[] {
  const best: Record<string, WatchItem> = {};
  const offer = (kind: string, it: WatchItem) => {
    if (!Number.isFinite(it.share)) return;
    if (!best[kind] || it.share > best[kind].share) best[kind] = it;
  };
  for (const r of robots()) {
    const name = robotShort(r);
    r.state.joints.forEach((j, i) => {
      const js = r.spec.joints[i];
      if (!js) return;
      const at = `${name} ${lcFirst(js.label)}`;
      const amb = r.env.ambientC;
      offer('load', { key: 'load', robot: r, joint: i, value: pct(Math.min(j.loadFactor, 2)), sentence: `${at} is the most loaded joint`, share: j.loadFactor });
      offer('winding', {
        key: 'winding',
        robot: r,
        joint: i,
        value: `${num(j.tempWinding, 0)}${NB}°C`,
        sentence: `${at} has the hottest winding, warning at ${js.tempWarnC}${NB}°C`,
        share: (j.tempWinding - amb) / Math.max(1, js.tempWarnC - amb),
      });
      offer('gear', { key: 'gear', robot: r, joint: i, value: pct(Math.min(j.gearLifeUsed, 2)), sentence: `${at} is the most used gearbox`, share: j.gearLifeUsed });
      const res = cycleResidual(r, i);
      offer('twin', { key: 'twin', robot: r, joint: i, value: pct(Math.min(res, 1)), sentence: `${at} current is the furthest from its twin`, share: res / 0.1 });
    });
  }
  return Object.values(best).sort((a, b) => b.share - a.share);
}

/** Watch list: closest to its limit first. A row opens that robot at that joint. */
export function WatchList() {
  const items = watchItems();
  return (
    <Card label="Watch list" className="watch" flush>
      <ul className="wlist">
        {items.map((it, n) => (
          <li key={it.key}>
            <button type="button" className="wrow" onClick={() => goJoint(it.robot.id, it.joint)}>
              <span className="wrow__v num">{it.value}</span>
              <span className="wrow__text">{it.sentence}</span>
              <LimitBar share={it.share} label={n === 0} />
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/* ── Plant power ───────────────────────────────────────────────────────────── */

/**
 * Plant power over time, measured against the twin. The y-axis always spans at least half of the plant's
 * power, so ordinary noise stays small, and the gap between the two lines is shaded.
 */
export function PlantPowerCard({ height = 180 }: { height?: number }) {
  const k = getOps().kpis;
  return (
    <Card
      label="Plant power"
      className="powercard"
      meta={
        <span className="powercard__now num">
          {num(k.powerKW, 1)}
          {NB}kW · <span className="t-twin">twin {num(k.powerExpectedKW, 1)}
          {NB}kW</span> · {dev(k.powerKW, k.powerExpectedKW)}
        </span>
      }
    >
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
