/**
 * Navigation helpers on top of the shared hash router (`lib/router.ts`, coordinator-owned).
 */
import { useUi } from '../../app/uiStore';
import type { ComponentKind, Finding } from '../../sim/contract';
import { getRoute, navigate, type RobotTab } from './router';
import { isComponentKind } from './words';
import { robots } from './sim';

export function goOverview(): void {
  navigate({ page: 'overview' });
}
export function goFleet(): void {
  navigate({ page: 'fleet' });
}
export function goLab(robotId: string | null = null): void {
  navigate({ page: 'lab', robotId });
}
export function goMaintenance(findingId: string | null = null, workOrderId: string | null = null): void {
  navigate({ page: 'maintenance', findingId, workOrderId });
}

/** Open a robot page; keeps the current tab when already on a robot page unless one is given. */
export function goRobot(robotId: string, tab?: RobotTab): void {
  const r = getRoute();
  const t: RobotTab = tab ?? (r.page === 'robot' ? r.tab : 'summary');
  navigate({ page: 'robot', robotId, tab: t });
}

/** Open a robot on the 3D twin tab with a joint (and component) selected. */
export function goJoint(robotId: string, joint: number, component?: ComponentKind): void {
  navigate({ page: 'robot', robotId, tab: 'twin' });
  const ui = useUi.getState();
  if (component) ui.selectComponent(robotId, joint, component);
  else ui.selectJoint(robotId, joint);
}

/**
 * Show a finding where it is diagnosed: the robot's Health tab with the finding's part selected
 * (the 3D twin follows the same selection). Maintenance (procedure, scheduling) is one click on from there.
 */
export function goToFinding(f: Finding): void {
  navigate({ page: 'robot', robotId: f.robotId, tab: 'health' });
  const ui = useUi.getState();
  if (f.joint >= 0 && isComponentKind(f.component)) ui.selectComponent(f.robotId, f.joint, f.component);
  else if (f.joint >= 0) ui.selectJoint(f.robotId, f.joint);
  else if (ui.robotId !== f.robotId) ui.selectRobot(f.robotId);
  useUi.getState().openFinding(f.id);
}

/** Previous / next fleet robot (wraps). */
export function neighbourRobot(robotId: string, step: 1 | -1): string | null {
  const list = robots();
  const i = list.findIndex((r) => r.id === robotId);
  if (i < 0 || list.length < 2) return null;
  return list[(i + step + list.length) % list.length].id;
}

/**
 * "Up one level" for Esc and the back controls: component → joint → robot page → fleet → overview;
 * Maintenance detail → Maintenance; Lab → Fleet.
 */
export function upOneLevel(): void {
  const r = getRoute();
  const ui = useUi.getState();
  switch (r.page) {
    case 'robot':
      if (ui.robotId === r.robotId && (ui.component || ui.joint !== null)) {
        if (ui.findingId) ui.openFinding(null);
        ui.back();
        return;
      }
      goFleet();
      return;
    case 'maintenance':
      if (r.findingId || r.workOrderId) goMaintenance();
      else goOverview();
      return;
    case 'lab':
      // First let go of a joint picked in the lab's twin, then leave the lab robot.
      if (r.robotId && ui.robotId?.startsWith('LAB:') && (ui.component || ui.joint !== null)) {
        ui.back();
        return;
      }
      if (r.robotId) goLab(null);
      else goFleet();
      return;
    case 'fleet':
      goOverview();
      return;
    case 'overview':
      return;
  }
}
