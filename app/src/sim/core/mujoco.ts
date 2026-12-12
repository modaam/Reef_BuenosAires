/**
 * MuJoCo WASM loading and ownership.
 *
 * - Browser (Vite dev and build): `@mujoco/mujoco` locates `mujoco.wasm` through
 *   `new URL('mujoco.wasm', import.meta.url)`, which Vite serves in dev and emits as an asset in build.
 *   MJCF files are fetched from `<BASE_URL>mujoco/<model>.xml` (public/).
 * - Node (vitest): the same package loads the wasm from node_modules; MJCF is read from `public/`.
 *
 * Every WASM object is owned by an `MjOwner` and freed by `dispose()`. Typed-array views into WASM
 * memory are detached whenever the WASM heap grows, so views are re-acquired through `MjViews.ensure()`.
 */
import type { MainModule, MjData, MjModel } from '@mujoco/mujoco';
import type { RobotModelId } from '../contract';

export type Mj = MainModule;

let modulePromise: Promise<Mj> | null = null;

const isNode = typeof process !== 'undefined' && !!process.versions?.node && typeof window === 'undefined';

export function loadMujoco(): Promise<Mj> {
  if (!modulePromise) {
    modulePromise = (async () => {
      const factory = (await import('@mujoco/mujoco')).default;
      return (await factory()) as Mj;
    })();
  }
  return modulePromise;
}

const xmlCache = new Map<RobotModelId, Promise<string>>();

/** Physics-only MJCF text of a robot model. */
export function loadMjcf(model: RobotModelId): Promise<string> {
  let p = xmlCache.get(model);
  if (!p) {
    p = (async () => {
      if (isNode) {
        const fsName = 'node:fs/promises';
        const fs = (await import(/* @vite-ignore */ fsName)) as typeof import('node:fs/promises');
        // (string built at run time so the bundler does not treat the MJCF as a build asset)
        const rel = ['..', '..', '..', 'public', 'mujoco', `${model}.xml`].join('/');
        const url = new URL(rel, import.meta.url);
        return fs.readFile(url, 'utf8');
      }
      const base = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
      const res = await fetch(`${base}mujoco/${model}.xml`);
      if (!res.ok) throw new Error(`MJCF ${model}: HTTP ${res.status}`);
      return res.text();
    })();
    xmlCache.set(model, p);
  }
  return p;
}

interface Deletable {
  delete(): void;
}

/** Owns WASM objects and frees them in reverse order. */
export class MjOwner {
  /** WASM objects alive across all owners (leak checks). */
  static live = 0;
  private objs: Deletable[] = [];
  own<T extends Deletable>(o: T): T {
    this.objs.push(o);
    MjOwner.live++;
    return o;
  }
  dispose(): void {
    for (let i = this.objs.length - 1; i >= 0; i--) {
      try {
        this.objs[i].delete();
      } catch {
        /* already freed */
      }
      MjOwner.live--;
    }
    this.objs.length = 0;
  }
}

/** Cached typed-array views of one model + data pair, re-acquired after heap growth. */
export class MjViews {
  qpos!: Float64Array;
  qvel!: Float64Array;
  qacc!: Float64Array;
  qfrcApplied!: Float64Array;
  qfrcInverse!: Float64Array;
  xfrcApplied!: Float64Array;
  siteXpos!: Float64Array;
  siteXmat!: Float64Array;
  xpos!: Float64Array;
  bodyMass!: Float64Array;
  bodyIpos!: Float64Array;
  bodyInertia!: Float64Array;
  dofArmature!: Float64Array;

  constructor(
    readonly m: MjModel,
    readonly d: MjData,
  ) {
    this.refresh();
  }

  refresh(): void {
    const { m, d } = this;
    this.qpos = d.qpos;
    this.qvel = d.qvel;
    this.qacc = d.qacc;
    this.qfrcApplied = d.qfrc_applied;
    this.qfrcInverse = d.qfrc_inverse;
    this.xfrcApplied = d.xfrc_applied;
    this.siteXpos = d.site_xpos;
    this.siteXmat = d.site_xmat;
    this.xpos = d.xpos;
    this.bodyMass = m.body_mass;
    this.bodyIpos = m.body_ipos;
    this.bodyInertia = m.body_inertia;
    this.dofArmature = m.dof_armature;
  }

  /** Re-acquire views if the WASM heap grew (detached views have length 0). */
  ensure(): void {
    if (this.qpos.length === 0 || this.bodyMass.length === 0) this.refresh();
  }
}

/** A loaded model with a main data and a scratch data (for mj_setConst, IK, gravity queries). */
export class MjInstance {
  readonly owner = new MjOwner();
  readonly m: MjModel;
  readonly d: MjData;
  readonly scratch: MjData;
  readonly v: MjViews;
  readonly sv: MjViews;
  readonly siteTcp: number;
  readonly bodyPayload: number;
  private jacp: { GetView(): Float64Array; delete(): void };
  private jacr: { GetView(): Float64Array; delete(): void };

  constructor(
    readonly mj: Mj,
    xml: string,
  ) {
    this.m = this.owner.own(mj.MjModel.from_xml_string(xml));
    this.d = this.owner.own(new mj.MjData(this.m));
    this.scratch = this.owner.own(new mj.MjData(this.m));
    this.jacp = this.owner.own(new mj.DoubleBuffer(3 * this.m.nv)) as unknown as { GetView(): Float64Array; delete(): void };
    this.jacr = this.owner.own(new mj.DoubleBuffer(3 * this.m.nv)) as unknown as { GetView(): Float64Array; delete(): void };
    this.siteTcp = mj.mj_name2id(this.m, mj.mjtObj.mjOBJ_SITE.value, 'tcp');
    this.bodyPayload = mj.mj_name2id(this.m, mj.mjtObj.mjOBJ_BODY.value, 'payload');
    this.v = new MjViews(this.m, this.d);
    this.sv = new MjViews(this.m, this.scratch);
  }

  /** Recompute derived model constants after a mass / inertia / armature change (uses scratch data). */
  setConst(): void {
    this.mj.mj_setConst(this.m, this.scratch);
    this.v.ensure();
    this.sv.ensure();
  }

  /** Forward kinematics + Jacobians of the tcp site on the scratch data at `q`. Views are valid until the next call. */
  jacobianAt(q: ArrayLike<number>): { jacp: Float64Array; jacr: Float64Array } {
    const sv = this.sv;
    sv.ensure();
    for (let i = 0; i < 6; i++) sv.qpos[i] = q[i];
    this.mj.mj_kinematics(this.m, this.scratch);
    this.mj.mj_comPos(this.m, this.scratch);
    this.mj.mj_jacSite(this.m, this.scratch, this.jacp, this.jacr, this.siteTcp);
    sv.ensure();
    return { jacp: this.jacp.GetView(), jacr: this.jacr.GetView() };
  }

  /** Forward kinematics only on the scratch data. */
  kinematicsAt(q: ArrayLike<number>): void {
    const sv = this.sv;
    sv.ensure();
    for (let i = 0; i < 6; i++) sv.qpos[i] = q[i];
    this.mj.mj_kinematics(this.m, this.scratch);
  }

  /** Inverse dynamics on the scratch data; result in `sv.qfrcInverse`. */
  inverseAt(q: ArrayLike<number>, qd: ArrayLike<number> | null, qdd: ArrayLike<number> | null): Float64Array {
    const sv = this.sv;
    sv.ensure();
    for (let i = 0; i < 6; i++) {
      sv.qpos[i] = q[i];
      sv.qvel[i] = qd ? qd[i] : 0;
      sv.qacc[i] = qdd ? qdd[i] : 0;
    }
    this.mj.mj_inverse(this.m, this.scratch);
    return sv.qfrcInverse;
  }

  dispose(): void {
    this.owner.dispose();
  }
}
