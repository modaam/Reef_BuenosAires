/**
 * In-scene labels drawn as a light DOM layer over the canvas (like drei <Html>, but positioned
 * imperatively in one pass, after the camera has moved, so nothing lags or re-renders React):
 *  - part labels with thin leader lines for the selected robot, laid out in screen space so they never
 *    overlap: labels that would collide are stacked in a column and reached by elbow leader lines.
 * Colours mirror css/tokens.css (ink, rule, and the status scale for flagged parts).
 */
import * as THREE from 'three';

const STYLE_ID = 'reef-robot-overlay-style';
const CSS = `
.rr-layer{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:hidden;z-index:2;
  font-family:'Geist Variable',ui-sans-serif,system-ui,sans-serif;-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
.rr-svg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible}
.rr-label{position:absolute;left:0;top:0;font-size:12px;line-height:16px;padding:2px 7px;color:#171B22;font-weight:500;
  background:#fff;border:1px solid #D0D5DC;border-radius:6px;white-space:nowrap;
  pointer-events:auto;cursor:pointer;transition:border-color .15s,color .15s;will-change:transform}
@media (hover:hover) and (pointer:fine){.rr-label:hover{border-color:#667080}}
.rr-label.is-em{border-color:#171B22}
.rr-label.is-watch{color:#8A5A06;border-color:#E09A1A}
.rr-label.is-alert{color:#B03D0A;border-color:#E5600F}
.rr-label.is-stop{color:#B42323;border-color:#D92D2D}
.rr-label.is-quiet{pointer-events:none;cursor:default}
.rr-label b{font-weight:400;color:#667080;margin-left:6px}
.rr-label.is-watch b,.rr-label.is-alert b,.rr-label.is-stop b{color:inherit;opacity:.85}
`;

/** Leader-line colour per level: neutral ink-3, watch amber, degrading orange, critical / failed red. */
const LINE = ['#667080', '#E09A1A', '#E5600F', '#D92D2D'];
const LEVEL_CLASS = ['', ' is-watch', ' is-alert', ' is-stop'];
/** Space kept between stacked labels, and between a label and its neighbour across. */
const GAP_Y = 4;
const GAP_X = 8;
/** Length of the horizontal stub of an elbow leader line, into the label's edge. */
const STUB = 10;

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
  /** Severity of the part: 0 none, 1 watch, 2 degrading, 3 critical or failed. */
  level: number;
  /** 0…1 extra fade (occlusion, distance). */
  fade: number;
  onClick?: () => void;
}

interface LabelEl {
  key: string;
  box: HTMLDivElement;
  line: SVGPolylineElement;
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
  level: number;
  flags: number;
  fresh: boolean;
  used: boolean;
  click?: () => void;
}

const _v = new THREE.Vector3();
const byTy = (a: LabelEl, b: LabelEl) => a.ty - b.ty;

/** A run of labels on one side that would collide: stacked as one column. */
interface Cluster {
  items: LabelEl[];
  top: number;
  h: number;
  x0: number;
  x1: number;
}

export class LabelSet {
  private els = new Map<string, LabelEl>();
  private live: LabelEl[] = [];
  private col: LabelEl[] = [];
  private clusters: Cluster[] = [];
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
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    line.setAttribute('stroke-width', '1');
    line.setAttribute('fill', 'none');
    line.setAttribute('stroke-linejoin', 'round');
    line.setAttribute('shape-rendering', 'geometricPrecision');
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.setAttribute('r', '2');
    this.group.appendChild(line);
    this.group.appendChild(dot);
    const e: LabelEl = { key, box, line, dot, w: 0, h: 0, x: 0, y: 0, ax: 0, ay: 0, tx: 0, ty: 0, side: 1, alpha: 0, target: 0, text: '', sub: '', cls: '', level: 0, flags: -1, fresh: true, used: false };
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
      const level = Math.max(0, Math.min(3, Math.round(s.level || 0)));
      const flags = (s.emphasis ? 1 : 0) | (s.onClick ? 0 : 4) | (level << 3);
      if (flags !== e.flags) {
        e.flags = flags;
        e.level = level;
        e.cls = `rr-label${flags & 1 ? ' is-em' : ''}${LEVEL_CLASS[level]}${flags & 4 ? ' is-quiet' : ''}`;
        e.box.className = e.cls;
        e.w = 0;
      }
      if (!e.w) {
        // measure with the box shown (a hidden box measures 0); draw() sets its display again this frame
        e.box.style.display = '';
        e.w = e.box.offsetWidth || 60;
        e.h = e.box.offsetHeight || 22;
      }
      _v.copy(s.anchor).project(camera);
      const behind = _v.z > 1 || _v.z < -1;
      e.ax = ((_v.x + 1) / 2) * width;
      e.ay = ((1 - _v.y) / 2) * height;
      // a part outside the view gets no label (its leader line would point off the canvas)
      const off = e.ax < -8 || e.ax > width + 8 || e.ay < -8 || e.ay > height + 8;
      e.target = behind || off ? 0 : s.fade;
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
      // wanted spot inside the view first, so the stacking below works on where labels can really go
      e.tx = Math.min(width - e.w - 6, Math.max(6, e.tx));
      e.ty = Math.min(height - e.h - 6, Math.max(6, e.ty));
      live.push(e);
    }
    // Resolve overlaps per side. Labels sorted by their wanted height are merged into clusters while
    // their boxes would touch; each cluster is stacked as one column centred on its labels' wanted
    // heights and aligned on its inner edge, so the elbow leader lines fan out and never cross a label.
    for (let side = 1; side >= -1; side -= 2) {
      const col = this.col;
      col.length = 0;
      for (const e of live) if (e.side === side && e.target > 0.01) col.push(e);
      col.sort(byTy);
      const cl = this.clusters;
      cl.length = 0;
      for (const e of col) {
        cl.push({ items: [e], top: e.ty, h: e.h, x0: e.tx, x1: e.tx + e.w });
        while (cl.length > 1) {
          const a = cl[cl.length - 2];
          const b = cl[cl.length - 1];
          const overlapX = b.x0 < a.x1 + GAP_X && a.x0 < b.x1 + GAP_X;
          if (!overlapX || a.top + a.h + GAP_Y <= b.top) break;
          const items = a.items.concat(b.items);
          let h = -GAP_Y;
          let want = 0;
          for (const it of items) {
            h += it.h + GAP_Y;
            want += it.ty + it.h / 2;
          }
          want /= items.length;
          const top = Math.min(Math.max(6, want - h / 2), Math.max(6, height - 6 - h));
          cl.splice(cl.length - 2, 2, { items, top, h, x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1) });
        }
      }
      for (const c of cl) {
        let y = c.top;
        // inner edge of the column: clear of every anchor in it
        let edge = side > 0 ? -Infinity : Infinity;
        if (c.items.length > 1) for (const it of c.items) edge = side > 0 ? Math.max(edge, it.tx) : Math.min(edge, it.tx + it.w);
        for (const it of c.items) {
          it.ty = c.items.length > 1 ? y : Math.min(height - it.h - 6, Math.max(6, it.ty));
          y += it.h + GAP_Y;
          if (c.items.length > 1) it.tx = side > 0 ? edge : edge - it.w;
          it.tx = Math.min(width - it.w - 6, Math.max(6, it.tx));
        }
      }
    }
    // Safety net across both sides (and after clamping at the edges): top to bottom, push a label below
    // any earlier one it would touch.
    const all = this.col;
    all.length = 0;
    for (const e of live) if (e.target > 0.01) all.push(e);
    all.sort(byTy);
    for (let i = 1; i < all.length; i++) {
      const b = all[i];
      for (let pass = 0, moved = true; moved && pass < 4; pass++) {
        moved = false;
        for (let k = 0; k < i; k++) {
          const a = all[k];
          if (b.tx < a.tx + a.w + GAP_Y && a.tx < b.tx + b.w + GAP_Y && b.ty < a.ty + a.h + GAP_Y && a.ty < b.ty + b.h + GAP_Y) {
            b.ty = a.ty + a.h + GAP_Y;
            moved = true;
          }
        }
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
    // elbow leader: from the anchor to a short horizontal stub that enters the label's inner edge
    const ex = e.side > 0 ? e.x : e.x + e.w;
    const ey = e.y + e.h / 2;
    let sx = ex - e.side * STUB;
    // keep the stub from doubling back past the anchor
    if ((e.side > 0 && sx < e.ax) || (e.side < 0 && sx > e.ax)) sx = e.ax;
    const flagged = e.level > 0;
    const stroke = LINE[e.level] ?? LINE[0];
    e.line.setAttribute('points', `${e.ax.toFixed(1)},${e.ay.toFixed(1)} ${sx.toFixed(1)},${ey.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`);
    e.line.setAttribute('stroke', stroke);
    e.line.setAttribute('stroke-opacity', (a * (flagged ? 0.95 : 0.7)).toFixed(2));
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
