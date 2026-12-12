/**
 * ThumbView — the small live picture behind <RobotThumb>. Not interactive; the robot moves in real
 * time with its status ring and finding pulse. Every thumb of a model uses the same camera (robot-frame
 * three-quarter view fitted to the model's bounds and the box's aspect), so a grid of cards looks orderly.
 *
 * All thumbs share ONE studio scene (floor, shadow catcher, light rig, one shadow map): right before a
 * thumb is drawn its robot is put into the shared scene, drawn by the host into the thumb's own 2D
 * canvas, and taken out again.
 */
import * as THREE from 'three';
import type { RobotModelId, RobotSim } from '../sim/contract';
import { getEngine } from '../app/runtime';
import { getHost, type HostView, type SceneHost } from './host';
import { RobotRig } from './robot/rig';
import { MODEL_GEOMETRY } from './robot/assets';
import { PAPER } from './robot/look';
import { MODEL_SET, azOfRobotDir } from './stage';
import { makeFloor, makeLights, makeShadowCatcher, type FloorUniforms, type LightRig } from './studio';

class ThumbStudio {
  readonly scene = new THREE.Scene();
  readonly plant = new THREE.Group();
  readonly camera = new THREE.PerspectiveCamera(24, 1, 0.1, 200);
  private floor: { mesh: THREE.Mesh; uniforms: FloorUniforms };
  private catcher: THREE.Mesh;
  private lights: LightRig;
  private model: RobotModelId | null = null;

  constructor() {
    this.scene.background = new THREE.Color(PAPER);
    this.plant.rotation.x = -Math.PI / 2;
    this.floor = makeFloor();
    this.floor.uniforms.uMinor.value = 0.06;
    this.floor.uniforms.uMajor.value = 0.1;
    this.catcher = makeShadowCatcher(1, 0.18);
    this.lights = makeLights(1024);
    this.scene.add(this.plant, this.floor.mesh, this.catcher, this.lights.group);
  }

  /** Place the camera for this model and box aspect. */
  frame(model: RobotModelId, pedestal: number, aspect: number) {
    const set = MODEL_SET[model];
    if (model !== this.model) {
      this.model = model;
      this.lights.fit(set.reach, set.height);
      this.catcher.scale.set(set.reach * 4.2, 1, set.reach * 4.2);
      this.floor.uniforms.uFade.value.set(set.fade[0] * 0.9, set.fade[1] * 0.7);
    }
    // robot-frame home bounds (plus the stand) → a sphere around the robot, centred
    const b = MODEL_GEOMETRY[model].bounds;
    const cx = (b.min[0] + b.max[0]) / 2;
    const cy = (b.min[1] + b.max[1]) / 2;
    const top = pedestal + b.max[2] + set.headroom;
    const cz = top / 2;
    const r = 0.5 * Math.hypot(b.max[0] - b.min[0], b.max[1] - b.min[1], top) * 0.86;
    const cam = this.camera;
    cam.aspect = aspect;
    const vfov = THREE.MathUtils.degToRad(cam.fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect);
    const d = (r * 1.04) / Math.sin(Math.min(vfov, hfov) / 2);
    const az = azOfRobotDir(set.az);
    const pol = Math.PI / 2 - THREE.MathUtils.degToRad(set.el + 4);
    // robot frame (x, y, z) → world (x, z, −y)
    const tx = cx;
    const ty = cz;
    const tz = -cy;
    cam.position.set(tx + d * Math.sin(pol) * Math.sin(az), ty + d * Math.cos(pol), tz + d * Math.sin(pol) * Math.cos(az));
    cam.lookAt(tx, ty, tz);
    cam.near = d * 0.2;
    cam.far = d * 12 + 40;
    cam.updateProjectionMatrix();
  }
}

let studio: ThumbStudio | null = null;
function thumbStudio(): ThumbStudio {
  return (studio ??= new ThumbStudio());
}

export class ThumbView implements HostView {
  readonly kind = 'thumb' as const;
  readonly canvas: HTMLCanvasElement;
  onScreen = false;
  cssW = 0;
  cssH = 0;
  pw = 0;
  ph = 0;
  lastDraw = -1;

  private ctx: ImageBitmapRenderingContext;
  private seq = 0;
  private shown = 0;
  private host: SceneHost = getHost();
  private robotId = '';
  private rig: RobotRig | null = null;
  private check = 0;

  constructor(readonly el: HTMLElement) {
    this.canvas = document.createElement('canvas');
    this.canvas.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;display:block;border-radius:inherit;pointer-events:none';
    el.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('bitmaprenderer')!;
    this.canvas.style.background = PAPER;
    this.host.add(this);
  }

  setRobot(id: string) {
    if (id === this.robotId) return;
    this.robotId = id;
    this.rig?.dispose();
    this.rig = null;
    this.lastDraw = -1;
  }

  resized() {
    this.canvas.width = this.pw;
    this.canvas.height = this.ph;
    this.lastDraw = -1; // redraw on the next frame
  }

  private resolve(): RobotSim | null {
    try {
      return getEngine().getRobot(this.robotId) ?? null;
    } catch {
      return null;
    }
  }

  frame(time: number, dt: number) {
    this.lastDraw = time;
    if (--this.check <= 0 || !this.rig) {
      this.check = 20;
      const r = this.resolve();
      if (this.rig && r !== this.rig.robot) {
        this.rig.dispose();
        this.rig = null;
      }
      if (r && !this.rig) this.rig = new RobotRig(r, this.host.envMap, { atOrigin: true, mode: 'solid', explode: false, interactive: false, thumb: true });
    }
    const rig = this.rig;
    if (!rig || !rig.loaded) return;
    rig.update(time, Math.min(0.1, Math.max(0, dt)));
    const s = thumbStudio();
    s.frame(rig.model, rig.robot.base.pos[2], this.cssW / Math.max(1, this.cssH));
    s.plant.add(rig.root);
    const seq = ++this.seq;
    this.host.drawAsync(s.scene, s.camera, this.pw, this.ph, this.show(seq));
    s.plant.remove(rig.root);
  }

  /** Show a finished picture unless a newer one is already up (or the thumb is gone). */
  private show(seq: number): (b: ImageBitmap) => void {
    // one small closure per draw (≈ 30 per second per thumb) — the snapshot itself is the allocation that matters
    return (b: ImageBitmap) => {
      if (this.disposed || seq < this.shown) {
        b.close();
        return;
      }
      this.shown = seq;
      this.ctx.transferFromImageBitmap(b);
    };
  }

  private disposed = false;
  dispose() {
    this.disposed = true;
    this.host.remove(this);
    this.rig?.dispose();
    this.rig = null;
    this.canvas.remove();
  }
}
