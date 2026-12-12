/**
 * Chrome that floats over a `RobotStage`: the view toolbar, the caption line, the legend and a small
 * in-viewer trail (robot › joint › part). Everything talks to the 3D view only through `useUi`.
 */
import { useEffect, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useTick } from '../../app/runtime';
import { useUi, type ViewMode } from '../../app/uiStore';
import type { RobotSim } from '../../sim/contract';
import { failureWindow, lcFirst } from '../lib/format';
import { findingFor, jointLabel, robotShort, useRevision } from '../lib/sim';
import { COMPONENT, STOP_REASON } from '../lib/words';
import { IconChevron, IconLabels, IconOrbit, IconRecentre } from '../components/Icons';
import { Seg, cx } from '../components/Primitives';

type ViewChoice = ViewMode | 'explode';

/**
 * The view toolbar, three groups: how the robot is drawn (Solid, Twin, Heat, Explode), part labels,
 * and the camera (slow orbit, recentre). Labels keep their words at every width.
 */
export function ViewControls() {
  const mode = useUi((s) => s.viewMode);
  const exploded = useUi((s) => s.exploded);
  const labels = useUi((s) => s.showLabels);
  const orbit = useUi((s) => s.autoOrbit);
  const ui = useUi.getState();
  const value: ViewChoice = exploded ? 'explode' : mode;
  const pick = (v: ViewChoice) => {
    // Explode keeps the drawing mode (a twin can be exploded too); the other choices assemble the robot.
    if (v === 'explode') ui.setExploded(true);
    else {
      ui.setViewMode(v);
      ui.setExploded(false);
    }
  };
  return (
    <div className="vctl" role="toolbar" aria-label="3D view">
      <Seg
        label="Drawing"
        value={value}
        onChange={pick}
        options={[
          { value: 'solid', label: 'Solid', title: 'Solid robot (T cycles the drawing)' },
          { value: 'twin', label: 'Twin', title: 'Blueprint twin (T)' },
          { value: 'heat', label: 'Heat', title: 'Winding temperature (T)' },
          { value: 'explode', label: 'Explode', title: 'Explode the joints into their parts (E)' },
        ]}
      />
      <span className="vctl__rule" aria-hidden="true" />
      <button
        type="button"
        className={cx('vtoggle', labels && 'is-on')}
        onClick={() => ui.setShowLabels(!labels)}
        aria-pressed={labels}
        title={labels ? 'Hide part labels (L)' : 'Show part labels (L)'}
      >
        <IconLabels size={14} />
        <span>Labels</span>
      </button>
      <span className="vctl__rule" aria-hidden="true" />
      <button
        type="button"
        className={cx('iconbtn iconbtn--s vctl__icon', orbit && 'is-on')}
        onClick={() => ui.setAutoOrbit(!orbit)}
        aria-pressed={orbit}
        aria-label="Slow orbit"
        title={orbit ? 'Stop the slow orbit' : 'Slow orbit when idle'}
      >
        <IconOrbit size={16} />
      </button>
      <button type="button" className="iconbtn iconbtn--s vctl__icon" onClick={() => ui.reframe()} aria-label="Recentre" title="Recentre the camera">
        <IconRecentre size={16} />
      </button>
    </div>
  );
}

/** One short sentence explaining what the viewer shows. */
export function useViewerCaption(r: RobotSim): { title: string; sub?: string } {
  useTick(2);
  useRevision();
  const sel = useUi(useShallow((s) => ({ robotId: s.robotId, joint: s.joint, component: s.component, mode: s.viewMode, exploded: s.exploded })));
  const s = r.state;
  const joint = sel.robotId === r.id ? sel.joint : null;
  const comp = sel.robotId === r.id ? sel.component : null;
  if (s.mode === 'protective_stop' || s.mode === 'fault')
    return {
      title: `${robotShort(r)} stopped: ${s.stopReason ? lcFirst(STOP_REASON[s.stopReason]) : 'cause unknown'}.`,
      sub: s.mode === 'fault' ? 'Hardware fault. It needs maintenance before it can run.' : 'Protective stop. It can be reset once the cause is gone.',
    };
  if (s.mode === 'maintenance') return { title: `${robotShort(r)} is in its service pose.`, sub: 'Maintenance in progress.' };
  if (joint !== null && comp) {
    const f = findingFor(r.id, joint, comp);
    if (f)
      return {
        title: 'The twin replays the failure and compares it with the measured signal.',
        sub: `${f.stage === 'failed' ? '' : `Match ${Math.round(f.confidence * 100)} %, `}${jointLabel(r, joint)} ${lcFirst(COMPONENT[comp])}${f.rulHours ? `, failure ${failureWindow(f.rulHours)}` : ''}`,
      };
    return { title: `${COMPONENT[comp]} of ${jointLabel(r, joint)}: no sign of wear.`, sub: 'Measured signals agree with the twin.' };
  }
  if (joint !== null) {
    const js = r.spec.joints[joint];
    return {
      title: `${jointLabel(r, joint)}: ${js ? js.components.map((c) => lcFirst(COMPONENT[c])).join(', ') : ''}.`,
      sub: 'Click a part to see its health and what the twin compares.',
    };
  }
  if (sel.mode === 'twin') return { title: 'Physics twin, calibrated on this robot.', sub: 'Blue is what the healthy twin expects for the same motion.' };
  if (sel.mode === 'heat') return { title: 'Winding temperature of every joint.', sub: 'Measured on the robot, against its warning and stop limits.' };
  if (sel.exploded) return { title: 'Each joint opened into its parts.', sub: 'Click a joint to open it, click a part to inspect it.' };
  return { title: `${robotShort(r)} at work, live from its controller.`, sub: 'Click a joint to open it into its parts.' };
}

/** The caption on a solid white surface, cross-faded when the sentence changes. */
export function ViewerCaption({ r }: { r: RobotSim }) {
  const c = useViewerCaption(r);
  const [layers, setLayers] = useState<{ key: string; c: { title: string; sub?: string }; leaving: boolean }[]>(() => [{ key: c.title, c, leaving: false }]);
  useEffect(() => {
    setLayers((prev) => {
      const cur = prev.find((l) => !l.leaving);
      if (cur && cur.key === c.title) return prev;
      return [...prev.filter((l) => l.key !== c.title).map((l) => ({ ...l, leaving: true })), { key: c.title, c, leaving: false }];
    });
    const t = window.setTimeout(() => setLayers((prev) => prev.filter((l) => !l.leaving)), 200);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c.title]);
  return (
    <div className="caption" aria-live="polite">
      {layers.map((l) => {
        const cc = l.leaving ? l.c : c;
        return (
          <div key={l.key} className={cx('caption__inner', l.leaving && 'is-leaving')} aria-hidden={l.leaving}>
            <p className="caption__title">{cc.title}</p>
            {cc.sub && <p className="caption__sub">{cc.sub}</p>}
          </div>
        );
      })}
    </div>
  );
}

/** Legend for the twin and heat drawings (nothing in solid mode). */
export function ViewerLegend() {
  const mode = useUi((s) => s.viewMode);
  if (mode === 'twin')
    return (
      <div className="legend">
        <span className="legend__item">
          <span className="legend__sw legend__sw--twin" />
          Twin
        </span>
        <span className="legend__item">
          <span className="legend__sw legend__sw--alert" />
          Degrading
        </span>
        <span className="legend__item">
          <span className="legend__sw legend__sw--stop" />
          Critical
        </span>
      </div>
    );
  if (mode === 'heat')
    return (
      <div className="legend">
        <span className="legend__item">Ambient</span>
        <span className="legend__ramp" aria-hidden="true" />
        <span className="legend__item">Stop limit</span>
      </div>
    );
  return null;
}

/** Robot › Axis 2 › Gearbox inside the viewer: small, quiet, clickable back up the trail. */
export function ViewerCrumbs({ r }: { r: RobotSim }) {
  const sel = useUi(useShallow((s) => ({ robotId: s.robotId, joint: s.joint, component: s.component })));
  const ui = useUi.getState();
  const joint = sel.robotId === r.id ? sel.joint : null;
  const comp = sel.robotId === r.id ? sel.component : null;
  const crumbs: { key: string; label: string; onClick?: () => void }[] = [
    {
      key: 'r',
      label: robotShort(r),
      onClick: () => {
        ui.openFinding(null);
        ui.selectRobot(r.id);
      },
    },
  ];
  if (joint !== null) crumbs.push({ key: 'j', label: jointLabel(r, joint), onClick: () => (ui.openFinding(null), ui.selectJoint(r.id, joint)) });
  if (joint !== null && comp) crumbs.push({ key: 'c', label: COMPONENT[comp] });
  return (
    <nav className="crumbs" aria-label="Selection in the 3D view">
      {crumbs.map((c, i) => {
        const last = i === crumbs.length - 1;
        return (
          <span key={c.key} className="crumbs__item">
            {i > 0 && <IconChevron size={12} className="crumbs__sep" />}
            {last || !c.onClick ? (
              <span className="crumb is-current" aria-current="true">
                {c.label}
              </span>
            ) : (
              <button type="button" className="crumb" onClick={c.onClick}>
                {c.label}
              </button>
            )}
          </span>
        );
      })}
    </nav>
  );
}
