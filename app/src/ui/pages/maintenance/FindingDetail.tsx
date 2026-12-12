/** Detail pane for one finding: the technician card, trend, evidence, then the maker procedure with costs and the actions. */
import { useMemo } from 'react';
import { getEngine, getOps } from '../../../app/runtime';
import type { Finding, RobotSim, WorkOrder } from '../../../sim/contract';
import { CompareChart } from '../../charts/CompareChart';
import { IndicatorChart } from '../../charts/IndicatorChart';
import { NB, duration, failureWindow, money, num, pct, stamp } from '../../lib/format';
import { navigate } from '../../lib/router';
import { robotById, useRevision } from '../../lib/sim';
import { predictText } from '../../blocks/findings';
import { STAGE, STAGE_ORDER } from '../../lib/words';
import { IconArrowUpRight, IconCheck, IconWrench } from '../../components/Icons';
import { Button, Chip, Code, Micro, cx } from '../../components/Primitives';
import { CostCompare, Parts, ProcSummary, Steps } from './procedure';
import { DetailHead, WO_WORD, robotName, safe } from './shared';

export function FindingDetail({ findingId }: { findingId: string }) {
  const rev = useRevision();
  const ops = getOps();
  const f = ops.findings.find((x) => x.id === findingId);
  const proc = useMemo(() => (f ? safe(() => ops.getProcedure(f.id), null) : null), [f?.id, f?.stage, rev]);
  if (!f) return <ClosedFinding findingId={findingId} />;
  const r = robotById(f.robotId);
  const wo = f.workOrderId ? ops.workOrders.find((w) => w.id === f.workOrderId) : undefined;
  const currency = ops.kpis.currency;
  const st = STAGE[f.stage];
  const severe = STAGE_ORDER[f.stage] >= 1;
  const js = f.joint >= 0 && r ? r.spec.joints[f.joint] : undefined;
  return (
    <>
      <DetailHead
        kicker={`Finding · ${f.robotId}${js ? ` · ${js.tag}` : ''}`}
        title={f.title}
        sub={r ? `${robotName(r)} · ${r.spec.brand} ${r.spec.displayName} · Line ${r.lineId}` : f.robotId}
        right={
          <Chip tone={st.tone} solid={f.stage === 'critical' || f.stage === 'failed'}>
            {st.label}
          </Chip>
        }
      />
      <div className="mt-dbody">
        <FindingCard f={f} />

        <section className="card mt-dcard">
          <header className="card__head">
            <span className="micro">Health indicator · trend and projection</span>
            <span className="card__meta mono mt-meta">
              {f.indicator.name} {pct(f.indicator.value)}
            </span>
          </header>
          <IndicatorChart
            height={150}
            get={() => {
              const t = safe(() => getOps().indicatorTrend(f.id), null);
              if (!t) return null;
              return { ...t, alert: f.indicator.alert, failure: f.indicator.failure, endText: f.rulHours ? `failure ${failureWindow(f.rulHours)}` : null };
            }}
          />
        </section>

        <section className={cx('card mt-dcard', severe && 'card--alert')}>
          <header className="card__head">
            <span className="micro">{f.joint >= 0 ? 'Evidence · measured vs synthetic failure' : 'Evidence · measured vs twin'}</span>
            <span className="mt-match">match {pct(f.confidence)}</span>
          </header>
          {f.joint >= 0 && (
            <>
              <p className="mt-lede">
                Motor current{js ? ` of ${js.label} (${js.tag})` : ''} over the last cycle. The twin replays the same motion healthy, and again with the diagnosed fault.
              </p>
              <CompareChart height={150} get={() => safe(() => getOps().evidenceWaveform(f.id), null)} />
            </>
          )}
          <EvidenceLines f={f} />
        </section>

        {proc ? (
          <>
            <section className="mt-proc">
              <header className="mt-proc__head">
                <span className="micro">Procedure</span>
                <h3 className="mt-proc__title">{proc.title}</h3>
                <span className="mt-proc__src">Follows {proc.source}</span>
              </header>
              <ProcSummary proc={proc} />
            </section>
            <section className="card card--flush mt-dcard">
              <header className="card__head">
                <span className="micro">Steps</span>
                <span className="card__meta mono mt-meta">{proc.steps.length} steps</span>
              </header>
              <Steps proc={proc} wo={wo} />
            </section>
            <section className="card card--flush mt-dcard">
              <header className="card__head">
                <span className="micro">Parts</span>
                <span className="card__meta mono mt-meta">{money(proc.partsCost, currency, 0)}</span>
              </header>
              <Parts proc={proc} currency={currency} />
            </section>
            <section className="card mt-dcard">
              <header className="card__head">
                <span className="micro">Planned repair vs run to failure</span>
                <span className="card__meta mono mt-meta">{currency}</span>
              </header>
              <CostCompare proc={proc} currency={currency} />
            </section>
          </>
        ) : (
          <p className="mt-calm">The maker documents hold no procedure for this finding.</p>
        )}
        <RobotLinks robotId={f.robotId} />
      </div>
      <Actions f={f} wo={wo} hasProc={!!proc} downtime={proc?.downtimeHours} />
    </>
  );
}

function FindingCard({ f }: { f: Finding }) {
  const st = STAGE[f.stage];
  const severe = STAGE_ORDER[f.stage] >= 1;
  const win = f.stage === 'failed' ? 'Failed' : failureWindow(f.rulHours);
  const now = getEngine().clock.simHours;
  return (
    <section className={cx('mt-fcard', severe ? 'mt-fcard--alert' : 'mt-fcard--warn')}>
      <div className="mt-fcard__top">
        <span className={cx('micro', severe ? 't-alert' : 't-warn')}>{st.tag}</span>
        <span className="micro">first seen {stamp(f.firstSeenSimHours, now)}</span>
      </div>
      <p className="mt-fcard__diag">{f.diagnosis}</p>
      <div className="mt-fcard__figs">
        <div className="mt-kfig">
          <Micro>Confidence</Micro>
          <span className="mt-kfig__v">{pct(f.confidence)}</span>
          <span className="mt-kfig__bar">
            <span style={{ transform: `scaleX(${Math.max(0, Math.min(1, f.confidence))})` }} />
          </span>
        </div>
        <div className="mt-kfig">
          <Micro>Predicted failure</Micro>
          <span className={cx('mt-kfig__v', severe && win && 't-alert')}>{win ?? predictText(f).text}</span>
          <span className="mt-kfig__sub mono">{predictText(f).sub}</span>
        </div>
        <div className="mt-kfig">
          <Micro>Action</Micro>
          <span className="mt-kfig__v mt-kfig__v--text">{f.action}</span>
        </div>
      </div>
      {f.codes.length > 0 && (
        <div className="mt-fcard__codes">
          <Micro>Controller code{f.codes.length > 1 ? 's' : ''}</Micro>
          {f.codes.map((c) => (
            <Code key={c.code} code={c.code} text={c.text} />
          ))}
        </div>
      )}
    </section>
  );
}

function EvidenceLines({ f }: { f: Finding }) {
  if (!f.evidence.length) return null;
  return (
    <table className="mt-evid">
      <tbody>
        {f.evidence.map((e, i) => {
          const d = e.deviationPct;
          const tone = d === undefined || !Number.isFinite(d) ? '' : Math.abs(d) >= 15 ? 't-alert' : Math.abs(d) >= 6 ? 't-warn' : '';
          return (
            <tr key={i}>
              <td className="mt-evid__label">{e.label}</td>
              <td className="ta-r num mt-evid__v">{e.value}</td>
              <td className="ta-r mt-evid__exp">{e.expected ? `twin ${e.expected}` : ''}</td>
              <td className={cx('ta-r num mt-evid__d', tone)}>
                {d === undefined || !Number.isFinite(d) ? '' : `${d > 0 ? '+' : d < 0 ? '−' : ''}${num(Math.abs(d), 0)}${NB}%`}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function Actions({ f, wo, hasProc, downtime }: { f: Finding; wo?: WorkOrder; hasProc: boolean; downtime?: number }) {
  const ops = getOps();
  const schedule = (when: 'now' | 'next_stop') => {
    const w = ops.scheduleWorkOrder(f.id, when);
    if (w) navigate({ page: 'maintenance', findingId: null, workOrderId: w.id });
  };
  return (
    <footer className="mt-dfoot">
      {wo ? (
        <>
          <Button variant="primary" icon={<IconWrench size={14} />} onClick={() => navigate({ page: 'maintenance', findingId: null, workOrderId: wo.id })}>
            Open work order {wo.id}
          </Button>
          <span className="mt-dfoot__hint mono">{WO_WORD[wo.status]}</span>
        </>
      ) : (
        <>
          <Button variant="primary" disabled={!hasProc} onClick={() => schedule('now')}>
            Do it now
          </Button>
          <Button variant="secondary" disabled={!hasProc} onClick={() => schedule('next_stop')}>
            At next planned stop
          </Button>
        </>
      )}
      <span className="mt-dfoot__sep" />
      {f.confirmed ? (
        <span className="mt-dfoot__done">
          <IconCheck size={14} />
          Confirmed by a technician
        </span>
      ) : (
        <Button variant="ghost" onClick={() => ops.confirmFinding(f.id)}>
          Confirm finding
        </Button>
      )}
      {!wo && downtime !== undefined && <span className="mt-dfoot__hint mono">downtime {duration(downtime)}</span>}
    </footer>
  );
}

function RobotLinks({ robotId }: { robotId: string }) {
  return (
    <div className="mt-links">
      <button type="button" className="linkbtn" onClick={() => navigate({ page: 'robot', robotId, tab: 'health' })}>
        Robot health <IconArrowUpRight size={11} />
      </button>
      <button type="button" className="linkbtn" onClick={() => navigate({ page: 'robot', robotId, tab: 'twin' })}>
        3D twin <IconArrowUpRight size={11} />
      </button>
      <button type="button" className="linkbtn" onClick={() => navigate({ page: 'lab', robotId })}>
        Try it in the Test Lab <IconArrowUpRight size={11} />
      </button>
    </div>
  );
}

/** The finding is no longer open: say how it ended (and link its work order if there is one). */
function ClosedFinding({ findingId }: { findingId: string }) {
  const ops = getOps();
  const wo = ops.workOrders.find((w) => w.findingId === findingId);
  const r: RobotSim | undefined = wo ? robotById(wo.robotId) : undefined;
  const now = getEngine().clock.simHours;
  return (
    <>
      <DetailHead kicker={`Finding · ${findingId}`} title="Finding closed" sub={wo && r ? `${robotName(r)} · ${wo.title}` : undefined} />
      <div className="mt-dbody">
        <section className="mt-closed">
          <span className="mt-closed__mark">
            <IconCheck size={18} />
          </span>
          <div>
            <p className="mt-closed__title">{wo?.status === 'done' ? 'Repaired and closed.' : 'This finding is no longer open.'}</p>
            <p className="mt-closed__sub">
              {wo?.status === 'done'
                ? `Work order ${wo.id} finished ${stamp(wo.finishedSimHours ?? now, now)}. The signals are back within the twin's expectation.`
                : 'The signals went back within the twin’s expectation, or the plant was reset.'}
            </p>
            {wo && (
              <Button variant="secondary" size="s" onClick={() => navigate({ page: 'maintenance', findingId: null, workOrderId: wo.id })}>
                Open work order {wo.id}
              </Button>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
