/**
 * Finding blocks: stage tag, compact lists, the technician card, health trend + projection, evidence
 * (measured vs synthetic failure), per-joint deviation bars and the confirm / plan-repair actions.
 */
import type { ReactNode } from 'react';
import { getEngine, getOps } from '../../app/runtime';
import { useUi } from '../../app/uiStore';
import type { Finding, RobotSim } from '../../sim/contract';
import { CompareChart } from '../charts/CompareChart';
import { IndicatorChart } from '../charts/IndicatorChart';
import { NB, failureWindow, num, pct, stamp } from '../lib/format';
import { goMaintenance, goToFinding } from '../lib/nav';
import { cycleResidual, robotById, robotShort, safe } from '../lib/sim';
import { STAGE, STAGE_ORDER, isComponentKind } from '../lib/words';
import { IconArrowUpRight, IconCheck, IconChevron, IconWrench } from '../components/Icons';
import { Button, Card, Code, Micro, StageBadge, cx } from '../components/Primitives';

/** A finding's severity badge (Watch, Degrading, Critical, Failed). */
export function StageTag({ f }: { f: Finding }) {
  return <StageBadge stage={f.stage} />;
}

/**
 * The predicted-failure figure in plain words: a window ("in 2–3 weeks"), "Failed", "Estimating…" while a wear
 * trend is still too short to project, "Stable for now" when a wear trend exists but is not worsening, and
 * "Not predictable" only for causes that have no wear trend by nature (collision, supply, room, process…).
 */
export function predictText(f: Finding): { text: string; sub: string } {
  if (f.stage === 'failed') return { text: 'Failed', sub: 'needs repair now' };
  const win = failureWindow(f.rulHours);
  if (win && f.rulHours) return { text: win, sub: `${num(f.rulHours.low, 0)}–${num(f.rulHours.high, 0)}${NB}h of operation` };
  if (!isComponentKind(f.component)) return { text: 'Not predictable', sub: 'sudden or outside cause, no wear trend' };
  const t = safe(() => getOps().indicatorTrend(f.id), null);
  const n = t?.t.length ?? 0;
  const span = n > 1 ? t!.t[n - 1] - t!.t[0] : 0;
  if (n < 6 || span < 2) return { text: 'Estimating…', sub: 'the trend needs about 2 h of operation' };
  return { text: 'Stable for now', sub: 'the wear trend is not getting worse' };
}

/** The match with the twin means nothing once the part has failed, so it is shown only before that. */
export function showsMatch(f: Finding): boolean {
  return f.stage !== 'failed';
}

/** Short form of `predictText` for lists. */
export function windowText(f: Finding): string {
  return predictText(f).text;
}

/**
 * Compact clickable finding rows (click → the robot's Health tab with the finding). `compact` (the 3D twin's
 * narrow inspector) keeps only the match on the right, so the cause has room for its two lines.
 */
export function FindingsList({
  list,
  showRobot = true,
  empty,
  onPick,
  activeId,
  compact = false,
}: {
  list: Finding[];
  showRobot?: boolean;
  empty?: ReactNode;
  onPick?: (f: Finding) => void;
  activeId?: string | null;
  compact?: boolean;
}) {
  if (!list.length) return <>{empty ?? null}</>;
  return (
    <ul className="flist">
      {list.map((f) => {
        const r = robotById(f.robotId);
        return (
          <li key={f.id}>
            <button
              type="button"
              className={cx('frow', activeId === f.id && 'is-active')}
              onClick={() => (onPick ? onPick(f) : goToFinding(f))}
              onMouseEnter={() => useUi.getState().setHover(f.robotId, f.joint >= 0 ? f.joint : null)}
              onMouseLeave={() => useUi.getState().setHover(null)}
            >
              <StageTag f={f} />
              <span className="frow__main">
                <span className="frow__title">{f.title}</span>
                <span className="frow__sub">
                  {showRobot ? `${robotShort(r)} · ${f.robotId} · ` : ''}
                  {f.diagnosis}
                </span>
              </span>
              {/* A failed finding shows nothing here: "Failed" would repeat the badge, and its match is meaningless. */}
              <span className="frow__right">
                {showsMatch(f) && (
                  <>
                    {!compact && <span className={cx('frow__win', f.stage !== 'watch' && f.rulHours && 't-alert')}>{windowText(f)}</span>}
                    <span className="frow__conf">{pct(f.confidence)} match</span>
                  </>
                )}
              </span>
              <IconChevron size={12} className="frow__chev" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Compact finding summary (robot summary, inspector). Click → Health tab. */
export function FindingMini({ f, onOpen }: { f: Finding; onOpen?: () => void }) {
  return (
    <button type="button" className={cx('fmini', `fmini--${f.stage}`)} onClick={onOpen ?? (() => goToFinding(f))}>
      <span className="fmini__tag micro">{STAGE[f.stage].tag}</span>
      <span className="fmini__title">{f.title}</span>
      <span className="fmini__diag">{f.diagnosis}</span>
      <span className="fmini__figs">
        {showsMatch(f) && (
          <span>
            <span className="micro">Confidence</span>
            <span className="fmini__v">{pct(f.confidence)}</span>
          </span>
        )}
        <span>
          <span className="micro">Predicted failure</span>
          <span className="fmini__v">{windowText(f)}</span>
        </span>
        <span>
          <span className="micro">Action</span>
          <span className="fmini__v">{f.action}</span>
        </span>
      </span>
      {f.codes.length > 0 && (
        <span className="fmini__codes">
          {f.codes.map((c) => (
            <Code key={c.code} code={c.code} text={c.text} />
          ))}
        </span>
      )}
      <span className="fmini__open micro">Open</span>
    </button>
  );
}

/** The technician card: stage tag, title, diagnosis, confidence / predicted failure / action, codes. */
export function FindingCard({ f, children }: { f: Finding; children?: ReactNode }) {
  const st = STAGE[f.stage];
  const pred = predictText(f);
  const severe = STAGE_ORDER[f.stage] >= 1;
  const now = getEngine().clock.simHours;
  return (
    <section className={cx('fcard', severe ? 'fcard--alert' : 'fcard--warn')}>
      <div className="fcard__top">
        <span className={cx('micro', severe ? 't-alert' : 't-warn')}>{st.tag}</span>
        <span className="micro">first seen {stamp(f.firstSeenSimHours, now)}</span>
      </div>
      <h2 className="fcard__title">{f.title}</h2>
      <p className="fcard__diag">{f.diagnosis}</p>
      <div className="fcard__figs">
        {showsMatch(f) && (
          <div className="kfig">
            <Micro>Confidence</Micro>
            <span className="kfig__v">{pct(f.confidence)}</span>
            <span className="kfig__bar">
              <span style={{ transform: `scaleX(${Math.max(0, Math.min(1, f.confidence))})` }} />
            </span>
          </div>
        )}
        <div className="kfig">
          <Micro>Predicted failure</Micro>
          <span className={cx('kfig__v', severe && (f.rulHours || f.stage === 'failed') && 't-alert')}>{pred.text}</span>
          <span className="kfig__sub">{pred.sub}</span>
        </div>
        <div className="kfig">
          <Micro>Action</Micro>
          <span className="kfig__v kfig__v--text">{f.action}</span>
        </div>
      </div>
      {f.codes.length > 0 && (
        <div className="fcard__codes">
          <Micro>Controller code{f.codes.length > 1 ? 's' : ''}</Micro>
          {f.codes.map((c) => (
            <Code key={c.code} code={c.code} text={c.text} />
          ))}
        </div>
      )}
      {children}
    </section>
  );
}

/** Health indicator — trend + projection (alert and failure thresholds, dashed orange projection). */
export function IndicatorCard({ f, height = 170 }: { f: Finding; height?: number }) {
  return (
    <Card
      label="Health trend and projection"
      meta={
        <span className="card__meta-text">
          {f.indicator.name} {pct(f.indicator.value)}
        </span>
      }
    >
      <IndicatorChart
        height={height}
        get={() => {
          const t = safe(() => getOps().indicatorTrend(f.id), null);
          if (!t) return null;
          return { ...t, alert: f.indicator.alert, failure: f.indicator.failure, endText: f.rulHours ? `failure ${failureWindow(f.rulHours)}` : null };
        }}
      />
    </Card>
  );
}

/** Evidence: measured vs the twin's synthetic failure ("match NN %"), evidence lines, per-joint bars. */
export function EvidenceCard({ f, robot, height = 170 }: { f: Finding; robot: RobotSim; height?: number }) {
  const severe = STAGE_ORDER[f.stage] >= 1;
  const js = f.joint >= 0 ? robot.spec.joints[f.joint] : undefined;
  const match = showsMatch(f) ? <span className="match">{pct(f.confidence)} match</span> : undefined;
  if (f.joint < 0) {
    return (
      <Card label="Evidence · measured vs twin" meta={match} tone={severe ? 'alert' : undefined}>
        <p className="card__lede">What the controller measures, next to what the twin expects for the same work.</p>
        <EvidenceLines f={f} first />
      </Card>
    );
  }
  return (
    <Card label="Evidence · measured vs synthetic failure" meta={match} tone={severe ? 'alert' : undefined}>
      <p className="card__lede">
        Motor current{js ? ` of ${js.label} (${js.tag})` : ''} over the last cycle. The twin replays the same motion healthy, and again with the diagnosed
        fault.
      </p>
      <CompareChart height={height} get={() => safe(() => getOps().evidenceWaveform(f.id), null)} />
      <EvidenceLines f={f} />
      <JointBars robot={robot} focus={f.joint} />
    </Card>
  );
}

export function EvidenceLines({ f, first }: { f: Finding; first?: boolean }) {
  if (!f.evidence.length) return null;
  return (
    <table className={cx('evid', first && 'evid--first')}>
      <tbody>
        {f.evidence.map((e, i) => {
          const d = e.deviationPct;
          const ok = d !== undefined && Number.isFinite(d);
          const tone = !ok ? '' : Math.abs(d) >= 15 ? 't-alert' : Math.abs(d) >= 6 ? 't-warn' : '';
          return (
            <tr key={i}>
              <td className="evid__label">{e.label}</td>
              <td className="ta-r num evid__v">{e.value}</td>
              <td className="ta-r evid__exp">{e.expected ? (/^twin\b/i.test(e.expected) ? e.expected : `twin ${e.expected}`) : ''}</td>
              <td className={cx('ta-r num evid__d', tone)}>{!ok ? '' : `${d > 0 ? '+' : d < 0 ? '−' : ''}${num(Math.abs(d), 0)}${NB}%`}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** RMS residual of measured vs twin current per joint over the last cycle: the faulty joint stands out. */
export function JointBars({ robot, focus }: { robot: RobotSim; focus: number }) {
  const ops = getOps();
  const vals = robot.state.joints.map((_, i) => {
    const res = cycleResidual(robot, i);
    return Number.isFinite(res) ? res : 1 - safe(() => ops.jointHealth(robot.id, i), 1);
  });
  const max = Math.max(0.25, ...vals.filter(Number.isFinite));
  return (
    <div className="jbars">
      <div className="jbars__head">
        <Micro>Deviation from the twin, per joint</Micro>
      </div>
      {vals.map((v, i) => {
        const fs = ops.findings.filter((x) => x.robotId === robot.id && x.joint === i);
        const worst = fs.reduce((m, x) => Math.max(m, STAGE_ORDER[x.stage]), -1);
        const state = worst >= 1 ? 'Failure risk' : worst === 0 ? 'Watch' : 'OK';
        const tone = worst >= 1 ? 'alert' : worst === 0 ? 'warn' : 'ok';
        return (
          <div key={i} className={cx('jbar', i === focus && 'is-focus')}>
            <span className="jbar__label">{robot.spec.joints[i]?.label ?? `Joint ${i + 1}`}</span>
            <span className="jbar__track">
              <span
                className={`t-bg-${tone === 'ok' ? 'ink' : tone}`}
                style={{ transform: `scaleX(${Math.max(0.02, Math.min(1, (Number.isFinite(v) ? v : 0) / max))})` }}
              />
            </span>
            <span className="jbar__v num">{Number.isFinite(v) ? `${num(v * 100, 0)}${NB}%` : '–'}</span>
            <span className={cx('jbar__state', tone !== 'ok' && `t-${tone}`)}>{state}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Confirm the finding, plan the repair in Maintenance (or open its work order). */
export function FindingActions({ f, compact }: { f: Finding; compact?: boolean }) {
  const ops = getOps();
  const wo = f.workOrderId ? ops.workOrders.find((w) => w.id === f.workOrderId) : undefined;
  return (
    <div className={cx('factions', compact && 'factions--compact')}>
      {f.confirmed ? (
        <span className="factions__done">
          <IconCheck size={14} />
          Confirmed
        </span>
      ) : (
        <Button variant="primary" onClick={() => ops.confirmFinding(f.id)}>
          Confirm finding
        </Button>
      )}
      {wo ? (
        <Button variant="secondary" icon={<IconWrench size={14} />} onClick={() => goMaintenance(null, wo.id)}>
          Open work order
        </Button>
      ) : (
        <Button variant={f.confirmed ? 'primary' : 'secondary'} icon={<IconWrench size={14} />} onClick={() => goMaintenance(f.id)}>
          Plan repair
        </Button>
      )}
      {!compact && (
        <button type="button" className="linkbtn factions__link" onClick={() => goMaintenance(f.id)}>
          Procedure and costs in Maintenance <IconArrowUpRight size={12} />
        </button>
      )}
    </div>
  );
}
