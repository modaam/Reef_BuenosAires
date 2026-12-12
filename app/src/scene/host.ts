/**
 * SceneHost — the one WebGL context behind every 3D picture in the app.
 *
 * Every RobotStage and RobotThumb owns a plain DOM <canvas> inside its own element, so it scrolls,
 * animates and clips (rounded corners) exactly with the page. Each frame the host renders the views
 * into its single WebGL canvas:
 *  - the largest visible stage ("primary") gets the WebGL canvas itself, moved into its element, and
 *    is drawn last at full size: no copy at all;
 *  - thumbs are drawn first into a corner (scissored viewport) and handed over asynchronously as an
 *    ImageBitmap snapshot (`createImageBitmap` → `bitmaprenderer`), so the CPU never waits on the GPU;
 *  - any other stage is drawn into a corner and copied into its 2D canvas (`drawImage`).
 * Consequences:
 *  - one context for the whole app: no context limit, no leaks across page switches;
 *  - shader programs and mesh buffers are built once (warm-up) and shared by every view;
 *  - views outside the viewport (IntersectionObserver) or with no size cost nothing;
 *  - stages draw every frame; thumbs draw round-robin at ≈ 20–30 fps within a small per-frame budget.
 * The host lives for the page's lifetime; views register / unregister on mount / unmount.
 */
import * as THREE from 'three';
import { getRobotEnvMap } from './robot/look';
import { preloadAllModels } from './robot/assets';
import { runWarmUp } from './robot/warmup';

export interface HostView {
  readonly kind: 'stage' | 'thumb';
  readonly el: HTMLElement;
  /** Visible on screen (IntersectionObserver) and sized. */
  onScreen: boolean;
  /** Size in CSS px and in device px. */
  cssW: number;
  cssH: number;
  pw: number;
  ph: number;
  /** Time (s) of the last draw. */
  lastDraw: number;
  /** Update and draw (calls `host.draw`). */
  frame(time: number, dt: number): void;
  /** Called when the element's size changed. */
  resized(): void;
  /** Primary stage: the shared WebGL canvas is shown in this view's element instead of its own canvas. */
  setDirect?(on: boolean): void;
}

export const MAX_DPR = 2;
const THUMB_FPS = 24;
const THUMB_BUDGET = 4; // thumbs drawn per frame at most

export class SceneHost {
  readonly renderer: THREE.WebGLRenderer;
  readonly canvas: HTMLCanvasElement;
  readonly envMap: THREE.Texture;
  private views = new Set<HostView>();
  private byEl = new Map<Element, HostView>();
  private io: IntersectionObserver;
  private ro: ResizeObserver;
  private raf = 0;
  private last = 0;
  private time = 0;
  private glW = 1;
  private glH = 1;
  private due: HostView[] = [];
  private warm = false;
  private primary: HostView | null = null;
  private drawing: HostView | null = null;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false, stencil: false });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(1, 1, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.setScissorTest(true);
    this.envMap = getRobotEnvMap(this.renderer);
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      console.warn('[reef] 3D context lost; it will be restored by the browser');
    });
    this.io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const v = this.byEl.get(e.target);
          if (v) v.onScreen = e.isIntersecting;
        }
      },
      { rootMargin: '64px' },
    );
    this.ro = new ResizeObserver((entries) => {
      for (const e of entries) {
        const v = this.byEl.get(e.target);
        if (!v) continue;
        const box = e.contentRect;
        const dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
        v.cssW = box.width;
        v.cssH = box.height;
        v.pw = Math.max(1, Math.round(box.width * dpr));
        v.ph = Math.max(1, Math.round(box.height * dpr));
        v.resized();
      }
    });
  }

  add(v: HostView) {
    this.views.add(v);
    this.byEl.set(v.el, v);
    this.io.observe(v.el);
    this.ro.observe(v.el);
    this.start();
  }

  remove(v: HostView) {
    if (this.primary === v) this.setPrimary(null);
    this.views.delete(v);
    this.byEl.delete(v.el);
    this.io.unobserve(v.el);
    this.ro.unobserve(v.el);
  }

  /** Seconds since the host started (shared clock for every view). */
  now(): number {
    return this.time;
  }

  /** Run the loop (warm-up and views). */
  start() {
    if (this.raf) return;
    this.last = performance.now();
    const tick = (t: number) => {
      this.raf = 0;
      const dt = Math.min(0.1, Math.max(0, (t - this.last) / 1000));
      this.last = t;
      this.time += dt;
      this.frame(dt);
      if (this.views.size || !this.warm) this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  private frame(dt: number) {
    if (!this.warm) this.warm = runWarmUp(this);
    const time = this.time;
    // the largest visible stage shows the WebGL canvas itself
    let best: HostView | null = null;
    for (const v of this.views) if (v.kind === 'stage' && v.onScreen && v.pw > 1 && (!best || v.pw * v.ph > best.pw * best.ph)) best = v;
    if (best !== this.primary) this.setPrimary(best);
    // thumbs first: copying a small picture out of the shared canvas waits for the GPU work queued
    // before it, so it goes while the queue is short; the ones waiting longest first, a few per frame
    const due = this.due;
    due.length = 0;
    for (const v of this.views) if (v.kind === 'thumb' && v.onScreen && v.pw > 1 && time - v.lastDraw >= 1 / THUMB_FPS - 1e-3) due.push(v);
    if (due.length > THUMB_BUDGET) due.sort(byLastDraw);
    // thumbs that have no picture yet are all drawn now (a blank card reads as broken); the budget is
    // for refreshing pictures that already exist
    let fresh = 0;
    while (fresh < due.length && due[fresh].lastDraw < 0) fresh++;
    const n = Math.min(due.length, Math.max(THUMB_BUDGET, fresh));
    for (let i = 0; i < n; i++) due[i].frame(time, time - due[i].lastDraw);
    // other stages (copied), then the primary stage last, at full size into the visible canvas
    for (const v of this.views) if (v.kind === 'stage' && v !== this.primary && v.onScreen && v.pw > 1) this.run(v, time, dt);
    if (this.primary) this.run(this.primary, time, dt);
  }

  private run(v: HostView, time: number, dt: number) {
    this.drawing = v;
    v.frame(time, dt);
    this.drawing = null;
  }

  private setPrimary(v: HostView | null) {
    this.primary?.setDirect?.(false);
    this.primary = v;
    if (v) {
      v.el.insertBefore(this.canvas, v.el.firstChild);
      v.setDirect?.(true);
      this.sizePrimary();
    } else this.canvas.remove();
  }

  /**
   * Fit the visible canvas to the primary stage. The drawing buffer only grows (resizing a WebGL
   * canvas is slow): the canvas keeps its size, anchored bottom-left in the stage, whose
   * `overflow: hidden` shows exactly the region the stage renders (the viewport is bottom-left).
   */
  sizePrimary() {
    const v = this.primary;
    if (!v) return;
    this.grow(v.pw, v.ph);
    const k = v.cssW / Math.max(1, v.pw);
    const w = `${(this.glW * k).toFixed(2)}px`;
    const h = `${(this.glH * k).toFixed(2)}px`;
    const st = this.canvas.style;
    if (st.width !== w || st.height !== h || st.position !== 'absolute') st.cssText = `position:absolute;left:0;bottom:0;width:${w};height:${h};display:block`;
  }

  private grow(pw: number, ph: number) {
    if (pw <= this.glW && ph <= this.glH) return;
    this.glW = Math.min(4096, Math.max(this.glW, pw));
    this.glH = Math.min(4096, Math.max(this.glH, ph));
    this.renderer.setSize(this.glW, this.glH, false);
  }

  /**
   * Render `scene` with `camera` at `pw × ph` device pixels into the shared canvas and copy it into
   * `ctx` (the view's own 2D canvas).
   */
  draw(scene: THREE.Scene, camera: THREE.Camera, pw: number, ph: number, ctx: CanvasRenderingContext2D) {
    const r = this.renderer;
    if (this.drawing && this.drawing === this.primary) {
      // primary stage: render straight into the visible canvas (its bottom-left region)
      this.sizePrimary();
      r.setViewport(0, 0, pw, ph);
      r.setScissor(0, 0, pw, ph);
      r.render(scene, camera);
      return;
    }
    if (!this.primary) this.grow(pw, ph);
    const w = Math.min(pw, this.glW);
    const h = Math.min(ph, this.glH);
    r.setViewport(0, 0, w, h);
    r.setScissor(0, 0, w, h);
    r.render(scene, camera);
    ctx.drawImage(this.canvas, 0, this.glH - h, w, h, 0, 0, ctx.canvas.width, ctx.canvas.height);
  }

  /**
   * Render like `draw`, but hand the picture over asynchronously: the region is snapshotted at once
   * (GPU side) with `createImageBitmap` and shown by an `ImageBitmapRenderingContext` when ready, so
   * the CPU never waits for the GPU (used by thumbs, which draw several times per frame).
   */
  drawAsync(scene: THREE.Scene, camera: THREE.Camera, pw: number, ph: number, show: (bmp: ImageBitmap) => void) {
    const r = this.renderer;
    if (!this.primary) this.grow(pw, ph);
    const w = Math.min(pw, this.glW);
    const h = Math.min(ph, this.glH);
    r.setViewport(0, 0, w, h);
    r.setScissor(0, 0, w, h);
    r.render(scene, camera);
    createImageBitmap(this.canvas, 0, this.glH - h, w, h).then(show, () => {});
  }
}

const byLastDraw = (a: HostView, b: HostView) => a.lastDraw - b.lastDraw;

let host: SceneHost | null = null;

/** The app-wide 3D host (created on first use). */
export function getHost(): SceneHost {
  if (!host) {
    host = new SceneHost();
    if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__reefScene = host;
  }
  return host;
}

/** Start loading meshes and warming the renderer before the first 3D view is shown. */
export function preloadSceneHost(): void {
  preloadAllModels();
  getHost().start();
}
