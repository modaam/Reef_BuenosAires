/**
 * Maintenance blocks: procedure summary, steps (plan or live checklist), parts, planned repair vs run to
 * failure, scheduling actions, and the work order status (running / scheduled / done / cancelled).
 */
import { getEngine, getOps } from '../../app/runtime';
import type { Procedure, RobotSim, WorkOrder } from '../../sim/contract';
import { NB, duration, minutes, money, num, pct, stamp } from '../lib/format';
import { robotById, robotShort } from '../lib/sim';
import { STEP_KIND, STOP_REASON, type Tone } from '../lib/words';
import { IconCheck } from '../components/Icons';
import { Button, Card, Dot, Figure, Micro, cx } from '../components/Primitives';

export function ProcSummary({ proc }: { proc: Procedure }) {
  const total = proc.steps.reduce((a, s) => a + (Number.isFinite(s.minutes) ? s.minutes : 0), 0);
  return (
    <section className="psum">
      <Figure label="Work" value={minutes(total)} sub={`${proc.steps.length} steps`} size="s" />
      <Figure label="Crew" value={num(proc.crew, 0)} sub={proc.crew === 1 ? 'technician' : 'technicians'} size="s" />
      <Figure label="Labour" value={num(proc.labourHours, 1)} unit="h" sub="person-hours" size="s" />
      <Figure label="Downtime" value={num(proc.downtimeHours, 1)} unit="h" sub="robot out of production" size="s" />
    </section>
  );
}

const STEP_STATE_WORD = { done: 'Done', current: 'In progress', todo: 'To do' } as const;

/**
 * The procedure as a numbered list: the number carries the order. With a work order it is a live checklist:
 * done steps are ticked, the step in progress is tinted with the accent and shows the spinner.
 */
export function StepList({ proc, wo }: { proc: Procedure; wo?: WorkOrder }) {
  const running = wo?.status === 'in_progress';
  const done = wo?.status === 'done';
  return (
    <ol className="steps">
      {proc.steps.map((s, i) => {
        const state: keyof typeof STEP_STATE_WORD = done ? 'done' : running ? (i < wo!.stepIndex ? 'done' : i === wo!.stepIndex ? 'current' : 'todo') : 'todo';
        const showDetail = !!s.detail && (state === 'current' || !wo);
        return (
          <li key={i} className={cx('step', `step--${state}`, !wo && 'step--plan')} aria-current={state === 'current' ? 'step' : undefined}>
            <span className="step__mark" aria-hidden="true">
              {state === 'done' ? <IconCheck size={12} /> : state === 'current' ? <span className="spin" /> : i + 1}
            </span>
            <span className="step__main">
              <span className="step__title">
                {wo && <span className="sr-only">{`Step ${i + 1}, ${STEP_STATE_WORD[state]}: `}</span>}
                {s.title}
              </span>
              {showDetail && <span className="step__detail">{s.detail}</span>}
            </span>
            <span className="step__kind">{STEP_KIND[s.kind] ?? s.kind}</span>
            <span className="step__min">{minutes(s.minutes)}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** Steps: a plan (with details) or, with a work order, a live checklist with the current step highlighted. */
export function StepsCard({ proc, wo }: { proc: Procedure; wo?: WorkOrder }) {
  const doneN = wo?.status === 'done' ? proc.steps.length : wo?.status === 'in_progress' ? Math.min(wo.stepIndex, proc.steps.length) : 0;
  return (
    <Card
      label={wo ? 'Steps' : 'Steps from the maker manual'}
      meta={<span className="card__meta-text">{wo && wo.status !== 'scheduled' ? `${doneN} of ${proc.steps.length} done` : `${proc.steps.length} steps`}</span>}
      flush
    >
      <StepList proc={proc} wo={wo} />
    </Card>
  );
}

export function PartsCard({ proc, currency }: { proc: Procedure; currency: string }) {
  return (
    <Card label="Parts" meta={<span className="card__meta-text">{money(proc.partsCost, currency, 0)}</span>} flush>
      <table className="parts">
        <thead>
          <tr>
            <th>Part</th>
            <th className="ta-r">Qty</th>
            <th className="ta-r">Unit</th>
            <th className="ta-r">Total</th>
          </tr>
        </thead>
        <tbody>
          {proc.parts.map((p, i) => (
            <tr key={i}>
              <td className="parts__name">{p.name}</td>
              <td className="ta-r num">{num(p.qty, 0)}</td>
              <td className="ta-r num">{money(p.unitCost, currency, 0)}</td>
              <td className="ta-r num">{money(p.unitCost * p.qty, currency, 0)}</td>
            </tr>
          ))}
          {proc.parts.length === 0 && (
            <tr>
              <td colSpan={4} className="calm">
                No parts needed.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </Card>
  );
}

export function CostCompare({ proc, currency }: { proc: Procedure; currency: string }) {
  const max = Math.max(proc.totalCost, proc.runToFailureCost, 1);
  const saving = proc.runToFailureCost - proc.totalCost;
  return (
    <Card label="Planned repair vs run to failure" meta={<span className="card__meta-text">{currency}</span>}>
      <div className="cost">
        <div className="cost__col">
          <div className="cost__row">
            <span>Parts</span>
            <span className="num">{money(proc.partsCost, currency, 0)}</span>
          </div>
          <div className="cost__row">
            <span>
              Labour{' '}
              <span className="muted">
                {num(proc.labourHours, 1)}
                {NB}h
              </span>
            </span>
            <span className="num">{money(proc.labourCost, currency, 0)}</span>
          </div>
          <div className="cost__row">
            <span>
              Lost production{' '}
              <span className="muted">
                {num(proc.downtimeHours, 1)}
                {NB}h
              </span>
            </span>
            <span className="num">{money(proc.downtimeCost, currency, 0)}</span>
          </div>
        </div>
        <div className="cost__bars">
          <div className="cost__bar">
            <span className="cost__label">Planned repair</span>
            <span className="cost__track">
              <span className="is-plan" style={{ transform: `scaleX(${proc.totalCost / max})` }} />
            </span>
            <span className="cost__v num">{money(proc.totalCost, currency, 0)}</span>
          </div>
          <div className="cost__bar">
            <span className="cost__label">Run to failure</span>
            <span className="cost__track">
              <span className="is-rtf" style={{ transform: `scaleX(${proc.runToFailureCost / max})` }} />
            </span>
            <span className="cost__v num t-alert">{money(proc.runToFailureCost, currency, 0)}</span>
          </div>
        </div>
        {saving > 0 && (
          <p className="cost__save">
            Planning the repair saves <strong>{money(saving, currency, 0)}</strong>
            <span className="muted"> · {pct(saving / proc.runToFailureCost)} less than an unplanned failure</span>
          </p>
        )}
      </div>
    </Card>
  );
}

/** "Do it now" / "At next planned stop". Calls `ops.scheduleWorkOrder` and reports the new order. */
export function ScheduleActions({
  findingId,
  onScheduled,
  downtimeHours,
}: {
  findingId: string;
  onScheduled?: (w: WorkOrder) => void;
  downtimeHours?: number;
}) {
  const schedule = (when: 'now' | 'next_stop') => {
    const w = getOps().scheduleWorkOrder(findingId, when);
    if (w) onScheduled?.(w);
  };
  return (
    <div className="schedact">
      <Button variant="primary" onClick={() => schedule('now')}>
        Do it now
      </Button>
      <Button variant="secondary" onClick={() => schedule('next_stop')}>
        At next planned stop
      </Button>
      {downtimeHours !== undefined && <span className="schedact__hint">downtime {duration(downtimeHours)}</span>}
    </div>
  );
}

/**
 * What a finished work order can honestly say about its robot: "returned to production" only while the robot
 * really runs; otherwise what it is doing now (still in the service pose, stopped, without power…).
 */
export function afterWorkState(r: RobotSim | undefined): { running: boolean; micro: string; title: string; tone: Tone } {
  const name = robotShort(r);
  if (!r) return { running: false, micro: 'Work finished', title: 'The robot is not in the fleet any more.', tone: 'off' };
  const m = r.state.mode;
  if (m === 'running') return { running: true, micro: 'Returned to production', title: `${name} is running again.`, tone: 'ok' };
  if (m === 'reduced') return { running: true, micro: 'Returned to production', title: `${name} is running again, at reduced speed.`, tone: 'warn' };
  if (m === 'maintenance') return { running: false, micro: 'Work finished', title: `${name} is still held in its service pose.`, tone: 'twin' };
  if (m === 'protective_stop' || m === 'fault')
    return { running: false, micro: 'Work finished', title: `${name} is stopped: ${r.state.stopReason ? STOP_REASON[r.state.stopReason].toLowerCase() : 'cause unknown'}.`, tone: 'alert' };
  if (m === 'powered_off') return { running: false, micro: 'Work finished', title: `${name} has no power.`, tone: 'off' };
  return { running: false, micro: 'Work finished', title: `${name} is waiting for a program.`, tone: 'off' };
}

/** Work order status block: live progress, waiting for the next stop, returned to production, or cancelled. */
export function WorkOrderStatus({ w, onBackToRobot }: { w: WorkOrder; onBackToRobot?: () => void }) {
  const r = robotById(w.robotId);
  const now = getEngine().clock.simHours;
  const elapsedH = w.startedSimHours !== null ? (w.finishedSimHours ?? now) - w.startedSimHours : NaN;
  const remainingH = w.status === 'in_progress' ? Math.max(0, (1 - w.progress) * w.procedure.downtimeHours) : NaN;
  const step = w.procedure.steps[w.stepIndex];
  if (w.status === 'done') {
    const after = afterWorkState(r);
    return (
      <section className={cx('returned', !after.running && `returned--${after.tone}`)}>
        <span className="returned__mark">{after.running ? <IconCheck size={20} /> : <Dot tone={after.tone} />}</span>
        <div className="returned__text">
          <Micro tone={after.running ? 'ok' : after.tone}>{after.micro}</Micro>
          <span className="returned__title">{after.title}</span>
          <span className="returned__sub">
            Finished {stamp(w.finishedSimHours ?? now, now)} after {duration(elapsedH)}. The part was replaced, the twin re-identified and the finding closed.
            {!after.running && ' The robot has not returned to production yet.'}
          </span>
          {onBackToRobot && (
            <span className="returned__actions">
              <Button variant="primary" onClick={onBackToRobot}>
                Back to {robotShort(r)}
              </Button>
            </span>
          )}
        </div>
      </section>
    );
  }
  if (w.status === 'cancelled') {
    return (
      <section className="wostatus">
        <div className="wostatus__top">
          <Dot tone="off" />
          <span className="wostatus__title">Cancelled</span>
        </div>
        <p className="wostatus__sub">The fault cleared before the work started, so the order was withdrawn.</p>
      </section>
    );
  }
  if (w.status === 'scheduled') {
    return (
      <section className="wostatus">
        <div className="wostatus__top">
          <Dot tone="info" />
          <span className="wostatus__title">Waiting for the next planned stop</span>
        </div>
        <p className="wostatus__sub">The robot keeps producing until then. The work takes about {duration(w.procedure.downtimeHours)} of downtime.</p>
      </section>
    );
  }
  return (
    <section className="wostatus wostatus--run">
      <div className="wostatus__top">
        <span className="wostatus__pct">
          {num(w.progress * 100, 0)}
          <span className="wostatus__pct-u">%</span>
        </span>
        <span className="wostatus__step">
          <Micro>
            Step {w.stepIndex + 1} of {w.procedure.steps.length}
          </Micro>
          <span className="wostatus__title">{step?.title ?? '–'}</span>
        </span>
      </div>
      <span className="wostatus__bar">
        <span style={{ transform: `scaleX(${Math.max(0, Math.min(1, w.progress))})` }} />
        {w.procedure.steps.map((_, i) => (
          <i key={i} style={{ left: `${(i / w.procedure.steps.length) * 100}%` }} />
        ))}
      </span>
      <div className="wostatus__meta">
        <span>started {stamp(w.startedSimHours ?? now, now)}</span>
        <span>elapsed {duration(elapsedH)}</span>
        <span>about {duration(remainingH)} left</span>
      </div>
    </section>
  );
}

/** Small cost summary of a work order. */
export function WorkOrderCost({ w }: { w: WorkOrder }) {
  const cur = getOps().kpis.currency;
  return (
    <Card label="Cost of this repair" meta={<span className="card__meta-text">{cur}</span>}>
      <div className="figgrid figgrid--3">
        <Figure label="Parts" value={money(w.procedure.partsCost, cur, 0)} size="s" />
        <Figure label="Labour" value={money(w.procedure.labourCost, cur, 0)} size="s" />
        <Figure
          label="Total planned"
          value={money(w.procedure.totalCost, cur, 0)}
          sub={`vs ${money(w.procedure.runToFailureCost, cur, 0)} if left to fail`}
          size="s"
        />
      </div>
    </Card>
  );
}
