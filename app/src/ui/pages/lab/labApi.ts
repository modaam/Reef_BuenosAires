/** Opening and closing the Test Lab session (one at a time, owned by the engine). */
import { getEngine } from '../../../app/runtime';
import type { LabSession } from '../../../sim/contract';

/** Open a lab on a copy of this fleet robot (the engine closes any open one first). */
export function openLabSession(robotId: string): LabSession {
  return getEngine().openLab(robotId);
}

/** Close it again, unless another lab has been opened since. */
export function closeLabSession(s: LabSession): void {
  const engine = getEngine();
  if (engine.lab === s) engine.closeLab();
}
