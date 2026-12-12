/**
 * StageView — the 3D twin viewer behind <RobotStage>: one robot (plus an optional lab ghost) on the
 * studio floor, drawn by the shared SceneHost into this view's own 2D canvas.
 *
 * Camera choreography (driven by `useUi` when `ui.robotId === robotId`):
 *  - robot level: a three-quarter framing of the whole robot (bounding sphere fitted to the container's
 *    aspect, comfortable margin); the framing grows smoothly with the exploded view;
 *  - joint / component: a 0.7–1.1 s eased, slightly arced glide to orbit the joint / part, ending on a
 *    view that sees the parts' row from the side and is not blocked by the robot's own shell; the target
 *    then follows `getFocus` through a low-pass so the arm's motion never jitters the camera;
 *  - opened on a part (a finding): wide on the whole robot, a 0.4 s settle (skipped when this robot's
 *    twin was already opened this session), then a 0.9 s ease-in-out flight to the part;
 *  - any input cancels a glide (pointer down, wheel: the damped orbit carries on from there) or
 *    completes it at once (a key); with reduced motion every move is a cut;
 *  - deselect glides back out; `reframeTick` re-frames; slow auto-orbit when `ui.autoOrbit` and idle;
 *  - free damped orbit / pan / zoom (`interactive`), clamped above the floor and outside the robot.
 */
import * as THREE from 'three';
import type { ComponentKind, RobotModelId, RobotSim } from '../sim/contract';
import { getEngine } from '../app/runtime';
import { useUi } from '../app/uiStore';
import { getHost, type HostView } from './host';
import { OrbitRig } from './orbit';
import { RobotRig, sourceRobotId, type Focus } from './robot/rig';
import { PAPER } from './robot/look';
import { makeFloor, makeLettering, makeLights, makeShadowCatcher, type FloorUniforms, type LightRig } from './studio';

export interface StageProps {
  robotId: string;
  ghostRobotId: string | null;
  interactive: boolean;
  compact: boolean;
}

/** Per model: reach and height (m) of the set, default view (robot-frame azimuth, elevation in degrees). */
export const MODEL_SET: Record<RobotModelId, { reach: number; height: number; az: number; el: number; fade: [number, number]; headroom: number; ring: number; letter: number }> = {
  // headroom: how far the arm rises above its home bounds during its cycle (m)
  irb6700: { reach: 2.8, height: 2.5, az: 38, el: 13, fade: [5, 17], headroom: 0.1, ring: 1.08, letter: 0.34 },
  ur10e: { reach: 1.45, height: 1.75, az: 218, el: 15, fade: [3, 10], headroom: 0.38, ring: 0.44, letter: 0.2 },
};

/** camera azimuth (camera-controls convention) of a robot-frame horizontal direction at `deg`. */
export function azOfRobotDir(deg: number): number {
  const a = THREE.MathUtils.degToRad(deg);
  return Math.atan2(Math.cos(a), -Math.sin(a));
}

/** On-screen movement: the system's ease-in-out (quart, like cubic-bezier(0.77, 0, 0.175, 1)). */
const easeInOut = (t: number) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2);
/** Settle on the wide view before flying to a flagged part, and the flight itself (s). */
const INTRO_SETTLE = 0.4;
const INTRO_FLIGHT = 0.9;
/** Robots whose twin already played the wide-then-part intro this session: repeat opens fly at once. */
const introPlayed = new Set<string>();
const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

const _raw: Focus = { center: new THREE.Vector3(), radius: 1 };
const _wide: Focus = { center: new THREE.Vector3(), radius: 1 };
const _v = new THREE.Vector3();
const _axis = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _ndc = new THREE.Vector2();
const OFFSETS = [0, 0.45, -0.45, 0.9, -0.9, 1.35, -1.35, 1.9, -1.9, Math.PI];
const POLARS = [1.2, 1.38, 0.98];

interface Glide {
  /** Level the glide ends on (for completing it at once). */
  joint: number | null;
  t0: number;
  dur: number;
  from: THREE.Vector3;
  az0: number;
  daz: number;
  pol0: number;
  pol1: number;
  d0: number;
  arc: number;
}

/** Dev-only handle for inspection from the console / screenshot scripts. */
const stages = new Set<StageView>();
if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__reefStages = stages;

export class StageView implements HostView {
  readonly kind = 'stage' as const;
  readonly canvas: HTMLCanvasElement;
  onScreen = false;
  cssW = 0;
  cssH = 0;
  pw = 0;
  ph = 0;
  lastDraw = 0;

  private ctx: CanvasRenderingContext2D;
  private host = getHost();
  private scene = new THREE.Scene();
  private plant = new THREE.Group();
  private camera = new THREE.PerspectiveCamera(30, 1, 0.05, 200);
  private orbit: OrbitRig;
  private floor: { mesh: THREE.Mesh; uniforms: FloorUniforms };
  private catcher: THREE.Mesh;
  private lights: LightRig;
  private lettering: { mesh: THREE.Mesh; dispose(): void } | null = null;
  private letterKey = '';
  private props: StageProps = { robotId: '', ghostRobotId: null, interactive: true, compact: false };
  private rig: RobotRig | null = null;
  private ghost: RobotRig | null = null;
  private checkClock = 0;
  private modelSet: (typeof MODEL_SET)[RobotModelId] | null = null;

  /* camera choreography */
  private fc = new THREE.Vector3();
  private fcVel = new THREE.Vector3();
  private fr = 1;
  private frVel = 0;
  private framed = false;
  private key = '';
  private tick = -1;
  private glide: Glide | null = null;
  private glideFrom = new THREE.Vector3();

  /* picking */
  private raycaster = new THREE.Raycaster();
  private hits: THREE.Intersection[] = [];
  private px = 0;
  private py = 0;
  private hoverDirty = false;
  private inside = false;
  private click = false;
  private dbl = false;
  private downX = 0;
  private downY = 0;
  private engaged = false;

  constructor(readonly el: HTMLElement) {
    this.canvas = document.createElement('canvas');
    this.canvas.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;display:block;border-radius:inherit';
    el.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d', { alpha: false })!;
    this.scene.background = new THREE.Color(PAPER);
    this.plant.rotation.x = -Math.PI / 2;
    this.scene.add(this.plant);
    this.floor = makeFloor();
    this.catcher = makeShadowCatcher(1, 0.2);
    this.lights = makeLights(2048);
    this.scene.add(this.floor.mesh, this.catcher, this.lights.group);
    this.orbit = new OrbitRig(this.camera);
    this.orbit.onInput = () => {
      this.glide = null;
    };
    // input on the element: the 2D canvas or the shared WebGL canvas (primary stage) sits inside it
    this.orbit.attach(el);
    el.addEventListener('pointermove', this.onMove);
    el.addEventListener('pointerleave', this.onLeave);
    el.addEventListener('pointerdown', this.onDown);
    el.addEventListener('pointerup', this.onUp);
    el.addEventListener('dblclick', this.onDbl);
    window.addEventListener('keydown', this.onKey);
    this.host.add(this);
    if (import.meta.env.DEV) stages.add(this);
  }

  setProps(p: StageProps) {
    const robotChanged = p.robotId !== this.props.robotId;
    const ghostChanged = p.ghostRobotId !== this.props.ghostRobotId;
    this.props = { ...p };
    if (robotChanged) {
      this.dropRig();
      this.framed = false;
    }
    if (ghostChanged) this.dropGhost();
    this.orbit.enabled = p.interactive;
    this.el.style.cursor = p.interactive ? 'grab' : 'default';
    if (this.lettering && p.compact) this.lettering.mesh.visible = false;
    this.updateWheel();
  }

  /** Primary stage: the shared WebGL canvas replaces this view's own canvas. */
  setDirect(on: boolean) {
    this.canvas.style.display = on ? 'none' : 'block';
  }

  resized() {
    this.canvas.width = this.pw;
    this.canvas.height = this.ph;
    this.host.sizePrimary();
    this.camera.aspect = this.cssW / Math.max(1, this.cssH);
    this.camera.updateProjectionMatrix();
    this.orbit.setViewport(this.cssW, this.cssH);
    this.rig?.setViewport(this.cssW, this.cssH);
    this.updateWheel();
    // draw at once so a resize never shows a cleared canvas
    if (this.onScreen && this.pw > 1) this.frame(this.host.now(), 0);
  }

  /** A stage that is most of the window owns the wheel; a smaller one takes it after a click inside. */
  private updateWheel() {
    const big = this.cssH >= window.innerHeight * 0.55;
    this.orbit.wheelEnabled = this.props.interactive && (big || this.engaged);
  }

  /* ── robots ── */

  private resolve(id: string): RobotSim | null {
    try {
      return getEngine().getRobot(id) ?? null;
    } catch {
      return null;
    }
  }

  private dropRig() {
    this.rig?.dispose();
    this.rig = null;
    this.modelSet = null;
  }

  private dropGhost() {
    this.ghost?.dispose();
    this.ghost = null;
  }

  private ensureRobots() {
    // re-check identity twice a second (lab copies are replaced when the lab re-opens)
    this.checkClock -= 1;
    const check = this.checkClock <= 0;
    if (check) this.checkClock = 30;
    const { robotId, ghostRobotId } = this.props;
    if (!this.rig || (check && this.resolve(robotId) !== this.rig.robot)) {
      const r = robotId ? this.resolve(robotId) : null;
      if (this.rig && r !== this.rig.robot) this.dropRig();
      if (r && !this.rig) {
        this.rig = new RobotRig(r, this.host.envMap, { atOrigin: true, pickJoints: true, interactive: this.props.interactive, labelContainer: this.el });
        this.rig.setViewport(this.cssW, this.cssH);
        this.plant.add(this.rig.root);
        this.setupSet(r);
      }
    }
    if (ghostRobotId) {
      if (!this.ghost || (check && this.resolve(ghostRobotId) !== this.ghost.robot)) {
        const g = this.resolve(ghostRobotId);
        if (this.ghost && g !== this.ghost.robot) this.dropGhost();
        if (g && !this.ghost) {
          this.ghost = new RobotRig(g, this.host.envMap, { atOrigin: true, ghost: true, interactive: false });
          this.plant.add(this.ghost.root);
        }
      }
    } else if (this.ghost) this.dropGhost();
  }

  private setupSet(r: RobotSim) {
    const set = MODEL_SET[r.model];
    this.modelSet = set;
    this.lights.fit(set.reach, set.height);
    this.catcher.scale.set(set.reach * 4.2, 1, set.reach * 4.2);
    this.floor.uniforms.uFade.value.set(set.fade[0], set.fade[1]);
    // floor lettering (full-size stages only)
    const src = sourceRobotId(r.id);
    const lab = r.id.startsWith('LAB:') ? (r.id.endsWith(':base') ? ' BASELINE' : ' TEST') : '';
    const text = `${src}${lab}`;
    const model = `${r.spec.brand} ${r.spec.displayName}`;
    if (`${text}|${model}` !== this.letterKey) {
      this.lettering?.dispose();
      if (this.lettering) this.scene.remove(this.lettering.mesh);
      this.letterKey = `${text}|${model}`;
      this.lettering = makeLettering(text, model, this.host.renderer, set.letter);
      // on the floor just outside the status ring, in front of the robot, reading towards the default camera
      const az = azOfRobotDir(set.az);
      const d = set.ring + set.letter * 0.9;
      this.lettering.mesh.position.set(Math.sin(az) * d, 0.002, Math.cos(az) * d);
      this.lettering.mesh.rotation.y = az;
      this.scene.add(this.lettering.mesh);
    }
    if (this.lettering) this.lettering.mesh.visible = !this.props.compact;
  }

  /* ── camera ── */

  private fitDist(radius: number): number {
    const vfov = THREE.MathUtils.degToRad(this.camera.fov);
    const aspect = this.cssW / Math.max(1, this.cssH);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect);
    const margin = this.props.compact ? 0.98 : 1.1;
    return (radius * margin) / Math.sin(Math.min(vfov, hfov) / 2);
  }

  /** The framed sphere for the current level. */
  private levelRadius(joint: number | null, raw: number): number {
    return joint === null ? raw : raw * 0.86;
  }

  /**
   * The whole robot on its stand, floor to the top of its home pose, plus the exploded spread: a stable
   * sphere (it does not follow the arm's motion), world space.
   */
  private robotSphere(rig: RobotRig, out: Focus) {
    const b = rig.geo.bounds;
    const ped = rig.robot.base.pos[2];
    const top = ped + b.max[2] + (this.modelSet?.headroom ?? 0);
    // full-size stages leave room in front for the floor lettering; compact ones frame tighter
    const compact = this.props.compact;
    const r = 0.5 * Math.hypot(b.max[0] - b.min[0], b.max[1] - b.min[1], top) * (compact ? 0.84 : 0.9);
    const m = rig.explodeSpread(_v);
    // robot frame (x, y, z) → world (x, z, −y)
    out.center.set((b.min[0] + b.max[0]) / 2 + _v.x, top * (compact ? 0.48 : 0.4) + _v.z, -((b.min[1] + b.max[1]) / 2 + _v.y));
    out.radius = r + m;
  }

  private startGlide(time: number, joint: number | null, comp: ComponentKind | null, reframe: boolean) {
    const o = this.orbit;
    const set = this.modelSet!;
    let az1 = o.az;
    let pol1 = Math.PI / 2 - THREE.MathUtils.degToRad(set.el);
    if (joint === null) {
      if (reframe || !this.framed) az1 = azOfRobotDir(set.az);
    } else {
      [az1, pol1] = this.clearView(joint, comp);
    }
    o.pan.set(0, 0, 0);
    o.zoom = 1;
    const reduced = reducedMotion();
    if (!this.framed) {
      this.framed = true;
      if (joint === null || reduced) {
        // first frame (or reduced motion): no glide, start on the framing
        o.snap(this.fc, az1, pol1, this.fitDist(this.levelRadius(joint, this.fr)));
        this.glide = null;
        return;
      }
      // Opened on a joint or part (a finding): start wide on the whole robot, settle a moment, then fly
      // in to the part, so it is clear where on the machine it sits. Repeat opens fly at once.
      const seen = introPlayed.has(this.props.robotId);
      introPlayed.add(this.props.robotId);
      this.robotSphere(this.rig!, _wide);
      const polWide = Math.PI / 2 - THREE.MathUtils.degToRad(set.el);
      o.snap(_wide.center, azOfRobotDir(set.az), polWide, this.fitDist(_wide.radius) * 1.12);
      [az1, pol1] = this.clearView(joint, comp);
      this.glideFrom.copy(o.target);
      this.glide = {
        joint,
        t0: time + (seen ? 0 : INTRO_SETTLE),
        dur: INTRO_FLIGHT,
        from: this.glideFrom,
        az0: o.az,
        daz: wrap(az1 - o.az),
        pol0: o.pol,
        pol1,
        d0: o.dist,
        arc: 0.08,
      };
      return;
    }
    if (reduced) {
      // a cut to the new framing
      this.fc.copy(_raw.center);
      this.fcVel.set(0, 0, 0);
      this.fr = _raw.radius;
      this.frVel = 0;
      o.snap(this.fc, az1, pol1, this.fitDist(this.levelRadius(joint, this.fr)));
      this.glide = null;
      return;
    }
    const daz = wrap(az1 - o.az);
    const d1 = this.fitDist(this.levelRadius(joint, this.fr));
    const span = Math.min(1, Math.abs(daz) / Math.PI + Math.abs(Math.log(d1 / o.dist)) / 3);
    this.glideFrom.copy(o.target);
    this.glide = { joint, t0: time, dur: 0.7 + 0.4 * span, from: this.glideFrom, az0: o.az, daz, pol0: o.pol, pol1, d0: o.dist, arc: 0.05 + 0.08 * span };
  }

  /** Complete a running glide at once (a key was pressed: keyboard actions never animate). */
  private finishGlide() {
    const g = this.glide;
    if (!g) return;
    this.glide = null;
    this.orbit.snap(this.fc, g.az0 + g.daz, g.pol1, this.fitDist(this.levelRadius(g.joint, this.fr)));
  }

  /**
   * End view for a joint / part: sees the row of parts from the side (≈ 70° from the joint axis), is not
   * blocked by the robot's own shell, and stays close to the current azimuth.
   */
  private clearView(joint: number, comp: ComponentKind | null): [number, number] {
    const rig = this.rig!;
    const o = this.orbit;
    rig.jointAxisWorld(joint, _axis);
    rig.focus(joint, comp, _raw);
    if (comp) _raw.radius = Math.max(_raw.radius, rig.jointRadius(joint) * 1.8);
    const dist = this.fitDist(_raw.radius);
    // a whole joint is seen at ≈ 70° to its axis (the row of parts in perspective); a single part
    // almost square-on, so its neighbours along the axis do not cover it
    const wantAlong = comp ? 0.1 : 0.34;
    let best = o.az;
    let bestPol = 1.2;
    let bestScore = Infinity;
    for (const off of OFFSETS) {
      for (const pol of POLARS) {
        const az = o.az + off;
        _dir.set(Math.sin(pol) * Math.sin(az), Math.cos(pol), Math.sin(pol) * Math.cos(az));
        _v.copy(_raw.center).addScaledVector(_dir, dist);
        if (_v.y < 0.1) continue;
        const blocked = rig.blocked(_v, _raw.center, _raw.radius * 0.7);
        const along = Math.abs(_dir.dot(_axis));
        const score = (blocked ? 10 : 0) + Math.abs(along - wantAlong) * 2 + (Math.abs(off) / Math.PI) * 0.9 + Math.abs(pol - 1.2) * 0.4;
        if (score < bestScore) {
          bestScore = score;
          best = az;
          bestPol = pol;
        }
      }
    }
    return [best, bestPol];
  }

  private camera_(time: number, dt: number) {
    const rig = this.rig!;
    const ui = useUi.getState();
    const mine = ui.robotId === this.props.robotId;
    const joint = mine ? ui.joint : null;
    const comp = mine && joint !== null ? ui.component : null;
    const key = joint === null ? 'r' : comp ? `c${joint}:${comp}` : `j${joint}`;

    // focus with a low-pass, so the arm's motion never jitters the camera
    if (joint === null) this.robotSphere(rig, _raw);
    else {
      rig.focus(joint, comp, _raw);
      // a part is framed with its neighbours in view, never from a few centimetres
      if (comp) _raw.radius = Math.max(_raw.radius, rig.jointRadius(joint) * 1.8);
    }
    if (!this.framed) {
      this.fc.copy(_raw.center);
      this.fr = _raw.radius;
      this.fcVel.set(0, 0, 0);
      this.frVel = 0;
    } else {
      const st = joint === null ? 0.35 : 0.3;
      dampVec(this.fc, _raw.center, this.fcVel, st, dt);
      this.fr = damp(this.fr, _raw.radius, this.frVel, st, dt);
      this.frVel = _dv;
    }
    if (key !== this.key || ui.reframeTick !== this.tick || !this.framed) {
      const reframe = key === this.key && ui.reframeTick !== this.tick;
      this.key = key;
      this.tick = ui.reframeTick;
      this.startGlide(time, joint, comp, reframe);
    }

    const o = this.orbit;
    const set = this.modelSet!;
    const robotR = this.fitDist(set.reach);
    o.minDist = joint === null ? Math.max(0.6, set.reach * 0.45) : 0.25;
    o.maxDist = robotR * 3.5;
    const fit = this.fitDist(this.levelRadius(joint, this.fr));
    const g = this.glide;
    if (g) {
      const t = Math.max(0, Math.min(1, (time - g.t0) / g.dur));
      const e = easeInOut(t);
      o.target.lerpVectors(g.from, this.fc, e);
      o.az = g.az0 + g.daz * e;
      o.pol = g.pol0 + (g.pol1 - g.pol0) * e - g.arc * Math.sin(Math.PI * t);
      o.dist = Math.exp(Math.log(g.d0) + (Math.log(fit) - Math.log(g.d0)) * e);
      o.targetGoal.copy(o.target);
      o.azGoal = o.az;
      o.polGoal = g.pol0 + (g.pol1 - g.pol0) * e;
      o.distGoal = o.dist;
      o.idle += dt;
      o.place();
      if (t >= 1) this.glide = null;
    } else {
      o.targetGoal.copy(this.fc).add(o.pan);
      // keep the pan near the robot and the target above the floor
      const lim = set.reach * 1.3;
      o.targetGoal.x = Math.max(-lim, Math.min(lim, o.targetGoal.x));
      o.targetGoal.z = Math.max(-lim, Math.min(lim, o.targetGoal.z));
      o.targetGoal.y = Math.max(0.05, Math.min(set.height * 1.4, o.targetGoal.y));
      o.distGoal = fit * o.zoom;
      if (ui.autoOrbit && o.idle > 3 && !o.dragging && !reducedMotion()) o.azGoal += (joint === null ? 0.055 : 0.09) * dt;
      o.update(dt);
    }
    this.camera.near = Math.max(0.01, o.dist * 0.012);
    this.camera.far = o.dist * 30 + 60;
    this.camera.updateProjectionMatrix();
  }

  /* ── picking ── */

  private onMove = (e: PointerEvent) => {
    this.px = e.clientX;
    this.py = e.clientY;
    this.inside = true;
    this.hoverDirty = true;
  };
  private onLeave = () => {
    this.inside = false;
    this.hoverDirty = true;
    if (this.engaged) {
      this.engaged = false;
      this.updateWheel();
    }
  };
  private onDown = (e: PointerEvent) => {
    this.downX = e.clientX;
    this.downY = e.clientY;
    // a press hands the camera to the user: the glide stops, the damped orbit carries on from here
    if (this.glide && this.props.interactive) this.glide = null;
    if (!this.engaged) {
      this.engaged = true;
      this.updateWheel();
    }
  };
  private onUp = (e: PointerEvent) => {
    if (e.button !== 0 || this.orbit.dragging) return;
    if (Math.hypot(e.clientX - this.downX, e.clientY - this.downY) > 5) return;
    this.px = e.clientX;
    this.py = e.clientY;
    this.click = true;
  };
  private onKey = (e: KeyboardEvent) => {
    if (!this.glide || !this.onScreen || e.repeat) return;
    if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') return;
    this.finishGlide();
  };
  private onDbl = (e: MouseEvent) => {
    this.px = e.clientX;
    this.py = e.clientY;
    this.dbl = true;
  };

  private pick() {
    const rig = this.rig;
    if (!rig || !this.props.interactive) return;
    if (!this.hoverDirty && !this.click && !this.dbl) return;
    const ui = useUi.getState();
    const id = this.props.robotId;
    let joint: number | null = null;
    let kind: ComponentKind | null = null;
    let hit = false;
    if (this.inside || this.click || this.dbl) {
      const r = this.el.getBoundingClientRect();
      _ndc.set(((this.px - r.left) / r.width) * 2 - 1, -((this.py - r.top) / r.height) * 2 + 1);
      this.raycaster.setFromCamera(_ndc, this.camera);
      this.hits.length = 0;
      this.raycaster.intersectObject(rig.root, true, this.hits);
      const h = this.hits[0];
      if (h) {
        hit = true;
        const c = rig.classify(h.object, h.point);
        joint = c.joint;
        kind = c.kind;
      }
    }
    if (this.hoverDirty) {
      this.hoverDirty = false;
      if (hit) {
        if (ui.hoverRobotId !== id || ui.hoverJoint !== joint) ui.setHover(id, joint);
      } else if (ui.hoverRobotId === id) ui.setHover(null);
      this.el.style.cursor = hit ? 'pointer' : 'grab';
    }
    if (this.click) {
      this.click = false;
      if (hit) {
        if (kind && joint !== null) ui.selectComponent(id, joint, kind);
        else if (joint !== null) ui.selectJoint(id, joint);
        else if (ui.robotId !== id || ui.joint !== null) ui.selectRobot(id);
      }
    }
    if (this.dbl) {
      this.dbl = false;
      if (!hit) {
        // empty floor: back to the whole robot
        ui.selectRobot(id);
        ui.setExploded(false);
      }
    }
  }

  /* ── frame ── */

  frame(time: number, dt: number) {
    this.lastDraw = time;
    this.ensureRobots();
    const rig = this.rig;
    if (rig && rig.loaded && this.modelSet) {
      rig.update(time, dt);
      this.ghost?.update(time, dt);
      this.camera_(time, dt);
      this.pick();
    } else {
      // nothing broken while loading: the empty studio
      this.camera.position.set(0, 2, 7);
      this.camera.lookAt(0, 1, 0);
    }
    if (this.ghost) this.ghost.root.visible = this.ghost.loaded && !!rig?.loaded;
    this.host.draw(this.scene, this.camera, this.pw, this.ph, this.ctx);
  }

  dispose() {
    if (import.meta.env.DEV) stages.delete(this);
    this.host.remove(this);
    this.orbit.detach();
    this.el.removeEventListener('pointermove', this.onMove);
    this.el.removeEventListener('pointerleave', this.onLeave);
    this.el.removeEventListener('pointerdown', this.onDown);
    this.el.removeEventListener('pointerup', this.onUp);
    this.el.removeEventListener('dblclick', this.onDbl);
    window.removeEventListener('keydown', this.onKey);
    const ui = useUi.getState();
    if (ui.hoverRobotId === this.props.robotId) ui.setHover(null);
    this.dropRig();
    this.dropGhost();
    this.lights.dispose();
    (this.floor.mesh.material as THREE.Material).dispose();
    (this.catcher.material as THREE.Material).dispose();
    this.lettering?.dispose();
    this.canvas.remove();
  }
}

/* critically damped smoothing (stable for any dt); the new velocity is left in `_dv` */
let _dv = 0;
function damp(x: number, target: number, v: number, smoothTime: number, dt: number): number {
  const omega = 2 / smoothTime;
  const xx = omega * dt;
  const exp = 1 / (1 + xx + 0.48 * xx * xx + 0.235 * xx * xx * xx);
  const change = x - target;
  const temp = (v + omega * change) * dt;
  _dv = (v - omega * temp) * exp;
  return target + (change + temp) * exp;
}

function dampVec(x: THREE.Vector3, target: THREE.Vector3, v: THREE.Vector3, smoothTime: number, dt: number) {
  x.x = damp(x.x, target.x, v.x, smoothTime, dt);
  v.x = _dv;
  x.y = damp(x.y, target.y, v.y, smoothTime, dt);
  v.y = _dv;
  x.z = damp(x.z, target.z, v.z, smoothTime, dt);
  v.z = _dv;
}
