/**
 * UI state shared by the 3D scene and the dashboard. OWNER: coordinator.
 * The scene and the dashboard talk to each other ONLY through this store (and read the simulation
 * through `runtime.ts`). Add fields only via handoff notes.
 */
import { create } from 'zustand';
import type { ComponentKind } from '../sim/contract';

/** How the selected robot is drawn. */
export type ViewMode = 'solid' | 'twin' | 'heat';

/** What the camera is looking at. Derived from the selection, but can be overridden (free orbit). */
export type FocusLevel = 'plant' | 'line' | 'robot' | 'joint' | 'component';

export interface Selection {
  lineId: string | null;
  robotId: string | null;
  joint: number | null;
  component: ComponentKind | null;
}

export interface UiState extends Selection {
  viewMode: ViewMode;
  /** Exploded view of the selected robot's joints (0 = assembled … 1 = fully exploded). Animated by the scene towards `explodedTarget`. */
  exploded: boolean;
  /** Part labels with leader lines in the 3D view. */
  showLabels: boolean;
  /** Slow automatic orbit around the current focus. */
  autoOrbit: boolean;
  /** Robot / joint under the pointer in the 3D view or in a list (for cross-highlighting). */
  hoverRobotId: string | null;
  hoverJoint: number | null;
  /** Scenario drawer open. */
  scenariosOpen: boolean;
  /** Finding currently opened in the dashboard (drives the component card and the camera). */
  findingId: string | null;
  /** Work order whose procedure is opened. */
  workOrderId: string | null;
  /** Incremented to ask the camera to re-frame the current focus (e.g. "recentre" button). */
  reframeTick: number;

  focusLevel(): FocusLevel;

  selectPlant(): void;
  selectLine(lineId: string): void;
  selectRobot(robotId: string): void;
  selectJoint(robotId: string, joint: number): void;
  selectComponent(robotId: string, joint: number, component: ComponentKind): void;
  /** One level up: component → joint → robot → plant. */
  back(): void;

  setViewMode(mode: ViewMode): void;
  setExploded(on: boolean): void;
  toggleExploded(): void;
  setShowLabels(on: boolean): void;
  setAutoOrbit(on: boolean): void;
  setHover(robotId: string | null, joint?: number | null): void;
  setScenariosOpen(open: boolean): void;
  openFinding(findingId: string | null): void;
  openWorkOrder(workOrderId: string | null): void;
  reframe(): void;
}

export const useUi = create<UiState>((set, get) => ({
  lineId: null,
  robotId: null,
  joint: null,
  component: null,
  viewMode: 'solid',
  exploded: false,
  showLabels: true,
  autoOrbit: true,
  hoverRobotId: null,
  hoverJoint: null,
  scenariosOpen: false,
  findingId: null,
  workOrderId: null,
  reframeTick: 0,

  focusLevel() {
    const s = get();
    if (s.robotId && s.joint !== null && s.component) return 'component';
    if (s.robotId && s.joint !== null) return 'joint';
    if (s.robotId) return 'robot';
    if (s.lineId) return 'line';
    return 'plant';
  },

  selectPlant: () => set({ lineId: null, robotId: null, joint: null, component: null, exploded: false, findingId: null, workOrderId: null }),
  selectLine: (lineId) => set({ lineId, robotId: null, joint: null, component: null, exploded: false, findingId: null, workOrderId: null }),
  selectRobot: (robotId) =>
    set((s) => ({
      robotId,
      joint: null,
      component: null,
      // keep the exploded state when staying on the same robot, collapse when switching
      exploded: s.robotId === robotId ? s.exploded : false,
      findingId: null,
      workOrderId: null,
    })),
  selectJoint: (robotId, joint) => set({ robotId, joint, component: null, exploded: true }),
  selectComponent: (robotId, joint, component) => set({ robotId, joint, component, exploded: true }),
  back: () => {
    const s = get();
    if (s.component) set({ component: null });
    else if (s.joint !== null) set({ joint: null, exploded: false, findingId: null });
    else if (s.robotId) set({ robotId: null, findingId: null, workOrderId: null });
    else if (s.lineId) set({ lineId: null });
  },

  setViewMode: (viewMode) => set({ viewMode }),
  setExploded: (exploded) => set({ exploded }),
  toggleExploded: () => set((s) => ({ exploded: !s.exploded })),
  setShowLabels: (showLabels) => set({ showLabels }),
  setAutoOrbit: (autoOrbit) => set({ autoOrbit }),
  setHover: (hoverRobotId, hoverJoint = null) => set({ hoverRobotId, hoverJoint }),
  setScenariosOpen: (scenariosOpen) => set({ scenariosOpen }),
  openFinding: (findingId) => set({ findingId }),
  openWorkOrder: (workOrderId) => set({ workOrderId }),
  reframe: () => set((s) => ({ reframeTick: s.reframeTick + 1 })),
}));
