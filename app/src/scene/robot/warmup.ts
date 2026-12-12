/**
 * Warm-up, so the first page with 3D, the first explode and the first twin / heat switch never stall:
 *  1. builds every procedural part geometry (both gear types) and their twin crease lines in idle time;
 *  2. once the robot meshes and the runtime are ready, draws one complete rig per model (solid, ghost,
 *     depth pre-pass, crease lines, every internal part, heat sleeves, markers) plus a lab ghost, in the
 *     standard studio light rig, into a tiny corner of the shared canvas. That compiles every shader
 *     program, uploads every buffer and lets the GPU driver build its pipelines.
 * The warm rigs stay alive (detached, never updated) so their programs stay cached.
 */
import * as THREE from 'three';
import type { RobotSim } from '../../sim/contract';
import { getEngine } from '../../app/runtime';
import type { SceneHost } from '../host';
import { makeFloor, makeLettering, makeLights, makeShadowCatcher } from '../studio';
import { getLoadedAssets } from './assets';
import { boltGeometry, buildPiece, cableConnectorGeometry, cableGeometry, partEdges, proxyCylinder, type GearKind, type PieceName } from './parts';
import { RobotRig } from './rig';

const PIECES: [PieceName, GearKind][] = [
  ['brake-body', 'strain-wave'],
  ['brake-disc', 'strain-wave'],
  ['encoder', 'strain-wave'],
  ['stator', 'strain-wave'],
  ['stator', 'rv'],
  ['rotor', 'strain-wave'],
  ['bearing', 'strain-wave'],
  ['wave-generator', 'strain-wave'],
  ['circular-spline', 'strain-wave'],
  ['flexspline', 'strain-wave'],
  ['crankset', 'rv'],
  ['disc-a', 'rv'],
  ['pin-ring', 'rv'],
  ['flange', 'strain-wave'],
];

type Deadline = { timeRemaining(): number };
function idle(cb: (d: Deadline) => void) {
  const w = window as unknown as { requestIdleCallback?: (f: (d: Deadline) => void, o?: object) => void };
  if (w.requestIdleCallback) w.requestIdleCallback(cb, { timeout: 120 });
  else setTimeout(() => cb({ timeRemaining: () => 8 }), 16);
}

let partsStarted = false;
let partsDone = false;
let rendered = false;
const keep: RobotRig[] = [];
const keepStudio: THREE.Object3D[] = [];

function buildParts() {
  partsStarted = true;
  const dummy = new THREE.MeshBasicMaterial();
  const queue = PIECES.slice();
  const step = (d: Deadline) => {
    do {
      const next = queue.shift()!;
      const p = buildPiece(next[0], next[1], () => dummy);
      for (const m of p.meshes) if (m.userData.edges) partEdges(m.geometry);
    } while (queue.length && d.timeRemaining() > 6);
    if (queue.length) return idle(step);
    cableGeometry();
    cableConnectorGeometry();
    boltGeometry();
    proxyCylinder();
    partsDone = true;
  };
  idle(step);
}

function pickRobots(): RobotSim[] | null {
  try {
    const robots = getEngine().robots;
    const ur = robots.find((r) => r.model === 'ur10e');
    const abb = robots.find((r) => r.model === 'irb6700');
    return ur && abb ? [ur, abb] : null;
  } catch {
    return null;
  }
}

/** Advance the warm-up; returns true once everything is warm. Called once per host frame. */
export function runWarmUp(host: SceneHost): boolean {
  if (rendered) return true;
  if (!partsStarted) buildParts();
  if (!partsDone || !getLoadedAssets('ur10e') || !getLoadedAssets('irb6700')) return false;
  const robots = pickRobots();
  if (!robots) return false;
  if (!keep.length) {
    for (const r of robots) keep.push(new RobotRig(r, host.envMap, { atOrigin: true }));
    keep.push(new RobotRig(robots[1], host.envMap, { atOrigin: true, ghost: true }));
  }
  if (!keep.every((r) => r.loaded)) return false;
  // one tiny draw of a full studio with every variant visible
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#F5F4EF');
  const plant = new THREE.Group();
  plant.rotation.x = -Math.PI / 2;
  scene.add(plant);
  const lights = makeLights(256);
  const floor = makeFloor();
  const catcher = makeShadowCatcher(8);
  const letters = makeLettering('A0', 'warm', host.renderer);
  scene.add(lights.group, floor.mesh, catcher, letters.mesh);
  for (const r of keep) {
    r.warmAll();
    plant.add(r.root);
  }
  const cam = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
  cam.position.set(4, 3, 4);
  cam.lookAt(0, 1, 0);
  scene.traverse((o) => (o.frustumCulled = false));
  const ctx = document.createElement('canvas').getContext('2d')!;
  ctx.canvas.width = ctx.canvas.height = 8;
  host.draw(scene, cam, 8, 8, ctx);
  for (const r of keep) plant.remove(r.root);
  // the studio materials stay alive (like the rigs) so their programs stay cached; only the shadow map goes
  lights.dispose();
  keepStudio.push(floor.mesh, catcher, letters.mesh);
  rendered = true;
  return true;
}
