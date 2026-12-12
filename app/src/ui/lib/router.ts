/**
 * Tiny hash router shared by every page. OWNER: coordinator (shared; do not edit — request changes in handoff).
 *
 *   #/overview
 *   #/fleet
 *   #/robot/<robotId>/<tab>        tab: summary | twin | signals | health | maintenance | costs
 *   #/lab            #/lab/<robotId>
 *   #/maintenance    #/maintenance/finding/<findingId>    #/maintenance/order/<workOrderId>
 */
import { useSyncExternalStore } from 'react';

export type RobotTab = 'summary' | 'twin' | 'signals' | 'health' | 'maintenance' | 'costs';
export const ROBOT_TABS: RobotTab[] = ['summary', 'twin', 'signals', 'health', 'maintenance', 'costs'];

export type Route =
  | { page: 'overview' }
  | { page: 'fleet' }
  | { page: 'robot'; robotId: string; tab: RobotTab }
  | { page: 'lab'; robotId: string | null }
  | { page: 'maintenance'; findingId: string | null; workOrderId: string | null };

export type PageId = Route['page'];

export function parseRoute(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  switch (parts[0]) {
    case 'fleet':
      return { page: 'fleet' };
    case 'robot': {
      if (!parts[1]) return { page: 'fleet' };
      const tab = (ROBOT_TABS as string[]).includes(parts[2] ?? '') ? (parts[2] as RobotTab) : 'summary';
      return { page: 'robot', robotId: parts[1], tab };
    }
    case 'lab':
      return { page: 'lab', robotId: parts[1] ?? null };
    case 'maintenance':
      return {
        page: 'maintenance',
        findingId: parts[1] === 'finding' ? parts[2] ?? null : null,
        workOrderId: parts[1] === 'order' ? parts[2] ?? null : null,
      };
    default:
      return { page: 'overview' };
  }
}

export function routeToHash(r: Route): string {
  switch (r.page) {
    case 'overview':
      return '#/overview';
    case 'fleet':
      return '#/fleet';
    case 'robot':
      return `#/robot/${encodeURIComponent(r.robotId)}/${r.tab}`;
    case 'lab':
      return r.robotId ? `#/lab/${encodeURIComponent(r.robotId)}` : '#/lab';
    case 'maintenance':
      if (r.findingId) return `#/maintenance/finding/${encodeURIComponent(r.findingId)}`;
      if (r.workOrderId) return `#/maintenance/order/${encodeURIComponent(r.workOrderId)}`;
      return '#/maintenance';
  }
}

/** Go to a route. Pass `{ replace: true }` to not add a history entry. */
export function navigate(r: Route, opts: { replace?: boolean } = {}): void {
  const hash = routeToHash(r);
  if (window.location.hash === hash) return;
  if (opts.replace) {
    const url = `${window.location.pathname}${window.location.search}${hash}`;
    window.history.replaceState(null, '', url);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    window.location.hash = hash;
  }
}

let cachedHash = '';
let cachedRoute: Route = { page: 'overview' };

function currentRoute(): Route {
  const h = window.location.hash;
  if (h !== cachedHash) {
    cachedHash = h;
    cachedRoute = parseRoute(h);
  }
  return cachedRoute;
}

function subscribe(cb: () => void): () => void {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
}

/** The current route; re-renders on navigation. */
export function useRoute(): Route {
  return useSyncExternalStore(subscribe, currentRoute);
}

/** The current route outside React. */
export function getRoute(): Route {
  return currentRoute();
}
