# Handoff: 3D module (`src/scene/`)

Owner: 3D engineer.

Status: done. Everything was verified on the real engine and ops layer, in my own harness pages and in the app as the UI mounts it today (`#/fleet`, `#/robot/A2/twin`, `#/robot/A2/summary`, `#/lab/A2`). `npm run typecheck` is clean for the whole app.

The old factory and fleet-stage files were deleted (copies are in `scratchpad/old_scene/`): CameraRig, Stage, Lighting, Lettering, formation, framing, constants, the R3F `RobotView` and the old fleet harness. The 3D no longer uses react-three-fiber. It is plain three.js behind three React components.

## Exports (`src/scene/index.tsx`)

```tsx
<RobotStage robotId="A2" />                                   // twin viewer, fills its parent
<RobotStage robotId="LAB:A2:test" ghostRobotId="LAB:A2:base" />  // lab copy over its blue baseline
<RobotStage robotId="A2" compact interactive={false} />        // small preview panel
<RobotThumb robotId="A2" />                                   // live picture for cards and lists
preloadScene()                                                 // once, early (App already calls it)
```

**`RobotStageProps`**

| Prop | Default | Meaning |
|---|---|---|
| `robotId` | (required) | Any id `engine.getRobot` resolves: a fleet robot or a lab copy. |
| `ghostRobotId` | `null` | Second robot drawn at the same base as a pale blueprint ghost. |
| `interactive` | `true` | Orbit, pan, zoom and picking. |
| `compact` | `false` | Tighter framing, no floor lettering. |
| `className`, `style` | | Applied to the wrapper element. |

**`RobotThumbProps`**: `robotId`, `className`, `style`.

Both components render one `div` (`position: relative`, `overflow: hidden`, paper background, 100 % × 100 %) and fill their parent. Give the parent a size and, if you like, a border radius; the picture clips to it.

## How stages and thumbs share rendering (`host.ts`)

**One WebGL context for the whole app.** A `SceneHost` singleton owns one `WebGLRenderer` and one animation loop for the lifetime of the page. Pages only add and remove views. Every view (stage or thumb) has its own DOM canvas inside its own element, so pictures follow scrolling and layout animations exactly and clip to rounded corners. The host renders each view into the bottom-left region of its WebGL canvas (scissored viewport). Then:

- **Primary stage:** the largest stage visible on screen gets the WebGL canvas itself, moved into its element. It is drawn last each frame, at full size, with no copy. The drawing buffer only grows, because resizing a WebGL canvas costs about 150 ms. The canvas keeps its size, anchored bottom-left; the stage's `overflow: hidden` shows exactly the region rendered.
- **Thumbs:** drawn first each frame, round-robin, at most 4 per frame and 24 fps each, oldest first. Each one is handed over asynchronously: `createImageBitmap` snapshots the region on the GPU and a `bitmaprenderer` canvas shows it, so the CPU never waits for the GPU.
- **Any other stage** (two stages on one page) is drawn into a corner and copied into its own 2D canvas with `drawImage`.

**Visibility and size:**
- An `IntersectionObserver` (64 px margin) skips views that are off screen, so they cost nothing.
- A `ResizeObserver` sizes each canvas to its CSS size × min(devicePixelRatio, 2).
- A stage redraws immediately on resize, so a cleared canvas is never visible.

**Shared resources:** one compiled program set, one copy of every mesh buffer, shared floor, catcher and marker geometry. All thumbs share one studio scene (floor, light rig, one 1024² shadow map); a thumb's robot is put into it only while that thumb is drawn. Each stage has its own studio with a 2048² shadow map.

**Mounting and unmounting:**
- Effects create and dispose views. There are no nested React roots, so there are no "synchronously unmount a root" errors, and it is StrictMode-safe.
- Verified over 50 page switches (thumb grid ↔ big stage ↔ compact stage + thumb) in StrictMode:
  - WebGL contexts: 1.
  - GPU geometries: steady at 214.
  - Shader programs: steady at 16.
  - JS heap (after forced GC): steady at about 88 MB.
  - Console errors: none.

**Warm-up (`robot/warmup.ts`).** `preloadScene()` starts it: mesh loading, then every procedural part geometry and its crease lines built in idle time. Then one complete rig per model plus a ghost, with every variant visible (solid, ghost, depth pre-pass, crease lines, all internals, heat sleeves, markers), is drawn once in the standard light rig. Every view uses that same rig, so the first page with 3D, the first explode and the first twin or heat switch need no shader compilation.

## Robot rig (`robot/rig.ts`): per-instance options

`new RobotRig(robot, envMap, options)` with these `RigOptions`:

| Option | Meaning |
|---|---|
| `mode` | Forced view mode for this instance (thumbs use `'solid'`). |
| `ghost` | Lab baseline look: pale blue fresnel shell only; no solid, internals, ring, markers, shadows or picking. It uses a polygon offset, so where it coincides with the test copy it hides behind it and only appears where the two separate. |
| `interactive` | Pickable parts and joints. |
| `pickJoints` | The stage's own robot takes joint and part clicks even when the store selects another robot (needed for lab ids). |
| `showRing` | Status ring and finding markers. |
| `explode` | Follow the store's exploded flag. |
| `recede` | Desaturate when another robot is selected (off everywhere now). |
| `thumb` | Thicker ring and markers that read at 96 px. |
| `atOrigin` | Stand at the origin, keeping the pedestal height. |
| `labelContainer` | Element that receives the DOM part labels; no labels without it. |

The main stage robot is store-driven exactly as before:
- explode, view mode and labels apply when `ui.robotId === robotId`;
- the degraded part turns orange from `ops.componentHealth` < 0.75 or an open finding;
- stands, tools, ring and pulse markers are drawn as before;
- workpieces and sparks stay off.

The floating condition cards were deleted, since the app's DOM cards replace them.

## Camera (`stage.ts` choreography + `orbit.ts` controller)

I wrote my own allocation-free damped orbit controller instead of camera-controls, whose methods return a Promise on every call.

**Robot level.** A three-quarter framing per model (ABB from front-left, UR from back-left, about 14° elevation). The framed sphere covers the floor up to the top of the home pose, plus the model's working headroom, the stand and the exploded spread. It is stable (it does not follow the arm) and is fitted to the container's aspect on both axes:
- full stages: margin ×1.1, centred a little low so the floor lettering stays in view;
- compact stages: tighter (×0.98), centred higher.

**Joint or component** (`ui.robotId === robotId` and a joint is selected):
- **Glide:** 1.2–1.6 s, ease-in-out cubic. Target, azimuth, elevation (with a slight arc upward) and log-distance are interpolated. The target lands on the live, low-passed focus (`rig.focus`, critically damped, 0.3 s), so the camera never jitters with the arm.
- **End view:** chosen so that it:
  - sees a joint's row of parts at about 70° to its axis, and a single part almost square-on;
  - is not blocked by the robot's own shell (BVH line-of-sight tests on candidate views);
  - stays close to the current azimuth.
- **Component framing:** at least 1.8 × the housing radius, so neighbouring parts stay in view.
- **During a glide:** any user input cancels it smoothly from the current pose.

**Returning and re-framing:**
- Deselecting (or `selectRobot`) glides back out; the framing follows the explode collapsing.
- `reframeTick` re-frames the current level; at robot level it returns to the default azimuth.

**Auto-orbit.** When `ui.autoOrbit` is on and there has been no input for 3 s: about 3°/s at robot level, 5°/s at joint level.

**User input** (`interactive`):
- **Rotate:** drag.
- **Pan:** right-drag, shift-drag or two fingers.
- **Zoom:** wheel or pinch. Zoom is kept as a factor on the fitted distance, so it survives explode growth.

**Clamps:**
- elevation stays above the floor (polar ≤ 88°, camera y ≥ 5 cm);
- distance: at least 0.45 × reach at robot level, at least 0.25 m at joint level, at most 3.5 × the robot framing;
- pan target stays within 1.3 × reach of the robot.

Near and far planes follow the distance (near = 1.2 % of the distance, far = 30 × distance + 60 m).

**Wheel rule.** A stage that takes up most of the window (height ≥ 55 % of the viewport) zooms on wheel right away. A smaller panel (Summary tab) lets the page scroll until the user clicks into it; it releases the wheel again when the pointer leaves.

**Picking:**
- Hovering a joint calls `setHover(robotId, joint)` and shows a hover ring and tag.
- Clicking a joint calls `selectJoint(robotId, j)`.
- Clicking a part calls `selectComponent(robotId, j, kind)`.
- Clicking the robot elsewhere goes back to robot level with `selectRobot(robotId)`.
- Double-clicking empty floor calls `selectRobot(robotId)` and `setExploded(false)`.
- A drag never counts as a click.
- Lab ids are passed through unchanged.

## Studio (`studio.ts`)

- **Floor:** paper `#F5F4EF`. A shader draws a 1 m / 5 m grid, 1 px and anti-aliased in screen space, which fades before it could shimmer and fades out with distance into the paper background. The background is the same paper, so the studio dissolves with no horizon line.
- **Shadows:** a soft PCF shadow from the key light on a shadow catcher, plus the robot's own contact blob.
- **Light rig:** hemisphere light, a soft key light from the front-left, and a cool rim light. Neutral tone mapping, sRGB output.
- **Floor lettering:** robot id and model in DM Mono, just in front of the status ring. Full-size stages only; lab copies read "A2 TEST".

## Sizing guidance for containers

- **Any aspect works:** framing fits both axes. Verified at:
  - wide (1060 × 800 css);
  - square (560 × 560);
  - compact (360 × 240);
  - card thumbs (280 × 160);
  - list thumbs (96 × 72);
  - picker thumbs (196 × 96);
  - the app's own Fleet card and Summary panel.
- **Thumbs:** each model uses the same camera, so a grid looks orderly. Below about 80 px tall the UR becomes small but stays readable; the ring and finding markers are thicker in thumbs.
- **Overlays:** don't put opaque overlays over the whole stage. Toolbars and captions as small absolutely positioned elements are fine (the UI does this already). Overlay elements should not swallow `pointerdown` over the empty canvas.

## Performance (headless Chrome on Metal, 1600 × 900 window, DPR 2, real physics running)

| Case | Average frame | Worst | 3D CPU (average) |
|---|---|---|---|
| Lab stage (2264 × 1612 px) + ghost + 8 picker thumbs | 5.4 ms | 14.6 ms | 3.4 ms |
| Big stage, twin view, exploded joint | 2.2 ms | | |
| Square stage | 1.6 ms | | |
| Fleet grid of 8 thumbs | | | 0.4 ms |

**First-show hitches after the warm-up** (worst frame):
- showing a stage page: 17 ms;
- first explode: 9 ms;
- first heat: 17 ms;
- switching to a compact stage + thumb page: 16 ms.

**Known slower frames:**
- The twin cross-fade on an exploded joint at full DPR 2 has a few frames of about 30 ms while both looks are drawn.
- The very first time a stage larger than any before appears, the canvas grows once (about 100 ms).

**No per-frame allocations in the hot paths** (rigs, choreography, host loop). The exception is one tiny closure per thumb hand-over.

## Verified (`src/scene/dev/shots/`)

**Harness:** `src/scene/dev/harness.html?layout=wide|square|compact|grid|small|combo|ghost|switch`, plus these parameters:
- selection: `robot=`, `sel=`, `joint=`, `comp=`, `mode=`, `explode=`;
- auto-orbit off: `orbit=0`;
- `scenario=defId:robot:joint:severity`;
- physics levers: `damage=A2:2:gearbox:0.85`, `cool=A4:2:0.15`, `ts=`;
- dev handles: `window.__reefScene` (the host) and `window.__reefStages`.

| # | Shot | What it shows |
|---|---|---|
| 01–04 | Stages | Wide ABB, wide UR, square UR, two compact stages |
| 05 | Fleet grid, 280 × 160 | B1 stopped (orange ring) and B2's gearbox finding (orange pulse marker), real ops |
| 06 | List thumbs, 96 × 72 | Eight thumbs in a list |
| 07 | Lab | Stage + 8 picker thumbs on one page |
| 08–09 | Lab ghosts | `openLab` + extra payload: the test copy stops and droops while the baseline ghost keeps working, visibly separate (ABB and UR) |
| 10–11 | Joint focus | Exploded, solid (ABB) and twin (UR) |
| 12–13 | Component focus | UR motor; ABB RV gearbox with the balancer |
| 14–15 | Degraded gearbox | After about 70 s of real operation the diagnosis estimates 41 % health and opens a finding: orange part and orange tag in twin and exploded views |
| 16 | Heat | Real overheating: J3 winding at 168 °C, controller stop |
| 17–19 | Glide bursts | Robot → joint, joint → component, back out |

Pointer, hover and selection behaviour was carried over from the previous version, which I had tested with real mouse events. In this version I checked through the store which ids clicks select (lab ids included).

## Known gaps

- **Camera after a glide:** it keeps its world azimuth while the arm keeps working, so the angle on an exploded joint drifts with the robot's motion. This is deliberate: turning the world with the arm would be disorienting.
- **No collision avoidance during orbit:** a user orbiting very close around a joint can pass through nearby castings. Glides choose unblocked end views, but there is no collider during free orbit.
- **Orange needs the diagnosis:** the orange part appears only once the ops diagnosis has detected the fault (by design, the health comes from its estimate). That takes a few real work cycles: about 70 s on a UR, longer on an ABB with its 46 s cycle.
- **Compact stages** drop the lettering and frame tighter. Labels still follow `showLabels`; the UI can switch them off for small panels.
- **No contract change needed.**
