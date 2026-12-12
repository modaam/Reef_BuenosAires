# Test Lab and Maintenance — handoff

Owner: lab engineer. Folders: `src/ui/pages/lab/`, `src/ui/pages/maintenance/`. Exports unchanged:
`LabPage({ robotId })` and `MaintenancePage({ findingId, workOrderId })` (the shell's `AppShell` lazy-loads both).
Each page imports its own CSS (`lab/lab.css`, `maintenance/maintenance.css`); nothing outside my folders was edited.

Status: `npm run typecheck` reports no errors in my files. Runs on the real core lab API (`engine.openLab`, landed
during this work; the temporary dev fake was deleted). Verified by screenshots inside the real shell at 1280×720,
1600×900 and 1920×1080 (list below); frame probe: 60 fps (p95 16.7 ms, worst 16.8 ms) while a slider changes every
frame with the 3D stage, results board and traces live. Dev server on port 5185 stopped.

## Test Lab (`#/lab`, `#/lab/<robotId>`)

**Picker** — the eight robots grouped by line: live `RobotThumb`, id, name, model + program, mode chip, health bar
(`ops.robotHealth`). Unknown ids show the picker with a note.

**Opening** — `Room` (keyed by robot id) creates one `LabContext` in an effect: `engine.openLab(id)`, a variable store
loaded from the baseline's present condition, a preset ramp, an event subscription (`engine.onEvent`, filtered to
the two lab ids, described with `ops.describeEvent`), a 1 Hz sampler for the time chart, and a small view store.
Unmount (leaving the page, switching robot, StrictMode remount) disposes it and calls `engine.closeLab()` if that lab
is still the open one. Verified: after leaving to `#/fleet`, `engine.lab` is `null`; re-entering starts with no changed
variables. In dev, `window.__lab` is the open context (for scripted screenshots).

**Layout** — header (back to picker, id box, name, blue "Lab copy" chip, model · program · line, the quiet line
"Testing a copy of ABB 2. The fleet is not affected.", robot switcher A1…B4); "What changed" headline band; three
columns (Variables 268–320 px · Twin · Results 352–460 px, container queries at 1180/1500 px); time bar at the bottom.

**Variables** (left, scrollable, sticky group headers with "n changed") — each row: label, value + unit, signed
difference from the baseline, reset-to-baseline icon, slider with a blue baseline tick and the stretch baseline→value
drawn in ink, min/max, one-line hint. Values live in `LabStore` (outside React); a row subscribes only to its key, so a
drag re-renders that row only; lever writes are coalesced into one flush per animation frame. Choice rows use the
segmented control, phase loss a switch (orange when on).

| Variable | Range (step) | Lever on `lab.test` |
|---|---|---|
| Payload (tool + part) | 0 … 1.5 × rated: UR 0–19 kg (0.1), ABB 0–350 kg (1) | `setPayload(actual, configured)` |
| Controller payload setting | Follows the load / Stays at the start value | `setPayload(actual, known ? actual : start configured)` |
| Speed | 10–120 % (1) | `setSpeedOverride(v/100)` |
| Pause between cycles | 0–30 s (0.5) | `setCyclePause(s)` |
| Supply voltage | ABB 60–130 %, UR 35–125 % (1) | `env.supplyVoltagePu = v/100` |
| Phase unbalance (ABB) | 0–6 % (0.1) | `env.phaseUnbalancePct` |
| Phase lost (ABB) | switch | `env.phaseLoss` |
| Mains power | On / Off | `env.powerOn` |
| Room temperature | −10…60 °C (0.5) | `env.ambientC` |
| Dust in the air | 0–100 % (1) | `env.dust = v/100` |
| Floor vibration | 0–10 mm/s (0.1) | `env.floorVibrationMmS` |
| Motor cooling (per joint) | 5–100 % (1) | `setCooling(j, v/100)` |
| Lubricant condition (per joint) | 0–100 % | `setLubrication(j, v/100)` |
| Gearbox / bearing / motor winding / encoder / brake / cable wear (per joint) | 0–100 % | `setDamage(j, kind, v/100)` |
| Brake failure mode (per joint) | Drags / Slips | `setBrakeFailureMode(j, mode)` |
| Calibration offset (per joint) | −5…+5 mrad (0.05) | `setCalibrationOffset(j, v/1000)` |
| Cabinet cooling (robot) | 5–100 % | `setCooling(-1, v/100)` |
| Base bolts loosened (robot) | 0–100 % | `setDamage(0, 'mount', v/100)` |
| Balancer force lost (ABB) | 0–100 % | `setDamage(1, 'balancer', v/100)` |
| Events: collision | UR 20/60/150, ABB 60/150/600 N·s | `triggerCollision(Ns)` |
| Events: seize the selected joint | button | `seizeJoint(j)` (undone by Reset all) |
| Events: reset controller | button | `test.reset()`; when it returns false the reason is explained per stop reason |

Humidity is left out (core: no physical effect). The joint selector (J1…J6, All) drives the condition rows, the
expanded joint in Results, the traces, and — only on an explicit pick — the 3D focus. "All" writes every joint.

**Presets** (2×3 grid + Reset all). Each first puts the test copy back to the baseline (`lab.resetTest()`), then ramps
its values (0.9 s; wear and lubricant 3 s, because a sudden friction step looks like a collision to the controller):

| Preset | ABB | UR |
|---|---|---|
| Overload | 294 kg, setting follows → axis 3 at ≈ 120 % rated, 50055 warning, +39 % energy, gear life 28 100 → 16 600 h | 15 kg → controller stop C153A2 |
| Brownout | 85 % supply → 34401, speed 77–85 % | 41 % (94 V) → C192A25 warning, rides through |
| Heat wave | 45 °C, 35 % dust (heat view) | same; UR slows to ≈ 80 % |
| Worn gearbox | axis 2 gear 70 %, grease 45 % | shoulder gear 60 %, grease 55 % (≥ 65 % trips C157A1) |
| Cold start | 2 °C → 50055 "might be caused by low temperature" | −2 °C |
| Blocked cooling | hottest motor at 12 % (heat view); +1 day → 20252 stop | same |

**Twin** (centre) — `<RobotStage robotId={lab.test.id} ghostRobotId={ghost ? lab.baseline.id : null} />`, view
controls Solid / Twin / Heat (`useUi.viewMode`), Explode (`useUi.exploded`), Ghost (local), Recentre (whole robot +
`useUi.reframe()`), legend. The lab sets `useUi.robotId` to the test copy's id; `useUi.joint` follows an explicit joint
pick (the stage glides to it) and a click on a joint in 3D selects it in the lab. On leaving, the selection is cleared
and `viewMode` / `exploded` are restored. Status strip: mode in words, stop reason + joint, controller speed scaling,
maker codes (`ops.codesFor(test.id)`), the baseline's mode, and "Reset controller" when stopped / off with the
controller's answer. A stop turns the strip orange. Drawer (collapsible; closed by default below 820 px window
height): live traces of the selected joint's motor current and the robot power, test in ink vs baseline in blue
(`history.fast`, `LiveTraces` from the chart kit), and the controller log of both copies with maker codes.

**Results** (right) — every figure shows test, baseline (blue) and the change:

| Figure | Source | Kind |
|---|---|---|
| Controller speed | `state.speedScale` | live |
| Tool-point error | peak of `history.fast('tcpError')` over 10 s | live |
| Power now | mean of `history.fast('power')` over 5 s — shown, never coloured (depends on where each copy is in its cycle) | live |
| Cycle time | `state.cycleTimeS` | per cycle |
| Energy per cycle | `state.cycleEnergyWh` | per cycle |
| Power, cycle mean | `cycleEnergyWh × 3600 / cycleTimeS` | per cycle |
| Energy cost per cycle / hour / year | energy × `ops.kpis.pricePerKWh`; per year × `HOURS_PER_YEAR[line]` (ops `costs.ts`: A 6 000 h, B 4 000 h) | per cycle |
| Joint load vs limit (bar) | RMS of `history.fast('torque', j)` over 4 s ÷ `ratedTorque`; marks at rated (amber) and `maxTorque` (orange); blue tick = baseline; thin line = test peak | live |
| Motor current | RMS of `history.fast('current', j)` over 4 s | live |
| Winding | `tempWinding`, amber/orange text past `tempWarnC` / `tempStopC`; gauge in the detail | slow |
| Friction | exponential mean (≈ 4 s) of `|friction|` (instantaneous values swing with the motion) | live |
| Gear life | `gearLifeHours` (capped 1e6 → "≥ 1 M h") | per cycle |
| Detail of the selected joint | load last cycle (`loadFactor`), peak torque % of limit, following error RMS, housing, friction, backlash, vibration, gear life, rated life used, condition (1 − max damage) | mixed |

Deltas: absolute and percent (percent ≥ 1000 % becomes "×N"); temperatures and percentages show the absolute change.
Each figure has a rule (which way is worse, relative and/or absolute threshold); beyond it the change is orange when
worse, ink with a small green dot when better, otherwise grey; nothing is shown when equal at display precision.
While the test copy is stopped/off, "better" is not claimed. Live windows only use samples taken since the last
reset, re-sync or jump, so a reset copy reads exactly like the baseline at once. Numbers ease (τ ≈ 0.22 s) and are written straight into
text nodes by one 30 Hz callback on the chart kit's shared animation frame (only when the text changes); bars move by
transform. Per-cycle rows carry a thin ring showing the test copy's progress through its cycle; after a change they
are dimmed until the next cycle completes, and before the first cycle they read "in 34 s".

**Headline** ("What changed", 2 Hz) — generated from the numbers, at most four parts: a stop (reason, joint, codes —
alone, since live comparisons of a stopped robot say nothing), a controller warning with its code, controller speed
reduction, energy per cycle, gear life of the joint that changed most ("from 41 000 h to 26 000 h"), winding
difference, load above rating or else the largest live load change ("axis 3 load +24 % (live)", so the line reacts
before the first cycle ends), cycle time, tool-point error, energy cost per year; plus a note while per-cycle figures
are pending.

**Maker codes** — `LabContext.codes()`: `ops.codesFor(test.id)` keeps the stop code while stopped and only those
warnings whose events reached the lab since the last reset / re-sync (ops keeps a warning for 60 s, also across
`resetTest`).

**Time bar** — lab clock (`lab.simHours`), Jump ahead +1 hour / day / week / month (`lab.fastForward(h)`, run after a
40 ms paint of a busy note), a two-line chart of one slow quantity over lab time — hottest winding, worst part
(1 − max damage), gear life used, energy used since opening — sampled every second and before/after each jump, and
"Re-sync with the robot" (`lab.resync()`: re-reads the baseline, clears log and chart).

Guard rails: values clamped to the ranges above before any lever write; every number goes through `num()`/`Eased`
(non-finite → "–"); each column sits in an error boundary; leaving or switching robots disposes everything.

## Maintenance (`#/maintenance`, `#/maintenance/finding/<id>`, `#/maintenance/order/<id>`)

- Header + summary band: open findings with counts per stage, work orders in progress / scheduled / done, planned
  repair cost of done orders, avoided cost = Σ (`runToFailureCost − totalCost`) of done orders.
- Findings table (`ops.findings`): stage tag, robot · joint · part, diagnosis + "since", match % with bar, failure
  window (`failureWindow(rulHours)`), action (2 lines), first maker code, confirmed, linked work order. Sortable by
  stage (default, then earliest failure), robot, match, failure window; stage filter chips with counts. Container
  queries drop action / confirmed / code / work-order columns when the list is narrow. Row click or Enter opens the
  detail (route).
- Work order board: Scheduled · In progress · Done (· Cancelled if any) with cards (id, robot, title, progress bar,
  step n of N / start / finish time, saving for done orders).
- Finding detail (right pane, route-driven): finding card (stage tag, diagnosis, confidence, predicted failure,
  action, codes), health indicator trend + projection (`IndicatorChart` + `ops.indicatorTrend`), evidence with
  "match NN %" (`CompareChart` + `ops.evidenceWaveform`, evidence lines), procedure (`ops.getProcedure`): summary
  (work, crew, labour, downtime), numbered steps with kind icons and minutes, parts with costs, planned repair vs run to
  failure; footer **Do it now** / **At next planned stop** (`ops.scheduleWorkOrder` → opens the order) and **Confirm
  finding** (`ops.confirmFinding`); links to the robot's Health tab, its 3D twin and the Test Lab. A finding that has
  closed shows how it ended and links its work order.
- Work order detail: status block (running: %, step n of N, bar with step ticks, started / elapsed / left; scheduled;
  done: "Returned to production" with **Open ABB 2** → `#/robot/<id>/summary` and **See its 3D twin** →
  `#/robot/<id>/twin`), live checklist (done ticked, current highlighted with a spinner), procedure, parts, costs.
- Healthy plant: "No open findings. Eight robots are within their twin's expectations." plus a three-step
  Compare / Diagnose / Plan strip, or the most recent done orders when there are some.

## File map

| File | What |
|---|---|
| `lab/LabPage.tsx` | export `LabPage`; picker, `Room` (opens/closes the context), layout, headline |
| `lab/session.ts` | `LabContext`: session, store, ramp, events, samples, snapshot, view store; jump / reset / resync / dispose |
| `lab/settings.ts` | variable definitions and ranges, reading the present condition, `applyKey` (the levers), `LabStore`, `Ramp`, presets |
| `lab/live.ts` | 30 Hz live loop on the chart kit's frame, `Eased`, text/class writers, comparison rules and delta text, windowed `Snapshot` |
| `lab/metrics.ts` | per-cycle readers, costs, rules, gear life text, headline generator |
| `lab/Variables.tsx` | presets, groups, slider / choice / switch rows, joint picker, events |
| `lab/Twin.tsx` | stage + view controls, joint sync with `useUi`, status strip, traces + log drawer |
| `lab/Results.tsx` | robot figures, cost block, joint table, load bars, joint detail, winding gauge |
| `lab/TimeBar.tsx` | lab clock, jumps, slow chart, re-sync |
| `lab/actions.ts` | reset-controller with explanations |
| `lab/context.ts`, `lab/labApi.ts` | React context + hooks; open/close through the engine |
| `lab/lab.css` | all lab styles (incl. a scoped copy of the trace row styles) |
| `lab/dev/index.html`, `lab/dev/main.tsx` | dev-only entry: real runtime, one page in a shell-sized frame (`?frame=0` full window); not part of the build |
| `maintenance/MaintenancePage.tsx` | export `MaintenancePage`; summary, findings table, board, calm state |
| `maintenance/FindingDetail.tsx`, `OrderDetail.tsx`, `procedure.tsx`, `shared.tsx`, `maintenance.css` | detail panes, procedure pieces, small helpers, styles |

## Verified (real engine, real shell, `scripts/shot.mjs`-style Playwright runs)

All inside the real shell (`#/lab…`, `#/maintenance…`), driven by Playwright with `window.__reef` / `window.__lab`.

Lab — `src/ui/pages/lab/dev/shots/` (1600×900 unless named):
`01_picker_1600` · `02_abb_healthy_1600` · `03a/03b_drag_payload_200kg/270kg_1s` and `03c_drag_supply_86pct_2s`
(bursts: load bars, currents, power and traces move within a second) · `03d_payload_and_voltage_after_a_cycle`
(per-cycle figures, headline, 50055 + 34401) · `04_preset_overload_abb` · `05_preset_brownout_abb` ·
`06_preset_worn_gearbox_abb` · `07_jump_week_worn_gearbox` · `08_jump_month_worn_gearbox` ·
`09_jump_month_worst_part_chart` · `10_preset_cold_start_abb` · `11_preset_heat_wave_abb_heat_view` ·
`12_blocked_cooling_heat_view_day_stop` (20252) · `14_stop_undervoltage_code` (34402/34401, orange strip) ·
`15_stop_cannot_reset_yet` (the controller's answer) · `16_ur_overload_controller_stop` (C153A2) ·
`17_ur_heat_wave_slowdown` · `18_ur_worn_gearbox` · `19_ur_collision_stop` (C157A3) · `20_picker_1280x720` ·
`21_lab_1280x720_overload` · `22_lab_1920x1080_overload` · `23_reset_all_codes_cleared_1920` ·
`24a/24b/24c_ur_drag_payload…_1440` · `25_ur_blocked_cooling_hour_heat_1440` · `26_all_joints_mode_1440`.

Maintenance — `src/ui/pages/maintenance/dev/shots/`: `01_healthy_empty_1600` · `02_findings_stages_1600` (failed,
critical ×2, degrading; scenarios started with `ops.activate`, time at 3 600×) · `03_finding_detail_card_trend_evidence`
· `04_finding_procedure_steps` · `05_finding_parts_costs_confirmed` · `06_order_scheduled_next_stop` ·
`07_order_running_checklist` · `08_order_done_returned_to_production` · `09_list_after_repair_savings` (€68 890
planned, €1.99 M avoided) · `10_list_1280x720` · `11_detail_1280x720` · `12_list_1920x1080` · `13_done_order_1920x1080`.

Also checked by script: leaving the lab sets `engine.lab` to `null`; re-entering opens a fresh copy with no changed
variables; after Reset all the live figures equal the baseline and stale warnings are gone; the history timestamps
share the engine's real clock; 60 fps while a slider changes every frame (1280×720, UR, all panels live); `vite build`
(to a scratch folder) emits `LabPage` and `MaintenancePage` as their own chunks; no page errors from my code.

## Known gaps

- Per-cycle figures need a completed cycle after each change (ABB 46 s, UR 9.5–12 s). The copies restart their
  program when opened / re-synced, so the first per-cycle values arrive after one cycle ("in 34 s").
- Live comparisons (load, current, power now, friction) compare the same time window of both copies; once the test
  runs at another speed the two are out of phase and short-window deltas wobble. Per-cycle figures are the stable
  comparison; the headline relies on them.
- A jump does not create new cycles or fast history: per-cycle figures keep the last real cycle; heat, wear, gear life
  used, hours, stops and the slow chart reflect the jump.
- In "All joints" mode the condition sliders show J1's value and write all six.
- The scene's joint temperature labels in Heat view can sit under the lab's view controls at the top of a short stage.
- The time chart keeps its record through Reset all (the test line jumps back to the baseline); Re-sync clears it.
- UR Worn gearbox preset uses 60 % wear: at ≥ 65 % on the UR shoulder the collision detection trips (C157A1) within a
  cycle — physically plausible, but it hides the wear story.

## Requests

- **Core**: (1) expose the present lever values read-only on `RobotSim` (cooling per joint and cabinet, lubricant,
  calibration offset, speed override, cycle pause, brake mode). The lab reads the private fields `cooling`, `cabCooling`,
  `lube`, `calib`, `override`, `cyclePause`, `slipMode` by name when present and assumes healthy values otherwise.
  (2) Optionally copy the source's last-cycle figures (`cycleTimeS`, `cycleEnergyWh`, …) into the copies on
  `openLab` / `resync`, so per-cycle results show at once.
- **Ops**: `describeEvent` titles both lab copies "Test copy"; please call the baseline "Baseline copy".
  `codesFor` keeps a warning for 60 s even after `lab.resetTest()` / `resync()` (no event marks the reset); the lab
  filters them itself, but clearing `recent` for the lab ids on reset would make `codesFor` right for everyone. The lab
  imports `HOURS_PER_YEAR` from `src/sim/ops/costs.ts` for "per year"; a contract field (e.g. `kpis.hoursPerYear` by
  line) would make that single-source.
- **3D**: selecting a joint always glides the camera to it; a "highlight only" variant would let the lab show the
  selected joint without leaving the whole-robot view.
- **Shell / UI**: while the lab is open `useUi.robotId` is `LAB:<id>:test`; the scenario drawer and other `useUi`
  readers should ignore ids starting with `LAB:`. The lab and Maintenance use only `base.css` classes plus their own
  CSS, and the chart kit (`LiveTraces`, `IndicatorChart`, `CompareChart`, `core.ts`).
