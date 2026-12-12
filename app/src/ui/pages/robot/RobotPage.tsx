/** Robot page: header (name, ID, model, machine state with its controller code, actions, previous / next) and six tabs synced to the route. */
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { memo, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { getOps, useTick } from '../../../app/runtime';
import { useUi } from '../../../app/uiStore';
import type { Finding } from '../../../sim/contract';
import { goLab, goRobot, neighbourRobot } from '../../lib/nav';
import { getRoute, navigate, type RobotTab } from '../../lib/router';
import { findingsForRobot, lineShort, robotById, robotShort, useRevision } from '../../lib/sim';
import { PROGRAM, STAGE_ORDER } from '../../lib/words';
import { StatusLine } from '../../blocks/robot';
import { Guard } from '../../components/Guard';
import { IconArrowLeft, IconArrowRight, IconLab } from '../../components/Icons';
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

/** Tab count badge tone: the worst finding's severity, or neutral for open work orders. */
type BadgeTone = 'warn' | 'alert' | 'stop' | 'off';
const worstTone = (list: Finding[]): BadgeTone => {
  const w = list.reduce((m, f) => Math.max(m, STAGE_ORDER[f.stage]), 0);
  return w >= 2 ? 'stop' : w === 1 ? 'alert' : 'warn';
};

/** The tab last chosen with the keyboard: arriving on it is not animated (cleared once the tab area has switched). */
let keyTab: RobotTab | null = null;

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
  const toPlan = findings.filter((f) => !f.workOrderId);
  const prevId = neighbourRobot(r.id, -1);
  const nextId = neighbourRobot(r.id, 1);
  const prev = prevId ? robotById(prevId) : undefined;
  const next = nextId ? robotById(nextId) : undefined;
  return (
    <div className="page page--robot">
      <header className="rhead">
        <div className="rhead__main">
          <div className="rhead__titles">
            <div className="rhead__titlerow">
              <h1 className="rhead__title">{robotShort(r)}</h1>
              <span className="rhead__id mono" title="Robot ID">
                {r.id}
              </span>
              <StatusLine r={r} />
            </div>
            <p className="rhead__sub">
              {r.spec.brand} {r.spec.displayName} · {lineShort(r.lineId)} · {PROGRAM[s.task.program] ?? s.task.program}
            </p>
          </div>
          <div className="rhead__actions">
            <Button variant="secondary" icon={<IconLab size={14} />} onClick={() => goLab(r.id)}>
              Open in Test Lab
            </Button>
            <span className="rhead__nav" role="group" aria-label="Other robots">
              {prev && (
                <button
                  type="button"
                  className="iconbtn"
                  onClick={() => goRobot(prev.id)}
                  title={`Previous robot: ${robotShort(prev)} (${prev.id})`}
                  aria-label={`Previous robot: ${robotShort(prev)}`}
                >
                  <IconArrowLeft size={16} />
                </button>
              )}
              {next && (
                <button
                  type="button"
                  className="iconbtn"
                  onClick={() => goRobot(next.id)}
                  title={`Next robot: ${robotShort(next)} (${next.id})`}
                  aria-label={`Next robot: ${robotShort(next)}`}
                >
                  <IconArrowRight size={16} />
                </button>
              )}
            </span>
          </div>
        </div>
        <RobotTabs
          robotId={r.id}
          tab={tab}
          healthN={findings.length}
          healthTone={worstTone(findings)}
          maintN={orders.length || toPlan.length}
          maintTone={orders.length ? 'off' : worstTone(toPlan)}
        />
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

/**
 * Underline tabs. The 2 px accent underline slides to the chosen tab (Motion layoutId, 200 ms ease-in-out);
 * a change made with the keyboard (arrows, Home, End) moves it without animation. Count badges are toned by severity.
 * Memoised on plain props so the 4 Hz page tick never re-measures the layout.
 */
const RobotTabs = memo(function RobotTabs({
  robotId,
  tab,
  healthN,
  healthTone,
  maintN,
  maintTone,
}: {
  robotId: string;
  tab: RobotTab;
  healthN: number;
  healthTone: BadgeTone;
  maintN: number;
  maintTone: BadgeTone;
}) {
  const reduced = useReducedMotion();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const instant = reduced || keyTab === tab;
  const badge: Partial<Record<RobotTab, { n: number; tone: BadgeTone }>> = {};
  if (healthN) badge.health = { n: healthN, tone: healthTone };
  if (maintN) badge.maintenance = { n: maintN, tone: maintTone };
  const go = (t: RobotTab) => navigate({ page: 'robot', robotId, tab: t });
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = TABS.findIndex((t) => t.id === tab);
    let j = -1;
    if (e.key === 'ArrowRight') j = (i + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') j = (i - 1 + TABS.length) % TABS.length;
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = TABS.length - 1;
    if (j < 0) return;
    e.preventDefault();
    keyTab = TABS[j].id;
    refs.current[j]?.focus();
    go(TABS[j].id);
  };
  return (
    <LayoutGroup id={`robot-tabs-${robotId}`}>
      <div className="tabs" role="tablist" aria-label="Robot views" onKeyDown={onKey}>
        {TABS.map((t, i) => {
          const b = badge[t.id];
          const on = tab === t.id;
          return (
            <button
              key={t.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`rtab-${t.id}`}
              aria-selected={on}
              tabIndex={on ? 0 : -1}
              className={cx('tab', on && 'is-on')}
              onClick={() => {
                keyTab = null;
                go(t.id);
              }}
            >
              <span className="tab__label">{t.label}</span>
              {b && (
                <span className={cx('tab__count', `tab__count--${b.tone}`)} aria-label={`${b.n} ${t.id === 'health' ? 'open findings' : 'to do'}`}>
                  {b.n}
                </span>
              )}
              {on && (
                <motion.span
                  layoutId="underline"
                  className="tab__ind"
                  aria-hidden="true"
                  transition={instant ? { duration: 0 } : { duration: 0.2, ease: [0.77, 0, 0.175, 1] }}
                />
              )}
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
});

/** Cross-fades between tabs (no fade when switched by keyboard); the 3D twin tab fills the height, the others scroll. */
function TabArea({ tab, robotId, children }: { tab: RobotTab; robotId: string; children: (t: RobotTab) => ReactNode }) {
  const [layers, setLayers] = useState<{ tab: RobotTab; leaving: boolean; instant: boolean }[]>(() => [{ tab, leaving: false, instant: true }]);
  const timers = useRef<number[]>([]);
  const byKey = useRef(false);
  byKey.current = keyTab === tab;
  useEffect(() => {
    const instant = byKey.current;
    keyTab = null;
    setLayers((prev) => {
      const cur = prev.find((l) => !l.leaving);
      if (cur && cur.tab === tab) return prev;
      if (instant) return [{ tab, leaving: false, instant: true }];
      return [...prev.filter((l) => l.tab !== tab).map((l) => ({ ...l, leaving: true })), { tab, leaving: false, instant: false }];
    });
    const t = window.setTimeout(() => setLayers((prev) => prev.filter((l) => !l.leaving)), 160);
    timers.current.push(t);
  }, [tab]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  return (
    <div className="tabarea">
      {layers.map((l) => (
        <div
          key={`${robotId}:${l.tab}`}
          className={cx('tabpane', l.tab === 'twin' ? 'tabpane--fill' : 'tabpane--scroll', l.leaving && 'is-leaving', l.instant && 'is-instant')}
          role="tabpanel"
          aria-labelledby={`rtab-${l.tab}`}
          aria-hidden={l.leaving}
          inert={l.leaving}
        >
          {children(l.tab)}
        </div>
      ))}
    </div>
  );
}

