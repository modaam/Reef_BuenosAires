/** Robot page: header (identity, status with maker code, actions, previous / next) and six tabs synced to the route. */
import { useAsk } from '../../ask/store';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { getOps, useTick } from '../../../app/runtime';
import { useUi } from '../../../app/uiStore';
import { goFleet, goLab, goRobot, neighbourRobot } from '../../lib/nav';
import { getRoute, navigate, type RobotTab } from '../../lib/router';
import { findingsForRobot, lineShort, robotById, robotShort, useRevision } from '../../lib/sim';
import { PROGRAM } from '../../lib/words';
import { StatusLine } from '../../blocks/robot';
import { Guard } from '../../components/Guard';
import { IconArrowLeft, IconArrowRight, IconBack, IconLab } from '../../components/Icons';
import { Button, cx } from '../../components/Primitives';
import { CostsTab, HealthTab, MaintenanceTab, SignalsTab, SummaryTab } from './tabs';
import { TwinTab } from './TwinTab';

const TABS: { id: RobotTab; label: string }[] = [
  { id: 'summary', label: 'Summary' },
  { id: 'twin', label: '3D twin' },
  { id: 'signals', label: 'Signals' },
  { id: 'health', label: 'Health' },
  { id: 'maintenance', label: 'Maintenance' },
  { id: 'costs', label: 'Costs' },
];

/** Keep the shared selection on this robot while its page is open; clear it when leaving robot pages. */
function useRobotSelection(robotId: string) {
  useEffect(() => {
    const ui = useUi.getState();
    if (ui.robotId !== robotId) ui.selectRobot(robotId);
    return () => {
      const r = getRoute();
      const s = useUi.getState();
      if (s.robotId === robotId && !(r.page === 'robot' && r.robotId === robotId)) s.selectPlant();
    };
  }, [robotId]);
}

export function RobotPage({ robotId, tab }: { robotId: string; tab: RobotTab }) {
  useTick(4);
  useRevision();
  useRobotSelection(robotId);
  const r = robotById(robotId);
  if (!r) return null;
  const s = r.state;
  const findings = findingsForRobot(r.id);
  const orders = getOps().workOrders.filter((w) => w.robotId === r.id && (w.status === 'in_progress' || w.status === 'scheduled'));
  const prev = neighbourRobot(r.id, -1);
  const next = neighbourRobot(r.id, 1);
  const badge: Partial<Record<RobotTab, { n: number; tone: 'alert' | 'twin' }>> = {};
  if (findings.length) badge.health = { n: findings.length, tone: 'alert' };
  if (orders.length) badge.maintenance = { n: orders.length, tone: 'twin' };
  else if (findings.some((f) => !f.workOrderId)) badge.maintenance = { n: findings.filter((f) => !f.workOrderId).length, tone: 'alert' };
  return (
    <div className="page page--robot">
      <header className="rhead">
        <div className="rhead__top">
          <button type="button" className="backlink" onClick={goFleet}>
            <IconBack size={14} /> Fleet
          </button>
          <div className="rhead__nav">
            {prev && (
              <button type="button" className="navbtn" onClick={() => goRobot(prev)} title={`Previous robot · ${prev}`}>
                <IconArrowLeft size={14} />
                <span className="mono">{prev}</span>
              </button>
            )}
            {next && (
              <button type="button" className="navbtn" onClick={() => goRobot(next)} title={`Next robot · ${next}`}>
                <span className="mono">{next}</span>
                <IconArrowRight size={14} />
              </button>
            )}
          </div>
        </div>
        <div className="rhead__main">
          <span className="rhead__id mono">{r.id}</span>
          <div className="rhead__titles">
            <div className="rhead__titlerow">
              <h1 className="rhead__title">{robotShort(r)}</h1>
              <StatusLine r={r} />
            </div>
            <p className="rhead__sub">
              {r.spec.brand} {r.spec.displayName} · {r.spec.controller} controller · {lineShort(r.lineId)} · {PROGRAM[s.task.program] ?? s.task.program}
            </p>
          </div>
          <div className="rhead__actions">
            <Button variant="secondary" onClick={() => useAsk.getState().openPanel(r.id)}>
              Ask AI about this robot
            </Button>
            <Button variant="secondary" icon={<IconLab size={14} />} onClick={() => goLab(r.id)}>
              Open in Test Lab
            </Button>
          </div>
        </div>
        <nav className="tabs" role="tablist" aria-label="Robot views">
          {TABS.map((t) => {
            const b = badge[t.id];
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                className={cx('tab', tab === t.id && 'is-on')}
                onClick={() => navigate({ page: 'robot', robotId: r.id, tab: t.id })}
              >
                {t.label}
                {b && <span className={cx('tab__badge', `tab__badge--${b.tone}`)}>{b.n}</span>}
              </button>
            );
          })}
        </nav>
      </header>
      <TabArea tab={tab} robotId={r.id}>
        {(t) => (
          <Guard label="Tab" resetKey={`${r.id}:${t}`}>
            {t === 'summary' && <SummaryTab r={r} />}
            {t === 'twin' && <TwinTab r={r} />}
            {t === 'signals' && <SignalsTab r={r} />}
            {t === 'health' && <HealthTab r={r} />}
            {t === 'maintenance' && <MaintenanceTab r={r} />}
            {t === 'costs' && <CostsTab r={r} />}
          </Guard>
        )}
      </TabArea>
    </div>
  );
}

/** Cross-fades between tabs; the 3D twin tab fills the height, the others scroll. */
function TabArea({ tab, robotId, children }: { tab: RobotTab; robotId: string; children: (t: RobotTab) => ReactNode }) {
  const [layers, setLayers] = useState<{ tab: RobotTab; leaving: boolean }[]>(() => [{ tab, leaving: false }]);
  const timers = useRef<number[]>([]);
  useEffect(() => {
    setLayers((prev) => {
      const cur = prev.find((l) => !l.leaving);
      if (cur && cur.tab === tab) return prev;
      return [...prev.filter((l) => l.tab !== tab).map((l) => ({ ...l, leaving: true })), { tab, leaving: false }];
    });
    const t = window.setTimeout(() => setLayers((prev) => prev.filter((l) => !l.leaving)), 180);
    timers.current.push(t);
  }, [tab]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  return (
    <div className="tabarea">
      {layers.map((l) => (
        <div
          key={`${robotId}:${l.tab}`}
          className={cx('tabpane', l.tab === 'twin' ? 'tabpane--fill' : 'tabpane--scroll', l.leaving && 'is-leaving')}
          role="tabpanel"
          aria-hidden={l.leaving}
          inert={l.leaving}
        >
          {children(l.tab)}
        </div>
      ))}
    </div>
  );
}
