/** Detail pane for one finding: cause, recommended action, facts, the maker's repair with its cost, evidence, and the actions. */
import { useMemo, useState } from 'react';
import { getOps } from '../../../app/runtime';
import type { Finding, WorkOrder } from '../../../sim/contract';
import { CompareChart } from '../../charts/CompareChart';
import { IndicatorChart } from '../../charts/IndicatorChart';
import { duration, failureWindow, pct, stamp } from '../../lib/format';
import { goJoint, goLab, goMaintenance, goRobot, goToFinding } from '../../lib/nav';
import { robotById, useRevision } from '../../lib/sim';
import { EvidenceLines, predictText, showsMatch } from '../../blocks/findings';
import { STAGE_ORDER, WO_STATUS, isComponentKind } from '../../lib/words';
import { IconArrowUpRight, IconCheck } from '../../components/Icons';
import { Button, Chip, Code, KV, Seg, StageBadge } from '../../components/Primitives';
import { CostFacts, PartsTable, PlanFacts, StepsSection } from './procedure';
import { DSection, DetailHead, RobotRef, partOf, safe, sentence, simNow } from './shared';

export function FindingDetail({ findingId }: { findingId: string }) {
  const rev = useRevision();
  const ops = getOps();
  const f = ops.findings.find((x) => x.id === findingId);
  const proc = useMemo(() => (f ? safe(() => ops.getProcedure(f.id), null) : null), [f?.id, f?.stage, rev]);
  if (!f) return <ClosedFinding findingId={findingId} />;
  const r = robotById(f.robotId);
  const wo = f.workOrderId ? ops.workOrders.find((w) => w.id === f.workOrderId) : undefined;
  const currency = ops.kpis.currency;
  const now = simNow();
  const pred = predictText(f);
  const { part, where } = partOf(f);
  return (
    <>
      <DetailHead
        badges={
          <>
            <StageBadge stage={f.stage} />
            <span className="mt-dhead__hint">First seen {stamp(f.firstSeenSimHours, now)}</span>
          </>
        }
        title={f.title}
        meta={
          <>
            <RobotRef robotId={f.robotId} />
            {r && (
              <span className="mt-dhead__ctx">
                {r.spec.brand} {r.spec.displayName} · Line {r.lineId}
              </span>
            )}
          </>
        }
      />
      <div className="mt-dbody">
        <DSection className="mt-dsec--lead">
          <p className="mt-cause">{sentence(f.diagnosis)}</p>
          <p className="mt-cause__sub">
            {showsMatch(f) && <>The measured signals match the twin's model of this fault at {pct(f.confidence)}. </>}
            {outlook(f, pred.text)}
          </p>
          {f.codes.length > 0 && (
            <div className="mt-codes">
              <span className="mt-label">{f.codes.length > 1 ? 'Controller codes' : 'Controller code'}</span>
              {f.codes.map((c) => (
                <Code key={c.code} code={c.code} text={c.text} />
              ))}
            </div>
          )}
        </DSection>

        <DSection title="Recommended action">
          <p className="mt-action">{sentence(f.action)}</p>
        </DSection>

        <DSection title="Facts">
          <div className="mt-kv">
            <KV k="Part" v={part} sub={where ?? undefined} />
            {f.stage === 'failed' ? (
              <KV k="Predicted failure" v="Already failed" sub="needs repair now" tone="stop" />
            ) : (
              <KV k="Predicted failure" v={pred.text} sub={pred.sub} tone={STAGE_ORDER[f.stage] >= 1 && f.rulHours ? 'alert' : undefined} />
            )}
            {showsMatch(f) && <KV k="Match with the twin" v={pct(f.confidence)} />}
            <KV k="Confirmed" v={f.confirmed ? 'Yes, by a technician' : 'Not yet'} />
            <KV
              k="Work order"
              v={
                wo ? (
                  <button type="button" className="linkbtn" onClick={() => goMaintenance(null, wo.id)}>
                    {wo.id} · {WO_STATUS[wo.status].label}
                  </button>
                ) : (
                  'None yet'
                )
              }
            />
          </div>
        </DSection>

        {proc ? (
          <>
            <DSection title="Repair plan" meta={`Follows ${shortSource(proc.source)}`}>
              <PlanFacts proc={proc} />
            </DSection>
            <DSection title="Cost" meta={currency}>
              <CostFacts proc={proc} currency={currency} />
            </DSection>
            <StepsSection proc={proc} wo={wo} />
            <DSection title="Parts">
              <PartsTable proc={proc} currency={currency} />
            </DSection>
          </>
        ) : (
          <DSection title="Repair plan">
            <p className="mt-calm">The maker documents hold no procedure for this finding. Follow the recommended action above.</p>
          </DSection>
        )}

        <DSection title="Health trend" meta={`${f.indicator.name} ${pct(f.indicator.value)}`}>
          <IndicatorChart
            height={140}
            get={() => {
              const t = safe(() => getOps().indicatorTrend(f.id), null);
              if (!t) return null;
              return { ...t, alert: f.indicator.alert, failure: f.indicator.failure, endText: f.rulHours ? `failure ${failureWindow(f.rulHours)}` : null };
            }}
          />
        </DSection>

        <DSection title="Evidence" meta={f.joint >= 0 ? 'Measured against the twin' : undefined}>
          {f.joint >= 0 && (
            <>
              <p className="mt-lede">
                Motor current{where ? ` of ${where}` : ''} over the last cycle, next to the twin replaying the same motion healthy and with the diagnosed fault.
              </p>
              <CompareChart height={140} get={() => safe(() => getOps().evidenceWaveform(f.id), null)} />
            </>
          )}
          <EvidenceLines f={f} first={f.joint < 0} />
        </DSection>

        <div className="mt-links">
          <button type="button" className="linkbtn" onClick={() => (f.joint >= 0 ? goJoint(f.robotId, f.joint, isComponentKind(f.component) ? f.component : undefined) : goRobot(f.robotId, 'twin'))}>
            See it on the 3D twin <IconArrowUpRight size={12} />
          </button>
          <button type="button" className="linkbtn" onClick={() => goToFinding(f)}>
            Robot health <IconArrowUpRight size={12} />
          </button>
          <button type="button" className="linkbtn" onClick={() => goLab(f.robotId)}>
            Try it in the Test Lab <IconArrowUpRight size={12} />
          </button>
        </div>
      </div>
      <Actions f={f} wo={wo} hasProc={!!proc} downtime={proc?.downtimeHours} />
    </>
  );
}

/** One plain sentence on when it will fail. */
function outlook(f: Finding, text: string): string {
  if (f.stage === 'failed') return 'The part has failed and needs repair now.';
  if (text === 'Not predictable') return 'This cause is sudden or external, so there is no wear trend to project.';
  if (text === 'Stable for now') return 'The wear trend is stable for now.';
  if (text.startsWith('Estimating')) return 'The failure window needs about 2 hours of trend before it can be estimated.';
  return `It is predicted to fail ${text}.`;
}

/** "ABB IRB 6700 Product manual" from a long source line. */
function shortSource(s: string): string {
  const t = s.split(/[,;(]/)[0].trim();
  return t.length > 40 ? `${t.slice(0, 38).trim()}…` : t;
}

/** One primary action (create the work order, or open it), Confirm as the secondary. */
function Actions({ f, wo, hasProc, downtime }: { f: Finding; wo?: WorkOrder; hasProc: boolean; downtime?: number }) {
  const ops = getOps();
  const [when, setWhen] = useState<'now' | 'next_stop'>(() => (STAGE_ORDER[f.stage] >= 2 ? 'now' : 'next_stop'));
  const schedule = () => {
    const w = ops.scheduleWorkOrder(f.id, when);
    if (w) goMaintenance(null, w.id);
  };
  const confirm = f.confirmed ? (
    <span className="mt-confirmed">
      <IconCheck size={14} />
      Confirmed
    </span>
  ) : (
    <Button variant="secondary" onClick={() => ops.confirmFinding(f.id)} title="A technician checked the robot and agrees with the finding">
      Confirm
    </Button>
  );
  if (wo) {
    return (
      <footer className="mt-dfoot">
        <Chip tone={WO_STATUS[wo.status].tone}>{WO_STATUS[wo.status].label}</Chip>
        <span className="mt-dfoot__grow" />
        {confirm}
        <Button variant="primary" onClick={() => goMaintenance(null, wo.id)}>
          Open work order
        </Button>
      </footer>
    );
  }
  return (
    <footer className="mt-dfoot">
      <div className="mt-dfoot__when">
        <Seg<'now' | 'next_stop'>
          size="s"
          label="When to do the work"
          value={when}
          onChange={setWhen}
          disabled={!hasProc}
          options={[
            { value: 'next_stop', label: 'Next stop', title: 'Keep producing until the next planned stop' },
            { value: 'now', label: 'Now', title: downtime !== undefined ? `Stop the robot now: about ${duration(downtime)} out of production` : 'Stop the robot and start the work now' },
          ]}
        />
      </div>
      <span className="mt-dfoot__grow" />
      {confirm}
      <Button variant="primary" disabled={!hasProc} onClick={schedule} title={hasProc ? undefined : 'No maker procedure for this finding'}>
        Create work order
      </Button>
    </footer>
  );
}

/** The finding is no longer open: say how it ended (and link its work order if there is one). */
function ClosedFinding({ findingId }: { findingId: string }) {
  const ops = getOps();
  const wo = ops.workOrders.find((w) => w.findingId === findingId);
  const now = simNow();
  return (
    <>
      <DetailHead
        badges={<span className="mt-dhead__hint">Closed</span>}
        title={wo?.status === 'done' ? 'Repaired and closed' : 'Finding closed'}
        meta={wo ? <RobotRef robotId={wo.robotId} /> : undefined}
      />
      <div className="mt-dbody">
        <DSection className="mt-dsec--lead">
          <div className="mt-closed">
            <span className="mt-closed__mark" aria-hidden="true">
              <IconCheck size={16} />
            </span>
            <div className="mt-closed__text">
              <p className="mt-cause">{wo?.status === 'done' ? `Work order ${wo.id} finished ${stamp(wo.finishedSimHours ?? now, now)}.` : 'This finding is no longer open.'}</p>
              <p className="mt-cause__sub">
                {wo?.status === 'done'
                  ? "The part was replaced, the twin re-identified, and the signals are back within the twin's expectation."
                  : "The signals went back within the twin's expectation, or the plant was reset."}
              </p>
            </div>
          </div>
        </DSection>
      </div>
      {wo && (
        <footer className="mt-dfoot">
          <span className="mt-dfoot__grow" />
          <Button variant="secondary" onClick={() => goMaintenance(null, wo.id)}>
            Open work order {wo.id}
          </Button>
        </footer>
      )}
    </>
  );
}
