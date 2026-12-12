/**
 * Plant blocks for the Overview, which fits one screen: the status headline, the eight robots with their
 * live 3D pictures, Diagnose and Predict beside them, and two smaller cards below (plant numbers, plant
 * power). `RobotHead` is the header shared by the Overview card and the Fleet card.
 */
import { useEffect, useRef, useState, type MouseEvent, type ReactNode, type RefObject } from 'react';
import { getOps } from '../../app/runtime';
import { useUi } from '../../app/uiStore';
import type { Finding, Ops, RobotSim } from '../../sim/contract';
import { LAYOUT } from '../../sim/layout';
import { RobotThumb } from '../../scene';
import { TrendChart } from '../charts/TrendChart';
import { NB, cap, dev, devFrac, money, num, pct } from '../lib/format';
import { goJoint, goRobot, goToFinding } from '../lib/nav';
import { plantSeries, type PlantSignal } from '../lib/plantHistory';
import { routeToHash } from '../lib/router';
import { cycleResidual, jointLabel, lineShort, robotShort, robots, safe, sortFindings, useRevision } from '../lib/sim';
import { GEAR, MODE, PROGRAM, STAGE, STAGE_ORDER, healthTone, isComponentKind, type Tone } from '../lib/words';
import { IconCheck, IconChevron } from '../components/Icons';
import { Button, Chip, Code, Empty, HealthBar, ModeBadge, StageBadge, cx } from '../components/Primitives';
import { predictText } from './findings';
import { statusText } from './robot';

/* ── Data access ───────────────────────────────────────────────────────────── */

/** The operations layer, or null while the runtime is not ready (every block then shows its own state). */
export function opsOrNull(): Ops | null {
  try {
    return getOps();
  } catch {
    return null;
  }
}

function findingsNow(): Finding[] {
  return opsOrNull()?.findings ?? [];
}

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

/* ── Severity ──────────────────────────────────────────────────────────────── */

export type ProblemTone = 'warn' | 'alert' | 'stop';
export interface Severity {
  /** Null when the robot needs nothing. */
  tone: ProblemTone | null;
  /** Higher is more urgent: stopped robots, then failed, critical, degrading, watch, reduced speed. */
  rank: number;
}

export function isStopped(r: RobotSim): boolean {
  const m = r.state.mode;
  return m === 'protective_stop' || m === 'fault' || m === 'powered_off';
}

/** Worst open finding of a robot, if any. */
export function worstFinding(r: RobotSim, findings: Finding[] = findingsNow()): Finding | undefined {
  return sortFindings(findings.filter((f) => f.robotId === r.id))[0];
}

/** How urgent a robot is. A stop is red; an open finding takes its stage's colour; reduced speed is amber. */
export function severity(r: RobotSim, f: Finding | undefined): Severity {
  const m = r.state.mode;
  if (m === 'protective_stop' || m === 'fault') return { tone: 'stop', rank: 100 + (f ? STAGE_ORDER[f.stage] : 0) };
  if (m === 'powered_off') return { tone: 'stop', rank: 90 };
  if (f) return { tone: STAGE[f.stage].tone as ProblemTone, rank: 50 + 10 * STAGE_ORDER[f.stage] };
  if (m === 'reduced') return { tone: 'warn', rank: 40 };
  return { tone: null, rank: 0 };
}

interface RobotRow {
  r: RobotSim;
  f: Finding | undefined;
  sev: Severity;
  i: number;
}

function robotRows(): RobotRow[] {
  const findings = findingsNow();
  return robots().map((r, i) => {
    const f = worstFinding(r, findings);
    return { r, f, sev: severity(r, f), i };
  });
}

const bySeverity = (a: RobotRow, b: RobotRow) => b.sev.rank - a.sev.rank || a.i - b.i;

/** Robots that need attention right now, most urgent first. */
export function attentionList(): RobotRow[] {
  return robotRows()
    .filter((x) => x.sev.tone !== null)
    .sort(bySeverity);
}

export function attentionCount(): number {
  return attentionList().length;
}

/** The Overview title: "All 8 robots running", "1 robot needs attention", "7 of 8 robots running". */
export function statusHeadline(): string {
  const c = modeCounts();
  if (c.total === 0) return 'No robots connected';
  const need = attentionCount();
  if (need > 0) return `${need} ${need === 1 ? 'robot needs' : 'robots need'} attention`;
  const moving = c.running + c.reduced;
  if (moving === c.total) return `All ${c.total} robots running`;
  return `${moving} of ${c.total} robots running`;
}

/** "Plant 1 · Line A, Line B · 8 robots". */
export function plantSubline(): string {
  const n = robots().length;
  return `${LAYOUT.name} · ${LAYOUT.lines.map((l) => lineShort(l.id)).join(', ')} · ${n} ${n === 1 ? 'robot' : 'robots'}`;
}

/* ── Navigation ────────────────────────────────────────────────────────────── */

/** Plain clicks are handled in the app; modified clicks (new tab) follow the link's href. */
function plainClick(e: MouseEvent): boolean {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
  e.preventDefault();
  return true;
}

/** Open the 3D twin on the broken part: the finding's joint and component, else the joint the controller stopped on. */
export function openTwin(r: RobotSim, f: Finding | undefined): void {
  const joint = f && f.joint >= 0 ? f.joint : isStopped(r) && r.state.stopJoint >= 0 ? r.state.stopJoint : -1;
  if (joint < 0) return goRobot(r.id, 'twin');
  goJoint(r.id, joint, f && f.joint === joint && isComponentKind(f.component) ? f.component : undefined);
}

function openDiagnosis(r: RobotSim, f: Finding | undefined): void {
  if (f) goToFinding(f);
  else goRobot(r.id, 'health');
}

/* ── Shared robot header (Overview tile, Fleet card) ───────────────────────── */

/** "IRB 6700-235/2.65" or "UR10e". The brand is already in the robot's name. */
export function modelName(r: RobotSim): string {
  return r.spec.displayName;
}

/** Name, ID and machine state on one row; model and line under it. Tinted when the robot has a problem. */
export function RobotHead({ r, tone, meta, children }: { r: RobotSim; tone: ProblemTone | null; meta?: ReactNode; children?: ReactNode }) {
  return (
    <span className={cx('robohead', tone && `robohead--${tone}`)}>
      <span className="robohead__row">
        <span className="robohead__name">{robotShort(r)}</span>
        <span className="robohead__id mono">{r.id}</span>
        <span className="robohead__badge">
          <ModeBadge mode={r.state.mode} />
        </span>
      </span>
      <span className="robohead__meta">{meta ?? `${modelName(r)} · ${lineShort(r.lineId)}`}</span>
      {children}
    </span>
  );
}

/* ── Section frame ─────────────────────────────────────────────────────────── */

function Section({ title, meta, children, id, className }: { title: string; meta?: ReactNode; children: ReactNode; id: string; className?: string }) {
  return (
    <section className={cx('ovsec', className)} aria-labelledby={id}>
      <header className="ovsec__head">
        <h2 className="section-title" id={id}>
          {title}
        </h2>
        {meta && <span className="ovsec__meta">{meta}</span>}
      </header>
      {children}
    </section>
  );
}

function NotReady({ what }: { what: string }) {
  return (
    <div className="ovcard">
      <Empty title={`${what} is not available`}>The plant connection is not ready yet. This fills in as soon as the robots report.</Empty>
    </div>
  );
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const EASE_MOVE = [0.77, 0, 0.175, 1] as const;

/* ── Diagnose ──────────────────────────────────────────────────────────────── */

/**
 * DIAGNOSE (beside the robots): the most urgent robot with its part, cause, action and controller code,
 * and the next robots that need attention under it. With nothing open: the plant's data sheet.
 * The card's border carries the severity of the robot it leads with.
 */
export function DiagnoseCard() {
  useRevision();
  const ops = opsOrNull();
  const list = ops ? attentionList() : [];
  const top = list[0];
  const rest = list.slice(1, 3);
  const more = list.length - 1 - rest.length;
  const open = ops?.findings.length ?? 0;
  return (
    <section className={cx('ovcard ovpanel diag', top?.sev.tone && `diag--${top.sev.tone}`)} aria-labelledby="ov-diagnose">
      <header className="ovpanel__head">
        <h2 className="ovpanel__title" id="ov-diagnose">
          Diagnose
        </h2>
        {top ? (
          top.f ? (
            <StageBadge stage={top.f.stage} />
          ) : (
            <ModeBadge mode={top.r.state.mode} />
          )
        ) : ops ? (
          <Chip tone="ok">All clear</Chip>
        ) : null}
        {top && (
          <Button variant="primary" size="s" className="ovpanel__action" onClick={() => openDiagnosis(top.r, top.f)}>
            Open diagnosis
          </Button>
        )}
      </header>
      {!ops ? (
        <Empty title="Diagnosis is not available">The plant connection is not ready yet. This fills in as soon as the robots report.</Empty>
      ) : top ? (
        <>
          <TopFinding row={top} />
          {rest.length > 0 && (
            <ul className="diag__more" aria-label="Also needs attention">
              {rest.map((row) => (
                <li key={row.r.id}>
                  <a
                    className="diag__row"
                    href={row.f ? routeToHash({ page: 'maintenance', findingId: row.f.id, workOrderId: null }) : routeToHash({ page: 'robot', robotId: row.r.id, tab: 'health' })}
                    onClick={(e) => plainClick(e) && openDiagnosis(row.r, row.f)}
                  >
                    <span className="diag__who">{robotShort(row.r)}</span>
                    <span className="diag__what">{row.f ? row.f.title : statusText(row.r).text}</span>
                    {row.f ? <StageBadge stage={row.f.stage} /> : <ModeBadge mode={row.r.state.mode} />}
                    <IconChevron size={14} />
                  </a>
                </li>
              ))}
              {more > 0 && <li className="diag__extra">and {more} more</li>}
            </ul>
          )}
        </>
      ) : (
        <CalmSheet open={open} />
      )}
    </section>
  );
}

/** The most urgent robot: which robot, which part, why, what to do, and the controller's code with its meaning. */
function TopFinding({ row }: { row: RobotRow }) {
  const { r, f } = row;
  const ops = opsOrNull();
  const codes = f?.codes.length ? f.codes : ops ? safe(() => ops.codesFor(r.id), [] as { code: string; text: string }[]) : [];
  const code = codes[0];
  const stopJ = r.state.stopJoint;
  const part = f ? f.title : stopJ >= 0 ? jointLabel(r, stopJ) : 'Whole robot';
  const cause = f ? f.diagnosis : statusText(r).text;
  const mode = MODE[r.state.mode] ?? MODE.idle;
  const modeInk = mode.tone === 'stop' || mode.tone === 'warn' || mode.tone === 'alert' ? `t-${mode.tone}` : undefined;
  return (
    <dl className="diag__facts">
      <div className="diag__fact">
        <dt>Robot</dt>
        <dd>
          <a
            className="diag__robot"
            href={routeToHash({ page: 'robot', robotId: r.id, tab: 'summary' })}
            onClick={(e) => plainClick(e) && goRobot(r.id, 'summary')}
          >
            {robotShort(r)}
          </a>
          <span className="diag__id mono">{r.id}</span>
          <span className={cx('diag__state', modeInk)}>{mode.short}</span>
        </dd>
      </div>
      <div className="diag__fact">
        <dt>Part</dt>
        <dd className="diag__part">{part}</dd>
      </div>
      <div className="diag__fact">
        <dt>Cause</dt>
        <dd>{cause}</dd>
      </div>
      {f?.action && (
        <div className="diag__fact">
          <dt>Action</dt>
          <dd>{f.action}</dd>
        </div>
      )}
      {code && (
        <div className="diag__fact">
          <dt>Code</dt>
          <dd>
            <Code code={code.code} text={code.text} />
          </dd>
        </div>
      )}
    </dl>
  );
}

/** Nothing open: the plant's data sheet, and any reading that has already crossed its limit. */
function CalmSheet({ open }: { open: number }) {
  const rs = robots();
  const matching = rs.filter((r) => !worstFinding(r) && !isStopped(r)).length;
  const over = overLimit();
  return (
    <>
      <dl className="diag__facts diag__facts--sheet">
        <div className="diag__fact">
          <dt>Robots matching their twin</dt>
          <dd className="num">
            {matching} of {rs.length}
          </dd>
        </div>
        <div className="diag__fact">
          <dt>Open findings</dt>
          <dd className="num">{open}</dd>
        </div>
        <div className="diag__fact">
          <dt>Readings over a limit</dt>
          <dd className={cx('num', over.length > 0 && 't-warn')}>{over.length}</dd>
        </div>
      </dl>
      {over.length > 0 && (
        <ul className="diag__more" aria-label="Readings over a limit">
          {over.slice(0, 2).map((o) => (
            <li key={`${o.robot.id}-${o.joint}-${o.key}`}>
              <a
                className="diag__row"
                href={routeToHash({ page: 'robot', robotId: o.robot.id, tab: 'twin' })}
                onClick={(e) => plainClick(e) && goJoint(o.robot.id, o.joint)}
              >
                <span className="diag__who">
                  {robotShort(o.robot)} · {jointLabel(o.robot, o.joint)}
                </span>
                <span className="diag__what t-warn">{cap(o.text)}</span>
                <span />
                <IconChevron size={14} />
              </a>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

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

/** Readings that have crossed their limit without an open finding yet, worst first. */
function overLimit(): { robot: RobotSim; joint: number; key: string; text: string; share: number }[] {
  const out: { robot: RobotSim; joint: number; key: string; text: string; share: number }[] = [];
  for (const r of robots())
    r.state.joints.forEach((_, i) =>
      jointReadings(r, i).forEach((x) => x.share >= 1 && out.push({ robot: r, joint: i, key: x.key, text: x.text, share: x.share })),
    );
  return out.sort((a, b) => b.share - a.share);
}

/* ── Robot cards ───────────────────────────────────────────────────────────── */

/**
 * When a card first turns bad (or gets worse) its ring pulses twice, once. Kept per robot for the whole
 * session, so coming back to the Overview does not pulse again. The class stays on for the length of
 * the two pulses so re-renders in between do not cut the animation.
 */
const RING_MS = 1500;
const ringSeen = new Map<string, { rank: number; at: number }>();
function freshRing(id: string, sev: Severity): boolean {
  const now = performance.now();
  if (!sev.tone) {
    ringSeen.delete(id);
    return false;
  }
  const seen = ringSeen.get(id);
  if (!seen || sev.rank > seen.rank + 5) {
    ringSeen.set(id, { rank: sev.rank, at: now });
    return true;
  }
  return now - seen.at < RING_MS;
}

/** One robot: its live 3D picture (the flagged part ringed), name, state, model and health. Opens the robot page. */
function RobotCardTile({ row }: { row: RobotRow }) {
  const { r, f, sev } = row;
  const ops = opsOrNull();
  const h = ops ? safe(() => ops.robotHealth(r.id), NaN) : NaN;
  const fresh = freshRing(r.id, sev);
  const label = `${robotShort(r)}, ${MODE[r.state.mode].label}${f ? `, ${STAGE[f.stage].label}: ${f.title}` : ''}, health ${pct(h)}`;
  return (
    <a
      className={cx('otile', sev.tone && `otile--${sev.tone}`, fresh && 'is-fresh')}
      href={routeToHash({ page: 'robot', robotId: r.id, tab: 'summary' })}
      aria-label={label}
      title={`${robotShort(r)} · ${modelName(r)} · ${lineShort(r.lineId)}`}
      onClick={(e) => plainClick(e) && goRobot(r.id, 'summary')}
      onMouseEnter={() => useUi.getState().setHover(r.id)}
      onMouseLeave={() => useUi.getState().setHover(null)}
    >
      <span className="otile__pic">
        <RobotThumb robotId={r.id} />
      </span>
      <RobotHead r={r} tone={sev.tone} meta={`${lineShort(r.lineId)} · ${PROGRAM[r.state.task.program] ?? r.state.task.program}`} />
      <span className="otile__health">
        <HealthBar value={h} thin />
        <span className={cx('otile__v num', healthTone(h) !== 'ok' && `t-${healthTone(h)}`)}>{pct(h)}</span>
      </span>
    </a>
  );
}

/** The eight robots in plant order (line A on top, line B under it), each with its live 3D picture. */
export function RobotGrid() {
  useRevision();
  const list = robotRows();
  if (list.length === 0)
    return (
      <div className="ovcard ogrid--empty">
        <Empty title="No robots connected">Robots appear here as soon as their controllers report.</Empty>
      </div>
    );
  return (
    <div className="ogrid" role="list" aria-label="Robots">
      {list.map((row) => (
        <div key={row.r.id} className="ogrid__cell" role="listitem">
          <RobotCardTile row={row} />
        </div>
      ))}
    </div>
  );
}

/* ── Predict ───────────────────────────────────────────────────────────────── */

type GearRow = { robot: RobotSim; joint: number; used: number; life: number };

/** The gearboxes with the most life used. */
function gearRows(count = 5): GearRow[] {
  const rows: GearRow[] = [];
  for (const r of robots())
    r.state.joints.forEach((j, i) => {
      if (!Number.isFinite(j.gearLifeUsed)) return;
      rows.push({ robot: r, joint: i, used: j.gearLifeUsed, life: j.gearLifeHours });
    });
  return rows.sort((a, b) => b.used - a.used).slice(0, count);
}

/**
 * Remaining gearbox life, steadied. The engine's life figure follows the duty of the last cycle, so it
 * swings from cycle to cycle (a UR elbow reads 9 000, 12 000, 10 100 h on consecutive cycles). Each row
 * keeps the life in log space as a running mean for its first five minutes, then as an exponential moving
 * average with a five-minute time constant (wall time), so neither one odd cycle nor the first sample
 * moves it far. The shown range only moves once the estimate leaves it.
 */
const LIFE_TAU_S = 300;
const lifeEst = new Map<string, { v: number; t: number; age: number; lo: number; hi: number }>();

function niceStep(x: number): number {
  const p = 10 ** Math.floor(Math.log10(Math.max(1e-9, x)));
  const m = x / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}

function roundedRange(rem: number): [number, number] {
  const step = Math.max(1, niceStep(rem * 0.12));
  const lo = Math.floor((rem * 0.94) / step) * step;
  let hi = Math.ceil((rem * 1.06) / step) * step;
  if (hi <= lo) hi = lo + step;
  return [lo, hi];
}

const LIFE_CAP_H = 50_000;

function remainingText(key: string, life: number, used: number): { text: string; tone: Tone | null; title?: string } {
  if (used >= 1) return { text: 'Past rated life', tone: 'stop', title: 'The gearbox has used all of its rated life at this duty' };
  if (!(life > 0) || life >= 999_999) {
    const prev = lifeEst.get(key);
    if (!prev) return { text: '–', tone: null, title: 'Not enough load yet to estimate' };
    return { text: rangeText(prev.lo, prev.hi), tone: null };
  }
  const now = performance.now() / 1000;
  const prev = lifeEst.get(key);
  const x = Math.log(life);
  // a gap (page not shown) counts as at most two seconds, so the first value after it cannot jump
  const dt = prev ? Math.min(2, Math.max(0, now - prev.t)) : 0;
  // the first sample counts as a quarter second of data (one refresh), so the running mean starts from it
  const age = prev ? prev.age + dt : 0.25;
  const a = prev ? Math.max(1 - Math.exp(-dt / LIFE_TAU_S), dt / age) : 1;
  const v = prev ? prev.v + (x - prev.v) * a : x;
  const rem = Math.exp(v) * (1 - used);
  let lo = prev?.lo ?? NaN;
  let hi = prev?.hi ?? NaN;
  if (!(rem >= lo && rem <= hi)) [lo, hi] = roundedRange(rem);
  lifeEst.set(key, { v, t: now, age, lo, hi });
  return { text: rangeText(lo, hi), tone: null };
}

function rangeText(lo: number, hi: number): string {
  if (lo >= LIFE_CAP_H) return `More than ${num(LIFE_CAP_H, 0)}${NB}h`;
  return `${num(lo, 0)}–${num(hi, 0)}${NB}h`;
}

function lifeTone(used: number): Tone {
  return used >= 1 ? 'stop' : used >= 0.9 ? 'alert' : used >= 0.8 ? 'warn' : 'off';
}

/** How many 40 px table rows fit in the card under its header and the table head (1 to 6). */
const PREDICT_ROW_H = 40;
const PREDICT_RESERVED = 48 + 37;
function useFitRows(ref: RefObject<HTMLElement | null>): number {
  const [n, setN] = useState(4);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const h = el.clientHeight;
      if (h > 0) setN(Math.max(1, Math.min(6, Math.floor((h - PREDICT_RESERVED) / PREDICT_ROW_H))));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return n;
}

/** PREDICT (under Diagnose): the gearboxes closest to the end of their rated life. A row opens that joint on the 3D twin. */
export function PredictCard() {
  useRevision();
  const ref = useRef<HTMLElement>(null);
  const fit = useFitRows(ref);
  const ready = opsOrNull() !== null;
  const rows = ready ? gearRows(fit) : [];
  return (
    <section ref={ref} className="ovcard ovpanel ovpredict" aria-labelledby="ov-predict">
      <header className="ovpanel__head">
        <h2 className="ovpanel__title" id="ov-predict">
          Predict
        </h2>
        <span className="ovpanel__meta">Gearbox life, most used first</span>
      </header>
      {!ready ? (
        <Empty title="Gearbox life is not available">The plant connection is not ready yet.</Empty>
      ) : rows.length === 0 ? (
        <Empty title="No gearbox data yet">Life estimates appear after each robot finishes its first cycle.</Empty>
      ) : (
        <table className="ptable">
          <thead>
            <tr>
              <th scope="col">Robot · joint</th>
              <th scope="col">Life used</th>
              <th scope="col" className="ta-r">
                Est. remaining
              </th>
              <th scope="col" aria-hidden="true" className="ptable__go" />
            </tr>
          </thead>
          <tbody>
            {rows.map((it) => {
              const name = `${robotShort(it.robot)} ${jointLabel(it.robot, it.joint).toLowerCase()}`;
              const key = `${it.robot.id}-${it.joint}`;
              const rem = remainingText(key, it.life, it.used);
              const tone = lifeTone(it.used);
              const gear = GEAR[it.robot.spec.joints[it.joint]?.gearType ?? ''] ?? 'Gearbox';
              return (
                <tr key={key} onClick={() => goJoint(it.robot.id, it.joint)} title={gear}>
                  <td>
                    <a
                      className="ptable__link"
                      href={routeToHash({ page: 'robot', robotId: it.robot.id, tab: 'twin' })}
                      aria-label={`Open ${name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (plainClick(e)) goJoint(it.robot.id, it.joint);
                      }}
                    >
                      {robotShort(it.robot)} · {jointLabel(it.robot, it.joint)}
                    </a>
                  </td>
                  <td>
                    <span className="lifeused">
                      <span className={cx('lifebar', `lifebar--${tone}`)} aria-hidden="true">
                        <span className="lifebar__fill" style={{ transform: `scaleX(${Math.max(0.02, Math.min(1, it.used))})` }} />
                      </span>
                      <span className={cx('num', tone !== 'off' && `t-${tone}`)}>{pct(Math.min(it.used, 2))}</span>
                    </span>
                  </td>
                  <td className={cx('ta-r num ptable__rem', rem.tone && `t-${rem.tone}`)} title={rem.title}>
                    {rem.text}
                  </td>
                  <td className="ptable__go" aria-hidden="true">
                    <IconChevron size={14} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}

/* ── Plant ─────────────────────────────────────────────────────────────────── */

interface PlantFigure {
  key: string;
  label: string;
  value: string;
  unit?: string;
  /** Tone of the value itself (only when that value is out of band). */
  tone: Tone | null;
  /** Supporting line, or the reason when something is out of band. */
  sub: string;
  subTone: Tone | null;
}

function plantFigures(ops: Ops): PlantFigure[] {
  const k = ops.kpis;
  const c = modeCounts();
  const moving = c.running + c.reduced;
  const down = c.total - moving - c.service;

  const avTone: Tone | null = k.availability < 0.85 ? 'stop' : k.availability < 0.97 ? 'warn' : null;
  const avSub = down > 0 ? `${down} ${down === 1 ? 'robot' : 'robots'} stopped` : c.service > 0 ? `${c.service} in service` : `${moving} of ${c.total} running`;

  const lines = LAYOUT.lines.map((l) => {
    const t = k.throughput[l.id];
    const planned = t?.planned ?? l.plannedUnitsPerHour;
    const ratio = planned > 0 && t ? t.actual / planned : NaN;
    return { id: l.id, ratio };
  });
  const known = lines.filter((l) => Number.isFinite(l.ratio));
  const avg = known.length ? known.reduce((s, l) => s + l.ratio, 0) / known.length : NaN;
  const worst = known.reduce<{ id: string; ratio: number } | null>((w, l) => (!w || l.ratio < w.ratio ? l : w), null);
  const tpTone: Tone | null = !worst ? null : worst.ratio < 0.85 ? 'stop' : worst.ratio < 0.97 ? 'warn' : null;

  const pDev = devFrac(k.powerKW, k.powerExpectedKW);
  const enTone: Tone | null = k.powerExpectedKW > 0.1 && pDev > 0.1 ? 'warn' : null;

  const env = envTiles();
  const amb = env.find((t) => t.key === 'amb')!;
  const hum = env.find((t) => t.key === 'hum')!;
  const worstEnv = env.filter((t) => t.tone !== 'ok').sort((a, b) => toneRank(b.tone) - toneRank(a.tone))[0];
  const envTone = (t: Tone): Tone => (t === 'alert' ? 'stop' : t);

  return [
    { key: 'avail', label: 'Availability', value: pct(k.availability), tone: avTone, sub: avSub, subTone: down > 0 ? avTone : null },
    {
      key: 'thru',
      label: 'Throughput',
      value: pct(avg),
      unit: 'of plan',
      tone: tpTone,
      sub: tpTone && worst ? `${lineShort(worst.id)} at ${pct(worst.ratio)} of plan` : known.length > 1 ? 'All lines on plan' : 'On plan',
      subTone: tpTone,
    },
    {
      key: 'energy',
      label: 'Energy cost',
      value: money(k.energyCostHour, k.currency, 2),
      unit: 'per hour',
      tone: enTone,
      sub: enTone ? `${dev(k.powerKW, k.powerExpectedKW)} above the twin` : `${num(k.powerKW, 1)}${NB}kW now`,
      subTone: enTone,
    },
    {
      key: 'room',
      label: 'Room',
      value: `${amb.value}${NB}${amb.unit}`,
      tone: amb.tone !== 'ok' ? envTone(amb.tone) : null,
      sub: worstEnv ? `${worstEnv.label} ${worstEnv.value}${NB}${worstEnv.unit === '% of nominal' ? '%' : worstEnv.unit}, ${worstEnv.state.toLowerCase()}` : `${hum.value}${NB}% humidity`,
      subTone: worstEnv ? envTone(worstEnv.tone) : null,
    },
  ];
}

const toneRank = (t: Tone) => (t === 'alert' || t === 'stop' ? 2 : t === 'warn' ? 1 : 0);

/** PLANT (below, left): four numbers for the plant right now; out-of-band values take their status colour. */
export function PlantCard() {
  useRevision();
  const ops = opsOrNull();
  return (
    <section className="ovcard ovpanel ovplant" aria-labelledby="ov-plant">
      <header className="ovpanel__head">
        <h2 className="ovpanel__title" id="ov-plant">
          Plant
        </h2>
        <span className="ovpanel__meta">Right now</span>
      </header>
      {!ops ? (
        <Empty title="Plant data is not available">The plant connection is not ready yet.</Empty>
      ) : (
        <dl className="pfigs">
          {plantFigures(ops).map((fg) => (
            <div key={fg.key} className="pfig" title={fg.subTone ? fg.sub : undefined}>
              <dt className="pfig__k">{fg.label}</dt>
              <dd className={cx('pfig__v num', fg.tone && `t-${fg.tone}`)}>
                {fg.value}
                {fg.unit && <span className="pfig__unit">{fg.unit}</span>}
              </dd>
              <dd className={cx('pfig__sub', fg.subTone && `t-${fg.subTone}`)}>{fg.sub}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

/** PLANT POWER (below, right): plant power over time, measured against the twin; the gap between the two lines is shaded. */
export function PlantPowerCard() {
  return (
    <section className="ovcard ovpanel ovpower" aria-labelledby="ov-power">
      <header className="ovpanel__head">
        <h2 className="ovpanel__title" id="ov-power">
          Plant power
        </h2>
        <span className="ppower__legend">
          <span className="ppower__key">
            <span className="ppower__swatch ppower__swatch--measured" aria-hidden="true" />
            Measured
          </span>
          <span className="ppower__key">
            <span className="ppower__swatch ppower__swatch--twin" aria-hidden="true" />
            Twin
          </span>
        </span>
      </header>
      <div className="ovpower__chart">
        <TrendChart
          dp={1}
          minSpan={1}
          relSpan={1}
          band
          height={92}
          fps={2}
          emptyText="Collecting plant power"
          lines={[
            { get: () => plantSeries('powerKW'), tone: 'ink', label: '' },
            { get: () => plantSeries('powerExpectedKW'), tone: 'twin', label: '' },
          ]}
        />
      </div>
    </section>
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
  const k = opsOrNull()?.kpis;
  if (!k) return [];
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
