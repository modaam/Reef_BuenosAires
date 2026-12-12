/**
 * On-screen wording for findings: short, plain English, sentence case.
 */
import type { FindingStage, RobotSim } from '../contract';
import type { FindingKind } from './util';
import { brandOf, jointLabel } from './util';

const LINE_TITLE: Partial<Record<FindingKind, string>> = {
  supply: 'Supply voltage',
  phase: 'Mains phases',
  power: 'Mains supply',
  hot: 'Room temperature',
  cold: 'Room temperature',
  humidity: 'Humidity and dust',
  vibration: 'Floor vibration',
};

const PART_TITLE: Partial<Record<FindingKind, string>> = {
  gearbox: 'Gearbox',
  bearing: 'Bearing',
  motor: 'Motor winding',
  cooling: 'Motor cooling',
  brake: 'Brake',
  encoder: 'Encoder',
  cable: 'Cable',
  balancer: 'Balancing device',
};

export function findingTitle(kind: FindingKind, robot: RobotSim, joint: number, lineId: string | null): string {
  const line = LINE_TITLE[kind];
  if (line) return `${line} · Line ${lineId ?? robot.lineId}`;
  const part = PART_TITLE[kind];
  if (part) return `${jointLabel(robot, joint)} · ${part}`;
  switch (kind) {
    case 'mount':
      return 'Base mounting';
    case 'cabinet':
      return brandOf(robot) === 'ur' ? 'Control box temperature' : 'Controller cabinet temperature';
    case 'payload':
      return 'Payload';
    case 'collision':
      return 'Collision';
    case 'cycle':
      return 'Cycle time';
    case 'energy':
      return 'Energy per cycle';
    case 'accuracy':
      return 'Tool accuracy';
    default:
      return 'Finding';
  }
}

export function diagnosisText(kind: FindingKind, subtype: string | null): string {
  switch (kind) {
    case 'gearbox':
      return subtype === 'lube' ? 'Lubricant breakdown: friction and heat are rising, play is not' : 'Gear wear: friction and play are rising';
    case 'bearing':
      return 'Bearing damage: rough running and vibration are rising';
    case 'motor':
      return 'Winding ageing: the motor needs more current and runs hot';
    case 'cooling':
      return 'Motor runs hotter than the twin: cooling is blocked or the duty is too high';
    case 'brake':
      return subtype === 'slip' ? 'Brake slips: it no longer holds the arm at standstill' : 'Brake drags: it does not fully release and adds friction';
    case 'encoder':
      return 'Position sensor fault: readings jump on and off';
    case 'cable':
      return 'Cable damage: current and signals drop out in some poses';
    case 'balancer':
      return 'Balancing device weak: axis 2 has to lift more of the arm';
    case 'mount':
      return 'Base is loose: the robot rocks on its mounting';
    case 'cabinet':
      return 'Controller runs hot: the fan or filters are not cooling it';
    case 'supply':
      return subtype === 'high' ? 'Supply voltage is high: the drives’ DC voltage rises' : 'Supply voltage is low: the drives lose headroom';
    case 'phase':
      return subtype === 'loss' ? 'A mains phase is missing' : 'Phase voltages are unequal: motors and rectifiers run hotter';
    case 'power':
      return 'No mains supply: the robots are without power';
    case 'hot':
      return 'The room is too hot for the robots and controllers';
    case 'cold':
      return 'The room is cold: oil and grease are stiff until warm';
    case 'humidity':
      return 'Damp, dusty air: a risk to electronics and cooling filters';
    case 'vibration':
      return 'Floor vibration from the press reaches the robot bases';
    case 'payload':
      return subtype === 'overload' ? 'The load is above the rated payload' : 'The payload setting is wrong: the controller expects less load';
    case 'collision':
      return 'The robot hit something and stopped';
    case 'cycle':
      return subtype === 'fast' ? 'Running above programmed speed: more heat and wear' : 'Cycles are slower than planned';
    case 'energy':
      return 'Energy per cycle is above the twin';
    case 'accuracy':
      return 'The tool misses its points: a joint zero has shifted';
  }
}

/** The fix, as an imperative phrase: "Replace the elbow joint module". */
export function fixPhrase(kind: FindingKind, subtype: string | null, robot: RobotSim, joint: number): string {
  const ur = brandOf(robot) === 'ur';
  const jl = jointLabel(robot, joint).toLowerCase();
  const axis = `axis ${joint + 1}`;
  switch (kind) {
    case 'gearbox':
      if (ur) return `Replace the ${jl} joint module`;
      if (subtype === 'lube') return `Change the ${axis} gear oil`;
      return joint === 3 || joint === 4 ? 'Replace the wrist unit' : `Replace the ${axis} gearbox`;
    case 'bearing':
    case 'motor':
    case 'brake':
      return ur ? `Replace the ${jl} joint module` : `Replace the ${axis} motor`;
    case 'encoder':
      return ur ? `Replace the ${jl} joint module` : `Repair the ${axis} resolver link`;
    case 'cable':
      return ur ? 'Replace the robot cable' : 'Replace the cable harness';
    case 'balancer':
      return 'Service the balancing device';
    case 'mount':
      return ur ? 'Re-torque the base bolts' : 'Re-torque the foundation bolts';
    case 'cabinet':
      return ur ? 'Clean the control box fan and filters' : 'Replace the cabinet fan and filters';
    case 'cooling':
      return 'Clear the motor cooling and cut the duty';
    case 'supply':
      return 'Restore the mains voltage';
    case 'phase':
      return subtype === 'loss' ? 'Replace the blown fuse and check the phases' : 'Balance the phase loads';
    case 'power':
      return 'Restore power and restart';
    case 'hot':
      return 'Repair the air handling';
    case 'cold':
      return 'Heat the hall and run a warm-up program';
    case 'humidity':
      return 'Dry the air and replace the filters';
    case 'vibration':
      return 'Isolate the press from the floor';
    case 'payload':
      return subtype === 'overload' ? 'Bring the load back within the rating' : 'Set the correct payload';
    case 'collision':
      return 'Inspect the arm and restart';
    case 'cycle':
      return subtype === 'fast' ? 'Set the speed override back to 100 %' : 'Restore the programmed speed';
    case 'energy':
      return 'Find the cause of the extra energy';
    case 'accuracy':
      return 'Recalibrate the robot';
  }
}

const CONDITION: ReadonlySet<FindingKind> = new Set<FindingKind>(['supply', 'phase', 'power', 'hot', 'cold', 'humidity', 'vibration', 'cycle', 'energy']);

export function actionText(stage: FindingStage, fix: string, kind: FindingKind): string {
  if (CONDITION.has(kind)) {
    if (stage === 'watch') return `${fix} if it persists`;
    if (stage === 'degrading') return `${fix} soon`;
    return `${fix} now`;
  }
  if (stage === 'watch') return `${fix} at a planned stop if it keeps rising`;
  if (stage === 'degrading') return `${fix} at the next planned stop`;
  if (stage === 'critical') return kind === 'collision' ? 'Inspect the arm and the cell, then restart' : `${fix} now, before it fails`;
  return `${fix} now; the robot is down`;
}
