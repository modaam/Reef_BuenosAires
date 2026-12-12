/** Robot tabs: Summary, Signals, Health, Maintenance, Costs (the 3D twin tab lives in TwinTab.tsx). */
import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { getEngine, getOps, useTick } from '../../../app/runtime';
import { useUi } from '../../../app/uiStore';
import type { Finding, RobotSim, WorkOrder } from '../../../sim/contract';
import { RobotStage } from '../../../scene';
import { NB, money, num, pct, stamp } from '../../lib/format';
import { useLocal } from '../../lib/localStore';
import { goJoint, goMaintenance, goRobot } from '../../lib/nav';
import { findingById, findingFor, findingsForRobot, jointLabel, safe, useRevision } from '../../lib/sim';
import { COMPONENT, WO_STATUS, isComponentKind } from '../../lib/words';
import { EvidenceCard, FindingActions, FindingCard, FindingsList, IndicatorCard, windowText } from '../../blocks/findings';
import { ComponentHealthy, ComponentsCard, HealthMatrix, TwinCard } from '../../blocks/joint';
import { CostCompare, PartsCard, ProcSummary, ScheduleActions, StepsCard, WorkOrderCost, WorkOrderStatus } from '../../blocks/procedure';
import { EnergyCard, JointsTable, KeyFigures, LeadPanel, NextMaintenanceCard, RepairReplaceCard, SpecsCard, SupplyCard, openTwinOn } from '../../blocks/robot';
import { JointTrendsCard, RobotTrendsCard, SignalsCard, useDefaultJoint } from '../../blocks/signals';
import { IconArrowUpRight } from '../../components/Icons';
import { Card, Chip, Figure, StageBadge, cx } from '../../components/Primitives';

/* ── Summary ───────────────────────────────────────────────────────────────── */

/**
 * Problem first: the most urgent finding (or the calm state) beside a small live twin, then the key
 * figures, the joints, and the robot's specifications.
 */
export function SummaryTab({ r }: { r: RobotSim }) {
  useTick(4);
  useRevision();
  const f = findingsForRobot(r.id)[0];
  const onPart = !!f || r.state.mode === 'protective_stop' || r.state.mode === 'fault';
  const open3D = () => openTwinOn(r, f);
  return (
    <div className="summary">
      <div className="summary__top">
        <LeadPanel r={r} />
        <section className="card card--flush summary__twin" aria-label="3D twin">
          <header className="card__head summary__twin-head">
            <span className="micro">3D twin</span>
            <button type="button" className="linkbtn" onClick={open3D}>
              {onPart ? 'Open on the part' : 'Open the 3D twin'} <IconArrowUpRight size={12} />
            </button>
          </header>
          <div className="summary__stage" onClick={open3D}>
            <RobotStage robotId={r.id} compact interactive={false} />
          </div>
        </section>
      </div>
      <KeyFigures r={r} />
      <JointsTable r={r} onPick={(j) => goJoint(r.id, j)} label="Joints" rowHint="Open this joint in the 3D twin" />
      <SpecsCard r={r} />
    </div>
  );
}

/* ── Signals ───────────────────────────────────────────────────────────────── */

export function SignalsTab({ r }: { r: RobotSim }) {
  useTick(4);
  const auto = useDefaultJoint(r);
  const picked = useLocal((s) => s.signalsJoint[r.id]);
  const setJoint = useLocal((s) => s.setSignalsJoint);
  const joint = picked ?? auto;
  return (
    <div className="stack">
      <SignalsCard robot={r} joint={joint} onJoint={(j) => setJoint(r.id, j)} height={64} />
      <JointTrendsCard robot={r} joint={joint} />
      <JointsTable r={r} onPick={(j) => setJoint(r.id, j)} label="All joints" rowHint="Show this joint's signals" />
      <RobotTrendsCard robot={r} />
      <SupplyCard r={r} />
    </div>
  );
}

/* ── Health ────────────────────────────────────────────────────────────────── */

export function HealthTab({ r }: { r: RobotSim }) {
  useTick(4);
  useRevision();
  const sel = useUi(useShallow((s) => ({ robotId: s.robotId, joint: s.joint, component: s.component, findingId: s.findingId })));
  const ui = useUi.getState();
  const findings = findingsForRobot(r.id);
  const joint = sel.robotId === r.id ? sel.joint : null;
  const comp = sel.robotId === r.id ? sel.component : null;
  const opened = findingById(sel.findingId);
  const pickFinding = (f: Finding) => {
    if (f.joint >= 0 && isComponentKind(f.component)) ui.selectComponent(r.id, f.joint, f.component);
    else if (f.joint >= 0) ui.selectJoint(r.id, f.joint);
    else ui.selectRobot(r.id);
    useUi.getState().openFinding(f.id);
  };
  // What the right column shows.
  let detail: React.ReactNode;
  if (opened && opened.robotId === r.id && (opened.joint < 0 || !isComponentKind(opened.component))) {
    detail = <FindingDetail f={opened} r={r} />;
  } else if (joint !== null && comp) {
    const f = findingFor(r.id, joint, comp);
    detail = f ? (
      <FindingDetail f={f} r={r} />
    ) : (
      <div className="stack">
        <header className="detailhead">
          <h2 className="detailhead__title">{COMPONENT[comp]}</h2>
          <p className="detailhead__sub">
            {jointLabel(r, joint)}, <span className="mono">{r.spec.joints[joint]?.tag}</span>
          </p>
        </header>
        <ComponentHealthy r={r} joint={joint} component={comp} />
      </div>
    );
  } else if (joint !== null) {
    detail = (
      <div className="stack">
        <header className="detailhead">
          <h2 className="detailhead__title">{jointLabel(r, joint)}</h2>
          <p className="detailhead__sub">
            <span className="mono">{r.spec.joints[joint]?.tag}</span>, pick a part to inspect it
          </p>
        </header>
        <ComponentsCard r={r} joint={joint} onPick={(c) => ui.selectComponent(r.id, joint, c)} label="Parts" />
        <TwinCard r={r} joint={joint} />
      </div>
    );
  } else if (findings[0]) {
    detail = <FindingDetail f={findings[0]} r={r} />;
  } else {
    detail = (
      <div className="stack">
        <header className="detailhead">
          <h2 className="detailhead__title">Every part matches its twin</h2>
          <p className="detailhead__sub">Pick a cell in the matrix to see a part: its health, what the twin compares, and what would show wear.</p>
        </header>
        <JointsTable r={r} onPick={(j) => ui.selectJoint(r.id, j)} label="Joints" rowHint="Show this joint's parts" />
      </div>
    );
  }
  return (
    <div className="healthtab">
      <div className="healthtab__left">
        <Card label="Health by part" meta={<span className="card__meta-text">% of new</span>}>
          <HealthMatrix r={r} selJoint={joint} selComponent={comp} onPick={(j, c) => (ui.openFinding(null), ui.selectComponent(r.id, j, c))} />
          <div className="hmatrix__legend">
            <span>
              <i className="sw sw--ok" /> Healthy
            </span>
            <span>
              <i className="sw sw--warn" /> Watch or wearing
            </span>
            <span>
              <i className="sw sw--alert" /> Degrading
            </span>
            <span>
              <i className="sw sw--stop" /> Critical
            </span>
          </div>
        </Card>
        <Card label="Findings on this robot" meta={<span className="card__meta-text num">{findings.length}</span>} flush={findings.length > 0}>
          <FindingsList list={findings} showRobot={false} onPick={pickFinding} activeId={sel.findingId} empty={<p className="calm">None open.</p>} />
        </Card>
      </div>
      <div className="healthtab__right">{detail}</div>
    </div>
  );
}

function FindingDetail({ f, r }: { f: Finding; r: RobotSim }) {
  return (
    <div className="stack">
      <FindingCard f={f}>
        <FindingActions f={f} />
      </FindingCard>
      <IndicatorCard f={f} />
      <EvidenceCard f={f} robot={r} />
    </div>
  );
}

/* ── Maintenance ───────────────────────────────────────────────────────────── */

type MaintItem = { key: string; kind: 'finding'; f: Finding } | { key: string; kind: 'order'; w: WorkOrder };

export function MaintenanceTab({ r }: { r: RobotSim }) {
  useTick(3);
  const rev = useRevision();
  const ops = getOps();
  const now = getEngine().clock.simHours;
  const findings = findingsForRobot(r.id);
  const toPlan = findings.filter((f) => !f.workOrderId);
  const orders = ops.workOrders.filter((w) => w.robotId === r.id);
  const active = orders.filter((w) => w.status === 'in_progress' || w.status === 'scheduled');
  const history = orders.filter((w) => w.status === 'done' || w.status === 'cancelled').reverse();
  const selKey = useLocal((s) => s.maintSel[r.id]);
  const setSel = useLocal((s) => s.setMaintSel);
  const items: MaintItem[] = [
    ...active.map((w) => ({ key: `w:${w.id}`, kind: 'order' as const, w })),
    ...toPlan.map((f) => ({ key: `f:${f.id}`, kind: 'finding' as const, f })),
    ...history.map((w) => ({ key: `w:${w.id}`, kind: 'order' as const, w })),
  ];
  const current = items.find((i) => i.key === selKey) ?? items[0];
  const pick = (key: string) => setSel(r.id, key);
  return (
    <div className="mainttab">
      <div className="mainttab__left">
        <Card label="To plan" meta={<span className="card__meta-text num">{toPlan.length}</span>} flush={toPlan.length > 0}>
          {toPlan.length ? (
            <ul className="mlist">
              {toPlan.map((f) => (
                <li key={f.id}>
                  <button type="button" className={cx('mrow', current?.key === `f:${f.id}` && 'is-active')} onClick={() => pick(`f:${f.id}`)}>
                    <StageBadge stage={f.stage} />
                    <span className="mrow__main">
                      <span className="mrow__title">{f.title}</span>
                      <span className="mrow__sub">{f.action}</span>
                    </span>
                    <span className={cx('mrow__right', f.stage !== 'watch' && f.rulHours && 't-alert')}>{windowText(f)}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="calm">Nothing to plan. No open finding without a work order.</p>
          )}
        </Card>
        <Card label="Work orders" meta={<span className="card__meta-text">{active.length} open</span>} flush={active.length > 0}>
          {active.length ? (
            <ul className="mlist">
              {active.map((w) => (
                <li key={w.id}>
                  <button type="button" className={cx('mrow', current?.key === `w:${w.id}` && 'is-active')} onClick={() => pick(`w:${w.id}`)}>
                    <Chip tone={WO_STATUS[w.status].tone}>{WO_STATUS[w.status].label}</Chip>
                    <span className="mrow__main">
                      <span className="mrow__title">{w.title}</span>
                      <span className="mrow__sub">
                        {w.status === 'scheduled' ? 'At the next planned stop' : `Step ${w.stepIndex + 1} of ${w.procedure.steps.length}`}
                      </span>
                    </span>
                    <span className="mrow__right num">{pct(w.progress)}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="calm">No work order open for this robot.</p>
          )}
        </Card>
        <Card label="History" meta={<span className="card__meta-text num">{history.length}</span>} flush={history.length > 0}>
          {history.length ? (
            <ul className="mlist">
              {history.map((w) => (
                <li key={w.id}>
                  <button type="button" className={cx('mrow', current?.key === `w:${w.id}` && 'is-active')} onClick={() => pick(`w:${w.id}`)}>
                    <Chip tone={WO_STATUS[w.status].tone}>{WO_STATUS[w.status].label}</Chip>
                    <span className="mrow__main">
                      <span className="mrow__title">{w.title}</span>
                      <span className="mrow__sub">{w.finishedSimHours !== null ? `Finished ${stamp(w.finishedSimHours, now)}` : 'Withdrawn'}</span>
                    </span>
                    <span className="mrow__right num">{money(w.procedure.totalCost, ops.kpis.currency, 0)}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="calm">No repairs on this robot since the plant started.</p>
          )}
        </Card>
      </div>
      <div className="mainttab__right">
        {!current ? (
          <div className="stack">
            <header className="detailhead">
              <h2 className="detailhead__title">Nothing due on this robot</h2>
              <p className="detailhead__sub">When a finding opens, its maker procedure, parts and costs appear here, ready to schedule.</p>
            </header>
            <NextMaintenanceCard r={r} />
            <RepairReplaceCard r={r} />
          </div>
        ) : current.kind === 'finding' ? (
          <ProcedureDetail key={current.key} f={current.f} rev={rev} onScheduled={(w) => pick(`w:${w.id}`)} />
        ) : (
          <OrderDetail key={current.key} w={current.w} r={r} />
        )}
      </div>
    </div>
  );
}

function ProcedureDetail({ f, rev, onScheduled }: { f: Finding; rev: number; onScheduled: (w: WorkOrder) => void }) {
  const proc = useMemo(() => safe(() => getOps().getProcedure(f.id), null), [f.id, rev]);
  const cur = getOps().kpis.currency;
  if (!proc)
    return (
      <div className="stack">
        <header className="detailhead">
          <h2 className="detailhead__title">No procedure for this finding</h2>
          <p className="detailhead__sub">The maker documents hold no repair for it. Watch it on the Health tab.</p>
        </header>
      </div>
    );
  return (
    <div className="stack">
      <header className="detailhead">
        <h2 className="detailhead__title">{proc.title}</h2>
        <p className="detailhead__sub detailhead__sub--badges">
          <StageBadge stage={f.stage} />
          <span>
            For {f.title}. Follows {proc.source}.
          </span>
        </p>
        <div className="detailhead__actions">
          <ScheduleActions findingId={f.id} downtimeHours={proc.downtimeHours} onScheduled={onScheduled} />
          <button type="button" className="linkbtn" onClick={() => goMaintenance(f.id)}>
            Full view in Maintenance <IconArrowUpRight size={12} />
          </button>
        </div>
      </header>
      <ProcSummary proc={proc} />
      <StepsCard proc={proc} />
      <div className="cols cols--2">
        <PartsCard proc={proc} currency={cur} />
        <CostCompare proc={proc} currency={cur} />
      </div>
    </div>
  );
}

function OrderDetail({ w, r }: { w: WorkOrder; r: RobotSim }) {
  return (
    <div className="stack">
      <header className="detailhead">
        <h2 className="detailhead__title">{w.title}</h2>
        <p className="detailhead__sub detailhead__sub--badges">
          <Chip tone={WO_STATUS[w.status].tone}>{WO_STATUS[w.status].label}</Chip>
          <span>
            Work order <span className="mono">{w.id}</span>. {w.when === 'now' ? 'Started on request.' : 'Planned for the next stop.'}
          </span>
        </p>
        <div className="detailhead__actions">
          <button type="button" className="linkbtn" onClick={() => goMaintenance(null, w.id)}>
            Full view in Maintenance <IconArrowUpRight size={12} />
          </button>
        </div>
      </header>
      <WorkOrderStatus w={w} onBackToRobot={w.status === 'done' ? () => goRobot(r.id, 'summary') : undefined} />
      <StepsCard proc={w.procedure} wo={w} />
      <WorkOrderCost w={w} />
    </div>
  );
}

/* ── Costs ─────────────────────────────────────────────────────────────────── */

export function CostsTab({ r }: { r: RobotSim }) {
  useTick(4);
  const s = r.state;
  const k = getOps().kpis;
  const cur = k.currency;
  const eco = safe(() => getOps().economics(r.id), null);
  const cycleCost = (s.cycleEnergyWh / 1000) * k.pricePerKWh;
  const cycleWaste = (Math.max(0, s.cycleEnergyWh - s.cycleEnergyExpectedWh) / 1000) * k.pricePerKWh;
  const cyclesPerHour = s.cycleTimeS > 0 ? 3600 / s.cycleTimeS : NaN;
  return (
    <div className="stack">
      <div className="cols cols--costs">
        <EnergyCard r={r} />
        <Card label="Per cycle and per day" meta={<span className="card__meta-text">At the present duty</span>}>
          <div className="figgrid figgrid--2 figgrid--flat">
            <Figure label="Energy cost per 1 000 cycles" value={money(cycleCost * 1000, cur, 2)} sub={`${num(s.cycleEnergyWh, 1)}${NB}Wh per cycle`} size="s" />
            <Figure
              label="Waste per 1 000 cycles"
              value={money(cycleWaste * 1000, cur, 2)}
              tone={cycleWaste * 1000 >= 0.01 ? 'alert' : undefined}
              sub={s.cycleEnergyWh - s.cycleEnergyExpectedWh >= 0.05 ? `${num(s.cycleEnergyWh - s.cycleEnergyExpectedWh, 1)}${NB}Wh above the twin` : 'none above the twin'}
              size="s"
            />
            <Figure label="Cycles per hour" value={num(cyclesPerHour, 0)} sub={`${num(s.task.cycles, 0)} cycles since start`} size="s" />
            <Figure
              label="Energy cost per day"
              value={money((eco?.energyCostHour ?? NaN) * 24, cur, 2)}
              sub={`waste ${money((eco?.energyWasteHour ?? NaN) * 24, cur, 2)} per day`}
              size="s"
            />
          </div>
        </Card>
      </div>
      <RobotTrendsCard robot={r} />
      <RepairReplaceCard r={r} />
    </div>
  );
}
