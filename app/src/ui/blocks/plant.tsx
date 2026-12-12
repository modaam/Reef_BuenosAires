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
import { cycleResidual, jointLabel, lineShort, robotShort, robots, safe, sortFindings, useRevision } from '../lib/sim';
import { PROGRAM, STAGE_ORDER, isComponentKind, type Tone } from '../lib/words';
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
  // Straight to the 3D twin, on the broken part when one is known: the finding's joint and component,
  // otherwise the joint the controller stopped on. The camera then travels in to it.
  const open = () => {
    const joint = f && f.joint >= 0 ? f.joint : isStopped(r) && r.state.stopJoint >= 0 ? r.state.stopJoint : -1;
    if (joint < 0) return goRobot(r.id, 'twin');
    goJoint(r.id, joint, f && f.joint === joint && isComponentKind(f.component) ? f.component : undefined);
  };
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
        <span className="mtile__info">
          {r.spec.brand} {r.spec.displayName}
        </span>
        <span className="mtile__info">
          {lineShort(r.lineId)} · {PROGRAM[r.state.task.program] ?? r.state.task.program}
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

/** Progress towards a limit: blue; at or over the limit the bar turns to the darkest tone. */
function limitTone(share: number): 'ok' | 'warn' | 'stop' {
  return share >= 1 ? 'stop' : share >= 0.8 ? 'warn' : 'ok';
}

function LimitBar({ share }: { share: number }) {
  const tone = limitTone(share);
  return (
    <span className="lbar">
      <span className={`lbar__fill lbar__fill--${tone}`} style={{ transform: `scaleX(${Math.max(0.02, Math.min(1, share / BAR_SCALE))})` }} />
      <span className="lbar__tick" />
    </span>
  );
}

/** The next open finding on a robot that still runs, leaving out the one Diagnose shows. */
function predictFinding(): Finding | undefined {
  const taken = diagnoseSubject()?.finding?.id;
  return sortFindings(getOps().findings).find((x) => {
    const r = robots().find((y) => y.id === x.robotId);
    return x.id !== taken && x.stage !== 'failed' && !!r && !isStopped(r);
  });
}

/** DIAGNOSE, as a data sheet: what stopped or drifted, on which part, with which controller code. */
export function DiagnoseCard() {
  useRevision();
  const ops = getOps();
  const sub = diagnoseSubject();
  const open = ops.findings.length;
  let tone: 'ok' | 'warn' | 'stop' = 'ok';
  let status = 'Nominal';
  let rows: { k: string; v: React.ReactNode }[];
  let go = () => goMaintenance();
  const over = overLimit();
  const overRows = over.slice(0, 2).map((o) => ({ k: 'Over limit', v: `${robotShort(o.robot)} · ${jointLabel(o.robot, o.joint)} · ${o.text}` }));
  if (!sub && over.length) {
    tone = 'warn';
    status = 'Attention';
    go = () => goJoint(over[0].robot.id, over[0].joint);
    rows = [...overRows, { k: 'Open findings', v: String(open) }];
  } else if (!sub) {
    rows = [
      { k: 'Robots matching twin', v: `${robots().length} of ${robots().length}` },
      { k: 'Open findings', v: String(open) },
      { k: 'Readings over limit', v: '0' },
    ];
  } else {
    const { robot: r, finding: f, stopped } = sub;
    const codes = f?.codes.length ? f.codes : safe(() => ops.codesFor(r.id), [] as { code: string; text: string }[]);
    tone = stopped ? 'stop' : 'warn';
    status = stopped ? 'Stopped' : 'Attention';
    go = () => (f ? goToFinding(f) : goRobot(r.id, 'health'));
    rows = [
      { k: 'Robot', v: `${robotShort(r)} · ${r.spec.brand} ${r.spec.displayName}` },
      { k: 'Component', v: f ? f.title : statusText(r).text },
      ...(f ? [{ k: 'Cause', v: f.diagnosis }] : []),
      ...(codes[0] ? [{ k: 'Controller code', v: <span className="tcard__code">{codes[0].code}</span> }] : []),
      ...(f ? [{ k: 'Match with twin fault', v: pct(f.confidence) }] : []),
      ...overRows,
    ];
  }
  return (
    <section className={cx('tcard', `pcard--${tone}`)}>
      <header className="tcard__head">
        <h2 className="tcard__title">Diagnose</h2>
        <span className={cx('chip', `chip--${tone}`, tone === 'stop' && 'chip--solid')}>
          <Dot tone={tone} />
          {status}
        </span>
        <button type="button" className="btn btn--primary tcard__btn" onClick={go}>
          Open diagnosis
        </button>
      </header>
      <dl className="tkv">
        {rows.map((row, n) => (
          <div key={n} className="tkv__row">
            <dt>{row.k}</dt>
            <dd className="num">{row.v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/* ── Predict ───────────────────────────────────────────────────────────────── */

/** A bar is full at 1.25 × the limit, so the limit tick always sits at 80 % of the bar. */
const BAR_SCALE = 1.25;

/** Load, winding temperature and current against the twin of one joint, each as a share of its limit (1 = at the limit). */
function jointReadings(r: RobotSim, joint: number): { key: 'load' | 'winding' | 'twin'; share: number; text: string }[] {
  const j = r.state.joints[joint];
  const js = r.spec.joints[joint];
  if (!j || !js) return [];
  const amb = r.env.ambientC;
  const res = cycleResidual(r, joint);
  return [
    { key: 'load' as const, share: j.loadFactor, text: `running at ${pct(Math.min(j.loadFactor, 2))} of rated load` },
    {
      key: 'winding' as const,
      share: (j.tempWinding - amb) / Math.max(1, js.tempWarnC - amb),
      text: `winding at ${num(j.tempWinding, 0)}${NB}°C, warning at ${js.tempWarnC}${NB}°C`,
    },
    { key: 'twin' as const, share: res / 0.1, text: `motor current ${pct(Math.min(res, 1))} off its twin` },
  ].filter((x) => Number.isFinite(x.share));
}

/** Readings that have crossed their limit, worst first. Diagnose lists them; nothing else on the Overview does. */
function overLimit(): { robot: RobotSim; joint: number; text: string; share: number }[] {
  const out: { robot: RobotSim; joint: number; text: string; share: number }[] = [];
  for (const r of robots()) r.state.joints.forEach((_, i) => jointReadings(r, i).forEach((x) => x.share >= 1 && out.push({ robot: r, joint: i, text: x.text, share: x.share })));
  return out.sort((a, b) => b.share - a.share);
}

type GearRow = { robot: RobotSim; joint: number; used: number; left: number };

/** The gearboxes with the most life used. */
function gearRows(count = 4): GearRow[] {
  const rows: GearRow[] = [];
  for (const r of robots())
    r.state.joints.forEach((j, i) => {
      if (!Number.isFinite(j.gearLifeUsed)) return;
      // Life at the present duty × the share not yet used; the engine caps the life figure at 1e6 h.
      const left = Number.isFinite(j.gearLifeHours) && j.gearLifeHours < 999_999 && j.gearLifeUsed < 1 ? j.gearLifeHours * (1 - j.gearLifeUsed) : NaN;
      rows.push({ robot: r, joint: i, used: j.gearLifeUsed, left });
    });
  return rows.sort((a, b) => b.used - a.used).slice(0, count);
}

/** PREDICT, as a table: the gearboxes closest to the end of their rated life. A row opens that robot at that joint. */
export function WatchList() {
  useRevision();
  const rows = gearRows();
  const f = predictFinding();
  const fr = f && robots().find((y) => y.id === f.robotId);
  return (
    <section className="tcard tcard--table">
      <header className="tcard__head">
        <h2 className="tcard__title">Predict</h2>
        <span className="tcard__sub">gearbox life, most used first</span>
      </header>
      {f && (
        <div className="tcard__alert">
          <span>
            <strong>{robotShort(fr)}</strong> · {f.title} · failure predicted: {lcFirst(predictText(f).text)}
          </span>
          <button type="button" className="btn btn--primary" onClick={() => goMaintenance(f.id)}>
            Plan maintenance
          </button>
        </div>
      )}
      <table className="ptable">
        <thead>
          <tr>
            <th>Robot · joint</th>
            <th className="ptable__n">Life used</th>
            <th className="ptable__n">Est. remaining</th>
            <th aria-label="Share of rated life" />
            <th aria-label="Open" />
          </tr>
        </thead>
        <tbody>
          {rows.map((it) => (
            <tr
              key={`${it.robot.id}-${it.joint}`}
              tabIndex={0}
              role="link"
              onClick={() => goJoint(it.robot.id, it.joint)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') goJoint(it.robot.id, it.joint);
              }}
            >
              <td>
                {robotShort(it.robot)} · {jointLabel(it.robot, it.joint)}
              </td>
              <td className="ptable__n ptable__v num">{pct(Math.min(it.used, 2))}</td>
              <td className="ptable__n num">{Number.isFinite(it.left) ? `${num(it.left, 0)}${NB}h` : '—'}</td>
              <td className="ptable__bar">
                <LimitBar share={it.used} />
              </td>
              <td className="ptable__go">
                <IconChevron size={14} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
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
