/**
 * End-of-arm tools, modelled procedurally in the tool frame (`payload` link: +Z out of the flange):
 *  - spot-weld: C-type servo gun (≈150 kg class) for the ABB, with closing electrode and weld sparks;
 *  - palletise: four-cup vacuum gripper for the UR, carrying a 0.4 × 0.3 × 0.3 m carton;
 *  - machine-tend: two-finger gripper for the UR, carrying a small turned part.
 *
 * Carried parts and sparks are switched off on the fleet stage (SHOW_WORKPIECES).
 * Tool points (distance along tool +Z from the flange face): weld gun fixed electrode tip 0.645 m,
 * vacuum cup face 0.168 m, gripper fingertip centre 0.172 m.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { RobotState, TaskKind } from '../../sim/contract';
import { radialTexture, noRaycast } from './look';

/**
 * The fleet stage has no workpieces, so carried parts (carton, turned part) and weld sparks would
 * appear from nowhere. They are kept behind this switch, off.
 */
export const SHOW_WORKPIECES = false;

/** Material keys for tool meshes (resolved by the rig into per-robot shell materials). */
export type ToolFinish = 'tool_graphite' | 'tool_alu' | 'tool_steel' | 'tool_copper' | 'tool_rubber' | 'tool_kraft' | 'tool_tape' | 'tool_label' | 'tool_part';

export const TOOL_FINISH: Record<ToolFinish, { color: string; metalness: number; roughness: number; env: number }> = {
  tool_graphite: { color: '#4A4D53', metalness: 0.2, roughness: 0.5, env: 0.6 },
  tool_alu: { color: '#CDD0D3', metalness: 0.6, roughness: 0.32, env: 1 },
  tool_steel: { color: '#A9ADB2', metalness: 0.85, roughness: 0.3, env: 1 },
  tool_copper: { color: '#C07B4C', metalness: 0.75, roughness: 0.32, env: 1 },
  tool_rubber: { color: '#2B2C30', metalness: 0, roughness: 0.8, env: 0.3 },
  tool_kraft: { color: '#CDAE80', metalness: 0, roughness: 0.85, env: 0.3 },
  tool_tape: { color: '#D9C49A', metalness: 0, roughness: 0.45, env: 0.5 },
  tool_label: { color: '#F4F2EC', metalness: 0, roughness: 0.7, env: 0.3 },
  tool_part: { color: '#DADDE0', metalness: 0.7, roughness: 0.22, env: 1.1 },
};

export interface ToolMesh {
  mesh: THREE.Mesh;
  finish: ToolFinish;
}

export interface Tool {
  root: THREE.Group;
  meshes: ToolMesh[];
  update(dt: number, time: number, state: RobotState): void;
  dispose(): void;
}

const TAU = Math.PI * 2;

function cylZ(r: number, h: number, z: number, seg = 32, x = 0, y = 0, rTop = r): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(rTop, r, h, seg);
  g.rotateX(Math.PI / 2);
  g.translate(x, y, z);
  return g;
}
function box(w: number, d: number, h: number, x: number, y: number, z: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, d, h);
  g.translate(x, y, z);
  return g;
}
function merge(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const anyNonIndexed = list.some((g) => !g.index);
  const prepared = list.map((g) => {
    const x = anyNonIndexed && g.index ? g.toNonIndexed() : g;
    for (const n of Object.keys(x.attributes)) if (n !== 'position' && n !== 'normal') x.deleteAttribute(n);
    return x;
  });
  return mergeGeometries(prepared, false)!;
}
function tubeAlong(points: [number, number, number][], r: number, seg = 40): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return new THREE.TubeGeometry(curve, seg, r, 10, false);
}

/* Geometry caches (shared by every robot with the same tool). */
const geo = new Map<string, THREE.BufferGeometry>();
function g(key: string, make: () => THREE.BufferGeometry) {
  let x = geo.get(key);
  if (!x) {
    x = make();
    x.computeBoundingSphere();
    geo.set(key, x);
  }
  return x;
}

function addMesh(parent: THREE.Object3D, list: ToolMesh[], geometry: THREE.BufferGeometry, finish: ToolFinish, shadow = true) {
  const m = new THREE.Mesh(geometry);
  m.castShadow = shadow;
  m.receiveShadow = true;
  parent.add(m);
  list.push({ mesh: m, finish });
  return m;
}

/* ───────────────────── spot-weld gun ───────────────────── */

function cFrameGeometry(): THREE.BufferGeometry {
  // C-arm in the X–Z plane (opening towards +X), cast look with a small bevel, 0.05 m thick.
  const s = new THREE.Shape();
  s.moveTo(0.03, 0.1);
  s.lineTo(-0.2, 0.1);
  s.quadraticCurveTo(-0.31, 0.1, -0.31, 0.21);
  s.lineTo(-0.31, 0.7);
  s.quadraticCurveTo(-0.31, 0.81, -0.2, 0.81);
  s.lineTo(0.035, 0.81);
  s.lineTo(0.035, 0.73);
  s.lineTo(-0.17, 0.73);
  s.quadraticCurveTo(-0.235, 0.73, -0.235, 0.665);
  s.lineTo(-0.235, 0.245);
  s.quadraticCurveTo(-0.235, 0.18, -0.17, 0.18);
  s.lineTo(0.03, 0.18);
  s.closePath();
  const e = new THREE.ExtrudeGeometry(s, { depth: 0.044, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 12 });
  e.translate(0, 0, -0.022);
  e.rotateX(Math.PI / 2); // shape Y → tool Z, extrusion → tool −Y
  return e;
}

function buildWeldGun(meshes: ToolMesh[]) {
  const root = new THREE.Group();
  root.name = 'weld-gun';
  addMesh(root, meshes, g('wg-adapter', () => merge([cylZ(0.1, 0.026, 0.013, 40), cylZ(0.065, 0.02, 0.036, 32)])), 'tool_steel');
  addMesh(root, meshes, g('wg-body', () => merge([box(0.32, 0.22, 0.2, -0.06, 0, 0.145), box(0.3, 0.2, 0.012, -0.06, 0, 0.251)])), 'tool_graphite');
  addMesh(root, meshes, g('wg-ribs', () => merge([0, 1, 2, 3, 4].map((i) => box(0.008, 0.234, 0.16, -0.19 + i * 0.05, 0, 0.145)))), 'tool_graphite', false);
  addMesh(root, meshes, g('wg-cframe', cFrameGeometry), 'tool_alu');
  // servo actuator on the gun axis + its motor beside it
  addMesh(root, meshes, g('wg-actuator', () => merge([cylZ(0.062, 0.2, 0.355, 40), cylZ(0.07, 0.02, 0.265, 40), cylZ(0.05, 0.02, 0.465, 32)])), 'tool_graphite');
  addMesh(root, meshes, g('wg-motor', () => merge([cylZ(0.052, 0.17, 0.345, 32, -0.13, 0.0), box(0.1, 0.07, 0.06, -0.065, 0, 0.29)])), 'tool_graphite');
  addMesh(root, meshes, g('wg-motor-cap', () => cylZ(0.054, 0.02, 0.44, 32, -0.13, 0)), 'tool_alu');
  // fixed electrode on the lower jaw (points back at the moving one)
  addMesh(root, meshes, g('wg-fixed-arm', () => cylZ(0.022, 0.07, 0.69, 24)), 'tool_copper');
  addMesh(root, meshes, g('wg-fixed-tip', () => cylZ(0.016, 0.03, 0.66, 24, 0, 0, 0.009)), 'tool_copper');
  // moving electrode (animated along Z)
  const moving = new THREE.Group();
  root.add(moving);
  addMesh(moving, meshes, g('wg-mov-shank', () => cylZ(0.018, 0.12, 0.535, 24)), 'tool_copper');
  addMesh(moving, meshes, g('wg-mov-tip', () => cylZ(0.009, 0.03, 0.61, 24, 0, 0, 0.016)), 'tool_copper');
  // cable / water hose bundle from the flange to the transformer
  addMesh(root, meshes, g('wg-hose', () => merge([tubeAlong([[0.07, 0.08, 0.03], [0.16, 0.12, 0.08], [0.14, 0.13, 0.2], [0.06, 0.12, 0.25]], 0.018), tubeAlong([[0.06, -0.08, 0.03], [0.15, -0.12, 0.09], [0.13, -0.12, 0.21], [0.03, -0.12, 0.25]], 0.014)])), 'tool_rubber');

  // sparks: a hot core, a warm glow and short streaks flying out from the tips
  const tip = new THREE.Group();
  tip.position.set(0, 0, 0.645);
  root.add(tip);
  const glowMat = new THREE.SpriteMaterial({ map: radialTexture(), color: '#FFB547', transparent: true, depthWrite: false, toneMapped: false, opacity: 0 });
  const coreMat = new THREE.SpriteMaterial({ map: radialTexture(), color: '#FFF4D6', transparent: true, depthWrite: false, toneMapped: false, opacity: 0 });
  const glow = new THREE.Sprite(glowMat);
  const core = new THREE.Sprite(coreMat);
  glow.scale.setScalar(0.16);
  core.scale.setScalar(0.05);
  glow.raycast = noRaycast;
  core.raycast = noRaycast;
  glow.renderOrder = core.renderOrder = 5;
  tip.add(glow, core);
  const N = 36;
  const pos = new Float32Array(N * 6);
  const col = new Float32Array(N * 6);
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  sparkGeo.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  const sparkMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false });
  const sparks = new THREE.LineSegments(sparkGeo, sparkMat);
  sparks.frustumCulled = false;
  sparks.raycast = noRaycast;
  sparks.renderOrder = 5;
  tip.add(sparks);
  const P = new Float32Array(N * 3);
  const V = new Float32Array(N * 3);
  const life = new Float32Array(N);
  const age = new Float32Array(N).fill(1);
  let close = 0;
  let heat = 0;
  let spawnAcc = 0;
  const hot = new THREE.Color('#FFE7A8');
  const warm = new THREE.Color('#F08A2C');

  const update = (dt: number, time: number, state: RobotState) => {
    const welding = state.task.phase.startsWith('weld');
    close += ((welding ? 1 : 0) - close) * Math.min(1, dt * 14);
    moving.position.z = 0.033 * close;
    const firing = SHOW_WORKPIECES && welding && close > 0.85;
    heat += ((firing ? 1 : 0) - heat) * Math.min(1, dt * (firing ? 20 : 6));
    const flicker = 0.75 + 0.25 * Math.sin(time * 71) * Math.sin(time * 43);
    glowMat.opacity = 0.85 * heat * flicker;
    coreMat.opacity = heat * (0.85 + 0.15 * flicker);
    glow.scale.setScalar(0.13 + 0.05 * flicker * heat);
    glow.visible = core.visible = heat > 0.01;
    // particles
    if (firing) spawnAcc += dt * 160;
    let alive = 0;
    for (let i = 0; i < N; i++) {
      if (age[i] >= 1 && spawnAcc >= 1) {
        spawnAcc -= 1;
        age[i] = 0;
        life[i] = 0.12 + Math.random() * 0.22;
        const a = Math.random() * TAU;
        const sp = 1.6 + Math.random() * 2.6;
        const z = (Math.random() - 0.5) * 0.7;
        V[i * 3] = Math.cos(a) * sp;
        V[i * 3 + 1] = Math.sin(a) * sp;
        V[i * 3 + 2] = z * sp;
        P[i * 3] = P[i * 3 + 1] = P[i * 3 + 2] = 0;
      }
      const o = i * 6;
      if (age[i] < 1) {
        age[i] += dt / life[i];
        P[i * 3] += V[i * 3] * dt;
        P[i * 3 + 1] += V[i * 3 + 1] * dt;
        P[i * 3 + 2] += V[i * 3 + 2] * dt;
        const tail = 0.018;
        pos[o] = P[i * 3];
        pos[o + 1] = P[i * 3 + 1];
        pos[o + 2] = P[i * 3 + 2];
        pos[o + 3] = P[i * 3] - V[i * 3] * tail;
        pos[o + 4] = P[i * 3 + 1] - V[i * 3 + 1] * tail;
        pos[o + 5] = P[i * 3 + 2] - V[i * 3 + 2] * tail;
        const k = Math.max(0, 1 - age[i]);
        const r = warm.r + (hot.r - warm.r) * k;
        const gg = warm.g + (hot.g - warm.g) * k;
        const b = warm.b + (hot.b - warm.b) * k;
        col[o] = r;
        col[o + 1] = gg;
        col[o + 2] = b;
        col[o + 3] = r * 0.6;
        col[o + 4] = gg * 0.6;
        col[o + 5] = b * 0.6;
        alive++;
      } else {
        pos.fill(0, o, o + 6);
      }
    }
    spawnAcc = Math.min(spawnAcc, 4);
    sparks.visible = alive > 0;
    if (alive > 0) {
      sparkGeo.attributes.position.needsUpdate = true;
      sparkGeo.attributes.color.needsUpdate = true;
    }
  };
  const dispose = () => {
    glowMat.dispose();
    coreMat.dispose();
    sparkMat.dispose();
    sparkGeo.dispose();
  };
  return { root, update, dispose };
}

/* ───────────────────── vacuum gripper + carton ───────────────────── */

const CUP_FACE = 0.168;

function buildVacuum(meshes: ToolMesh[]) {
  const root = new THREE.Group();
  root.name = 'vacuum-gripper';
  addMesh(root, meshes, g('vg-adapter', () => merge([cylZ(0.0315, 0.012, 0.006, 40), cylZ(0.022, 0.05, 0.037, 32)])), 'tool_alu');
  addMesh(root, meshes, g('vg-frame', () => merge([box(0.34, 0.04, 0.03, 0, 0, 0.077), box(0.04, 0.25, 0.03, 0, 0, 0.077), box(0.27, 0.03, 0.022, 0, 0.085, 0.081), box(0.27, 0.03, 0.022, 0, -0.085, 0.081)])), 'tool_alu');
  addMesh(root, meshes, g('vg-caps', () => merge([box(0.006, 0.042, 0.032, 0.172, 0, 0.077), box(0.006, 0.042, 0.032, -0.172, 0, 0.077)])), 'tool_graphite', false);
  addMesh(root, meshes, g('vg-ejector', () => merge([box(0.08, 0.045, 0.04, 0.0, 0.045, 0.04), cylZ(0.012, 0.02, 0.03, 16, 0.05, 0.045)])), 'tool_graphite');
  const cups: THREE.BufferGeometry[] = [];
  const stems: THREE.BufferGeometry[] = [];
  for (const [x, y] of [
    [0.13, 0.085],
    [-0.13, 0.085],
    [0.13, -0.085],
    [-0.13, -0.085],
  ]) {
    stems.push(cylZ(0.008, 0.03, 0.106, 16, x, y), cylZ(0.012, 0.008, 0.096, 6, x, y));
    cups.push(cylZ(0.018, 0.011, 0.126, 24, x, y), cylZ(0.022, 0.009, 0.137, 24, x, y), cylZ(0.019, 0.009, 0.146, 24, x, y), cylZ(0.016, 0.018, CUP_FACE - 0.009, 28, x, y, 0.029));
  }
  addMesh(root, meshes, g('vg-stems', () => merge(stems)), 'tool_steel', false);
  addMesh(root, meshes, g('vg-cups', () => merge(cups)), 'tool_rubber');
  addMesh(root, meshes, g('vg-hose', () => merge([tubeAlong([[0.04, 0.045, 0.06], [0.09, 0.07, 0.075], [0.125, 0.085, 0.088]], 0.005, 16), tubeAlong([[-0.04, 0.045, 0.06], [-0.09, 0.07, 0.075], [-0.125, 0.085, 0.088]], 0.005, 16)])), 'tool_rubber', false);
  // carton
  const carton = new THREE.Group();
  carton.position.z = CUP_FACE + 0.15;
  root.add(carton);
  addMesh(carton, meshes, g('carton', () => box(0.4, 0.3, 0.3, 0, 0, 0)), 'tool_kraft');
  addMesh(carton, meshes, g('carton-tape', () => merge([box(0.404, 0.055, 0.002, 0, 0, -0.1505), box(0.404, 0.055, 0.002, 0, 0, 0.1505), box(0.002, 0.055, 0.07, 0.2015, 0, -0.115), box(0.002, 0.055, 0.07, -0.2015, 0, -0.115)])), 'tool_tape', false);
  addMesh(carton, meshes, g('carton-label', () => box(0.11, 0.002, 0.07, 0.09, -0.1505, 0.04)), 'tool_label', false);
  let show = 0;
  carton.visible = false;
  const update = (dt: number, _t: number, state: RobotState) => {
    show = SHOW_WORKPIECES && state.task.holding ? 1 : 0;
    carton.visible = show > 0.5;
  };
  return { root, update, dispose: () => {} };
}

/* ───────────────────── two-finger gripper + turned part ───────────────────── */

function buildGripper(meshes: ToolMesh[]) {
  const root = new THREE.Group();
  root.name = 'finger-gripper';
  addMesh(root, meshes, g('fg-coupling', () => cylZ(0.0375, 0.014, 0.007, 40)), 'tool_graphite');
  addMesh(root, meshes, g('fg-body', () => merge([box(0.072, 0.056, 0.09, 0, 0, 0.059), cylZ(0.03, 0.012, 0.02, 32)])), 'tool_graphite');
  addMesh(root, meshes, g('fg-plates', () => merge([box(0.086, 0.006, 0.084, 0, 0.031, 0.062), box(0.086, 0.006, 0.084, 0, -0.031, 0.062)])), 'tool_alu');
  addMesh(root, meshes, g('fg-rail', () => box(0.096, 0.03, 0.012, 0, 0, 0.11)), 'tool_alu');
  const fingers: THREE.Group[] = [];
  for (const side of [1, -1]) {
    const f = new THREE.Group();
    root.add(f);
    fingers.push(f);
    addMesh(f, meshes, g('fg-finger', () => merge([box(0.012, 0.026, 0.058, 0, 0, 0.141), box(0.016, 0.026, 0.012, 0.002, 0, 0.115)])), 'tool_alu');
    const pad = addMesh(f, meshes, g('fg-pad', () => box(0.006, 0.024, 0.036, -0.009, 0, 0.165)), 'tool_rubber', false);
    if (side < 0) f.scale.x = -1;
    void pad;
  }
  const part = new THREE.Group();
  part.position.z = 0.172;
  root.add(part);
  addMesh(part, meshes, g('turned-part', () => merge([cylZ(0.025, 0.04, -0.004, 40), cylZ(0.019, 0.016, 0.024, 40), cylZ(0.027, 0.006, -0.027, 40)])), 'tool_part');
  addMesh(part, meshes, g('turned-bore', () => cylZ(0.009, 0.002, 0.0325, 24)), 'tool_graphite', false);
  let gap = 0.085;
  const update = (dt: number, _t: number, state: RobotState) => {
    const target = SHOW_WORKPIECES && state.task.holding ? 0.05 : 0.085;
    gap += (target - gap) * Math.min(1, dt * 10);
    const x = gap / 2 + 0.006;
    fingers[0].position.x = x;
    fingers[1].position.x = -x;
    part.visible = SHOW_WORKPIECES && state.task.holding && gap < 0.062;
  };
  return { root, update, dispose: () => {} };
}

export function buildTool(task: TaskKind | string): Tool | null {
  const meshes: ToolMesh[] = [];
  let t: { root: THREE.Group; update: Tool['update']; dispose: () => void } | null = null;
  if (task === 'spot-weld') t = buildWeldGun(meshes);
  else if (task === 'palletise') t = buildVacuum(meshes);
  else if (task === 'machine-tend') t = buildGripper(meshes);
  if (!t) return null;
  return { ...t, meshes };
}
