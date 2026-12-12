# MuJoCo in the browser for a factory of industrial robot arms: feasibility, method, pitfalls, fallback

Research date: 11 December 2026. Sources were read directly (GitHub raw files, npm registry JSON, GitHub API, documentation source files on the `main` branch). Nothing was executed: no benchmark was run and no model was loaded by me. Every performance statement about this specific use case is therefore an inference and is labelled as such.

Convention used below: "Cited Findings" are things a source states. "Inferences" are my reasoning. "Gaps" are things I could not confirm.

---

## 1. Official status of MuJoCo in the browser (late 2026)

### Takeaway
Yes. Google DeepMind ships official JavaScript/TypeScript WebAssembly bindings as the npm package `@mujoco/mujoco` (Apache-2.0), versioned in lockstep with MuJoCo; the latest is 4.1.0, published 1 December 2026. The community project zalo/mujoco_wasm is now only a demo suite on top of the official package, and the earlier `mujoco-js` package is deprecated.

### Cited Findings

Official bindings
- The `wasm/` directory of the MuJoCo repo describes itself as "the canonical JavaScript and TypeScript bindings for the MuJoCo physics engine", "developed and maintained by Google DeepMind". Install is `npm install @mujoco/mujoco`. The package is ESM and includes the precompiled `.wasm`, the JS glue and TypeScript declarations. — [MuJoCo wasm README](https://github.com/google-deepmind/mujoco/blob/main/wasm/README.md)
- The same README still carries a warning that the bindings "are still a WIP", that development "has primarily taken place on Linux using Google Chrome", that macOS was tested in CI, and that Windows support was experimental as of 13 November 2025. — [MuJoCo wasm README](https://github.com/google-deepmind/mujoco/blob/main/wasm/README.md)
- "Package versions follow the official MuJoCo release versions" (npm 3.5.0 = MuJoCo 3.5.0). — [MuJoCo wasm README](https://github.com/google-deepmind/mujoco/blob/main/wasm/README.md)
- npm registry for `@mujoco/mujoco`: latest 4.1.0 (published 2026-12-01), license Apache-2.0, first real release 3.6.0 on 2026-03-13 (placeholder 0.0.0 on 2026-03-11), 19 versions, four maintainers. Unpacked size 12.5 MB for 8 files. — [npm registry JSON](https://registry.npmjs.org/@mujoco%2Fmujoco), [npm page](https://www.npmjs.com/package/@mujoco/mujoco)
- File sizes in 4.1.0: `mujoco.wasm` 5,915,142 bytes (single-thread), `mt/mujoco.wasm` 5,892,769 bytes, `mujoco.js` 170 KB, `mujoco.d.ts` 148 KB. — [jsDelivr package listing](https://data.jsdelivr.com/v1/packages/npm/@mujoco/mujoco@4.1.0)
- Weekly downloads 4–10 December 2026: 66,653. — [npm downloads API](https://api.npmjs.org/downloads/point/last-week/@mujoco%2Fmujoco)
- MuJoCo itself: release 4.1.0 on 1 December 2026; 4.0.0 on 6 November 2026; before that 3.17.0 (22 October 2026). — [MuJoCo releases](https://github.com/google-deepmind/mujoco/releases), [changelog](https://github.com/google-deepmind/mujoco/blob/main/doc/changelog.rst)
- MuJoCo source code is Apache-2.0; documentation is CC BY 4.0. — [MuJoCo README](https://github.com/google-deepmind/mujoco/blob/main/README.md)

Threads and cross-origin isolation
- The package ships two builds. The default single-threaded build "is compatible with all modern browsers and does not require special security headers". The multi-threaded build (`import loadMujoco from '@mujoco/mujoco/mt'`) uses Web Workers and `SharedArrayBuffer` and needs `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`; "If these headers are missing, the module will fail to initialize." — [MuJoCo wasm README](https://github.com/google-deepmind/mujoco/blob/main/wasm/README.md)
- History worth knowing: in 3.5.0 the WASM build briefly enabled pthreads by default, which forced COOP/COEP on everyone, raised init time and memory (reporter measured about 60 MB to about 480 MB RSS at 32 threads), and could not be hosted on GitHub Pages. A maintainer answered on 11 March 2026 that the npm package under the `mujoco` organisation was about to ship. The current package has both builds. — [MuJoCo issue #3144](https://github.com/google-deepmind/mujoco/issues/3144), [issue #3078](https://github.com/google-deepmind/mujoco/issues/3078)
- Build flags in the repo: `ALLOW_MEMORY_GROWTH=1`, `EXPORT_ES6=1`, `MODULARIZE=1`, `FORCE_FILESYSTEM=1`, exported runtime methods `ccall`, `cwrap`, `FS`, `MEMFS`; the threaded build adds `-pthread` and `PTHREAD_POOL_SIZE=navigator.hardwareConcurrency`. — [wasm/CMakeLists.txt](https://github.com/google-deepmind/mujoco/blob/main/wasm/CMakeLists.txt)

Known limitations stated by the maintainers
- "These bindings are not yet complete. While the main MuJoCo APIs (`mj_step`, `mj_loadXML`, etc.) are well tested, other APIs (e.g., functions from `mjspec.h`) remain untested in real web applications". — [MuJoCo wasm README](https://github.com/google-deepmind/mujoco/blob/main/wasm/README.md)
- Objects created through the bindings live on the WASM heap and are not garbage-collected; `.delete()` must be called exactly once per object. — [MuJoCo wasm README](https://github.com/google-deepmind/mujoco/blob/main/wasm/README.md)
- Open bug: functions with array out-parameters (example `mj_contactForce`) do nothing when given a plain JS `TypedArray`; the working path is the `mujoco.DoubleBuffer` helper. — [MuJoCo issue #3067](https://github.com/google-deepmind/mujoco/issues/3067)
- A past memory leak in `data.contact.get(i)` was reported and closed in February 2026. — [MuJoCo issue #3068](https://github.com/google-deepmind/mujoco/issues/3068)

Official browser viewers (separate from the bindings)
- MuJoCo Live (live.mujoco.org) is the C++ MuJoCo Studio app compiled to WebAssembly, with physics, UI and Filament rendering in the tab and no server. It accepts drag-and-drop models and `?model=<url>` links; every Menagerie thumbnail links to it. — [Studio web viewers doc](https://github.com/google-deepmind/mujoco/blob/main/doc/studio/web_viewers.rst)
- The MuJoCo README says the WebAssembly Studio app is "slower than native C, since it runs in WebAssembly". — [MuJoCo README](https://github.com/google-deepmind/mujoco/blob/main/README.md)
- A Python `WebViewer` runs the simulation on a host and streams state to the browser over one HTTP/WebSocket port; the browser's WASM client runs `mj_forward` and renders with Filament on WebGL 2. — [Studio web viewers doc](https://github.com/google-deepmind/mujoco/blob/main/doc/studio/web_viewers.rst)
- MuJoCo Live crashed on iPhone Safari (issue opened by a maintainer, 28 July 2026, who wrote that it "work[s] great on all platforms we tested, including macOS"). A commenter traced it to a 1 GiB initial / 4 GiB maximum shared WASM memory. The fix PR "Make MuJoCo Live work on iPhones" was merged on 18 September 2026. — [issue #3442](https://github.com/google-deepmind/mujoco/issues/3442), [PR #3529](https://github.com/google-deepmind/mujoco/pull/3529)

Community projects
- zalo/mujoco_wasm: README now reads "Load and Run MuJoCo 3.12.0 Models using JavaScript and the official MuJoCo WebAssembly Bindings. This project used to be a WASM compilation and set of javascript bindings for MuJoCo, but since Deepmind completed the official MuJoCo bindings, this project is now just a small demo suite". MIT licence, last push 18 November 2026, about 500 stars; depends on `@mujoco/mujoco ^3.12.0` and `three ^0.181.0`. — [zalo/mujoco_wasm](https://github.com/zalo/mujoco_wasm), [package.json](https://github.com/zalo/mujoco_wasm/blob/main/package.json)
- `mujoco-js` on npm (0.0.7, October 2025, described as "The official MuJoCo WebAssembly module") is marked deprecated: "Package no longer supported". — [npm registry JSON](https://registry.npmjs.org/mujoco-js)
- `mujoco-react` (noah-wardlow/mujoco-react): "Composable React Three Fiber wrapper around the official @mujoco/mujoco WASM bindings". v13.1.0 published 20 November 2026, Apache-2.0, depends on `@mujoco/mujoco 4.0.1`, peer deps `three >=0.180`, `@react-three/fiber >=8`. About 21 GitHub stars and 331 weekly downloads. Its README lists "Web Worker physics" as planned, not implemented. — [mujoco-react README](https://github.com/noah-wardlow/mujoco-react), [npm registry JSON](https://registry.npmjs.org/mujoco-react)
- The MuJoCo README also points to `mjswan` (ttktjmt/mjswan) as a project that extends the bindings "with real-time policy control, interactive force application, and more". — [MuJoCo README](https://github.com/google-deepmind/mujoco/blob/main/README.md)
- `mujoco-wasm-forge` is a third-party alternative WASM distribution with a flat ABI and published benchmarks against the official build. — [forge benchmark page](https://mujoco-wasm-forge.readthedocs.io/en/latest/bench.html)
- One web search for a WebGPU port of MJX or MuJoCo Warp found none; MuJoCo Warp is described as designed for NVIDIA hardware. — [mujoco_warp](https://github.com/google-deepmind/mujoco_warp), [MJX docs](https://mujoco.readthedocs.io/en/stable/mjx.html)

### Inferences
- Use `@mujoco/mujoco` and nothing else as the engine dependency. Pin an exact version: MuJoCo shipped 10 releases between late July and December 2026, several with breaking API changes, and the npm package follows each one.
- There is also an unscoped npm package named `mujoco` (latest "3.1.16", published February–March 2026 by a single maintainer who is not among the `@mujoco` organisation maintainers, with a copy of the official README). The official README does not name it. Treat it as not official and do not install it.
- Start with the single-threaded build. It needs no special headers, so it works behind any CDN or inside an iframe. The threaded build only helps collision detection and constraint islands, which this use case barely uses.
- Desktop Safari is likely to work (the maintainers report MuJoCo Live works on macOS, and the single-thread build avoids `SharedArrayBuffer`), but the bindings README does not claim Safari testing.

### Gaps
- No official statement that the npm bindings are tested on Safari (desktop or iOS). Needs a hands-on test on a MacBook in Safari.
- Brax and "MuJoCo Playground" web viewers were not researched. I found no evidence either offers in-browser physics, but I did not check their documentation.
- I did not open the mjswan repository.

---

## 2. API surface needed, with code-level notes

### Takeaway
Everything the app needs is bound in the official package: XML/URDF loading through a virtual file system, `mj_step`, `mj_forward`, `mj_inverse`, `mj_setConst`, and live typed-array views of all the model and data fields in question. Real-valued model parameters can be edited in place at run time; mass, inertia and armature need a follow-up call to `mj_setConst`.

### Cited Findings

Loading
- Canonical pattern: `const mujoco = await loadMujoco(); mujoco.FS.mkdir('/working'); mujoco.FS.mount(mujoco.MEMFS, {root:'.'}, '/working'); mujoco.FS.writeFile('/working/model.xml', text); const model = mujoco.MjModel.mj_loadXML('/working/model.xml'); const data = new mujoco.MjData(model);` — [zalo/mujoco_wasm README](https://github.com/zalo/mujoco_wasm), [MuJoCo wasm README](https://github.com/google-deepmind/mujoco/blob/main/wasm/README.md)
- Bound loaders: `MjModel.mj_loadXML(path[, vfs])`, `MjModel.from_xml_string(xml[, vfs])`, `MjModel.from_xml_path(path[, vfs])`, `MjModel.from_binary_path(path)`, a copy constructor `new MjModel(otherModel)`, and an `MjVFS` class with `addBuffer` and `deleteFile`. — [generated bindings.cc](https://github.com/google-deepmind/mujoco/blob/main/wasm/codegen/generated/bindings.cc)
- Mesh files referenced by the XML must exist in the virtual file system before compiling. mujoco-react does this automatically: "The loader fetches `src + sceneFile`, parses the XML for dependencies (meshes, textures, includes), recursively fetches those too, and writes everything to MuJoCo's in-memory WASM filesystem." It also loads URDF. — [mujoco-react README](https://github.com/noah-wardlow/mujoco-react)
- MuJoCo loads URDF through the same XML entry point; a URDF may carry a `<mujoco><compiler .../></mujoco>` extension block. — [Modeling: URDF extensions](https://github.com/google-deepmind/mujoco/blob/main/doc/modeling.rst)

Stepping, inverse dynamics, forces
- Bound functions confirmed by name in the generated bindings: `mj_step`, `mj_forward`, `mj_inverse`, `mj_inverseSkip`, `mj_rne`, `mj_setConst`, `mj_fullM`, `mj_mulM`, `mj_jac*`, `mj_name2id`, `mj_resetData`, `mj_resetDataKeyframe`, `mj_saveLastXML`, `mju_threadpool`, plus the `MjSpec`/`mjs_*` model-editing API. — [generated bindings.cc](https://github.com/google-deepmind/mujoco/blob/main/wasm/codegen/generated/bindings.cc)
- Bound fields confirmed by name: data `qpos`, `qvel`, `qacc`, `ctrl`, `qfrc_inverse`, `qfrc_actuator`, `actuator_force`, `qfrc_bias`, `qfrc_passive`, `qfrc_constraint`, `sensordata`, `xpos`, `xquat`, `xmat`, `geom_xpos`, `geom_xmat`; model `dof_frictionloss`, `dof_damping`, `dof_armature`, `body_mass`, `body_inertia`, `actuator_forcerange`, `actuator_gainprm`, `actuator_biasprm`, `actuator_gear`, `actuator_ctrlrange`, `jnt_range`, `jnt_stiffness`, `eq_data`, `eq_active`, and `opt` (gravity, timestep). — [generated bindings.cc](https://github.com/google-deepmind/mujoco/blob/main/wasm/codegen/generated/bindings.cc)
- Large numeric arrays such as `data.qpos` are live views into WASM memory: "Any changes in the simulation (e.g., after a call to `mj_step`) will be immediately reflected in this array." Matrices are flat row-major typed arrays. — [MuJoCo wasm README](https://github.com/google-deepmind/mujoco/blob/main/wasm/README.md)
- Named access exists as in Python, for example `model.geom('mygeom')`, `data.jnt('myjoint')`. Named-access bugs for actuators and multi-column per-dof fields were fixed in 3.17.0 for both Python and JavaScript. — [MuJoCo wasm README](https://github.com/google-deepmind/mujoco/blob/main/wasm/README.md), [changelog 3.17.0](https://github.com/google-deepmind/mujoco/blob/main/doc/changelog.rst)
- Inverse dynamics: inputs are `(qpos, qvel, qacc, mocap_pos, mocap_quat)`; "The main output is `mjData.qfrc_inverse`. This is the force that must have acted on the system in order to achieve the observed acceleration". It is "obtained by using the Recursive Newton-Euler algorithm to compute the net force acting on the system, and then subtracting from it all internal forces", and "can also be used to compute the joint torques needed to drive the system along a given reference trajectory; this is known as computed torque control." — [Programming: inverse dynamics](https://github.com/google-deepmind/mujoco/blob/main/doc/programming/simulation.rst)
- With exact forward dynamics, `qfrc_inverse = qfrc_applied + J'·xfrc_applied + qfrc_actuator`. — [Programming: inverse dynamics](https://github.com/google-deepmind/mujoco/blob/main/doc/programming/simulation.rst)
- Force reporting: the `actuatorfrc` sensor "reports the force actually applied" after `forcerange` clamping; `jointactuatorfrc` reports total actuator force on a joint. — [Modeling: force limits](https://github.com/google-deepmind/mujoco/blob/main/doc/modeling.rst)

Changing parameters at run time
- "The general rule is that real-valued parameters are safe to change, while structural integer parameters are not". — [Programming: mjModel changes](https://github.com/google-deepmind/mujoco/blob/main/doc/programming/simulation.rst)
- Listed as "Safe with `mj_setConst`": `body_mass`, `body_inertia`, `body_ipos`, `body_iquat`, `dof_armature`, `qpos0`, `eq_data`. Listed as plain "Safe": `actuator_gainprm`, `actuator_biasprm`. `dof_damping`, `dof_frictionloss`, `actuator_forcerange` and gravity do not appear in the exceptions table, so the general rule applies. — [Programming: mjModel changes](https://github.com/google-deepmind/mujoco/blob/main/doc/programming/simulation.rst)
- "`mj_setConst` uses the passed `mjData` as workspace ... so call `mj_resetData` or restore the state before continuing the simulation." Also: mass and inertia "are usually scaled together", and diagonal inertias must obey the triangle inequality. — [Programming: mjModel changes](https://github.com/google-deepmind/mujoco/blob/main/doc/programming/simulation.rst)
- `mj_setConst` does not recompute things the compiler derived from conventions, for example actuator damping from `dampratio`. — [Programming: mjModel changes](https://github.com/google-deepmind/mujoco/blob/main/doc/programming/simulation.rst)

Actuators for trajectory tracking
- A `position` actuator defaults to `kv="0"` and unlimited force; the docs advise `dampratio="1"` with `implicitfast` and a `forcerange` bound. — [Modeling: tuning](https://github.com/google-deepmind/mujoco/blob/main/doc/modeling.rst)
- A `pid` actuator (3.12.0) takes any subset of position setpoint, velocity setpoint and torque feedforward, with integral action, anti-windup and setpoint rate limiting. — [changelog 3.12.0](https://github.com/google-deepmind/mujoco/blob/main/doc/changelog.rst)
- The Menagerie UR10e uses `general` actuators with `gainprm="5000"`, `biasprm="0 -5000 -500"` (a PD position servo) and `forcerange` of ±330, ±150 and ±56 N·m by joint size. — [Menagerie ur10e.xml](https://github.com/google-deepmind/mujoco_menagerie/blob/main/universal_robots_ur10e/ur10e.xml)

Reading poses for three.js
- zalo's demo copies `data.xpos` and `data.xquat` per body into three.js objects every frame, converting MuJoCo's Z-up frame with `(x, z, -y)` for positions and `(-q1, -q3, q2, -q0)` for quaternions. — [zalo mujocoUtils.js](https://github.com/zalo/mujoco_wasm/blob/main/src/mujocoUtils.js), [zalo main.js](https://github.com/zalo/mujoco_wasm/blob/main/src/main.js)

### Inferences
- Sketch assembled from the sources above (not executed by me):

```ts
import loadMujoco from '@mujoco/mujoco';
const mj = await loadMujoco();
mj.FS.mkdir('/w'); mj.FS.mount(mj.MEMFS, { root: '.' }, '/w');
mj.FS.writeFile('/w/ur10e.xml', xmlText);            // plus any mesh files it references
const model = mj.MjModel.mj_loadXML('/w/ur10e.xml');
const data  = new mj.MjData(model);

// (a) forward simulation with servo actuators
data.ctrl.set(targetJointAngles);
mj.mj_step(model, data);
const tauApplied = data.qfrc_actuator;               // per-DoF actuator torque, after limits

// (b) required torque for a planned motion, no controller involved
data.qpos.set(q); data.qvel.set(qd); data.qacc.set(qdd);
mj.mj_inverse(model, data);
const tauRequired = data.qfrc_inverse;

// live degradation
model.dof_frictionloss[j] = 12;                      // N·m, plain write
model.dof_damping[j]      = 25;
model.actuator_forcerange[2*a]   = -200;             // (min,max) pairs
model.actuator_forcerange[2*a+1] =  200;
model.body_mass[payloadBody] = 8;                    // then:
const q0 = data.qpos.slice(), v0 = data.qvel.slice();
mj.mj_setConst(model, data);                         // uses data as scratch space
data.qpos.set(q0); data.qvel.set(v0); mj.mj_forward(model, data);

data.delete(); model.delete();                       // mandatory, not garbage-collected
```
- Model the payload as its own small body rigidly attached to the flange (a child body with no joint) so that `body_mass` and `body_inertia` of that one body can be edited. Scale inertia with mass.
- Inverse dynamics (b) is the most robust way to get "the true torque needed": it has no controller to tune and cannot go unstable. Forward simulation (a) is needed only where the app wants to show the consequence of a fault, such as an arm lagging its path because the torque limit was lowered.
- `mj_setConst` could be called with a second, throw-away `MjData` to avoid saving and restoring state. This follows from "uses the passed mjData as workspace" but I did not verify it.
- If a joint's `frictionloss` starts at exactly 0 in the XML and is raised later, behaviour should still be correct because the value is real-valued, but I did not verify that the engine creates the friction constraint row in that case. Safer: give every joint a small non-zero `frictionloss` in the XML.
- Prefer generating XML text over the `MjSpec` API in JavaScript, since the maintainers say `mjspec` bindings are untested in real web apps.

### Gaps
- I confirmed bindings by identifier in `bindings.cc`, not by running them. A one-hour spike should exercise `mj_inverse`, `mj_setConst` and writes to each `model.*` array.
- Whether the batch API added in 3.17.0 (`mjb_*`) is available in JavaScript: no `mjb_` identifier appears in `bindings.cc`, so assume it is not.

---

## 3. Performance in WebAssembly

### Takeaway
No published benchmark exists for 6-DOF arms in browser WASM, but third-party measurements of the official build show a 27-DOF humanoid with contacts stepping in about 0.04 ms, which leaves a very large margin for 6 to 20 contact-free arms at a 2 ms timestep. This must be confirmed with a measurement on the target laptop.

### Cited Findings
- Third-party benchmark (mujoco-wasm-forge, Node, 2,000 measured steps): official 3.15.0 single-thread build 0.04058 ms/step on `humanoid` and 0.42072 ms/step on the contact-heavy `cards` model; init median 72.4 ms; peak RSS 215 MiB. Official 3.15.0 multi-thread build: 0.03902 and 0.42376 ms/step. The page says results vary by machine and that the comparison is not strictly like-for-like. — [forge benchmark page](https://mujoco-wasm-forge.readthedocs.io/en/latest/bench.html)
- Same source, older 3.5.0 snapshot (Windows x64, Node 22, 32 logical CPUs): official build 0.021 ms/step humanoid, 0.343 ms/step cards; in-browser time from navigation to first rendered snapshot for humanoid was about 0.3 s with the forge build. — [forge benchmark page](https://mujoco-wasm-forge.readthedocs.io/en/latest/bench.html)
- MuJoCo 4.1.0 added a portable 4-wide SIMD layer "supporting AVX/FMA, ARM NEON, WebAssembly SIMD128" and reports native CPU stepping about 1.4x faster on average across its benchmark suite. — [changelog 4.1.0](https://github.com/google-deepmind/mujoco/blob/main/doc/changelog.rst)
- Timestep guidance: "`2 ms` is usually reasonable, or slightly high, for contact-rich manipulation"; throughput "scales linearly with timestep up to the stability limit". — [Modeling: tuning](https://github.com/google-deepmind/mujoco/blob/main/doc/modeling.rst)
- Integrator guidance: "Use `implicitfast` for most models: it has nearly the same per-step cost as `Euler`" while integrating actuator velocity feedback implicitly. The team is "currently trialling `discrete` as a candidate to replace `implicitfast`", which stays stable at larger timesteps with stiff servos. — [Modeling: tuning](https://github.com/google-deepmind/mujoco/blob/main/doc/modeling.rst)
- Cost of friction: joint `damping` and `armature` are free, "whereas dry `frictionloss` adds an active constraint row per joint". — [Modeling: tuning](https://github.com/google-deepmind/mujoco/blob/main/doc/modeling.rst)
- Compiler option `discardvisual` removes purely visual geoms and "often enables smaller mjModel structs and faster simulation". Individual engine stages can be switched off with `option/flag` (for example `contact`, `constraint`, `frictionloss`, `limit`). — [XML reference](https://github.com/google-deepmind/mujoco/blob/main/doc/XMLreference.rst)
- Reference demos step physics on the main thread inside the render loop: zalo's loop steps until simulated time catches up with wall time and caps the backlog at 35 ms; the official demo app calls `mj_step` inside `requestAnimationFrame`. — [zalo main.js](https://github.com/zalo/mujoco_wasm/blob/main/src/main.js), [official demo app.ts](https://github.com/google-deepmind/mujoco/blob/main/wasm/demo_app/app.ts)
- mujoco-react exposes `substeps` ("mj_step calls per frame") and lists worker-thread physics as not implemented. — [mujoco-react README](https://github.com/noah-wardlow/mujoco-react)

### Inferences
- Budget: at a 2 ms timestep, real time needs 500 steps per second. If 20 arms (120 DOF, no contacts, 120 friction rows) cost even 0.5 ms per step, which is more than ten times the humanoid figure above, that is 25% of one core. I expect the real figure to be far lower. Inverse dynamics alone (`mj_inverse`) is cheaper than a forward step.
- One model or many: both should work. Separate small models (one `MjModel` copy and one `MjData` per arm) keep each arm's degradation parameters independent, isolate a numerical blow-up to one arm, and let arms be stepped or reset individually. One combined model means a single `mj_step` call. I would start with separate models and switch only if profiling shows per-call overhead matters.
- Disable contacts entirely for the arms (`<option><flag contact="disable"/></option>` or give all geoms `contype="0" conaffinity="0"`). Arms following planned paths do not need collision physics, and removing it removes the main source of cost and instability.
- Main thread versus Web Worker: for this load the main thread is sufficient and simpler. Move physics to a dedicated Web Worker only if frame time suffers; that needs no `SharedArrayBuffer` if state is posted as a transferable `Float32Array` per frame. The single-thread WASM build runs fine inside a worker.
- Do not tie physics to frame rate. Use a fixed timestep with a catch-up loop and a cap, as in the zalo demo, so a background tab or a slow frame does not cause a burst of thousands of steps.

### Gaps
- No measurement exists for this workload in Chrome or Safari on a MacBook. This is the first thing the team should measure (see step list).
- The forge 3.15.0 table does not state its hardware; the numbers come from a third party, not from DeepMind.

---

## 4. Robot models

### Takeaway
MuJoCo Menagerie contains a ready UR10e (MJCF, OBJ meshes, BSD-3-Clause) but no heavy industrial arm: no ABB, no KUKA KR, no FANUC R-2000, no Yaskawa, Kawasaki or Stäubli. The best heavy-arm sources are manufacturer-published URDF packages with inertial data under Apache-2.0: FANUC's official `fanuc_description` (R-2000iC/210F and many others) and KUKA's `kuka_robot_descriptions` (KR 210 R2700-2). The ROS-Industrial ABB IRB 6700 package has meshes and kinematics but no mass or inertia at all.

### Cited Findings

Menagerie contents (README on `main`, read 11 December 2026)
- Arms listed: Franka Emika Panda, Franka FR3, Franka FR3 v2, UFactory Lite 6, UFactory xArm7, Unitree Z1, Universal Robots UR5e, Universal Robots UR10e, Rethink Sawyer, ROBOTIS OMY-3M, KUKA LBR iiwa 14, Trossen ViperX 300, Trossen WidowX 250, Trossen WXAI, Kinova Gen3, AgileX PiPER, Flexiv Rizon4, Flexiv Rizon4S, ARX L5, SO-ARM100, SO101, Low-Cost Robot Arm, I2RT YAM, Seeed reBot DevArm, Dynamixel 2R, FANUC CRX-5iA. Dual arms: ALOHA, Franka FR3 Duo. — [Menagerie README](https://github.com/google-deepmind/mujoco_menagerie/blob/main/README.md)
- Each model has its own LICENSE file; "consult the LICENSE files under each specific model subdirectory". — [Menagerie README](https://github.com/google-deepmind/mujoco_menagerie/blob/main/README.md)

UR10e in Menagerie
- Directory holds `ur10e.xml` (6.9 KB), `scene.xml`, and `assets/` with 20 OBJ files totalling about 33.3 MB (largest single file 5.5 MB). — [Menagerie universal_robots_ur10e](https://github.com/google-deepmind/mujoco_menagerie/tree/main/universal_robots_ur10e)
- Licence BSD-3-Clause, copyright 2018 ROS Industrial Consortium. Requires MuJoCo 2.3.3 or later. — [UR10e LICENSE](https://github.com/google-deepmind/mujoco_menagerie/blob/main/universal_robots_ur10e/LICENSE), [UR10e README](https://github.com/google-deepmind/mujoco_menagerie/blob/main/universal_robots_ur10e/README.md)
- Every link has an explicit `<inertial>` (masses 4.0, 7.778, 12.93, 3.87, 1.96, 1.96, 0.202 kg). Joints have `armature="0.1"` and damping 10, 5 or 2. Collision geoms are capsules and cylinders, not meshes. Integrator `implicitfast`. — [ur10e.xml](https://github.com/google-deepmind/mujoco_menagerie/blob/main/universal_robots_ur10e/ur10e.xml)
- The README warns that the actuator gains, damping and armature "have not been carefully tuned". — [UR10e README](https://github.com/google-deepmind/mujoco_menagerie/blob/main/universal_robots_ur10e/README.md)

Heavy-arm candidates
- FANUC official: `FANUC-CORPORATION/fanuc_description` (ROS 2, Apache-2.0, package version 2.3.0) has packages for CRX, CR, LR Mate, M-10, M-20, M-710, M-800, M-810, paint robots, R-1000iA and R-2000. The R-2000 package includes `r2000ic_210f`, `r2000ic_165f`, `r2000ic_270f` and 25 or more other variants. — [fanuc_description](https://github.com/FANUC-CORPORATION/fanuc_description)
- The `r2000ic_210f` macro has 7 `<inertial>` blocks (masses 201, 381, 211, 267, 10.5, 19.1, 0.982 kg), joint effort limits of 10000, 20000, 20000, 5000, 5000, 3000, visual meshes in DAE and collision meshes in STL. — [r2000ic_210f_urdf_macro.xacro](https://github.com/FANUC-CORPORATION/fanuc_description/blob/main/fanuc_r2000_description/urdf/r2000ic_210f_urdf_macro.xacro)
- DeepMind already converted one model from this FANUC repo (CRX-5iA) for Menagerie and documented the steps, stating "The URDF, meshes, and inertial parameters are © 2025–2026 FANUC CORPORATION and FANUC America Corporation, released under Apache-2.0". — [Menagerie fanuc_crx5ia README](https://github.com/google-deepmind/mujoco_menagerie/blob/main/fanuc_crx5ia/README.md)
- KUKA: `kroshu/kuka_robot_descriptions` (Apache-2.0, package version 2.0.2) has `kuka_quantec_support` with `kr210_r2700_2`, `kr210_r3100_2`, `kr210_r3300_2_k`, `kr240_r2900_2`, `kr300_r2700_2`, and `kuka_fortec_support` with KR 240 to KR 500 class arms. — [kuka_robot_descriptions](https://github.com/kroshu/kuka_robot_descriptions)
- The `kr210_r2700_2` macro has 7 `<inertial>` blocks (masses 226, 363, 232, 190, 42.4, 17.0, 6.6 kg), effort limits 7290, 8910, 6989, 2274, 1398, 782 N·m, and STL for both visual and collision meshes (visual files up to 4.7 MB). The repo's "What is verified?" table ticks "Inertial values" for `kr210_r2700_2`, `kr210_r3100_2` and `kr210_r3300_2_k`, and leaves it blank for `kr210_r2700_extra` and `kr210_r3100_ultra`. — [kr210_r2700_2_macro.xacro](https://github.com/kroshu/kuka_robot_descriptions/blob/master/kuka_quantec_support/urdf/kr210_r2700_2_macro.xacro), [kuka_robot_descriptions README](https://github.com/kroshu/kuka_robot_descriptions/blob/master/README.md)
- ABB: `ros-industrial/abb` has `abb_irb6700_support` (Apache-2.0, variants 200/2.60 and 235/2.65, STL meshes). Its URDF macro contains zero `<inertial>` elements, every joint has `effort="0"`, and it includes two extra `mimic` joints for the balancing cylinder and piston. The IRB 6640, 6600, 7600, 4600 and 2400 macros I checked also have zero `<inertial>` elements. — [abb_irb6700_support macro](https://github.com/ros-industrial/abb/blob/noetic-devel/abb_irb6700_support/urdf/irb6700_200_260_macro.xacro), [ros-industrial/abb](https://github.com/ros-industrial/abb)
- KUKA (older): `ros-industrial/kuka_experimental` has `kuka_kr210_support` (`kr210l150`, licence field "BSD", DAE visual meshes). It has 7 `<inertial>` blocks but with masses of 1572.9, 1385.5, 958.6, 710.0, 173.7, 72.2 and 6.3 kg, and `effort="0"` on every joint. — [kr210l150_macro.xacro](https://github.com/ros-industrial/kuka_experimental/blob/melodic-devel/kuka_kr210_support/urdf/kr210l150_macro.xacro)
- FANUC (older): `ros-industrial/fanuc` has `fanuc_r2000ib_support`, `fanuc_r2000ic_support`, `fanuc_m900ia_support`, `fanuc_m900ib_support` among others. The awesome-robot-descriptions table marks the M-710iC from this repo as BSD-3-Clause with visuals and collisions but no inertias. — [ros-industrial/fanuc](https://github.com/ros-industrial/fanuc), [awesome-robot-descriptions](https://github.com/robot-descriptions/awesome-robot-descriptions)
- Yaskawa: `ros-industrial/motoman` has support packages for GP110, GP165R, GP180, GP200R, GP215, GP225, GP250, MS210 and others. — [ros-industrial/motoman](https://github.com/ros-industrial/motoman)

Aggregators
- `robot_descriptions.py` arm list includes `ur10e_mj_description` (MJCF, Menagerie), `ur10e_description` (URDF from Universal Robots' official ROS 2 description repo, BSD-3-Clause), `fanuc_m710ic_description` (URDF, BSD-3-Clause) and the Franka, Kinova, KUKA iiwa, UFactory, Flexiv, Trossen and hobby arms. It has no ABB IRB arm, no KUKA KR arm and no FANUC R-2000. — [robot_descriptions.py README](https://github.com/robot-descriptions/robot_descriptions.py)
- Licence trap in the same list: UR15, UR18, UR20, UR30 and UR8 Long are marked "Universal Robots Terms for Graphical Documentation ✖️" rather than BSD-3-Clause. UR10e is BSD-3-Clause. — [robot_descriptions.py README](https://github.com/robot-descriptions/robot_descriptions.py)
- `awesome-robot-descriptions` arm list: e.DO, FR3, Gen2/Gen3, iiwa 7/14, Med 7/14, Lite 6, M-710iC, Panda, PiPER, Rizon4, Sawyer, SO-ARM, UR3/5/10 and e-series, ViperX, WidowX, xArm5/6/7, Z1. Again no heavy ABB, KUKA KR or FANUC R-2000 entry. The UR10 URDF entry points to Gepetto example-robot-data. — [awesome-robot-descriptions](https://github.com/robot-descriptions/awesome-robot-descriptions)

How to build the heavy arm for MuJoCo
- DeepMind's own recipe for the FANUC CRX-5iA: expand the xacro to plain URDF; convert visual DAE meshes to OBJ; add `<mujoco><compiler meshdir="assets" discardvisual="false" fusestatic="false" balanceinertia="true"/></mujoco>` inside `<robot>`; load in MuJoCo and save as MJCF; tidy into `<default>` classes; add position actuators "using the URDF effort limits as `forcerange`" and tune `armature`, `damping`, `frictionloss` for `implicitfast`; add contact exclusions and a home keyframe. — [Menagerie fanuc_crx5ia README](https://github.com/google-deepmind/mujoco_menagerie/blob/main/fanuc_crx5ia/README.md)
- The UR10e recipe is the same, with DAE to OBJ done in Blender and OBJ processing by `obj2mjcf`. — [UR10e README](https://github.com/google-deepmind/mujoco_menagerie/blob/main/universal_robots_ur10e/README.md)
- Supported mesh content types are `model/vnd.mujoco.msh`, `model/obj` and `model/stl`. COLLADA (DAE) is not in the list. — [XML reference: mesh](https://github.com/google-deepmind/mujoco/blob/main/doc/XMLreference.rst)
- URDF specifics: the compiler attributes `strippath`, `angle`, `fusestatic` and `discardvisual` have different defaults for URDF (`fusestatic` and `discardvisual` default to true). A joint's `<limit effort>` becomes `actuatorfrcrange`. URDF files are not schema-checked, so "mis-typed attribute names are silently ignored". The docs recommend converting once and then working only with the MJCF. — [Modeling: URDF extensions](https://github.com/google-deepmind/mujoco/blob/main/doc/modeling.rst)
- Since 3.7.0 URDF parsing no longer forces `strippath="true"`; set it yourself if mesh paths contain `package://` directories. — [changelog 3.7.0](https://github.com/google-deepmind/mujoco/blob/main/doc/changelog.rst)
- Missing inertia: `inertiafromgeom` takes false, true or auto (default auto). With "true", "the mass and inertia of each body will be inferred from the geoms attached to it, overriding any values specified with the `inertial` element"; with "auto" the inference happens only for bodies that lack an `inertial` element (paraphrased; the sentence was cut off in my extract). `balanceinertia`, `boundmass` and `boundinertia` repair invalid or missing values. — [XML reference: compiler](https://github.com/google-deepmind/mujoco/blob/main/doc/XMLreference.rst)
- Convex hulls for mesh collision are built with qhull; `maxhullvert` caps hull vertices. — [XML reference: mesh](https://github.com/google-deepmind/mujoco/blob/main/doc/XMLreference.rst)

### Inferences
- Best heavy-arm choice: FANUC R-2000iC/210F from the official FANUC repo. It is the exact class asked for, the licence is Apache-2.0, the manufacturer supplies inertial data, and DeepMind has already published a worked conversion of a sibling model from the same repo. Second choice: KUKA KR 210 R2700-2 from `kuka_robot_descriptions`, which additionally has plausible non-round effort limits and inertia marked as verified.
- ABB IRB 6700 is the weakest candidate for physics: no mass, no inertia, no effort limits. It can still be used by letting MuJoCo infer inertia from the collision or visual meshes with an assumed density, scaled so total mass matches the ABB datasheet, but the per-link distribution will be a guess. The two `mimic` joints (balancer cylinder and piston) should be deleted or frozen for a first version.
- The FANUC effort limits are suspiciously round (10000, 20000, 5000, 3000). Treat them as conservative caps, not as rated torques, and check against FANUC data sheets before using them as "actuator force limits".
- The `kuka_experimental` KR 210 masses sum to about 4,880 kg, which looks like solid-CAD volume times steel density. I would not use those inertials. The newer `kuka_robot_descriptions` values sum to about 1,077 kg.
- The xacro files need the ROS `xacro` tool (or the `xacro` Python package) once, offline. The conversion and mesh work is a one-off desktop job in Python MuJoCo plus Blender; nothing about it runs in the browser.
- Mesh weight matters for the web: the UR10e visual OBJs are 33 MB. For the browser, do not feed visual meshes to MuJoCo at all (see section 6).

### Gaps
- The "200,000-face STL limit": I found no such limit in the current XML reference or in `src/user/user_mesh.cc` (a search for "200000" returned nothing). I could not confirm whether it was removed or in which version. Assume it may not apply to MuJoCo 4.x, but keep meshes small anyway.
- Whether MuJoCo's URDF importer honours `<mimic>` joints: not checked.
- Inertial data status of the Yaskawa `motoman_*_support` packages and of `ros-industrial/fanuc` R-2000 packages: not checked file by file.
- Stäubli, Kawasaki, Comau, Nachi and Denso heavy arms: not researched.
- NVIDIA Isaac / USD robot assets and Gepetto example-robot-data contents: not checked. Note MuJoCo's USD decoder is a plugin that the changelog says "can only be loaded from a Python process", so USD assets would need offline conversion in any case. — [changelog 4.0.1](https://github.com/google-deepmind/mujoco/blob/main/doc/changelog.rst)
- Real datasheet masses and rated joint torques for the IRB 6700, KR 210 and R-2000iC were not looked up.

---

## 5. Modelling degradation and joint imperfections

### Takeaway
MuJoCo has documented, first-class knobs for every effect on the list: dry friction (`frictionloss`), viscous damping, reflected rotor inertia (`armature`), backlash (a second slack joint), torque saturation (`forcerange`), and, since April 2026, a `dcmotor` actuator with winding resistance, back-EMF, a thermal model and LuGre friction. I found no published MuJoCo example aimed at predictive maintenance, so the degradation schedule itself is the startup's own design.

### Cited Findings
- Backlash, official recipe: "define two hinge joints with identical position and orientation", actuate only the first, give it `armature`, and put a small `range` on the second: "The small joint range on J2 keeps it near 0, yet allows it to move a bit ... producing a backlash effect." A soft equality constraint on J2 is the documented alternative, giving a softer transition. — [Modeling: backlash](https://github.com/google-deepmind/mujoco/blob/main/doc/modeling.rst)
- Rotor inertia: "Geared actuators add reflected rotor inertia (I_rotor·N²) that often exceeds the link inertia of wrists ...; adding realistic `armature` improves realism, mass-matrix conditioning, and timestep stability for free." — [Modeling: tuning](https://github.com/google-deepmind/mujoco/blob/main/doc/modeling.rst)
- Since 3.7.0 actuators with joint transmissions "can now contribute `damping` and `armature` to their transmission target ... scaled by gear² ('reflected' damping/inertia)". — [changelog 3.7.0](https://github.com/google-deepmind/mujoco/blob/main/doc/changelog.rst)
- Saturation: three mechanisms, `ctrlrange` (clamp command), actuator `forcerange` (clamp output force) and joint `actuatorfrcrange` (clamp total actuator force on a joint). While saturated "the actuator adds no implicit damping", so light links need some armature and passive damping. — [Modeling: force limits and tuning](https://github.com/google-deepmind/mujoco/blob/main/doc/modeling.rst)
- `dcmotor` actuator (added 3.7.0, controller redesigned 3.12.0): "Supports optional electrical dynamics (inductance), cogging torque, thermal resistance variation, and LuGre friction." Attributes include `resistance` (ohm), `motorconst` (Kt, Ke), `nominal` (voltage, stall torque, no-load speed), `inductance`, `thermal` (thermal resistance K/W, capacitance J/K, time constant, temperature coefficient, reference and ambient temperature; "Adds one activation variable for winding temperature"), `saturation` (max torque or current, current slew rate), `cogging`, `lugre` (bristle stiffness and damping, Coulomb, static, Stribeck velocity), and an on-board PID `controller` with position, velocity and feedforward inputs. `input="none"` makes it a purely passive friction and back-EMF element. A technical note PDF accompanies it. — [XML reference: actuator/dcmotor](https://github.com/google-deepmind/mujoco/blob/main/doc/XMLreference.rst), [changelog 3.7.0 and 3.12.0](https://github.com/google-deepmind/mujoco/blob/main/doc/changelog.rst)
- System identification: the docs point to a Python `mujoco.sysid` toolbox that fits `armature`, `damping`, `frictionloss`, actuator gains and delays to recorded trajectories. — [Modeling: system identification](https://github.com/google-deepmind/mujoco/blob/main/doc/modeling.rst)
- Actuator and sensor delays are supported through history buffers (`delay`, `nsample`). Sensors have `noise` and `cutoff` attributes. — [Modeling: delays](https://github.com/google-deepmind/mujoco/blob/main/doc/modeling.rst), [XML reference: sensor](https://github.com/google-deepmind/mujoco/blob/main/doc/XMLreference.rst)
- MuJoCo 4.0.0 added elasto-plastic joint springs (`springyield`) with stored plastic deformation. — [changelog 4.0.0](https://github.com/google-deepmind/mujoco/blob/main/doc/changelog.rst)
- Literature, from one web search (summaries only, papers not opened): robotics papers implement backlash in MuJoCo with the manual's two-joint construction and dry friction with the joint friction constraint; one reinforcement-learning paper injects a jammed-joint fault by restricting the joint's range; one paper argues the Coulomb-viscous model in simulators such as MuJoCo is too simple for servo actuators. Which of the three linked papers makes which statement was not verified. — [arXiv 1910.01240](https://arxiv.org/pdf/1910.01240), [arXiv 2410.08650](https://arxiv.org/pdf/2410.08650v4), [arXiv 2507.00273](https://arxiv.org/pdf/2507.00273)

### Inferences
- Mapping for the app:
  - bearing or gearbox wear: raise `dof_frictionloss` and `dof_damping` over time (plain live writes);
  - gear play: build the slack joint into the XML from the start with a tiny range, then widen `jnt_range` of that joint live;
  - weak drive, undervoltage or a supply problem: shrink `actuator_forcerange`, or lower `gainprm`/`biasprm`;
  - heavier or off-centre payload: `body_mass`, `body_inertia`, `body_ipos` of the payload body plus `mj_setConst`;
  - motor heating: either the startup's own layer fed by `qfrc_actuator` and `qvel`, or MuJoCo's `dcmotor` thermal state.
- The `dcmotor` actuator overlaps with the startup's planned electricity and heat layer. It is new (eight months old, redesigned once already in August 2026) and its parameter arrays are "computed internally", so live-editing its parameters is less straightforward than editing `dof_frictionloss`. Sensible split: keep MuJoCo for rigid-body torque with simple position or PID actuators, keep electricity, heat and wear in the startup's layer, and treat `dcmotor` as a reference to validate that layer against.
- The slack-joint backlash model doubles the DOF count per joint it is applied to and adds a limit constraint. Apply it only to the joints being demonstrated.
- Inverse dynamics on a model with a slack joint needs accelerations for the slack DOF too, which a planned trajectory does not provide. Use forward simulation for the backlash demo and inverse dynamics elsewhere.

### Gaps
- No published MuJoCo-based degradation or predictive-maintenance example was found. Closest hits were a UR5 backlash study done in Simulink and non-MuJoCo friction-diagnosis papers (seen only in search summaries).
- Whether the engine actually adds noise for the sensor `noise` attribute, or only stores it as metadata, was not verified. Plan to add sensor noise in the startup's own code.
- I did not read the `dcmotor` technical note PDF, and did not confirm whether `dcmotor` state (current, temperature) is exposed conveniently in JavaScript.

---

## 6. Rendering link to three.js / react-three-fiber

### Takeaway
The established pattern is: MuJoCo owns the state, three.js owns the picture, and each frame the app copies body positions and quaternions from `data.xpos` / `data.xquat` into three.js objects with a Z-up to Y-up conversion. A maintained React Three Fiber wrapper (`mujoco-react`) exists, but for a factory scene it is better to render your own compressed GLB meshes and keep MuJoCo's model free of visual meshes.

### Cited Findings
- zalo/mujoco_wasm builds three.js geometry directly from the compiled model (`model.mesh_vert`, `mesh_face`, `mesh_normal` sliced by `mesh_vertadr`/`mesh_faceadr`), groups geoms under one `THREE.Group` per body, and each frame applies `getPosition(data.xpos, b, ...)` and `getQuaternion(data.xquat, b, ...)`. — [zalo mujocoUtils.js](https://github.com/zalo/mujoco_wasm/blob/main/src/mujocoUtils.js), [zalo main.js](https://github.com/zalo/mujoco_wasm/blob/main/src/main.js)
- The official repo ships a small three.js demo (`wasm/demo_app/app.ts`, Vite, OrbitControls). The maintainers say they want a better example and welcome contributions. — [official demo app.ts](https://github.com/google-deepmind/mujoco/blob/main/wasm/demo_app/app.ts), [MuJoCo wasm README](https://github.com/google-deepmind/mujoco/blob/main/wasm/README.md)
- mujoco-react provides `<MujocoProvider>`, `<MujocoCanvas>` (props include `gravity`, `timestep`, `substeps`, `paused`, `speed`), hooks such as `useBeforePhysicsStep`, `useCtrl`, `useSensor`, `useBodyState`, `useBodyMeshes`, an instanced renderer that syncs from `data.geom_xpos`/`data.geom_xmat`, a `hiddenBodies` prop ("The bodies still simulate ...; only rendering is skipped"), and loading straight from a Menagerie URL. — [mujoco-react README](https://github.com/noah-wardlow/mujoco-react)
- MuJoCo re-centres every mesh at compile time and stores the applied offsets in `mjModel.mesh_pos` and `mesh_quat`; "these are required if one reads vertex data from the source and needs to re-apply the transform". — [XML reference: mesh](https://github.com/google-deepmind/mujoco/blob/main/doc/XMLreference.rst)
- MuJoCo's own web viewer (MuJoCo Live) renders with Filament, not three.js. — [Studio web viewers doc](https://github.com/google-deepmind/mujoco/blob/main/doc/studio/web_viewers.rst)

### Inferences
- Recommended split for a factory scene:
  - Physics model: bodies, joints, explicit `<inertial>` on every link, actuators, no mesh assets (or only primitive collision shapes). The Menagerie UR10e already has explicit inertials and primitive collision geoms, so its visual geoms and the 33 MB of OBJ can simply be removed from the physics XML. This makes model load near-instant and removes the virtual-file-system mesh step.
  - Visual model: one GLB per link, decimated and Draco or Meshopt compressed, loaded with three.js `GLTFLoader` and instanced across arms of the same type. Parent each link mesh to a `THREE.Group` driven by that body's `xpos`/`xquat`.
  - Because the Menagerie UR10e visual geoms have no extra `pos`/`quat` (the mesh frame is the body frame), the original OBJ, converted to GLB without re-centring, lines up with the body frame directly. Do not read vertices back out of MuJoCo for this path, or the `mesh_pos`/`mesh_quat` re-centring must be undone.
- Keep one conversion function for the Z-up to Y-up change (or set `camera.up` to Z and skip the conversion, as the mujoco-react example does with `up: [0, 0, 1]`).
- Copy poses inside the render callback after stepping; with R3F do it in `useFrame` and mutate object transforms directly rather than through React state.
- mujoco-react is useful for a quick prototype and as reference code. For the product I would depend on `@mujoco/mujoco` directly: the wrapper is a single-maintainer project with low adoption that has gone through 13 major versions in ten months, and it bundles features this app does not need.

### Gaps
- I did not verify how mujoco-react handles multiple independent models in one canvas.
- No source was found describing a production-scale (tens of robots) three.js plus MuJoCo WASM deployment.

---

## 7. Fallbacks if MuJoCo in the browser is not practical

### Takeaway
None of the general-purpose browser physics engines documents a joint-torque or inverse-dynamics API, so they are poor substitutes for this requirement. The realistic fallbacks are (1) a small recursive Newton-Euler routine in TypeScript using the same link masses and inertias, (2) the community `pinocchio-js` WASM port, or (3) MuJoCo running natively on a server and streaming state, for which DeepMind now ships an official viewer.

### Cited Findings
- Rapier: the JavaScript joint guide documents impulse joints in detail and mentions `World.createMultibodyJoint` without detail. Motors are PD-based (`configureMotorPosition`, `configureMotorVelocity`, `configureMotor`). The page documents no API to read motor or joint torque and no inverse-dynamics function. The Rust guide says multibody joints use reduced coordinates, an approach it describes as generally preferred in robotics (paraphrased from a search summary). — [Rapier JS joints guide](https://rapier.rs/docs/user_guides/javascript/joints), [Rapier joint constraints guide](https://rapier.rs/docs/user_guides/rust/joint_constraints/)
- Jolt Physics for JS (`jolt-physics` on npm) ships single-thread and multi-thread WASM builds and exposes "Almost the entire Jolt interface". Its README does not mention inverse dynamics or articulated-body torque output. — [JoltPhysics.js README](https://github.com/jrouwe/JoltPhysics.js)
- pinocchio-js: a community "WebAssembly port of the Pinocchio rigid body dynamics library" with RNEA inverse dynamics, ABA forward dynamics, CRBA mass matrix, Jacobians and a pure-JS URDF parser. Version 1.4.0, BSD-2-Clause, about 610 KB unpacked, created February 2026, last modified August 2026, 17 downloads in the last week. — [npm registry JSON](https://registry.npmjs.org/pinocchio-js), [pinocchio-js repo](https://github.com/Mostafasaad1/pinocchio-js)
- Hand-written RNEA: MuJoCo itself computes `qfrc_inverse` "by using the Recursive Newton-Euler algorithm". Standard references are Featherstone and Orin's survey and the Modern Robotics chapter on Newton-Euler inverse dynamics. A web search found no maintained JavaScript or TypeScript RNEA library other than pinocchio-js; it found C++ (RBDL, Pinocchio) and Rust (`dynibo`) implementations. — [Programming: inverse dynamics](https://github.com/google-deepmind/mujoco/blob/main/doc/programming/simulation.rst), [Featherstone and Orin 2000](https://www.cs.washington.edu/homes/todorov/courses/amath533/FeatherstoneOrin00.pdf), [Modern Robotics 8.3](https://modernrobotics.northwestern.edu/?p=86), [dynibo crate](https://docs.rs/crate/dynibo/0.4.1)
- Server-side MuJoCo: the official Python `WebViewer` "runs headless on the host CPU with no native graphics or windowing dependencies" and streams model and per-frame state over a single HTTP/WebSocket port; several browsers can connect, with one controller and the rest spectators. — [Studio web viewers doc](https://github.com/google-deepmind/mujoco/blob/main/doc/studio/web_viewers.rst)

### Inferences
Honest pros and cons for a demo that must be reliable on stage:

| Option | For | Against |
|---|---|---|
| MuJoCo WASM (`@mujoco/mujoco`), single-thread | Official, Apache-2.0, exact torques, live parameter edits, no server, no special headers, works offline once cached | 5.9 MB WASM to download, bindings still labelled WIP, manual memory management, Safari not explicitly tested |
| Hand-written RNEA in TypeScript | A few hundred lines, zero dependencies, deterministic, trivially fast, nothing to load; gives torque for a known motion exactly | Inverse dynamics only: no forward simulation, so no "arm lags or fails because torque ran out", no backlash dynamics; friction and saturation must be added by hand; must be validated against MuJoCo offline |
| pinocchio-js | RNEA and forward dynamics from URDF, small binary | Single maintainer, very low adoption, no frictionloss, actuator or backlash model |
| Rapier or Jolt | Mature WASM engines, good for boxes on conveyors | No documented way to read true joint torque; maximal-coordinate joints by default; not designed for robot dynamics accuracy |
| MuJoCo on a server plus WebSocket | Full native MuJoCo, any feature, official viewer exists | Needs a server and venue network; latency and connection loss are the classic stage failures; cost scales with viewers |
| Pre-recorded replay | Cannot fail; torques computed offline by native MuJoCo | Not interactive; parameter sliders would be fake unless several variants are pre-computed |

- The safest stage design layers these: MuJoCo WASM as the live engine, a recorded trajectory-plus-torque file as an automatic fallback if the WASM module fails to initialise within a few seconds, and all assets cached locally (service worker) so venue Wi-Fi is irrelevant.
- A TypeScript RNEA is also worth having regardless, as an independent cross-check of the numbers shown on screen.

### Gaps
- Drake: not researched; I found nothing suggesting a browser build but did not check.
- Jolt licence and whether its constraint motors expose applied torque: not checked.
- Whether Rapier's Rust API (as opposed to the JS guide page) exposes multibody joint forces: not checked.
- Whether `dynibo` compiles to WASM: not checked.

---

## 8. Other things to know before committing

### Takeaway
Licensing is clean for the engine and for the recommended models, the download is about 6 MB of WASM plus whatever meshes the team ships, and the main operational risks are upstream churn, manual memory management and untested Safari and mobile behaviour.

### Cited Findings
- Engine licence: Apache-2.0 for source; the npm package declares Apache-2.0. — [MuJoCo README](https://github.com/google-deepmind/mujoco/blob/main/README.md), [npm registry JSON](https://registry.npmjs.org/@mujoco%2Fmujoco)
- Model licences are per model: UR10e BSD-3-Clause; FANUC descriptions Apache-2.0; KUKA descriptions Apache-2.0; ABB support packages Apache-2.0. — [UR10e LICENSE](https://github.com/google-deepmind/mujoco_menagerie/blob/main/universal_robots_ur10e/LICENSE), [fanuc_description](https://github.com/FANUC-CORPORATION/fanuc_description), [kuka_robot_descriptions](https://github.com/kroshu/kuka_robot_descriptions), [abb_irb6700_support LICENSE](https://github.com/ros-industrial/abb/blob/noetic-devel/abb_irb6700_support/LICENSE)
- Newer UR models (UR15, UR18, UR20, UR30, UR8 Long) carry a non-open "Terms for Graphical Documentation" licence. — [robot_descriptions.py README](https://github.com/robot-descriptions/robot_descriptions.py)
- Release cadence and breaking changes: ten MuJoCo releases from 3.11.0 (27 July 2026) to 4.1.0 (1 December 2026); 4.0.0 and the unreleased next version both list breaking API changes; 4.0.1 fixed a solver bug introduced in 4.0.0 that caused "slow convergence, wrong accelerations and divergence". — [changelog](https://github.com/google-deepmind/mujoco/blob/main/doc/changelog.rst)
- Bundler note: "Ensure your bundler or dev server serves the `.wasm` asset at runtime." mujoco-react notes Vite needs the package excluded from dependency pre-bundling when using worker assets. — [MuJoCo wasm README](https://github.com/google-deepmind/mujoco/blob/main/wasm/README.md), [mujoco-react README](https://github.com/noah-wardlow/mujoco-react)
- Init cost: third-party measurement of the official single-thread build in Node gives a median init of about 72 ms; humanoid compile and load about 8 ms. — [forge benchmark page](https://mujoco-wasm-forge.readthedocs.io/en/latest/bench.html)
- Mobile: the MuJoCo README says mujoco.org lets you "explore MuJoCo on desktop or mobile with nothing to install"; the iPhone crash of MuJoCo Live was fixed in September 2026. — [MuJoCo README](https://github.com/google-deepmind/mujoco/blob/main/README.md), [PR #3529](https://github.com/google-deepmind/mujoco/pull/3529)

### Inferences
- Apache-2.0 and BSD-3-Clause both allow commercial use with attribution and licence notices; ship a third-party notices page listing MuJoCo, each robot description, and three.js. Robot names and liveries are trademarks of their makers, which is a separate matter from the mesh licence; have counsel look at how brand names are shown.
- The 5.9 MB WASM should compress to roughly a third with Brotli (typical for WASM, not measured here). Use `WebAssembly.instantiateStreaming` (the default Emscripten path) and long-lived cache headers.
- Pin `@mujoco/mujoco` to an exact version and upgrade deliberately. Avoid x.0.0 releases for a stage demo; 4.0.0 had a solver regression fixed five days later.
- Wrap every `MjModel`, `MjData` and buffer in a small owner class with a `dispose()` method. Leaks are the most likely long-session failure for a kiosk-style demo.
- iOS Safari has tighter WASM memory limits than desktop. The single-thread build with a mesh-free physics model should have a small footprint, but treat phones as best-effort until tested.

### Gaps
- Actual compressed transfer size and cold-start time in Chrome and Safari: not measured.
- No information found on long-running stability (hours) of the WASM build.

---

## Bottom line for the report writer

### (1) Recommendation
- Feasible today: use the official `@mujoco/mujoco` npm package (Apache-2.0, MuJoCo 4.1.0, single-thread build) directly from the React and three.js app.
- Give MuJoCo a mesh-free physics model per arm; render separate compressed GLB meshes in three.js driven by `data.xpos` / `data.xquat`.
- Get joint torque from `mj_inverse` (`qfrc_inverse`) on the planned motion; use forward `mj_step` with servo actuators only where a fault's visible effect is needed.
- Robots: Menagerie UR10e as is; heavy arm built from FANUC's official R-2000iC/210F description (or KUKA KR 210 R2700-2), both Apache-2.0 with inertial data. ABB IRB 6700 has no inertial data.
- Keep a TypeScript recursive Newton-Euler routine plus a recorded replay as the stage fallback.

### (2) Step list for the recommended setup
1. Spike (half a day): `npm install @mujoco/mujoco@4.1.0` in a Vite project; load the Menagerie UR10e XML with visual geoms and mesh assets removed; confirm in Chrome and Safari on a MacBook that `mj_step`, `mj_inverse`, `mj_setConst` and writes to `dof_frictionloss`, `dof_damping`, `actuator_forcerange`, `body_mass` behave.
2. Benchmark in that spike: 20 model instances, 2 ms timestep, `implicitfast`, contacts disabled; record ms per step and steps per frame at 60 fps in both browsers. Decide main thread or worker from the result.
3. Build the heavy arm offline in Python MuJoCo: expand the FANUC (or KUKA) xacro; add the `<mujoco><compiler .../></mujoco>` block; load and save MJCF; add `position` or `pid` actuators with `forcerange` from the effort limits; add `armature`, `damping`, small non-zero `frictionloss`; replace collision meshes with primitives or drop collisions; check total mass and gravity torques against the datasheet.
4. Convert visual meshes (DAE or OBJ) to per-link GLB with decimation and Draco or Meshopt compression; keep each link's origin at the body frame.
5. Add a payload body on each flange, and a slack joint on the joints where backlash will be demonstrated.
6. App loop: fixed 2 ms step with a capped catch-up loop; per arm either set `qpos, qvel, qacc` from the trajectory and call `mj_inverse`, or set `ctrl` and call `mj_step`; then copy `xpos`/`xquat` to three.js groups; hand `qfrc_inverse` or `qfrc_actuator` and `qvel` to the electricity, heat and wear layer.
7. Degradation controls: plain writes to the model arrays; after mass, inertia or armature changes save state, call `mj_setConst`, restore state.
8. Hardening: exact version pin; `dispose()` wrappers for every WASM object; service-worker caching of WASM and meshes; watchdog that switches to recorded replay if init fails or a state goes non-finite; third-party licence notices.
9. Cross-check: implement RNEA in TypeScript from the same masses and inertias and compare with `qfrc_inverse` on test motions (frictionless case should match closely).

### (3) Risk list with fallback for each
| Risk | Likelihood (my judgement) | Fallback |
|---|---|---|
| Safari (desktop) behaves differently from Chrome; bindings were developed on Linux Chrome | Medium | Test in step 1; if broken, try the previous pinned version, or run physics in a worker, or use the TypeScript RNEA path |
| Bindings are still labelled WIP; an API needed is missing or buggy (example: TypedArray out-parameters) | Low to medium | Use `DoubleBuffer` helpers; read fields instead of calling helper functions; build the WASM from source with an added binding |
| Upstream churn and regressions (10 releases in about 4 months, 4.0.0 solver bug) | Medium | Pin exact version; upgrade only between events; keep regression test comparing torques to stored values |
| Memory leak from missed `.delete()` in long sessions | Medium | Owner classes with `dispose()`; create models once and reuse; periodic page-level reset in kiosk mode |
| Heavy-arm dynamics wrong (placeholder effort limits, unverified inertias, ABB has none) | Medium | Prefer KUKA KR 210 R2700-2 (inertials marked verified) or FANUC official; validate gravity torques against datasheet payload diagrams; state the model as representative, not certified |
| Forward simulation goes unstable when parameters are pushed to extremes (very high friction, tiny armature, saturated actuator) | Medium | Clamp slider ranges; keep `armature` and damping non-zero; smaller timestep; drive torque display from `mj_inverse` so numbers stay sane even if tracking does not |
| Asset download too slow (UR10e OBJs are 33 MB) | High if unaddressed | Mesh-free physics model; compressed GLB visuals; instancing; service-worker cache |
| Stage network or browser failure | Low but costly | Fully cached offline build; recorded replay with pre-computed torques |
| Mobile or iOS memory limits | Medium on phones | Single-thread build, mesh-free model, fewer arms on mobile; declare mobile best-effort |
| Licence or brand issue with a robot model | Low | Use only BSD-3-Clause / Apache-2.0 descriptions listed below; avoid UR15/UR20/UR30 meshes; keep notices; legal review of brand use |
| MuJoCo WASM not viable at all | Low | TypeScript RNEA for torques plus kinematic animation; or native MuJoCo on a server with the official WebViewer or a custom WebSocket stream |

### (4) Available robot models
| Robot | Source repo URL | Format | Has inertial data? | License |
|---|---|---|---|---|
| Universal Robots UR10e | https://github.com/google-deepmind/mujoco_menagerie/tree/main/universal_robots_ur10e | MJCF + OBJ meshes (ready for MuJoCo) | Yes, explicit per link | BSD-3-Clause |
| Universal Robots UR10e (official) | https://github.com/UniversalRobots/Universal_Robots_ROS2_Description | URDF/xacro | Not checked directly (Menagerie model derives from UR URDF data) | BSD-3-Clause (per robot_descriptions.py) |
| Universal Robots UR5e | https://github.com/google-deepmind/mujoco_menagerie/tree/main/universal_robots_ur5e | MJCF | Not checked directly | BSD-3-Clause |
| FANUC R-2000iC/210F (and 25 or more other R-2000 variants, R-1000iA, M-710, M-800, M-810, M-10, M-20, LR Mate, CRX) | https://github.com/FANUC-CORPORATION/fanuc_description | URDF xacro; DAE visual, STL collision | Yes for r2000ic_210f (7 inertial blocks; sum about 1,091 kg); other variants not checked | Apache-2.0 |
| FANUC CRX-5iA (cobot, 5 kg) | https://github.com/google-deepmind/mujoco_menagerie/tree/main/fanuc_crx5ia | MJCF + OBJ | Yes (from FANUC URDF) | Apache-2.0 |
| KUKA KR 210 R2700-2 (also KR 210 R3100-2, KR 240 R2900-2, KR 300 R2700-2, Fortec KR 240–500) | https://github.com/kroshu/kuka_robot_descriptions | URDF xacro; STL visual and collision | Yes; marked "verified" for kr210_r2700_2 (sum about 1,077 kg) | Apache-2.0 |
| KUKA KR 210 L150 (older) | https://github.com/ros-industrial/kuka_experimental/tree/melodic-devel/kuka_kr210_support | URDF xacro; DAE visual, STL collision | Present but implausible (sum about 4,880 kg); effort limits 0 | BSD |
| ABB IRB 6700 (200/2.60, 235/2.65) | https://github.com/ros-industrial/abb/tree/noetic-devel/abb_irb6700_support | URDF xacro; STL | No (zero inertial elements, effort 0) | Apache-2.0 |
| ABB IRB 6640, 6600, 7600, 4600, 2400 | https://github.com/ros-industrial/abb | URDF xacro; STL | No (macros checked have zero inertial elements) | Apache-2.0 / BSD-3-Clause (repo badges) |
| FANUC R-2000iB / R-2000iC / M-900iA/iB (older ROS-Industrial) | https://github.com/ros-industrial/fanuc | URDF xacro | Not checked; sibling M-710iC is listed without inertias | BSD-3-Clause (per awesome-robot-descriptions for M-710iC) |
| FANUC M-710iC | https://github.com/robot-descriptions/fanuc_m710ic_description | URDF | No (per awesome-robot-descriptions) | BSD-3-Clause |
| Yaskawa Motoman GP180, GP200R, GP215, GP225, GP250, MS210 | https://github.com/ros-industrial/motoman | URDF xacro | Not checked | Not checked |
| KUKA LBR iiwa 14 | https://github.com/google-deepmind/mujoco_menagerie/tree/main/kuka_iiwa_14 | MJCF | Not checked directly | BSD-3-Clause |
| Franka Panda / FR3 / FR3 v2 | https://github.com/google-deepmind/mujoco_menagerie | MJCF | Not checked directly | Apache-2.0 |
| Kinova Gen3 | https://github.com/google-deepmind/mujoco_menagerie/tree/main/kinova_gen3 | MJCF | Not checked directly | BSD-3-Clause |
| UFactory xArm7, Lite 6 | https://github.com/google-deepmind/mujoco_menagerie | MJCF | Not checked directly | BSD-3-Clause |
| Flexiv Rizon4 / Rizon4S, Rethink Sawyer, ROBOTIS OMY-3M, Unitree Z1, AgileX PiPER | https://github.com/google-deepmind/mujoco_menagerie | MJCF | Not checked directly | Apache-2.0, Apache-2.0, Apache-2.0, BSD-3-Clause, MIT |
| UR15 / UR18 / UR20 / UR30 | https://github.com/UniversalRobots/Universal_Robots_ROS2_Description | URDF | Not checked | UR "Terms for Graphical Documentation" (not an open licence) |
