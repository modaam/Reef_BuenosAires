/**
 * Plant layout — single source of truth for where everything stands.
 *
 * OWNER: coordinator. The physics engineer may adjust `pick`, `place`, `approach`, `pedestalHeight`
 * and `plannedCycleS` of a cell if inverse kinematics shows a target is out of reach or awkward
 * (keep the intent, change as little as possible, and say so in handoff/core.md).
 * The scene must read every position from here and never hard-code one.
 *
 * World frame: Z up, metres, floor at z = 0, origin in the middle of the stage.
 *
 * FLEET STAGE (changed 2026-12-11): the 3D view is a showcase of the robot fleet, not a factory.
 * The robots stand in formation facing the viewer (the viewer looks from −Y towards +Y):
 * back row = four ABB IRB 6700 along X at y ≈ +3.4, front row = four UR10e on pedestals at y ≈ −3.
 * Each robot still runs its real work cycle (the targets below are relative to its base), because the
 * physics needs real motion; no conveyor, car body, pallet or fence is drawn. `lines` remain as the
 * logical grouping the robots belong to in the plant (for the dashboard), and `utilities` as data only.
 */
import type { CellDef, PlantLayout, Vec3 } from './contract';

const DEG = Math.PI / 180;

/* Line A — body shop: four ABB IRB 6700 spot-welding a car body on a skid. Flow along +X at y = +5. */
const A_Y = 0.6;
const A_SIDE = 2.8; // robot base centre to line centre
/* Line B — packaging: four UR10e on pedestals along a belt. Flow along +X at y = −5.6. */
const B_Y = -2.22;
const B_BELT_H = 0.82;
const B_PED = 0.72; // pedestal height

/** Weld spots on the body side facing a robot standing at (x, y ± A_SIDE). */
function weldSpots(stationX: number, side: 1 | -1): Vec3[] {
  // Body half-width ≈ 0.92 m. Spots along the sill, the B-pillar and the roof rail of that side.
  const y = A_Y + side * 0.95;
  return [
    [stationX - 0.9, y, 0.62],
    [stationX - 0.3, y, 0.62],
    [stationX + 0.35, y, 0.66],
    [stationX + 0.2, y - side * 0.05, 1.15],
    [stationX - 0.45, y - side * 0.12, 1.52],
    [stationX + 0.5, y - side * 0.12, 1.5],
  ];
}

function abbCell(id: string, n: number, stationX: number, side: 1 | -1): CellDef {
  const baseY = A_Y + side * A_SIDE;
  return {
    robotId: id,
    name: `ABB ${n}`,
    model: 'irb6700',
    lineId: 'A',
    base: { pos: [stationX, baseY, 0], yaw: side === 1 ? -90 * DEG : 90 * DEG }, // faces the line
    pedestalHeight: 0,
    task: 'spot-weld',
    payloadKg: 0,
    toolKg: 150, // servo spot-weld gun
    pick: [stationX, A_Y + side * 1.25, 1.75], // clear "ready" point above the body side
    place: weldSpots(stationX, side),
    // gun points at the body, tilted 30° down (physics core: with the 0.645 m gun a level approach cannot reach the sill spots; handoff/core.md)
    approach: [0, -side * Math.cos(30 * DEG), -Math.sin(30 * DEG)],
    plannedCycleS: 46,
  };
}

function urPalletCell(id: string, n: number, x: number): CellDef {
  // Robot between the belt (+Y side of it) and a pallet behind it (−Y).
  const base: Vec3 = [x, B_Y - 0.78, B_PED];
  const palletY = B_Y - 0.78 - 0.82;
  const top = 0.15 + 0.3; // pallet deck + first layer of boxes
  return {
    robotId: id,
    name: `UR ${n}`,
    model: 'ur10e',
    lineId: 'B',
    base: { pos: base, yaw: 90 * DEG }, // faces the belt (+Y)
    pedestalHeight: B_PED,
    task: 'palletise',
    payloadKg: 8,
    toolKg: 1.6, // vacuum gripper
    pick: [x, B_Y, B_BELT_H + 0.3], // top of a 0.3 m box on the belt
    place: [
      [x - 0.3, palletY + 0.2, top],
      [x + 0.1, palletY + 0.2, top],
      [x - 0.3, palletY - 0.2, top],
      [x + 0.1, palletY - 0.2, top],
      [x - 0.3, palletY + 0.2, top + 0.3],
      [x + 0.1, palletY + 0.2, top + 0.3],
      [x - 0.3, palletY - 0.2, top + 0.3],
      [x + 0.1, palletY - 0.2, top + 0.3],
    ],
    approach: [0, 0, -1],
    plannedCycleS: 10, // physics core: loaded lift kept at ≤ 80 % of elbow peak torque for long-run margin; achieved 10.1 s (handoff/core.md)
  };
}

function urTendCell(id: string, n: number, x: number): CellDef {
  // Robot between the belt and a small machine / test fixture behind it.
  const base: Vec3 = [x, B_Y - 0.74, B_PED];
  const fixtureY = B_Y - 0.74 - 0.78;
  return {
    robotId: id,
    name: `UR ${n}`,
    model: 'ur10e',
    lineId: 'B',
    base: { pos: base, yaw: 90 * DEG },
    pedestalHeight: B_PED,
    task: 'machine-tend',
    payloadKg: 4,
    toolKg: 1.9, // two-finger gripper
    pick: [x - 0.12, B_Y, B_BELT_H + 0.12],
    place: [
      [x - 0.2, fixtureY, 0.98],
      [x + 0.2, fixtureY, 0.98],
    ],
    approach: [0, 0, -1],
    plannedCycleS: 12,
  };
}

const cells: CellDef[] = [
  // Back row: all four ABBs stand on the +Y side of their work area and face −Y (towards the viewer).
  abbCell('A1', 1, -7.5, 1),
  abbCell('A2', 2, -2.5, 1),
  abbCell('A3', 3, 2.5, 1),
  abbCell('A4', 4, 7.5, 1),
  // Front row: four UR10e on pedestals.
  urPalletCell('B1', 1, -5.0),
  urTendCell('B2', 2, -1.67),
  urTendCell('B3', 3, 1.67),
  urPalletCell('B4', 4, 5.0),
];

export const LAYOUT: PlantLayout = {
  name: 'Plant 1',
  currency: 'EUR',
  pricePerKWh: 0.2058, // Germany, industrial, H1 2026 (Eurostat)
  hall: [40, 24, 9],
  lines: [
    {
      id: 'A',
      name: 'Line A · Body shop',
      product: 'Car bodies',
      conveyor: { from: [-14, A_Y, 0], to: [8, A_Y, 0], width: 1.5, height: 0.35, speed: 0.35 },
      plannedUnitsPerHour: 60,
    },
    {
      id: 'B',
      name: 'Line B · Packaging',
      product: 'Cartons',
      conveyor: { from: [-12, B_Y, 0], to: [9, B_Y, 0], width: 0.6, height: B_BELT_H, speed: 0.25 },
      plannedUnitsPerHour: 720,
    },
  ],
  cells,
  utilities: [
    { id: 'TX1', kind: 'transformer', name: 'Main supply', pos: [-17.2, 0, 0], yaw: 90 * DEG, size: [2.4, 1.4, 2.2] },
    { id: 'HVAC1', kind: 'hvac', name: 'Air handling 1', pos: [-8, 11.2, 5.2], yaw: 0, size: [3.2, 1.2, 1.4] },
    { id: 'HVAC2', kind: 'hvac', name: 'Air handling 2', pos: [6, 11.2, 5.2], yaw: 0, size: [3.2, 1.2, 1.4] },
    { id: 'PRESS1', kind: 'press', name: 'Stamping press', pos: [12.5, 6.2, 0], yaw: 0, size: [3.4, 2.6, 5.2] },
    { id: 'COMP1', kind: 'compressor', name: 'Compressor', pos: [-17.2, -7.5, 0], yaw: 90 * DEG, size: [1.8, 1.0, 1.5] },
    // Robot controllers: IRC5 cabinets behind each ABB, UR control boxes on the pedestals' side.
    { id: 'CAB-A1', kind: 'controller-cabinet', name: 'IRC5 · A1', robotId: 'A1', pos: [-9.4, 9.7, 0], yaw: 0, size: [0.97, 0.725, 1.0] },
    { id: 'CAB-A2', kind: 'controller-cabinet', name: 'IRC5 · A2', robotId: 'A2', pos: [-9.4, 0.3, 0], yaw: 0, size: [0.97, 0.725, 1.0] },
    { id: 'CAB-A3', kind: 'controller-cabinet', name: 'IRC5 · A3', robotId: 'A3', pos: [-3.6, 9.7, 0], yaw: 0, size: [0.97, 0.725, 1.0] },
    { id: 'CAB-A4', kind: 'controller-cabinet', name: 'IRC5 · A4', robotId: 'A4', pos: [-3.6, 0.3, 0], yaw: 0, size: [0.97, 0.725, 1.0] },
    { id: 'BOX-B1', kind: 'control-box', name: 'Control box · B1', robotId: 'B1', pos: [-8.3, -6.4, 0], yaw: 0, size: [0.46, 0.25, 0.43] },
    { id: 'BOX-B2', kind: 'control-box', name: 'Control box · B2', robotId: 'B2', pos: [-4.5, -6.35, 0], yaw: 0, size: [0.46, 0.25, 0.43] },
    { id: 'BOX-B3', kind: 'control-box', name: 'Control box · B3', robotId: 'B3', pos: [-0.7, -6.35, 0], yaw: 0, size: [0.46, 0.25, 0.43] },
    { id: 'BOX-B4', kind: 'control-box', name: 'Control box · B4', robotId: 'B4', pos: [3.1, -6.4, 0], yaw: 0, size: [0.46, 0.25, 0.43] },
  ],
  environment: {
    ambientC: 23,
    humidityPct: 45,
    dust: 0.05,
    floorVibrationMmS: 0.2,
    supplyVoltagePu: 1,
    phaseUnbalancePct: 0.4,
    phaseLoss: false,
    powerOn: true,
  },
};

export function cellOf(robotId: string): CellDef | undefined {
  return LAYOUT.cells.find((c) => c.robotId === robotId);
}
