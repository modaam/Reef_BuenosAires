/**
 * Maker procedures per finding, with parts, labour, downtime and money.
 * Step contents follow the maker documents (UR e-Series Service Handbook; ABB IRB 6700 product
 * manual 3HAC044266-001; ABB IRC5 trouble shooting). No maker publishes labour times: every
 * `minutes` value below is our own estimate (listed in handoff/ops.md).
 */
import type { Procedure, ProcedureStep, RobotSim } from '../contract';
import {
  ABB_PARTS,
  COLLATERAL,
  EXPEDITE_FACTOR,
  FACILITY_CALLOUT,
  FACILITY_PARTS,
  LABOUR_RATE,
  OVERTIME_FACTOR,
  PRIORITY_FEE,
  UNPLANNED_WAIT_HOURS,
  UNPLANNED_WORK_FACTOR,
  UR_PARTS,
  abbGearboxPart,
  abbMotorPart,
  downtimeRate,
  plannedLostHours,
  urJointPart,
  type Part,
} from './costs';
import type { FindingRec } from './findings';
import { fixPhrase } from './text';
import type { FindingKind } from './util';
import { brandOf, jointLabel } from './util';

const S = (kind: ProcedureStep['kind'], title: string, detail: string, minutes: number): ProcedureStep => ({ kind, title, detail, minutes });

/** Kinds fixed by the plant's electricians or facility staff, not on the robot. */
export const FACILITY_KINDS: ReadonlySet<FindingKind> = new Set<FindingKind>(['supply', 'phase', 'power', 'hot', 'cold', 'humidity', 'vibration']);

interface Plan {
  title: string;
  source: string;
  steps: ProcedureStep[];
  parts: { part: Part; qty: number }[];
  crew: number;
  /** Extra wait before unplanned work can start (h). */
  wait: number;
  /** Collateral damage if run to failure. */
  collateral: number;
}

const UR_HANDBOOK = 'UR e-Series Service Handbook (SW 5.26): joint replacement §5.2, verification and calibration §5.2.10–5.2.15';
const ABB_MANUAL = 'ABB IRB 6700 product manual 3HAC044266-001';

function urJointSwap(robot: RobotSim, joint: number): Plan {
  const big = joint <= 1;
  const part = urJointPart(joint);
  return {
    title: `Replace the ${jointLabel(robot, joint).toLowerCase()} joint (${part.name.replace('Joint module, ', '')} joint module)`,
    source: UR_HANDBOOK,
    steps: [
      S('safety', 'Stop and lock out', 'Move the arm to a safe pose, shut down the control box and remove mains power.', 10),
      S('access', 'Open the joint', 'Remove the blue lid, clip on the ESD strap and unplug the power and bus wires without bending the board.', 15),
      S('replace', 'Remove the old joint', big ? 'Support the arm, open the clamp connection and lift the joint out.' : 'Support the arm, remove the countersunk screws first, then the rest, and take the joint out.', big ? 30 : 20),
      S('replace', 'Fit the new joint module', big ? 'Align the dots, fit a new flat ring and tighten the clamp in steps to 5.0 Nm with an equal gap both sides.' : 'Align the marks, fit a new flat ring and tighten new pre-coated screws in sequence to 3.0 Nm.', 35),
      S('verify', 'Verify the joint', 'Power on, answer the joint test pop-up, move each joint and press Valid.', 10),
      S('calibrate', 'Set the joint zero', 'Zero the new joint in Expert mode with a spirit level.', 20),
      S('calibrate', 'Dual robot calibration', 'Calibrate against a second UR10e with kit 185500; pass at mean error under 1 mm and 2 mrad.', 60),
      S('verify', 'Safety function test', 'Test the emergency stop, safeguard input and safety limits.', 15),
      S('restart', 'Test run and release', 'Run the program at reduced speed, then hand back to production.', 15),
    ],
    parts: [
      { part, qty: 1 },
      { part: UR_PARTS.sealingSet, qty: 1 },
    ],
    crew: big ? 2 : 1,
    wait: UNPLANNED_WAIT_HOURS.ur10e.joint,
    collateral: COLLATERAL.ur10e,
  };
}

function abbGearbox(robot: RobotSim, joint: number): Plan {
  const axis = joint + 1;
  const wrist = joint === 3 || joint === 4;
  const lift: Record<number, [string, number, string, number]> = {
    0: ['Remove the axis 1 motor (25 kg), then lift the arm system with frame and balancing device as one package (1,100 kg).', 150, 'Swap the axis 1 gearbox (92 kg), refit the arm and tighten the remaining screws to 300 Nm.', 180],
    1: ['Unload the balancing-device springs and lock them, remove the axis 2 motor (28 kg), then lift lower and upper arm together (510 kg).', 140, 'Swap the axis 2 gearbox (83 kg) and refit the arms.', 170],
    2: ['Remove the axis 3 motor (26 kg) and lift off the upper arm (360 kg).', 110, 'Swap the axis 3 gearbox (56 kg) and refit the upper arm.', 140],
    5: ['Remove the turning disc.', 30, 'Swap the axis 6 gearbox and refit the turning disc.', 90],
  };
  const [liftText, liftMin, swapText, swapMin] = wrist ? ['Sling the wrist unit (125 kg) to the crane and release it from the upper arm.', 60, 'Fit the new wrist unit and tighten.', 120] : lift[joint] ?? lift[2];
  return {
    title: wrist ? 'Replace the wrist unit' : `Replace the axis ${axis} gearbox`,
    source: `${ABB_MANUAL}: gearbox replacement and Axis Calibration`,
    steps: [
      S('safety', 'Lock out and secure', 'Switch off and lock the main switch; secure the arm before releasing brakes.', 20),
      S('access', 'Drain the gear oil', 'Open the oil plug carefully to release pressure and pump the oil out.', 40),
      S('access', 'Remove cabling and lift', liftText, liftMin),
      S('replace', wrist ? 'Swap the wrist unit' : 'Swap the gearbox', swapText, swapMin),
      S('adjust', 'Refill and leak test', 'Refit the plug with a new O-ring at 24 Nm, refill the oil and run the leak-down test (about 10 min).', 45),
      S('calibrate', 'Update revolution counters', 'Jog to the calibration position and update the counters on the FlexPendant.', 20),
      S('calibrate', 'Fine calibration', 'Run Axis Calibration with the calibration tool kit.', 60),
      S('restart', 'Test run and release', 'Run the program at reduced speed, then release to production.', 30),
    ],
    parts: [
      { part: abbGearboxPart(joint), qty: 1 },
      { part: ABB_PARTS.oil, qty: 1 },
      { part: ABB_PARTS.oRings, qty: 1 },
    ],
    crew: joint <= 2 ? 3 : 2,
    wait: UNPLANNED_WAIT_HOURS.irb6700.gearbox,
    collateral: COLLATERAL.irb6700 + 0.5 * abbMotorPart(joint).unitCost,
  };
}

function abbOilChange(joint: number): Plan {
  return {
    title: `Change the axis ${joint + 1} gear oil`,
    source: `${ABB_MANUAL}: gearbox oil change; ABB IRC5 trouble shooting: oil and grease stains`,
    steps: [
      S('safety', 'Lock out', 'Switch off and lock the main switch.', 15),
      S('access', 'Drain the old oil', 'Open the plug carefully to release pressure, open the vent and pump the oil out.', 35),
      S('replace', 'Replace the motor seal', 'If oil shows in the motor sight glass, replace the seal between gearbox and motor.', 45),
      S('adjust', 'Refill and check the level', 'Refit the plug with a new O-ring at 24 Nm and refill with the correct oil.', 30),
      S('verify', 'Leak-down test', 'Pressurise and wait about 10 minutes; no drop allowed.', 15),
      S('restart', 'Add cooling periods and restart', 'Add short cooling periods to the cycle and run a test.', 20),
    ],
    parts: [
      { part: ABB_PARTS.oil, qty: 1 },
      { part: ABB_PARTS.oRings, qty: 1 },
    ],
    crew: 1,
    wait: UNPLANNED_WAIT_HOURS.irb6700.small,
    collateral: 0.3 * abbGearboxPart(joint).unitCost, // dry running damages the gear
  };
}

function abbMotor(joint: number): Plan {
  return {
    title: `Replace the axis ${joint + 1} motor`,
    source: `${ABB_MANUAL}: motor replacement and Axis Calibration`,
    steps: [
      S('safety', 'Prepare and lock out', 'Choose reference or fine calibration, jog to the calibration position, then switch off and lock out.', 20),
      S('access', 'Drain oil and secure the arm', 'Drain the gearbox oil and fit the lock screw before releasing the brake.', 40),
      S('replace', 'Remove the motor', 'Release the brake with 24 V DC, fit the guide pins and lift the motor out with the lifting tool.', 50),
      S('replace', 'Fit the new motor', 'Fit a new greased O-ring, mesh the pinion with the rotation tool and tighten.', 60),
      S('adjust', 'Refill and leak test', 'Refill the gear oil and run the leak-down test.', 35),
      S('calibrate', 'Update revolution counters', 'Update the counters on the FlexPendant.', 20),
      S('calibrate', 'Fine calibration', 'Run Axis Calibration for this axis.', 45),
      S('restart', 'Test run and release', 'Run at reduced speed, then release to production.', 20),
    ],
    parts: [
      { part: abbMotorPart(joint), qty: 1 },
      { part: ABB_PARTS.oil, qty: 1 },
      { part: ABB_PARTS.oRings, qty: 1 },
    ],
    crew: 2,
    wait: UNPLANNED_WAIT_HOURS.irb6700.motor,
    collateral: COLLATERAL.irb6700,
  };
}

function planFor(rec: FindingRec): Plan {
  const robot = rec.robot;
  const ur = brandOf(robot) === 'ur';
  const j = Math.max(0, rec.f.joint);
  const urWait = UNPLANNED_WAIT_HOURS.ur10e.small;
  const abbWait = UNPLANNED_WAIT_HOURS.irb6700.small;
  const small = (title: string, source: string, steps: ProcedureStep[], parts: { part: Part; qty: number }[] = [], crew = 1, collateral = 0): Plan => ({
    title,
    source,
    steps,
    parts,
    crew,
    wait: ur ? urWait : abbWait,
    collateral,
  });
  const fix = fixPhrase(rec.kind, rec.subtype, robot, rec.f.joint);

  switch (rec.kind) {
    case 'gearbox':
      if (ur) return urJointSwap(robot, j);
      return rec.subtype === 'lube' ? abbOilChange(j) : abbGearbox(robot, j);
    case 'bearing':
    case 'motor':
    case 'brake':
      return ur ? urJointSwap(robot, j) : abbMotor(j);
    case 'encoder':
      if (ur) return urJointSwap(robot, j);
      return small(fix, `${ABB_MANUAL}: measurement system; ABB IRC5 trouble shooting 38101 / 38103 / 38208`, [
        S('safety', 'Lock out', 'Switch off and lock the main switch.', 15),
        S('access', 'Check cables and connectors', 'Check the resolver cables, their screening and the measurement board connectors.', 30),
        S('replace', 'Replace the measurement board', 'Fit a new serial measurement board; if faults return, the motor with its resolver is next.', 40),
        S('calibrate', 'Update revolution counters', 'Update the counters on the FlexPendant.', 20),
        S('calibrate', 'Fine calibration', 'Run Axis Calibration for this axis.', 45),
        S('restart', 'Test run and release', 'Run at reduced speed, then release to production.', 20),
      ], [{ part: ABB_PARTS.smb, qty: 1 }], 1, COLLATERAL.irb6700 * 0.5);
    case 'cable':
      if (ur)
        return small(fix, 'UR e-Series Service Handbook §4.1 inspection plan (robot cable)', [
          S('safety', 'Stop and lock out', 'Shut down the control box and remove mains power.', 10),
          S('access', 'Inspect the cable run', 'Check the cable and both connectors for cuts, kinks and loose seating.', 20),
          S('replace', 'Replace the robot cable', 'Fit the new cable without tight loops and seat both connectors.', 30),
          S('verify', 'Check grounding', 'Check the protective earth is below 1 Ω.', 10),
          S('restart', 'Test run and release', 'Run the program and watch for communication faults.', 15),
        ], [{ part: UR_PARTS.robotCable, qty: 1 }], 1, COLLATERAL.ur10e * 0.5);
      return small(fix, `${ABB_MANUAL}: cable harness inspection and replacement`, [
        S('safety', 'Lock out', 'Switch off and lock the main switch.', 15),
        S('access', 'Inspect axis 2 and 3 areas', 'Feel for chafing inside the protection tube; check brackets, straps and base connectors.', 30),
        S('replace', 'Replace the cable harness', 'Route the new harness without tight loops and fasten the straps.', 240),
        S('verify', 'Check connections', 'Check every connector is seated and insulation is intact.', 20),
        S('calibrate', 'Update revolution counters', 'Update the counters on the FlexPendant.', 20),
        S('restart', 'Test run and release', 'Run through the full program at reduced speed.', 20),
      ], [{ part: ABB_PARTS.harness, qty: 1 }], 2, COLLATERAL.irb6700 * 0.5);
    case 'balancer': {
      const full = rec.f.stage === 'critical' || rec.f.stage === 'failed';
      return small(full ? 'Replace the balancing device' : 'Service the balancing device', `${ABB_MANUAL}: balancing device inspection, bearing lubrication and replacement`, [
        S('safety', 'Lock out and secure axis 2', 'Switch off, lock out and secure the lower arm.', 20),
        S('access', 'Inspect the balancing device', 'Listen for tapping from the springs; check the link-ear seals for leaks.', 20),
        S('replace', full ? 'Replace the balancing device' : 'Fit the service kit', full ? 'Unload and lock the springs with the distance tool and swap the device with a crane.' : 'Replace worn plain bearings and seals from the service kit.', full ? 150 : 60),
        S('adjust', 'Grease the bearings', 'Grease the spherical roller bearings with Tribol GR 100-0 PD until it shows at the lower hole.', 20),
        S('calibrate', 'Update revolution counters', 'Update the counters on the FlexPendant.', 20),
        S('restart', 'Test run and release', 'Watch the axis 2 current while lifting.', 20),
      ], [{ part: full ? ABB_PARTS.balancer : ABB_PARTS.balancerKit, qty: 1 }], 2, COLLATERAL.irb6700 * 0.4);
    }
    case 'mount':
      return small(fix, ur ? 'UR e-Series Service Handbook §4.1: mounting bolts (monthly, and after a heavy collision)' : `${ABB_MANUAL} and product specification: foundation`, [
        S('safety', 'Stop and lock out', 'Stop the robot and lock out the power.', 10),
        S('adjust', ur ? 'Re-torque the base bolts' : 'Re-torque the foundation bolts', ur ? 'Torque the base bolts to 20 Nm and check tool bolts and joint screws (4.0 / 3.0 Nm).' : 'Torque the M24 bolts and check base plate flatness within 0.3 mm.', 30),
        S('verify', 'Check the stand', ur ? 'Check the stand is stiff and free of vibration (at least 45 Hz).' : 'Check the foundation resonance is above 22 Hz.', 20),
        S('calibrate', 'Check accuracy', 'Run the key waypoints and correct if the error is above 1 mm.', 30),
        S('restart', 'Test run and release', 'Run the program and release.', 10),
      ], [{ part: ur ? UR_PARTS.baseBolts : ABB_PARTS.baseBolts, qty: 1 }], 1, ur ? COLLATERAL.ur10e * 0.5 : COLLATERAL.irb6700 * 0.5);
    case 'cabinet':
      return small(fix, ur ? 'UR e-Series Service Handbook §4.2.3–4.2.4: control box filters and cleaning' : 'ABB IRC5 trouble shooting: 37056 cooling fan, 34307 / 34306 drive temperature', [
        S('safety', 'Shut down', ur ? 'Shut down the control box.' : 'Switch off and lock the cabinet main switch.', 5),
        S('replace', 'Replace the filters', ur ? 'Pull off the outer frames and fit new filters on both sides.' : 'Replace the cabinet air filters.', 15),
        S('replace', 'Replace the fan', 'Fit a new fan and check it runs.', 25),
        S('access', 'Clean inside', ur ? 'Clean with an ESD vacuum cleaner; never compressed air.' : 'Vacuum dust from the drive cooling fins.', 15),
        S('restart', 'Restart and watch the temperature', 'Restart and check the cabinet temperature settles.', 15),
      ], ur ? [{ part: UR_PARTS.filters, qty: 1 }, { part: UR_PARTS.fan, qty: 1 }] : [{ part: ABB_PARTS.cabinetFilter, qty: 1 }, { part: ABB_PARTS.cabinetFan, qty: 1 }], 1, ur ? 0.3 * UR_PARTS.controlBox.unitCost : 1_500);
    case 'cooling':
      return small(fix, ur ? 'UR10e user manual: hot surfaces; UR error codes C261A4' : 'ABB IRC5 trouble shooting 20252: motor temperature high', [
        S('safety', 'Stop and let it cool', 'Stop the robot and let the motor cool before restarting.', ur ? 60 : 45),
        S('access', 'Clear the cooling', ur ? 'Remove dust and anything covering the joint housing.' : 'Clean the motor fins and check the motor fan runs.', 20),
        ...(ur ? [] : [S('replace', 'Replace the motor fan', 'Fit a new fan if it does not run.', 30)]),
        S('adjust', 'Cut the duty', 'Set the speed override back to 100 % and add short cooling pauses to the cycle.', 15),
        S('restart', 'Restart and watch the temperature', 'Run and check the winding stays near the twin.', 20),
      ], ur ? [] : [{ part: ABB_PARTS.motorFan, qty: 1 }], 1, ur ? 0.5 * urJointPart(j).unitCost : 0.5 * abbMotorPart(j).unitCost);
    case 'accuracy':
      return ur
        ? small(fix, 'UR e-Series Service Handbook §5.2.14 Dual Robot Calibration; Kinematic Calibration manual', [
            S('verify', 'Check after the knock', 'Check blue lids, mounting bolts, tool bolts and joint screws.', 20),
            S('calibrate', 'Dual robot calibration', 'Calibrate against a second UR10e; pass at mean error under 1 mm.', 60),
            S('verify', 'Check key waypoints', 'Touch up the key waypoints and run the program slowly.', 20),
            S('restart', 'Release', 'Release to production.', 10),
          ])
        : small(fix, `${ABB_MANUAL}: calibration after a collision`, [
            S('verify', 'Check stops and screws', 'Replace a deformed axis 1 stop pin and check attachment screws.', 20),
            S('calibrate', 'Update revolution counters', 'Update the counters on the FlexPendant.', 20),
            S('calibrate', 'Fine calibration', 'Run Axis Calibration on the affected axes.', 60),
            S('verify', 'Check the weld points', 'Run the program slowly and check the spots.', 20),
            S('restart', 'Release', 'Release to production.', 10),
          ], [{ part: ABB_PARTS.stopPin, qty: 1 }]);
    case 'payload':
      return rec.subtype === 'overload'
        ? small(fix, ur ? 'UR10e user manual: payload and centre of gravity' : 'ABB IRC5 trouble shooting 50055: joint load too high', [
            S('verify', 'Weigh the parts', 'Check the real part and tool weight against the rating.', 20),
            S('adjust', 'Change the handling', 'Split the load or move the job to a larger robot; lower acceleration until then.', 60),
            S('restart', 'Test run and release', 'Run and check the joint loads.', 10),
          ])
        : small(fix, ur ? 'UR error codes C162; UR Service Handbook: freedrive hold test' : 'ABB IRC5 trouble shooting 50055 / 50204: incorrect load data', [
            S('adjust', 'Measure the payload', 'Weigh tool and part, or run the payload estimation.', 15),
            S('adjust', 'Set payload and centre of gravity', 'Enter the correct mass and centre of gravity in the tool data.', 10),
            S('verify', 'Hold test', ur ? 'In freedrive, pull the arm horizontal and check it holds without support.' : 'Run the program slowly and check motion supervision stays quiet.', 10),
            S('restart', 'Release', 'Release to production.', 5),
          ]);
    case 'collision':
      return small(fix, ur ? 'UR Service Handbook §4.1: checks after a heavy collision' : `${ABB_MANUAL}: after a collision`, [
        S('safety', 'Secure the cell', 'Keep the robot stopped and enter the cell safely.', 5),
        S('verify', 'Inspect the arm', ur ? 'Check blue lids, mounting bolts, tool bolts and joint screws.' : 'Check the stop pin, tool, dress pack and attachment screws.', 20),
        S('verify', 'Clear the path', 'Remove the obstacle and check the program path.', 15),
        S('restart', 'Reset and restart', 'Acknowledge the stop and restart at reduced speed.', 5),
      ]);
    case 'cycle':
      return small(fix, ur ? 'UR10e user manual: speed slider and safety limits' : 'ABB IRC5 operating manual: speed override', [
        S('adjust', 'Check the speed override', 'Set the override back to 100 % and lock the setting.', 5),
        S('restart', 'Watch one cycle', 'Check the cycle time is back to plan.', 5),
      ]);
    case 'energy':
      return small(fix, 'Trend torque and energy at the same temperature and payload', [
        S('verify', 'Compare at equal conditions', 'Compare torque and energy with the twin at the same temperature and payload.', 30),
        S('adjust', 'Fix the root cause', 'Correct the setting or part found.', 30),
        S('restart', 'Check the energy', 'Run and check energy per cycle against the twin.', 10),
      ]);
    case 'supply':
    case 'phase':
    case 'power': {
      const steps: ProcedureStep[] =
        rec.kind === 'power'
          ? [
              S('verify', 'Find the cause', 'Check the main breaker, transformer and utility supply.', 20),
              S('adjust', 'Restore power', 'Close the breaker once the fault is cleared.', 15),
              S('restart', 'Restart controllers and robots', 'Wait for the controllers to boot, reset the stops and restart.', 15),
            ]
          : [
              S('safety', 'Warn production', 'Tell the line the supply will be worked on.', 5),
              S('verify', 'Measure the mains', 'Measure all phase voltages at the main supply and at the robot inputs.', 20),
              S('adjust', rec.kind === 'phase' ? 'Fix the phases' : 'Fix the supply', rec.kind === 'phase' ? 'Replace the blown fuse, check contactors and balance single-phase loads.' : 'Check transformer taps, fuses and contactors; separate large motor starts.', 60),
              S('restart', 'Restart the robots', 'Reset the stops and restart.', 10),
            ];
      return small(fix, ur ? 'UR10e user manual: 100–240 VAC input; UR error codes C740 / C192' : 'ABB IRC5 product specification (+10 / −15 %); trouble shooting 34401 / 34402 / 34251', steps, rec.kind === 'phase' ? [{ part: FACILITY_PARTS.fuses, qty: 1 }] : [], 1, 0);
    }
    case 'hot':
      return small(fix, 'Maker limits: UR10e 0–50 °C, IRB 6700 +5 to +50 °C, IRC5 0–45 °C', [
        S('verify', 'Check the air handling', 'Find the failed fan, filter or chiller.', 20),
        S('replace', 'Repair the air handling', 'Replace the failed part and restart the unit.', 120),
        S('restart', 'Cool down and restart', 'Wait for the room and controllers to cool, then reset the stops.', 30),
      ], [{ part: FACILITY_PARTS.hvacRepair, qty: 1 }], 1, 0);
    case 'cold':
      return small(fix, ur ? 'UR10e user manual: 0–50 °C' : `${ABB_MANUAL}: start-up below 10 °C (speed ramp over work cycles)`, [
        S('adjust', 'Heat the hall', 'Bring the room above 10 °C.', 30),
        S('restart', 'Run the warm-up program', ur ? 'Run slowly until joints reach working temperature.' : 'Ramp speed: v100 for 3 cycles, then v400, v600, v1000 for 5 cycles each.', 40),
      ], [], 1, 0);
    case 'humidity':
      return small(fix, 'IRC5 humidity class 3K3 (≤ 85 %), UR10e ≤ 90 %; UR Handbook §4.2.3 filters', [
        S('verify', 'Find the source', 'Find the source of damp air and dust.', 20),
        S('adjust', 'Dry the air', 'Run dehumidification; place drying bags in the controller cabinets.', 30),
        S('replace', 'Replace the filters', 'Replace cabinet and control box filters.', 25),
        S('restart', 'Check and release', 'Check humidity and cabinet temperatures are back in range.', 10),
      ], ur ? [{ part: UR_PARTS.filters, qty: 1 }] : [{ part: ABB_PARTS.cabinetFilter, qty: 4 }, { part: FACILITY_PARTS.dryingBags, qty: 4 }], 1, 0);
    case 'vibration':
      return small(fix, 'ABB IRB 6700 product specification: foundation ≥ 22 Hz; UR10e user manual: vibration-free mounting', [
        S('verify', 'Measure the floor', 'Measure vibration at each robot base while the press runs.', 30),
        S('adjust', 'Isolate the press', 'Fit or renew the press isolation mounts.', 240),
        S('calibrate', 'Check robot accuracy', 'Run the key points on the nearest robots.', 30),
      ], [{ part: FACILITY_PARTS.isolators, qty: 1 }], 2, 0);
  }
}

/** Build the full procedure with money for a finding. */
export function buildProcedure(rec: FindingRec): Procedure {
  const plan = planFor(rec);
  const minutes = plan.steps.reduce((a, s) => a + s.minutes, 0);
  const hours = minutes / 60;
  const facility = FACILITY_KINDS.has(rec.kind);
  const partsCost = plan.parts.reduce((a, p) => a + p.part.unitCost * p.qty, 0);
  const labourHours = hours * plan.crew;
  const labourCost = labourHours * LABOUR_RATE + (facility ? FACILITY_CALLOUT : 0);
  const rate = downtimeRate(rec.robot.lineId);
  // Hours the robot (or, for facility work, the line) is out of service; facility work is half done while running.
  const downtimeHours = facility ? hours * 0.5 : hours;
  // Planned work runs in a planned stop: production pays only the overrun and the restart.
  const downtimeCost = plannedLostHours(downtimeHours) * rate;
  const totalCost = Math.round(partsCost) + Math.round(labourCost) + Math.round(downtimeCost);
  // Run to failure: wait for diagnosis, technician and parts; slower unprepared work; expedited parts;
  // overtime and priority fee; collateral damage. 81 min mean restart time (Siemens 2024) for facility faults.
  const unplannedHours = (facility ? 1.35 : plan.wait) + hours * UNPLANNED_WORK_FACTOR;
  const runToFailureCost =
    partsCost * EXPEDITE_FACTOR + labourHours * UNPLANNED_WORK_FACTOR * LABOUR_RATE * OVERTIME_FACTOR + PRIORITY_FEE + plan.collateral + unplannedHours * rate;
  return {
    findingId: rec.f.id,
    title: plan.title,
    source: plan.source,
    steps: plan.steps,
    parts: plan.parts.map((p) => ({ name: p.part.name, qty: p.qty, unitCost: p.part.unitCost })),
    labourHours: round1(labourHours),
    crew: plan.crew,
    downtimeHours: round1(downtimeHours),
    partsCost: Math.round(partsCost),
    labourCost: Math.round(labourCost),
    downtimeCost: Math.round(downtimeCost),
    totalCost: Math.round(partsCost) + Math.round(labourCost) + Math.round(downtimeCost),
    runToFailureCost: Math.round(Math.max(runToFailureCost, totalCost * 1.2)),
  };
}

function round1(x: number): number {
  return Math.round(x * 10) / 10;
}

/** Total procedure duration in sim hours (work order clock). */
export function procedureHours(p: Procedure): number {
  return p.steps.reduce((a, s) => a + s.minutes, 0) / 60;
}

/** Whether the work happens on the robot (maintenance mode) or on the plant. */
export function isRobotWork(kind: FindingKind): boolean {
  return !FACILITY_KINDS.has(kind) && kind !== 'cycle' && kind !== 'energy';
}
