/**
 * Robot mesh assets: loads every link GLB once per model, bakes the quantised meshes into plain
 * float geometry in the link frame (so every robot instance shares one geometry per primitive),
 * builds a BVH per geometry for cheap picking / occlusion rays, and measures how the parent and
 * child link meshes sit around each joint housing (used by the exploded view).
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { MeshBVH } from 'three-mesh-bvh';
import type { RobotGeometry, RobotModelId } from '../../sim/contract';
import urGeometry from '../../sim/robots/ur10e.geometry.json';
import abbGeometry from '../../sim/robots/irb6700.geometry.json';

export const MODEL_GEOMETRY: Record<RobotModelId, RobotGeometry> = {
  ur10e: urGeometry as unknown as RobotGeometry,
  irb6700: abbGeometry as unknown as RobotGeometry,
};

export interface LinkPrimitive {
  geometry: THREE.BufferGeometry;
  /** Material name from the geometry JSON. */
  material: string;
}

/** How the parent / child link meshes sit around a joint housing, measured along s·axis from the housing centre (m). */
export interface JointFit {
  /** +1 / −1: the child link lies on the +axis / −axis side of the parent. */
  s: 1 | -1;
  /** Furthest extent of the parent mesh towards the child (near the housing). */
  parentMax: number;
  /** Nearest extent of the child mesh towards the parent (near the housing). */
  childMin: number;
}

export interface ModelAssets {
  model: RobotModelId;
  geometry: RobotGeometry;
  /** Link name → baked primitives (link frame, metres, Z-up). */
  links: Map<string, LinkPrimitive[]>;
  fits: JointFit[];
}

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);

const cache = new Map<RobotModelId, Promise<ModelAssets>>();
const ready = new Map<RobotModelId, ModelAssets>();

/** Assets if already loaded (synchronous), else null. */
export function getLoadedAssets(model: RobotModelId): ModelAssets | null {
  return ready.get(model) ?? null;
}

export function loadModelAssets(model: RobotModelId): Promise<ModelAssets> {
  let p = cache.get(model);
  if (!p) {
    p = build(model).then((a) => {
      ready.set(model, a);
      scheduleEdges(a);
      return a;
    });
    p.catch((err) => {
      console.error(`[reef] robot meshes for ${model} failed to load`, err);
      cache.delete(model);
    });
    cache.set(model, p);
  }
  return p;
}

async function build(model: RobotModelId): Promise<ModelAssets> {
  const geometry = MODEL_GEOMETRY[model];
  const links = new Map<string, LinkPrimitive[]>();
  await Promise.all(
    geometry.links.map(async (link) => {
      const prims: LinkPrimitive[] = [];
      for (const m of link.meshes) {
        const gltf = await loader.loadAsync(m.url);
        gltf.scene.updateMatrixWorld(true);
        gltf.scene.traverse((o) => {
          const mesh = o as THREE.Mesh;
          if (!mesh.isMesh) return;
          const srcMat = mesh.material as THREE.Material;
          prims.push({ geometry: bake(mesh), material: m.material ?? srcMat.name });
          mesh.geometry.dispose();
        });
      }
      links.set(link.name, prims);
    }),
  );
  const fits = geometry.joints.map((_, j) => measureFit(geometry, links, j));
  return { model, geometry, links, fits };
}

/** Quantised GLB primitive → float geometry in the link frame, with a BVH. */
function bake(mesh: THREE.Mesh): THREE.BufferGeometry {
  const src = mesh.geometry;
  const g = new THREE.BufferGeometry();
  const toFloat = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => {
    const out = new Float32Array(a.count * 3);
    for (let i = 0; i < a.count; i++) {
      out[i * 3] = a.getX(i);
      out[i * 3 + 1] = a.getY(i);
      out[i * 3 + 2] = a.getZ(i);
    }
    return new THREE.BufferAttribute(out, 3);
  };
  g.setAttribute('position', toFloat(src.getAttribute('position')));
  const n = src.getAttribute('normal');
  if (n) g.setAttribute('normal', toFloat(n));
  if (src.index) g.setIndex(new THREE.BufferAttribute(src.index.array.slice(0), 1));
  g.applyMatrix4(mesh.matrixWorld);
  if (!n) g.computeVertexNormals();
  g.computeBoundingBox();
  g.computeBoundingSphere();
  g.boundsTree = new MeshBVH(g);
  return g;
}

const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();

function measureFit(geom: RobotGeometry, links: Map<string, LinkPrimitive[]>, j: number): JointFit {
  const J = geom.joints[j];
  const child = geom.links.find((l) => l.name === J.link)!;
  const parent = geom.links.find((l) => l.name === child.parent);
  const axis = new THREE.Vector3(...J.axis).normalize();
  const c = new THREE.Vector3(...J.center);
  const R = J.housingRadius;
  const axialWin = J.housingLength / 2 + 0.6 * R;
  _q.set(child.quat[1], child.quat[2], child.quat[3], child.quat[0]).invert();
  _p.set(...child.pos);

  const sample = (name: string | undefined, toChild: boolean): number[] => {
    const out: number[] = [];
    if (!name) return out;
    for (const prim of links.get(name) ?? []) {
      const pos = prim.geometry.getAttribute('position');
      for (let i = 0; i < pos.count; i++) {
        _v.fromBufferAttribute(pos, i);
        if (toChild) _v.sub(_p).applyQuaternion(_q);
        _v.sub(c);
        const t = _v.dot(axis);
        _v.addScaledVector(axis, -t);
        if (_v.length() <= 1.15 * R && Math.abs(t) <= axialWin) out.push(t);
      }
    }
    return out;
  };
  const P = sample(parent?.name, true);
  const C = sample(child.name, false);
  const mean = (a: number[]) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
  const s: 1 | -1 = mean(C) - mean(P) >= 0 ? 1 : -1;
  const pct = (a: number[], f: number, fallback: number) => {
    if (!a.length) return fallback;
    const sorted = a.map((t) => s * t).sort((x, y) => x - y);
    return sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(f * sorted.length)))];
  };
  return {
    s,
    parentMax: pct(P, 0.99, 0),
    childMin: pct(C, 0.01, 0),
  };
}

/* ── Crease edges for the twin view (computed in idle time, shared by every instance) ── */

const edgeCache = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
const EDGE_ANGLE = 38;

export function getEdges(g: THREE.BufferGeometry): THREE.BufferGeometry {
  let e = edgeCache.get(g);
  if (!e) {
    e = new THREE.EdgesGeometry(g, EDGE_ANGLE);
    edgeCache.set(g, e);
  }
  return e;
}

export function hasEdges(g: THREE.BufferGeometry): boolean {
  return edgeCache.has(g);
}

function scheduleEdges(a: ModelAssets) {
  const queue: THREE.BufferGeometry[] = [];
  a.links.forEach((prims) => prims.forEach((p) => queue.push(p.geometry)));
  const idle: (cb: () => void) => void =
    typeof window !== 'undefined' && 'requestIdleCallback' in window
      ? (cb) => (window as unknown as { requestIdleCallback: (f: () => void, o?: object) => void }).requestIdleCallback(cb, { timeout: 400 })
      : (cb) => setTimeout(cb, 30);
  const step = () => {
    const g = queue.shift();
    if (!g) return;
    getEdges(g);
    idle(step);
  };
  idle(step);
}

/** Kick off loading of every robot model. */
export function preloadAllModels(): void {
  void loadModelAssets('ur10e');
  void loadModelAssets('irb6700');
}
