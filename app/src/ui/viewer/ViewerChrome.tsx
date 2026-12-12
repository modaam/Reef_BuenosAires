/**
 * Chrome that floats over a `RobotStage`: view toolbar, caption line, legend and an in-viewer breadcrumb.
 * Everything talks to the 3D view only through `useUi`.
 */
import { useEffect, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useTick } from '../../app/runtime';
import { useUi } from '../../app/uiStore';
import type { RobotSim } from '../../sim/contract';
import { failureWindow, lcFirst } from '../lib/format';
import { findingFor, jointLabel, robotShort, useRevision } from '../lib/sim';
import { COMPONENT, STOP_REASON } from '../lib/words';
import { IconChevron, IconExplode, IconLabels, IconOrbit, IconRecentre } from '../components/Icons';
import { Seg, cx } from '../components/Primitives';

/** Solid / Twin / Heat, Explode, Labels, Orbit, Recentre. */
export function ViewControls({ compact }: { compact?: boolean }) {
  const mode = useUi((s) => s.viewMode);
  const exploded = useUi((s) => s.exploded);
  const labels = useUi((s) => s.showLabels);
  const orbit = useUi((s) => s.autoOrbit);
  const ui = useUi.getState();
  return (
    <div className={cx('vctl', compact && 'vctl--compact')} role="toolbar" aria-label="View">
      <Seg
        label="Drawing mode"
        value={mode}
        onChange={(v) => ui.setViewMode(v)}
        options={[
          { value: 'solid', label: 'Solid', title: 'Solid (T)' },
          { value: 'twin', label: 'Twin', title: 'Blueprint twin (T)' },
          { value: 'heat', label: 'Heat', title: 'Temperature (T)' },
        ]}
      />
      <span className="vctl__rule" />
      <button type="button" className={cx('vbtn', exploded && 'is-on')} onClick={() => ui.toggleExploded()} aria-pressed={exploded} title="Explode joints (E)">
        <IconExplode />
        <span>Explode</span>
      </button>
      <button type="button" className={cx('vbtn', labels && 'is-on')} onClick={() => ui.setShowLabels(!labels)} aria-pressed={labels} title="Labels (L)">
        <IconLabels />
        <span>Labels</span>
      </button>
      <button type="button" className={cx('vbtn', orbit && 'is-on')} onClick={() => ui.setAutoOrbit(!orbit)} aria-pressed={orbit} title="Slow orbit">
        <IconOrbit />
        <span>Orbit</span>
      </button>
      <span className="vctl__rule" />
      <button type="button" className="vbtn" onClick={() => ui.reframe()} title="Recentre the camera">
        <IconRecentre />
        <span>Recentre</span>
      </button>
    </div>
  );
}

/** One short sentence explaining what the viewer shows, cross-faded when it changes. */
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
        title: 'The twin simulates the failure and compares it with the measured signal.',
        sub: `match ${Math.round(f.confidence * 100)} % · ${jointLabel(r, joint)} ${lcFirst(COMPONENT[comp])}${f.rulHours ? ` · failure ${failureWindow(f.rulHours)}` : ''}`,
      };
    return { title: `${COMPONENT[comp]} of ${jointLabel(r, joint)}: no sign of wear.`, sub: 'Measured signals agree with the twin.' };
  }
  if (joint !== null) {
    const js = r.spec.joints[joint];
    return {
      title: `${jointLabel(r, joint)}: ${js ? js.components.map((c) => lcFirst(COMPONENT[c])).join(', ') : ''}.`,
      sub: 'Which one is degrading, and which one will fail?',
    };
  }
  if (sel.mode === 'twin') return { title: 'Physics-based twin, calibrated on this robot.', sub: 'Blue is what the healthy twin expects for the same motion.' };
  if (sel.mode === 'heat')
    return { title: 'Heat view: winding temperature of every joint.', sub: 'Measured on the robot, compared with its warning and stop limits.' };
  if (sel.exploded)
    return { title: 'Each joint: servo motor, gearbox, bearing, encoder, brake.', sub: 'Click a joint to open it, click a part to inspect it.' };
  return { title: `${robotShort(r)} at work, live from its controller.`, sub: 'Click a joint to explode it into its parts.' };
}

export function ViewerCaption({ r }: { r: RobotSim }) {
  const c = useViewerCaption(r);
  const [layers, setLayers] = useState<{ key: string; c: { title: string; sub?: string }; leaving: boolean }[]>(() => [{ key: c.title, c, leaving: false }]);
  useEffect(() => {
    setLayers((prev) => {
      const cur = prev.find((l) => !l.leaving);
      if (cur && cur.key === c.title) return prev;
      return [...prev.filter((l) => l.key !== c.title).map((l) => ({ ...l, leaving: true })), { key: c.title, c, leaving: false }];
    });
    const t = window.setTimeout(() => setLayers((prev) => prev.filter((l) => !l.leaving)), 380);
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

/** Legend for the twin and heat modes (nothing in solid mode). */
export function ViewerLegend() {
  const mode = useUi((s) => s.viewMode);
  if (mode === 'twin')
    return (
      <div className="legend">
        <span className="legend__item">
          <span className="legend__sw legend__sw--twin" />
          healthy
        </span>
        <span className="legend__item">
          <span className="legend__sw legend__sw--alert" />
          degrading, failure predicted
        </span>
      </div>
    );
  if (mode === 'heat')
    return (
      <div className="legend">
        <span className="legend__item mono">cool</span>
        <span className="legend__ramp" />
        <span className="legend__item mono">at limit</span>
      </div>
    );
  return null;
}

/** Robot › Axis 2 › Gearbox, clickable, inside the viewer. */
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
    <nav className="crumbs" aria-label="Selection">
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
