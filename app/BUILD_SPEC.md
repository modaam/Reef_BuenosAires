# Reef — build brief (read this first)

Reef is a browser platform that runs **real robots as physics twins inside a simulated factory**, shows
their data live, lets a presenter switch on **realistic failure scenarios**, and then shows the
**diagnosis and the maintenance procedure**. It will be demonstrated live to judges at a startup
competition. It has to look and feel like a finished professional product.

## What the user sees (app-first — changed 2026-12-11 on the user's direction)

**Reef is a B2B software product, not a 3D scene.** It has the characteristics of a real business app:
navigation, separate pages, tabs, dashboards, cards, tables. The 3D twin keeps every function it has
(movable robot, exploded parts, twin and heat views, labels, smooth cinematic camera) but lives *inside*
the app as one component. Nothing is "everything on one page".

### Shell
- **Left sidebar** (slim, icon + label): Overview, Fleet, Test Lab, Maintenance. Reef wordmark on top, plant name below.
- **Top bar**: page title / breadcrumb, sim clock with time controls (pause; live, 1 min/s, 1 h/s, 1 day/s),
  fleet status chips, findings bell, and a **Scenarios** button that opens the scenario drawer (the presenter's
  tool to make something happen to a fleet robot).
- **Routes** (hash-based, no router library): `#/overview`, `#/fleet`, `#/robot/<id>/<tab>` (tabs: `summary`,
  `twin`, `signals`, `health`, `maintenance`, `costs`), `#/lab` and `#/lab/<id>`, `#/maintenance`,
  `#/maintenance/finding/<id>`, `#/maintenance/order/<id>`. Back/forward buttons of the browser work.

### Pages
- **Overview** — the plant dashboard: KPI cards (robots running, availability, power vs expected, energy cost
  per hour, throughput per line), "Needs attention" (open findings ranked), fleet health at a glance,
  plant power over time, environment cards (room temperature, humidity, supply voltage, floor vibration),
  recent events with maker codes.
- **Fleet** — the robot fleet as a **grid of cards** (also a table view): each card has a small live 3D picture
  of the robot, id / name / model, status chip, health bar, three live numbers (load, hottest winding, power),
  a tiny trend, and the finding line in orange if something is wrong. Filters: All, ABB, UR, Needs attention.
  Click a card → that robot's page.
- **Robot** — header (id, model, controller, status with the maker code, actions: Open in Test Lab, Reset) and tabs:
  - *Summary*: a medium 3D twin, per-joint health, live power, open findings, key specs.
  - *3D twin*: the big viewer — view controls (Solid / Twin / Heat, Explode, Labels, Orbit, Recentre), click a
    joint to explode it, click a part to inspect it; an inspector column for the selected joint / component
    (parts list with health, measured vs twin).
  - *Signals*: live controller signals (position, motor current, following error) per joint, measured vs twin, slow trends.
  - *Health*: findings, the joints × components health matrix, health trend with projection, evidence chart
    (measured vs the twin's synthetic failure, "match NN %").
  - *Maintenance*: procedure, work orders and history for this robot.
  - *Costs*: energy, waste above the twin, repair-or-replace.
- **Test Lab** — tweak variables and see the results in real time, on a **copy** of a robot's twin (the fleet is
  not touched): pick a robot; sliders for payload, speed, pause between cycles, supply voltage, room
  temperature, cooling, lubrication, wear per part (and more); live results beside them (joint load vs limit,
  current, heat, energy and cost per cycle, cycle time, accuracy, gearbox life, controller reaction with the
  real fault code); the 3D twin of the copy with the untouched baseline as a blue ghost; a pinned baseline
  for before/after deltas; time jumps (a day, a week, a month).
- **Maintenance** — plant-wide findings, work orders (scheduled / in progress / done), procedures with steps,
  parts, hours and costs, planned vs run-to-failure.
- **Scenario drawer** — realistic scenarios (Machine, Power, Environment, Operation) with toggles and severity
  sliders, applied to fleet robots: slow wear, running hot, running slow, more power, lost accuracy,
  under-voltage, over-voltage, phase loss, hot room, cold start, dust, vibration, wrong payload, collision,
  total failure. A cause changes; the physics produces the effects; the diagnosis finds it; the app shows the procedure.

### The demo story (must work end to end)
1. Overview: the plant is healthy; numbers are live.
2. Fleet: eight robot cards, each with its live picture and data. Open "ABB 2".
3. Robot › 3D twin: the camera glides around the robot; click a joint and it **explodes** into servo motor,
   gearbox, bearing, encoder, brake with leader-line labels; switch to the blueprint-blue **twin** view.
4. Scenarios: switch on "Gearbox wear" for that joint and speed up time. Signals get rougher, friction and
   temperature rise, the health trend bends, a finding appears (confidence, failure window), the part glows
   orange in the twin, the fleet card and the Overview show the alert.
5. Maintenance: open the finding, read the procedure and costs, schedule the work; the robot goes to its
   service pose, the steps tick, the part is replaced, the robot returns to production, the finding closes.
6. Test Lab: open the same robot, raise the payload or drop the supply voltage and watch the load, heat,
   energy, gearbox life and controller reaction change live against the blue baseline ghost; jump a month ahead.

## Look and feel

The reference is the user's own concept video: a warm off-white "paper" world with a faint grid floor,
clean white/grey robots with soft contact shadows, thin precise black type, mono labels in small boxes with
leader lines, a **blueprint-blue translucent twin**, and **signal orange** reserved for the thing that is
wrong. Calm, precise, engineered. Light theme only.

- Background paper `#F5F4EF`, panel `#FFFFFF`, ink `#14140F`, muted ink `#6B6A63`, hairline `#DEDCD3`.
- Twin blue `#2F5BFF` (lines) with pale fills; alert orange `#E8590C`; ok green only as a small dot `#2F9E44`; warning amber `#D9A106`.
- Type: **Instrument Sans Variable** for text and numbers (tabular figures), **DM Mono** for labels, tags, codes and axis text. Both are installed and imported in `src/main.tsx`. No other fonts, no CDN (the demo must run offline).
- Density is controlled, not cramped. Hairline borders, 2–4 px radii, no drop-shadow cards, no gradients-as-decoration, no emoji, no purple.
- Motion is part of the product: camera moves are eased and never snap; exploded views unfold with a short stagger; numbers and charts update smoothly; panels cross-fade when the selection changes.
- Wording on screen: short, plain English, sentence case. Units always shown. Never the words "simulated", "mock", "demo", "illustrative" or "assumption" in the UI.

## Architecture

```
src/sim/contract.ts      shared types (READ IT; do not edit)
src/sim/layout.ts        where everything stands in the plant (do not hard-code positions elsewhere)
src/sim/ring.ts          ring-buffer series helper
src/sim/robots/          <model>.geometry.json (assets) + specs/params (physics)
src/sim/core/            PHYSICS: MuJoCo plant + twin, motors, heat, wear, energy, controller behaviour → Engine
src/sim/ops/             OPERATIONS: scenarios, diagnosis, maker codes, procedures, costs, KPIs → Ops
src/app/runtime.ts       creates engine + ops, steps them every frame; getEngine(), getOps(), useTick()
src/app/uiStore.ts       selection / view state shared by the scene and the dashboard (zustand)
src/scene/               3D: RobotStage (twin viewer), RobotThumb (card picture), robot/ (RobotView, internals), camera
src/ui/                  app shell, router, pages (overview, fleet, robot, lab, maintenance), scenario drawer, charts, design system
public/models/           GLB meshes per robot link
public/mujoco/           physics-only MJCF per robot
```

Data flow: `runtime` steps `engine` then `ops` each animation frame. The simulation objects are **mutated
in place**. The 3D scene reads `engine.robots[i].state` inside `useFrame`. The dashboard re-renders with
`useTick(hz)` or draws charts on canvas. The scene and the dashboard never import each other; they meet in
`useUi` (selection, view mode, exploded, hover) and in the runtime.

Coordinates: simulation and layout are **Z-up, metres**. three.js is Y-up: the scene wraps the whole plant in
one group rotated −90° about X, and works in Z-up inside it.

Research (numbers, formulas, maker codes, procedures, costs) is in
`/Users/mobzy/Reef/research_notes/Robot data for the twin/` and summarised in
`/Users/mobzy/Reef/reports/Robot data for the twin.md`. Use the real numbers from there.

## Rules for every engineer

1. **Stay in your own folder.** Shared files (`contract.ts`, `layout.ts`, `ring.ts`, `mock.ts`, `runtime.ts`,
   `uiStore.ts`, `main.tsx`, `package.json`, configs) belong to the coordinator. If you need a change there,
   work around it locally and write the request in `handoff/<your-area>.md`.
2. **Do not run `npm install`** in the app root (several people share `node_modules`). Everything you need is
   installed: react 19, three, @react-three/fiber 9, @react-three/drei 10, zustand 5, @mujoco/mujoco 4.1.0,
   vitest, playwright-core. If something is truly missing, note it in your handoff file and do without.
3. **Verify your own work.** `npm run typecheck` must pass for your files. Physics and ops: write vitest tests
   (`npm test`). Anything visual: run the dev server on **your own port** (`PORT=<your port> npm run dev` in
   the background, stop it when you finish) and take screenshots with
   `node scripts/shot.mjs --url http://127.0.0.1:<port>/ --out <png>` and LOOK at them. Do not use the
   shared in-app browser pane. In dev the app exposes `window.__reef = { ui, engine, ops }` for `--eval`.
4. **No placeholders left behind.** No TODO stubs, no lorem ipsum, no dead buttons. If something cannot be
   done, leave it out cleanly and say so in the handoff.
5. **Performance budget.** 60 fps on an Apple M4 laptop with 8 robots. No per-frame allocations in hot paths,
   no React re-render per frame.
6. **Finish with a handoff note** `handoff/<your-area>.md`: what you built, how to use it (exports, props),
   what you verified and how, known gaps, and any contract change you need.
