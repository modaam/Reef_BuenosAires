/**
 * The app frame: the sidebar on the grey shell, and one white panel holding the top bar and the routed page.
 * Drawers (scenarios, Ask AI) slide over the panel's right side; toasts stack at its bottom right.
 * Pages cross-fade (opacity only, 140 ms); a page reached by a keyboard shortcut appears at once.
 */
import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { useUi } from '../../app/uiStore';
import { AskDrawer } from '../ask/AskDrawer';
import { useAsk } from '../ask/store';
import { Guard } from '../components/Guard';
import { cx } from '../components/Primitives';
import { useLocal } from '../lib/localStore';
import { robotById } from '../lib/sim';
import { navigate, useRoute, type Route } from '../lib/router';
import { OverviewPage } from '../pages/overview/OverviewPage';
import { FleetPage } from '../pages/fleet/FleetPage';
import { RobotPage } from '../pages/robot/RobotPage';
import { takeKeyboardNav, useKeyboard } from './keyboard';
import { FindingWatcher, Toasts } from './Notify';
import { ScenarioDrawer } from './ScenarioDrawer';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

/* The Test Lab and Maintenance pages are loaded on demand (their own chunks): a problem in one of them can never stop the rest of the app. */
const LabPage = lazy(() => import('../pages/lab/LabPage').then((m) => ({ default: m.LabPage })));
const MaintenancePage = lazy(() => import('../pages/maintenance/MaintenancePage').then((m) => ({ default: m.MaintenancePage })));


function PageLoading() {
  return (
    <div className="page-loading" role="status" aria-label="Loading">
      <span className="loadbar" aria-hidden="true">
        <span />
      </span>
    </div>
  );
}

/** Key of the page layer: tabs and sub-views inside a page do not re-mount the page. */
function pageKey(r: Route): string {
  if (r.page === 'robot') return `robot:${r.robotId}`;
  return r.page;
}

function renderPage(r: Route) {
  switch (r.page) {
    case 'overview':
      return <OverviewPage />;
    case 'fleet':
      return <FleetPage />;
    case 'robot':
      return robotById(r.robotId) ? <RobotPage robotId={r.robotId} tab={r.tab} /> : <FleetPage />;
    case 'lab':
      return (
        <Suspense fallback={<PageLoading />}>
          <LabPage robotId={r.robotId} />
        </Suspense>
      );
    case 'maintenance':
      return (
        <Suspense fallback={<PageLoading />}>
          <MaintenancePage findingId={r.findingId} workOrderId={r.workOrderId} />
        </Suspense>
      );
  }
}

export function AppShell() {
  useKeyboard(true);
  const route = useRoute();
  // An unknown robot id falls back to the fleet (and fixes the address).
  useEffect(() => {
    if (route.page === 'robot' && !robotById(route.robotId)) navigate({ page: 'fleet' }, { replace: true });
  }, [route]);
  // Clear hover state on page change; the drawers stay open.
  useEffect(() => {
    useUi.getState().setHover(null);
  }, [route.page]);
  const scenarios = useUi((s) => s.scenariosOpen);
  const asking = useAsk((s) => s.open);
  const rail = useLocal((s) => s.sidebarCollapsed);
  return (
    <div className={cx('app', rail && 'is-rail', (scenarios || asking) && 'is-drawer')}>
      <Sidebar />
      <div className="shellpanel">
        <TopBar />
        <div className="shellpanel__body">
          <PageArea route={route} />
          <ScenarioDrawer />
          <AskDrawer />
        </div>
      </div>
      <Toasts />
      <FindingWatcher />
    </div>
  );
}

interface Layer {
  key: string;
  route: Route;
  leaving: boolean;
  /** Shown without the fade: the first page, and pages reached by a keyboard shortcut. */
  instant: boolean;
}

function PageArea({ route }: { route: Route }) {
  const key = pageKey(route);
  const [layers, setLayers] = useState<Layer[]>(() => [{ key, route, leaving: false, instant: true }]);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const instant = takeKeyboardNav();
    setLayers((prev) => {
      const cur = prev.find((l) => !l.leaving);
      if (cur && cur.key === key) return prev.map((l) => (l === cur ? { ...l, route } : l));
      if (instant) return [{ key, route, leaving: false, instant: true }];
      return [...prev.filter((l) => l.key !== key).map((l) => ({ ...l, leaving: true, instant: false })), { key, route, leaving: false, instant: false }];
    });
    const t = window.setTimeout(() => setLayers((prev) => prev.filter((l) => !l.leaving)), 160);
    timers.current.push(t);
  }, [key, route]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  return (
    <main className="pagearea">
      {layers.map((l) => (
        <div key={l.key} className={cx('page-layer', l.leaving && 'is-leaving', l.instant && 'is-instant')} aria-hidden={l.leaving} inert={l.leaving}>
          <Guard label="Page" resetKey={l.key}>
            {renderPage(l.route)}
          </Guard>
        </div>
      ))}
    </main>
  );
}
