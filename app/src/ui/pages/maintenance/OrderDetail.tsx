/** Detail pane for one work order: live checklist with the current step, progress, and the "returned to production" state. */
import { getEngine, getOps, useTick } from '../../../app/runtime';
import { NB, duration, money, num, stamp } from '../../lib/format';
import { navigate } from '../../lib/router';
import { robotById, useRevision } from '../../lib/sim';
import { IconArrowUpRight, IconCheck } from '../../components/Icons';
import { Button, Chip, Dot, Micro } from '../../components/Primitives';
import { CostCompare, Parts, ProcSummary, Steps } from './procedure';
import { DetailHead, WO_LABEL, robotName } from './shared';
import { afterWorkState } from '../../blocks/procedure';

export function OrderDetail({ workOrderId }: { workOrderId: string }) {
  useRevision();
  useTick(4);
  const ops = getOps();
  const w = ops.workOrders.find((x) => x.id === workOrderId);
  if (!w) {
    return (
      <>
        <DetailHead kicker={`Work order · ${workOrderId}`} title="Work order not found" />
        <div className="mt-dbody">
          <p className="mt-calm">It was cancelled because its fault cleared before the work started, or the plant was reset.</p>
        </div>
      </>
    );
  }
  const r = robotById(w.robotId);
  const st = WO_LABEL[w.status];
  const now = getEngine().clock.simHours;
  const cur = ops.kpis.currency;
  const p = w.procedure;
  const elapsedH = w.startedSimHours !== null ? (w.finishedSimHours ?? now) - w.startedSimHours : NaN;
  const remainingH = w.status === 'in_progress' ? Math.max(0, (1 - w.progress) * p.downtimeHours) : NaN;
  const step = p.steps[w.stepIndex];
  const finding = ops.findings.find((f) => f.id === w.findingId);
  // Say "returned to production" only when the robot really runs again.
  const after = afterWorkState(r);
  return (
    <>
      <DetailHead
        kicker={`Work order · ${w.id} · ${w.robotId}`}
        title={w.title}
        sub={`${robotName(r)} · ${w.when === 'now' ? 'started on request' : 'planned for the next stop'}`}
        right={<Chip tone={st.tone}>{st.label}</Chip>}
      />
      <div className="mt-dbody">
        {w.status === 'done' ? (
          <section className={`mt-returned${after.running ? '' : ` mt-returned--${after.tone}`}`}>
            <span className="mt-returned__mark">{after.running ? <IconCheck size={20} /> : <Dot tone={after.tone} />}</span>
            <div className="mt-returned__text">
              <Micro tone={after.running ? 'ok' : after.tone}>{after.micro}</Micro>
              <span className="mt-returned__title">{after.title}</span>
              <span className="mt-returned__sub">
                Finished {stamp(w.finishedSimHours ?? now, now)} after {duration(elapsedH)}. The part was replaced, the twin re-identified and the finding closed.
                {!after.running && ' The robot has not returned to production yet.'}
              </span>
              <span className="mt-returned__actions">
                <Button variant="primary" onClick={() => navigate({ page: 'robot', robotId: w.robotId, tab: 'summary' })}>
                  Open {robotName(r)}
                </Button>
                <Button variant="secondary" onClick={() => navigate({ page: 'robot', robotId: w.robotId, tab: 'twin' })}>
                  See its 3D twin
                </Button>
              </span>
            </div>
          </section>
        ) : w.status === 'scheduled' ? (
          <section className="mt-wostatus">
            <div className="mt-wostatus__top">
              <Dot tone="info" />
              <span className="mt-wostatus__title">Waiting for the next planned stop</span>
            </div>
            <p className="mt-wostatus__sub">
              {robotName(r)} keeps producing until then (the next shift end, or earlier if it stops by itself). The work takes about {duration(p.downtimeHours)} of downtime.
            </p>
          </section>
        ) : w.status === 'cancelled' ? (
          <section className="mt-wostatus">
            <div className="mt-wostatus__top">
              <Dot tone="off" />
              <span className="mt-wostatus__title">Cancelled</span>
            </div>
            <p className="mt-wostatus__sub">The fault cleared before the work started.</p>
          </section>
        ) : (
          <section className="mt-wostatus mt-wostatus--run">
            <div className="mt-wostatus__top">
              <span className="mt-wostatus__pct">
                {num(w.progress * 100, 0)}
                <span className="mt-wostatus__pct-u">%</span>
              </span>
              <span className="mt-wostatus__step">
                <Micro>
                  Step {Math.min(w.stepIndex + 1, p.steps.length)} of {p.steps.length}
                </Micro>
                <span className="mt-wostatus__title">{step?.title ?? '–'}</span>
              </span>
            </div>
            <span className="mt-wostatus__bar">
              <span style={{ transform: `scaleX(${Math.max(0, Math.min(1, w.progress))})` }} />
              {p.steps.map((_, i) => (
                <i key={i} style={{ left: `${(i / p.steps.length) * 100}%` }} />
              ))}
            </span>
            <div className="mt-wostatus__meta mono">
              <span>started {stamp(w.startedSimHours ?? now, now)}</span>
              <span>elapsed {duration(elapsedH)}</span>
              <span>about {duration(remainingH)} left</span>
            </div>
          </section>
        )}

        <section className="card card--flush mt-dcard">
          <header className="card__head">
            <span className="micro">{w.status === 'in_progress' ? 'Checklist · live' : 'Checklist'}</span>
            <span className="card__meta mono mt-meta">
              {w.status === 'done' ? `${p.steps.length} of ${p.steps.length} done` : `${Math.min(w.stepIndex, p.steps.length)} of ${p.steps.length} done`}
            </span>
          </header>
          <Steps proc={p} wo={w} />
        </section>

        <section className="mt-proc">
          <header className="mt-proc__head">
            <span className="micro">Procedure</span>
            <span className="mt-proc__src">Follows {p.source}</span>
          </header>
          <ProcSummary proc={p} />
        </section>

        <section className="card card--flush mt-dcard">
          <header className="card__head">
            <span className="micro">Parts</span>
            <span className="card__meta mono mt-meta">{money(p.partsCost, cur, 0)}</span>
          </header>
          <Parts proc={p} currency={cur} />
        </section>

        <section className="card mt-dcard">
          <header className="card__head">
            <span className="micro">Planned repair vs run to failure</span>
            <span className="card__meta mono mt-meta">{cur}</span>
          </header>
          <CostCompare proc={p} currency={cur} />
        </section>

        <div className="mt-links">
          {finding && (
            <button type="button" className="linkbtn" onClick={() => navigate({ page: 'maintenance', findingId: finding.id, workOrderId: null })}>
              The finding · {finding.title}
            </button>
          )}
          <button type="button" className="linkbtn" onClick={() => navigate({ page: 'robot', robotId: w.robotId, tab: 'summary' })}>
            {robotName(r)} <IconArrowUpRight size={11} />
          </button>
          <button type="button" className="linkbtn" onClick={() => navigate({ page: 'robot', robotId: w.robotId, tab: 'twin' })}>
            3D twin <IconArrowUpRight size={11} />
          </button>
        </div>
        <p className="mt-fine mono">
          Planned {money(p.totalCost, cur, 0)} · {num(p.labourHours, 1)}
          {NB}h labour · {num(p.downtimeHours, 1)}
          {NB}h out of production
        </p>
      </div>
    </>
  );
}
