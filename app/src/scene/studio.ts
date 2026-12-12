/**
 * The studio set every view stands its robot in (three.js world, Y-up, robot at the origin):
 *  - a paper floor whose shader draws a crisp 1 m / 5 m grid, anti-aliased in screen space and faded
 *    out before it could shimmer, dissolving into the paper background with distance (infinite studio);
 *  - a shadow catcher for the key light's soft shadow (the robot also carries a contact blob);
 *  - the light rig: sky / floor bounce, a soft key light from the front-left, a cool rim light.
 *    Every view uses this exact rig, so every view shares the same compiled shader programs.
 *  - optional floor lettering (robot id and model, Geist Mono) for full-size stages.
 */
import * as THREE from 'three';
import { PAPER } from './robot/look';

const INK_RGB = new THREE.Color('#1B2A41');

/* ── floor ── */

const floorGeo = new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2);

export interface FloorUniforms {
  [k: string]: THREE.IUniform;
  uPaper: THREE.IUniform<THREE.Color>;
  uInk: THREE.IUniform<THREE.Color>;
  /** Grid fade radii around the robot (m): full strength inside x, gone beyond y. */
  uFade: THREE.IUniform<THREE.Vector2>;
  uMinor: THREE.IUniform<number>;
  uMajor: THREE.IUniform<number>;
}

export function makeFloor(): { mesh: THREE.Mesh; uniforms: FloorUniforms } {
  const uniforms: FloorUniforms = {
    uPaper: { value: new THREE.Color(PAPER) },
    uInk: { value: INK_RGB.clone() },
    uFade: { value: new THREE.Vector2(4, 14) },
    uMinor: { value: 0.075 },
    uMajor: { value: 0.13 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec3 vW;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uPaper;
      uniform vec3 uInk;
      uniform vec2 uFade;
      uniform float uMinor;
      uniform float uMajor;
      varying vec3 vW;
      #include <common>
      #include <logdepthbuf_pars_fragment>
      // anti-aliased grid lines, 1 px wide, that fade out as the cells shrink towards the pixel size
      float grid(vec2 p, float spacing) {
        vec2 q = p / spacing;
        vec2 d = fwidth(q);
        vec2 g = abs(fract(q - 0.5) - 0.5) / max(d, vec2(1e-5));
        float line = 1.0 - min(min(g.x, g.y), 1.0);
        float dens = max(d.x, d.y);
        return line * (1.0 - smoothstep(0.06, 0.22, dens));
      }
      void main() {
        #include <logdepthbuf_fragment>
        float r = length(vW.xz);
        float fade = 1.0 - smoothstep(uFade.x, uFade.y, r);
        float a = max(grid(vW.xz, 1.0) * uMinor, grid(vW.xz, 5.0) * uMajor) * fade;
        gl_FragColor = vec4(mix(uPaper, uInk, a), 1.0);
        #include <colorspace_fragment>
        // ±0.5/255 dither so the paper never bands
        gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
      }`,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(floorGeo, mat);
  mesh.renderOrder = -10;
  mesh.name = 'studio-floor';
  return { mesh, uniforms };
}

const catcherGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

/** Transparent plane that only shows the key light's shadow. */
export function makeShadowCatcher(size: number, opacity = 0.2): THREE.Mesh {
  const mat = new THREE.ShadowMaterial({ color: '#33415A', opacity, depthWrite: false });
  const m = new THREE.Mesh(catcherGeo, mat);
  m.scale.set(size, 1, size);
  m.position.y = 0.0006;
  m.receiveShadow = true;
  m.renderOrder = -9;
  m.name = 'studio-shadow';
  return m;
}

/* ── lights ── */

/** Direction towards the key light, three.js world (robot frame: front-left, ≈ 58° high). */
const KEY_DIR = new THREE.Vector3(0.55, 1.6, 0.62).normalize();

export interface LightRig {
  group: THREE.Group;
  key: THREE.DirectionalLight;
  /** Fit the key light's shadow camera to a robot of this reach (m), centred on the origin. */
  fit(reach: number, height: number): void;
  dispose(): void;
}

export function makeLights(shadowSize: number): LightRig {
  const group = new THREE.Group();
  group.name = 'studio-lights';
  const hemi = new THREE.HemisphereLight('#FFFFFF', '#E6E6E6', 1.05);
  const key = new THREE.DirectionalLight('#FFFFFF', 2.1);
  key.castShadow = true;
  key.shadow.mapSize.set(shadowSize, shadowSize);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.025;
  key.shadow.radius = 4;
  key.shadow.intensity = 0.75;
  const rim = new THREE.DirectionalLight('#F4F6FF', 0.45);
  rim.position.set(-14, 9, -12);
  group.add(hemi, key, key.target, rim);
  const fit = (reach: number, height: number) => {
    const d = Math.max(8, reach * 4);
    key.position.copy(KEY_DIR).multiplyScalar(d);
    key.target.position.set(0, 0, 0);
    const cam = key.shadow.camera;
    const r = reach * 1.25;
    cam.left = cam.bottom = -r;
    cam.right = cam.top = r + height * 0.4;
    cam.near = Math.max(0.5, d - reach * 2 - height);
    cam.far = d + reach * 2 + height;
    cam.updateProjectionMatrix();
  };
  fit(2, 2);
  return {
    group,
    key,
    fit,
    dispose() {
      key.shadow.map?.dispose();
      key.dispose();
      hemi.dispose();
      rim.dispose();
    },
  };
}

/* ── floor lettering ── */

const MONO = '"Geist Mono Variable", ui-monospace, SFMono-Regular, Menlo, monospace';

/**
 * Lettering on the floor, like a technical drawing: the robot's id in a larger cut, its model below.
 * Drawn into a canvas texture with the page's own font (mip-mapped, anisotropic), ink at low opacity.
 */
export function makeLettering(id: string, model: string, gl: THREE.WebGLRenderer, height = 0.34): { mesh: THREE.Mesh; dispose(): void } {
  const c = document.createElement('canvas');
  const draw = () => {
    const ctx = c.getContext('2d')!;
    const big = 132;
    const small = 46;
    ctx.font = `500 ${big}px ${MONO}`;
    const w1 = ctx.measureText(id).width;
    ctx.font = `400 ${small}px ${MONO}`;
    const w2 = ctx.measureText(model).width;
    c.width = Math.ceil(Math.max(w1, w2) + 40);
    c.height = big + small + 60;
    // alpha map: black background, white glyphs (the green channel is the coverage)
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `500 ${big}px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText(id, c.width / 2, big + 4);
    ctx.font = `400 ${small}px ${MONO}`;
    ctx.fillText(model, c.width / 2, big + small + 30);
  };
  draw();
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
  tex.colorSpace = THREE.NoColorSpace;
  const mat = new THREE.MeshBasicMaterial({ color: INK_RGB, alphaMap: tex, transparent: true, opacity: 0.42, depthWrite: false, toneMapped: false });
  const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -8;
  mesh.name = 'studio-lettering';
  const size = () => {
    const h = height; // metres for the whole block
    mesh.scale.set((c.width / c.height) * h, 1, h);
  };
  size();
  document.fonts?.ready.then(() => {
    draw();
    size();
    tex.needsUpdate = true;
  });
  return {
    mesh,
    dispose() {
      tex.dispose();
      mat.dispose();
      geo.dispose();
    },
  };
}
