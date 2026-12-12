/**
 * Plant blocks for the Overview: the robot tiles, the Predict and Diagnose hero cards, the watch
 * list (closest to a limit), the numbers strip and the room strip.
 */
import type { ReactNode } from 'react';
import { getOps } from '../../app/runtime';
import { useUi } from '../../app/uiStore';
import type { Finding, RobotSim } from '../../sim/contract';
import { LAYOUT } from '../../sim/layout';
import { RobotThumb } from '../../scene';
import { Sparkline } from '../charts/Sparkline';
import { NB, dev, devFrac, lcFirst, money, num, pct } from '../lib/format';
import { goFleet, goMaintenance, goRobot, goToFinding } from '../lib/nav';
import { plantSeries, type PlantSignal } from '../lib/plantHistory';
import { cycleResidual, jointLabel, robotShort, robots, safe, sortFindings, useRevision } from '../lib/sim';
import { STAGE_ORDER, type Tone } from '../lib/words';
import { IconChevron } from '../components/Icons';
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

/* ── Hero cards: Predict, Diagnose ─────────────────────────────────────────── */

function HeroCard({
  label,
  dark,
  title,
  lines,
  action,
  onAction,
  mark,
}: {
  label: string;
  dark?: boolean;
  title: ReactNode;
  lines: ReactNode[];
  action: string;
  onAction: () => void;
  mark?: Tone;
}) {
  return (
    <section className={cx('hero', dark && 'hero--dark on-dark')}>
      <span className="hero__label">{label}</span>
      <h2 className="hero__title">
        {mark && <span className={`hero__mark hero__mark--${mark}`} aria-hidden="true" />}
        {title}
      </h2>
      <div className="hero__lines">
        {lines.filter(Boolean).map((l, i) => (
          <p key={i} className="hero__line">
            {l}
          </p>
        ))}
      </div>
      <button type="button" className="hero__action" onClick={onAction}>
        {action}
        <IconChevron size={12} />
      </button>
    </section>
  );
}

function mostUsedGearbox(): { robot: RobotSim; joint: number; used: number } | null {
  let best: { robot: RobotSim; joint: number; used: number } | null = null;
  for (const robot of robots())
    robot.state.joints.forEach((j, joint) => {
      if (Number.isFinite(j.gearLifeUsed) && (!best || j.gearLifeUsed > best.used)) best = { robot, joint, used: j.gearLifeUsed };
    });
  return best;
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

/** PREDICT (before a failure): what will need attention next, how long it has, and what the planned repair costs. */
export function PredictCard() {
  useRevision();
  const ops = getOps();
  const cur = ops.kpis.currency;
  // Still running and not yet failed: that is the part a repair can be planned for.
  const f = sortFindings(ops.findings).find((x) => {
    const r = robots().find((y) => y.id === x.robotId);
    return x.stage !== 'failed' && !!r && !isStopped(r);
  });
  if (f) {
    const r = robots().find((y) => y.id === f.robotId);
    const proc = safe(() => ops.getProcedure(f.id), null);
    const pred = predictText(f);
    const life = f.joint >= 0 && f.component === 'gearbox' ? r?.state.joints[f.joint]?.gearLifeUsed : undefined;
    return (
      <HeroCard
        label="Predict"
        mark="warn"
        title={`${robotShort(r)} · ${f.title}`}
        lines={[
          f.rulHours ? `Failure predicted ${pred.text}.` : `Time left: ${lcFirst(pred.text)}${pred.text.endsWith('…') ? '' : '.'}`,
          [life !== undefined && Number.isFinite(life) ? `${pct(life)} of rated life used` : null, proc ? `planned repair ${money(proc.totalCost, cur, 0)}` : null].filter(Boolean).join(' · '),
        ]}
        action="See procedure"
        onAction={() => goMaintenance(f.id)}
      />
    );
  }
  const g = mostUsedGearbox();
  return (
    <HeroCard
      label="Predict"
      title="No repair needed"
      lines={[g ? `Most used gearbox: ${robotShort(g.robot)} ${jointLabel(g.robot, g.joint)}, ${g.used >= 1 ? 'rated life reached' : `${pct(g.used)} of rated life used`}.` : null]}
      action="See procedure"
      onAction={() => goMaintenance()}
    />
  );
}

/** DIAGNOSE (after a failure): what broke, how sure the diagnosis is, and planned repair against running to failure. */
export function DiagnoseCard() {
  useRevision();
  const ops = getOps();
  const cur = ops.kpis.currency;
  const all = robots();
  const stopped = all.find(isStopped);
  // A stopped robot first; otherwise the worst open finding.
  const f = stopped ? worstFinding(stopped, ops.findings) : sortFindings(ops.findings)[0];
  const r = stopped ?? (f ? all.find((x) => x.id === f.robotId) : undefined);
  if (!r) {
    const gap = largestGap();
    return (
      <HeroCard
        label="Diagnose"
        dark
        mark="ok"
        title="Every robot matches its twin."
        lines={[gap ? `Largest gap: ${robotShort(gap.robot)} ${jointLabel(gap.robot, gap.joint)}, current ${pct(Math.min(gap.gap, 1))} off its twin.` : null]}
        action="Open diagnosis"
        onAction={() => (gap ? goRobot(gap.robot.id, 'health') : goFleet())}
      />
    );
  }
  const codes = f?.codes.length ? f.codes : safe(() => ops.codesFor(r.id), [] as { code: string; text: string }[]);
  const proc = f ? safe(() => ops.getProcedure(f.id), null) : null;
  return (
    <HeroCard
      label="Diagnose"
      dark
      mark={stopped ? 'stop' : 'warn'}
      title={`${robotShort(r)}${stopped ? ' stopped' : ''} · ${f ? f.title : statusText(r).text}`}
      lines={[
        f ? `${f.diagnosis}. ${pct(f.confidence)} match${codes[0] ? ` · code ${codes[0].code}` : ''}.` : codes[0] ? `Code ${codes[0].code}: ${codes[0].text}.` : null,
        proc ? `Planned repair ${money(proc.totalCost, cur, 0)} · run to failure ${money(proc.runToFailureCost, cur, 0)}.` : null,
      ]}
      action="Open diagnosis"
      onAction={() => (f ? goToFinding(f) : goRobot(r.id, 'health'))}
    />
  );
}

/* ── Watch list ────────────────────────────────────────────────────────────── */

/** Closest to a limit, one item per kind. */
export function WatchList() {
  return (
    <Card label="Watch list" className="watch" flush>
      <ClosestToLimit />
    </Card>
  );
}

/* ── Numbers strip ─────────────────────────────────────────────────────────── */

/** One thin strip of small stats: plant power against the twin, energy cost, availability, throughput per line, room temperature and humidity. */
export function NumbersStrip() {
  const k = getOps().kpis;
  const powerDev = devFrac(k.powerKW, k.powerExpectedKW);
  const avTone: Tone = k.availability < 0.85 ? 'stop' : k.availability < 0.97 ? 'warn' : 'ok';
  const room = envTiles().filter((t) => t.key === 'amb' || t.key === 'hum');
  return (
    <section className="nstrip" aria-label="Plant figures">
      <div className="nstat nstat--power">
        <Micro>Plant power</Micro>
        <span className="nstat__v num">
          {num(k.powerKW, k.powerKW < 100 ? 1 : 0)}
          <span className="nstat__u">kW</span>
        </span>
        <span className={cx('nstat__sub', Math.abs(powerDev) > 0.08 && 't-warn')}>
          <span className="t-twin">twin {num(k.powerExpectedKW, 1)}</span> · {dev(k.powerKW, k.powerExpectedKW)}
        </span>
        <span className="nstat__spark">
          <Sparkline get={() => plantSeries('powerKW')} height={22} minSpan={Math.max(1, k.powerExpectedKW * 0.5)} />
        </span>
      </div>
      <div className="nstat">
        <Micro>Energy cost</Micro>
        <span className="nstat__v num">
          {money(k.energyCostHour, k.currency, 2)}
          <span className="nstat__u">/h</span>
        </span>
      </div>
      <div className="nstat">
        <Micro>Availability</Micro>
        <span className={cx('nstat__v num', avTone !== 'ok' && `t-${avTone}`)}>{pct(k.availability)}</span>
      </div>
      {LAYOUT.lines.map((l) => {
        const t = k.throughput[l.id];
        const actual = t?.actual ?? NaN;
        const planned = t?.planned ?? l.plannedUnitsPerHour;
        const ratio = planned > 0 ? actual / planned : NaN;
        const tone: Tone = !Number.isFinite(ratio) || ratio >= 0.97 ? 'ok' : ratio >= 0.85 ? 'warn' : 'stop';
        return (
          <div key={l.id} className="nstat">
            <Micro>Line {l.id} · per hour</Micro>
            <span className={cx('nstat__v num', tone !== 'ok' && `t-${tone}`)}>
              {num(actual, 0)}
              <span className="nstat__u">/ {num(planned, 0)}</span>
            </span>
          </div>
        );
      })}
      {room.length > 0 && (
        <div className="nstat">
          <Micro>Room</Micro>
          <span className="nstat__v num">
            {room.map((t) => (
              <span key={t.key} className={cx('nstat__room', t.tone !== 'ok' && `t-${t.tone === 'alert' ? 'stop' : t.tone}`)} title={t.label}>
                {t.value}
                <span className="nstat__u">{t.unit}</span>
              </span>
            ))}
          </span>
        </div>
      )}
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
              <span className={cx('closest__v num', tone !== 'ok' && `t-${tone}`)}>{it.value}</span>
              <span className="closest__where">
                <span className="mono">{it.robot.id}</span> {it.robot.spec.joints[it.joint]?.label}
              </span>
              <span className="closest__bar" title="The tick marks the limit">
                <span className={`closest__fill t-bg-${tone === 'ok' ? 'ink' : tone}`} style={{ transform: `scaleX(${Math.max(0.02, Math.min(1, it.frac / ((it.limit ?? 1) * BAR_SCALE)))})` }} />
                <span className="closest__tick" />
              </span>
            </button>
          </li>
        );
      })}
    </ul>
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
