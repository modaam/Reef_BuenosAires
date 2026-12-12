/**
 * The robots' look: palette, shell materials restyled by material name, the blueprint "ghost"
 * shader used for the twin and heat views, the heat scale and the tones of the internal parts.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/* Mirrors css/tokens.css: --paper, --ink, --ink-3, --rule, --blue, and the status scale. */
export const PAPER = '#F7F8FA';
export const INK = '#171B22';
export const MUTED = '#667080';
export const HAIRLINE = '#E3E6EA';
/** The twin. */
export const TWIN = '#1F78D1';
/** Watch (--watch). */
export const AMBER = '#E09A1A';
/** Degrading, the flagged part (--alert). */
export const ORANGE = '#E5600F';
/** Stopped, fault, critical or failed part (--stop). */
export const RED = '#D92D2D';
/** Kept for older imports: a critical or failed part is red. */
export const ORANGE_RED = RED;

/**
 * Flagged-part colour by alert level (one colour per severity, as on the badges):
 * 1 = watch or wearing (amber), 2 = degrading (orange), 3 = critical or failed (red).
 */
export function alertHex(level: number): string {
  return level >= 3 ? RED : level >= 2 ? ORANGE : AMBER;
}

/* ── Shells (the GLB link meshes) ── */

interface Finish {
  color: string;
  metalness: number;
  roughness: number;
  env: number;
}

const SHELL: Record<string, Finish> = {
  // UR e-Series: matte white covers, satin aluminium tubes, pale blue lids, graphite seals.
  ur_joint_housing: { color: '#EEEDE8', metalness: 0, roughness: 0.52, env: 0.28 },
  ur_tube_aluminium: { color: '#D2D5D8', metalness: 0.62, roughness: 0.3, env: 0.85 },
  ur_blue_cap: { color: '#98BEDA', metalness: 0, roughness: 0.46, env: 0.25 },
  ur_black_plastic: { color: '#2A2B2E', metalness: 0, roughness: 0.6, env: 0.3 },
  // ABB: graphite white castings, steel flange, chrome balancer rod.
  abb_graphite_white: { color: '#E8E7E1', metalness: 0, roughness: 0.58, env: 0.26 },
  abb_flange_steel: { color: '#AEB2B6', metalness: 0.85, roughness: 0.32, env: 0.9 },
  abb_balancer_rod: { color: '#E6E8EA', metalness: 1, roughness: 0.12, env: 1.0 },
  // Stands drawn with the robot: UR pedestal (painted column, steel plates), ABB steel base plate.
  stand_paint: { color: '#E3E2DC', metalness: 0, roughness: 0.62, env: 0.3 },
  stand_steel: { color: '#BCBFC2', metalness: 0.55, roughness: 0.42, env: 0.6 },
};
const FALLBACK: Finish = { color: '#ECEBE6', metalness: 0, roughness: 0.55, env: 0.5 };

export function shellFinish(name: string): Finish {
  return SHELL[name] ?? FALLBACK;
}

/** Desaturated, slightly lifted version of a colour (for robots that are not the selected one). */
const GREY_TARGET = new THREE.Color('#E2E1DC');
export function recede(base: THREE.Color, amount: number, out: THREE.Color): THREE.Color {
  const l = base.r * 0.2126 + base.g * 0.7152 + base.b * 0.0722;
  out.setRGB(l, l, l).lerp(GREY_TARGET, 0.25);
  return out.lerpColors(base, out, amount);
}

/* ── Ghost material: fresnel shell used for twin (blue) and heat (neutral) ── */

export interface GhostUniforms {
  [k: string]: THREE.IUniform;
  uFill: THREE.IUniform<THREE.Color>;
  uRim: THREE.IUniform<THREE.Color>;
  uBase: THREE.IUniform<number>;
  uRimAlpha: THREE.IUniform<number>;
  uPower: THREE.IUniform<number>;
  uOpacity: THREE.IUniform<number>;
}

export function makeGhostMaterial(): THREE.ShaderMaterial & { uniforms: GhostUniforms } {
  const uniforms: GhostUniforms = {
    uFill: { value: new THREE.Color('#E4EBFF') },
    uRim: { value: new THREE.Color(TWIN) },
    uBase: { value: 0.08 },
    uRimAlpha: { value: 0.55 },
    uPower: { value: 2.2 },
    uOpacity: { value: 0 },
  };
  const m = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      #include <clipping_planes_pars_vertex>
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        #include <begin_vertex>
        #include <project_vertex>
        vN = normalize(normalMatrix * normal);
        vV = -mvPosition.xyz;
        #include <logdepthbuf_vertex>
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uFill;
      uniform vec3 uRim;
      uniform float uBase;
      uniform float uRimAlpha;
      uniform float uPower;
      uniform float uOpacity;
      #include <common>
      #include <logdepthbuf_pars_fragment>
      #include <clipping_planes_pars_fragment>
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        #include <clipping_planes_fragment>
        #include <logdepthbuf_fragment>
        vec3 n = normalize(vN);
        vec3 v = normalize(vV);
        float f = pow(1.0 - clamp(abs(dot(n, v)), 0.0, 1.0), uPower);
        vec3 col = mix(uFill, uRim, f);
        float a = mix(uBase, uRimAlpha, f) * uOpacity;
        gl_FragColor = vec4(col, a);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  return m as THREE.ShaderMaterial & { uniforms: GhostUniforms };
}

/* ── Heat scale: calm sequential ramp ending in signal orange ── */

const HEAT_STOPS: [number, THREE.Color][] = [
  [0.0, new THREE.Color('#93AAC4')],
  [0.3, new THREE.Color('#C2C7C0')],
  [0.5, new THREE.Color('#DCC98F')],
  [0.68, new THREE.Color('#E6B04E')],
  [0.84, new THREE.Color('#E98A2C')],
  [1.0, new THREE.Color(ORANGE)],
];

/** t: 0 = ambient, 0.75 = warning limit, 1 = stop limit. */
export function heatColor(t: number, out: THREE.Color): THREE.Color {
  const x = Math.min(1, Math.max(0, t));
  for (let i = 1; i < HEAT_STOPS.length; i++) {
    const [t1, c1] = HEAT_STOPS[i];
    if (x <= t1) {
      const [t0, c0] = HEAT_STOPS[i - 1];
      return out.lerpColors(c0, c1, (x - t0) / (t1 - t0));
    }
  }
  return out.copy(HEAT_STOPS[HEAT_STOPS.length - 1][1]);
}

/** Map a winding temperature onto the heat scale using the joint's warn / stop limits. */
export function heatFraction(tempC: number, warnC: number, stopC: number, ambientC = 25): number {
  if (tempC <= warnC) return (0.75 * (tempC - ambientC)) / Math.max(1, warnC - ambientC);
  return 0.75 + (0.25 * (tempC - warnC)) / Math.max(1, stopC - warnC);
}

/* ── Internal part tones ── */

export type Tone = 'alu' | 'steel' | 'dark' | 'black' | 'copper' | 'brass' | 'white' | 'pcb' | 'glass' | 'magnet' | 'magnet2' | 'chip';

export const TONES: Record<Tone, { color: string; metalness: number; roughness: number }> = {
  alu: { color: '#D5D8DA', metalness: 0.55, roughness: 0.34 },
  steel: { color: '#B3B7BC', metalness: 0.85, roughness: 0.28 },
  dark: { color: '#45484E', metalness: 0.25, roughness: 0.5 },
  black: { color: '#2A2B2F', metalness: 0.0, roughness: 0.75 },
  copper: { color: '#B97A4E', metalness: 0.65, roughness: 0.38 },
  brass: { color: '#D2BE90', metalness: 0.55, roughness: 0.4 },
  white: { color: '#EEEDE8', metalness: 0.0, roughness: 0.55 },
  pcb: { color: '#3E5550', metalness: 0.1, roughness: 0.6 },
  glass: { color: '#C9D1D8', metalness: 0.35, roughness: 0.18 },
  magnet: { color: '#A3A8AF', metalness: 0.75, roughness: 0.3 },
  magnet2: { color: '#8C9198', metalness: 0.75, roughness: 0.34 },
  chip: { color: '#1F2023', metalness: 0.2, roughness: 0.5 },
};

/** Twin shade of a tone: darker tones read as deeper blue, light ones as pale blue. */
const TWIN_DEEP = new THREE.Color('#2443D6');
const TWIN_PALE = new THREE.Color('#9DB1FF');
export function twinShade(tone: THREE.Color, out: THREE.Color): THREE.Color {
  const l = tone.r * 0.2126 + tone.g * 0.7152 + tone.b * 0.0722; // linear luminance
  return out.lerpColors(TWIN_DEEP, TWIN_PALE, Math.min(1, Math.sqrt(l) * 1.1));
}

/* ── Reflection environment: robots carry their own neutral studio reflections ── */

const envMaps = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();
export function getRobotEnvMap(gl: THREE.WebGLRenderer): THREE.Texture {
  let t = envMaps.get(gl);
  if (!t) {
    const pmrem = new THREE.PMREMGenerator(gl);
    t = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    envMaps.set(gl, t);
  }
  return t;
}

/* ── Small helpers ── */

let radialTex: THREE.Texture | null = null;
/** Soft radial gradient (white centre → transparent), for contact shadows and glows. */
export function radialTexture(): THREE.Texture {
  if (radialTex) return radialTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.6)');
  g.addColorStop(0.7, 'rgba(255,255,255,0.18)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  radialTex = new THREE.CanvasTexture(c);
  radialTex.colorSpace = THREE.SRGBColorSpace;
  return radialTex;
}

let radialAlpha: THREE.Texture | null = null;
/** Opaque radial gradient (white centre → black rim), for use as an alpha map (soft contact shadow). */
export function radialAlphaTexture(): THREE.Texture {
  if (radialAlpha) return radialAlpha;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, '#fff');
  g.addColorStop(0.3, '#b8b8b8');
  g.addColorStop(0.65, '#3a3a3a');
  g.addColorStop(1, '#000');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  radialAlpha = new THREE.CanvasTexture(c);
  return radialAlpha;
}

export const noRaycast = () => {};
