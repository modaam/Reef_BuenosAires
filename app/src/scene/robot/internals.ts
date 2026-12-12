/**
 * The meshes of one joint's internals (only built for the selected robot). Reads positions from
 * the joint's `JointMotion`, spins the motor-side and output-side parts, and colours every part
 * for the current view (solid / twin / heat), alert state and component emphasis.
 */
import * as THREE from 'three';
import type { ComponentKind } from '../../sim/contract';
import type { JointMotion, JointPlan } from './explode';
import { buildPiece, cableConnectorGeometry, cableGeometry, partEdges, proxyCylinder, type Angles, type BuiltPiece } from './parts';
import { AMBER, ORANGE, PAPER, RED, TONES, TWIN, makeGhostMaterial, twinShade, noRaycast, type Tone } from './look';

export interface ViewWeights {
  /** 0…1 blend weights of the twin and heat looks. */
  twin: number;
  heat: number;
}

export interface KindState {
  /** Severity: 0 healthy, 1 watch or wearing (amber), 2 degrading (orange), 3 critical or failed (red). Steady colours, no pulse. */
  alert: number;
  /** 0…1 dimming when another component is selected. */
  dim: number;
}

interface MatEntry {
  mat: THREE.MeshStandardMaterial;
  tone: Tone;
  kind: ComponentKind;
  base: THREE.Color;
  twin: THREE.Color;
}

const _c = new THREE.Color();
let sleeveGeo: THREE.BufferGeometry | null = null;
const _paper = new THREE.Color(PAPER);
const _amber = new THREE.Color(AMBER);
const _orange = new THREE.Color(ORANGE);
const _red = new THREE.Color(RED);
const _black = new THREE.Color(0, 0, 0);

/** Raycast gate for picking proxies: only hit while the owning piece is open. */
export type PickGate = () => boolean;

export class JointInternals {
  readonly root = new THREE.Group();
  readonly pieces: BuiltPiece[] = [];
  readonly proxies: THREE.Mesh[] = [];
  private mats = new Map<string, MatEntry>();
  private edgeMat: THREE.LineBasicMaterial;
  private edgesBuilt = false;
  private cable: { coil: THREE.Mesh; a: THREE.Mesh; b: THREE.Mesh } | null = null;
  private heat = new THREE.Color();
  private sleeve: THREE.Mesh;
  private sleeveMat = makeGhostMaterial();
  private shadows = true;

  constructor(
    readonly plan: JointPlan,
    readonly motion: JointMotion,
    envMap: THREE.Texture | null,
    pickActive: (i: number) => boolean,
  ) {
    this.root.name = `internals-J${plan.joint + 1}`;
    this.edgeMat = new THREE.LineBasicMaterial({ color: new THREE.Color(TWIN).multiplyScalar(0.75), transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
    const matFor = (kind: ComponentKind) => (tone: Tone) => {
      const key = `${kind}:${tone}`;
      let e = this.mats.get(key);
      if (!e) {
        const t = TONES[tone];
        const base = new THREE.Color(t.color);
        const mat = new THREE.MeshStandardMaterial({ color: base.clone(), metalness: t.metalness, roughness: t.roughness, envMap, envMapIntensity: 0.9 });
        e = { mat, tone, kind, base, twin: twinShade(base, new THREE.Color()) };
        this.mats.set(key, e);
      }
      return e.mat;
    };
    const proxyGeo = proxyCylinder();
    // heat view: a glowing sleeve around the housing in the joint's temperature colour
    sleeveGeo ??= new THREE.CylinderGeometry(1, 1, 1, 48, 1, true).rotateX(Math.PI / 2);
    this.sleeve = new THREE.Mesh(sleeveGeo, this.sleeveMat);
    this.sleeve.scale.set(plan.R * 1.06, plan.R * 1.06, plan.L * 0.92);
    this.sleeve.raycast = noRaycast;
    this.sleeve.renderOrder = 1;
    this.sleeve.visible = false;
    this.sleeveMat.side = THREE.DoubleSide;
    this.sleeveMat.uniforms.uBase.value = 0.42;
    this.sleeveMat.uniforms.uRimAlpha.value = 0.9;
    this.sleeveMat.uniforms.uPower.value = 1.4;
    this.root.add(this.sleeve);
    plan.pieces.forEach((p, i) => {
      const built = buildPiece(p.name, plan.gear, matFor(p.kind));
      built.group.scale.set(plan.R, plan.R, plan.axial);
      for (const m of built.meshes) m.raycast = noRaycast;
      this.root.add(built.group);
      this.pieces.push(built);
      // picking proxy (unit cylinder, in piece space)
      const proxy = new THREE.Mesh(proxyGeo);
      proxy.visible = false;
      proxy.scale.set(p.r / plan.R, p.r / plan.R, Math.max(p.h, 0.06 * plan.R) / plan.axial);
      proxy.userData.pick = { joint: plan.joint, kind: p.kind };
      const base = THREE.Mesh.prototype.raycast;
      proxy.raycast = function (rc, hits) {
        if (pickActive(i)) base.call(this, rc, hits);
      };
      built.group.add(proxy);
      this.proxies.push(proxy);
    });
    if (plan.cable) {
      const mat = matFor('cable')('black');
      const conn = matFor('cable')('dark');
      const coil = new THREE.Mesh(cableGeometry(), mat);
      const a = new THREE.Mesh(cableConnectorGeometry(), conn);
      const b = new THREE.Mesh(cableConnectorGeometry(), conn);
      for (const m of [coil, a, b]) {
        m.castShadow = true;
        m.raycast = noRaycast;
        m.userData.edges = false;
        this.root.add(m);
      }
      a.scale.setScalar(plan.R);
      b.scale.setScalar(plan.R);
      b.rotation.x = Math.PI;
      // picking proxy along the coil
      const proxy = new THREE.Mesh(proxyGeo);
      proxy.visible = false;
      proxy.userData.pick = { joint: plan.joint, kind: 'cable' };
      const base = THREE.Mesh.prototype.raycast;
      proxy.raycast = function (rc, hits) {
        if (pickActive(-1)) base.call(this, rc, hits);
      };
      coil.add(proxy);
      // follows the sagging leads (bulge ≈ 0.3–0.4 housing radii), about as wide as they look
      proxy.scale.set(0.11, 0.13, 0.7);
      proxy.position.set(0.34, 0.02, 0.5);
      this.cable = { coil, a, b };
    }
  }

  /** Twin crease lines on the main bodies (built on first use). */
  private ensureEdges() {
    if (this.edgesBuilt) return;
    this.edgesBuilt = true;
    for (const p of this.pieces) {
      for (const m of p.meshes) {
        if (!m.userData.edges) continue;
        const l = new THREE.LineSegments(partEdges(m.geometry), this.edgeMat);
        l.raycast = noRaycast;
        l.renderOrder = 2;
        m.add(l);
      }
    }
  }

  /** Cable span (m along s·axis) and radial offset, from the link motion. */
  cableSpan(): { a: number; b: number; r: number } {
    const { plan, motion } = this;
    const lam = motion.link.x;
    const g = motion.linkOffset();
    const a0 = -plan.L * 0.42;
    const b0 = plan.L * 0.42;
    const open = Math.min(1, lam / 0.5);
    const a = a0 + (plan.fit.parentMax - plan.R * 0.05 - a0) * open;
    const bAsm = b0 + g;
    const bOpen = plan.fit.childMin + g + plan.R * 0.05;
    const b = bAsm + (bOpen - bAsm) * open;
    return { a, b, r: plan.R * (1.12 + 0.38 * open) };
  }

  update(angles: Angles, view: ViewWeights, kinds: (kind: ComponentKind) => KindState, time: number, showInside: boolean) {
    const { plan, motion } = this;
    let anyVisible = false;
    plan.pieces.forEach((p, i) => {
      const built = this.pieces[i];
      const lam = motion.pieces[i].x;
      const visible = showInside || lam > 0.002;
      built.group.visible = visible;
      if (!visible) return;
      anyVisible = true;
      built.group.position.z = motion.pieceT(i);
      built.update(angles);
    });
    if (this.cable) {
      let partsOut = 0;
      for (const sp of motion.pieces) partsOut = Math.max(partsOut, sp.x);
      const vis = showInside || partsOut > 0.002;
      const { coil, a, b } = this.cable;
      coil.visible = a.visible = b.visible = vis;
      if (vis) {
        anyVisible = true;
        const span = this.cableSpan();
        const len = Math.max(0.01, span.b - span.a);
        coil.position.set(span.r, 0, span.a);
        coil.scale.set(plan.R, plan.R, len);
        a.position.set(span.r, 0, span.a);
        b.position.set(span.r, 0, span.b);
      }
    }
    this.root.visible = anyVisible;
    if (!anyVisible) return;

    if (view.twin > 0.01) this.ensureEdges();
    this.edgeMat.opacity = 0.85 * view.twin;
    this.edgeMat.visible = view.twin > 0.01;
    const plainView = Math.max(view.twin, view.heat);
    const shadows = plainView < 0.5;
    if (shadows !== this.shadows) {
      this.shadows = shadows;
      this.root.traverse((o) => {
        if ((o as THREE.Mesh).isMesh && o !== this.sleeve) o.castShadow = shadows;
      });
    }
    // heat sleeve: fades out as the joint opens (its parts carry the colour then)
    let open = 0;
    for (const s of motion.pieces) open = Math.max(open, s.x);
    const sleeveOpacity = view.heat * Math.max(0, 1 - open * 2.5);
    this.sleeve.visible = sleeveOpacity > 0.01;
    if (this.sleeve.visible) {
      const u = this.sleeveMat.uniforms;
      u.uOpacity.value = sleeveOpacity;
      u.uRim.value.copy(this.heat).multiplyScalar(0.85);
      u.uFill.value.copy(this.heat).lerp(_paper, 0.12);
    }

    // colours
    this.mats.forEach((e) => {
      const st = kinds(e.kind);
      const c = e.mat.color.copy(e.base);
      const l = e.base.r * 0.2126 + e.base.g * 0.7152 + e.base.b * 0.0722;
      if (view.twin > 0) c.lerp(e.twin, view.twin);
      if (view.heat > 0) c.lerp(_c.copy(this.heat).multiplyScalar(0.72 + 0.5 * Math.sqrt(l)), view.heat);
      if (st.dim > 0) c.lerp(_paper, 0.55 * st.dim);
      const plain = Math.max(view.twin, view.heat);
      let metal = TONES[e.tone].metalness * (1 - plain);
      let rough = TONES[e.tone].roughness + (0.55 - TONES[e.tone].roughness) * plain;
      if (st.alert > 0) {
        const severe = st.alert >= 3;
        const col = severe ? _red : st.alert >= 2 ? _orange : _amber;
        c.lerp(col, severe ? 1 : 0.85);
        e.mat.emissive.copy(col).multiplyScalar(severe ? 0.42 : 0.26);
        metal *= 0.3;
        rough = 0.5;
      } else e.mat.emissive.copy(_black);
      e.mat.metalness = metal;
      e.mat.roughness = rough;
    });
  }

  /** Warm-up only: everything visible, crease lines built, heat sleeve on. */
  warm() {
    this.ensureEdges();
    this.root.visible = true;
    for (const p of this.pieces) p.group.visible = true;
    if (this.cable) this.cable.coil.visible = this.cable.a.visible = this.cable.b.visible = true;
    this.edgeMat.visible = true;
    this.edgeMat.opacity = 0.5;
    this.sleeve.visible = true;
    this.sleeveMat.uniforms.uOpacity.value = 0.5;
  }

  setHeat(c: THREE.Color) {
    this.heat.copy(c);
  }

  dispose() {
    this.mats.forEach((e) => e.mat.dispose());
    this.edgeMat.dispose();
    this.sleeveMat.dispose();
  }
}
