# Physics core — handoff

Owner: physics engineer. Folders: `src/sim/core/`, `src/sim/robots/` (+ two allowed edits in `src/sim/layout.ts`, see
"Layout changes"). Entry: `createEngine(opts?)` in `src/sim/core/index.ts` → `Engine` of `contract.ts` (no contract edits).

Status: `npm test` — 114/114 pass (71 core tests in 6 files, incl. the Test Lab and an integration test with the real ops
layer). `npm run typecheck`: no errors in `src/sim/core`, `src/sim/robots`.
Browser: dev server shows `mock: false`, all 8 robots running and moving; `vite build` output loads the WASM and runs.
`vite.config.ts` needed **no change**. Browser integration with the real ops layer (3600×, 150 s real): gearbox A2,
bearing A3, winding B2, brake drag B1, motor cooling B3, balancer A4, loose bolts B4 and encoder A1 all produced findings
on the right component; the A2 gearbox work order moved A2 to its service pose, replaced the gearbox (damage 0), closed
the finding and A2 went back to welding. (While the scene was being restructured the dev page could not load for a
while; that was the scene's missing files, not the core.)

## File map

| File | What it does |
|---|---|
| `core/index.ts` | `createEngine(opts?)` (opts: `robots?: string[]`, `timeScale?`, for tests) |
| `core/engine.ts` | `CoreEngine`: clock, fixed 2 ms steps with capped catch-up (≤ 25 steps / frame), event bus, Test Lab (`lab`, `openLab`, `closeLab`) |
| `core/lab.ts` | `CoreLab implements LabSession`: the two lab copies, lab clock, fast-forward, reset / resync |
| `core/robot.ts` | `CoreRobot implements RobotSim`: plant + twin + controller + drive/bus + thermal + wear + energy + accuracy + supervision + recording + levers + `synthesizeCurrent` |
| `core/effects.ts` | **Damage → effect maps** (pure functions shared by the plant and the synthesis): friction, gear ripple, backlash/compliance, gear capacity, bearing ripple, brake drag/hold, motor Kt/R, encoder, cable, balancer spring law, base rocking, vibration indicator |
| `core/program.ts` | Task programs from `layout.ts`: IK targets → synchronised joint segments (smooth trapezoid, continuous acceleration), speed/accel limits, drive-torque check, cycle variants of equal length |
| `core/kinematics.ts` | Tool-point FK and damped-least-squares IK on the MuJoCo model (offline only) |
| `core/thermal.ts` | Exact exponential integration of the two-node (winding → housing → ambient) and one-node models |
| `core/mujoco.ts` | WASM loading (browser + Node), MJCF loading, `MjOwner` (dispose), `MjViews` (views re-acquired after WASM heap growth), `MjInstance` (model + data + scratch) |
| `core/history.ts` | Pre-allocated `RingSeries` for every fast (1000 × 50 Hz ≈ 20 s) and slow (2000 × 2 Hz) signal |
| `core/math.ts` | PRNG (seeded per robot), small solver, rotation log |
| `core/testutil.ts` | Test helpers only |
| `core/*.test.ts` | `core` (models, gravity, programs, clearance, healthy run, power), `faults` (every damage kind, levers, synthesis), `controller` (supply, environment, collision, seizure, maintenance), `robustness` (extremes, timing), `integration` (real ops) |
| `robots/params.ts` | **Every number** with its source tag: `PHYSICS.ur10e`, `PHYSICS.irb6700`, `BALANCER`, `TOOLS`, `START_HOURS` |
| `robots/specs.ts` | `SPECS` (`RobotSpec` per model), `GEOMETRY` |

Exports other teams may use: `TOOLS[task]` in `robots/params.ts` (tool-point distance, tool/part centre of mass — the
scene's tools match the TCP distances the coordinator gave me), `SPECS`, `GEOMETRY`.

## The model in plain words

Per robot two MuJoCo models of the same MJCF (`public/mujoco/<model>.xml`), armature = reflected rotor inertia (J_rotor·N²):

- **Plant ("real robot")**: forward dynamics, `mj_step` at 2 ms. It carries the hidden truth: actual payload, friction with
  temperature/lubricant/wear, brake drag, worn-gear capacity, ripple, balancer spring force, loose-base rocking, collisions,
  seizure, encoder and cable faults.
- **Twin ("healthy model")**: `mj_inverse` on the commanded motion with the configured payload, nominal friction at its own
  (healthy-cooling) temperature, nominal balancer → expected torque, current, voltage, power, heat. It never sees faults
  (it uses the same ambient, a clean-room dust level and cooling 1).
- **Controller** (each 2 ms): computed-torque feed-forward from the twin + nominal friction at the measured gear
  temperature − nominal balancer; PID on the motor-side encoder (gains scale with armature: velocity loop ≈ 36 Hz UR /
  32 Hz ABB); saturation at min(drive peak, worn-gear capacity, voltage limit `Kt·(m·V_bus − Ke·ω)/R` when motoring);
  high-frequency ripple is compensated by the (ideal) inner current loop while there is headroom, so it shows in the
  current, not in the motion. Program speed is scaled by `override × controller scale` with rate limits; the controller
  scale is the minimum of thermal derating, UR hot-room slowdown, ABB brake-test reduced speed and the voltage limiter
  (DC-link minimum-voltage limiter on the ABB, back-EMF headroom on both).
- **Measured signals**: encoder = link angle + wear deflection (extra backlash/compliance vs. the calibrated healthy gear)
  + calibration offset + noise/glitches; current = motor torque / (N·Kt_actual) + sensor noise (≈ 0.15 % of rated);
  reported torque = current × N × Kt_nominal (the controller's conversion, so a weak motor looks like more torque).
- **Electrical**: joint power = τ·ω + I²R(T) + iron + drive losses + idle; shared DC bus (regeneration offsets other axes,
  the surplus is burnt in the energy eater / bleeder). UR: 48 V supply held from 90 to 264 VAC (power derated below
  180 VAC). ABB: 6-pulse rectifier 1.35 × V_LL, source resistance, DC-link capacitor, chopper at 700 V.
- **Heat**: per joint winding → housing → ambient, copper loss with +0.39 %/K, iron loss, gear friction heat into the
  housing (all of it in the compact UR joint, 25 % on the ABB where the RV gearbox dissipates through its casting),
  cooling factor and dust on housing → ambient, phase unbalance × (1 + 2u²/100) on ABB copper loss. Cabinet / control
  box: one node. All integrated per frame in **sim time** from loss averages over ≈ one cycle (exact exponentials:
  correct at 1× … 86 400×).
- **Wear and life**: gear life from the maker formulas (strain-wave `Ln·(Tr/Tav)³·(Nr/Nav)`, RV `K·(N0/Nm)·(T0/Tm)^(10/3)`,
  speed-weighted cubic / 10/3 means over the last cycle) → `gearLifeUsed` (seeded from the robot's age in
  `START_HOURS` × 0.8 duty). Natural damage growth is tiny at healthy duty: gearbox 0.5 × life rate × (1 + 3·lube loss);
  bearing 0.4/40 000 h × (1 + 4·dust); cable 0.3/40 000 h; insulation 0.5/L with L = 30 000 h·2^((130 − T_w)/10); brake
  magnets above 80 °C housing; grease life 20 000 h·2^((40 − T)/15).
- **Accuracy** `tcpErrorMm`: plant tool point vs twin tool point at the same instant (includes calibration offset, wear
  deflection, dynamic error) ⊕ loose-base tilt ⊕ thermal growth relative to the twin (α·L_eff·ΔT) ⊕ floor-vibration
  displacement. Held while stopped.
- **Watchdog**: any non-finite or runaway state → plant reset to the commanded pose (never seen in tests).

## Programs (from `layout.ts`, relative to each base — nothing world-specific is hard-coded)

| Robot / task | Cycle (100 %) | Busy (motion + process) | Notes |
|---|---|---|---|
| A1–A4 spot-weld | 46.0 s | 27.9 s, then waits at the ready point | ready → 6 spots (sill, pillar, roof rail), 0.22 m stand-off, 1.3 s weld dwell (`weld-k`), return |
| B1, B4 palletise | **10 s** (was 9; achieved 10.1 s) | 10.0 s | 8 slots, tool down, carton aligned with world X, 0.35 m approach heights |
| B2, B3 machine-tend | 12.0 s | 8.1 s (moves stretched ≤ 1.3×, rest waits) | fixture A/B alternately |

Phases: palletise/tend `approach → pick → transfer → place → return → wait`; spot-weld `approach → weld-k → retract → … →
return → wait` (`weld-k` only during the electrode dwell, k = 1-based spot, `slot` = 0-based spot index). `holding` is true
from the grip dwell to the end of the release dwell; payload switches in plant and twin at that instant. Robots start at
staggered points of their cycle (golden-ratio offsets by layout index). TCP offsets: gun tip 0.645 m, suction cup 0.168 m,
fingertips 0.172 m. Clearance (test): lowest tool/part point 0.15 m (UR, carton bottom on the pallet), ABB tool ≥ 0.57 m,
≥ 0.43 m from the UR pedestal axis when below the base, 101 mm from the body side on air moves.

## Parameters

All in `robots/params.ts`, one source tag per line. Highlights:

| | UR10e | IRB 6700-235/2.65 |
|---|---|---|
| Gear | strain-wave, N = 101 [paper]; sizes 32/32/25/17/17/17 [stand-in]; L10 7 000 h, Tr 137/67/24 N·m @ 2000 rpm [catalogue] | RV, N = 200/220/200/120/160/100 [stand-in, motors ≈ 3 000–3 400 rpm at max axis speed]; RV-500N/700N/500N/160N/160N/100N [stand-in sizes]; K 6 000 h, N0 15 rpm, exponent 10/3 [catalogue] |
| Motor | Kt 0.1197/0.0983/0.1076 N·m/A [paper]; R 0.09/0.15/0.8 Ω [derived/stand-in]; armature 6.02/1.915/0.612 kg·m² [paper] | MU 400/250/200 class: Kt 1.17/1.11/0.76, peak 50/28/14 N·m, J 49.3/10.7/7.5 e-4 [catalogue]; R 0.45/1.2/2.0 Ω (3·R_ph, 1FK7) |
| Torque | peak 330/330/150/54/54/54 [maker]; rated = CSF limit for average torque 216/216/108/39 [catalogue] | peak = motor peak × N: 10 000/11 000/10 000/3 360/4 480/1 400; rated = rms × N |
| Friction (warm) | Coulomb 10.96/11.97/8.88/2.74/2.66/2.62, viscous 22.2/25.4/7.8/2.5/2.7/2.0 [paper, Gnad 2026]; −1.5 %/K viscous [paper] | Coulomb 250/300/200/60/50/25, viscous 180/220/150/40/35/15 [catalogue RV no-load chart, stand-in split]; cold +70 % over ≈ 25 K [paper] |
| Thermal | τ_w 15–40 s, τ_h 17–24 min, ≈ +20 K at duty [stand-in] | motor housing = motor mass × 600 J/kgK, τ ≈ 40–60 min, R_th ≈ 0.4 K/W [catalogue 1FK7] |
| Supply | 230 V 1-ph, 48 V bus [maker], PSU 1 500 W [maker] | 400 V 3-ph, bus 540 V [derived], C 3 mF, chopper 700 V / 20 Ω [stand-in] |
| Base power | 90 W controller [maker min], 28 W per axis servo-on [stand-in, tuned] | 160 W controller [maker], 55 W per axis servo-on [stand-in, tuned], brake coils 34/28/22 W [catalogue] |
| Brake hold / drag | hold 400/400/180/65 N·m; drag at damage 1 ≈ 1.1 × friction at 1 rad/s [stand-in] | MU brake × N (8–9 kN·m axes 1–3); drag 473/572/385/110/94/44 N·m |
| Price new | EUR 35 736 [third party] | EUR 95 000 [stand-in, coordinator; ABB publishes none] |

## Damage → effects (what each lever does)

Damage d ∈ 0…1. Joint components on every joint; `mount` lives on joint 0, `balancer` on joint 1 (ABB) — any joint index
passed for them is mapped there. All effects come from `effects.ts`; `synthesizeCurrent` uses the same functions.

| Component | Plant effect | Typical magnitude (tests) | At d → 1 |
|---|---|---|---|
| gearbox | Coulomb × (1 + 0.3d + 1.2d²), viscous × (1 + 0.6d), mesh loss μ × (1 + 2.5d); gear-mesh ripple 0.25d²·(load + 0.1·rated) at order 202/rev (UR, 2 × wave generator) / 52–46/rev (ABB, RV pin count Z4) tied to joint angle; lost motion 1·(1 + 0.6d + 10d³) arcmin; stiffness × (1 − 0.3d); capacity × (1 − 0.85d⁴) | d 0.6 UR shoulder: friction ratio 1.76, backlash 3.5 arcmin, vibration 0.30 → 0.49 mm/s, winding +3 K vs twin, tool error 0.38 mm | gear can carry only 15 % of capacity → stall / following-error / jam stop |
| bearing | Coulomb + 25 %, viscous + 15 %; ripple 0.06d²·peak·(0.15 + speed fraction) at the BPFO order (3.6 per motor rev); vibration d·(2 + 10d)·(0.4 + speed) mm/s | d 0.5: ≈ 1.7–2.3 mm/s (ISO alarm zone), d 0.7 UR elbow ×3 | d ≥ 0.98 → joint seizes → `joint_seized` fault |
| motor | Kt × (1 − 0.25d), R × (1 + 0.6d) → current ∝ 1/(1 − 0.25d), copper loss ≈ ×(1 + 0.6d)/(1 − 0.25d)² | d 0.5: current ×1.15, winding +6 K | d ≥ 0.97 → `overcurrent` fault |
| encoder | noise σ = σ0 + d²·3e-4 (UR) / 2e-4 (ABB) rad; glitches (position jumps 4–24 mrad·d) with prob 4e-4·d³ per 2 ms | d 0.85: `encoder_fault` warnings every few seconds | ≥ 3 glitches in 10 s → protective stop; d ≥ 0.95 → fault |
| brake, mode `drag` (default) | constant drag d·dragMax while moving; heat into the motor housing | d 1: torque in the direction of motion ×1.8 (UR base) / ×2.5 (ABB axis 1); dissipated joint energy ×1.5 / ×3.0; no alarm; robot cycle energy +4…8 % | — |
| brake, mode `slip` | holding torque × (1 − d); joint sags under gravity while braked (1-DOF slip with friction); brake test every 8 sim h and at every stop | hold < 1.2 × static need → `brake_test_failed` warning (ABB also reduced speed 25 %) | hold < 0.6 × need or sag > 1° → `brake_fault` fault |
| cable | pose-dependent dropouts (prob 3e-3·d²·bend per step at the ends of that joint's program range; 6–18 ms with no torque) | d 0.8 UR base: ~7 `communication_loss` warnings in 40 s, then a stop | ≥ 3 dropouts in 5 s → protective stop; d ≥ 0.95 → fault |
| balancer (ABB J2) | spring force × (1 − d) (fit F = 15.8 kN + 37.8 kN/m·(L − 0.466 m)) | d 0.8: axis-2 extra current 5.7 A (= the lost spring torque), fit d 0.80 R² 0.995 | full gravity torque on axis 2 (≈ 11.8 kN·m with 235 kg) |
| mount (J0) | base compliance d²·C (C = 1.7e-5 rad/N·m UR, 3.8e-7 ABB) → rocking mode driven by the base/shoulder reaction torques, pseudo-torque on joints 0/1; floor transmissibility × (1 + 4d) | d 0.8: vibration J1 ×2.5–6, tool error peaks 2.9 mm (UR) / 3.7 mm (ABB); current effect negligible | — |

Levers:

| Lever | Effect |
|---|---|
| `setDamage` | absolute, wins over the rate; idempotent; bearing ≥ 0.98 seizes the joint |
| `setDamageRate` | integrated per frame in sim hours (adds between `setDamage` writes) |
| `setBrakeFailureMode` | `drag` (default) or `slip`, per joint |
| `setCooling(j, f)` | housing → ambient resistance / f (clamped 0.05…1.5); `-1` = cabinet. Below 0.5 on the cabinet → `fan_fault` warning |
| `setLubrication(j, q)` | Coulomb × (1 + 0.8(1 − q)), viscous × (1 + 0.5(1 − q)), μ × (1 + 0.6(1 − q)); gearbox wear × (1 + 3(1 − q)). q 0 → friction ratio ≈ 1.66 |
| `setCalibrationOffset(j, rad)` | encoder zero error: link = command − offset → tool error (1 mrad on UR J2 → 0.98 mm); no code (as in reality) |
| `setPayload(actual, configured?)` | **totals at full load (tool + part)**, as ops uses them; tool and part scaled proportionally; plant carries actual, twin and feed-forward the configured. `payloadActualKg` / `payloadConfiguredKg` report those totals (not instantaneous). Payload mismatch is estimated by the controller from the static residual in dwells (joints 2–3 UR, 3 and 5 ABB) |
| `setSpeedOverride` | 0.1…1.2, also capped so no joint exceeds its max speed |
| `setCyclePause` | real-time wait at the cycle start (counts in `cycleTimeS`) |
| `triggerCollision(J)` | half-sine force pulse over 20 ms on the tool, horizontal towards the base axis (UR ≤ 300, ABB ≤ 3 000 N·s) |
| `seizeJoint(j)` | joint mechanically locked (projection after every step) |
| `env.*` | `ambientC`, `dust` (cooling × (1 − 0.45·dust), bearing wear), `floorVibrationMmS`, `supplyVoltagePu`, `phaseUnbalancePct` (ABB heat), `phaseLoss` (ABB trip), `powerOn`; `humidityPct` has no physical effect |

## Supervision thresholds (stand-ins unless marked maker)

| | UR10e | IRB 6700 |
|---|---|---|
| Winding | warn 80 °C [maker C62A1], stop 85 °C [maker C62A11]; speed derates 1 → 0.5 between them | warn 125 °C, stop 140 °C [catalogue MU max avg winding] |
| Cabinet / drive | warn 60, stop 70 °C (C742A1/A2) | warn 70, stop 80 °C (34307/34306) |
| Ambient | slower above 35 °C to 0.7 at 50 °C [maker]; warn < 0 / > 50 [maker range]; stop < −10 / > 55 | warn < 5 / > 50 [maker range]; stop < −5 / > 55 |
| Supply | 48 V held 90–264.5 VAC [maker]; warn < 100 V or > 253 V; stop < 90 V (PSU drop-out) or > 264.5 V; bus warn < 44 V, stop < 40 V | DC link warn < 475 V (avg) (34401), stop < 430 V (34402); speed limiter from 475 V down to 0.35 at 430 V; warn mains > +10 % [maker] or chopper saturated > 715 V (34405); stop mains > +26 % or bus > 740 V (34400); phase loss → stop (34251) |
| Following error | warn 12 mrad (> 50 ms), stop 35 mrad | warn 10 mrad, stop 25 mrad |
| Collision | high-passed (1 s) feedback-torque residual > 30 % of peak for 8 ms | > 25 % of peak (trips from ≈ 80 N·s) |
| Payload | warn > max(1 kg, 20 %), stop > max(2.5 kg, 40 %) | warn > max(15 kg, 15 %), stop > max(40 kg, 35 %) |
| Overload | torque saturated 0.3 s → `overload`; load factor > 1.05 → warning | same |
| Jam | saturated, joint still, motion commanded → `joint_seized` fault | same |
| C163 | > 50 protective stops on one joint within 8 sim h → `too_many_stops` fault [maker] | same rule |

Events: every warning on entry (hysteresis, not repeated until cleared), every stop with `joint/value/limit/unit`,
`resume` on reset, `info` `maintenance_started` / `maintenance_done`. Warnings come before the stop where the makers have
both (tested for 34401→34402, temperature warn→stop, C742A1→A2, payload, brake test). Stop categories: power, supply,
encoder, cable, collision, following error, overload, jam → immediate (brakes close on the moving arm); temperature,
ambient, payload, manual, brake → controlled ramp on the path, then brakes.

`reset()` returns false while a standing cause remains (power, phase, supply, ambient, winding above warn − 2 °C,
cabinet above warn − 2 °C, motor/encoder/cable failed, seized joint, sagged slip brake, payload setting still wrong,
C163 count); transient causes (collision, following error, overload, glitch bursts) count as gone. After reset the robot
returns to the stopped path point if it was moved (sag, hit) and ramps up. `powered_off` → `idle` when power returns,
then `reset()` resumes. `beginMaintenance()` works from any mode: controlled stop on the path, smooth move to the
service pose at 25 % speed, brakes on; if a failure prevents motion (seized, failed encoder/cable/motor, no power) it
holds where it is. `endMaintenance()` moves smoothly to the start of the current cycle and restarts it (or goes to
`fault` / `protective_stop` / `idle` if a cause remains). `replaceComponent` zeroes damage and rate and restores related
state: motor/gearbox/encoder → calibration offset 0; gearbox → life 0, lubricant 1, seizure cleared; bearing/motor →
seizure cleared; brake → drag mode, test passed; cable/encoder → glitch counters cleared; the joint's C163 count is cleared.

## synthesizeCurrent

Delta model on the last cycle: `I = currentExpected + Δτ(hypothesis)/(N·Kt_twin)` (motor: `currentExpected / (1 − 0.25d)`,
cable: mean dropout share), with all hypothesis-independent terms cached per (cycle, joint). Damage 0 (and encoder, and a
brake in slip mode) returns `currentExpected` **bit-exactly**. Every `ComponentKind` is accepted; `balancer` only acts on
ABB joint 1 and `mount` on joints 0/1 (quasi-static rocking: small current signature — mount is a vibration/tool-error
fault). Cost: 80 calls ≈ 1.3–2.3 ms in Node. Returns a reused buffer (copy it). Identification (tests, R² as ops computes
it): gearbox 0.97/0.985, bearing 0.986/0.953, motor 0.999, brake 0.996, balancer 0.995–1.000, with the fitted damage within
0.05 of the truth and the next-best component ≥ 0.12 lower.

## Healthy numbers

| | UR10e | IRB 6700 |
|---|---|---|
| Power | 338 W average over the palletise/tend programs (maker ≈ 350 W typical), peak 528 W (maker 615 W max average) | spot-weld cycle 14.7 Wh, 1.15 kW mean; ISO-cube proxy (1 m cube, 235 kg, max speed) 2.44 kW (maker 2.9 kW: −16 %); standing brakes released 710 W (maker 0.71 kW); brakes engaged 160 W (maker 0.16 kW) |
| Winding temps (23 °C room) | 26–44 °C (elbow hottest, palletise) | 24–68 °C (axes 2/3 hottest with the 150 kg gun) |
| Cabinet | ≈ 30 °C | ≈ 26 °C |
| Following error | 0.01–0.05 mrad | ≈ 0.02 mrad |
| Twin residual (ops ρ) | ≤ 0.028 on every joint | ≤ 0.028 |
| Supply −15 % | no effect (48 V held) | DC link ≈ 458 V, speed 0.77, cycle 46 → 59.8 s, `voltage_low` |

## Performance

- Node (M-series Mac): 0.58 ms per `engine.step(1/60)` for 8 robots (≈ 8.3 steps × 8 robots, `mj_step` ≈ 3.6 µs, `mj_inverse`
  ≈ 1.5 µs); core + real ops ≈ 1.1–1.3 ms/frame.
- Chrome (dev server and `vite build` output): 0.35 ms mean, 0.5 ms max per frame for 8 robots; page at 60 fps.
- No per-step allocation; typed-array views cached and re-acquired only after WASM heap growth (detected by length 0).
- **Safari not tested** (driving it needs Safari's remote-automation setting turned on; not done).

## Tests (`src/sim/core/*.test.ts`, real MuJoCo WASM in Node)

Models load; gravity: UR shoulder 266.5 N·m / elbow 109.4 N·m with 12.5 kg stretched, ABB axis 2 −11 790 N·m with 235 kg
(−6 562 N·m with the balancer); IK accuracy; tool / part clearance (floor, pedestal, body); ≥ 3 cycles per robot type, no
NaN, following error < 2 mrad, no stops; residual below the ops flag; staggered phases; maker power figures; synthesis
exactness, cost and identification for 8 cases; every damage kind and lever in the expected direction (gearbox, bearing,
motor + over-current, drag, slip + brake fault, encoder, cable, balancer, mount, rate vs set, motor cooling to the stop
threshold in 2.5 sim h (UR, cooling 0.2) / 9 sim h (ABB, cooling 0.1) with warning first, cabinet cooling, lubricant,
calibration, payload mismatch + reset rules, overload, override, pause); supply (ABB −15 % slows / −25 % trips, UR rides
through to 0.5 pu and trips at 0.35, over-voltage, phase loss, power cut); environment; collision; seizure + gearbox
replacement; worn-out gearbox; maintenance from running / fault / powered-off; 15 extreme settings at 1× and 86 400×
(damage 1 everywhere, supply 0 / 0.5 / 1.3, ambient −10 / 60 °C, payload ×3, cooling 0.05, garbage NaN inputs, huge
collision…) without NaN or exception; 720 sim h in 30 s; timing; integration with the real ops layer (8 scenarios → 8
findings on the right component, gearbox work order: service pose → replaced → finding closed → running).

## Test Lab (`core/lab.ts`)

- `engine.openLab(id)` builds two `CoreRobot`s (`LAB:<id>:test`, `LAB:<id>:base`) on fresh MuJoCo models with the
  source's program (shared, read-only) and base pose; `closeLab()` disposes them (WASM object count returns to baseline
  — tested over 12 open/close cycles). Not in `engine.robots`; `getRobot` resolves them; events carry their ids.
- **Copied from the source's present condition**: damage per component (rates set to 0), brake modes, cooling (joints and
  cabinet), lubricant, calibration offsets, seizure, payload actual/configured, speed override, pause, winding / housing /
  twin / cabinet temperatures and loss averages, gear life used and duty, operating hours, environment. Energy starts at 0.
  Both copies then restart at the start of the source's current cycle variant with the same noise seed, so they are
  bit-identical until the test copy is tweaked (the ghost overlay coincides).
- `resetTest()` copies the baseline's condition **and** full motion/controller state into the test copy (back in phase).
  `resync()` re-copies both from the source. `simHours` is lab time (stepping at the engine time scale + jumps).
- `fastForward(h)`: chunks of ≤ 0.25 h (max 240 chunks); per chunk the copies integrate heat from the last cycle's loss
  averages (exact exponentials), energy, hours, gear life used, natural and lever damage growth, cycle count, and run the
  slow supervision — a stop that fires completes at once and the copy then sits at standstill losses. 24 / 168 / 720 h take
  ≈ 3 ms; a 2 h jump lands within 3 K and 12 % energy of stepping at 3600×. Fast supervision (following error, collision)
  does not run during a jump.
- **Lab variables** (B2, after 1–2 cycles): payload +60 % → elbow load 0.64 → 0.78 and shortest gearbox life 35 kh → 25 kh;
  speed 60 % → cycle 12 → 20 s; pause 2 s → 14 s; room 45 °C → UR speed 0.80; supply 0.35 pu → undervoltage stop; cooling
  0.2 + 24 h → shoulder winding 27 → 41 °C (UR elbow/ABB reach the stop at stronger blockage); lubricant 0.2 → elbow life
  48 kh → 21 kh; gearbox wear 0.6 → backlash 1.0 → 3.5 arcmin; bearing 0.6 → vibration 0.30 → 1.9 mm/s; motor 0.6 → current
  +18 %; calibration 1 mrad → tool error 0.77 mm; brake drag 1 → cycle energy +7 % (joint energy ×1.5–3). Levers are cheap
  and idempotent; payload, speed, supply, friction and drag act within a frame.
- **New fields**: `backlashExpectedArcmin` (new-gear lost motion), `vibrationExpectedMmS` (healthy indicator for the commanded
  motion and the layout floor level), `gearLifeHours` / `gearLifeHoursExpected` = competing mechanisms
  `1 / (1/L_fatigue + 1/L_lubricant) × (1 − 0.8·d_gear)`, cap 1e6 h. L_fatigue = maker formula on the last cycle's
  speed-weighted mean torque and mean speed (strain-wave `Ln (Tr/Tav)³ (Nr/Nav)`, RV `K (N0/Nm) (T0/Tm)^(10/3)`);
  L_lubricant = strain-wave grease life 9e8 input revolutions at 40 °C (×10^(−0.0202·(T−40)), × (Tr/Tav)³ above rating)
  [catalogue], or ABB's 40 000 h at 40 °C halving per 15 K [maker]; both × (0.15 + 0.85·lubricant). Updated each cycle for
  duty, each frame for temperature and lubricant; `gearLifeUsed` now accrues at 1/`gearLifeHours`. Healthy nominal duty:
  A1 77 / 38 / 29 / 76 / 66 / 83 kh (ABB states 40 000 h); B1 22 / 101 / 22 / 73 kh, wrist 2 1e6 (no motion), 37 kh; B2
  36 / 393 / 50 / 190 kh.
- Performance: 8 robots + lab (10) 0.68 ms per frame in Node. Tests: `core/lab.test.ts` (6).

## Verification fixes (Dec 12)

- Every lever ignores non-finite joint indices and truncates fractional ones; every `env` field is sanitised where read
  (non-finite → layout default; clamped: ambient −40…90 °C, humidity 0–100 %, dust 0–1, floor 0–100 mm/s, supply 0–2 pu,
  unbalance 0–20 %); running averages and energy/hour totals self-heal and only take finite increments. Mains unbalance now
  heats the cabinet (rectifier), not the servo windings.
- Natural (non-scenario) ageing slowed ≈ 5× (two simulated years: no warning or stop, cycle energy +1 %); cable dropouts and
  encoder glitches start only above 10 % damage; any trip during or 0.15 s after a cable dropout is `communication_loss`
  (never collision); a latched warning that clears emits `info` with the same reason (e.g. `brake_test_failed` passing again).
  Tests: `core/fixes.test.ts`. Note for ops: on B1 Shoulder a dragging brake vs gearbox is separated by the twin fit
  (R² 0.99 vs 0.75–0.85) but your slow-signal path flips to "Gearbox" if the palletise moves are stretched by a few percent.

## Maintenance hand-over fix (Dec 12)

- `endMaintenance()` works at any moment and is idempotent: a moving arm first stops along its present path, then a smooth
  move from rest returns it to the start of the cycle; the mode is `running` right away (phase `return`). A stop on the way
  back is an ordinary `protective_stop` (`reset()` recovers it); a stop while travelling to service leaves it parked in
  maintenance. Moves start from the controller's own reading; calibration changes apply gradually (≤ 0.05 rad/s) while the
  servo runs; collision / following-error / overload supervision is blanked for 0.4 s after our own hand-overs (maintenance,
  reset, repair, lab reset / resync / fast-forward). Tests: `core/maintenance.test.ts` (UR + ABB, end after 0.5 / 2 / 10 s at
  1× / 3600× / 86 400×: running, no stop, no command jump).
- Starting age is capped so no healthy gearbox starts above 70 % of its projected life: B4 starts at 10 707 h (was 15 600 h;
  palletising 8 kg cartons gives its elbow ≈ 12 000 h by the catalogue formulas), A4 at 25 669 h (was 26 300 h); the
  others keep their ages (max life used 0.07–0.64).
- `CoreRobot.getSettings(): RobotSettings` (type exported from `src/sim/core`, not in the contract) returns the present
  lever settings — speed override, pause, payload actual/configured, cabinet cooling, and per joint cooling, lubrication,
  calibration offset, brake mode and non-zero damage rates. Lab copies now open with the source's last-cycle figures
  (cycle time and energy, load factors, gearbox life, last `CycleRecord`), so per-cycle results show at once.

## Layout changes (allowed fields only)

- Palletise cells (B1, B4): `plannedCycleS` 9 → **10 s** — lifting the 8 kg carton is elbow-torque limited (≈ 70 % of peak
  statically); loaded moves are planned at ≤ 80 % of peak so years of ageing never trip an overload; achieved 10.1 s.
- ABB cells: `approach` tilted **30° down** (`[0, −side·cos 30°, −sin 30°]`) — with the 0.645 m gun a level approach cannot
  reach the sill spots (wrist would have to fold to 0.5 m from axis 2); 20° is the minimum that reaches all spots, 30°
  keeps the wrist away from its singularity. The scene draws the gun along `approach`, so it follows automatically.

## For the operations engineer (observed with the real ops layer; please tune on your side)

1. `brake-drag` sev 70 (B1 J1): true damage 0.70–0.73, twin fit 0.65 (R² 0.99), friction-ratio signal steady at
   1.50–1.59 — but the finding reaches `failed` (indicator 0.09) within ≈ 25 sim h: the between-cycle "brake = friction
   ratio" scaling over-estimates. Expected stage: degrading/critical.
2. A dragging brake heats its motor (drag losses go into the housing): ops also opens `Base · Motor cooling` (watch,
   conf 0.59) on the same joint. Physically right; consider suppressing motor-cooling when a brake finding explains it.
   Same pattern: `motor-cooling` sev 90 (B3) also opens `Motor winding` (watch, 0.54); `gearbox-wear` opens `Tool accuracy`
   (watch); `loose-bolts` briefly opened a `Bearing` finding on J2 that closed again.
3. `balancer-loss`: in the spot-weld program the axis-2 **load factor falls** (0.70 → 0.54 at sev 60): the arm rests leaning
   back at the ready point, where the spring works against the gun's moment. Use the waveform fit (R² ≈ 1.0) rather than
   "axis-2 load growth" as the slow magnitude for the balancer.
4. `collision` default 40 N·s: trips the UR (C157); the ABB (1.3 t + 150 kg gun) trips only from ≈ 80 N·s → use ≥ 100 N·s
   on Line A.
5. `overload` (rated × 1.25 = 15.6 kg on the UR): the palletiser / tender elbow saturates → `overload` protective stops on
   J3 within seconds. ABB at 294 kg keeps running (axis-3 load factor 1.09 → `overload` warning).
6. `under-voltage` (ABB): 0.88 → warning only; 0.85 → reduced, speed ≈ 0.77; 0.82 → reduced ≈ 0.45–0.55; ≤ 0.80 → 34402
   stop. UR unaffected above 0.39 pu (as your table says).
7. `over-voltage` default 1.14: warnings only (ABB 34405 via mains > +10 %, UR C740A34-class); stops need ≥ 1.26 (ABB) /
   ≥ 1.15 (UR, 264.5 VAC).
8. `cold-start` default 4 °C: ABB `ambient_out_of_range` warning, higher friction, **no 50055 stop** at this duty; the twin
   is cold too, so the friction ratio stays ≈ 1.0 (no false part finding). ABB stops only below −5 °C; UR has no warning
   above 0 °C.
9. `bearing-defect` on heavy axes shows mostly as vibration (current residual ρ ≈ 0.01 at d 0.5 on ABB axis 3); your
   vibration trigger catches it (finding appears as `watch`).
10. `motor-cooling` on the ABB: a stop needs ≥ 90 % blockage at spot-weld duty (≈ 9 sim h); at the default 60 % the
    winding runs ≈ 20–30 K above the twin without stopping.
11. `payloadActualKg` is the true total, not an estimate (fine for your use).
12. Your `floor vibration is strongest near the press` test fails after the layout change (fake engine, distances).

## Known limits

- ABB inertias, gear ratios, motor/thermal/friction constants, all stop thresholds marked stand-in are ours; the ISO-cube
  power is a proxy cube (−16 % vs ABB's figure).
- Gear compliance and backlash are quasi-static (link angle vs encoder), not a second DOF; high-frequency ripple is
  compensated by an ideal inner loop (current shows it, motion does not) and vibration is an indicator computed from the
  fault amplitudes with fixed transfer gains.
- Mount rocking in the synthesis is quasi-static; its current signature is tiny by design.
- Encoder and cable faults are random (no deterministic current waveform): diagnosis must use the events and following
  error, as ops does.
- The controller's friction feed-forward uses the measured gear temperature; the twin uses its own healthy temperature.
- Programs use joint-space moves between IK points (short vertical approaches deviate a few mm from a straight line).
- Safari untested. Humidity has no effect.

## Contract change requests (none required)

- Tool geometry (TCP distance, masses) lives in two places (scene tools, `TOOLS` here); a `tool` block per cell in the
  layout would make it single-source.
- `payloadConfiguredKg` / `payloadActualKg` semantics ("total at full load") could be written into the contract comment.
