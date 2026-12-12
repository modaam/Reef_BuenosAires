/**
 * In-scene labels drawn as a light DOM layer over the canvas (like drei <Html>, but positioned
 * imperatively in one pass, after the camera has moved, so nothing lags or re-renders React):
 *  - mono part labels with thin leader lines for the selected robot, laid out in screen space so
 *    they never pile up.
 */
import * as THREE from 'three';

const STYLE_ID = 'reef-robot-overlay-style';
const CSS = `
.rr-layer{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:hidden;z-index:2;
  font-family:'DM Mono',ui-monospace,SFMono-Regular,Menlo,monospace;-webkit-font-smoothing:antialiased}
.rr-svg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible}
.rr-label{position:absolute;left:0;top:0;font-size:10.5px;line-height:13px;padding:2px 6px;color:#14140F;
  background:rgba(255,255,255,.9);border:1px solid rgba(20,20,15,.32);border-radius:2px;white-space:nowrap;
  letter-spacing:.01em;pointer-events:auto;cursor:pointer;transition:border-color .25s,color .25s,background-color .25s;will-change:transform}
.rr-label:hover{border-color:#14140F}
.rr-label.is-em{border-color:#14140F;background:#fff;font-weight:500}
.rr-label.is-alert{color:#E8590C;border-color:#E8590C}
.rr-label.is-quiet{pointer-events:none;cursor:default}
.rr-label b{font-weight:400;color:#6B6A63;margin-left:6px}
.rr-label.is-alert b{color:#E8590C}
`;

function ensureStyle() {
  if (document.getElementById(STYLE_ID)) return;
  const s = document.createElement('style');
  s.id = STYLE_ID;
  s.textContent = CSS;
  document.head.appendChild(s);
}

const layers = new WeakMap<HTMLElement, Layer>();

/** One label layer per container element (a stage), shared by the robots drawn in it. */
export class Layer {
  readonly el: HTMLDivElement;
  readonly svg: SVGSVGElement;
  private refs = 0;
  constructor(private container: HTMLElement) {
    ensureStyle();
    this.el = document.createElement('div');
    this.el.className = 'rr-layer';
    this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.svg.setAttribute('class', 'rr-svg');
    this.el.appendChild(this.svg);
    container.appendChild(this.el);
  }
  static acquire(container: HTMLElement): Layer {
    let l = layers.get(container);
    if (!l) {
      l = new Layer(container);
      layers.set(container, l);
    }
    l.refs++;
    return l;
  }
  release() {
    if (--this.refs <= 0) {
      this.el.remove();
      layers.delete(this.container);
    }
  }
}

/* ── part labels with leader lines ── */

export interface LabelSpec {
  key: string;
  text: string;
  sub?: string;
  /** World anchor. */
  anchor: THREE.Vector3;
  emphasis: boolean;
  alert: boolean;
  /** 0…1 extra fade (occlusion, distance). */
  fade: number;
  onClick?: () => void;
}

interface LabelEl {
  key: string;
  box: HTMLDivElement;
  line: SVGLineElement;
  dot: SVGCircleElement;
  w: number;
  h: number;
  x: number;
  y: number;
  ax: number;
  ay: number;
  tx: number;
  ty: number;
  side: number;
  alpha: number;
  target: number;
  text: string;
  sub: string;
  cls: string;
  flags: number;
  fresh: boolean;
  used: boolean;
  click?: () => void;
}

const _v = new THREE.Vector3();
const byTy = (a: LabelEl, b: LabelEl) => a.ty - b.ty;

export class LabelSet {
  private els = new Map<string, LabelEl>();
  private live: LabelEl[] = [];
  private col: LabelEl[] = [];
  private group: SVGGElement;
  constructor(private layer: Layer) {
    this.group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    layer.svg.appendChild(this.group);
  }

  private make(key: string): LabelEl {
    const box = document.createElement('div');
    box.className = 'rr-label';
    box.style.opacity = '0';
    this.layer.el.appendChild(box);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('stroke-width', '1');
    line.setAttribute('shape-rendering', 'geometricPrecision');
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.setAttribute('r', '2');
    this.group.appendChild(line);
    this.group.appendChild(dot);
    const e: LabelEl = { key, box, line, dot, w: 0, h: 0, x: 0, y: 0, ax: 0, ay: 0, tx: 0, ty: 0, side: 1, alpha: 0, target: 0, text: '', sub: '', cls: '', flags: -1, fresh: true, used: false };
    box.addEventListener('pointerdown', (ev) => ev.stopPropagation());
    box.addEventListener('click', (ev) => {
      ev.stopPropagation();
      e.click?.();
    });
    this.els.set(key, e);
    return e;
  }

  /**
   * Lay out and draw. `centre` is the robot's screen-space centre (labels are pushed away from it).
   */
  update(specs: LabelSpec[], camera: THREE.Camera, width: number, height: number, centre: THREE.Vector3, dt: number) {
    _v.copy(centre).project(camera);
    const cx = ((_v.x + 1) / 2) * width;
    const cy = ((1 - _v.y) / 2) * height;
    this.els.forEach((e) => (e.used = false));
    const live = this.live;
    live.length = 0;
    for (const s of specs) {
      const e = this.els.get(s.key) ?? this.make(s.key);
      e.used = true;
      e.click = s.onClick;
      if (s.text !== e.text || (s.sub ?? '') !== e.sub) {
        e.text = s.text;
        e.sub = s.sub ?? '';
        e.box.textContent = s.text;
        if (s.sub) {
          const b = document.createElement('b');
          b.textContent = s.sub;
          e.box.appendChild(b);
        }
        e.w = 0;
      }
      const flags = (s.emphasis ? 1 : 0) | (s.alert ? 2 : 0) | (s.onClick ? 0 : 4);
      if (flags !== e.flags) {
        e.flags = flags;
        e.cls = `rr-label${flags & 1 ? ' is-em' : ''}${flags & 2 ? ' is-alert' : ''}${flags & 4 ? ' is-quiet' : ''}`;
        e.box.className = e.cls;
        e.w = 0;
      }
      if (!e.w) {
        e.w = e.box.offsetWidth || 60;
        e.h = e.box.offsetHeight || 18;
      }
      _v.copy(s.anchor).project(camera);
      const behind = _v.z > 1 || _v.z < -1;
      e.ax = ((_v.x + 1) / 2) * width;
      e.ay = ((1 - _v.y) / 2) * height;
      e.target = behind ? 0 : s.fade;
      // preferred spot: outward from the robot centre, a fixed screen distance away
      let dx = e.ax - cx;
      let dy = e.ay - cy;
      const d = Math.hypot(dx, dy);
      if (d < 1) {
        dx = 1;
        dy = -0.4;
      } else {
        dx /= d;
        dy /= d;
      }
      const side = dx >= 0 ? 1 : -1;
      e.side = side;
      const reach = 46 + (s.emphasis ? 10 : 0);
      e.tx = e.ax + dx * reach + side * 14;
      e.ty = e.ay + dy * reach * 0.75 - e.h / 2;
      if (side < 0) e.tx -= e.w;
      live.push(e);
    }
    // resolve overlaps per side: sort by y and sweep, then pull the column back towards its centre
    for (let side = 1; side >= -1; side -= 2) {
      const col = this.col;
      col.length = 0;
      for (const e of live) if (e.side === side && e.target > 0.01) col.push(e);
      col.sort(byTy);
      for (let pass = 0; pass < 3; pass++) {
        for (let i = 1; i < col.length; i++) {
          const a = col[i - 1];
          const b = col[i];
          const overlapX = side > 0 ? b.tx < a.tx + a.w + 8 && a.tx < b.tx + b.w + 8 : b.tx + b.w > a.tx - 8 && a.tx + a.w > b.tx - 8;
          const need = a.ty + a.h + 5 - b.ty;
          if (overlapX && need > 0) {
            a.ty -= need / 2;
            b.ty += need / 2;
          }
        }
      }
      for (const e of col) {
        e.ty = Math.min(height - e.h - 6, Math.max(6, e.ty));
        e.tx = Math.min(width - e.w - 6, Math.max(6, e.tx));
      }
    }
    const k = 1 - Math.exp(-dt * 16);
    for (const e of live) {
      if (e.fresh || e.alpha < 0.02) {
        e.x = e.tx;
        e.y = e.ty;
        e.fresh = false;
      } else {
        e.x += (e.tx - e.x) * k;
        e.y += (e.ty - e.y) * k;
      }
      e.alpha += (e.target - e.alpha) * (1 - Math.exp(-dt * 10));
      this.draw(e);
    }
    this.els.forEach((e) => {
      if (e.used) return;
      e.alpha += (0 - e.alpha) * (1 - Math.exp(-dt * 12));
      if (e.alpha < 0.01) this.remove(e);
      else this.draw(e);
    });
  }

  private draw(e: LabelEl) {
    const a = Math.max(0, Math.min(1, e.alpha));
    const vis = a > 0.01;
    e.box.style.display = vis ? '' : 'none';
    e.line.style.display = e.dot.style.display = vis ? '' : 'none';
    if (!vis) return;
    e.box.style.opacity = a.toFixed(2);
    e.box.style.transform = `translate3d(${e.x.toFixed(1)}px,${e.y.toFixed(1)}px,0)`;
    const ex = e.side > 0 ? e.x : e.x + e.w;
    const ey = e.y + e.h / 2;
    const alert = e.cls.includes('is-alert');
    const stroke = alert ? '#E8590C' : '#14140F';
    e.line.setAttribute('x1', e.ax.toFixed(1));
    e.line.setAttribute('y1', e.ay.toFixed(1));
    e.line.setAttribute('x2', ex.toFixed(1));
    e.line.setAttribute('y2', ey.toFixed(1));
    e.line.setAttribute('stroke', stroke);
    e.line.setAttribute('stroke-opacity', (a * (alert ? 0.9 : 0.55)).toFixed(2));
    e.dot.setAttribute('cx', e.ax.toFixed(1));
    e.dot.setAttribute('cy', e.ay.toFixed(1));
    e.dot.setAttribute('fill', stroke);
    e.dot.setAttribute('fill-opacity', (a * 0.9).toFixed(2));
  }

  private remove(e: LabelEl) {
    e.box.remove();
    e.line.remove();
    e.dot.remove();
    this.els.delete(e.key);
  }

  clear() {
    this.els.forEach((e) => this.remove(e));
  }

  dispose() {
    this.clear();
    this.group.remove();
  }
}
