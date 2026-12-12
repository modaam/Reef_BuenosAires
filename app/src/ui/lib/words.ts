/** Plain-English words for every state the simulation can be in. */
import type { ComponentKind, Finding, FindingStage, ProcedureStep, RobotMode, ScenarioGroup, StopReason, WorkOrderStatus } from '../../sim/contract';

/** Status scale (tokens.css): `ok` green, `warn` amber (watch), `alert` orange (degrading, the flagged part), `stop` red (stopped or faulted robot, critical or failed part). `info`/`twin` are blue, `off` grey. */
export type Tone = 'ok' | 'warn' | 'alert' | 'stop' | 'info' | 'off' | 'twin';

export const MODE: Record<RobotMode, { label: string; short: string; tone: Tone }> = {
  running: { label: 'Running', short: 'Running', tone: 'ok' },
  reduced: { label: 'Reduced speed', short: 'Reduced', tone: 'warn' },
  protective_stop: { label: 'Protective stop', short: 'Stopped', tone: 'stop' },
  fault: { label: 'Fault', short: 'Fault', tone: 'stop' },
  maintenance: { label: 'In maintenance', short: 'Service', tone: 'twin' },
  powered_off: { label: 'Powered off', short: 'Off', tone: 'off' },
  idle: { label: 'Idle', short: 'Idle', tone: 'off' },
};

export const STOP_REASON: Record<StopReason, string> = {
  following_error: 'Following error too large',
  overcurrent: 'Motor current too high',
  overload: 'Joint overloaded',
  motor_overtemperature: 'Motor too hot',
  drive_overtemperature: 'Drive too hot',
  ambient_out_of_range: 'Room temperature out of range',
  undervoltage: 'Supply voltage too low',
  overvoltage: 'Supply voltage too high',
  phase_loss: 'Supply phase lost',
  power_loss: 'Power lost',
  collision: 'Collision detected',
  encoder_fault: 'Encoder fault',
  communication_loss: 'Joint communication lost',
  joint_seized: 'Joint seized',
  brake_fault: 'Brake fault',
  payload_mismatch: 'Payload does not match the setting',
  too_many_stops: 'Too many stops on one joint',
  manual: 'Stopped by the operator',
};

export const COMPONENT: Record<ComponentKind, string> = {
  motor: 'Servo motor',
  gearbox: 'Gearbox',
  bearing: 'Bearing',
  encoder: 'Encoder',
  brake: 'Brake',
  cable: 'Cable',
  balancer: 'Balancer',
  mount: 'Base mount',
};

export const COMPONENT_KINDS: ComponentKind[] = ['motor', 'gearbox', 'bearing', 'encoder', 'brake', 'cable', 'balancer', 'mount'];

export function isComponentKind(x: unknown): x is ComponentKind {
  return typeof x === 'string' && (COMPONENT_KINDS as string[]).includes(x);
}

export function componentName(c: Finding['component']): string {
  if (isComponentKind(c)) return COMPONENT[c];
  if (c === 'supply') return 'Supply';
  if (c === 'environment') return 'Environment';
  if (c === 'controller') return 'Controller';
  return 'Process';
}

/** One-line description of what the part does, for the component card. */
export const COMPONENT_ROLE: Record<ComponentKind, string> = {
  motor: 'Turns current into torque. Heats with load.',
  gearbox: 'Reduces speed and multiplies torque. Wears with load and time.',
  bearing: 'Carries the joint shaft. Grinds when damaged.',
  encoder: 'Measures the joint position for the controller.',
  brake: 'Holds the arm when the motor is off.',
  cable: 'Carries power and signals through the joint.',
  balancer: 'Spring unit that carries part of the arm weight on axis 2.',
  mount: 'Bolts and foundation under the base.',
};

/** What signals would show wear first on each component. */
export const WEAR_SIGNS: Record<ComponentKind, string[]> = {
  motor: [
    'Winding temperature above the twin at the same load',
    'Current higher than the twin for the same torque',
    'Controller slows the robot to protect the motor',
  ],
  gearbox: ['Friction torque and backlash rising', 'Current ripple at the gear-mesh rhythm', 'Housing temperature creeping up'],
  bearing: ['Vibration rising at the joint', 'Fine ripple on the motor current', 'Friction rising, noise before failure'],
  encoder: ['Position jumps or following error spikes', 'Tool point drifts off the path', 'Communication warnings from the joint'],
  brake: ['Friction at the start of each move (dragging)', 'Arm sags when stopped (slipping)', 'Brake test fails at start-up'],
  cable: ['Short dropouts on current or position', 'Encoder or communication warnings at certain poses', 'Noise that follows the arm position'],
  balancer: ['Axis 2 torque higher than the twin when the arm is out', 'Asymmetric current up and down', 'Oil or noise at the balancer'],
  mount: ['Vibration at the base rising', 'Tool point accuracy drifting', 'Following error growing with fast moves'],
};

export const STAGE: Record<FindingStage, { label: string; tag: string; tone: Tone }> = {
  watch: { label: 'Watch', tag: 'Early sign · under watch', tone: 'warn' },
  degrading: { label: 'Degrading', tag: 'Degrading · failure predicted', tone: 'alert' },
  critical: { label: 'Critical', tag: 'Critical · failure close', tone: 'stop' },
  failed: { label: 'Failed', tag: 'Failed · repair now', tone: 'stop' },
};

export const STAGE_ORDER: Record<FindingStage, number> = { watch: 0, degrading: 1, critical: 2, failed: 3 };

export const GROUP: Record<ScenarioGroup, { label: string; hint: string }> = {
  machine: { label: 'Machine', hint: 'Wear and damage inside the joints' },
  power: { label: 'Power', hint: 'What the supply does to the drives' },
  environment: { label: 'Environment', hint: 'Room, air and floor' },
  operation: { label: 'Operation', hint: 'How the robot is used' },
};

export const STEP_KIND: Record<ProcedureStep['kind'], string> = {
  safety: 'Safety',
  access: 'Access',
  replace: 'Replace',
  adjust: 'Adjust',
  calibrate: 'Calibrate',
  verify: 'Verify',
  restart: 'Restart',
};

export const WO_STATUS: Record<WorkOrderStatus, { label: string; tone: Tone }> = {
  scheduled: { label: 'Scheduled', tone: 'info' },
  in_progress: { label: 'In progress', tone: 'twin' },
  done: { label: 'Done', tone: 'ok' },
  cancelled: { label: 'Cancelled', tone: 'off' },
};

export const PROGRAM: Record<string, string> = {
  palletise: 'Palletising',
  'machine-tend': 'Machine tending',
  'spot-weld': 'Spot welding',
  handling: 'Handling',
};

export const GEAR: Record<string, string> = {
  'strain-wave': 'Strain-wave gear',
  rv: 'RV cycloidal gear',
};

export function healthTone(h: number): Tone {
  if (!Number.isFinite(h)) return 'off';
  if (h >= 0.85) return 'ok';
  if (h >= 0.6) return 'warn';
  if (h >= 0.25) return 'alert';
  return 'stop';
}

export function healthWord(h: number): string {
  if (!Number.isFinite(h)) return '–';
  if (h >= 0.97) return 'As new';
  if (h >= 0.85) return 'Healthy';
  if (h >= 0.6) return 'Wearing';
  if (h >= 0.25) return 'Worn';
  return 'Failing';
}
