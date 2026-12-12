# Ayna

<img src="docs/ayna-lockup.svg" alt="ayna, predictive maintenance" width="240">

**Digital twins for factory robots.** Ayna runs each robot next to a physics twin, compares what the robot does with what the twin expects, finds the part that is degrading, and shows the maintenance procedure and its cost. It also lets you test changes on a copy of the twin instead of on the real machine.

**Live demo:** https://reef-sand-eight.vercel.app (use Chrome)

![Fleet page](docs/screenshots/fleet.png)

## Why

Testing and maintaining production robots on the real machine is slow, costly and sometimes dangerous. Maintenance usually follows a fixed calendar, whatever the machine has actually been through. Ayna's approach:

- **Test on the twin, not on the machine.** Change the payload, speed, supply voltage or room temperature and see what happens to load, heat, energy and gearbox life.
- **Track each robot against its own twin.** The twin says what a healthy robot should draw, heat up to and consume for the same motion. The gap is the health signal.
- **Look beyond downtime.** A robot that still runs can already be running hot, slow, inaccurate or expensive.
- **Turn findings into decisions.** Each finding comes with the maker's procedure, parts, hours, cost, and a planned-repair versus run-to-failure comparison.

## What is in the app

| Page | What it does |
|---|---|
| **Overview** | Plant dashboard: robots running, power against the twin, energy cost, throughput, environment, alerts |
| **Fleet** | Every robot as a card with a live 3D picture, status, health and live numbers; table view |
| **Robot** | Six tabs: Summary, 3D twin, Signals, Health, Maintenance, Costs |
| **Test Lab** | Sliders on a copy of a robot's twin, with live before/after results and time jumps |
| **Maintenance** | Findings, work orders, maker procedures with steps, parts, hours and costs |
| **Scenarios** | 28 realistic scenarios to switch on for fleet robots: gradual wear, overheating, under- and over-voltage, hot room, wrong payload, collision and more |

### 3D twin

Click a joint and it opens into servo motor, gearbox, bearing, encoder and brake. The blue view is the twin; the orange part is the one the diagnosis has flagged.

![3D twin with a worn gearbox](docs/screenshots/robot-twin.png)

### Test Lab

Tweak a variable and watch the results change. The test copy runs next to an untouched baseline, so every figure shows before, after and the difference.

![Test Lab](docs/screenshots/test-lab.png)

### Maintenance

![Maintenance page](docs/screenshots/maintenance.png)

### Overview

![Overview page](docs/screenshots/overview.png)

## Robots

The fleet in the demo is four **ABB IRB 6700-235/2.65** (heavy industrial arm, 235 kg payload) and four **Universal Robots UR10e** (collaborative arm, 12.5 kg payload).

Robot-level numbers (masses, reach, joint ranges and speeds, torque limits, power, supply voltage, temperature limits, fault codes, maintenance steps) come from the makers' own documents. Joint internals that makers do not publish (gear sizes, motor constants, thermal constants, stop thresholds) are stand-ins from parts catalogues and research papers. Each parameter carries its source in `app/src/sim/robots/params.ts`.

## How it works

```
motion and payload
      │
      ▼
 rigid-body physics (MuJoCo) ── plant: the "real" robot, with its hidden faults
      │                      └─ twin:  the healthy model, same commanded motion
      ▼
 gears and friction → motor current and voltage → heat → wear and life → energy
      │
      ▼
 diagnosis: measured signals vs twin, and vs the twin with a simulated fault
      │
      ▼
 finding → maker fault code → procedure, parts, hours, cost
```

- **Physics runs in the browser.** [MuJoCo](https://mujoco.org) (official WebAssembly build) simulates every robot twice: a plant that carries the faults, and a healthy twin. Eight robots take about a millisecond of physics per frame.
- **An engineering layer on top** turns joint torque and speed into motor current, bus voltage, winding temperature, gearbox life and energy, using the makers' and catalogue formulas.
- **Scenarios change a cause, not an animation.** A scenario lowers the supply voltage or wears a gearbox; the slow-down, the rougher current and the controller's stop with its real fault code all come out of the physics.
- **Diagnosis works like a technician with a twin.** It never reads the hidden fault. It fits simulated faults to the measured waveform and reports the best match with a confidence.

## Tech stack

React 19 · TypeScript · Vite · three.js · `@mujoco/mujoco` (WebAssembly) · zustand · Vitest

No backend. The whole app is static files, so it deploys anywhere.

## Getting started

Requires Node.js 22 or newer.

```bash
cd app
npm install
npm run dev        # http://localhost:5173
```

Other commands:

```bash
npm test           # 164 tests, including the physics on real MuJoCo
npm run typecheck
npm run build      # production build in app/dist
```

### Keyboard

`g` then `o` / `f` / `l` / `m` jumps to Overview, Fleet, Test Lab, Maintenance · `1`–`8` opens a robot · `S` scenarios · `Space` pause · `T` view mode · `E` explode · `L` labels · `Esc` up one level · `?` all shortcuts

## Repository layout

```
app/
  src/sim/core/      physics: MuJoCo plant and twin, motors, heat, wear, energy, controller
  src/sim/ops/       scenarios, diagnosis, maker fault codes, procedures, costs
  src/sim/robots/    robot parameters and geometry
  src/scene/         3D twin viewer and card pictures (three.js)
  src/ui/            app shell, pages, charts, design system
  public/            robot meshes (GLB) and physics models (MJCF)
  handoff/           engineering notes per module
  verification/      independent physics checks
  BUILD_SPEC.md      product and architecture brief
reports/             research reports (competitors, robot data, physics verification)
research_notes/      detailed notes behind the reports
```

Start with `app/BUILD_SPEC.md` for the product and architecture, then the note for the module you are touching in `app/handoff/`. The shared types every module builds against are in `app/src/sim/contract.ts`.

## Deployment

The live demo is a static deploy of `app/` on Vercel:

```bash
cd app
npx vercel deploy --prod
```

## Status and limits

This is a first version built for demonstration.

- **Motion physics is independently checked.** A separately written calculation matches MuJoCo's joint torques to round-off on both robots.
- **Heat, wear and energy are engineering models** set to the makers' published figures. They are not validated against measurements from real robots.
- **ABB link masses and joint internals are estimates.** ABB publishes assembly masses but not per-link inertias or drive data.
- **Failure timelines are modelled, not measured.** No public data gives the time from first sign to failure for a robot gearbox.
- **No live connection to a real robot yet.** The "measured" signals come from the simulated plant.
- **Tested in Chrome.** Safari is untested.

See `reports/Physics verification.md` for what has and has not been verified.

## Third-party material

| Material | Source | Licence |
|---|---|---|
| Physics engine | [MuJoCo](https://github.com/google-deepmind/mujoco) | Apache-2.0 |
| UR10e model data and meshes | [Universal_Robots_ROS2_Description](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description) | BSD-3-Clause |
| ABB IRB 6700 kinematics and meshes | [ros-industrial/abb](https://github.com/ros-industrial/abb) | Apache-2.0 |

Licence texts and attribution for the meshes are in `app/public/models/*/LICENSE.txt`. Product and company names are trademarks of their owners; Ayna is not affiliated with ABB or Universal Robots.

## Licence

Copyright © 2026 Mobin Piri. All rights reserved.

This repository is private and proprietary. No part of it may be copied, used or distributed without written permission from the owner. The third-party material listed above remains under its own licences.
