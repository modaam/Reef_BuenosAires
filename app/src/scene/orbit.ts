/**
 * Damped orbit camera with user input (drag to orbit, right-drag / shift-drag / two fingers to pan,
 * wheel / pinch to zoom), clamped so the camera stays above the floor and outside a minimum distance.
 * Pure state + listeners, no allocation per frame. The stage's choreography (glides, following a
 * joint, auto-orbit) drives the goals; user input edits them; `update` eases the current values.
 *
 * Angles follow the camera-controls convention: azimuth θ around +Y from +Z towards +X, polar φ from +Y.
 */
import * as THREE from 'three';

export class OrbitRig {
  /** Current (eased) state. */
  readonly target = new THREE.Vector3();
  az = 0;
  pol = 1.2;
  dist = 6;
  /** Goals the current state eases towards. */
  readonly targetGoal = new THREE.Vector3();
  azGoal = 0;
  polGoal = 1.2;
  distGoal = 6;
  /** User edits since the last glide: pan offset (world) and zoom factor on the framing distance. */
  readonly pan = new THREE.Vector3();
  zoom = 1;
  minPol = 0.14;
  maxPol = Math.PI / 2 - 0.035;
  minDist = 0.3;
  maxDist = 60;
  enabled = true;
  /** Wheel zoom allowed (stages that do not own the page's scroll enable it on click). */
  wheelEnabled = true;
  /** Seconds since the last user input (for auto-orbit). */
  idle = 100;
  dragging = false;
  onInput: (() => void) | null = null;

  private pointers = new Map<number, { x: number; y: number }>();
  private mode: 'rotate' | 'pan' | null = null;
  private pinch = 0;
  private el: HTMLElement | null = null;
  private w = 1;
  private h = 1;
  private _right = new THREE.Vector3();
  private _up = new THREE.Vector3();

  constructor(private camera: THREE.PerspectiveCamera) {}

  attach(el: HTMLElement) {
    this.el = el;
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', this.down);
    el.addEventListener('pointermove', this.move);
    el.addEventListener('pointerup', this.up);
    el.addEventListener('pointercancel', this.up);
    el.addEventListener('wheel', this.wheel, { passive: false });
    el.addEventListener('contextmenu', this.ctx);
  }

  detach() {
    const el = this.el;
    if (!el) return;
    el.removeEventListener('pointerdown', this.down);
    el.removeEventListener('pointermove', this.move);
    el.removeEventListener('pointerup', this.up);
    el.removeEventListener('pointercancel', this.up);
    el.removeEventListener('wheel', this.wheel);
    el.removeEventListener('contextmenu', this.ctx);
    this.el = null;
  }

  setViewport(w: number, h: number) {
    this.w = Math.max(1, w);
    this.h = Math.max(1, h);
  }

  /** Jump (no easing) to a state; goals follow. */
  snap(target: THREE.Vector3, az: number, pol: number, dist: number) {
    this.target.copy(target);
    this.targetGoal.copy(target);
    this.az = this.azGoal = az;
    this.pol = this.polGoal = pol;
    this.dist = this.distGoal = dist;
  }

  private input() {
    this.idle = 0;
    this.onInput?.();
  }

  private ctx = (e: Event) => e.preventDefault();

  private down = (e: PointerEvent) => {
    if (!this.enabled) return;
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    (e.target as Element).setPointerCapture?.(e.pointerId);
    if (this.pointers.size === 2) {
      this.mode = 'pan';
      this.pinch = this.spread();
    } else this.mode = e.button === 2 || e.button === 1 || e.shiftKey ? 'pan' : 'rotate';
  };

  private spread(): number {
    let a: { x: number; y: number } | null = null;
    let d = 0;
    for (const p of this.pointers.values()) {
      if (a) d = Math.hypot(p.x - a.x, p.y - a.y);
      else a = p;
    }
    return d;
  }

  private move = (e: PointerEvent) => {
    const p = this.pointers.get(e.pointerId);
    if (!p || !this.enabled || !this.mode) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (!this.dragging && Math.abs(dx) + Math.abs(dy) < 3) return;
    this.dragging = true;
    if (this.pointers.size === 2) {
      // two fingers: pan with the midpoint, pinch to zoom
      p.x = e.clientX;
      p.y = e.clientY;
      const s = this.spread();
      if (this.pinch > 0 && s > 0) this.zoomBy(this.pinch / s);
      this.pinch = s;
      this.panBy(dx / 2, dy / 2);
    } else {
      p.x = e.clientX;
      p.y = e.clientY;
      if (this.mode === 'rotate') {
        this.azGoal -= (dx / this.h) * Math.PI * 1.1;
        this.polGoal = Math.min(this.maxPol, Math.max(this.minPol, this.polGoal - (dy / this.h) * Math.PI * 0.9));
      } else this.panBy(dx, dy);
    }
    this.input();
  };

  private up = (e: PointerEvent) => {
    this.pointers.delete(e.pointerId);
    if (this.pointers.size === 0) {
      this.mode = null;
      // let a click that follows a drag know it was a drag
      setTimeout(() => (this.dragging = false), 0);
    } else if (this.pointers.size === 1) this.mode = 'rotate';
  };

  private wheel = (e: WheelEvent) => {
    if (!this.enabled || !this.wheelEnabled) return;
    e.preventDefault();
    const k = e.deltaMode === 1 ? 0.05 : 0.0016;
    this.zoomBy(Math.exp(e.deltaY * k));
    this.input();
  };

  private zoomBy(f: number) {
    this.zoom = Math.min(this.maxDist / Math.max(0.01, this.distGoal / this.zoom), Math.max(0.08, this.zoom * f));
  }

  private panBy(dx: number, dy: number) {
    const k = (2 * this.dist * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2))) / this.h;
    this._right.setFromMatrixColumn(this.camera.matrixWorld, 0);
    this._up.setFromMatrixColumn(this.camera.matrixWorld, 1);
    this.pan.addScaledVector(this._right, -dx * k).addScaledVector(this._up, dy * k);
  }

  /** Ease the current state towards the goals and place the camera. */
  update(dt: number, tau = 0.12) {
    this.idle += dt;
    const k = 1 - Math.exp(-dt / tau);
    this.polGoal = Math.min(this.maxPol, Math.max(this.minPol, this.polGoal));
    this.distGoal = Math.min(this.maxDist, Math.max(this.minDist, this.distGoal));
    this.target.lerp(this.targetGoal, k);
    this.az += (this.azGoal - this.az) * k;
    this.pol += (this.polGoal - this.pol) * k;
    this.dist *= Math.exp(Math.log(this.distGoal / this.dist) * k);
    this.place();
  }

  /** Put the camera at target + spherical(dist, pol, az), never below the floor. */
  place() {
    const s = Math.sin(this.pol);
    const c = this.camera;
    c.position.set(this.target.x + this.dist * s * Math.sin(this.az), this.target.y + this.dist * Math.cos(this.pol), this.target.z + this.dist * s * Math.cos(this.az));
    if (c.position.y < 0.05) c.position.y = 0.05;
    c.lookAt(this.target);
  }
}
