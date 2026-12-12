/**
 * UI-only state the 3D scene does not need (kept out of the shared `useUi` store).
 */
import { create } from 'zustand';
import type { ScenarioTarget } from '../../sim/contract';

export interface Toast {
  id: number;
  findingId: string;
  title: string;
  detail: string;
  tone: 'warn' | 'alert';
  at: number;
}

export type FleetFilter = 'all' | 'irb6700' | 'ur10e' | 'attention';
export type FleetView = 'cards' | 'table';
export type FleetSortKey = 'id' | 'status' | 'health' | 'load' | 'winding' | 'power' | 'energy' | 'cycle';

interface LocalUi {
  /** Sidebar shown as a narrow icon rail. Remembered across visits. */
  sidebarCollapsed: boolean;
  setSidebarCollapsed(collapsed: boolean): void;
  shortcutsOpen: boolean;
  findingsMenuOpen: boolean;
  /** Target the presenter picked for a scenario row (by def id), overriding the selection-based default. */
  scenarioTargets: Record<string, ScenarioTarget>;
  toasts: Toast[];
  /** Bumped when a new finding arrives (for the bell pulse). */
  findingPulse: number;
  /** Fleet page: filter tab, cards / table, table sort. */
  fleetFilter: FleetFilter;
  fleetView: FleetView;
  fleetSort: { key: FleetSortKey; dir: 1 | -1 };
  /** Robot › Maintenance tab: the item shown on the right ("f:<findingId>" or "w:<workOrderId>"), per robot. */
  maintSel: Record<string, string>;
  /** Robot › Signals tab: chosen joint per robot. */
  signalsJoint: Record<string, number>;

  setShortcutsOpen(open: boolean): void;
  setFindingsMenuOpen(open: boolean): void;
  setScenarioTarget(defId: string, target: ScenarioTarget | null): void;
  pushToast(t: Omit<Toast, 'id' | 'at'>): void;
  dismissToast(id: number): void;
  setFleetFilter(f: FleetFilter): void;
  setFleetView(v: FleetView): void;
  sortFleetBy(key: FleetSortKey): void;
  setMaintSel(robotId: string, key: string | null): void;
  setSignalsJoint(robotId: string, joint: number): void;
}

let toastSeq = 0;

const SIDEBAR_KEY = 'ayna.sidebar.collapsed';

/** The saved choice; without one, narrow windows start collapsed. Storage can be unavailable (private mode). */
function initialSidebarCollapsed(): boolean {
  try {
    const v = window.localStorage.getItem(SIDEBAR_KEY);
    if (v === '1') return true;
    if (v === '0') return false;
  } catch {
    /* no storage */
  }
  return typeof window !== 'undefined' && window.innerWidth < 1360;
}

export const useLocal = create<LocalUi>((set) => ({
  shortcutsOpen: false,
  findingsMenuOpen: false,
  scenarioTargets: {},
  toasts: [],
  findingPulse: 0,
  fleetFilter: 'all',
  fleetView: 'cards',
  fleetSort: { key: 'id', dir: 1 },
  maintSel: {},
  signalsJoint: {},

  sidebarCollapsed: initialSidebarCollapsed(),
  setSidebarCollapsed: (sidebarCollapsed) => {
    try {
      window.localStorage.setItem(SIDEBAR_KEY, sidebarCollapsed ? '1' : '0');
    } catch {
      /* no storage: the choice lasts for this visit */
    }
    set({ sidebarCollapsed });
  },
  setShortcutsOpen: (shortcutsOpen) => set({ shortcutsOpen }),
  setFindingsMenuOpen: (findingsMenuOpen) => set({ findingsMenuOpen }),
  setScenarioTarget: (defId, target) =>
    set((s) => {
      const next = { ...s.scenarioTargets };
      if (target) next[defId] = target;
      else delete next[defId];
      return { scenarioTargets: next };
    }),
  pushToast: (t) =>
    set((s) => ({
      toasts: [...s.toasts.filter((x) => x.findingId !== t.findingId), { ...t, id: ++toastSeq, at: performance.now() }].slice(-3),
      findingPulse: s.findingPulse + 1,
    })),
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  setFleetFilter: (fleetFilter) => set({ fleetFilter }),
  setFleetView: (fleetView) => set({ fleetView }),
  sortFleetBy: (key) =>
    set((s) => ({ fleetSort: s.fleetSort.key === key ? { key, dir: (s.fleetSort.dir === 1 ? -1 : 1) as 1 | -1 } : { key, dir: key === 'id' ? 1 : -1 } })),
  setMaintSel: (robotId, key) =>
    set((s) => {
      const next = { ...s.maintSel };
      if (key) next[robotId] = key;
      else delete next[robotId];
      return { maintSel: next };
    }),
  setSignalsJoint: (robotId, joint) => set((s) => ({ signalsJoint: { ...s.signalsJoint, [robotId]: joint } })),
}));
