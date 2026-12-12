/** Robot › 3D twin: the big viewer with its floating chrome, and an inspector that follows the selection. */
import type { ReactNode } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { getOps, useTick } from '../../../app/runtime';
import { useUi } from '../../../app/uiStore';
import type { RobotSim } from '../../../sim/contract';
import { RobotStage } from '../../../scene';
import { num, pct } from '../../lib/format';
import { goToFinding } from '../../lib/nav';
import { findingFor, findingsForRobot, jointLabel, safe, useRevision } from '../../lib/sim';
import { COMPONENT, GEAR, STAGE, healthTone, healthWord, isComponentKind } from '../../lib/words';
import { FindingActions, FindingsList, windowText } from '../../blocks/findings';
import { ComponentsCard, RELEVANT, TwinCard, lifeText } from '../../blocks/joint';
import { JointHealthCard, statusText } from '../../blocks/robot';
import { ViewControls, ViewerCaption, ViewerCrumbs, ViewerLegend } from '../../viewer/ViewerChrome';
import { Card, Chip } from '../../components/Primitives';

export function TwinTab({ r }: { r: RobotSim }) {
  return (
    <div className="twin">
      <section className="twin__stage" aria-label="3D twin">
        <div className="twin__canvas">
          <RobotStage robotId={r.id} interactive />
        </div>
        <div className="twin__scrim" aria-hidden="true" />
        <div className="twin__top">
          <ViewerCrumbs r={r} />
        </div>
        <div className="twin__bottom">
          <ViewerCaption r={r} />
          <div className="twin__tools">
            <ViewerLegend />
            <ViewControls />
          </div>
        </div>
      </section>
      <aside className="twin__inspector" aria-label="Inspector">
        <Inspector r={r} />
      </aside>
    </div>
  );
}

/** Label / value rows, the same data-sheet look as Diagnose on the Overview. */
function Sheet({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="tcard tkv">
      {rows.map(([k, v]) => (
        <div key={k} className="tkv__row">
          <dt>{k}</dt>
          <dd className="num">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The inspector says as little as it can: a name, a state, a few figures, the actions. The rest is one click away. */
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
          ...(f.codes[0] ? ([['Code', <span className="tcard__code">{f.codes[0].code}</span>]] as [string, ReactNode][]) : []),
          ['Match', pct(f.confidence)],
          ['Failure', windowText(f)],
        ]
      : [
          ['Health', pct(h)],
          ...(comp === 'gearbox' && j && Number.isFinite(j.gearLifeUsed)
            ? ([
                ['Life used', pct(j.gearLifeUsed)],
                ...(Number.isFinite(j.gearLifeHours) ? [['Remaining', lifeText(j.gearLifeHours)]] : []),
              ] as [string, ReactNode][])
            : []),
        ];
    return (
      <div className="insp" key={`${joint}:${comp}`}>
        <header className="insp__head">
          <h2 className="insp__title">{COMPONENT[comp]}</h2>
          <p className="insp__sub">
            {jointLabel(r, joint)} · {r.spec.joints[joint]?.tag}
          </p>
          <Chip tone={f ? (f.stage === 'failed' ? 'stop' : 'alert') : healthTone(h)}>{f ? STAGE[f.stage].tag : `${healthWord(h)} · ${pct(h)}`}</Chip>
        </header>
        <Sheet rows={rows} />
        {f && (
          <>
            <FindingActions f={f} compact />
            <button type="button" className="linkbtn insp__more" onClick={() => goToFinding(f)}>
              Full diagnosis
            </button>
          </>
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
          <p className="insp__sub">{js ? `${js.tag} · ${GEAR[js.gearType] ?? js.gearType} ${num(js.gearRatio, 0)}:1` : ''}</p>
          <Chip tone={stopHere ? 'stop' : healthTone(h)}>{stopHere ? `Stopped here · ${statusText(r).text}` : `${healthWord(h)} · ${pct(h)}`}</Chip>
        </header>
        {stopHere && rf && (
          <>
            <Sheet
              rows={[
                ['Cause', rf.diagnosis],
                ['Action', rf.action],
                ...(rf.codes[0] ? ([['Code', <span className="tcard__code">{rf.codes[0].code}</span>]] as [string, ReactNode][]) : []),
                ['Match', pct(rf.confidence)],
              ]}
            />
            <FindingActions f={rf} compact />
            <button type="button" className="linkbtn insp__more" onClick={() => goToFinding(rf)}>
              Full diagnosis
            </button>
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
        <Card label="Open findings" meta={<span className="mono card__meta-text">{findings.length}</span>} flush>
          <FindingsList
            list={findings}
            showRobot={false}
            onPick={(f) => (f.joint >= 0 && isComponentKind(f.component) ? ui.selectComponent(r.id, f.joint, f.component) : goToFinding(f))}
          />
        </Card>
      )}
    </div>
  );
}
