# Operations layer — handoff

Owner: operations engineer. Folder `src/sim/ops/`. Entry `createOps(engine): Ops` (`index.ts`), implements the
current `Ops` contract incl. `describeEvent` and `codesFor`. No edits outside `src/sim/ops/`.

Status (12 Dec 2026, against the real core): `npm test` 164/164 (ops: 42 on a fake engine + 34 on the real
MuJoCo core in `real.test.ts`, ≈ 35 s), `npm run typecheck` clean. `ops.update()` on the real engine with all eight
robots: **0.033 ms per frame** mean (3 scenarios active, 3600×).

## File map

`index.ts` wiring, events → plant log, `describeEvent`, `codesFor`, auto-restart · `catalog.ts` 28 scenarios ·
`scenarios.ts` scenario engine · `levers.ts` lever composition · `fit.ts` hypothesis fitting · `diagnosis.ts`
diagnosis · `conditions.ts` supply/room/process findings · `findings.ts` stages, history, remaining life ·
`text.ts` wording · `codes.ts` maker-code table (source per row) · `procedures.ts` · `workorders.ts` ·
`economics.ts` (+ KPIs) · `costs.ts` all money (source or "estimate" per value) · `testkit.ts` fake engine (tests only).

## How diagnosis works (short)

- Per completed cycle: residual of measured vs twin current per joint; flagged joints are fitted against
  `synthesizeCurrent` for every component (grid + golden section + parabolic step, ≈ 10 queries each, budget 40
  queries per frame). Confidence = R² (share of the deviation from the twin the hypothesis explains), capped 99 %.
- Slow signals (friction ratio, backlash, vibration, load, tool error) are **averaged over each cycle** (they vary
  through the motion) and compared with the twin's `backlashExpectedArcmin` / `vibrationExpectedMmS` when present,
  else with a commissioning baseline learned while the robot has no machine/operation cause and no finding.
- Between cycles a component's damage follows **its own fitted trend in sim time** (rate from the last ≤ 6 fits,
  capped +0.25 and 1.5 fit intervals ahead). This replaced the old "scale by slow signal" step that over-staged
  brake drag on the real physics.
- Tie-breaks: backlash → gearbox; vibration → bearing; a speed-dependent (viscous) share of the extra current
  > 0.15 → gearbox/lubricant, not a (constant-torque) dragging brake.
- Without a usable current signature: bearing and loose base from vibration above the twin, using ISO 10816 zone
  limits (0.71 / 1.8 / 4.5 mm/s); loose base = joints 1 and 2 shaking together. Encoder, cable, brake slip and seized
  joint from controller events (brake test result and seizure latched until repaired or undone).
- Stage from health = 1 − damage: watch ≤ 0.88, degrading ≤ 0.65, critical ≤ 0.35, failed ≤ 0.10, with 0.05
  hysteresis; at least critical (failed if `fault`) while the controller is stopped for that part. Only escalations
  are logged.
- Suppressed as secondary ("explained by"): motor cooling when a gearbox/brake/bearing/motor finding is open on that
  joint or the line has a phase/humidity/hot finding; motor winding (< 0.35) when the winding is hot from cooling;
  any part finding while the payload setting is wrong; loose base while the floor vibrates; collision while a cable
  or encoder finding explains the stop; tool accuracy while a gearbox/bearing/balancer/encoder/mount finding is
  open; cycle time and energy while another finding explains them; cycle/energy/tool error ignored for the first
  two cycles (the first is partial) and two cycles after a repair.

## What changed in this round

- Contract: cabinet/control-box findings use `component: 'controller'`; a scheduled order whose fault clears gets
  `status: 'cancelled'`; `PlantEvent.joint` set; `describeEvent(e)` (pure, works for lab ids, title "Test copy · …")
  and `codesFor(robotId)` (present stop code first, then warnings seen in the last 60 s / 1 sim h; works for lab
  ids). Test Lab robots are never logged, diagnosed, counted in KPIs or targeted by scenarios.
- Undo: deactivating a scenario resets a robot stopped for that scenario's own stop reasons (`stopReasons` per def)
  and forgets latched evidence; a repair uses the work-order path instead.
- New finding subtype: running **above** the planned cycle (overtime duty) → "Cycle time: running above programmed
  speed".
- Catalogue defaults tuned to the core's measured responses: collision 120 N·s (range 5–300; the ABB needs ≈ 100);
  over-voltage 128 % (range 100–135, stops both: ABB ≥ 126 %, UR ≥ 115 %); cold start −3 °C (range −10…20; UR warns
  below 0, ABB stops below −5); overload 10 % (UR elbow saturates from about +10 %); motor cooling 80 % (range 0–95,
  factor 1 − 0.95·level); brake slip 65 % (the physics only reacts above ≈ 0.6–0.8 on axis 2); UR brake-drag default
  joint = shoulder (a wrist drag hardly shows in the current).
- Cold-room stages: UR critical below 0 °C, failed at −10 °C; ABB critical below 5 °C, failed at −5 °C.
- Motor cooling health uses the share of the margin between twin temperature and the warning limit that is used
  (0.15 / 0.35 / 0.7 / 1.0 → watch / degrading / critical / failed), so an ABB 20–30 K above its twin is degrading,
  not critical.
- Work orders at high time scales: progress = the slower of sim-time and real-time progress, so a job never ends
  in under 10 real seconds and the steps tick one after another (1× and 60× unchanged). Parts are swapped and the
  robot handed back only after it has been in maintenance ≥ 3 real s **and** is at rest in `geometry.service`
  (fallback 25 real s if the arm cannot move). After `endMaintenance()` ops checks production 2 real s later,
  retries `reset()` (or `endMaintenance()` if still in maintenance) up to 3 times 2 s apart, and only then logs
  "returned to production"; otherwise it logs a warning that the robot did not restart. Stops within 8 real s of a
  hand-over are never turned into a "Collision" finding. Real-engine test: B2 elbow and A2 axis-2 gearbox at 3600×
  and 86 400× → orders done in ≥ 10 real s, both robots `running`, no findings, no alarms.
- Fixed `floor vibration is strongest near the press` for the formation layout (now checks monotonic fall with
  distance; A4 is nearest).

## Results on the real physics (default severity, 3600×, from `real.test.ts`)

Every case also checks: no other finding open (except the listed companion), and after deactivation no finding is
left and the plant is healthy.

| Scenario | Expected finding | Observed (stage, confidence) | First finding | Critical | Codes |
|---|---|---|---|---|---|
| gearbox-wear | A2 Axis 2 · Gearbox | watch, 97 % | 54 h | – | – |
| lubricant-loss | B2 Shoulder · Gearbox | watch, 92 % | 20 h | – | – |
| bearing-defect | A3 Axis 3 · Bearing | watch, 55 % | 255 h | – | – |
| motor-cooling | B3 Shoulder · Motor cooling | watch, 65 % | 3 h | – | – |
| winding-insulation | B2 Elbow · Motor winding | degrading, 64 % | 20 h | – | – |
| brake-drag | B1 Shoulder · Brake | watch, 99 % | 11 h | – | – |
| brake-slip | A1 Axis 2 · Brake | degrading, 60 % | 8 h | – | 37230 |
| encoder-fault | A1 Axis 4 · Encoder | watch, 60 % | 82 h | – | 38208 (later 38101 stop) |
| calibration-drift | B4 Tool accuracy | degrading, 80 % | 13 h | – | – |
| cable-damage | B1 Elbow · Cable | watch, 60 % | 40 h | – | C4A14 |
| loose-bolts | B4 Base mounting | watch, 50 % | 297 h | – | – |
| balancer-loss | A4 Axis 2 · Balancing device | watch, 97 % | 43 h | – | – |
| seized-joint | A2 Axis 2 · Gearbox | failed, 90 % | 8 h | 8 h | 50055, 50056 |
| cabinet-cooling | B2 Control box temperature | degrading, 85 % | 1 h | – | C274A1 |
| payload-setting | B3 Payload | watch, 85 % | 1 h | – | C162 |
| overload | B1 Payload | critical, 85 % | 1 h | – | C153A2, C155 |
| collision | A1 Collision | critical, 95 % | 1 h | 1 h | 50056 |
| overtime-duty | B4 Cycle time (above speed) | degrading, 95 % | 12 h | – | – |
| speed-reduction | B2 Cycle time | degrading, 95 % | 13 h | – | – |
| under-voltage | Supply voltage · Line A | critical, 95 % | 1 h | 1 h | 34401 |
| over-voltage | Supply voltage · Line A | failed, 95 % | 1 h | 1 h | 34405, 34400 |
| phase-loss | Mains phases · Line A | critical, 95 % | 1 h | 1 h | 34251, 34401 |
| phase-unbalance | Mains phases · Line A | degrading, 95 % | 1 h | – | – |
| hot-room | Room temperature · Line A + B | critical (A) | 1 h | 1 h | – |
| cold-start | Room temperature · Line A + B | critical | 1 h | 1 h | 50055, C261A5 |
| humidity-dust | Humidity and dust · Line A + B | degrading, 90 % | 1 h | – | – |
| floor-vibration | Floor vibration · Line A + B | degrading, 90 % | 1 h | – | – |
| power-cut (60×) | stop and restart | robots `powered_off`, back to running by themselves, no finding left | – | – | 34252, C192A25 |

Progressive faults start at 25–30 % and are watched within hours, degrading/critical as they grow over the 2–4
sim weeks (the stage follows the fitted damage, which the core reports within ≈ 0.05 of the truth). Also tested on
the real core: healthy plant, 8 robots, 32 sim days at 86 400× → zero findings, zero warning/alarm events; gearbox
work order → service pose → gearbox damage 0 → finding closed → running, nothing re-opens; `resetAll()` → no
findings, no scenarios; lab copies never logged/diagnosed/counted.

## Assumptions

Unchanged from the first round and listed in `costs.ts` (money; ABB parts and prices are estimates; downtime
Line A EUR 42,000/h, Line B EUR 3,500/h; labour EUR 120/h; planned work charged only beyond an 8 h planned stop +
0.5 h restart) and `procedures.ts` (all labour minutes are ours; no maker publishes repair times).

## Requests to the physics core (not blocking)

1. Emit a clearing event (e.g. `kind: 'resume'` with the same `reason`) when a latched warning clears, especially a
   brake test that passes again. Ops currently keeps a failed brake test until repair or scenario undo.
2. ABB bearing faults have almost no current signature (ρ ≈ 0.01 at d 0.5), so ops relies on vibration; detection at
   default severity takes ≈ 10 sim days at 3600× (cycles are 46 s real). A slightly larger BPFO current ripple on the
   heavy axes would let the waveform fit see it earlier.
3. Brake slip on ABB axis 2 only reacts above ≈ 0.6–0.8 damage because the balancer carries most of the static load;
   fine with the new default, noted in case the test pose should include a heavier static case.
4. Cable drop-outs trip the collision supervision (C157A2) before a `communication_loss` stop; ops attributes the
   stop to the cable when a cable finding exists. If the real UR would report C4 first, consider the order.
