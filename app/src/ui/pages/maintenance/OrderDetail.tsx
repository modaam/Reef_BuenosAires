/** Detail pane for one work order: status and progress, schedule, plan and cost facts, the live checklist and parts. */
import { getOps, useTick } from '../../../app/runtime';
import { duration, num, stamp } from '../../lib/format';
import { goMaintenance, goRobot } from '../../lib/nav';
import { robotById, useRevision } from '../../lib/sim';
import { afterWorkState } from '../../blocks/procedure';
import { WO_STATUS } from '../../lib/words';
import { IconArrowUpRight, IconCheck } from '../../components/Icons';
import { Button, Chip, KV } from '../../components/Primitives';
import { CostFacts, PartsTable, PlanFacts, StepsSection } from './procedure';
import { DSection, DetailHead, RobotRef, robotName, simNow } from './shared';

export function OrderDetail({ workOrderId }: { workOrderId: string }) {
  useRevision();
  useTick(4);
  const ops = getOps();
  const w = ops.workOrders.find((x) => x.id === workOrderId);
  if (!w) {
    return (
      <>
        <DetailHead badges={<span className="mono mt-id">{workOrderId}</span>} title="Work order not found" />
        <div className="mt-dbody">
          <DSection className="mt-dsec--lead">
            <p className="mt-calm">It was cancelled because its fault cleared before the work started, or the plant was reset.</p>
          </DSection>
        </div>
      </>
    );
  }
  const r = robotById(w.robotId);
  const st = WO_STATUS[w.status];
  const now = simNow();
  const cur = ops.kpis.currency;
  const p = w.procedure;
  const n = p.steps.length;
  const elapsedH = w.startedSimHours !== null ? (w.finishedSimHours ?? now) - w.startedSimHours : NaN;
  const remainingH = w.status === 'in_progress' ? Math.max(0, (1 - w.progress) * p.downtimeHours) : NaN;
  const step = p.steps[w.stepIndex];
  const finding = ops.findings.find((f) => f.id === w.findingId);
  const after = afterWorkState(r);
  return (
    <>
      <DetailHead
        badges={
          <>
            <Chip tone={st.tone}>{st.label}</Chip>
            <span className="mono mt-id">{w.id}</span>
          </>
        }
        title={w.title}
        meta={<RobotRef robotId={w.robotId} />}
      />
      <div className="mt-dbody">
        <DSection className="mt-dsec--lead">
          {w.status === 'in_progress' ? (
            <div className="mt-run">
              <div className="mt-run__top">
                <span className="mt-run__step">
                  Step {Math.min(w.stepIndex + 1, n)} of {n}: <strong>{step?.title ?? '–'}</strong>
                </span>
                <span className="mt-run__pct">{num(w.progress * 100, 0)}&nbsp;%</span>
              </div>
              <span className="mt-run__bar" role="progressbar" aria-valuenow={Math.round(w.progress * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Work done">
                <span style={{ transform: `scaleX(${Math.max(0, Math.min(1, w.progress))})` }} />
              </span>
              <p className="mt-cause__sub">
                Started {stamp(w.startedSimHours ?? now, now)}, {duration(elapsedH)} so far, about {duration(remainingH)} left.
              </p>
            </div>
          ) : w.status === 'done' ? (
            <div className="mt-closed">
              <span className={`mt-closed__mark${after.running ? '' : ' is-wait'}`} aria-hidden="true">
                <IconCheck size={16} />
              </span>
              <div className="mt-closed__text">
                <p className="mt-cause">{after.title}</p>
                <p className="mt-cause__sub">
                  Finished {stamp(w.finishedSimHours ?? now, now)} after {duration(elapsedH)}. The part was replaced, the twin re-identified and the finding closed.
                  {!after.running && ' The robot has not returned to production yet.'}
                </p>
              </div>
            </div>
          ) : w.status === 'scheduled' ? (
            <>
              <p className="mt-cause">Waiting for the next planned stop.</p>
              <p className="mt-cause__sub">
                {robotName(r)} keeps producing until then (the next shift end, or earlier if it stops by itself). The work then takes about {duration(p.downtimeHours)}.
              </p>
            </>
          ) : (
            <>
              <p className="mt-cause">Cancelled.</p>
              <p className="mt-cause__sub">The fault cleared before the work started, so the order was withdrawn.</p>
            </>
          )}
        </DSection>

        <DSection title="Schedule">
          <div className="mt-kv">
            <KV k="Start" v={w.when === 'now' ? 'On request, right away' : 'At the next planned stop'} />
            <KV k="Started" v={w.startedSimHours !== null ? stamp(w.startedSimHours, now) : 'Not yet'} />
            <KV k="Finished" v={w.finishedSimHours !== null ? stamp(w.finishedSimHours, now) : 'Not yet'} />
            {finding && (
              <KV
                k="Finding"
                v={
                  <button type="button" className="linkbtn" onClick={() => goMaintenance(finding.id)}>
                    {finding.title}
                  </button>
                }
              />
            )}
          </div>
        </DSection>

        <StepsSection proc={p} wo={w} title={w.status === 'in_progress' ? 'Checklist' : 'Procedure'} />

        <DSection title="Repair plan">
          <PlanFacts proc={p} />
        </DSection>

        <DSection title="Cost" meta={cur}>
          <CostFacts proc={p} currency={cur} />
        </DSection>

        <DSection title="Parts">
          <PartsTable proc={p} currency={cur} />
        </DSection>
      </div>
      <footer className="mt-dfoot">
        <span className="mt-dfoot__grow" />
        <Button variant="ghost" onClick={() => goRobot(w.robotId, 'twin')}>
          3D twin <IconArrowUpRight size={12} />
        </Button>
        <Button variant={w.status === 'done' ? 'primary' : 'secondary'} onClick={() => goRobot(w.robotId, 'summary')}>
          Open {robotName(r)}
        </Button>
      </footer>
    </>
  );
}
