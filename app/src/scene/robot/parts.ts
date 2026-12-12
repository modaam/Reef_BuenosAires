/**
 * Procedural joint internals, modelled in unit space: the joint axis is local +Z and lengths are in
 * units of the joint's measured housing radius. Each piece is scaled per joint (radial × R,
 * axial × R·f), so one geometry set per gear type serves every joint of every robot.
 *
 * Teeth, lobes, pins, balls, fins and magnets are real geometry (merged once, then shared).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { ComponentKind } from '../../sim/contract';
import type { Tone } from './look';

const TAU = Math.PI * 2;

/* ───────────────────────── geometry helpers ───────────────────────── */

const cache = new Map<string, THREE.BufferGeometry>();
function cached(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = cache.get(key);
  if (!g) {
    g = make();
    g.computeBoundingSphere();
    cache.set(key, g);
  }
  return g;
}

function clean(g: THREE.BufferGeometry): THREE.BufferGeometry {
  for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
  return g;
}

function merge(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const anyNonIndexed = list.some((g) => !g.index);
  const prepared = list.map((g) => clean(anyNonIndexed && g.index ? g.toNonIndexed() : g));
  const out = mergeGeometries(prepared, false);
  if (!out) throw new Error('merge failed');
  return out;
}

/** Cylinder along Z centred at z. */
function cylZ(r: number, h: number, seg = 48, z = 0, open = false, rTop = r): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(rTop, r, h, seg, 1, open);
  g.rotateX(Math.PI / 2);
  g.translate(0, 0, z);
  return g;
}

function annulus(rIn: number, rOut: number, z: number, up: boolean, seg = 48): THREE.BufferGeometry {
  const g = new THREE.RingGeometry(Math.max(rIn, 1e-4), rOut, seg, 1);
  if (!up) g.rotateX(Math.PI);
  g.translate(0, 0, z);
  return g;
}

function invert(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const idx = g.index!;
  for (let i = 0; i < idx.count; i += 3) {
    const a = idx.getX(i + 1);
    idx.setX(i + 1, idx.getX(i + 2));
    idx.setX(i + 2, a);
  }
  const n = g.getAttribute('normal');
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return g;
}

/** Thick ring (hollow cylinder) along Z with crisp edges. */
function tube(rIn: number, rOut: number, h: number, z = 0, seg = 48): THREE.BufferGeometry {
  const parts = [cylZ(rOut, h, seg, z, true)];
  if (rIn > 0.001) parts.push(invert(cylZ(rIn, h, seg, z, true)));
  parts.push(annulus(rIn, rOut, z + h / 2, true, seg), annulus(rIn, rOut, z - h / 2, false, seg));
  return merge(parts);
}

/** Small trapezoid prism (tooth / fin) along Z; local +Y is the radial direction. */
function prism(rootW: number, tipW: number, depth: number, h: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-rootW / 2, 0);
  s.lineTo(rootW / 2, 0);
  s.lineTo(tipW / 2, depth);
  s.lineTo(-tipW / 2, depth);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false });
  g.translate(0, 0, -h / 2);
  return g;
}

/** `count` copies of `g` around Z at radius r (local +Y of g points outward, or inward if `inward`). */
function ringOf(g: THREE.BufferGeometry, count: number, r: number, inward = false, z = 0, phase = 0): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [];
  const m = new THREE.Matrix4();
  const rot = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    const a = phase + (i / count) * TAU;
    const c = g.clone();
    // +Y → radial direction (angle a), optionally flipped inward
    rot.makeRotationZ(a - Math.PI / 2 + (inward ? Math.PI : 0));
    m.makeTranslation(r * Math.cos(a), r * Math.sin(a), z).multiply(rot);
    c.applyMatrix4(m);
    list.push(c);
  }
  return merge(list);
}

function boxAt(w: number, d: number, h: number, x: number, y: number, z: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, d, h);
  g.translate(x, y, z);
  return g;
}

function spheresOn(r: number, count: number, ringR: number, z = 0, ex = 1, ey = 1): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU;
    const s = new THREE.SphereGeometry(r, 14, 10);
    s.translate(ringR * ex * Math.cos(a), ringR * ey * Math.sin(a), z);
    list.push(s);
  }
  return merge(list);
}

/** Spur gear outline with trapezoid teeth, extruded along Z (centred), with a bore and optional holes. */
function spurGear(teeth: number, rRoot: number, rTip: number, h: number, bore: number, holes: { x: number; y: number; r: number }[] = []): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const p = TAU / teeth;
  const prof: [number, number][] = [
    [-0.5, rRoot],
    [-0.2, rRoot],
    [-0.09, rTip],
    [0.09, rTip],
    [0.2, rRoot],
  ];
  let first = true;
  for (let k = 0; k < teeth; k++) {
    for (const [f, r] of prof) {
      const a = (k + f) * p;
      const x = r * Math.cos(a);
      const y = r * Math.sin(a);
      if (first) {
        s.moveTo(x, y);
        first = false;
      } else s.lineTo(x, y);
    }
  }
  s.closePath();
  if (bore > 0) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, bore, 0, TAU, true);
    s.holes.push(hole);
  }
  for (const hd of holes) {
    const hole = new THREE.Path();
    hole.absarc(hd.x, hd.y, hd.r, 0, TAU, true);
    s.holes.push(hole);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 20 });
  g.translate(0, 0, -h / 2);
  return g;
}

/** Cycloid disc for N pins on a pin circle of radius R (pin radius rr, eccentricity e): N−1 lobes. */
function cycloidDisc(N: number, R: number, rr: number, e: number, h: number, holes: { x: number; y: number; r: number }[]): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const steps = N * 18;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * TAU;
    const psi = Math.atan2(Math.sin((1 - N) * t), R / (e * N) - Math.cos((1 - N) * t));
    const x = R * Math.cos(t) - rr * Math.cos(t + psi) - e * Math.cos(N * t);
    const y = -R * Math.sin(t) + rr * Math.sin(t + psi) + e * Math.sin(N * t);
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  for (const hd of holes) {
    const hole = new THREE.Path();
    hole.absarc(hd.x, hd.y, hd.r, 0, TAU, true);
    s.holes.push(hole);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 24 });
  g.translate(0, 0, -h / 2);
  return g;
}

/** Rounded square plate with a bore, extruded along Z (servo motor mounting flange). */
function squareFlange(side: number, corner: number, h: number, bore: number, boltR: number, boltHole: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const a = side / 2;
  s.moveTo(-a + corner, -a);
  s.lineTo(a - corner, -a);
  s.quadraticCurveTo(a, -a, a, -a + corner);
  s.lineTo(a, a - corner);
  s.quadraticCurveTo(a, a, a - corner, a);
  s.lineTo(-a + corner, a);
  s.quadraticCurveTo(-a, a, -a, a - corner);
  s.lineTo(-a, -a + corner);
  s.quadraticCurveTo(-a, -a, -a + corner, -a);
  const hole = new THREE.Path();
  hole.absarc(0, 0, bore, 0, TAU, true);
  s.holes.push(hole);
  for (let i = 0; i < 4; i++) {
    const ang = Math.PI / 4 + (i * Math.PI) / 2;
    const hp = new THREE.Path();
    hp.absarc(boltR * Math.cos(ang), boltR * Math.sin(ang), boltHole, 0, TAU, true);
    s.holes.push(hp);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 10 });
  g.translate(0, 0, -h / 2);
  return g;
}

/* ───────────────────────── the pieces ───────────────────────── */

export type GearKind = 'strain-wave' | 'rv';

export type PieceName =
  | 'brake-body'
  | 'brake-disc'
  | 'encoder'
  | 'stator'
  | 'rotor'
  | 'bearing'
  | 'wave-generator'
  | 'circular-spline'
  | 'flexspline'
  | 'crankset'
  | 'disc-a'
  | 'disc-b'
  | 'pin-ring'
  | 'flange';

export interface Angles {
  /** Motor-side angle (clamped visual speed), output angle (= joint), both in the joint frame. */
  motor: number;
  output: number;
}

export interface BuiltPiece {
  name: PieceName;
  kind: ComponentKind;
  group: THREE.Group;
  meshes: THREE.Mesh[];
  update(a: Angles): void;
}

type MatFor = (tone: Tone) => THREE.Material;

function mesh(g: THREE.BufferGeometry, m: THREE.Material, edges = true): THREE.Mesh {
  const o = new THREE.Mesh(g, m);
  o.castShadow = true;
  o.receiveShadow = true;
  o.userData.edges = edges;
  return o;
}

/** Which component kind each piece belongs to. */
export const PIECE_KIND: Record<PieceName, ComponentKind> = {
  'brake-body': 'brake',
  'brake-disc': 'brake',
  encoder: 'encoder',
  stator: 'motor',
  rotor: 'motor',
  bearing: 'bearing',
  'wave-generator': 'gearbox',
  'circular-spline': 'gearbox',
  flexspline: 'gearbox',
  crankset: 'gearbox',
  'disc-a': 'gearbox',
  'disc-b': 'gearbox',
  'pin-ring': 'gearbox',
  flange: 'gearbox',
};

/** Outer radius (unit) of each piece, for picking and framing. */
export const PIECE_RADIUS: Record<PieceName, number> = {
  'brake-body': 0.52,
  'brake-disc': 0.47,
  encoder: 0.5,
  stator: 0.7,
  rotor: 0.4,
  bearing: 0.42,
  'wave-generator': 0.56,
  'circular-spline': 0.88,
  flexspline: 0.64,
  crankset: 0.66,
  'disc-a': 0.74,
  'disc-b': 0.74,
  'pin-ring': 0.9,
  flange: 0.7,
};

/* RV numbers (unit space) */
const RV_PINS = 24;
const RV_PIN_CIRCLE = 0.72;
const RV_PIN_R = 0.045;
const RV_ECC = (0.72 * RV_PIN_CIRCLE) / RV_PINS;
const RV_CRANK_R = 0.4;
const RV_CRANKS = 2;
/* Strain-wave numbers */
const SW_CS_TEETH = 102;
const SW_FS_TEETH = 100;

export function buildPiece(name: PieceName, gear: GearKind, matFor: MatFor): BuiltPiece {
  const group = new THREE.Group();
  group.name = name;
  const meshes: THREE.Mesh[] = [];
  const add = (parent: THREE.Object3D, g: THREE.BufferGeometry, tone: Tone, edges = true) => {
    const m = mesh(g, matFor(tone), edges);
    m.userData.tone = tone;
    parent.add(m);
    meshes.push(m);
    return m;
  };
  let update: (a: Angles) => void = () => {};

  switch (name) {
    case 'brake-body': {
      // Electromagnet body with the copper coil facing the friction disc, armature plate in front.
      add(group, cached('brake-body', () => tube(0.15, 0.52, 0.16, -0.03)), 'dark');
      add(group, cached('brake-coil', () => tube(0.27, 0.4, 0.03, 0.06)), 'copper');
      add(group, cached('brake-armature', () => tube(0.16, 0.5, 0.035, 0.085)), 'steel');
      add(group, cached('brake-bolts', () => ringOf(cylZ(0.035, 0.03, 12, 0, false), 4, 0.455, false, -0.12, Math.PI / 4)), 'steel', false);
      break;
    }
    case 'brake-disc': {
      const spin = new THREE.Group();
      group.add(spin);
      add(spin, cached('brake-lining', () => tube(0.17, 0.47, 0.045)), 'black');
      add(spin, cached('brake-hub', () => tube(0.09, 0.17, 0.07)), 'steel');
      add(spin, cached('brake-hub-teeth', () => ringOf(prism(0.035, 0.025, 0.03, 0.07), 14, 0.165, true)), 'steel', false);
      update = (a) => (spin.rotation.z = a.motor);
      break;
    }
    case 'encoder': {
      const spin = new THREE.Group();
      group.add(spin);
      add(spin, cached('enc-disc', () => tube(0.11, 0.42, 0.014, 0.01)), 'glass');
      add(spin, cached('enc-hub', () => tube(0.09, 0.14, 0.06, 0.0)), 'alu');
      add(
        spin,
        cached('enc-lines', () =>
          merge([ringOf(new THREE.BoxGeometry(0.007, 0.1, 0.004), 96, 0.35, false, 0.018), ringOf(new THREE.BoxGeometry(0.012, 0.05, 0.004), 24, 0.22, false, 0.018), ringOf(new THREE.BoxGeometry(0.02, 0.03, 0.004), 1, 0.285, false, 0.018)]),
        ),
        'chip',
        false,
      );
      // Read head: board behind the disc, sensor block reaching over the rim, chip and connector.
      add(group, cached('enc-board', () => boxAt(0.34, 0.2, 0.022, 0, 0.47, -0.035)), 'pcb');
      add(group, cached('enc-head', () => boxAt(0.12, 0.13, 0.07, 0, 0.4, 0.005)), 'dark');
      add(group, cached('enc-chip', () => merge([boxAt(0.08, 0.07, 0.014, -0.08, 0.5, -0.018), boxAt(0.05, 0.04, 0.012, 0.09, 0.52, -0.018)])), 'chip', false);
      add(group, cached('enc-conn', () => boxAt(0.1, 0.05, 0.04, 0.0, 0.57, -0.05)), 'white', false);
      update = (a) => (spin.rotation.z = a.motor);
      break;
    }
    case 'stator': {
      // Servo motor housing: can + front flange + stator bore and copper end turns visible inside.
      if (gear === 'rv') {
        add(group, cached('stator-can-abb', () => tube(0.44, 0.62, 0.84, -0.03)), 'white');
        add(group, cached('stator-fins', () => ringOf(prism(0.05, 0.035, 0.085, 0.66), 28, 0.615, false, -0.05)), 'white', false);
        add(group, cached('stator-flange-sq', () => squareFlange(1.34, 0.16, 0.07, 0.44, 0.56, 0.055)), 'alu');
        add(group, cached('stator-conn', () => merge([boxAt(0.3, 0.2, 0.26, 0, 0.7, -0.2), cylZ(0.07, 0.12, 20, -0.39).translate(0, 0.73, 0)])), 'dark');
      } else {
        add(group, cached('stator-can-ur', () => tube(0.44, 0.64, 0.84, -0.03)), 'alu');
        add(group, cached('stator-grooves', () => merge([tube(0.6, 0.645, 0.02, -0.25), tube(0.6, 0.645, 0.02, 0.0), tube(0.6, 0.645, 0.02, 0.25)])), 'dark', false);
        add(group, cached('stator-flange-ur', () => tube(0.44, 0.68, 0.06, 0.42)), 'steel');
      }
      add(group, cached('stator-bore', () => tube(0.41, 0.445, 0.72, -0.03)), 'dark', false);
      add(group, cached('stator-endturns', () => merge([tube(0.42, 0.56, 0.07, -0.39), tube(0.42, 0.56, 0.07, 0.33)])), 'copper', false);
      break;
    }
    case 'rotor': {
      const spin = new THREE.Group();
      group.add(spin);
      add(spin, cached('rotor-core', () => tube(0.09, 0.355, 0.74)), 'dark');
      const tile = new THREE.BoxGeometry(0.17, 0.045, 0.7);
      add(spin, cached('rotor-mag-n', () => ringOf(tile, 5, 0.375, false, 0, 0)), 'magnet', false);
      add(spin, cached('rotor-mag-s', () => ringOf(tile, 5, 0.375, false, 0, TAU / 10)), 'magnet2', false);
      add(spin, cached('rotor-shaft', () => merge([cylZ(0.09, 1.5, 24), cylZ(0.11, 0.06, 24, -0.4), cylZ(0.11, 0.06, 24, 0.4)])), 'steel');
      update = (a) => (spin.rotation.z = a.motor);
      break;
    }
    case 'bearing': {
      add(group, cached('brg-outer', () => merge([tube(0.33, 0.42, 0.2), tube(0.305, 0.33, 0.07, 0.065), tube(0.305, 0.33, 0.07, -0.065)])), 'steel');
      const inner = new THREE.Group();
      const cage = new THREE.Group();
      group.add(inner, cage);
      add(inner, cached('brg-inner', () => merge([tube(0.09, 0.2, 0.2), tube(0.2, 0.225, 0.07, 0.065), tube(0.2, 0.225, 0.07, -0.065)])), 'steel');
      add(cage, cached('brg-balls', () => spheresOn(0.064, 9, 0.265)), 'steel', false);
      add(cage, cached('brg-cage', () => merge([tube(0.235, 0.295, 0.02, 0.074), tube(0.235, 0.295, 0.02, -0.074)])), 'brass', false);
      update = (a) => {
        inner.rotation.z = a.motor;
        cage.rotation.z = a.motor * 0.4;
      };
      break;
    }
    case 'wave-generator': {
      // Elliptical cam with its thin flexible ball bearing.
      const spin = new THREE.Group();
      group.add(spin);
      const ell = (g: THREE.BufferGeometry) => g.scale(1, 0.9, 1);
      add(spin, cached('wg-cam', () => ell(tube(0.2, 0.5, 0.2))), 'steel');
      add(spin, cached('wg-hub', () => tube(0.09, 0.21, 0.3)), 'alu');
      add(spin, cached('wg-race', () => ell(tube(0.535, 0.56, 0.17).scale(1, 0.912 / 0.9, 1))), 'steel');
      add(spin, cached('wg-balls', () => spheresOn(0.03, 26, 0.515, 0, 1, 0.905)), 'steel', false);
      update = (a) => (spin.rotation.z = a.motor);
      break;
    }
    case 'circular-spline': {
      add(group, cached('cs-ring', () => tube(0.675, 0.88, 0.3)), 'steel');
      add(group, cached('cs-teeth', () => ringOf(prism(0.034, 0.014, 0.05, 0.3), SW_CS_TEETH, 0.676, true)), 'steel', false);
      add(group, cached('cs-bolts', () => ringOf(cylZ(0.032, 0.03, 12, 0), 12, 0.79, false, 0.16)), 'dark', false);
      break;
    }
    case 'flexspline': {
      // Thin-walled cup: open toothed rim towards −Z (wave generator side), diaphragm + hub at +Z (output).
      const spin = new THREE.Group();
      group.add(spin);
      add(spin, cached('fs-wall', () => tube(0.56, 0.585, 0.74)), 'steel');
      add(spin, cached('fs-diaphragm', () => merge([tube(0.2, 0.585, 0.03, 0.355), tube(0.09, 0.27, 0.12, 0.33)])), 'steel');
      add(spin, cached('fs-teeth', () => ringOf(prism(0.033, 0.013, 0.048, 0.26), SW_FS_TEETH, 0.582, false, -0.24)), 'steel', false);
      update = (a) => (spin.rotation.z = a.output);
      break;
    }
    case 'crankset': {
      // Output carrier holding two crankshafts (eccentric cams + input spur gears), with the motor pinion at the centre.
      const carrier = new THREE.Group();
      group.add(carrier);
      const cranks: THREE.Group[] = [];
      for (let i = 0; i < RV_CRANKS; i++) {
        const ang = (i / RV_CRANKS) * TAU;
        const holder = new THREE.Group();
        holder.position.set(RV_CRANK_R * Math.cos(ang), RV_CRANK_R * Math.sin(ang), 0);
        const crank = new THREE.Group();
        holder.add(crank);
        carrier.add(holder);
        cranks.push(crank);
        add(crank, cached('crank-shaft', () => merge([cylZ(0.055, 0.72, 20), cylZ(0.075, 0.06, 20, 0.33)])), 'steel');
        add(crank, cached('crank-cams', () => merge([cylZ(0.1, 0.1, 28, -0.01).translate(RV_ECC, 0, 0), cylZ(0.1, 0.1, 28, 0.11).translate(-RV_ECC, 0, 0)])), 'steel');
        add(crank, cached('crank-gear', () => spurGear(30, 0.2, 0.245, 0.08, 0.055).translate(0, 0, -0.32)), 'steel');
      }
      const pinion = new THREE.Group();
      group.add(pinion);
      add(pinion, cached('rv-pinion', () => merge([spurGear(14, 0.12, 0.165, 0.1, 0.0).translate(0, 0, -0.32), cylZ(0.07, 0.3, 20, -0.2)])), 'steel');
      update = (a) => {
        carrier.rotation.z = a.output;
        const crankAng = -a.motor * 0.45;
        for (const c of cranks) c.rotation.z = crankAng - a.output;
        pinion.rotation.z = a.motor;
      };
      break;
    }
    case 'disc-a':
    case 'disc-b': {
      const sign = name === 'disc-a' ? 1 : -1;
      const carrier = new THREE.Group();
      const disc = new THREE.Group();
      group.add(carrier);
      carrier.add(disc);
      const holes = [
        { x: 0, y: 0, r: 0.2 },
        ...Array.from({ length: RV_CRANKS }, (_, i) => ({ x: RV_CRANK_R * Math.cos((i / RV_CRANKS) * TAU), y: RV_CRANK_R * Math.sin((i / RV_CRANKS) * TAU), r: 0.112 })),
        ...Array.from({ length: RV_CRANKS }, (_, i) => ({ x: RV_CRANK_R * Math.cos(((i + 0.5) / RV_CRANKS) * TAU), y: RV_CRANK_R * Math.sin(((i + 0.5) / RV_CRANKS) * TAU), r: 0.085 })),
      ];
      add(disc, cached('rv-disc', () => cycloidDisc(RV_PINS, RV_PIN_CIRCLE, RV_PIN_R, RV_ECC, 0.1, holes)), 'steel');
      update = (a) => {
        carrier.rotation.z = a.output;
        const crankAng = -a.motor * 0.45 - a.output;
        disc.position.set(sign * RV_ECC * Math.cos(crankAng), sign * RV_ECC * Math.sin(crankAng), 0);
      };
      break;
    }
    case 'pin-ring': {
      add(group, cached('rv-case', () => tube(RV_PIN_CIRCLE + 0.015, 0.9, 0.34)), 'alu');
      add(group, cached('rv-pins', () => ringOf(cylZ(RV_PIN_R, 0.33, 14), RV_PINS, RV_PIN_CIRCLE, false, 0)), 'steel', false);
      add(group, cached('rv-case-bolts', () => ringOf(cylZ(0.03, 0.03, 12, 0), 12, 0.82, false, 0.18)), 'dark', false);
      break;
    }
    case 'flange': {
      const spin = new THREE.Group();
      group.add(spin);
      add(spin, cached('flange-disc', () => merge([tube(0.12, 0.7, 0.1, -0.01), tube(0.12, 0.26, 0.05, 0.055)])), 'alu');
      add(spin, cached('flange-bolts', () => ringOf(cylZ(0.04, 0.035, 6, 0), 8, 0.55, false, 0.055)), 'dark', false);
      update = (a) => (spin.rotation.z = a.output);
      break;
    }
  }
  return { name, kind: PIECE_KIND[name], group, meshes, update };
}

/* ───────────────────────── extras: cable, bolts ───────────────────────── */

/**
 * Cable harness from z = 0 to z = 1 along Z (stretched per frame; x, y in housing radii): two leads
 * with a gentle outward sag. The world-space curve stays nearly straight, so the stretch does not
 * distort the round cross-section.
 */
export function cableGeometry(): THREE.BufferGeometry {
  return cached('cable-harness', () => {
    const lead = (bulge: number, y: number, r: number) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        pts.push(new THREE.Vector3(bulge * Math.sin(Math.PI * t) ** 1.2, y, t));
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, r, 10, false);
    };
    return merge([lead(0.42, -0.03, 0.055), lead(0.3, 0.08, 0.04)]);
  });
}

export function cableConnectorGeometry(): THREE.BufferGeometry {
  return cached('cable-conn', () => merge([boxAt(0.16, 0.12, 0.14, 0, 0, 0), cylZ(0.05, 0.08, 16, 0.1)]));
}

/** Hex bolt with washer, unit head radius 1, standing on z = 0 (head up), shank below. */
export function boltGeometry(): THREE.BufferGeometry {
  return cached('bolt', () => merge([cylZ(1, 0.7, 6, 0.35 + 0.18), cylZ(1.35, 0.18, 24, 0.09), cylZ(0.55, 3.2, 16, -1.6)]));
}

/** Unit cylinder (radius 1, length 1 along Z) used for picking proxies. */
export function proxyCylinder(): THREE.BufferGeometry {
  return cached('proxy-cyl', () => cylZ(1, 1, 20));
}

/** Edges of a unit-space part geometry, cached. */
const edgeCache = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
export function partEdges(g: THREE.BufferGeometry): THREE.BufferGeometry {
  let e = edgeCache.get(g);
  if (!e) {
    e = new THREE.EdgesGeometry(g, 30);
    edgeCache.set(g, e);
  }
  return e;
}
