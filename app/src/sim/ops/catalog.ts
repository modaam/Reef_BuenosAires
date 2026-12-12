/**
 * Scenario catalogue: what the presenter can switch on, and which causes each one sets.
 * Effects (current, heat, speed, stops) come from the physics core, never from here.
 * Base rates come from the research (component life hours); `weeksToCritical` sets the time
 * acceleration so a fault started at its default severity turns critical in about 2–4 sim weeks.
 */
import type { EnvState, RobotModelId, RobotSim, ScenarioDef, StopReason } from '../contract';
import { LAYOUT } from '../layout';
import type { RobotLevers } from './levers';
import type { FindingKind } from './util';
import { clamp01, dist2d } from './util';

export interface ScenarioInstance {
  readonly id: string;
  readonly spec: ScenarioSpec;
  /** Robots this instance acts on. */
  readonly robots: RobotSim[];
  /** Joint for joint scope (and the robot-level components), else -1. */
  readonly joint: number;
  /** Line for line scope, or null for plant / robot scope. */
  readonly lineId: string | null;
  /** 0…1 normalised severity (mirrors ActiveScenario.level). */
  level: number;
  /** Growth constant per sim hour (progressive only), see `growthRate`. */
  k: number;
  /** Sim hours since start. */
  elapsedH: number;
  /** Extra state that grows by itself (filter clogging), 0…1. */
  aux: number;
}

export interface ScenarioSpec extends ScenarioDef {
  /** Severity value falls as the fault gets worse (sag depth, cold, speed override). */
  invert?: boolean;
  /** Progressive growth: research life hours per model and the target time to critical. */
  growth?: { lifeH: Record<RobotModelId, number>; weeksToCritical: number };
  /** Preferred robot when none is given. */
  defaultRobot?: string;
  /** Robot-level component scenarios act on a fixed joint (balancer = 1, mount = 0). */
  fixedJoint?: number;
  /** Robots on a line / plant target that this scenario can act on (e.g. three-phase only). */
  appliesTo?: (robot: RobotSim) => boolean;
  /** Causes written to a robot's levers. */
  levers?: (inst: ScenarioInstance, robot: RobotSim, acc: RobotLevers) => void;
  /** Causes written to a robot's environment. */
  env?: (inst: ScenarioInstance, robot: RobotSim, env: EnvState) => void;
  /** One-off actions when started / stopped. */
  start?: (inst: ScenarioInstance, robot: RobotSim) => void;
  stop?: (inst: ScenarioInstance, robot: RobotSim) => void;
  /** Ends by itself after this many sim hours. */
  durationH?: (inst: ScenarioInstance) => number;
  /** Controller stops this cause can produce; undoing the scenario clears a stop for these reasons. */
  stopReasons?: StopReason[];
  /** Finding kinds this scenario is the cause of (closed by the same repair). */
  causes: FindingKind[];
}

/** Level at which a progressive scenario counts as critical, and the shape of its growth. */
export const CRITICAL_LEVEL = 0.75;
const ACCEL = 2; // dℓ/dt = k (1 + ACCEL ℓ): degradation speeds up as it progresses

/** Growth constant so that `fromLevel` reaches CRITICAL_LEVEL in `weeks` sim weeks. */
export function growthConstant(fromLevel: number, weeks: number): number {
  const l0 = Math.min(fromLevel, CRITICAL_LEVEL - 0.05);
  return Math.log((1 + ACCEL * CRITICAL_LEVEL) / (1 + ACCEL * l0)) / ACCEL / (weeks * 168);
}

/** dℓ/dt in level units per sim hour. */
export function growthRate(inst: ScenarioInstance): number {
  return inst.level >= 1 ? 0 : inst.k * (1 + ACCEL * inst.level);
}

/** Acceleration over the research life: (rate at level 0) × life hours. Reported in the handoff. */
export function accelerationOf(spec: ScenarioSpec, model: RobotModelId): number | null {
  if (!spec.growth) return null;
  const k = growthConstant((spec.severityDefault ?? 0) / 100, spec.growth.weeksToCritical);
  return k * spec.growth.lifeH[model];
}

const both = (ur: number, abb: number): Record<RobotModelId, number> => ({ ur10e: ur, irb6700: abb });
const threePhase = (r: RobotSim) => r.spec?.supply?.phases === 3 || r.model === 'irb6700';

/** Simple damage scenario on the instance joint: damage = level, rate = growth. */
function damageLever(component: 'gearbox' | 'bearing' | 'motor' | 'brake' | 'encoder' | 'cable' | 'balancer' | 'mount') {
  return (inst: ScenarioInstance, robot: RobotSim, acc: RobotLevers) => {
    const producing = robot.state.mode === 'running' || robot.state.mode === 'reduced';
    acc.addDamage(inst.joint, component, inst.level, producing ? growthRate(inst) : 0);
  };
}

/** Floor vibration from the press at a robot base: v0 √(r0/d) e^(−α(d−r0)). */
const PRESS = LAYOUT.utilities.find((u) => u.kind === 'press');
export function pressAttenuation(robot: RobotSim): number {
  if (!PRESS) return 0.3;
  const r0 = 2.5;
  const alpha = 0.04;
  const d = Math.max(r0, dist2d(robot.base.pos, PRESS.pos));
  return Math.sqrt(r0 / d) * Math.exp(-alpha * (d - r0));
}

export const CATALOG: ScenarioSpec[] = [
  /* ── Machine ───────────────────────────────────────────────────────── */
  {
    id: 'gearbox-wear', title: 'Gearbox wear', group: 'machine', scope: 'joint', component: 'gearbox',
    summary: 'The gear teeth wear, so friction and play grow until the joint fails.',
    develops: 'months', adjustable: true, severityLabel: 'Wear', severityUnit: '%', severityMin: 0, severityMax: 100, severityDefault: 25,
    progressive: true, defaultJoint: { ur10e: 2, irb6700: 1 }, defaultRobot: 'A2',
    growth: { lifeH: both(7_000, 40_000), weeksToCritical: 3 }, // UR strain-wave L10 7,000 h at rated load; ABB gearboxes 40,000 h
    levers: damageLever('gearbox'), stopReasons: ['following_error', 'overload', 'joint_seized', 'too_many_stops'], causes: ['gearbox'],
  },
  {
    id: 'lubricant-loss', title: 'Lubricant breakdown', group: 'machine', scope: 'joint', component: 'gearbox',
    summary: 'The gear oil or grease ages or leaks, so the gear runs hot and rough.',
    develops: 'weeks to months', adjustable: true, severityLabel: 'Lubricant lost', severityUnit: '%', severityMin: 0, severityMax: 100, severityDefault: 30,
    progressive: true, defaultJoint: { ur10e: 1, irb6700: 2 },
    growth: { lifeH: both(20_000, 20_000), weeksToCritical: 3 }, // lubricant life 20,000 h (Nabtesco RV, ABB oil change interval)
    levers: (inst, robot, acc) => {
      const producing = robot.state.mode === 'running' || robot.state.mode === 'reduced';
      acc.lube[inst.joint] *= 1 - 0.9 * inst.level;
      // Dry running wears the teeth too, slowly at first.
      acc.addDamage(inst.joint, 'gearbox', 0.35 * inst.level * inst.level, producing ? 0.7 * inst.level * growthRate(inst) : 0);
    },
    stopReasons: ['following_error', 'overload'], causes: ['gearbox'],
  },
  {
    id: 'bearing-defect', title: 'Bearing defect', group: 'machine', scope: 'joint', component: 'bearing',
    summary: 'A bearing is pitted by dirt or lost grease and starts to grind.',
    develops: 'weeks', adjustable: true, severityLabel: 'Defect', severityUnit: '%', severityMin: 0, severityMax: 100, severityDefault: 25,
    progressive: true, defaultJoint: { ur10e: 1, irb6700: 2 },
    growth: { lifeH: both(20_000, 30_000), weeksToCritical: 2.5 }, // no robot bearing hours published; L10-class life estimate
    levers: damageLever('bearing'), stopReasons: ['following_error', 'joint_seized'], causes: ['bearing'],
  },
  {
    id: 'motor-cooling', title: 'Motor cooling blocked', group: 'machine', scope: 'joint', component: 'motor',
    summary: 'Dirt covers the motor or its fan stops, so heat cannot escape.',
    develops: 'hours to days', adjustable: true, severityLabel: 'Cooling lost', severityUnit: '%', severityMin: 0, severityMax: 95, severityDefault: 80,
    progressive: false, defaultJoint: { ur10e: 1, irb6700: 0 },
    levers: (inst, _r, acc) => acc.mulCooling(inst.joint, 1 - 0.95 * inst.level), // severity % = cooling lost
    stopReasons: ['motor_overtemperature'], causes: ['cooling'],
  },
  {
    id: 'winding-insulation', title: 'Winding insulation ageing', group: 'machine', scope: 'joint', component: 'motor',
    summary: 'Years of heat age the motor winding; it loses strength and runs hotter.',
    develops: 'months to years', adjustable: true, severityLabel: 'Ageing', severityUnit: '%', severityMin: 0, severityMax: 100, severityDefault: 25,
    progressive: true, defaultJoint: { ur10e: 2, irb6700: 1 },
    growth: { lifeH: both(20_000, 20_000), weeksToCritical: 4 }, // insulation life halves per 10 °C (rule of thumb); 20,000 h class life estimate
    levers: damageLever('motor'), stopReasons: ['overcurrent', 'motor_overtemperature'], causes: ['motor'],
  },
  {
    id: 'brake-drag', title: 'Dragging brake', group: 'machine', scope: 'joint', component: 'brake',
    summary: 'The holding brake no longer opens fully and rubs while the joint moves.',
    develops: 'months', adjustable: true, severityLabel: 'Drag', severityUnit: '%', severityMin: 0, severityMax: 100, severityDefault: 25,
    progressive: true, defaultJoint: { ur10e: 1, irb6700: 4 }, // ABB: joint 5 failures in a car plant (Applied Sciences 2020); UR: shoulder (a wrist drag hardly shows)
    growth: { lifeH: both(30_000, 30_000), weeksToCritical: 3.5 },
    levers: (inst, robot, acc) => {
      acc.brake[inst.joint] = 'drag';
      damageLever('brake')(inst, robot, acc);
    },
    stopReasons: ['overload', 'following_error', 'motor_overtemperature'], causes: ['brake'],
  },
  {
    id: 'brake-slip', title: 'Brake no longer holds', group: 'machine', scope: 'joint', component: 'brake',
    summary: 'The brake lining wears or gets oily, so the arm can sag when the motors switch off.',
    develops: 'months', adjustable: true, severityLabel: 'Holding torque lost', severityUnit: '%', severityMin: 0, severityMax: 100, severityDefault: 65,
    progressive: true, defaultJoint: { ur10e: 1, irb6700: 1 },
    growth: { lifeH: both(30_000, 30_000), weeksToCritical: 4 },
    levers: (inst, robot, acc) => {
      acc.brake[inst.joint] = 'slip';
      damageLever('brake')(inst, robot, acc);
    },
    stopReasons: ['brake_fault'], causes: ['brake'],
  },
  {
    id: 'encoder-fault', title: 'Encoder fault', group: 'machine', scope: 'joint', component: 'encoder',
    summary: 'The position sensor or its connector fails on and off, so readings jump.',
    develops: 'sudden or on and off', adjustable: true, severityLabel: 'Signal faults', severityUnit: '%', severityMin: 0, severityMax: 100, severityDefault: 30,
    progressive: true, defaultJoint: { ur10e: 3, irb6700: 3 },
    growth: { lifeH: both(30_000, 30_000), weeksToCritical: 2 },
    levers: damageLever('encoder'), stopReasons: ['encoder_fault', 'following_error', 'collision'], causes: ['encoder'],
  },
  {
    id: 'calibration-drift', title: 'Lost calibration after a knock', group: 'machine', scope: 'joint',
    summary: 'A knock shifts a joint’s zero, so the tool misses its points by a fixed amount.',
    develops: 'sudden', adjustable: true, severityLabel: 'Offset at the tool', severityUnit: 'mm', severityMin: 0, severityMax: 5, severityDefault: 1.5,
    progressive: false, defaultJoint: { ur10e: 1, irb6700: 1 },
    levers: (inst, robot, acc) => {
      const mm = 5 * inst.level;
      const reach = robot.spec?.reachM ?? (robot.model === 'ur10e' ? 1.3 : 2.65);
      acc.calib[inst.joint] += mm / 1000 / reach;
    },
    stopReasons: ['following_error'], causes: ['accuracy'],
  },
  {
    id: 'cable-damage', title: 'Cable damage', group: 'machine', scope: 'joint', component: 'cable',
    summary: 'A cable in the arm chafes or cracks, so signals drop out in some poses.',
    develops: 'months, on and off at first', adjustable: true, severityLabel: 'Damage', severityUnit: '%', severityMin: 0, severityMax: 100, severityDefault: 25,
    progressive: true, defaultJoint: { ur10e: 2, irb6700: 2 },
    growth: { lifeH: both(30_000, 40_000), weeksToCritical: 3 }, // ABB harness 40,000 h (20,000 h extreme use)
    levers: damageLever('cable'), stopReasons: ['communication_loss', 'collision', 'following_error'], causes: ['cable'],
  },
  {
    id: 'loose-bolts', title: 'Loose base bolts', group: 'machine', scope: 'robot', component: 'mount',
    summary: 'The base bolts lose preload, so the robot rocks on its mounting.',
    develops: 'weeks', adjustable: true, severityLabel: 'Preload lost', severityUnit: '%', severityMin: 0, severityMax: 100, severityDefault: 30,
    progressive: true, fixedJoint: 0,
    growth: { lifeH: both(8_000, 20_000), weeksToCritical: 4 }, // UR checks base bolts monthly; estimate
    levers: damageLever('mount'), stopReasons: ['following_error', 'collision'], causes: ['mount'],
  },
  {
    id: 'balancer-loss', title: 'Balancer pressure loss', group: 'machine', scope: 'robot', component: 'balancer', models: ['irb6700'],
    summary: 'The axis 2 balancing device loses force, so the motor must lift more of the arm.',
    develops: 'months', adjustable: true, severityLabel: 'Force lost', severityUnit: '%', severityMin: 0, severityMax: 100, severityDefault: 30,
    progressive: true, fixedJoint: 1, defaultRobot: 'A1',
    growth: { lifeH: both(40_000, 40_000), weeksToCritical: 4 }, // ABB balancing device 40,000 h / 4,000,000 cycles
    levers: damageLever('balancer'), stopReasons: ['overload', 'following_error'], causes: ['balancer'],
  },
  {
    id: 'seized-joint', title: 'Seized joint', group: 'machine', scope: 'joint', component: 'gearbox',
    summary: 'The gear or bearing locks up and the joint stops dead.',
    develops: 'sudden end of a slow fault', adjustable: false, progressive: false, defaultJoint: { ur10e: 2, irb6700: 1 },
    levers: (inst, _r, acc) => acc.addDamage(inst.joint, 'gearbox', 1, 0),
    start: (inst, robot) => robot.seizeJoint(inst.joint),
    stop: (inst, robot) => {
      robot.replaceComponent(inst.joint, 'gearbox');
      robot.reset();
    },
    causes: ['gearbox', 'bearing'],
  },
  {
    id: 'cabinet-cooling', title: 'Controller cooling failure', group: 'machine', scope: 'robot',
    summary: 'The controller fan stops or its filters clog, so the drives overheat.',
    develops: 'hours to days', adjustable: true, severityLabel: 'Cooling lost', severityUnit: '%', severityMin: 0, severityMax: 100, severityDefault: 70,
    progressive: false,
    levers: (inst, _r, acc) => acc.mulCooling(-1, 1 - 0.9 * inst.level),
    stopReasons: ['drive_overtemperature'], causes: ['cabinet'],
  },

  /* ── Power ─────────────────────────────────────────────────────────── */
  {
    id: 'under-voltage', title: 'Under-voltage', group: 'power', scope: 'line',
    summary: 'The mains sags, so the drives lose voltage, slow down and may stop.',
    develops: 'half a cycle to minutes', adjustable: true, severityLabel: 'Supply', severityUnit: '% of nominal', severityMin: 50, severityMax: 100, severityDefault: 82,
    progressive: false, invert: true,
    env: (inst, _r, env) => {
      env.supplyVoltagePu = Math.min(env.supplyVoltagePu, 1 - 0.5 * inst.level);
    },
    causes: ['supply'],
  },
  {
    id: 'over-voltage', title: 'Over-voltage', group: 'power', scope: 'line',
    summary: 'The mains runs high, so the drives’ DC voltage rises and they may trip.',
    develops: 'seconds to hours', adjustable: true, severityLabel: 'Supply', severityUnit: '% of nominal', severityMin: 100, severityMax: 135, severityDefault: 128,
    progressive: false,
    // Stops: UR above 264.5 VAC (≈ 115 %), ABB above +26 % (physics core). The default stops both.
    env: (inst, _r, env) => {
      env.supplyVoltagePu = Math.max(env.supplyVoltagePu, 1 + 0.35 * inst.level);
    },
    causes: ['supply'],
  },
  {
    id: 'phase-loss', title: 'Phase loss', group: 'power', scope: 'line', models: ['irb6700'],
    summary: 'A fuse blows and one of the three mains phases is missing.',
    develops: 'sudden', adjustable: false, progressive: false, appliesTo: threePhase,
    env: (_inst, _r, env) => {
      env.phaseLoss = true;
    },
    causes: ['phase'],
  },
  {
    id: 'phase-unbalance', title: 'Phase unbalance', group: 'power', scope: 'line', models: ['irb6700'],
    summary: 'The three phases carry unequal voltages, so motors and rectifiers run hotter.',
    develops: 'continuous', adjustable: true, severityLabel: 'Unbalance', severityUnit: '%', severityMin: 0, severityMax: 6, severityDefault: 3,
    progressive: false, appliesTo: threePhase,
    env: (inst, _r, env) => {
      env.phaseUnbalancePct = Math.max(env.phaseUnbalancePct, 6 * inst.level);
    },
    stopReasons: ['motor_overtemperature'], causes: ['phase'],
  },
  {
    id: 'power-cut', title: 'Power cut', group: 'power', scope: 'plant',
    summary: 'The supply drops out completely, then comes back after the set time.',
    develops: 'sudden', adjustable: true, severityLabel: 'Outage', severityUnit: 'min', severityMin: 1, severityMax: 240, severityDefault: 15,
    progressive: false,
    env: (_inst, _r, env) => {
      env.powerOn = false;
    },
    durationH: (inst) => (1 + 239 * inst.level) / 60,
    causes: ['power'],
  },

  /* ── Environment ───────────────────────────────────────────────────── */
  {
    id: 'hot-room', title: 'Hot room', group: 'environment', scope: 'plant',
    summary: 'Air handling fails on a hot day and the hall heats up.',
    develops: 'hours', adjustable: true, severityLabel: 'Room temperature', severityUnit: '°C', severityMin: 23, severityMax: 55, severityDefault: 42,
    progressive: false,
    env: (inst, _r, env) => {
      env.ambientC = 23 + 32 * inst.level;
    },
    stopReasons: ['ambient_out_of_range', 'drive_overtemperature', 'motor_overtemperature'], causes: ['hot'],
  },
  {
    id: 'cold-start', title: 'Cold start', group: 'environment', scope: 'plant',
    summary: 'The hall is unheated over the weekend; oil and grease are stiff at start.',
    develops: 'first 0.5 to 2.5 hours', adjustable: true, severityLabel: 'Room temperature', severityUnit: '°C', severityMin: -10, severityMax: 20, severityDefault: -3,
    progressive: false, invert: true,
    // UR warns below 0 °C; the ABB warns below 5 °C and stops below −5 °C (physics core).
    env: (inst, _r, env) => {
      env.ambientC = 20 - 30 * inst.level;
    },
    stopReasons: ['ambient_out_of_range', 'overload', 'following_error'], causes: ['cold'],
  },
  {
    id: 'humidity-dust', title: 'Humidity and dust', group: 'environment', scope: 'plant',
    summary: 'Damp air and grinding or weld dust reach the robots; filters clog over weeks.',
    develops: 'days to weeks', adjustable: true, severityLabel: 'Exposure', severityUnit: '%', severityMin: 0, severityMax: 100, severityDefault: 60,
    progressive: false,
    env: (inst, _r, env) => {
      env.humidityPct = Math.max(env.humidityPct, 45 + 48 * inst.level);
      env.dust = Math.max(env.dust, 0.05 + 0.85 * inst.level);
    },
    // Filters clog with dust: cabinet cooling falls as `aux` grows (see ScenarioEngine).
    levers: (inst, _r, acc) => acc.mulCooling(-1, 1 - 0.75 * inst.aux),
    stopReasons: ['drive_overtemperature'], causes: ['humidity', 'cabinet'],
  },
  {
    id: 'floor-vibration', title: 'Floor vibration', group: 'environment', scope: 'plant',
    summary: 'The stamping press shakes the floor; robots nearest the press feel it most.',
    develops: 'continuous while the press runs', adjustable: true, severityLabel: 'At the press', severityUnit: 'mm/s', severityMin: 0, severityMax: 25, severityDefault: 12,
    progressive: false,
    env: (inst, robot, env) => {
      env.floorVibrationMmS += 25 * inst.level * pressAttenuation(robot);
    },
    stopReasons: ['following_error', 'collision'], causes: ['vibration'],
  },

  /* ── Operation ─────────────────────────────────────────────────────── */
  {
    id: 'payload-setting', title: 'Wrong payload setting', group: 'operation', scope: 'robot',
    summary: 'A new tool was fitted but the controller still has the old, lighter payload.',
    develops: 'immediate', adjustable: true, severityLabel: 'Setting too low by', severityUnit: '%', severityMin: 0, severityMax: 80, severityDefault: 45,
    progressive: false, defaultRobot: 'B3',
    levers: (inst, _r, acc) => {
      acc.payloadConfigFactor *= 1 - 0.8 * inst.level;
    },
    stopReasons: ['payload_mismatch', 'overload', 'following_error', 'collision'], causes: ['payload'],
  },
  {
    id: 'overload', title: 'Overload', group: 'operation', scope: 'robot',
    summary: 'Parts heavier than the rated payload are handled, so every joint works harder.',
    develops: 'immediate; wear builds over months', adjustable: true, severityLabel: 'Above rated payload', severityUnit: '%', severityMin: 0, severityMax: 60, severityDefault: 10,
    progressive: false, defaultRobot: 'B1',
    levers: (inst, robot, acc) => {
      const rated = robot.spec?.payloadKg ?? (robot.model === 'ur10e' ? 12.5 : 235);
      const target = rated * (1 + 0.6 * inst.level);
      acc.payloadExtraKg += Math.max(0, target - acc.nominalPayloadKg);
      acc.payloadConfigTracksActual = true;
    },
    stopReasons: ['overload', 'following_error', 'collision', 'motor_overtemperature'], causes: ['payload'],
  },
  {
    id: 'collision', title: 'Collision', group: 'operation', scope: 'robot',
    summary: 'The tool hits a fixture or a misplaced part.',
    develops: 'instant', adjustable: true, severityLabel: 'Impact', severityUnit: 'N·s', severityMin: 5, severityMax: 300, severityDefault: 120,
    progressive: false,
    // The UR10e trips from ≈ 30 N·s, the 1.3 t ABB with its gun from ≈ 80 N·s (physics core): 120 N·s stops both.
    start: (inst, robot) => robot.triggerCollision(5 + 295 * inst.level),
    stop: (_inst, robot) => {
      if (robot.state.mode === 'protective_stop' && robot.state.stopReason === 'collision') robot.reset();
    },
    causes: ['collision'],
  },
  {
    id: 'overtime-duty', title: 'Running above programmed speed', group: 'operation', scope: 'robot',
    summary: 'The speed override is pushed past 100 % and the robot never rests between cycles.',
    develops: 'hours of heat, months of extra wear', adjustable: true, severityLabel: 'Speed', severityUnit: '%', severityMin: 100, severityMax: 120, severityDefault: 115,
    progressive: false,
    levers: (inst, _r, acc) => {
      acc.speed *= 1 + 0.2 * inst.level;
    },
    stopReasons: ['motor_overtemperature', 'overload'], causes: ['cooling'],
  },
  {
    id: 'speed-reduction', title: 'Operator speed reduction', group: 'operation', scope: 'robot',
    summary: 'An operator turns the speed override down and forgets to turn it back.',
    develops: 'immediate', adjustable: true, severityLabel: 'Speed override', severityUnit: '%', severityMin: 10, severityMax: 100, severityDefault: 60,
    progressive: false, invert: true,
    levers: (inst, _r, acc) => {
      acc.speed *= 1 - 0.9 * inst.level;
    },
    causes: ['cycle'],
  },
];

export const CATALOG_BY_ID: ReadonlyMap<string, ScenarioSpec> = new Map(CATALOG.map((s) => [s.id, s]));

/** Severity in display units → normalised level 0…1. */
export function levelOf(spec: ScenarioSpec, severity: number): number {
  if (!spec.adjustable) return 1;
  const lo = spec.severityMin ?? 0;
  const hi = spec.severityMax ?? 100;
  if (hi <= lo) return 1;
  const x = clamp01((severity - lo) / (hi - lo));
  return spec.invert ? 1 - x : x;
}

/** Normalised level → severity in display units. */
export function severityOf(spec: ScenarioSpec, level: number): number {
  if (!spec.adjustable) return 1;
  const lo = spec.severityMin ?? 0;
  const hi = spec.severityMax ?? 100;
  const x = spec.invert ? 1 - level : level;
  return lo + (hi - lo) * clamp01(x);
}
