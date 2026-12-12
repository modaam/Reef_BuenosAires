// OWNER: physics engineer. MuJoCo plant + healthy twin per robot, controller, drives, heat, wear, energy.
// See handoff/core.md.
import type { Engine } from '../contract';
import type { EngineOptions } from './engine';
import { createCoreEngine } from './engine';

export type { EngineOptions } from './engine';
export { CoreEngine } from './engine';
export type { RobotSettings } from './robot';
export { CoreRobot } from './robot';

export async function createEngine(opts?: EngineOptions): Promise<Engine> {
  return createCoreEngine(opts);
}
