/** The app: sidebar, top bar, routed page area (quick cross-fade between pages), scenario drawer. */
import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { useUi } from '../../app/uiStore';
import { AskDrawer } from '../ask/AskDrawer';
import { useAsk } from '../ask/store';
import { Guard } from '../components/Guard';
import { useLocal } from '../lib/localStore';
import { robotById } from '../lib/sim';
import { navigate, useRoute, type Route } from '../lib/router';
import { OverviewPage } from '../pages/overview/OverviewPage';
import { FleetPage } from '../pages/fleet/FleetPage';
import { RobotPage } from '../pages/robot/RobotPage';
import { useKeyboard } from './keyboard';
import { FindingWatcher } from './Notify';
import { ScenarioDrawer } from './ScenarioDrawer';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

/* The Test Lab and Maintenance pages are loaded on demand (their own chunks): a problem in one of them can never stop the rest of the app. */
const LabPage = lazy(() => import('../pages/lab/LabPage').then((m) => ({ default: m.LabPage })));
const MaintenancePage = lazy(() => import('../pages/maintenance/MaintenancePage').then((m) => ({ default: m.MaintenancePage })));

function PageLoading() {
  return (
    <div className="page-loading" role="status">
      <span className="startup__bar" aria-hidden="true">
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
  // Close the scenario drawer's hover state etc. on page change; keep the drawer itself open.
  useEffect(() => {
    useUi.getState().setHover(null);
  }, [route.page]);
  const scenarios = useUi((s) => s.scenariosOpen);
  const asking = useAsk((s) => s.open);
  const drawer = scenarios || asking;
  const rail = useLocal((s) => s.sidebarCollapsed);
  return (
    <div className={`app${drawer ? ' is-drawer' : ''}${rail ? ' is-rail' : ''}`}>
      <Sidebar />
      <TopBar />
      <PageArea route={route} />
      <ScenarioDrawer />
      <AskDrawer />
      <FindingWatcher />
    </div>
  );
}

interface Layer {
  key: string;
  route: Route;
  leaving: boolean;
}

function PageArea({ route }: { route: Route }) {
  const key = pageKey(route);
  const [layers, setLayers] = useState<Layer[]>(() => [{ key, route, leaving: false }]);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    setLayers((prev) => {
      const cur = prev.find((l) => !l.leaving);
      if (cur && cur.key === key) return prev.map((l) => (l === cur ? { ...l, route } : l));
      return [...prev.filter((l) => l.key !== key).map((l) => ({ ...l, leaving: true })), { key, route, leaving: false }];
    });
    const t = window.setTimeout(() => setLayers((prev) => prev.filter((l) => !l.leaving)), 200);
    timers.current.push(t);
  }, [key, route]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  return (
    <main className="pagearea">
      {layers.map((l) => (
        <div key={l.key} className={l.leaving ? 'page-layer is-leaving' : 'page-layer'} aria-hidden={l.leaving} inert={l.leaving}>
          <Guard label="Page" resetKey={l.key}>
            {renderPage(l.route)}
          </Guard>
        </div>
      ))}
    </main>
  );
}
