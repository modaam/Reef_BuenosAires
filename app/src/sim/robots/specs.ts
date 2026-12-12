/**
 * RobotSpec for the UI, built from the published data and the parameter file.
 * OWNER: physics engineer. Sources are in params.ts and handoff/core.md.
 */
import type { ComponentKind, JointSpec, RobotGeometry, RobotModelId, RobotSpec } from '../contract';
import { PHYSICS } from './params';
import ur10eGeometry from './ur10e.geometry.json';
import irb6700Geometry from './irb6700.geometry.json';

export const GEOMETRY: Record<RobotModelId, RobotGeometry> = {
  ur10e: ur10eGeometry as unknown as RobotGeometry,
  irb6700: irb6700Geometry as unknown as RobotGeometry,
};

const JOINT_COMPONENTS: ComponentKind[] = ['motor', 'gearbox', 'bearing', 'encoder', 'brake', 'cable'];

function components(model: RobotModelId, j: number): ComponentKind[] {
  const c = [...JOINT_COMPONENTS];
  if (j === 0) c.push('mount');
  if (j === 1 && model === 'irb6700') c.push('balancer');
  return c;
}

function joints(model: RobotModelId): JointSpec[] {
  const p = PHYSICS[model];
  const g = GEOMETRY[model];
  const ur = model === 'ur10e';
  const labels = ur ? ['Base', 'Shoulder', 'Elbow', 'Wrist 1', 'Wrist 2', 'Wrist 3'] : ['Axis 1', 'Axis 2', 'Axis 3', 'Axis 4', 'Axis 5', 'Axis 6'];
  return labels.map((label, index) => {
    const n = p.joints.ratio[index];
    const kt = p.joints.kt[index];
    return {
      index,
      label,
      tag: `J${index + 1}`,
      maxSpeed: g.jointLimits[index].maxSpeed,
      maxTorque: p.joints.torquePeak[index],
      ratedTorque: p.joints.torqueRated[index],
      gearType: p.joints.gear.type,
      gearRatio: n,
      ratedCurrent: +(p.joints.torqueRated[index] / (n * kt)).toFixed(2),
      peakCurrent: +(p.joints.torquePeak[index] / (n * kt)).toFixed(2),
      tempWarnC: p.limits.windingWarnC,
      tempStopC: p.limits.windingStopC,
      components: components(model, index),
    };
  });
}

export const SPECS: Record<RobotModelId, RobotSpec> = {
  ur10e: {
    model: 'ur10e',
    brand: 'Universal Robots',
    displayName: 'UR10e',
    controller: 'e-Series Control Box',
    payloadKg: 12.5, // [maker] datasheet (units from May 2021)
    reachM: 1.3, // [maker]
    massKg: 33.3, // [maker] datasheet Nov 2026 (collective sheet says 33.5)
    repeatabilityMm: 0.05, // [maker] ISO 9283
    supply: { phases: 1, nominalV: 230, tolPlusPct: 15, tolMinusPct: 61, frequencyHz: 50 }, // [maker] 90–264 VAC
    busNominalV: 48, // [maker]
    typicalPowerW: 350, // [maker] typical program (615 W maximum)
    ambientMinC: 0, // [maker]
    ambientMaxC: 50, // [maker]
    designLifeHours: 35000, // [catalogue] strain-wave L50 (UR publishes no figure; "35,000 h" unconfirmed)
    priceNew: 35736, // [third party] EUR list price, web shop 2026
    joints: joints('ur10e'),
  },
  irb6700: {
    model: 'irb6700',
    brand: 'ABB',
    displayName: 'IRB 6700-235/2.65',
    controller: 'IRC5',
    payloadKg: 235, // [maker]
    reachM: 2.65, // [maker]
    massKg: 1300, // [maker]
    repeatabilityMm: 0.05, // [maker] RP
    supply: { phases: 3, nominalV: 400, tolPlusPct: 10, tolMinusPct: 15, frequencyHz: 50 }, // [maker] IRC5
    busNominalV: 540, // [derived] 1.35 × 400 V
    typicalPowerW: 2900, // [maker] ISO cube, max velocity (IRC5)
    ambientMinC: 5, // [maker]
    ambientMaxC: 50, // [maker]
    designLifeHours: 40000, // [maker] gearboxes / overhaul
    priceNew: 95000, // [stand-in] configured new robot with IRC5 and dress pack (ops costs.ts); ABB publishes no list price, dealer surplus listings EUR 13,900–15,900
    joints: joints('irb6700'),
  },
};
