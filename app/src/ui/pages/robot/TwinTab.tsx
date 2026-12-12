/** Robot › 3D twin: the big viewer with its floating chrome, and an inspector that follows the selection. */
import { useShallow } from 'zustand/react/shallow';
import { getOps, useTick } from '../../../app/runtime';
import { useUi } from '../../../app/uiStore';
import type { RobotSim } from '../../../sim/contract';
import { RobotStage } from '../../../scene';
import { num, pct } from '../../lib/format';
import { goToFinding } from '../../lib/nav';
import { findingFor, findingsForRobot, jointLabel, safe, useRevision } from '../../lib/sim';
import { COMPONENT, GEAR, healthTone, healthWord, isComponentKind } from '../../lib/words';
import { FindingActions, FindingMini, FindingsList } from '../../blocks/findings';
import { ComponentHealthy, ComponentsCard, TwinCard } from '../../blocks/joint';
import { JointHealthCard } from '../../blocks/robot';
import { ViewControls, ViewerCaption, ViewerCrumbs, ViewerLegend } from '../../viewer/ViewerChrome';
import { Card, Chip, Micro } from '../../components/Primitives';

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
          <span className="twin__hint mono">drag to orbit · scroll to zoom · click a joint, then a part</span>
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
    return (
      <div className="insp" key={`${joint}:${comp}`}>
        <header className="insp__head">
          <Micro>Part · {r.spec.joints[joint]?.tag}</Micro>
          <h2 className="insp__title">{COMPONENT[comp]}</h2>
          <p className="insp__sub">
            {jointLabel(r, joint)} · <span className={`t-${healthTone(h)}`}>{healthWord(h)}</span> · health {pct(h)}
          </p>
        </header>
        {f ? (
          <>
            <FindingMini f={f} onOpen={() => goToFinding(f)} />
            <FindingActions f={f} compact />
            <TwinCard r={r} joint={joint} label="Measured vs twin" />
          </>
        ) : (
          <ComponentHealthy r={r} joint={joint} component={comp} />
        )}
      </div>
    );
  }

  if (joint !== null) {
    const js = r.spec.joints[joint];
    const h = safe(() => getOps().jointHealth(r.id, joint), NaN);
    const lim = r.geometry.jointLimits[joint];
    return (
      <div className="insp" key={`${joint}`}>
        <header className="insp__head">
          <Micro>Joint · {js?.tag}</Micro>
          <h2 className="insp__title">{jointLabel(r, joint)}</h2>
          <p className="insp__sub">
            {js ? `${GEAR[js.gearType] ?? js.gearType} ${num(js.gearRatio, 0)}:1` : ''}
            {lim ? ` · ${num((lim.lower * 180) / Math.PI, 0)}° … ${num((lim.upper * 180) / Math.PI, 0)}°` : ''}
          </p>
          <Chip tone={healthTone(h)}>{`${healthWord(h)} · ${pct(h)}`}</Chip>
        </header>
        <ComponentsCard r={r} joint={joint} onPick={(c) => ui.selectComponent(r.id, joint, c)} label="Parts · click to inspect" />
        <TwinCard r={r} joint={joint} label="Measured vs twin" />
      </div>
    );
  }

  const findings = findingsForRobot(r.id);
  return (
    <div className="insp" key="robot">
      <header className="insp__head">
        <Micro>Inspector</Micro>
        <h2 className="insp__title">Pick a joint</h2>
        <p className="insp__sub">Click a joint on the robot or in the list. It opens into servo motor, gearbox, bearing, encoder and brake.</p>
      </header>
      <JointHealthCard r={r} onPick={(j) => ui.selectJoint(r.id, j)} label="Joints" />
      <Card label="Open findings" meta={<span className="mono card__meta-text">{findings.length}</span>} flush={findings.length > 0}>
        <FindingsList
          list={findings}
          showRobot={false}
          onPick={(f) => (f.joint >= 0 && isComponentKind(f.component) ? ui.selectComponent(r.id, f.joint, f.component) : goToFinding(f))}
          empty={<p className="calm">None. Every part matches the twin.</p>}
        />
      </Card>
    </div>
  );
}
