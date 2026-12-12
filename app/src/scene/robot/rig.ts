/**
 * RobotRig — one robot, built imperatively (no React re-render per frame).
 *
 * Hierarchy per link (Z-up, metres, as the geometry JSON):
 *   parent.moving → fixed (pos/quat) → explode (translation along s·axis) → moving (joint rotation / aim)
 * The joint frame of joint j (origin at the housing centre, +Z = s·axis) hangs under the child's
 * `fixed` group, so the internals, picking proxy and markers stay with the parent side of the joint.
 */
import * as THREE from 'three';
import { acceleratedRaycast } from 'three-mesh-bvh';
import type { ComponentKind, Finding, LinkDef, RobotGeometry, RobotModelId, RobotSim } from '../../sim/contract';
import type { ViewMode } from '../../app/uiStore';
import { useUi } from '../../app/uiStore';
import { getOps } from '../../app/runtime';
import { cellOf } from '../../sim/layout';
import { getEdges, loadModelAssets, type ModelAssets } from './assets';
import { JointMotion, lerpTriple, makePlan, type JointPlan } from './explode';
import { JointInternals, type KindState, type ViewWeights } from './internals';
import { boltGeometry, PIECE_RADIUS, type Angles } from './parts';
import { buildTool, TOOL_FINISH, type Tool } from './tools';
import { LabelSet, Layer, type LabelSpec } from './overlay';
import { AMBER, HAIRLINE, INK, MUTED, ORANGE, RED, TWIN, alertHex, heatColor, heatFraction, makeGhostMaterial, noRaycast, radialAlphaTexture, recede, shellFinish } from './look';

const Z = new THREE.Vector3(0, 0, 1);
const _v = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _c = new THREE.Color();
const _dir = new THREE.Vector3();
const _m4 = new THREE.Matrix4();
const _ray = new THREE.Raycaster();
(_ray as THREE.Raycaster & { firstHitOnly?: boolean }).firstHitOnly = true;

interface LinkNode {
  def: LinkDef;
  fixed: THREE.Group;
  explode: THREE.Group;
  moving: THREE.Group;
}

interface JointNode {
  index: number;
  link: LinkNode;
  /** Joint axis in the link's fixed frame (unit). */
  axis: THREE.Vector3;
  center: THREE.Vector3;
  R: number;
  L: number;
  /** Joint frame: origin at the housing centre, +Z = s·axis (s known after load; +axis before). */
  frame: THREE.Group;
  proxy: THREE.Mesh;
  marker: THREE.Group;
  markerPulse: THREE.Mesh;
  hoverRing: THREE.Mesh;
  plan: JointPlan | null;
  motion: JointMotion | null;
  internals: JointInternals | null;
  /** s·axis in the base frame at the home pose (for the stable robot focus). */
  homeDir: THREE.Vector3;
  motorAngle: number;
  /** Alert / dim state lookup for this joint's internals. */
  kindState: (kind: ComponentKind) => KindState;
  /** Component kinds that get labels on this joint. */
  labelKinds: ComponentKind[];
}

interface Shell {
  solid: THREE.Mesh;
  ghost: THREE.Mesh;
  depth: THREE.Mesh;
  edges: THREE.LineSegments | null;
  key: string;
  alert: { kind: ComponentKind; joint: number } | null;
}

interface SolidMat {
  mat: THREE.MeshStandardMaterial;
  base: THREE.Color;
  alert: { kind: ComponentKind; joint: number } | null;
}

const LABEL: Partial<Record<ComponentKind, string>> = {
  motor: 'Servo motor',
  gearbox: 'Gearbox',
  bearing: 'Bearing',
  encoder: 'Encoder',
  brake: 'Brake',
  cable: 'Cable',
  balancer: 'Balancer',
  mount: 'Mount',
};

/** Which joint represents each kind in the robot-level exploded view (spread over the arm, like a drawing). */
const ROBOT_LEVEL_LABEL_JOINT: Partial<Record<ComponentKind, number>> = {
  mount: 0,
  brake: 0,
  motor: 1,
  balancer: 1,
  gearbox: 2,
  bearing: 3,
  cable: 4,
  encoder: 5,
};

const MODE_COLOR: Record<string, string | null> = {
  running: null,
  idle: null,
  powered_off: null,
  reduced: AMBER,
  protective_stop: RED,
  fault: RED,
  maintenance: TWIN,
};

/** Per-instance behaviour. Defaults give the store-driven main robot of a stage. */
export interface RigOptions {
  /** Force a view mode for this instance (ignores the store's viewMode). */
  mode?: ViewMode | null;
  /** Pale blueprint ghost (lab baseline): no solid shells, no internals, no ring, never picked. */
  ghost?: boolean;
  /** Pickable joints and parts (default true). */
  interactive?: boolean;
  /** Treat this robot as the one in focus for picking even when the store selects another (stages). */
  pickJoints?: boolean;
  /** Floor status ring and finding markers (default true). */
  showRing?: boolean;
  /** Follow the store's exploded flag (default true). */
  explode?: boolean;
  /** Desaturate when another robot is selected (default false). */
  recede?: boolean;
  /** Small-picture styling: thicker ring and markers (default false). */
  thumb?: boolean;
  /** Stand the robot at the origin (keep its pedestal height, drop plant x, y and yaw). */
  atOrigin?: boolean;
  /** DOM element for the part labels; no labels when absent. */
  labelContainer?: HTMLElement | null;
}

/** Fleet id behind a Test Lab copy ("LAB:A2:test" → "A2"). */
export function sourceRobotId(id: string): string {
  return id.startsWith('LAB:') ? id.split(':')[1] ?? id : id;
}

export interface Focus {
  center: THREE.Vector3;
  radius: number;
}

export class RobotRig {
  readonly root = new THREE.Group();
  readonly id: string;
  readonly model: RobotModelId;
  readonly geo: RobotGeometry;
  loaded = false;

  private links = new Map<string, LinkNode>();
  private joints: JointNode[] = [];
  private aimLinks: LinkNode[] = [];
  private shells: Shell[] = [];
  private solidMats = new Map<string, SolidMat>();
  private ghostMat = makeGhostMaterial();
  private depthMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, transparent: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2 });
  private edgeMat = new THREE.LineBasicMaterial({ color: TWIN, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  private edgesBuilt = false;
  private envMap: THREE.Texture;
  private tool: Tool | null = null;
  private bolts: THREE.Mesh | null = null;
  private boltMat: THREE.MeshStandardMaterial | null = null;
  private boltLift: [number, number] = [0, 0];
  private ring: THREE.Mesh;
  private ringBand: THREE.Mesh;
  private ringMat: THREE.MeshBasicMaterial;
  private bandMat: THREE.MeshBasicMaterial;
  private contact: THREE.Mesh;
  private markerMat = new THREE.MeshBasicMaterial({ color: ORANGE, transparent: true, depthWrite: false, toneMapped: false });
  private pulseMat = new THREE.MeshBasicMaterial({ color: ORANGE, transparent: true, depthWrite: false, depthTest: false, toneMapped: false });
  /** Faint copy of the marker drawn through the robot, so a finding on a hidden joint still catches the eye. */
  private xrayMat = new THREE.MeshBasicMaterial({ color: ORANGE, transparent: true, opacity: 0.3, depthWrite: false, depthTest: false, toneMapped: false });
  private hoverMat = new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false });

  /* scratch (no per-frame allocation) */
  private view: ViewWeights = { twin: 0, heat: 0 };
  private angles: Angles = { motor: 0, output: 0 };
  private labelled = new Set<string>();
  private clicks = new Map<string, () => void>();

  /* view state */
  private wTwin = 0;
  private wHeat = 0;
  private recedeAmt = 0;
  private lift = 0;
  private alerts: KindState[][] = [];
  private jointFinding: (Finding | null)[] = [];
  private alertClock = 1;
  private lastRevision = -1;
  private time = 0;

  /* focus (base frame) */
  private homeCenter = new THREE.Vector3();
  private homeRadius = 1;
  private explodeD = new THREE.Vector3();
  private explodeM = 0;

  /* overlay */
  private layer: Layer | null = null;
  private labels: LabelSet | null = null;
  readonly opts: Required<Omit<RigOptions, 'mode' | 'labelContainer'>> & Pick<RigOptions, 'mode'>;
  private size = { width: 1, height: 1 };
  private dt = 1 / 60;
  private hook: THREE.Mesh;

  constructor(
    readonly robot: RobotSim,
    envMap: THREE.Texture,
    options: RigOptions = {},
  ) {
    this.id = robot.id;
    this.model = robot.model;
    this.geo = robot.geometry;
    this.envMap = envMap;
    this.opts = {
      mode: options.mode ?? null,
      ghost: options.ghost ?? false,
      interactive: (options.interactive ?? true) && !options.ghost,
      pickJoints: options.pickJoints ?? false,
      showRing: (options.showRing ?? true) && !options.ghost,
      explode: (options.explode ?? true) && !options.ghost,
      recede: options.recede ?? false,
      thumb: options.thumb ?? false,
      atOrigin: options.atOrigin ?? false,
    };
    this.root.name = `robot-${this.id}`;
    if (this.opts.atOrigin) this.root.position.set(0, 0, robot.base.pos[2]);
    else {
      this.root.position.set(...robot.base.pos);
      this.root.rotation.set(0, 0, robot.base.yaw);
    }
    this.root.visible = false;
    this.root.userData.robotId = this.id;
    this.buildSkeleton();

    // floor status ring (+ a wider band for warnings), contact shadow
    const floorZ = -robot.base.pos[2] + 0.003;
    const big = this.model === 'irb6700';
    const r = big ? 1.08 : 0.44;
    const w = (big ? 0.016 : 0.01) * (this.opts.thumb ? 3.2 : 1);
    this.ringMat = new THREE.MeshBasicMaterial({ color: HAIRLINE, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.bandMat = this.ringMat.clone();
    this.ring = new THREE.Mesh(shared(`ring:${r}:${w}`, () => new THREE.RingGeometry(r - w / 2, r + w / 2, 160)), this.ringMat);
    this.ringBand = new THREE.Mesh(shared(`band:${r}:${w}`, () => new THREE.RingGeometry(r + w, r + w * 4.5, 160)), this.bandMat);
    for (const m of [this.ring, this.ringBand]) {
      m.position.z = floorZ;
      m.raycast = noRaycast;
      m.renderOrder = 1;
      this.root.add(m);
    }
    this.ringBand.visible = false;
    if (!this.opts.showRing) this.ring.visible = false;
    const shadowMat = new THREE.MeshBasicMaterial({ alphaMap: radialAlphaTexture(), color: '#000000', transparent: true, opacity: big ? 0.16 : 0.18, depthWrite: false, toneMapped: false });
    this.contact = new THREE.Mesh(shared('plane', () => new THREE.PlaneGeometry(1, 1)), shadowMat);
    const cs = big ? 1.5 : 0.36;
    this.contact.scale.set(cs, cs, 1);
    this.contact.position.set(big ? -0.1 : 0, 0, -robot.base.pos[2] + 0.0015);
    if (!big && robot.base.pos[2] > 0.05) this.contact.scale.set(0.75, 0.75, 1);
    this.contact.raycast = noRaycast;
    if (!this.opts.ghost) this.root.add(this.contact);

    // overlay hook: lays out the DOM labels with the final camera of this frame
    if (options.labelContainer && !this.opts.ghost) {
      this.layer = Layer.acquire(options.labelContainer);
      this.labels = new LabelSet(this.layer);
    }
    this.hook = new THREE.Mesh(shared('empty', () => new THREE.BufferGeometry()), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    this.hook.frustumCulled = false;
    this.hook.raycast = noRaycast;
    if (this.labels) this.hook.onBeforeRender = (_r, _s, camera) => this.drawOverlay(camera);
    this.root.add(this.hook);

    loadModelAssets(this.model).then((a) => {
      if (!this.disposed) this.attach(a);
    });
  }

  /* ───────────────────────── build ───────────────────────── */

  private buildSkeleton() {
    for (const def of this.geo.links) {
      const fixed = new THREE.Group();
      fixed.name = `${def.name}:fixed`;
      fixed.position.set(...def.pos);
      fixed.quaternion.set(def.quat[1], def.quat[2], def.quat[3], def.quat[0]);
      const explode = new THREE.Group();
      explode.name = `${def.name}:explode`;
      const moving = new THREE.Group();
      moving.name = def.name;
      fixed.add(explode);
      explode.add(moving);
      const parent = def.parent ? this.links.get(def.parent)?.moving : this.root;
      (parent ?? this.root).add(fixed);
      const node: LinkNode = { def, fixed, explode, moving };
      this.links.set(def.name, node);
      if (def.aim) this.aimLinks.push(node);
    }
    const proxyGeo = shared('proxy', () => new THREE.CylinderGeometry(1, 1, 1, 20).rotateX(Math.PI / 2));
    const torus = shared('torus', () => new THREE.TorusGeometry(1, 0.045, 10, 72));
    const thin = shared('torus-thin', () => new THREE.TorusGeometry(1, 0.012, 6, 96));
    for (const jv of this.geo.joints) {
      const node = this.links.get(jv.link)!;
      const axis = new THREE.Vector3(...jv.axis).normalize();
      const frame = new THREE.Group();
      frame.name = `joint-${jv.index + 1}`;
      frame.position.set(...jv.center);
      frame.quaternion.setFromUnitVectors(Z, axis);
      node.fixed.add(frame);
      const proxy = new THREE.Mesh(proxyGeo);
      proxy.visible = false;
      proxy.scale.set(jv.housingRadius * 1.12, jv.housingRadius * 1.12, jv.housingLength * 1.05);
      proxy.userData.joint = jv.index;
      const rig = this;
      proxy.raycast = function (rc, hits) {
        if (rig.opts.interactive && (rig.opts.pickJoints || useUi.getState().robotId === rig.id)) THREE.Mesh.prototype.raycast.call(this, rc, hits);
      };
      frame.add(proxy);
      const marker = new THREE.Group();
      const ringM = new THREE.Mesh(torus, this.markerMat);
      const xray = new THREE.Mesh(torus, this.xrayMat);
      const pulse = new THREE.Mesh(torus, this.pulseMat);
      for (const m of [ringM, xray, pulse]) {
        m.raycast = noRaycast;
        m.renderOrder = 4;
        marker.add(m);
      }
      marker.scale.setScalar(jv.housingRadius * 1.22 * (this.opts.thumb ? 1.7 : 1));
      marker.visible = false;
      frame.add(marker);
      const hoverRing = new THREE.Mesh(thin, this.hoverMat);
      hoverRing.raycast = noRaycast;
      hoverRing.renderOrder = 4;
      hoverRing.scale.setScalar(jv.housingRadius * 1.16);
      hoverRing.visible = false;
      frame.add(hoverRing);
      this.joints[jv.index] = {
        index: jv.index,
        link: node,
        axis,
        center: new THREE.Vector3(...jv.center),
        R: jv.housingRadius,
        L: jv.housingLength,
        frame,
        proxy,
        marker,
        markerPulse: pulse,
        hoverRing,
        plan: null,
        motion: null,
        internals: null,
        homeDir: axis.clone(),
        motorAngle: 0,
        kindState: (kind) => this.alerts[jv.index]?.[kindIndex(kind)] ?? NO_ALERT,
        labelKinds: (this.robot.spec.joints[jv.index]?.components ?? []).filter((x) => LABEL[x] && (x !== 'balancer' || jv.index === 1) && (x !== 'mount' || jv.index === 0)),
      };
      this.alerts[jv.index] = [];
      this.jointFinding[jv.index] = null;
    }
    // home-pose focus sphere from the JSON bounds (base frame)
    const b = this.geo.bounds;
    this.homeCenter.set((b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2);
    this.homeRadius = 0.5 * Math.hypot(b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]);
  }

  private solidMat(key: string, alert: SolidMat['alert'] = null): THREE.MeshStandardMaterial {
    let e = this.solidMats.get(key);
    if (!e) {
      const name = key.includes(':') ? key.split(':')[1] : key;
      const f = (TOOL_FINISH as Record<string, { color: string; metalness: number; roughness: number; env: number }>)[name] ?? shellFinish(name);
      const base = new THREE.Color(f.color);
      const mat = new THREE.MeshStandardMaterial({ color: base.clone(), metalness: f.metalness, roughness: f.roughness, envMap: this.envMap, envMapIntensity: f.env, transparent: true });
      mat.name = key;
      e = { mat, base, alert };
      this.solidMats.set(key, e);
    }
    return e.mat;
  }

  private addShell(mesh: THREE.Mesh, key: string, alert: Shell['alert'], pickable: boolean) {
    mesh.material = this.solidMat(key, alert);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (pickable && mesh.geometry.boundsTree) mesh.raycast = acceleratedRaycast;
    const ghost = new THREE.Mesh(mesh.geometry, this.ghostMat);
    const depth = new THREE.Mesh(mesh.geometry, this.depthMat);
    for (const o of [ghost, depth]) {
      o.position.copy(mesh.position);
      o.quaternion.copy(mesh.quaternion);
      o.scale.copy(mesh.scale);
      o.visible = false;
      o.raycast = noRaycast;
      mesh.parent!.add(o);
    }
    ghost.renderOrder = 1;
    depth.renderOrder = 2;
    this.shells.push({ solid: mesh, ghost, depth, edges: null, key, alert });
  }

  private attach(assets: ModelAssets) {
    // shells
    for (const def of this.geo.links) {
      const node = this.links.get(def.name)!;
      const balancer = def.name.startsWith('balancer');
      for (const prim of assets.links.get(def.name) ?? []) {
        const mesh = new THREE.Mesh(prim.geometry);
        node.moving.add(mesh);
        this.addShell(mesh, balancer ? `bal:${prim.material}` : prim.material, balancer ? { kind: 'balancer', joint: 1 } : null, true);
      }
    }
    // plans
    for (const jn of this.joints) {
      const plan = makePlan(this.geo.joints[jn.index], this.robot.spec.joints[jn.index], assets.fits[jn.index], jn.index);
      jn.plan = plan;
      jn.motion = new JointMotion(plan);
      jn.frame.quaternion.setFromUnitVectors(Z, _v.copy(jn.axis).multiplyScalar(plan.s));
    }
    // tool on the flange
    const cell = cellOf(sourceRobotId(this.id));
    const tool = buildTool(cell?.task ?? this.robot.state.task.program);
    const flange = this.links.get('payload') ?? this.links.get(this.geo.tcp.link);
    if (tool && flange) {
      flange.moving.add(tool.root);
      this.tool = tool;
      for (const t of tool.meshes) this.addShell(t.mesh, `tool:${t.finish}`, null, false);
    }
    // the robot's own stand: UR pedestal / ABB base plate
    this.buildStand();
    // mount bolts (joint 1 'mount')
    if (this.robot.spec.joints[0]?.components.includes('mount')) this.buildBolts();
    this.computeHomeDirs();
    this.loaded = true;
    this.root.visible = true;
  }

  private buildStand() {
    const base = this.links.get(this.geo.links[0].name)!;
    const h = cellOf(sourceRobotId(this.id))?.pedestalHeight ?? this.robot.base.pos[2];
    const parts = standGeometry(this.model, h);
    for (const [geo, finish] of parts) {
      const m = new THREE.Mesh(geo);
      base.fixed.parent!.add(m); // the root: the stand does not move with the base link's explode
      this.addShell(m, finish, null, false);
    }
  }

  private buildBolts() {
    const base = this.links.get(this.geo.links[0].name)!;
    const abb = this.model === 'irb6700';
    const head = abb ? 0.021 : 0.0068;
    const pts: [number, number, number][] = abb
      ? [
          [-0.545, 0.285, 0.05],
          [-0.545, -0.285, 0.05],
          [0.3, 0.285, 0.05],
          [0.3, -0.285, 0.05],
          [-0.12, 0.325, 0.05],
          [-0.12, -0.325, 0.05],
        ]
      : [0, 1, 2, 3].map((i) => {
          const a = Math.PI / 4 + (i * Math.PI) / 2;
          return [0.081 * Math.cos(a), 0.081 * Math.sin(a), 0.012] as [number, number, number];
        });
    const geo = shared(`bolts:${this.model}`, () => mergeAll(pts.map(([x, y, z]) => boltGeometry().clone().scale(head, head, head).translate(x, y, z))));
    this.boltMat = new THREE.MeshStandardMaterial({ color: '#B3B7BC', metalness: 0.85, roughness: 0.3, envMap: this.envMap });
    this.bolts = new THREE.Mesh(geo, this.boltMat);
    this.bolts.castShadow = true;
    this.bolts.visible = false;
    this.bolts.userData.pick = { joint: 0, kind: 'mount' };
    const rig = this;
    this.bolts.raycast = function (rc, hits) {
      if (rig.bolts && rig.bolts.visible && rig.boltLiftNow > 0.02) THREE.Mesh.prototype.raycast.call(this, rc, hits);
    };
    this.boltLift = abb ? [0.16, 0.34] : [0.05, 0.11];
    base.moving.add(this.bolts);
  }
  private boltLiftNow = 0;

  private computeHomeDirs() {
    const pos = this.root.position.clone();
    const rot = this.root.rotation.z;
    this.root.position.set(0, 0, 0);
    this.root.rotation.z = 0;
    const parent = this.root.parent;
    if (parent) parent.remove(this.root);
    for (const jn of this.joints) jn.link.moving.quaternion.setFromAxisAngle(jn.axis, this.geo.home[jn.index] ?? 0);
    this.root.updateMatrixWorld(true);
    for (const jn of this.joints) {
      jn.frame.getWorldQuaternion(_q);
      jn.homeDir.copy(Z).applyQuaternion(_q).normalize();
    }
    if (parent) parent.add(this.root);
    this.root.position.copy(pos);
    this.root.rotation.z = rot;
    this.root.updateMatrixWorld(true);
  }

  private ensureEdges() {
    if (this.edgesBuilt) return;
    this.edgesBuilt = true;
    for (const s of this.shells) {
      const e = new THREE.LineSegments(getEdges(s.solid.geometry), this.edgeMat);
      e.position.copy(s.solid.position);
      e.quaternion.copy(s.solid.quaternion);
      e.scale.copy(s.solid.scale);
      e.raycast = noRaycast;
      e.renderOrder = 3;
      e.visible = false;
      s.solid.parent!.add(e);
      s.edges = e;
    }
  }

  /* ───────────────────────── per frame ───────────────────────── */

  setViewport(width: number, height: number) {
    this.size.width = width;
    this.size.height = height;
  }

  update(time: number, dt: number) {
    this.time = time;
    this.dt = dt;
    if (!this.loaded) return;
    const ui = useUi.getState();
    const st = this.robot.state;
    const sel = ui.robotId === this.id;
    const other = this.opts.recede && ui.robotId !== null && !sel;
    const hover = ui.hoverRobotId === this.id;

    // 1 · joints
    for (const jn of this.joints) {
      const js = st.joints[jn.index];
      jn.link.moving.quaternion.setFromAxisAngle(jn.axis, js ? js.q : 0);
      // motor-side visual angle: gear ratio × joint speed, clamped so it reads as spinning
      const ratio = this.robot.spec.joints[jn.index]?.gearRatio ?? 100;
      const w = THREE.MathUtils.clamp((js?.qd ?? 0) * ratio, -7.5, 7.5);
      jn.motorAngle = (jn.motorAngle + w * dt) % (Math.PI * 200);
    }

    // 2 · exploded view
    const exploded = this.opts.explode && sel && ui.exploded;
    this.explodeD.set(0, 0, 0);
    this.explodeM = 0;
    for (const jn of this.joints) {
      const plan = jn.plan!;
      const motion = jn.motion!;
      let link = 0;
      let parts = 0;
      if (exploded) {
        if (ui.joint === null) link = parts = 0.5;
        else if (ui.joint === jn.index) link = parts = 1;
        else link = plan.modestLambda;
      }
      motion.setTargets(link, parts, time);
      motion.update(time, dt);
      const off = motion.linkOffset();
      jn.link.explode.position.copy(jn.axis).multiplyScalar(plan.s * off);
      this.explodeD.addScaledVector(jn.homeDir, off);
      this.explodeM += off;
    }
    this.applyExtras();

    // 3 · passive links (ABB balancer): rotate so the rod axis points at the other pivot
    if (this.aimLinks.length) {
      this.root.updateMatrixWorld(true);
      for (const node of this.aimLinks) {
        const aim = node.def.aim!;
        const at = this.links.get(aim.at);
        if (!at) continue;
        _v.set(...aim.atPoint).applyMatrix4(at.moving.matrixWorld);
        node.explode.worldToLocal(_v).normalize();
        node.moving.quaternion.setFromUnitVectors(_v2.set(...aim.localAxis).normalize(), _v);
      }
    }

    // 4 · view weights (cross-fade)
    const k = 1 - Math.exp(-dt / 0.15);
    const approach = (x: number, t: number) => (Math.abs(t - x) < 0.002 ? t : x + (t - x) * k);
    const mode: ViewMode = this.opts.mode ?? (sel ? ui.viewMode : 'solid');
    this.wTwin = approach(this.wTwin, mode === 'twin' ? 1 : 0);
    this.wHeat = approach(this.wHeat, mode === 'heat' ? 1 : 0);
    this.recedeAmt = approach(this.recedeAmt, other ? 0.6 : 0);
    this.lift = approach(this.lift, hover && !sel ? 1 : sel ? 0.35 : 0);

    // 5 · alerts from the operations layer (findings and component health)
    this.alertClock += dt;
    if (this.alertClock > 0.2) {
      this.alertClock = 0;
      this.refreshAlerts(ui.component, ui.joint);
    }

    // 6 · looks
    this.updateShells();
    const view = this.view;
    view.twin = this.wTwin;
    view.heat = this.wHeat;
    const inside = !this.opts.ghost && (sel || this.opts.mode != null) && this.wTwin + this.wHeat > 0.02;
    // once selected, pre-build the internals one joint per frame (hidden), so opening never stalls
    if (sel && this.opts.explode) {
      const missing = this.joints.find((j) => !j.internals);
      if (missing) {
        missing.internals = new JointInternals(missing.plan!, missing.motion!, this.envMap, (i) => this.pickOpen(missing, i));
        missing.internals.root.visible = false;
        missing.frame.add(missing.internals.root);
      }
    }
    for (const jn of this.joints) {
      const motion = jn.motion!;
      // only joints whose parts are out (or visible through the shell) need their internals
      let partsOut = false;
      for (const p of motion.pieces) if (p.x > 0 || p.eff > 0) partsOut = true;
      const need = partsOut || inside;
      if (need && !jn.internals) {
        jn.internals = new JointInternals(jn.plan!, motion, this.envMap, (i) => this.pickOpen(jn, i));
        jn.frame.add(jn.internals.root);
      }
      if (jn.internals) {
        if (!need) {
          jn.internals.root.visible = false;
          continue;
        }
        const js = st.joints[jn.index];
        const spec = this.robot.spec.joints[jn.index];
        if (this.wHeat > 0 && js && spec) jn.internals.setHeat(heatColor(heatFraction(js.tempWinding, spec.tempWarnC, spec.tempStopC), _c));
        const angles = this.angles;
        angles.motor = jn.plan!.s * jn.motorAngle;
        angles.output = jn.plan!.s * (js?.q ?? 0);
        jn.internals.update(angles, view, jn.kindState, time, inside);
      }
    }

    // 7 · tool
    this.tool?.update(dt, time, st);

    // 8 · status ring, finding markers, joint hover ring
    this.updateRing(st.mode, sel, hover, time);
    this.updateMarkers(sel, ui.hoverRobotId === this.id ? ui.hoverJoint : null, ui.joint, exploded, time);
  }

  private pickOpen(jn: JointNode, i: number): boolean {
    if (useUi.getState().robotId !== this.id) return false;
    const m = jn.motion!;
    if (i < 0) return m.link.x > 0.3;
    return m.pieces[i].x > 0.3;
  }

  private applyExtras() {
    // balancer rides with axis 2 and slides back as its own component
    const j1 = this.joints[1];
    const cyl = this.links.get('balancer_cylinder');
    const pis = this.links.get('balancer_piston');
    if (cyl && pis && j1?.motion) {
      const lam = j1.plan!.kinds.includes('balancer') ? j1.motion.extra.x : 0;
      const ex = lerpTriple(lam, 0, -0.26, -0.5);
      const ez = lerpTriple(lam, 0, 0.04, 0.08);
      const link2 = this.links.get('link_2')!;
      // cylinder lives on link_1: add link_2's displacement (link_2's fixed frame = link_1 axes) + the extra
      cyl.explode.position.copy(link2.explode.position).applyQuaternion(link2.fixed.quaternion);
      cyl.explode.position.x += ex;
      cyl.explode.position.z += ez;
      cyl.explode.position.applyQuaternion(_q.copy(cyl.fixed.quaternion).invert());
      // piston lives on link_2: express the extra in link_2's moving frame, then in its own fixed frame
      _v.set(ex, 0, ez).applyQuaternion(_q.copy(link2.fixed.quaternion).invert());
      _v.applyQuaternion(_q.copy(link2.moving.quaternion).invert());
      pis.explode.position.copy(_v).applyQuaternion(_q.copy(pis.fixed.quaternion).invert());
    }
    // mount bolts lift out of the base
    if (this.bolts && this.joints[0]?.motion) {
      const lam = this.joints[0].motion.extra.x;
      const sel = useUi.getState().robotId === this.id;
      this.boltLiftNow = lerpTriple(lam, 0, this.boltLift[0], this.boltLift[1]);
      this.bolts.position.z = this.boltLiftNow;
      this.bolts.visible = sel && (lam > 0.002 || this.wTwin + this.wHeat > 0.02);
    }
  }

  private refreshAlerts(selComponent: ComponentKind | null, selJoint: number | null) {
    let ops;
    try {
      ops = getOps();
    } catch {
      return;
    }
    const findings = ops.findings;
    for (const jn of this.joints) {
      const kinds = this.robot.spec.joints[jn.index]?.components ?? [];
      const row = this.alerts[jn.index];
      let jf: Finding | null = null;
      for (const f of findings) if (f.robotId === this.id && f.joint === jn.index && isKind(f.component)) jf = jf && stageRank(jf.stage) >= stageRank(f.stage) ? jf : f;
      this.jointFinding[jn.index] = jf;
      for (const kind of ALL_KINDS) {
        const i = kindIndex(kind);
        let alert = 0;
        if (kinds.includes(kind)) {
          const h = ops.componentHealth(this.id, jn.index, kind);
          const f = findings.find((x) => x.robotId === this.id && x.joint === jn.index && x.component === kind);
          // severity, as on the badges: 3 critical / failed (red), 2 degrading (orange), 1 watch or wearing (amber)
          if (h < 0.06 || f?.stage === 'failed' || f?.stage === 'critical') alert = 3;
          else if (f?.stage === 'degrading') alert = 2;
          else if (h < 0.75 || f) alert = 1;
        }
        const dim = selComponent && selJoint === jn.index && kind !== selComponent ? 1 : 0;
        const st = row[i] ?? (row[i] = { alert: 0, dim: 0 });
        st.alert = alert;
        st.dim = dim;
      }
    }
    this.lastRevision = ops.revision;
  }

  private updateShells() {
    if (this.opts.ghost) return this.updateGhost();
    const wt = this.wTwin;
    const wh = this.wHeat;
    const ghost = wt + wh;
    const os = 1 - Math.min(1, ghost);
    // solid materials (a flagged part holds a steady severity colour: nothing pulses)
    this.solidMats.forEach((e) => {
      const c = e.mat.color;
      recede(e.base, this.recedeAmt, c);
      let opacity = os;
      let alert = 0;
      if (e.alert) alert = this.alerts[e.alert.joint]?.[kindIndex(e.alert.kind)]?.alert ?? 0;
      if (alert > 0) {
        const hex = alertHex(alert);
        c.lerp(_c.set(hex), alert >= 3 ? 0.9 : 0.78);
        e.mat.emissive.set(hex).multiplyScalar(alert >= 3 ? 0.25 : 0.18);
        opacity = 1;
      } else {
        e.mat.emissive.setScalar(0.07 * this.lift);
      }
      e.mat.opacity = opacity;
      e.mat.depthWrite = opacity > 0.5;
      e.mat.visible = opacity > 0.003;
    });
    // ghost / edges
    const showGhost = ghost > 0.003;
    const u = this.ghostMat.uniforms;
    u.uOpacity.value = Math.min(1, ghost);
    const heatShare = ghost > 0 ? wh / ghost : 0;
    u.uFill.value.set('#E3EAFF').lerp(_c.set('#ECEBE6'), heatShare);
    u.uRim.value.set(TWIN).lerp(_c.set('#9C9A92'), heatShare);
    u.uBase.value = 0.07 + 0.08 * heatShare;
    u.uRimAlpha.value = 0.5 - 0.1 * heatShare;
    if (wt > 0.003 || wh > 0.003) this.ensureEdges();
    this.edgeMat.color.set(TWIN).lerp(_c.set('#8E8C84'), heatShare);
    this.edgeMat.opacity = 0.9 * wt + 0.32 * wh;
    for (const s of this.shells) {
      s.ghost.visible = showGhost;
      s.depth.visible = showGhost;
      if (s.edges) s.edges.visible = showGhost;
      const m = s.solid.material as THREE.MeshStandardMaterial;
      s.solid.visible = m.visible;
      s.solid.castShadow = m.opacity > 0.5;
    }
    if (this.boltMat) {
      const a = this.alerts[0]?.[kindIndex('mount')]?.alert ?? 0;
      this.boltMat.color.set('#B3B7BC');
      if (wt > 0) this.boltMat.color.lerp(_c.set('#3C5BEA'), wt);
      if (a > 0) this.boltMat.color.lerp(_c.set(alertHex(a)), 0.8);
      this.boltMat.emissive.set(a > 0 ? alertHex(a) : '#000000').multiplyScalar(a > 0 ? 0.2 : 0);
    }
  }

  /** Lab baseline: pale blueprint shells only, sitting just behind coincident surfaces of the test copy. */
  private ghostReady = false;
  private updateGhost() {
    if (this.ghostReady) return;
    this.ghostReady = true;
    const u = this.ghostMat.uniforms;
    u.uOpacity.value = 1;
    u.uFill.value.set('#E8EEFF');
    u.uRim.value.set('#4A6CFF');
    u.uBase.value = 0.06;
    u.uRimAlpha.value = 0.5;
    u.uPower.value = 2.3;
    this.ghostMat.polygonOffset = true;
    this.ghostMat.polygonOffsetFactor = 1;
    this.ghostMat.polygonOffsetUnits = 6;
    for (const s of this.shells) {
      s.solid.visible = false;
      s.solid.castShadow = false;
      s.ghost.visible = true;
      s.ghost.renderOrder = 5;
      s.depth.visible = false;
    }
    if (this.bolts) this.bolts.visible = false;
  }

  private updateRing(mode: string, sel: boolean, hover: boolean, time: number) {
    if (!this.opts.showRing) return;
    const col = MODE_COLOR[mode] ?? null;
    if (col) {
      this.ringMat.color.set(col);
      this.ringMat.opacity = 1;
      this.bandMat.color.set(col);
      // a steady band: the state shows by its colour, not by breathing
      this.bandMat.opacity = mode === 'maintenance' ? 0.35 : 0.28;
      this.ringBand.visible = true;
    } else {
      this.ringMat.color.set(sel ? (this.wTwin > 0.5 ? TWIN : INK) : hover ? MUTED : '#C9C6BB');
      this.ringMat.opacity = sel ? 0.42 : hover ? 0.75 : mode === 'powered_off' ? 0.45 : 0.9;
      this.ringBand.visible = false;
    }
  }

  private updateMarkers(sel: boolean, hoverJoint: number | null, selJoint: number | null, exploded: boolean, time: number) {
    if (!this.opts.showRing) {
      for (const jn of this.joints) jn.marker.visible = jn.hoverRing.visible = false;
      return;
    }
    // the marker is a steady ring in the finding's severity colour (no pulsing halo)
    this.markerMat.opacity = 0.95;
    this.pulseMat.opacity = 0;
    for (const jn of this.joints) {
      const f = this.jointFinding[jn.index];
      const open = jn.motion ? jn.motion.link.x > 0.25 : false;
      const show = !!f && !open && !(sel && this.wTwin + this.wHeat > 0.5);
      jn.marker.visible = show;
      jn.markerPulse.visible = false;
      if (show) {
        this.markerMat.color.set(f!.stage === 'failed' || f!.stage === 'critical' ? RED : f!.stage === 'degrading' ? ORANGE : AMBER);
        this.xrayMat.color.copy(this.markerMat.color);
      }
      jn.hoverRing.visible = this.opts.interactive && (sel || this.opts.pickJoints) && !open && (hoverJoint === jn.index || (selJoint === jn.index && !exploded)) && !show;
    }
  }

  /** Warm-up only: make every variant visible at once (solid, ghost, depth, edges, all internals). */
  warmAll() {
    if (!this.loaded) return;
    this.ensureEdges();
    for (const s of this.shells) {
      s.solid.visible = !this.opts.ghost;
      s.ghost.visible = true;
      s.depth.visible = !this.opts.ghost;
      if (s.edges) s.edges.visible = !this.opts.ghost;
    }
    if (this.opts.ghost) {
      this.updateGhost();
      return;
    }
    for (const jn of this.joints) {
      if (!jn.internals) {
        jn.internals = new JointInternals(jn.plan!, jn.motion!, this.envMap, () => false);
        jn.frame.add(jn.internals.root);
      }
      jn.internals.warm();
      jn.marker.visible = true;
      jn.hoverRing.visible = true;
    }
    if (this.bolts) this.bolts.visible = true;
    this.ringBand.visible = true;
  }

  /* ───────────────────────── picking ───────────────────────── */

  /** What a hit object stands for: a component, a joint, or the robot. `point` is the world hit point. */
  classify(obj: THREE.Object3D, point?: THREE.Vector3): { joint: number | null; kind: ComponentKind | null } {
    const pick = obj.userData.pick as { joint: number; kind: ComponentKind } | undefined;
    if (pick) return { joint: pick.joint, kind: pick.kind };
    if (typeof obj.userData.joint === 'number') return { joint: obj.userData.joint, kind: null };
    // the balancer meshes count as the balancer component when the robot is selected
    let o: THREE.Object3D | null = obj;
    while (o && o !== this.root) {
      if (o.name === 'balancer_cylinder' || o.name === 'balancer_piston') {
        if (this.focused() && this.robot.spec.joints[1]?.components.includes('balancer')) return { joint: 1, kind: 'balancer' };
        break;
      }
      o = o.parent;
    }
    if (point && this.focused()) return { joint: this.jointAt(point), kind: null };
    return { joint: null, kind: null };
  }

  /** This robot takes joint / part picks: it is the selected one, or a stage's own robot. */
  private focused(): boolean {
    return this.opts.interactive && (this.opts.pickJoints || useUi.getState().robotId === this.id);
  }

  /** Joint whose housing region (a little larger than the measured housing) contains a world point. */
  private jointAt(point: THREE.Vector3): number | null {
    let best: number | null = null;
    let bestScore = Infinity;
    for (const jn of this.joints) {
      _m4.copy(jn.frame.matrixWorld).invert();
      _v.copy(point).applyMatrix4(_m4);
      // generous along the axis: coaxial motors and covers sit beyond the measured gear housing
      const radial = Math.hypot(_v.x, _v.y) / (jn.R * 1.5);
      const axial = Math.abs(_v.z) / (jn.L / 2 + jn.R * 2);
      const score = Math.max(radial, axial);
      if (score <= 1 && score < bestScore) {
        bestScore = score;
        best = jn.index;
      }
    }
    return best;
  }

  /* ───────────────────────── focus ───────────────────────── */

  /** Exploded spread of the whole robot in the base frame: half the summed link offsets and their total length. */
  explodeSpread(out: THREE.Vector3): number {
    out.copy(this.explodeD).multiplyScalar(0.5);
    return this.explodeM * 0.5;
  }

  focus(joint: number | null, component: ComponentKind | null, out: Focus): boolean {
    this.root.updateWorldMatrix(true, false);
    if (joint === null || !this.joints[joint]) {
      out.center.copy(this.homeCenter).addScaledVector(this.explodeD, 0.5).applyMatrix4(this.root.matrixWorld);
      out.radius = this.homeRadius + this.explodeM * 0.5;
      return true;
    }
    const jn = this.joints[joint];
    jn.frame.updateWorldMatrix(true, false);
    const plan = jn.plan;
    const motion = jn.motion;
    if (!plan || !motion) {
      out.center.set(0, 0, 0).applyMatrix4(jn.frame.matrixWorld);
      out.radius = Math.max(jn.L, 2 * jn.R) * 1.3;
      return true;
    }
    if (component === 'balancer') {
      const cyl = this.links.get('balancer_cylinder');
      if (cyl) {
        cyl.moving.updateWorldMatrix(true, false);
        out.center.set(-0.1, 0, 0).applyMatrix4(cyl.moving.matrixWorld);
        out.radius = 0.5;
        return true;
      }
    }
    if (component === 'mount' && this.bolts) {
      const base = this.links.get(this.geo.links[0].name)!;
      base.moving.updateWorldMatrix(true, false);
      out.center.set(this.model === 'irb6700' ? -0.12 : 0, 0, this.boltLiftNow + 0.03).applyMatrix4(base.moving.matrixWorld);
      out.radius = this.model === 'irb6700' ? 0.75 : 0.16;
      return true;
    }
    if (component === 'cable' && plan.cable && jn.internals) {
      const span = jn.internals.cableSpan();
      out.center.set(span.r, 0, (span.a + span.b) / 2).applyMatrix4(jn.frame.matrixWorld);
      out.radius = Math.max(jn.R, (span.b - span.a) / 2 + jn.R * 0.3);
      return true;
    }
    let lo = Infinity;
    let hi = -Infinity;
    let rMax = 0;
    plan.pieces.forEach((p, i) => {
      if (component && p.kind !== component) return;
      const t = motion.pieceT(i);
      lo = Math.min(lo, t - p.h / 2);
      hi = Math.max(hi, t + p.h / 2);
      rMax = Math.max(rMax, p.r);
    });
    if (!component || lo === Infinity) {
      // whole joint: the housing plus the spread of its parts
      lo = Math.min(isFinite(lo) ? lo : 0, -jn.L / 2);
      hi = Math.max(isFinite(hi) ? hi : 0, jn.L / 2, motion.linkOffset() + plan.fit.childMin + jn.R * 0.4);
      const half = (hi - lo) / 2;
      out.center.set(0, 0, (lo + hi) / 2).applyMatrix4(jn.frame.matrixWorld);
      out.radius = Math.sqrt(half * half + 1.6 * jn.R * jn.R) * 1.05;
      return true;
    }
    const half = (hi - lo) / 2;
    out.center.set(0, 0, (lo + hi) / 2).applyMatrix4(jn.frame.matrixWorld);
    out.radius = Math.max(rMax, half) * 1.25 + jn.R * 0.15;
    return true;
  }

  /* ───────────────────────── overlay ───────────────────────── */

  private drawOverlay(camera: THREE.Camera) {
    if (!this.loaded || !this.labels) return;
    const ui = useUi.getState();
    const sel = ui.robotId === this.id;
    const { width, height } = this.size;
    _v.copy(this.homeCenter).applyMatrix4(this.root.matrixWorld);
    const camDist = _v.distanceTo(_v2.setFromMatrixPosition(camera.matrixWorld));

    // labels for the selected robot
    if (!sel || !ui.showLabels) {
      this.labels.update(EMPTY, camera, width, height, this.homeCenter, this.dt);
      return;
    }
    const specs = this.buildLabelSpecs(ui, camera, camDist);
    _v2.copy(this.homeCenter).addScaledVector(this.explodeD, 0.5).applyMatrix4(this.root.matrixWorld);
    this.labels.update(specs, camera, width, height, _v2, this.dt);
  }

  private specPool: LabelSpec[] = [];
  private buildLabelSpecs(ui: ReturnType<typeof useUi.getState>, camera: THREE.Camera, camDist: number): LabelSpec[] {
    const out: LabelSpec[] = [];
    let n = 0;
    const take = (): LabelSpec => {
      let s = this.specPool[n];
      if (!s) {
        s = { key: '', text: '', anchor: new THREE.Vector3(), emphasis: false, level: 0, fade: 1 };
        this.specPool[n] = s;
      }
      n++;
      s.sub = undefined;
      s.onClick = undefined;
      s.emphasis = false;
      s.level = 0;
      s.fade = 1;
      out.push(s);
      return s;
    };
    const far = this.homeRadius * 7 + 3;
    const distFade = THREE.MathUtils.clamp(1 - (camDist - far) / (far * 0.5), 0, 1);
    if (distFade <= 0) return out;
    const solid = this.wTwin + this.wHeat < 0.5;
    const explodedParts = (jn: JointNode) => {
      let m = 0;
      if (jn.motion) for (const p of jn.motion.pieces) m = Math.max(m, p.x);
      return m;
    };
    const labelled = this.labelled;
    labelled.clear();
    const click = (key: string, make: () => () => void) => {
      let f = this.clicks.get(key);
      if (!f) {
        f = make();
        this.clicks.set(key, f);
      }
      return f;
    };
    const addPart = (jn: JointNode, kind: ComponentKind, emphasise: boolean) => {
      if (!this.anchorFor(jn, kind, _v)) return;
      const s = take();
      s.key = `p${jn.index}:${kind}`;
      s.text = LABEL[kind] ?? kind;
      if (kind === 'gearbox') s.sub = jn.plan!.gear === 'rv' ? 'RV' : 'strain-wave';
      s.anchor.copy(_v);
      s.level = this.alerts[jn.index]?.[kindIndex(kind)]?.alert ?? 0;
      s.emphasis = emphasise || (ui.component === kind && ui.joint === jn.index);
      // balancer / mount anchors sit on their own surface: no self-occlusion test
      const ownSurface = kind === 'balancer' || kind === 'mount';
      s.fade = distFade * (solid && !ownSurface ? this.visibleFade(_v, camera) : 1);
      const id = this.id;
      const j = jn.index;
      s.onClick = click(s.key, () => () => useUi.getState().selectComponent(id, j, kind));
      labelled.add(s.key);
    };
    const kindsOf = (jn: JointNode): ComponentKind[] => jn.labelKinds;

    if (ui.exploded && ui.joint !== null && this.joints[ui.joint]) {
      const jn = this.joints[ui.joint];
      if (explodedParts(jn) > 0.35) for (const kind of kindsOf(jn)) addPart(jn, kind, false);
    } else if (ui.exploded && ui.joint === null) {
      for (const [kind, j] of ROBOT_LEVEL_LABELS) {
        const jn = this.joints[j];
        if (!jn || !kindsOf(jn).includes(kind) || explodedParts(jn) < 0.3) continue;
        addPart(jn, kind, false);
      }
    }
    // findings: an orange tag at the affected joint (unless its part already carries the label)
    for (const jn of this.joints) {
      const f = this.jointFinding[jn.index];
      if (!f || !isKind(f.component) || labelled.has(`p${jn.index}:${f.component}`)) continue;
      const kind = f.component as ComponentKind;
      if (!this.anchorFor(jn, kind, _v)) continue;
      const s = take();
      s.key = `f${jn.index}:${kind}`;
      s.text = `J${jn.index + 1} ${(LABEL[kind] ?? kind).toLowerCase()}`;
      s.anchor.copy(_v);
      s.level = Math.max(1, this.alerts[jn.index]?.[kindIndex(kind)]?.alert ?? 0);
      s.emphasis = ui.joint === jn.index;
      s.fade = distFade;
      const id = this.id;
      const j = jn.index;
      s.onClick = click(s.key, () => () => useUi.getState().selectComponent(id, j, kind));
    }
    // heat view: winding temperature per joint
    if (this.wHeat > 0.5) {
      for (const jn of this.joints) {
        const js = this.robot.state.joints[jn.index];
        if (!js) continue;
        _v.set(0, jn.R * 1.05, 0).applyMatrix4(jn.frame.matrixWorld);
        const s = take();
        s.key = `h${jn.index}`;
        s.text = `J${jn.index + 1}`;
        s.sub = `${Math.round(js.tempWinding)} °C`;
        s.anchor.copy(_v);
        const spec = this.robot.spec.joints[jn.index];
        s.level = !spec ? 0 : js.tempWinding >= spec.tempStopC ? 3 : js.tempWinding >= spec.tempWarnC ? 1 : 0;
        s.emphasis = ui.joint === jn.index;
        s.fade = distFade;
        const id = this.id;
        const j = jn.index;
        s.onClick = click(s.key, () => () => useUi.getState().selectJoint(id, j));
      }
    }
    // hovered joint (assembled): a quiet joint tag
    if (ui.hoverRobotId === this.id && ui.hoverJoint !== null && this.joints[ui.hoverJoint] && !(ui.exploded && ui.joint === ui.hoverJoint) && this.wHeat < 0.5) {
      const jn = this.joints[ui.hoverJoint];
      _v.set(0, jn.R * 1.15, 0).applyMatrix4(jn.frame.matrixWorld);
      const s = take();
      s.key = `j${jn.index}`;
      s.text = `J${jn.index + 1}`;
      s.sub = this.robot.spec.joints[jn.index]?.label ?? this.geo.joints[jn.index].label;
      s.anchor.copy(_v);
      s.fade = distFade;
    }
    return out;
  }

  /** World anchor for a component's label: on the rim of its main piece, in the joint frame. */
  private anchorFor(jn: JointNode, kind: ComponentKind, out: THREE.Vector3): boolean {
    const plan = jn.plan;
    const motion = jn.motion;
    if (!plan || !motion) return false;
    if (kind === 'balancer') {
      const cyl = this.links.get('balancer_cylinder');
      if (!cyl) return false;
      out.set(-0.12, 0, 0.17).applyMatrix4(cyl.moving.matrixWorld);
      return true;
    }
    if (kind === 'mount') {
      if (!this.bolts) return false;
      const base = this.links.get(this.geo.links[0].name)!;
      const p = this.model === 'irb6700' ? [-0.545, -0.285, 0.08] : [0.057, -0.057, 0.03];
      out.set(p[0], p[1], p[2] + this.boltLiftNow).applyMatrix4(base.moving.matrixWorld);
      return true;
    }
    if (kind === 'cable') {
      if (!plan.cable || !jn.internals) return false;
      const span = jn.internals.cableSpan();
      out.set(span.r + jn.R * 0.12, 0, (span.a + span.b) / 2).applyMatrix4(jn.frame.matrixWorld);
      return true;
    }
    const prefer: Record<string, string[]> = {
      motor: ['stator'],
      gearbox: plan.gear === 'rv' ? ['pin-ring', 'disc-a'] : ['circular-spline', 'flexspline'],
      bearing: ['bearing'],
      encoder: ['encoder'],
      brake: ['brake-body', 'brake-disc'],
    };
    const names = prefer[kind];
    if (!names) return false;
    const i = plan.pieces.findIndex((p) => names.includes(p.name));
    if (i < 0) return false;
    const p = plan.pieces[i];
    out.set(0, (PIECE_RADIUS[p.name] ?? 0.5) * plan.R * 0.92, motion.pieceT(i)).applyMatrix4(jn.frame.matrixWorld);
    return true;
  }

  /** True when the robot's own shell blocks the straight line from `from` to within `margin` of `to`. */
  blocked(from: THREE.Vector3, to: THREE.Vector3, margin: number): boolean {
    _dir.copy(to).sub(from);
    const d = _dir.length();
    if (d <= margin) return false;
    _ray.set(from, _dir.multiplyScalar(1 / d));
    _ray.far = d - margin;
    return _ray.intersectObjects(this.shellSolids(), false).length > 0;
  }

  /** Measured housing radius of a joint (m). */
  jointRadius(joint: number): number {
    return this.joints[joint]?.R ?? 0.1;
  }

  /** Joint axis (s·axis, the direction the joint opens) in world space. */
  jointAxisWorld(joint: number, out: THREE.Vector3): THREE.Vector3 {
    const jn = this.joints[joint];
    if (!jn) return out.set(0, 1, 0);
    jn.frame.updateWorldMatrix(true, false);
    return out.setFromMatrixColumn(jn.frame.matrixWorld, 2).normalize();
  }

  /** 1 when the anchor is in clear view, dimmer when the robot's own shell is in front of it. */
  private visibleFade(anchor: THREE.Vector3, camera: THREE.Camera): number {
    _v2.setFromMatrixPosition(camera.matrixWorld);
    const dist = _v2.distanceTo(anchor);
    _dir.copy(anchor).sub(_v2).normalize();
    _ray.set(_v2, _dir);
    _ray.far = Math.max(0, dist - 0.07);
    const hits = _ray.intersectObjects(this.shellSolids(), false);
    return hits.length ? 0.32 : 1;
  }

  private solidsCache: THREE.Object3D[] | null = null;
  private shellSolids(): THREE.Object3D[] {
    if (!this.solidsCache) this.solidsCache = this.shells.filter((s) => s.solid.geometry.boundsTree).map((s) => s.solid);
    return this.solidsCache;
  }

  /* ───────────────────────── teardown ───────────────────────── */

  private disposed = false;
  dispose() {
    this.disposed = true;
    this.root.removeFromParent();
    this.solidMats.forEach((e) => e.mat.dispose());
    this.ghostMat.dispose();
    this.depthMat.dispose();
    this.edgeMat.dispose();
    this.ringMat.dispose();
    this.bandMat.dispose();
    this.markerMat.dispose();
    this.pulseMat.dispose();
    this.xrayMat.dispose();
    this.hoverMat.dispose();
    this.boltMat?.dispose();
    (this.contact.material as THREE.Material).dispose();
    (this.hook.material as THREE.Material).dispose();
    this.tool?.dispose();
    for (const jn of this.joints) jn.internals?.dispose();
    this.labels?.dispose();
    this.layer?.release();
  }
}

const EMPTY: LabelSpec[] = [];

/** Geometry shared by every rig (rings, markers, proxies, bolts): created once, never disposed. */
const sharedGeo = new Map<string, THREE.BufferGeometry>();
function shared(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = sharedGeo.get(key);
  if (!g) {
    g = make();
    sharedGeo.set(key, g);
  }
  return g;
}
const ROBOT_LEVEL_LABELS = Object.entries(ROBOT_LEVEL_LABEL_JOINT) as [ComponentKind, number][];
const ALL_KINDS: ComponentKind[] = ['motor', 'gearbox', 'bearing', 'encoder', 'brake', 'cable', 'balancer', 'mount'];
const NO_ALERT: KindState = { alert: 0, dim: 0 };
function kindIndex(kind: ComponentKind): number {
  return ALL_KINDS.indexOf(kind);
}
function isKind(c: Finding['component']): c is ComponentKind {
  return (ALL_KINDS as string[]).includes(c);
}
function stageRank(s: Finding['stage']): number {
  return s === 'failed' ? 3 : s === 'critical' ? 2 : s === 'degrading' ? 1 : 0;
}

const standCache = new Map<string, [THREE.BufferGeometry, string][]>();
/** Stand geometry in the robot base frame (base at z = 0, floor at z = −height). */
function standGeometry(model: RobotModelId, height: number): [THREE.BufferGeometry, string][] {
  const key = `${model}:${height.toFixed(3)}`;
  let out = standCache.get(key);
  if (out) return out;
  const roundedBox = (w: number, d: number, h: number, r: number, z0: number) => {
    const s = new THREE.Shape();
    const a = w / 2;
    const b = d / 2;
    s.moveTo(-a + r, -b);
    s.lineTo(a - r, -b);
    s.quadraticCurveTo(a, -b, a, -b + r);
    s.lineTo(a, b - r);
    s.quadraticCurveTo(a, b, a - r, b);
    s.lineTo(-a + r, b);
    s.quadraticCurveTo(-a, b, -a, b - r);
    s.lineTo(-a, -b + r);
    s.quadraticCurveTo(-a, -b, -a + r, -b);
    // the bevel grows the extrusion by `bt` at both ends: keep the total inside [z0, z0 + h]
    const bt = Math.min(0.004, h / 4);
    const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * bt, bevelEnabled: true, bevelThickness: bt, bevelSize: Math.min(0.004, r / 2), bevelOffset: -Math.min(0.004, r / 2), bevelSegments: 2, curveSegments: 6 });
    g.translate(0, 0, z0 + bt);
    g.deleteAttribute('uv');
    return g;
  };
  if (model === 'ur10e' && height > 0.05) {
    const z = -height;
    const bolts: THREE.BufferGeometry[] = [];
    for (const [x, y] of [[0.18, 0.18], [-0.18, 0.18], [0.18, -0.18], [-0.18, -0.18]]) bolts.push(new THREE.CylinderGeometry(0.011, 0.011, 0.012, 6).rotateX(Math.PI / 2).translate(x, y, z + 0.024));
    out = [
      [roundedBox(0.2, 0.2, height - 0.04, 0.022, z + 0.02), 'stand_paint'],
      [mergeAll([roundedBox(0.46, 0.46, 0.02, 0.012, z), roundedBox(0.3, 0.3, 0.02, 0.01, -0.02)]), 'stand_steel'],
      [mergeAll(bolts), 'stand_steel'],
    ];
  } else if (model === 'irb6700') {
    out = [[roundedBox(1.3, 0.98, 0.016, 0.03, 0.0005).translate(-0.125, 0, 0), 'stand_steel']];
  } else out = [];
  standCache.set(key, out);
  return out;
}

function mergeAll(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  // tiny local merge (all inputs share the same attribute layout)
  let count = 0;
  let icount = 0;
  for (const g of list) {
    count += g.getAttribute('position').count;
    icount += g.index ? g.index.count : g.getAttribute('position').count;
  }
  const pos = new Float32Array(count * 3);
  const nor = new Float32Array(count * 3);
  const idx = new Uint32Array(icount);
  let vo = 0;
  let io = 0;
  for (const g of list) {
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    for (let i = 0; i < p.count; i++) {
      pos[(vo + i) * 3] = p.getX(i);
      pos[(vo + i) * 3 + 1] = p.getY(i);
      pos[(vo + i) * 3 + 2] = p.getZ(i);
      nor[(vo + i) * 3] = n.getX(i);
      nor[(vo + i) * 3 + 1] = n.getY(i);
      nor[(vo + i) * 3 + 2] = n.getZ(i);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx[io + i] = g.index.getX(i) + vo;
    else for (let i = 0; i < p.count; i++) idx[io + i] = vo + i;
    io += g.index ? g.index.count : p.count;
    vo += p.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeBoundingSphere();
  return out;
}
