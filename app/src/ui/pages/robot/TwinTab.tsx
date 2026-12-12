/** Robot › 3D twin: the viewer with its floating chrome, and an inspector that follows the selection. */
import type { ReactNode } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { getOps, useTick } from '../../../app/runtime';
import { useUi } from '../../../app/uiStore';
import type { RobotSim } from '../../../sim/contract';
import { RobotStage } from '../../../scene';
import { num, pct } from '../../lib/format';
import { goToFinding } from '../../lib/nav';
import { findingFor, findingsForRobot, jointLabel, safe, useRevision } from '../../lib/sim';
import { COMPONENT, GEAR, healthTone, healthWord, isComponentKind } from '../../lib/words';
import { FindingsList, showsMatch, windowText } from '../../blocks/findings';
import { ComponentsCard, RELEVANT, TwinCard, lifeText } from '../../blocks/joint';
import { JointHealthCard, RepairAction, statusText } from '../../blocks/robot';
import { ViewControls, ViewerCaption, ViewerCrumbs, ViewerLegend } from '../../viewer/ViewerChrome';
import { IconArrowUpRight } from '../../components/Icons';
import { Card, Code, HealthBar, ModeBadge, StageBadge, cx } from '../../components/Primitives';

export function TwinTab({ r }: { r: RobotSim }) {
  return (
    <div className="twin">
      <section className="twin__stage" aria-label="3D twin">
        <div className="twin__canvas">
          <RobotStage robotId={r.id} interactive />
        </div>
        <div className="twin__top">
          <ViewerCrumbs r={r} />
          <ViewControls />
        </div>
        <div className="twin__bottom">
          <ViewerCaption r={r} />
          <ViewerLegend />
        </div>
      </section>
      <aside className="twin__inspector" aria-label="Inspector">
        <Inspector r={r} />
      </aside>
    </div>
  );
}

/** Label / value rows: a compact data sheet. */
function Sheet({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="isheet">
      {rows.map(([k, v]) => (
        <div key={k} className="isheet__row">
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Health as a bar and a number, for parts and joints without a finding. */
function HealthLine({ h }: { h: number }) {
  const t = healthTone(h);
  return (
    <div className="insp__health">
      <HealthBar value={h} />
      <span className={cx('num', `t-${t}`)}>{pct(h)}</span>
      <span className="insp__word">{healthWord(h)}</span>
    </div>
  );
}

/** The inspector says as little as it can: a name, a state, a few figures, one next step. The rest is one click away. */
function Inspector({ r }: { r: RobotSim }) {
  useTick(4);
  useRevision();
  const sel = useUi(useShallow((s) => ({ robotId: s.robotId, joint: s.joint, component: s.component })));
  const joint = sel.robotId === r.id ? sel.joint : null;
  const comp = sel.robotId === r.id ? sel.component : null;
  const ui = useUi.getState();

  if (joint !== null && comp) {
    const f = findingFor(r.id, joint, comp);
    const h = safe(() => getOps().componentHealth(r.id, joint, comp), NaN);
    const j = r.state.joints[joint];
    const rows: [string, ReactNode][] = f
      ? [
          ['Cause', f.diagnosis],
          ['Action', f.action],
          ['Failure', windowText(f)],
          ...(showsMatch(f) ? ([['Match', <span className="num">{pct(f.confidence)}</span>]] as [string, ReactNode][]) : []),
        ]
      : comp === 'gearbox' && j && Number.isFinite(j.gearLifeUsed)
        ? [
            ['Life used', <span className="num">{pct(j.gearLifeUsed)}</span>],
            ...(Number.isFinite(j.gearLifeHours) ? ([['Left at this duty', <span className="num">{lifeText(j.gearLifeHours)}</span>]] as [string, ReactNode][]) : []),
          ]
        : [];
    return (
      <div className="insp" key={`${joint}:${comp}`}>
        <header className="insp__head">
          <h2 className="insp__title">{COMPONENT[comp]}</h2>
          <p className="insp__sub">
            {jointLabel(r, joint)}, <span className="mono">{r.spec.joints[joint]?.tag}</span>
          </p>
          {f ? (
            <div className="insp__badges">
              <StageBadge stage={f.stage} />
              {f.codes[0] && <Code code={f.codes[0].code} text={f.codes[0].text} />}
            </div>
          ) : (
            <HealthLine h={h} />
          )}
        </header>
        {rows.length > 0 && <Sheet rows={rows} />}
        {f && (
          <div className="insp__actions">
            <RepairAction f={f} />
            <button type="button" className="linkbtn" onClick={() => goToFinding(f)}>
              Full diagnosis <IconArrowUpRight size={12} />
            </button>
          </div>
        )}
        <TwinCard r={r} joint={joint} only={RELEVANT[comp]} label="Measured vs twin" />
      </div>
    );
  }

  if (joint !== null) {
    const js = r.spec.joints[joint];
    const h = safe(() => getOps().jointHealth(r.id, joint), NaN);
    // A stop with no broken part (a collision, say): the controller names the joint, the finding is robot-level.
    const stopHere = (r.state.mode === 'protective_stop' || r.state.mode === 'fault') && r.state.stopJoint === joint;
    const rf = findingsForRobot(r.id).find((x) => x.joint < 0);
    return (
      <div className="insp" key={`${joint}`}>
        <header className="insp__head">
          <h2 className="insp__title">{jointLabel(r, joint)}</h2>
          <p className="insp__sub">
            <span className="mono">{js?.tag}</span>
            {js ? `, ${GEAR[js.gearType] ?? js.gearType} ${num(js.gearRatio, 0)}:1` : ''}
          </p>
          {stopHere ? (
            <div className="insp__badges">
              <ModeBadge mode={r.state.mode} />
              <span className="insp__stop t-stop">{statusText(r).text}</span>
            </div>
          ) : (
            <HealthLine h={h} />
          )}
        </header>
        {stopHere && rf && (
          <>
            <Sheet
              rows={[
                ['Cause', rf.diagnosis],
                ['Action', rf.action],
                ...(rf.codes[0] ? ([['Code', <Code code={rf.codes[0].code} text={rf.codes[0].text} />]] as [string, ReactNode][]) : []),
                ...(showsMatch(rf) ? ([['Match', <span className="num">{pct(rf.confidence)}</span>]] as [string, ReactNode][]) : []),
              ]}
            />
            <div className="insp__actions">
              <RepairAction f={rf} />
              <button type="button" className="linkbtn" onClick={() => goToFinding(rf)}>
                Full diagnosis <IconArrowUpRight size={12} />
              </button>
            </div>
          </>
        )}
        <ComponentsCard r={r} joint={joint} onPick={(c) => ui.selectComponent(r.id, joint, c)} label="Parts" />
      </div>
    );
  }

  const findings = findingsForRobot(r.id);
  return (
    <div className="insp" key="robot">
      <JointHealthCard r={r} onPick={(j) => ui.selectJoint(r.id, j)} label="Joints" />
      {findings.length > 0 && (
        <Card label="Open findings" meta={<span className="card__meta-text num">{findings.length}</span>} flush>
          <FindingsList
            list={findings}
            showRobot={false}
            compact
            onPick={(f) => (f.joint >= 0 && isComponentKind(f.component) ? ui.selectComponent(r.id, f.joint, f.component) : goToFinding(f))}
          />
        </Card>
      )}
    </div>
  );
}
