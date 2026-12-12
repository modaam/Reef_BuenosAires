/**
 * Robot blocks: machine status (mode, controller code with its meaning, reset), the problem-first lead
 * panel of the Summary, key figures, the joints table, compact joint health, key specs, energy, supply
 * and environment, repair or replace, next maintenance.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { getEngine, getOps } from '../../app/runtime';
import { useUi } from '../../app/uiStore';
import type { Finding, RobotSim, WorkOrder } from '../../sim/contract';
import { LiveTraces } from '../charts/LiveTraces';
import { SeriesKey } from '../charts/SeriesKey';
import { NB, dev, devFrac, duration, money, num, pct, stamp, u } from '../lib/format';
import { goJoint, goMaintenance, goRobot, goToFinding } from '../lib/nav';
import { findingsForRobot, jointLabel, lastValue, recentRms, robotShort, safe } from '../lib/sim';
import { MODE, STAGE, STAGE_ORDER, STOP_REASON, WO_STATUS, healthTone, isComponentKind, type Tone } from '../lib/words';
import { FindingsList, predictText, showsMatch } from './findings';
import { lifeText } from './joint';
import { IconArrowUpRight, IconReset, IconWrench } from '../components/Icons';
import { Button, Card, Chip, Code, Figure, HealthBar, ModeBadge, StageBadge, cx } from '../components/Primitives';

/* ── Status ────────────────────────────────────────────────────────────────── */

/** Plain words for the robot's state: "Supply voltage too low", "Running at 70 % of programmed speed". */
export function statusText(r: RobotSim): { text: string; tone: Tone } {
  const s = r.state;
  const m = MODE[s.mode];
  const reason = s.stopReason ? STOP_REASON[s.stopReason] : null;
  if (s.mode === 'protective_stop' || s.mode === 'fault')
    return { text: reason ?? (s.mode === 'fault' ? 'Hardware fault' : 'Stopped by the controller'), tone: 'stop' };
  if (s.mode === 'reduced' || (s.mode === 'running' && s.speedScale < 0.995))
    return { text: `Running at ${pct(s.speedScale)} of programmed speed${reason ? `, ${reason.toLowerCase()}` : ''}`, tone: 'warn' };
  if (s.mode === 'maintenance') return { text: 'Held in the service pose for maintenance', tone: 'twin' };
  if (s.mode === 'powered_off') return { text: 'No power at the controller', tone: 'off' };
  if (s.mode === 'idle') return { text: 'Waiting for a program', tone: 'off' };
  return { text: m.label, tone: 'ok' };
}

const isStopped = (r: RobotSim) => r.state.mode === 'protective_stop' || r.state.mode === 'fault';

/**
 * The robot's machine state for the page header: the mode badge and, when it is not plainly running,
 * the reason, the joint, the controller code(s) with their meaning and, in a protective stop, Reset.
 * A code always carries its meaning; the reason in words is shown only when the controller gives no code.
 */
export function StatusLine({ r }: { r: RobotSim }) {
  const s = r.state;
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    if (!msg) return;
    const id = window.setTimeout(() => setMsg(null), 4000);
    return () => window.clearTimeout(id);
  }, [msg]);
  const st = statusText(r);
  const codes = safe(() => getOps().codesFor(r.id), [] as { code: string; text: string }[]);
  const stopped = isStopped(r);
  const plainRun = s.mode === 'running' && s.speedScale >= 0.995;
  const text = plainRun || (stopped && codes.length > 0) ? null : st.text;
  const showJoint = s.stopJoint >= 0 && (stopped || s.mode === 'reduced');
  return (
    <div className="rstatus">
      <ModeBadge mode={s.mode} />
      {text && <span className={cx('rstatus__text', st.tone === 'stop' ? 't-stop' : st.tone === 'warn' ? 't-warn' : 't-muted')}>{text}</span>}
      {showJoint && <span className="rstatus__joint">{jointLabel(r, s.stopJoint)}</span>}
      {codes.slice(0, 2).map((c) => (
        <Code key={c.code} code={c.code} text={c.text} />
      ))}
      {s.mode === 'protective_stop' && (
        <Button
          size="s"
          variant="primary"
          icon={<IconReset size={14} />}
          onClick={() => {
            const ok = r.reset();
            setMsg(ok ? null : 'The cause is still present.');
          }}
        >
          Reset
        </Button>
      )}
      {msg && (
        <span className="rstatus__msg t-stop" role="status">
          {msg}
        </span>
      )}
    </div>
  );
}

/* ── Lead panel (Summary): the problem first ───────────────────────────────── */

/** The one next step for a finding: plan the repair, or open its work order once it is planned. */
export function RepairAction({ f, size = 'm' }: { f: Finding; size?: 's' | 'm' }) {
  const wo = f.workOrderId ? safe(() => getOps().workOrders.find((w) => w.id === f.workOrderId), undefined) : undefined;
  if (wo)
    return (
      <Button variant="primary" size={size} icon={<IconWrench size={14} />} onClick={() => goMaintenance(null, wo.id)}>
        Open work order
      </Button>
    );
  return (
    <Button variant="primary" size={size} icon={<IconWrench size={14} />} onClick={() => goMaintenance(f.id)}>
      Plan repair
    </Button>
  );
}

/** Open the 3D twin on the finding's part, else on the stopped joint, else on the whole robot. */
export function openTwinOn(r: RobotSim, f?: Finding) {
  if (f && f.joint >= 0) goJoint(r.id, f.joint, isComponentKind(f.component) ? f.component : undefined);
  else if (isStopped(r) && r.state.stopJoint >= 0) goJoint(r.id, r.state.stopJoint);
  else goRobot(r.id, 'twin');
}

function Fact({ k, children, wide, className }: { k: string; children: ReactNode; wide?: boolean; className?: string }) {
  return (
    <div className={cx('lead__fact', wide && 'lead__fact--wide')}>
      <dt>{k}</dt>
      <dd className={className}>{children}</dd>
    </div>
  );
}

/**
 * The top of the Summary: the most urgent finding (severity, part, cause, recommended action, one next
 * step), else the open work order, else the stop, else a calm "all joints match the twin".
 */
export function LeadPanel({ r }: { r: RobotSim }) {
  const findings = findingsForRobot(r.id);
  const ops = getOps();
  if (findings[0]) return <FindingLead r={r} f={findings[0]} more={findings.slice(1)} />;
  const wo =
    ops.workOrders.find((w) => w.robotId === r.id && w.status === 'in_progress') ?? ops.workOrders.find((w) => w.robotId === r.id && w.status === 'scheduled');
  if (wo) return <OrderLead wo={wo} />;
  if (isStopped(r)) return <StopLead r={r} />;
  return <CalmLead r={r} />;
}

function FindingLead({ r, f, more }: { r: RobotSim; f: Finding; more: Finding[] }) {
  const pred = predictText(f);
  const st = STAGE[f.stage];
  const severe = STAGE_ORDER[f.stage] >= 1;
  return (
    <section className={cx('card lead', `lead--${st.tone}`)} aria-label="Most urgent finding">
      <div className="lead__badges">
        <StageBadge stage={f.stage} />
        {f.codes.slice(0, 2).map((c) => (
          <Code key={c.code} code={c.code} text={c.text} />
        ))}
      </div>
      <h2 className="lead__title">{f.title}</h2>
      <p className="lead__cause">{f.diagnosis}</p>
      <dl className="lead__facts">
        <Fact k="Recommended action" wide>
          {f.action}
        </Fact>
        <Fact k="Predicted failure" className={cx(severe && (f.rulHours || f.stage === 'failed') && `t-${st.tone}`)}>
          {pred.text}
        </Fact>
        {showsMatch(f) && (
          <Fact k="Match with the twin" className="num">
            {pct(f.confidence)}
          </Fact>
        )}
      </dl>
      <div className="lead__actions">
        <RepairAction f={f} />
        <button type="button" className="linkbtn lead__link" onClick={() => goToFinding(f)}>
          Full diagnosis <IconArrowUpRight size={12} />
        </button>
      </div>
      {more.length > 0 && (
        <div className="lead__more">
          <h3 className="lead__more-title">
            Other findings <span className="lead__count num">{more.length}</span>
          </h3>
          <FindingsList list={more} showRobot={false} />
        </div>
      )}
    </section>
  );
}

function OrderLead({ wo }: { wo: WorkOrder }) {
  const st = WO_STATUS[wo.status];
  const p = Math.max(0, Math.min(1, wo.progress));
  return (
    <section className="card lead lead--calm" aria-label="Work order">
      <div className="lead__badges">
        <Chip tone={st.tone}>{st.label}</Chip>
        <span className="lead__id mono">{wo.id}</span>
      </div>
      <h2 className="lead__title">{wo.title}</h2>
      <p className="lead__cause">
        {wo.status === 'scheduled'
          ? `Planned for the next stop, ${duration(wo.procedure.downtimeHours)} of downtime.`
          : `Step ${wo.stepIndex + 1} of ${wo.procedure.steps.length}: ${wo.procedure.steps[wo.stepIndex]?.title ?? 'in progress'}.`}
      </p>
      {wo.status === 'in_progress' && (
        <div className="lead__progress">
          <HealthBar value={p} tone="info" />
          <span className="num">{pct(p)}</span>
        </div>
      )}
      <div className="lead__actions">
        <Button variant="primary" icon={<IconWrench size={14} />} onClick={() => goMaintenance(null, wo.id)}>
          Open work order
        </Button>
      </div>
    </section>
  );
}

function StopLead({ r }: { r: RobotSim }) {
  const st = statusText(r);
  const codes = safe(() => getOps().codesFor(r.id), [] as { code: string; text: string }[]);
  const j = r.state.stopJoint;
  return (
    <section className="card lead lead--stop" aria-label="Stop">
      <div className="lead__badges">
        <ModeBadge mode={r.state.mode} />
        {codes.slice(0, 2).map((c) => (
          <Code key={c.code} code={c.code} text={c.text} />
        ))}
      </div>
      <h2 className="lead__title">{st.text}</h2>
      <p className="lead__cause">
        {r.state.mode === 'fault' ? 'A hardware fault. The robot needs maintenance before it can run.' : 'No part is damaged. Reset once the cause is gone.'}
      </p>
      {j >= 0 && (
        <dl className="lead__facts">
          <Fact k="Stopped joint">{jointLabel(r, j)}</Fact>
        </dl>
      )}
    </section>
  );
}

function CalmLead({ r }: { r: RobotSim }) {
  const ops = getOps();
  const now = getEngine().clock.simHours;
  let worst = -1;
  let used = -1;
  r.state.joints.forEach((j, i) => {
    if (Number.isFinite(j.gearLifeUsed) && j.gearLifeUsed > used) {
      used = j.gearLifeUsed;
      worst = i;
    }
  });
  const jw = worst >= 0 ? r.state.joints[worst] : undefined;
  const lastDone = [...ops.workOrders].reverse().find((w) => w.robotId === r.id && w.status === 'done');
  return (
    <section className="card lead lead--calm" aria-label="Robot health">
      <h2 className="lead__title">Every joint matches its twin</h2>
      <p className="lead__cause">No open findings. Current, torque, temperature and vibration agree with the twin on all six joints.</p>
      <dl className="lead__facts">
        {jw && (
          <Fact k="Most used gearbox">
            {jointLabel(r, worst)}, {pct(jw.gearLifeUsed)} of rated life
          </Fact>
        )}
        {jw && Number.isFinite(jw.gearLifeHours) && <Fact k="Gear life left at this duty">{lifeText(jw.gearLifeHours)}</Fact>}
        <Fact k="Last service">{lastDone ? `${stamp(lastDone.finishedSimHours ?? now, now)}, ${lastDone.title}` : 'None since the plant started'}</Fact>
      </dl>
    </section>
  );
}

/* ── Key figures ───────────────────────────────────────────────────────────── */

function DevSub({ text, m, e }: { text: string; m: number; e: number }) {
  const v = devFrac(m, e);
  const tone = Math.abs(v) > 0.15 ? 't-alert' : Math.abs(v) > 0.06 ? 't-warn' : '';
  return (
    <>
      {text}, <span className={tone}>{dev(m, e)}</span>
    </>
  );
}

/** Four live figures under the lead: power, energy per cycle, cycle time, energy waste. */
export function KeyFigures({ r }: { r: RobotSim }) {
  const s = r.state;
  const eco = safe(() => getOps().economics(r.id), null);
  const cur = getOps().kpis.currency;
  const waste = eco?.energyWasteHour ?? NaN;
  const first = s.task.cycles < 1 || !(s.cycleTimeS > 0);
  return (
    <section className="card keyfigs" aria-label="Key figures">
      <Figure
        label="Power"
        value={num(s.powerW / 1000, 2)}
        unit="kW"
        sub={<DevSub text={`twin ${num(s.powerExpectedW / 1000, 2)}${NB}kW`} m={s.powerW} e={s.powerExpectedW} />}
        size="s"
      />
      <Figure
        label="Energy per cycle"
        value={first ? '–' : num(s.cycleEnergyWh, 1)}
        unit={first ? undefined : 'Wh'}
        sub={first ? 'after the first full cycle' : <DevSub text={`twin ${num(s.cycleEnergyExpectedWh, 1)}${NB}Wh`} m={s.cycleEnergyWh} e={s.cycleEnergyExpectedWh} />}
        size="s"
      />
      <Figure
        label="Cycle time"
        value={first ? '–' : num(s.cycleTimeS, 1)}
        unit={first ? undefined : 's'}
        sub={first ? `nominal ${num(s.cycleTimeNominalS, 1)}${NB}s` : <DevSub text={`nominal ${num(s.cycleTimeNominalS, 1)}${NB}s`} m={s.cycleTimeS} e={s.cycleTimeNominalS} />}
        size="s"
      />
      <Figure
        label="Energy waste"
        value={money(waste, cur, 2)}
        unit="/h"
        tone={waste > 0.01 ? 'alert' : undefined}
        sub={waste > 0.01 ? `${money(waste * 24, cur, 2)} per day at this rate` : 'none above the twin'}
        size="s"
      />
    </section>
  );
}

/* ── Key specs ─────────────────────────────────────────────────────────────── */

export function specItems(r: RobotSim): [string, string][] {
  const sp = r.spec;
  return [
    ['Payload', u(sp.payloadKg, sp.payloadKg < 20 ? 1 : 0, 'kg')],
    ['Reach', u(sp.reachM, 2, 'm')],
    ['Mass', u(sp.massKg, sp.massKg < 100 ? 1 : 0, 'kg')],
    ['Supply', `${sp.supply.phases === 3 ? '3 × ' : ''}${sp.supply.nominalV}${NB}V, ${sp.supply.frequencyHz}${NB}Hz`],
    ['Repeatability', `±${u(sp.repeatabilityMm, 2, 'mm')}`],
    ['Controller', sp.controller],
    ['Typical power', u(sp.typicalPowerW / 1000, sp.typicalPowerW < 1000 ? 2 : 1, 'kW')],
    ['Rated room', `${sp.ambientMinC}–${sp.ambientMaxC}${NB}°C`],
  ];
}

export function SpecsCard({ r }: { r: RobotSim }) {
  return (
    <Card label="Key specifications" meta={<span className="card__meta-text">{`${r.spec.brand} ${r.spec.displayName}`}</span>}>
      <dl className="speclist">
        {specItems(r).map(([k, v]) => (
          <div key={k} className="speclist__row">
            <dt>{k}</dt>
            <dd className="num">{v}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

/* ── Joint health (compact, for the 3D inspector) ──────────────────────────── */

function jointFinding(r: RobotSim, joint: number): Finding | undefined {
  return findingsForRobot(r.id).find((x) => x.joint === joint);
}

export function JointHealthCard({ r, onPick, label = 'Joint health' }: { r: RobotSim; onPick?: (j: number) => void; label?: string }) {
  const ops = getOps();
  const hoverJ = useUi((s) => (s.hoverRobotId === r.id ? s.hoverJoint : null));
  return (
    <Card label={label} meta={<span className="card__meta-text">Health</span>} flush>
      <ul className="jhealth">
        {r.spec.joints.map((js, i) => {
          const h = safe(() => ops.jointHealth(r.id, i), NaN);
          const f = jointFinding(r, i);
          return (
            <li key={i}>
              <button
                type="button"
                className={cx('jhealth__row', hoverJ === i && 'is-hover')}
                onClick={() => onPick?.(i)}
                onMouseEnter={() => useUi.getState().setHover(r.id, i)}
                onMouseLeave={() => useUi.getState().setHover(null)}
              >
                <span className="jhealth__tag mono">{js.tag}</span>
                <span className="jhealth__label">
                  <span className="jhealth__name">{js.label}</span>
                  {f && <StageBadge stage={f.stage} />}
                </span>
                <HealthBar value={h} />
                <span className={cx('jhealth__v num', `t-${healthTone(h)}`)}>{pct(h)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/* ── Joints table ──────────────────────────────────────────────────────────── */

/**
 * One row per joint: severity of its worst finding, health, load and the measured value next to the
 * twin's for winding temperature, motor current and backlash. Rows open the joint (`onPick`).
 */
export function JointsTable({ r, onPick, label = 'Joints', rowHint }: { r: RobotSim; onPick?: (j: number) => void; label?: string; rowHint?: string }) {
  const ops = getOps();
  const hoverJ = useUi((s) => (s.hoverRobotId === r.id ? s.hoverJoint : null));
  const selJ = useUi((s) => (s.robotId === r.id ? s.joint : null));
  const ui = useUi.getState();
  const stopped = isStopped(r);
  return (
    <Card label={label} meta={<SeriesKey />} flush>
      <div className="jtable__wrap">
        <table className="jtable">
          <thead>
            <tr>
              <th>Joint</th>
              <th>Status</th>
              <th>Health</th>
              <th className="ta-r">Load</th>
              <th className="ta-r">Winding °C</th>
              <th className="ta-r">Current A</th>
              <th className="ta-r">Friction</th>
              <th className="ta-r">Backlash ′</th>
            </tr>
          </thead>
          <tbody>
            {r.state.joints.map((j, i) => {
              const js = r.spec.joints[i];
              const h = safe(() => ops.jointHealth(r.id, i), NaN);
              const f = jointFinding(r, i);
              const iM = recentRms(r.history.fast('current', i), 2);
              const iE = recentRms(r.history.fast('currentExpected', i), 2);
              // the sim's own friction ratio (smoothed over cycles); an instant ratio is noise when the twin's friction is near zero
              const frSlow = lastValue(r.history.slow('frictionRatio', i));
              const fr = Number.isFinite(frSlow) ? frSlow : j.frictionExpected > 1e-3 ? j.friction / j.frictionExpected : NaN;
              const tTone: Tone =
                j.tempWinding >= js.tempStopC - 2 ? 'alert' : j.tempWinding >= js.tempWarnC ? 'warn' : j.tempWinding - j.tempExpected > 8 ? 'warn' : 'ok';
              const iTone: Tone = Math.abs(devFrac(iM, iE)) > 0.2 ? 'alert' : Math.abs(devFrac(iM, iE)) > 0.1 ? 'warn' : 'ok';
              // a light joint's friction ratio swings on tiny torques: colour it only when the joint is not healthy
              const fTone: Tone = h >= 0.97 ? 'ok' : fr > 1.4 ? 'alert' : fr > 1.15 ? 'warn' : 'ok';
              const blTone: Tone = Number.isFinite(j.backlashExpectedArcmin) && j.backlashArcmin > j.backlashExpectedArcmin * 2 ? 'warn' : 'ok';
              const stopHere = stopped && r.state.stopJoint === i;
              return (
                <tr
                  key={i}
                  className={cx(hoverJ === i && 'is-hover', selJ === i && 'is-selected', !onPick && 'is-static')}
                  onMouseEnter={() => ui.setHover(r.id, i)}
                  onMouseLeave={() => ui.setHover(null)}
                  onClick={onPick ? () => onPick(i) : undefined}
                  onKeyDown={
                    onPick
                      ? (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onPick(i);
                          }
                        }
                      : undefined
                  }
                  tabIndex={onPick ? 0 : undefined}
                  title={onPick ? rowHint : undefined}
                >
                  <td>
                    <span className="jt__tag mono">{js.tag}</span>
                    <span className="jt__label">{js.label}</span>
                  </td>
                  <td>{f ? <StageBadge stage={f.stage} /> : stopHere ? <ModeBadge mode={r.state.mode} /> : <span className="jt__none">–</span>}</td>
                  <td>
                    <span className="jt__health">
                      <HealthBar value={h} width={48} />
                      <span className={cx('jt__hv num', `t-${healthTone(h)}`)}>{pct(h)}</span>
                    </span>
                  </td>
                  <td className="ta-r num">{pct(j.loadFactor)}</td>
                  <td className="ta-r">
                    <Pair m={num(j.tempWinding, 0)} t={num(j.tempExpected, 0)} tone={tTone} />
                  </td>
                  <td className="ta-r">
                    <Pair m={num(iM, 1)} t={num(iE, 1)} tone={iTone} />
                  </td>
                  <td className={cx('ta-r num', fTone !== 'ok' && `t-${fTone}`)}>{Number.isFinite(fr) ? `×${num(fr, 2)}` : '–'}</td>
                  <td className="ta-r">
                    <Pair m={num(j.backlashArcmin, 1)} t={num(j.backlashExpectedArcmin, 1)} tone={blTone} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

/** Measured value, then the twin's in blue. */
function Pair({ m, t, tone }: { m: string; t: string; tone: Tone }) {
  return (
    <span className="jt__pair">
      <span className={cx('num', tone !== 'ok' && `t-${tone}`)}>{m}</span>
      <span className="jt__twin num">{t}</span>
    </span>
  );
}

/* ── Power and energy ──────────────────────────────────────────────────────── */

/** Energy and money: live power vs twin, energy per cycle, cycle time, cost and waste per hour, energy so far. */
export function EnergyCard({ r, live = true }: { r: RobotSim; live?: boolean }) {
  const s = r.state;
  const eco = safe(() => getOps().economics(r.id), null);
  const k = getOps().kpis;
  const cur = k.currency;
  const h = r.history;
  const waste = eco?.energyWasteHour ?? NaN;
  const first = s.task.cycles < 1 || !(s.cycleTimeS > 0);
  return (
    <Card label="Power and energy" meta={<SeriesKey />}>
      {live && (
        <LiveTraces
          windowS={10}
          height={56}
          rows={[
            {
              key: 'p',
              label: 'Electrical power',
              unit: 'kW',
              k: 1 / 1000,
              dp: 2,
              minSpan: 0.1,
              get: () => ({ measured: h.fast('power'), expected: h.fast('powerExpected') }),
            },
          ]}
        />
      )}
      <div className={cx('figgrid', !live && 'figgrid--3')}>
        <Figure
          label="Power now"
          value={num(s.powerW / 1000, 2)}
          unit="kW"
          sub={<DevSub text={`twin ${num(s.powerExpectedW / 1000, 2)}${NB}kW`} m={s.powerW} e={s.powerExpectedW} />}
          size="s"
        />
        <Figure
          label="Energy per cycle"
          value={first ? '–' : num(s.cycleEnergyWh, 1)}
          unit={first ? undefined : 'Wh'}
          sub={
            first ? (
              'after the first full cycle'
            ) : (
              <DevSub text={`twin ${num(s.cycleEnergyExpectedWh, 1)}${NB}Wh`} m={s.cycleEnergyWh} e={s.cycleEnergyExpectedWh} />
            )
          }
          size="s"
        />
        <Figure
          label="Cycle time"
          value={first ? '–' : num(s.cycleTimeS, 1)}
          unit={first ? undefined : 's'}
          sub={
            first ? (
              `nominal ${num(s.cycleTimeNominalS, 1)}${NB}s`
            ) : (
              <DevSub text={`nominal ${num(s.cycleTimeNominalS, 1)}${NB}s`} m={s.cycleTimeS} e={s.cycleTimeNominalS} />
            )
          }
          size="s"
        />
        <Figure label="Energy cost" value={money(eco?.energyCostHour, cur, 2)} unit="/h" sub={`at ${money(k.pricePerKWh, cur, 3)} per kWh`} size="s" />
        <Figure
          label="Waste above twin"
          value={money(waste, cur, 2)}
          unit="/h"
          tone={waste > 0.01 ? 'alert' : undefined}
          sub={waste > 0.01 ? `${money(waste * 24, cur, 2)} per day at this rate` : 'none'}
          size="s"
        />
        <Figure
          label="Energy so far"
          value={num(s.energyKWh, s.energyKWh < 100 ? 1 : 0)}
          unit="kWh"
          sub={`${money(s.energyKWh * k.pricePerKWh, cur)} since start`}
          size="s"
        />
      </div>
    </Card>
  );
}

/* ── Supply and environment ────────────────────────────────────────────────── */

export function SupplyCard({ r }: { r: RobotSim }) {
  const s = r.state;
  const env = r.env;
  const sp = r.spec;
  const pu = s.supplyV / sp.supply.nominalV;
  const supTone: Tone =
    !env.powerOn || env.phaseLoss
      ? 'alert'
      : pu < 1 - sp.supply.tolMinusPct / 100 || pu > 1 + sp.supply.tolPlusPct / 100
        ? 'alert'
        : Math.abs(pu - 1) > 0.05
          ? 'warn'
          : 'ok';
  const busPu = s.busV / sp.busNominalV;
  const busTone: Tone = Math.abs(busPu - 1) > 0.12 ? 'alert' : Math.abs(busPu - 1) > 0.05 ? 'warn' : 'ok';
  const ambTone: Tone = env.ambientC > sp.ambientMaxC || env.ambientC < sp.ambientMinC ? 'alert' : env.ambientC > 35 || env.ambientC < 10 ? 'warn' : 'ok';
  const humTone: Tone = env.humidityPct >= 90 ? 'alert' : env.humidityPct >= 80 ? 'warn' : 'ok';
  const vibTone: Tone = env.floorVibrationMmS >= 4.5 ? 'alert' : env.floorVibrationMmS >= 2.8 ? 'warn' : 'ok';
  const ctlTone: Tone = s.controllerTempC >= 45 ? 'alert' : s.controllerTempC >= 40 ? 'warn' : 'ok';
  const dustWord = env.dust >= 0.5 ? 'Heavy' : env.dust >= 0.2 ? 'Light' : 'Clean';
  const dustTone: Tone = env.dust >= 0.5 ? 'alert' : env.dust >= 0.2 ? 'warn' : 'ok';
  const cells: { k: string; v: string; sub: string; tone: Tone }[] = [
    {
      k: 'Supply',
      v: !env.powerOn ? 'Off' : u(s.supplyV, 0, 'V'),
      sub: env.phaseLoss ? 'phase lost' : `${pct(pu, 1)} of nominal, −${sp.supply.tolMinusPct} / +${sp.supply.tolPlusPct}${NB}%`,
      tone: supTone,
    },
    { k: 'DC bus', v: u(s.busV, 0, 'V'), sub: `nominal ${sp.busNominalV}${NB}V`, tone: busTone },
    sp.supply.phases === 3
      ? {
          k: 'Phase unbalance',
          v: env.phaseLoss ? 'Phase lost' : u(env.phaseUnbalancePct, 1, '%'),
          sub: 'between the three phases',
          tone: (env.phaseLoss || env.phaseUnbalancePct > 2 ? 'alert' : env.phaseUnbalancePct > 1 ? 'warn' : 'ok') as Tone,
        }
      : { k: 'Mains', v: env.powerOn ? 'On' : 'Off', sub: `single phase, ${sp.supply.frequencyHz}${NB}Hz`, tone: (env.powerOn ? 'ok' : 'alert') as Tone },
    { k: 'Controller', v: u(s.controllerTempC, 0, '°C'), sub: `${sp.controller} cabinet`, tone: ctlTone },
    { k: 'Room', v: u(env.ambientC, 1, '°C'), sub: `rated ${sp.ambientMinC}–${sp.ambientMaxC}${NB}°C`, tone: ambTone },
    { k: 'Humidity', v: u(env.humidityPct, 0, '%'), sub: 'relative', tone: humTone },
    { k: 'Floor vibration', v: u(env.floorVibrationMmS, 2, 'mm/s'), sub: 'at the base, RMS', tone: vibTone },
    { k: 'Dust', v: dustWord, sub: `${num(env.dust * 100, 0)}${NB}% of heavy`, tone: dustTone },
  ];
  return (
    <Card label="Supply and environment" meta={<span className="card__meta-text">At the robot</span>}>
      <div className="cells">
        {cells.map((c) => (
          <div key={c.k} className={cx('cell', c.tone !== 'ok' && `cell--${c.tone}`)}>
            <span className="micro">{c.k}</span>
            <span className={cx('cell__v num', c.tone !== 'ok' && `t-${c.tone}`)}>{c.v}</span>
            <span className="cell__sub">{c.sub}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

/* ── Repair or replace ─────────────────────────────────────────────────────── */

const REC_WORD = { keep: 'Keep', repair: 'Repair', replace: 'Replace' } as const;

export function RepairReplaceCard({ r }: { r: RobotSim }) {
  const eco = safe(() => getOps().economics(r.id), null);
  const cur = getOps().kpis.currency;
  if (!eco) return null;
  const max = Math.max(eco.keepCostYear, eco.replaceCostYear, 1);
  const keepCheaper = eco.keepCostYear <= eco.replaceCostYear;
  const rec = eco.recommendation;
  return (
    <Card label="Repair or replace" meta={<span className="card__meta-text">Next 12 months</span>} tone={rec === 'replace' ? 'warn' : undefined}>
      <div className="rr">
        <div className="rr__rec">
          <span className="micro">Recommendation</span>
          <span className={cx('rr__word', rec === 'replace' && 't-alert')}>{REC_WORD[rec] ?? rec}</span>
          <span className="rr__reason">{eco.reason}</span>
        </div>
        <div className="rr__figs">
          <Figure label="Value today" value={money(eco.currentValue, cur, 0)} size="s" />
          <Figure label="New robot" value={money(eco.replacementCost, cur, 0)} size="s" />
          <Figure label="Age" value={num(eco.ageHours, 0)} unit="h" sub={`${pct(eco.ageHours / r.spec.designLifeHours)} of design life`} size="s" />
        </div>
      </div>
      <div className="rr__bars">
        <div className="rr__bar">
          <span className="rr__bar-label">Keep</span>
          <span className="rr__track">
            <span className={keepCheaper ? 'is-best' : ''} style={{ transform: `scaleX(${eco.keepCostYear / max})` }} />
          </span>
          <span className="rr__bar-v num">{money(eco.keepCostYear, cur, 0)}</span>
        </div>
        <div className="rr__bar">
          <span className="rr__bar-label">Replace</span>
          <span className="rr__track">
            <span className={!keepCheaper ? 'is-best' : ''} style={{ transform: `scaleX(${eco.replaceCostYear / max})` }} />
          </span>
          <span className="rr__bar-v num">{money(eco.replaceCostYear, cur, 0)}</span>
        </div>
      </div>
      <p className="rr__be">
        {eco.breakEvenMonth !== null && Number.isFinite(eco.breakEvenMonth)
          ? `Replacing becomes cheaper than keeping from month ${Math.max(1, Math.round(eco.breakEvenMonth))}.`
          : 'Replacing does not become cheaper within the next 12 months.'}
      </p>
    </Card>
  );
}

/* ── Next maintenance ──────────────────────────────────────────────────────── */

/** The robot's running or scheduled work order, else the most urgent finding to plan, else the gear life outlook. */
export function NextMaintenanceCard({ r }: { r: RobotSim }) {
  const ops = getOps();
  const now = getEngine().clock.simHours;
  const wo =
    ops.workOrders.find((w) => w.robotId === r.id && w.status === 'in_progress') ?? ops.workOrders.find((w) => w.robotId === r.id && w.status === 'scheduled');
  const f = findingsForRobot(r.id).find((x) => !x.workOrderId);
  const lastDone = [...ops.workOrders].reverse().find((w) => w.robotId === r.id && w.status === 'done');
  if (wo) {
    const st = WO_STATUS[wo.status];
    return (
      <Card label="Next maintenance" meta={<Chip tone={st.tone}>{st.label}</Chip>}>
        <button type="button" className="nextmaint" onClick={() => goMaintenance(null, wo.id)}>
          <span className="nextmaint__title">{wo.title}</span>
          <span className="wocard__bar">
            <span style={{ transform: `scaleX(${Math.max(0, Math.min(1, wo.progress))})` }} />
          </span>
          <span className="nextmaint__meta">
            {wo.status === 'scheduled'
              ? `At the next planned stop, ${duration(wo.procedure.downtimeHours)} of downtime`
              : `Step ${wo.stepIndex + 1} of ${wo.procedure.steps.length}, ${pct(wo.progress)}`}
          </span>
          <span className="nextmaint__link">
            Open work order <IconArrowUpRight size={12} />
          </span>
        </button>
      </Card>
    );
  }
  if (f) {
    return (
      <Card label="Next maintenance" meta={<StageBadge stage={f.stage} />}>
        <button type="button" className="nextmaint" onClick={() => goMaintenance(f.id)}>
          <span className="nextmaint__title">{f.title}</span>
          <span className="nextmaint__meta">{f.action}</span>
          <span className="nextmaint__link">
            Plan the repair <IconArrowUpRight size={12} />
          </span>
        </button>
      </Card>
    );
  }
  // Nothing to do: show the gearbox outlook of the most used joint and the last service.
  let worst = -1;
  let used = -1;
  r.state.joints.forEach((j, i) => {
    if (Number.isFinite(j.gearLifeUsed) && j.gearLifeUsed > used) {
      used = j.gearLifeUsed;
      worst = i;
    }
  });
  const jw = worst >= 0 ? r.state.joints[worst] : undefined;
  return (
    <Card label="Next maintenance" meta={<span className="card__meta-text">Nothing due</span>}>
      <div className="nextmaint nextmaint--calm">
        <span className="nextmaint__title">No repair needed</span>
        <span className="nextmaint__meta">
          {jw
            ? `Most used gearbox: ${jointLabel(r, worst)}, ${pct(jw.gearLifeUsed)} of rated life used${Number.isFinite(jw.gearLifeHours) ? `, ${lifeText(jw.gearLifeHours)} left at this duty` : ''}.`
            : 'Every joint matches its twin.'}
        </span>
        <span className="nextmaint__meta nextmaint__meta--quiet">
          {lastDone ? `Last service ${stamp(lastDone.finishedSimHours ?? now, now)}: ${lastDone.title}` : `No service on ${robotShort(r)} since the plant started`}
        </span>
      </div>
    </Card>
  );
}
