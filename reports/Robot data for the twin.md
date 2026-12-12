# Published data can ground both robot twins

Research date of all notes: 11 December 2026. Tags used: **maker document**, **catalogue** (parts-maker catalogue), **research paper**, **third party**, **assumption/estimate**. "Not published" and "not found" mean not found in this research, not "does not exist".

## 1. Bottom line

- **The two robots.** Light arm: Universal Robots **UR10e** (12.5 kg payload, 1.3 m reach). Heavy arm: **ABB IRB 6700-235/2.65** (235 kg, 2.65 m). ABB was picked because it is the only heavy arm whose full maker documents (170-page specification, 886-page manual with maintenance, expected life and repair steps) and free 3D files are open without a login ([ABB specification](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch), [ABB manual](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch), [3D files](https://github.com/ros-industrial/abb/tree/noetic-devel/abb_irb6700_support)).
- **MuJoCo in the browser: yes.** Google DeepMind ships an official browser build, the npm package `@mujoco/mujoco` (version 4.1.0, 1 December 2026, Apache-2.0 licence) ([npm page](https://www.npmjs.com/package/@mujoco/mujoco)). No speed test for robot arms is published; a third-party test of an earlier official build (3.15.0, run outside a browser) stepped a 27-joint humanoid in about 0.04 ms, so 6–20 arms should be easy, but this must be measured on the demo laptop, also in Safari ([benchmark](https://mujoco-wasm-forge.readthedocs.io/en/latest/bench.html)).
- **What makers publish.** Size, weights, joint speeds, power use, supply voltage, temperature limits, fault codes, maintenance checks and repair steps are maker-published for both robots. For the UR10e the maker also gives link masses and inertia (the numbers a physics engine needs) ([UR model files](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description)).
- **What makers do not publish.** Everything inside the joint: gear type and ratio, motor electrical data, brake data, encoder resolution, heat constants, and the exact voltage and temperature levels where the controller stops. These come from parts catalogues and research papers, so they are **stand-ins, not robot facts**.
- **Biggest gap 1: the ABB model has no mass or inertia data.** MuJoCo cannot compute joint forces for it without estimates. Ready model files with inertia exist for two similar heavy arms instead: KUKA KR 210 R2700-2 and FANUC R-2000iC/210F ([KUKA](https://github.com/kroshu/kuka_robot_descriptions), [FANUC](https://github.com/FANUC-CORPORATION/fanuc_description)). A decision is needed (see section 6).
- **Biggest gap 2: no measured "first sign to failure" timeline** exists for any robot gearbox, and only one factory measurement of signal size was found (a dragging brake: joint torque about +119 %, energy at least 2×) ([Applied Sciences 2020](https://www.mdpi.com/2076-3417/10/21/7883)). Wear curves in the demo will be our design.
- **Biggest gap 3: money for the heavy arm.** UR prices and spare parts are public. Heavy-arm prices, parts and repair hours are quote-only; only dealer listings exist.
- **Rough split.** Robot-level numbers: mostly maker-published. Joint-level physics: formulas fully sourced, values mostly catalogue stand-ins on assumed part sizes. Failure dynamics over time: mostly assumption.

## 2. The two robots

| | UR10e (light, collaborative) | ABB IRB 6700-235/2.65 (heavy, industrial) |
|---|---|---|
| Payload | 12.5 kg (10 kg on units before May 2021) | 235 kg (220 kg with LeanID cable pack) |
| Reach | 1300 mm | 2.65 m |
| Weight | 33.3 kg or 33.5 kg (UR documents disagree) | 1300 kg (2013 data sheet: 1250–1280 kg) |
| Max joint speed | 120 °/s base and shoulder; 180 °/s elbow and wrists | Axes 1–6: 100 / 90 / 90 / 170 / 120 / 190 °/s |
| Max joint torque | 330 / 330 / 150 / 54 / 54 / 54 Nm | Not published for axes 1–3. Wrist, from payload: 1,324 Nm (axes 4, 5), 650 Nm (axis 6) |
| Power use | About 350 W typical, 615 W maximum | 2.9 kW (IRC5 controller) or 2.8 kW (OmniCore) in the standard test at full speed; 0.16–0.24 kW standing, brakes on; 0.71–0.87 kW holding, brakes off |
| Supply voltage | One phase, 100–240 VAC (accepts 90–264); 48 V DC inside the arm | Three phases, 200–600 V (IRC5) or 380–480 V (OmniCore), tolerance +10 % / −15 %. Internal DC voltage not published (estimate 540–650 V) |
| Temperature limits | Room 0–50 °C, slower above 35 °C. Joint warning 80 °C, stop 85 °C (older code family) | Robot +5 to +50 °C, warm-up advised below 10 °C. IRC5 controller 0–45 °C. Motor limit not published |
| Humidity / protection | ≤ 90 % RH, no condensation; arm IP54, control box IP44 | Max 95 %; arm IP67 |
| Repeatability | ±0.05 mm | 0.05 mm (path repeatability 0.08 mm) |
| Expected life | Not published. The "35,000 hours" figure could not be confirmed | Gearboxes 40,000 h; cables 40,000 h (20,000 h in extreme use); overhaul about 40,000 h; oil change every 20,000 h |
| Live data | RTDE stream, up to 500 Hz: joint current, voltage, temperature, energy counters | Position, speed, torque readable; 250 Hz streaming is a paid option; no documented live motor temperature or energy signal |
| 3D / physics files | UR's own ROS2 description with masses and inertia (BSD-3-Clause); ready MuJoCo model in MuJoCo Menagerie (BSD-3-Clause) | ROS-Industrial `abb_irb6700_support`, one STL mesh per link (Apache-2.0); **no mass or inertia** |

Sources: [UR10e datasheet](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/), [UR10e user manual](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf), [UR error codes](https://www.universal-robots.com/manuals/EN/PDF/Shared/ErrorCodes/ErrorCodes.pdf), [RTDE guide](https://docs.universal-robots.com/tutorials/communication-protocol-tutorials/rtde-guide.html), [UR ROS2 description](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description), [Menagerie UR10e](https://github.com/google-deepmind/mujoco_menagerie/tree/main/universal_robots_ur10e) (all maker document except Menagerie, third party); [ABB specification](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch), [ABB manual](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch), [IRC5 specification](https://search.abb.com/library/Download.aspx?DocumentID=3HAC047400-001&LanguageCode=en&DocumentPartId=&Action=Launch) (maker document), [ABB 3D files](https://github.com/ros-industrial/abb/tree/noetic-devel/abb_irb6700_support) (third party). Full tables in appendix (a) and (b).

Surprising points:

- **The IRB 6700 is being phased out of sale.** ABB marked it "phased out from the product offer" in 2025, but re-issued its manual on 15 September 2026. The newer IRB 6710–6740 family has no free model files ([IRC5 specification](https://search.abb.com/library/Download.aspx?DocumentID=3HAC047400-001&LanguageCode=en&DocumentPartId=&Action=Launch), [ABB manual](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch)).
- **UR10e and UR12e are the same arm.** The 12.5 kg arm is sold as "UR10e" (older software) and "UR12e-1300" (new software). UR's model files for the two are byte-identical ([UR ROS2 description](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description)).
- **UR's own documents disagree**: weight 33.3 vs 33.5 kg; noise < 65 vs < 60 dB(A); elbow range ±360° vs ±160°; number of safety functions 23, 21 or 17. The drawing on the November 2026 UR10e datasheet seems to belong to another model; use the UR12e-1300 sheet ([UR10e user manual](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf)).
- **The ready MuJoCo UR10e model is not maker data.** Its masses differ from UR's, its wrist force limit is 56 Nm (UR: 54 Nm), and its own README says damping and motor inertia "have not been carefully tuned" ([Menagerie UR10e](https://github.com/google-deepmind/mujoco_menagerie/tree/main/universal_robots_ur10e)). Overwrite them with UR's numbers.
- **The research notes disagree on the heavy arm.** One note picks ABB for its documents. The MuJoCo note recommends KUKA or FANUC because their files include inertia. One note says no KUKA KR 210 R2700-2 package was found; the other found one ([KUKA](https://github.com/kroshu/kuka_robot_descriptions)).

## 3. How the physics will be computed

Each step feeds the next. "Torque" means turning force at a joint.

| Step | Formula idea (one line) | Where the numbers come from | Example number |
|---|---|---|---|
| 1. Motion + payload → torque at each joint | The physics engine works backwards from the planned motion to the torque needed (`mj_inverse`) | UR: masses and inertia from the maker file. ABB: only assembly weights from the manual; inertia is an **assumption** (from mesh shapes) | UR upper arm 13.051 kg ([UR ROS2](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description)); ABB lower arm 145 kg ([ABB manual](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch)) |
| 2. Add joint friction | Friction = fixed part + part that grows with speed; it falls as the joint warms | UR: research paper on four UR10e arms. ABB: nothing measured; gear catalogue chart (**assumption**) | UR base joint: about 11 Nm + 22 Nm per rad/s, so about 57.5 Nm at full speed, 17 % of the 330 Nm limit ([Gnad 2026](https://cris.unibo.it/retrieve/776fe535-461b-46b7-9113-7f7dc2128857/GnadEtAl_Access2026_Published.pdf)) |
| 3. Joint torque → motor torque | Divide by the gear ratio; add the motor's own inertia | UR ratio 101 (two research groups, from UR controller files; one paper says 100). ABB ratio not published | ABB estimates in the notes: 150–310 (one note), 75–200 (another) |
| 4. Motor torque → current | Current = torque ÷ torque constant | UR: research paper quoting UR controller files. ABB: ABB's own add-on motor of the same weight class as a stand-in (catalogue) | UR base motor 0.1197 Nm/A ([Gnad 2026](https://cris.unibo.it/retrieve/776fe535-461b-46b7-9113-7f7dc2128857/GnadEtAl_Access2026_Published.pdf)); ABB stand-in MU 400: 1.17 Nm/A ([ABB motor units](https://search.abb.com/library/Download.aspx?DocumentID=3HAC040147-001&LanguageCode=en&DocumentPartId=&Action=Launch)) |
| 5. Voltage | Voltage = resistance × current + speed × motor constant; the supply sets the ceiling | UR: 48 V bus (maker). Heavy arm: DC voltage ≈ 1.35 × mains (formula). Stop levels: not published by UR or ABB | 400 V mains → about 540 V DC. Generic drive stop levels: over 820 V, under 240 V ([Yaskawa drive manual](https://www.manualslib.com/manual/1290268/Yaskawa-Sgmjv.html?page=342), catalogue) |
| 6. Heat | Heat = resistance × current²; resistance grows 0.39 % per °C; a two-part model (winding, housing) gives temperature | UR heat constants: not published (**assumption**). Heavy arm: Siemens motor of the same class (catalogue) | UR joint: warning 80 °C, stop 85 °C ([UR error codes](https://www.universal-robots.com/manuals/EN/PDF/Shared/ErrorCodes/ErrorCodes.pdf)). Heavy motor stand-ins: winding limit 140 °C, time constant 50–70 min ([Siemens 1FK7](https://cache.industry.siemens.com/dl/files/106/28683106/att_110828/v1/PFK7S_1206_en.pdf), [ABB motor units](https://search.abb.com/library/Download.aspx?DocumentID=3HAC040147-001&LanguageCode=en&DocumentPartId=&Action=Launch)) |
| 7. Gearbox wear and life | Life = rated life × (rated torque ÷ average torque)³ × (rated speed ÷ average speed). Heavy gears use power 10/3 | Gear catalogues; the gear sizes inside both robots are **assumed** | Light gear: 7,000 h at rated load ([Harmonic Drive](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)). Heavy gear: 6,000 h at rated load ([Nabtesco RV-N](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf)). ABB itself states 40,000 h ([ABB manual](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch)) |
| 8. Bearings and grease | Bearing life = (load rating ÷ load)³; grease life halves about every 15 °C (derived from a catalogue chart) | Standard formula; catalogues | Heavy gear grease 20,000 h; cold gear: no-load torque × 1.7 per −10 °C ([Nabtesco RV-N](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf)) |
| 9. Remaining life | Add up the share of life used in each time step | Our modelling choice (**assumption**) | — |
| 10. Energy and cost | Power = base load + sum of joints (mechanical + heat loss; braking sends energy back) | Check against maker totals; price from official statistics | UR 350 W typical; ABB 2.9 kW. At Germany's EUR 0.2058/kWh the ABB test load costs about EUR 0.60 per hour (our arithmetic) ([Eurostat](https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Electricity_price_statistics)) |
| 11. Accuracy | Tool error = joint angle error × arm length; metal grows with heat | Geometry (derived); one research measurement | 1 arc-minute (1/60 degree) → 0.38 mm at 1.3 m, 0.77 mm at 2.65 m. Measured warm-up drift 0.17–0.21 mm over about 150 min on a small ABB arm ([Applied Sciences 2021](https://www.mdpi.com/2076-3417/11/22/10813)) |

MuJoCo also has built-in settings for dry friction, damping, motor inertia, gear play and force limits, and since April 2026 a motor model with resistance, heat and friction. No published MuJoCo example for predictive maintenance was found. All formulas with inputs are in appendix (c).

## 4. Scenario catalogue

Codes are real controller codes from maker documents (UR: error-code directory; ABB: IRC5 trouble-shooting manual, 2010 edition, older than this robot, so re-check on a real controller). "→" means warning first, then stop. Evidence tags: M = maker document, C = catalogue, R = research paper, RoT = rule of thumb, A = assumption. The full 23-row source table, with KUKA and FANUC codes, is in appendix (d).

| # | Scenario | Cause | How it develops | What the signals do | What the controller does | Correct procedure | Evidence |
|---|---|---|---|---|---|---|---|
| 1 | Gearbox wear, heavy arm | Load above rating, old oil, many tiny moves | Slow. ABB life 40,000 h. Time from first sign to failure: not published | Friction and motor current up; play in the gear grows (new: ≤ 1 arc-minute); noise; gear surface hotter (limit 60 °C) | ABB 50204 (motion supervision), 50055 (joint load too high), 34303 → 34316 (motor current) | Replace gearbox (crane job: axis-1 gearbox 92 kg, arm package 1100 kg), refill oil, leak test, recalibrate | M, C. Signal sizes: A |
| 2 | Gear wear, UR joint | Crash peaks, aged grease | Slow. Catalogue life 7,000–10,000 h at rated load | Friction, current and joint temperature up; position error grows | C153 / C159 (position deviates), C157 / C158 (collision detected), then C163 (more than 50 stops on one joint in 8 h: "the joint needs repair") | Replace the whole joint, verify, set zero, calibrate with a second robot | M, C. Gear size: A |
| 3 | Grease or oil problem | Heat, leak, wrong oil, overdue change | Lubricant life 20,000 h, shorter when hot | Gear temperature and friction up; oil visible at the motor | None directly; later heat or current codes | Fix seals, correct oil type and level; ABB oil change every 20,000 h. UR: no re-greasing, replace the joint | M, C |
| 4 | Bearing defect | Dirt, lost lubrication | Noise "shortly before failing" (ABB); hours not published | Scraping or clicking; path not consistent. The current pattern needs kHz sampling, faster than controllers export | None until current or supervision codes | ABB: replace the complete motor, recalibrate. UR: replace joint | M, R. Timing: A |
| 5 | Motor overheating (heavy duty, blocked cooling) | High average torque, clogged filter, dead fan | Minutes to hours (motor); hours to days (filter) | Joint, motor and cabinet temperatures up; current high | UR C261A4 (temperature too high; older code C62: warn 80 °C, stop 85 °C), C274A1 (fan not running), C742A1 → A2 (control box). ABB 20252 (motor temperature high), 34307 → 34306 → 34308 (drive) | Let it cool; add pauses or a fan; lower speed; replace fan, clean filters (UR: no compressed air) | M. Newer UR and ABB levels not published |
| 6 | Hot room | Summer, oven nearby | Hours | All temperatures shift up; UR slows above 35 °C | UR slows, then C261A4 / C742; ABB 34307 → 34306 → 34308 | Bring the room back in range (UR and ABB arm ≤ 50 °C, IRC5 ≤ 45 °C) | M |
| 7 | Cold start | Unheated hall | First 0.5–2.5 h | Friction and current up; tool drifts 0.15–0.2 mm until warm | ABB 50204 / 50055 at start; UR C261A5 (too cold), stops or lower performance | Warm-up program (ABB: advised below 10 °C) | M, C, R |
| 8 | Dragging brake | Brake magnets weakened by heat (above 80 °C), low brake voltage | Months, with no alarm | Joint torque about +119 %; energy at least 2×; motor hotter; accuracy unchanged | None until overload: ABB 34203 (motor current too high), 50055 | Replace the motor with brake; recalibrate | R (one car plant: 57 failures of joint 5 in 600+ robots over 15 years) |
| 9 | Brake no longer holds | Wear, oil on the brake | Found at the periodic brake test | Arm sags when motors switch off | ABB 37230 → 37231 (reduced speed), 37101 (brake failure). UR C350 (failed brake system), C284A22 → A21 (brake release count) | ABB: replace motor with brake. UR: replace joint | M |
| 10 | Position memory lost | Old backup battery | Warning less than 2 months ahead (ABB) | Nothing in the motion signals | ABB 38213 (battery low) → 38200 (backup lost); turn counters lost at next power-off | Replace battery (ABB: every 36 months); update turn counters | M |
| 11 | Encoder / position sensor fault | Sensor, cable, connector | Sudden or on-and-off | Position jumps; communication errors | UR C74 → C75 (joint encoder; "more than twice, replace joint"). ABB 38101, 38103 | Fix cable or board; UR: replace joint; ABB: replace motor; recalibrate | M |
| 12 | Accuracy drift | Warm-up; bent part after a crash | Warm-up: hours. Crash: sudden | Tool shifts 0.15–0.2 mm cold to warm (small ABB arm). After a crash: fixed offset, size not published | At impact: UR C157 / C158; ABB 50204 / 50056. No code for the drift itself | UR: check lids, bolts, joint screws; recalibrate (pass: mean error < 1 mm). ABB: update turn counters, recalibrate | R, M. Crash size: A |
| 13 | Wrong tool or calibration data | Tool changed; no calibration after repair | Constant | Errors about 1.4–1.5 mm before calibration, 0.06–0.07 mm after (mid-size arm) | None | Redefine the tool, recalibrate | R |
| 14 | Cable damage | Bending fatigue, rubbing | ABB cable life 40,000 h (20,000 h extreme use); on-and-off faults first | Odd, unrelated messages; current deviates in some poses; communication drops | ABB 34303 → 34316; UR C4 (communication lost) | Inspect cables and connectors; replace ABB harness or UR robot cable | M |
| 15 | Overload / wrong payload / collision | Tool changed without new payload setting; crash | Immediate | Unexplained torque; UR 48 V dips at peaks | UR C155 / C156 / C162 (payload), C153, C157; ABB 50055, 50056 (joint collision), 50204 | Set payload and centre of gravity; UR hold test; lower acceleration | M |
| 16 | Under-voltage | Weak supply, big motors starting nearby | Half a mains cycle to 1 minute | Internal voltage down; less torque and top speed (−15 % volts → −15 % top speed, derived) | ABB 34401 (warning) → 34402 (motors off). UR C740A33 (48 V below minimum), C192A25 (possible brownout) | Check mains (ABB +10 / −15 %; UR 90–264 VAC), fuses, connections | M. Stop levels: generic drive values (C) |
| 17 | Over-voltage | Hard braking with a faulty braking resistor; high mains | At each hard stop | Internal voltage up | ABB 34405 → 34400 → 34404 (critical). UR C740A34, C340A1 / A2 (energy surplus) | Check braking resistor and its cable; soften braking | M. Stop levels: C |
| 18 | Phase loss / power cut | Blown fuse, supply fault | Sudden; unequal phases heat slowly | Voltage ripple; motor heating (2 % unbalance → +8 % temperature rise) | ABB 34251 (mains phase missing), 34252 (mains missing); 20 s backup energy | Restore supply; check fuses; restart | M, RoT |
| 19 | Humidity / dust | Condensation; dust on cooling fins and filters | Slow | Controller temperature creeps up; no sourced humidity signal | Through the temperature codes of row 5 | Stay in limits (UR ≤ 90 % RH; ABB arm 95 %, IRC5 ≤ 85 %); clean filters; drying bags in the ABB cabinet | M (limits). Effect size: A |
| 20 | Floor vibration / loose bolts | Presses nearby, weak floor, missed bolt check | Slow | Heavy arm amplifies 10–20 Hz shaking; position error | UR C153 / C159; ABB none specific | Re-tighten bolts (UR base 20 Nm); floor stiffness ≥ 22 Hz (ABB), stand ≥ 45 Hz (UR) | M. Effect size: A |
| 21 | Slower cycle / rising energy, no fault | Heat, cold, wrong payload, growing friction | Days to months | Cycle time up; energy per cycle up (at least 2× on a dragging joint); more stops | UR slows above 35 °C; UR C163; ABB 37231 (reduced speed) | Track torque and energy at the same temperature and payload; fix the root cause | M, R |
| 22 | Balancing spring problem (heavy arm) | Spring fatigue | Slow; life 40,000 h or 4,000,000 cycles | Axis-2 current up when lifting; tapping noise | ABB none specific | Service kit or replace the device | M |
| 23 | Total failure | End stage of rows 1, 2, 4 or 8: joint seizes or drive stops | Sudden end of a slow process | Joint stops; current at its limit | ABB motors off / system failure state (10014). UR: joint "needs repair" | UR: swap the joint. ABB: swap motor or gearbox, recalibrate. Repair hours not published | M (end state). Timing: A |

Sources for this table: [UR error codes](https://www.universal-robots.com/manuals/EN/PDF/Shared/ErrorCodes/ErrorCodes.pdf), [UR service handbook](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf), [ABB trouble-shooting manual](https://library.e.abb.com/public/e6617595547fc6c2c1257cc5004451bd/Operating%20manual_Trouble%20shooting_3HAC020738-001_revK_en.pdf), [ABB manual](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch), [Harmonic Drive](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf), [Nabtesco RV-N](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf), [Applied Sciences 2020](https://www.mdpi.com/2076-3417/10/21/7883), [Applied Sciences 2021](https://www.mdpi.com/2076-3417/11/22/10813), [US DOE tip sheet](https://www.energy.gov/sites/prod/files/2014/04/f15/eliminate_voltage_unbalanced_motor_systemts7.pdf).

## 5. Money and factory context

| Item | Solid number | Source type |
|---|---|---|
| UR10e, new | EUR 35,736 list price ([web shop](https://unchainedrobotics.de/en/products/robot/cobot/universal-robots-ur10e-2), 2026); USD 45,000–60,000 reseller estimate | Third party |
| Heavy arm, new | No maker price. Dealer listings of unused stock: ABB IRB 6700-235/2.65 EUR 13,900–15,900 (built 2019); KUKA KR 210 R2700-2 EUR 23,275; FANUC R-2000iC/210F EUR 29,000 ([ABB listing](https://www.machineseeker.com/abb-roboter+6700+235%2F265/i-23325866); the others are in appendix (j)) | Third party |
| Complete cobot cell | USD 40,000–150,000; the arm is 40–50 % of it | Third party |
| UR spare parts (US dealer) | Joint: USD 8,850–9,119 (base/shoulder), 6,523–7,816 (elbow), 6,254–6,507 (wrist). Joint repair service 2,882. Control box 8,357–9,862. Teach pendant 3,465 ([dealer](https://automationdistribution.com/universal-robots-joint-size-4/)) | Third party |
| Heavy-arm parts | Aftermarket only: ABB servo motor USD 3,709; cable harness USD 1,990 | Third party |
| Service technician | USD 115–150 per hour, 8-hour minimum (one US integrator) ([rate sheet](https://goinfinitum.com/wp-content/uploads/2025/05/Infinitum-Service-labor-Rates-5-2025.pdf)) | Third party |
| Downtime per hour | Large car plant USD 2.3 million; consumer goods USD 36,000; smaller makers up to USD 150,000. Average 81 minutes to restart ([Siemens 2024](https://assets.new.siemens.com/siemens/assets/api/uuid:1b43afb5-2d07-47f7-9eb7-893fe7d0bc59/TCOD-2024_original.pdf)) | Third party survey |
| Electricity (industry) | US 8.51 c/kWh (2025), 9.14 c/kWh (Jan–Sep 2026) ([EIA](https://www.eia.gov/electricity/monthly/epm_table_grapher.php?t=epmt_5_3)); EU EUR 0.180/kWh; Germany EUR 0.2058/kWh (first half 2026) ([Eurostat](https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Electricity_price_statistics)) | Official statistics |
| Robot power | UR10e 350 W typical; ABB 2.9 kW in the standard full-speed test | Maker document |
| Lifetimes | ABB: gearboxes 40,000 h, overhaul about 40,000 h, design claim 400,000 h between failures. UR: no official figure | Maker document |
| Tax depreciation | Germany: 6 years for industrial robots ([official table](https://www.bundesfinanzministerium.de/Content/DE/Standardartikel/Themen/Steuern/Weitere_Steuerthemen/Betriebspruefung/AfA-Tabellen/AfA-Tabelle_Maschinenbau.pdf?__blob=publicationFile&v=3)). US: 7 years (MACRS) ([IRS](https://www.irs.gov/publications/p946)) | Official |
| Repair or replace | Only a generic "50 % rule" (replace when repair costs more than half of a new unit); nothing robot-specific | Rule of thumb |
| Factory context | Car body shops: about 150–330 robots, one car every 46–60 s. Cobot palletising: up to 13 cycles per minute | Maker / third party |

Could not be sourced:

- Maker list prices for ABB, KUKA or FANUC heavy arms; cost of a complete heavy cell.
- Heavy-arm gearbox, balancing device, maker motor and oil prices; overhaul price.
- Labour hours for any joint, motor or gearbox swap (UR or ABB); maker hourly rates; service contract prices; calibration service price.
- Repair time by failure type; a percentage split of total cost of ownership; energy as a share of total cost.
- Robot-specific repair-or-replace rules; used prices by operating hours.
- Typical plant temperature and humidity, voltage dips per year, floor vibration near presses.

## 6. What is not published — our assumptions list

**UR10e**

| Topic | Not published | Stand-in and source | Confidence |
|---|---|---|---|
| Gears | Type, size, ratio | Strain-wave gears (thin flexible-ring gears), ratio 101 (research, from UR controller files) or 100 (one paper). Sizes 32 / 25 / 17: UR's 330 / 150 / 54 Nm match the catalogue peak torque of these sizes ([Harmonic Drive](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)) | Ratio: high. Sizes: medium |
| Motors | Resistance, inductance, voltage constant | Torque constants 119.68 / 98.32 / 107.56 mNm/A (research, [Gnad 2026](https://cris.unibo.it/retrieve/776fe535-461b-46b7-9113-7f7dc2128857/GnadEtAl_Access2026_Published.pdf)). Resistance about 0.15 Ω for the elbow size only (derived from [Clochiatti 2024](https://air.uniud.it/retrieve/2a8573a5-4589-4c0e-92b9-14c940095023/electro-mechanical-modeling-and-identification-of-the-ur5-e-series-robot.pdf)) | Torque constant: medium. Rest: low |
| Heat | Heat constants; stop temperatures of the current product line | 80 / 85 °C from the older code family; generic small-motor time constants (catalogue) | Low to medium |
| Voltage | Stop levels on the 48 V bus | None in the notes; must be chosen | Low |
| Brake, encoder | Type, holding torque, release-count limit, resolution | None | Low |
| Friction | Maker value | Research: mean of four arms; arms differ by about ±50 %; falls roughly 1–2 % per °C (from smaller UR arms, estimate) | Medium |
| Life | Hours of service life; repair and calibration time | Catalogue gear life 7,000 h at rated load (35,000 h for half of units) | Low |
| Other | Continuous torque, acceleration limits, altitude limit, idle power | 90 W (lowest value in a general table) for idle | Low |

**ABB IRB 6700**

| Topic | Not published | Stand-in and source | Confidence |
|---|---|---|---|
| Masses | Link centre of mass and inertia | Estimate from the STL shapes plus published assembly weights, or use the KUKA / FANUC files as a stand-in arm | Low to medium |
| Gears | Type, ratio, torque of axes 1–3 | Cycloidal "RV" gears assumed from the oil types; ratio 150–310 or 75–200; Nabtesco RV-380N to 700N sizes assumed | Low |
| Motors, brakes | All electrical data, brake torque | ABB add-on motors MU 400 / MU 200 of the same weight ([ABB motor units](https://search.abb.com/library/Download.aspx?DocumentID=3HAC040147-001&LanguageCode=en&DocumentPartId=&Action=Launch)); Siemens 1FK7 ([catalogue](https://cache.industry.siemens.com/dl/files/106/28683106/att_110828/v1/PFK7S_1206_en.pdf)) | Low to medium |
| Voltage, heat | DC voltage; all stop levels | 540–650 V (formula); generic drive levels 820 V / 240 V | Medium / low |
| Friction | Any measured value | Gear catalogue no-load chart | Low |
| Codes | Current code list for the newer controller | 2010 IRC5 list (older than the robot) | Medium |
| Service | Labour hours; balancing spring data; live motor temperature | None | — |

**Both robots**

- Time from first sign to failure: none. A vendor page says 200–500 h with no source; treat as unverified.
- Early-stage signal sizes: only the one dragging-brake case. Offset after a crash: none.
- No public run-to-failure dataset for a UR10e or a heavy arm; open sets cover smaller UR arms with planted faults.
- No browser speed test of MuJoCo for robot arms; Safari not tested.

**Conflicts between sources**

- UR: weight 33.3 / 33.5 kg; noise 65 / 60 dB(A); elbow ±360° / ±160°; power 615 / 350 W vs a 90 / 250 / 500 W table; link masses sum to 29.1 kg vs "moving mass 26.1 kg".
- UR gear ratio 101 vs 100; current-to-torque factor 12.09 Nm/A (derived) vs 10.0 Nm/A (measured) on the base joint.
- ABB: weight 1300 vs 1250–1280 kg; power 2.9 vs 2.8 vs 2.85 kW; assembly weights add up to 1340 kg, not 1300 kg.
- Heavy arm choice: ABB (documents) vs KUKA / FANUC (inertia files).
- The ABB "new" dealer price (EUR 13,900–15,900) is surplus stock from 2019, not a list price.

**Flagged by the researchers for re-checking by eye**

- UR stand-load table (columns came out in the wrong order); UR payload curve (read from a graph).
- ABB oil amounts (read from a third-party copy); ABB maintenance and power tables (rebuilt from page layout).
- All gear-catalogue chart readings (about ±3 %, on some charts ±30 %).
- Items read only through an automatic summary: UR geometry article, UR joint torque article, UR code C510, two research papers.
- KUKA codes (page scans) and FANUC codes (field guides only).
- Licence terms of UR's CAD file; several cost items seen only as search snippets.

**What to check next**

1. Half-day test: load the UR10e in `@mujoco/mujoco` in Chrome and Safari on the demo laptop; time 20 arms.
2. Decide the heavy arm: ABB with estimated inertia, or KUKA / FANUC files with inertia. Open both repositories first.
3. Open UR's simulator files (`joint_sizeX.conf`) to confirm ratio 101 and the torque constants first-hand.
4. Re-read by eye the flagged tables above.
5. Log in to ABB's portal for the current code list and the oil manual; pull ABB's stopping-distance tables.
6. Write down every chosen stand-in (wear timeline, stop levels, heat constants) and show it as "assumption" in the dashboard.
7. Ask a service company for heavy-arm part prices and repair hours.

## 7. Data appendix

How to read this appendix:

- The tables below are copied from the research notes without changing any number. Each value keeps its unit, its source link and its tag.
- Tag key. The notes use a few more tag names than the five simple ones: **maker document** (also written "maker", "maker repository" for the maker's own GitHub files, "maker catalogue" for ABB and UR documents in the cookbook); **catalogue** ("maker catalogue" for parts makers such as Harmonic Drive, Nabtesco, Siemens, maxon); **research paper** (also "academic paper", "dataset"); **third party** ("community repository", "dealer listing", "third-party guide", "field guide", "survey", "official statistics", "standard", copies hosted on other sites); **assumption/estimate** (rows marked "derived", "estimate", "ASSUMED", "chart reading", "rule of thumb" or "inference").
- "(via summary)" means the researcher read the page through an automatic summariser; treat as medium confidence. "(3P)" means third party. "Not published" means not found in any public maker document opened in this research.
- Where a copied row says "see section N", it points to the research note's own section; the matching table is included in this appendix.

### (a) UR10e spec sheet

Conflicting maker values are kept on separate rows. "Derived" rows are arithmetic on cited values (assumption/estimate).

| Parameter | Value | Unit | Source |
|---|---|---|---|
| Rated payload (units from May 2021) | 12.5 | kg | [UR10e datasheet Nov 2026](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document] |
| Rated payload (older units) | 10 | kg | [UR10e User Manual SW 5.26](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document] |
| Reach | 1300 | mm | [UR10e datasheet](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document] |
| Degrees of freedom | 6 rotating joints | — | [UR10e datasheet](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document] |
| Pose repeatability (ISO 9283) | ±0.05 | mm | [UR10e datasheet](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document] |
| Maximum TCP speed | 4 | m/s | [UR10e datasheet](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document] |
| Weight including cable (value A) | 33.3 | kg | [UR10e datasheet Nov 2026](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document] |
| Weight including cable (value B) | 33.5 | kg | [Collective sheet Dec 2024](https://www.universal-robots.com/media/1829346/11_2023_collective_data-sheet.pdf) [maker document] |
| Moving mass, no base (UR12e page, via summary) | 26.1 | kg | [e-Series tech spec HTML SW 10.15](https://www.universal-robots.com/manuals/EN/HTML/SW10_15/Content/guide-inst_man_e-series/tech_spec_unified_robotArm_e-series.htm) [maker document] |
| Footprint | Ø190 | mm | [UR10e datasheet](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document] |
| Base bolt pattern | 4 × Ø8.4 on Ø170 | mm | [UR12e-1300 data sheet](https://www.universal-robots.com/manuals/EN/DataSheets/UR12e-1300_techsheet_pdf_online/UR12e-1300_techsheet_en.pdf) [maker document] |
| Base bolts / torque | 4 × M8 class 8.8 / 20 | Nm | [UR10e User Manual](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document] |
| Tool flange | EN ISO 9409-1-50-4-M6; M6 bolts 8 Nm | — | [UR10e User Manual](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document] |
| Mounting | Any orientation | — | [UR10e datasheet](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document] |
| Stand minimum resonance frequency | 45 | Hz | [UR10e User Manual](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document] |
| IP rating arm / pendant / control box | IP54 / IP54 / IP44 | — | [UR10e datasheet](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document] |
| Cleanroom class (ISO 14644-1), arm | 5 at ≤ 40%, 6 at 80% speed/payload | class | [Collective sheet Dec 2024](https://www.universal-robots.com/media/1829346/11_2023_collective_data-sheet.pdf) [maker document] |
| Noise, arm (value A) | < 65 | dB(A) | [UR10e datasheet Nov 2026](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document] |
| Noise, arm (value B) | < 60 | dB(A) | [UR10e User Manual SW 5.26](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document] |
| Noise, control box | < 50 | dB(A) | [UR10e User Manual](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document] |
| Materials | Aluminium, plastic (PC/ASA), steel | — | [UR10e datasheet](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document] |
| Robot cable, standard | 6 (options 1–12) | m | [UR10e User Manual](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document] |
| Teach pendant cable | 4.5 | m | [UR10e datasheet](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document] |
| Joint working range, base/shoulder/wrists | ±360 | ° | [UR10e datasheet](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document] |
| Joint working range, elbow (value A) | ±360 | ° | [UR10e datasheet](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document] |
| Joint working range, elbow (value B) | ±160 | ° | [UR10e User Manual SW 5.26](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document] |
| Max joint speed, base and shoulder | ±120 | °/s | [UR10e datasheet](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document] |
| Max joint speed, elbow and wrists 1–3 | ±180 | °/s | [UR10e datasheet](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document] |
| Joint size class J0…J5 | 4, 4, 3, 2, 2, 2 | — | [Max. joint torques article](https://www.universal-robots.com/articles/ur/robot-care-maintenance/max-joint-torques-cb3-and-e-series/) [maker document] |
| Max joint torque J0…J5 | 330, 330, 150, 54, 54, 54 | Nm | [joint_limits.yaml](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description/blob/rolling/config/ur10e/joint_limits.yaml) [maker repository] |
| Rated joint torque | not published | — | — |
| Joint acceleration limits | not published | — | [joint_limits.yaml](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description/blob/rolling/config/ur10e/joint_limits.yaml) [maker repository] |
| Gear type | strain-wave (harmonic) | — | [Madsen thesis 2020](https://openbooks.kb.dk/au/catalog/download/384/258/1331?inline=1) [research paper] |
| Gear ratio (all joints) | 101 (100 in one paper) | :1 | [Gnad et al. 2026](https://cris.unibo.it/retrieve/776fe535-461b-46b7-9113-7f7dc2128857/GnadEtAl_Access2026_Published.pdf); [Clochiatti et al. 2024](https://air.uniud.it/retrieve/2a8573a5-4589-4c0e-92b9-14c940095023/electro-mechanical-modeling-and-identification-of-the-ur5-e-series-robot.pdf) [research papers] |
| Motor type | three-phase PMSM | — | [Madsen thesis 2020](https://openbooks.kb.dk/au/catalog/download/384/258/1331?inline=1) [research paper] |
| Motor torque constant J1…J6 | 119.68, 119.68, 98.32, 107.56, 107.56, 107.56 | mNm/A | [Gnad et al. 2026, Table 5](https://cris.unibo.it/retrieve/776fe535-461b-46b7-9113-7f7dc2128857/GnadEtAl_Access2026_Published.pdf) [research paper] |
| Drive inertia at gearbox output J1…J6 | 6.020, 6.020, 1.915, 0.612, 0.612, 0.612 | kg·m² | [Gnad et al. 2026, Table 5](https://cris.unibo.it/retrieve/776fe535-461b-46b7-9113-7f7dc2128857/GnadEtAl_Access2026_Published.pdf) [research paper] |
| Rotor-side lumped inertia (derived = Θ_D/101²) | 5.90e-4, 5.90e-4, 1.88e-4, 6.00e-5, 6.00e-5, 6.00e-5 | kg·m² | derived from Gnad et al. 2026 |
| Joint-side drive gain (derived = k_m × 101) | 12.09, 12.09, 9.93, 10.86, 10.86, 10.86 | Nm/A | derived from Gnad et al. 2026 |
| Identified drive gain (10 kg UR10e) | 10.0, 10.70, 8.46, 9.0, 9.48, 10.12 | Nm/A | [Mamedov & Mikhel 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7805958/) [research paper] |
| Coulomb friction, mean of 4 robots J1…J6 | 10.96, 11.97, 8.88, 2.74, 2.66, 2.62 | Nm | [Gnad et al. 2026, Table 5](https://cris.unibo.it/retrieve/776fe535-461b-46b7-9113-7f7dc2128857/GnadEtAl_Access2026_Published.pdf) [research paper] |
| Viscous friction, mean of 4 robots J1…J6 | 22.24, 25.44, 7.76, 2.50, 2.69, 2.04 | Nm/(rad/s) | [Gnad et al. 2026, Table 5](https://cris.unibo.it/retrieve/776fe535-461b-46b7-9113-7f7dc2128857/GnadEtAl_Access2026_Published.pdf) [research paper] |
| Brake type | not published (friction clutch; solenoid and brake pin named in manuals/codes) | — | [Service Handbook](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker document] |
| Encoders | two absolute rotary encoders per joint (motor side and output side); resolution not published | — | [Madsen thesis 2020](https://openbooks.kb.dk/au/catalog/download/384/258/1331?inline=1) [research paper] |
| Joint module mass | not published | — | — |
| DH d1, a2, a3, d4, d5, d6 | 0.1807, −0.6127, −0.57155, 0.17415, 0.11985, 0.11655 | m | [default_kinematics.yaml](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description/blob/rolling/config/ur10e/default_kinematics.yaml) [maker repository]; [UR DH article](https://www.universal-robots.com/articles/ur/application-installation/dh-parameters-for-calculations-of-kinematics-and-dynamics/) [maker document] |
| DH alpha 1…6 | π/2, 0, 0, π/2, −π/2, 0 | rad | [UR DH article](https://www.universal-robots.com/articles/ur/application-installation/dh-parameters-for-calculations-of-kinematics-and-dynamics/) [maker document] |
| Link masses 1…6 | 7.369, 13.051, 3.989, 2.1, 1.98, 0.615 | kg | [physical_parameters.yaml](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description/blob/rolling/config/ur10e/physical_parameters.yaml) [maker repository] |
| Base link mass (flagged uncertain by UR) | 4.0 | kg | [physical_parameters.yaml](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description/blob/rolling/config/ur10e/physical_parameters.yaml) [maker repository] |
| Link CoM (DH frames) 1…6 | [0.021,0,0.027]; [0.38,0,0.158]; [0.24,0,0.068]; [0,0.007,0.018]; [0,0.007,0.018]; [0,0,−0.026] | m | [UR DH article](https://www.universal-robots.com/articles/ur/application-installation/dh-parameters-for-calculations-of-kinematics-and-dynamics/) [maker document] |
| Link inertia tensors | see section 3 table | kg·m² | [physical_parameters.yaml](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description/blob/rolling/config/ur10e/physical_parameters.yaml) [maker repository] |
| URDF joint damping / friction | 0 / 0 | — | [ur_macro.xacro](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description/blob/rolling/urdf/ur_macro.xacro) [maker repository] |
| Menagerie joint damping size4 / size3 / size2 | 10 / 5 / 2 | N·m·s/rad | [Menagerie ur10e.xml](https://github.com/google-deepmind/mujoco_menagerie/blob/main/universal_robots_ur10e/ur10e.xml) [third party] |
| Menagerie armature (all joints) | 0.1 | kg·m² | [Menagerie ur10e.xml](https://github.com/google-deepmind/mujoco_menagerie/blob/main/universal_robots_ur10e/ur10e.xml) [third party] |
| Menagerie actuator gains kp / kv | 5000 / 500 | N·m/rad, N·m·s/rad | [Menagerie ur10e.xml](https://github.com/google-deepmind/mujoco_menagerie/blob/main/universal_robots_ur10e/ur10e.xml) [third party] |
| F/T sensor force range / precision / accuracy | ±100.0 / ±5.0 / ±5.5 | N | [UR10e datasheet](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document] |
| F/T sensor torque range / precision / accuracy | ±10.0 / ±0.2 / ±0.5 | Nm | [UR10e datasheet](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document] |
| Mains input voltage (nameplate) | 100–240 | VAC | [UR10e datasheet](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document] |
| Mains input voltage (min–max) | 90–264 | VAC | [UR10e User Manual §6.7](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document] |
| Mains frequency | 47–440 | Hz | [UR10e User Manual §6.7](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document] |
| External mains fuse | 15–16 (90–200 V); 8–16 (200–264 V) | A | [UR10e User Manual §6.7](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document] |
| Stand-by power | < 1.5 | W | [UR10e User Manual §6.7](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document] |
| Nominal operating power (control-box table) min / typ / max | 90 / 250 / 500 | W | [UR10e User Manual §6.7](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document] |
| Maximum power (UR10e) | 615 | W | [UR10e datasheet Nov 2026](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document] |
| Typical power, moderate settings | 350 | W | [Collective sheet Dec 2024](https://www.universal-robots.com/media/1829346/11_2023_collective_data-sheet.pdf) [maker document] |
| Control box power supply output | 1500 | W | [Collective sheet Dec 2024](https://www.universal-robots.com/media/1829346/11_2023_collective_data-sheet.pdf) [maker document] |
| Internal robot bus voltage | 48 | V DC | [RTDE Guide](https://docs.universal-robots.com/tutorials/communication-protocol-tutorials/rtde-guide.html) [maker document] |
| SCCR | 200 | A | [UR10e User Manual](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document] |
| Control box I/O supply | 24 V (23–25), 2 A (3.5 A for 500 ms) | V, A | [UR10e User Manual](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document] |
| Tool I/O supply | 12 or 24 V; 2 A dual pin, 1 A single pin | V, A | [UR10e datasheet](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document] |
| Under/over-voltage trip thresholds | not published | — | — |
| Control loop / RTDE maximum rate | 500 | Hz | [RTDE Guide](https://docs.universal-robots.com/tutorials/communication-protocol-tutorials/rtde-guide.html) [maker document] |
| RTDE port | TCP 30004 | — | [RTDE Guide](https://docs.universal-robots.com/tutorials/communication-protocol-tutorials/rtde-guide.html) [maker document] |
| Operating ambient temperature | 0–50 (reduced performance above 35) | °C | [UR10e User Manual](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document] |
| Humidity | ≤ 90, non-condensing | % RH | [UR10e datasheet](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document] |
| Long-term storage | 10–30; 20–60 | °C; % RH | [UR10e User Manual §17.4](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document] |
| Pollution degree | 2 | — | [UR10e User Manual](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document] |
| Altitude limit | not published | — | — |
| Tested random vibration (CB3-era certificate) | 1.66 grms, 5–100 Hz, 3 × 1.5 h | — | [UR10e User Manual p. 239](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document] |
| Tested shock (CB3-era certificate) | 11 g, 11 ms, 3 × 18 shocks | — | [UR10e User Manual p. 239](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document] |
| Joint temperature warning (legacy C62A1) | 80 | °C | [Error Codes Directory 5.26](https://www.universal-robots.com/manuals/EN/PDF/Shared/ErrorCodes/ErrorCodes.pdf) [maker document] |
| Joint temperature shutdown (legacy C62A11) | 85 | °C | [Error Codes Directory 5.26](https://www.universal-robots.com/manuals/EN/PDF/Shared/ErrorCodes/ErrorCodes.pdf) [maker document] |
| Repeated-stop rule (C163) | > 50 protective stops on one joint within 8 | h | [Error Codes Directory 5.26](https://www.universal-robots.com/manuals/EN/PDF/Shared/ErrorCodes/ErrorCodes.pdf) [maker document] |
| Protective stop trigger | deviation or collision ratio ≥ 1.0 | — | [RTDE Guide](https://docs.universal-robots.com/tutorials/communication-protocol-tutorials/rtde-guide.html) [maker document] |
| Recovery mode limits | 30 °/s; 250 mm/s; 100 N; 10 kg·m/s; 80 W | — | [UR10e User Manual §15.3.1](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document] |
| Forced back-drive limit without power | ≤ 160 | ° per joint | [Service Handbook §5.2.1](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker document] |
| Inspection intervals | monthly / biannually / annually (see section 7) | — | [Service Handbook §4](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker document] |
| Joint screw torque, base to lower arm | 4.0 (hex 4 mm) | Nm | [Service Handbook §5.2.4](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker document] |
| Joint screw torque, wrists and tool | 3.0 regular / 2.0 countersunk (Torx TX20) | Nm | [Service Handbook §5.2.4](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker document] |
| Clamp connection torque | 5.0 ± 0.5 (gap 1.0–1.5 mm first) | Nm | [Service Handbook §5.2.8](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker document] |
| Blue lid screw torque | 0.4 | Nm | [Service Handbook §4.1.2](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker document] |
| Calibration acceptance, mean deviation | < 1 and < 2 | mm, mrad | [Kinematic Calibration User Manual](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/rck-og-PDF_combined_online/UR%20Calibration%20Manual%20Combined.pdf) [maker document] |
| Calibration acceptance, standard deviation | < 0.5 and < 1 | mm, mrad | [Kinematic Calibration User Manual](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/rck-og-PDF_combined_online/UR%20Calibration%20Manual%20Combined.pdf) [maker document] |
| Expected service life | not published | h | — |
| Joint replacement time | not published | — | — |
| Battery service life (controller) | 8–10 | years | [UR10e User Manual §17.4](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document] |
| Safety performance | PLd Cat. 3 (EN ISO 13849-1); PFH < 1.8E-07 per function | — | [UR10e User Manual p. 240](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document] |
| Control box size / weight | 460 × 449 × 254 / 12 | mm / kg | [UR10e datasheet](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document] |

#### Per-joint data published by UR

| Joint | Size class | Working range | Max speed | Max joint torque |
|---|---|---|---|---|
| Base (J0) | Size 4 | ±360° | ±120°/s | 330 Nm |
| Shoulder (J1) | Size 4 | ±360° | ±120°/s | 330 Nm |
| Elbow (J2) | Size 3 | ±360° (datasheet) / ±160° (user manual) | ±180°/s | 150 Nm |
| Wrist 1 (J3) | Size 2 | ±360° | ±180°/s | 54 Nm |
| Wrist 2 (J4) | Size 2 | ±360° | ±180°/s | 54 Nm |
| Wrist 3 (J5) | Size 2 | ±360° | ±180°/s | 54 Nm |

Sources: ranges and speeds from the [UR10e datasheet](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document]; size class and torque from UR's [joint_limits.yaml](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description/blob/rolling/config/ur10e/joint_limits.yaml) [maker repository]. The elbow range conflict (±360° datasheet, ±160° user manual, ±180° in the model file) is not resolved by UR.

#### Geometry (DH parameters) — maker document

| Joint | a [m] | d [m] | alpha [rad] |
|---|---|---|---|
| 1 | 0 | 0.1807 | π/2 |
| 2 | −0.6127 | 0 | 0 |
| 3 | −0.57155 | 0 | 0 |
| 4 | 0 | 0.17415 | π/2 |
| 5 | 0 | 0.11985 | −π/2 |
| 6 | 0 | 0.11655 | 0 |

Source: [UR DH article](https://www.universal-robots.com/articles/ur/application-installation/dh-parameters-for-calculations-of-kinematics-and-dynamics/) (via summary), cross-checked against [default_kinematics.yaml](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description/blob/rolling/config/ur10e/default_kinematics.yaml) [maker repository].

#### Link masses and centres of mass (DH link frames) — maker document

| Link | Mass [kg] | Centre of mass [m] (x, y, z) |
|---|---|---|
| 1 (shoulder) | 7.369 | [0.021, 0.000, 0.027] |
| 2 (upper arm) | 13.051 | [0.38, 0.000, 0.158] |
| 3 (forearm) | 3.989 | [0.24, 0.000, 0.068] |
| 4 (wrist 1) | 2.1 | [0.000, 0.007, 0.018] |
| 5 (wrist 2) | 1.98 | [0.000, 0.007, 0.018] |
| 6 (wrist 3) | 0.615 | [0, 0, −0.026] |

Source: same UR DH article (via summary; masses match the maker YAML exactly). Base link mass in the YAML is 4.0 kg with UR's own comment "This mass might be incorrect".

#### Link inertia tensors (kg·m²) — maker repository

| Link | ixx | ixy | ixz | iyy | iyz | izz |
|---|---|---|---|---|---|---|
| shoulder | 0.03408 | 0.00002 | −0.00425 | 0.03529 | 0.00008 | 0.02156 |
| upper_arm | 0.02814 | 0.00005 | −0.01561 | 0.77068 | 0.00002 | 0.76943 |
| forearm | 0.01014 | 0.00008 | 0.00916 | 0.30928 | 0.0 | 0.30646 |
| wrist_1 | 0.00296 | −0.00001 | 0.0 | 0.00222 | −0.00024 | 0.00258 |
| wrist_2 | 0.00296 | −0.00001 | 0.0 | 0.00222 | −0.00024 | 0.00258 |
| wrist_3 | 0.00040 | 0.0 | 0.0 | 0.00041 | 0.0 | 0.00034 |

Source: [physical_parameters.yaml](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description/blob/rolling/config/ur10e/physical_parameters.yaml) [maker repository]. Frames are defined by the `rotation` block of the same file.

- Centres of mass in URDF link frames (the file's comments give the mapping from the UR article): shoulder (0.021, −0.027, 0.0); upper_arm (−0.2327, 0.0, 0.158); forearm (−0.33155, 0.0, 0.068); wrist_1 (0.0, −0.018, 0.007); wrist_2 (0.0, 0.018, −0.007); wrist_3 (0.0, 0.0, −0.026) m. Inertial-frame rotations: shoulder roll π/2; wrist_1 roll π/2; wrist_2 roll −π/2; others 0 — [physical_parameters.yaml](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description/blob/rolling/config/ur10e/physical_parameters.yaml) [maker repository]
- URDF joint origins (nominal): shoulder z 0.1807; upper_arm roll 1.570796327; forearm x −0.6127; wrist_1 x −0.57155, z 0.17415; wrist_2 y −0.11985, roll 1.570796327; wrist_3 y 0.11655, roll 1.570796326589793, pitch π, yaw π; hash `calib_5119701370761913513` — [default_kinematics.yaml](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description/blob/rolling/config/ur10e/default_kinematics.yaml) [maker repository]

#### Joint drive and friction values identified on four UR10e arms — research paper ([Gnad et al. 2026, Table 5](https://cris.unibo.it/retrieve/776fe535-461b-46b7-9113-7f7dc2128857/GnadEtAl_Access2026_Published.pdf))

All values are referred to the gearbox output. Gear ratio 101 for all joints; drive inertia and torque constants were taken by the authors from UR controller config files. Warm-robot values.

| Quantity | J1 | J2 | J3 | J4 | J5 | J6 | Unit |
|---|---|---|---|---|---|---|---|
| Drive inertia Θ_D | 6.020 | 6.020 | 1.915 | 0.612 | 0.612 | 0.612 | kg·m² |
| Motor torque constant k_m | 119.68 | 119.68 | 98.32 | 107.56 | 107.56 | 107.56 | mNm/A |
| Viscous p_v, UR10e-1 | 10.05 | 22.53 | 6.52 | 2.92 | 4.70 | 1.26 | Nm/(rad/s) |
| Coulomb p_C, UR10e-1 | 10.21 | 14.66 | 6.87 | 2.90 | 2.56 | 2.53 | Nm |
| Viscous p_v, UR10e-2 | 12.07 | 20.83 | 4.51 | 1.76 | 1.28 | 1.66 | Nm/(rad/s) |
| Coulomb p_C, UR10e-2 | 8.93 | 13.49 | 11.68 | 2.13 | 2.32 | 2.29 | Nm |
| Viscous p_v, UR10e-3 | 30.75 | 16.84 | 14.77 | 3.21 | 3.21 | 2.89 | Nm/(rad/s) |
| Coulomb p_C, UR10e-3 | 13.25 | 12.26 | 9.29 | 2.55 | 2.59 | 2.42 | Nm |
| Viscous p_v, UR10e-4 | 36.12 | 41.56 | 5.23 | 2.10 | 1.57 | 2.34 | Nm/(rad/s) |
| Coulomb p_C, UR10e-4 | 11.45 | 7.49 | 7.67 | 3.40 | 3.17 | 3.22 | Nm |
| Viscous p_v, mean | 22.24 | 25.44 | 7.76 | 2.50 | 2.69 | 2.04 | Nm/(rad/s) |
| σ(p_v) | 13.13 | 11.01 | 4.75 | 0.68 | 1.59 | 0.72 | Nm/(rad/s) |
| Coulomb p_C, mean | 10.96 | 11.97 | 8.88 | 2.74 | 2.66 | 2.62 | Nm |
| σ(p_C) | 1.84 | 3.15 | 2.12 | 0.54 | 0.36 | 0.41 | Nm |

#### Independent UR10e identification (10 kg generation) — research paper ([Mamedov & Mikhel 2020, Table 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC7805958/))

K = joint torque per ampere, J = reflected rotor inertia, f_v viscous, f_c Coulomb, f_o offset. Unit labels for J and f_v are as printed in the paper.

| Joint | K [N·m·A⁻¹] | J [kg·m] | f_v [N·s] | f_c [N·m] | f_o [N·m] |
|---|---|---|---|---|---|
| 1 | 10.0 | 0 | 21.25 | 12.54 | 0.20 |
| 2 | 10.70 | 3.74 | 20.22 | 13.27 | −0.75 |
| 3 | 8.46 | 0 | 10.38 | 4.99 | 0.20 |
| 4 | 9.0 | 0.07 | 3.58 | 2.0 | 0.05 |
| 5 | 9.48 | 0.23 | 2.49 | 2.69 | −0.01 |
| 6 | 10.12 | 0.44 | 3.03 | 2.30 | 0.04 |

#### Motor-side values for UR5e joints (size 3 = same size class as the UR10e elbow) — research paper ([Clochiatti et al. 2024](https://air.uniud.it/retrieve/2a8573a5-4589-4c0e-92b9-14c940095023/electro-mechanical-modeling-and-identification-of-the-ur5-e-series-robot.pdf))

| Joint (size) | J_m [kg·m²] | J_r reducer [kg·m²] | k_v [Nm·s/rad] | T_c direct [Nm] | T_c reverse [Nm] | k_t [Nm/A] |
|---|---|---|---|---|---|---|
| 1 (size 3) | 6.6119×10⁻⁵ | 10.7×10⁻⁵ | 0.475×10⁻³ | 0.0938 | 0.071 | 0.1091 |
| 2 (size 3) | 4.6147×10⁻⁵ | 10.7×10⁻⁵ | 1.073×10⁻³ | 0.0973 | 0.113 | 0.1071 |
| 3 (size 3) | 7.9773×10⁻⁵ | 10.7×10⁻⁵ | 0.382×10⁻³ | 0.0750 | 0.083 | 0.1022 |
| 4 (size 1) | 1.2249×10⁻⁵ | 0.91×10⁻⁵ | 0.295×10⁻³ | 0.0206 | 0.008 | 0.0793 |
| 5 (size 1) | 1.1868×10⁻⁵ | 0.91×10⁻⁵ | 0.114×10⁻³ | 0.0201 | 0.001 | 0.0744 |
| 6 (size 1) | 1.1981×10⁻⁵ | 0.91×10⁻⁵ | 0.188×10⁻³ | 0.0276 | 0.005 | 0.0769 |

- Friction model: viscous + Coulomb smoothed by tanh(ω/ε), ε = 10⁻³, with different Coulomb torque depending on power-flow direction (motor→load "direct", load→motor "reverse"). Gear ratio assumed 100:1 (HFUS-2SH). Candidate equivalent motors from the Kollmorgen TBM2G catalogue (authors' matching, not confirmed): size 3 ≈ TBM2G-06826x, motor constant 0.27426 Nm/√W, rotor inertia 5.18×10⁻⁵ kg·m², peak continuous torque 1.54 Nm; k_t/k_b ≈ 0.89. Electrical power model per motor: W = τ_m²/k_m² + (k_b/k_t)·ω_m·τ_m. Trajectory efficiency ≈ 84%.

#### Temperature effect on UR friction — research paper

- Temperature effect: UR5 joint temperatures cold [25.2, 24.9, 22.2, 26.1, 22.4, 23.2] °C vs after 30 min warm-up [36.5, 34.6, 32.6, 37.9, 39.7, 40.1] °C; change in viscous coefficients UR5: −8.8%, −21.0%, −13.6%, −23.5%, −21.1%, −15.5% (joints 1–6); UR3: −10.6%, −11.6%, −19.5%, −26.4%, −25.5%, −23.9%. Viscous coefficients fall approximately linearly with temperature in the tested range. Wall mounting changes identifiable base parameters from 52 to 54.

#### Derived values and cautions from the UR research note (assumption/estimate)

- Derived (calculation, not published as such): rotor-side lumped inertia = Θ_D / 101² = 5.90×10⁻⁴ kg·m² (size 4), 1.88×10⁻⁴ kg·m² (size 3), 6.00×10⁻⁵ kg·m² (size 2). The size-3 figure agrees in magnitude with Clochiatti's independently identified UR5e size-3 motor (4.6–8.0×10⁻⁵) plus catalogue reducer inertia (1.07×10⁻⁴), total ≈1.5–1.9×10⁻⁴ kg·m².
- Derived (calculation): joint-side drive gain = k_m × 101 = 12.09 Nm/A (size 4), 9.93 Nm/A (size 3), 10.86 Nm/A (size 2). Independently identified UR10e drive gains of 10.0, 10.70, 8.46, 9.0, 9.48, 10.12 Nm/A (Mamedov & Mikhel 2020) are 7–17% lower, so the choice of source changes current-to-torque conversion noticeably.
- Derived (calculation): motor-side speed at joint maximum = 120°/s × 101 = 2020 rpm (size 4 joints); 180°/s × 101 = 3030 rpm (size 3 and size 2 joints).
- 101 vs 100: the 101 figure traces to UR's own controller configuration (two independent groups), the 100 figure to catalogue matching; 101 is the better-supported value.

### (b) ABB IRB 6700-235/2.65 spec sheet (and the short IRB 4600-60/2.05 sheet)

PS = Product specification 3HAC044265-001; PM = Product manual 3HAC044266-001. Page numbers are PDF pages of the revision live on 11 December 2026.

#### Spec sheet A — ABB IRB 6700-235/2.65

| Parameter | Value | Unit | Source |
|---|---|---|---|
| Rated payload | 235 (220 with LeanID) | kg | [PS p.14](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Reach | 2.65 | m | [PS p.14](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Robot mass | 1300 | kg | [PS p.24](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Footprint (robot base) | 1004 x 720 | mm | [data sheet](https://library.e.abb.com/public/a2698bc8d34a36a048257d4000330712/IRB_6700_EN.pdf) [maker document] |
| Base bolt pattern | 8 x M24 on Ø800 | mm | [PS p.31](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Mounting | floor, 0° | — | [PS p.24](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Pose repeatability RP | 0.05 | mm | [PS p.99](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Pose accuracy AP | 0.03 | mm | [PS p.99](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Path repeatability RT | 0.08 | mm | [PS p.99](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Path accuracy AT | 1.7 | mm | [PS p.99](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Pose stabilization time (within 0.5 mm) | 0.16 | s | [PS p.99](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Protection class | IP67 | — | [PS p.27](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Noise | < 71 | dB(A) | [PS p.27](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Axis 1 range / speed | ±170 (±220 option) / 100 | ° / °/s | [PS pp.89, 101](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Axis 2 range / speed | -65 to +85 / 90 | ° / °/s | [PS pp.89, 101](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Axis 3 range / speed | -180 to +70 / 90 | ° / °/s | [PS pp.89, 101](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Axis 4 range / speed | ±300 / 170 | ° / °/s | [PS pp.89, 101](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Axis 5 range / speed | ±130 / 120 | ° / °/s | [PS pp.89, 101](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Axis 6 range / speed | ±360 / 190 | ° / °/s | [PS pp.89, 101](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Link offsets d1 / a1 / a2 / a3 / d4 / d6 | 0.780 / 0.320 / 1.135 / 0.200 / 1.1825 / 0.200 | m | [xacro](https://raw.githubusercontent.com/ros-industrial/abb/noetic-devel/abb_irb6700_support/urdf/irb6700_235_265_macro.xacro) [community repository]; 780, 1135, 1182.5, 200 confirmed in [PS pp.28-29](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Max wrist torque axes 4-5 / axis 6 | 1,324 / 650 | Nm | [PS p.78](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Max load inertia axis 5 / axis 6 (full axis-5 range) | 250 / 185 | kg·m² | [PS p.73](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Extra load upper arm / frame | 50 / 250 | kg | [PS p.23](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Max TCP acceleration, controlled / e-stop | 22 / 41 | m/s² | [PS p.79](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Joint torque limits axes 1-3 | not published | Nm | — |
| Gearbox type and ratio, all axes | not published | — | — |
| Motor power, rated torque, current, voltage | not published (proxy: ABB MU 400: 26 Nm low-speed, 50 Nm max, 4,700 rpm, Kt 1.17 Nm/A, 68.4 A max) | — | [MU spec p.39](https://search.abb.com/library/Download.aspx?DocumentID=3HAC040147-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document], proxy = estimate |
| Motor masses axes 1-6 | 25 / 28 / 26 / 13 / 12 / 9 | kg | [PM pp.527-598](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Brake | 24 V DC holding brake per axis; torque not published | — | [PM pp.87, 522](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Position feedback | resolver + SMB with battery; model not published | — | [PM pp.107, 199](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Gearbox masses axes 1 / 2 / 3 | 92 / 83 / 56 | kg | [PM pp.625, 709, 785](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Gear oil axes 1, 2, 3, 6 | Kyodo Yushi TMO 150: ~3.5 / ~3.5 / ~2.5 / ~0.5 | l | [lubrication manual mirror](https://www.manualslib.com/manual/3604231/Abb-M98.html?page=70) [maker document via third party] |
| Gear oil axes 4, 5 | Mobilgear 600 XP 320: ~7.0 / ~3.5 | l | [lubrication manual mirror](https://www.manualslib.com/manual/3604231/Abb-M98.html?page=70) [maker document via third party] |
| Oil change interval, all gearboxes | 20,000 | h | [PM p.124](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Assembly masses: arm system / lower+upper arm / upper arm with wrist / lower arm / wrist / balancer / base+gearbox 1 | 1100 / 510 / 360 / 145 / 125 / 140 / 240 | kg | [PM pp.222-665](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Link centres of mass and inertias | not published | — | — |
| Controller | IRC5; OmniCore V250XT Type B / V400XT | — | [PM p.3](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch), [OmniCore V line spec](https://search.abb.com/library/Download.aspx?DocumentID=3HAC074671-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Supply voltage (IRC5) | 200-600, 3-phase, +10/-15 % | V | [IRC5 spec p.53](https://search.abb.com/library/Download.aspx?DocumentID=3HAC047400-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Supply voltage (OmniCore) | 380-480, 3-phase, +10/-15 % | V | [OmniCore V line spec p.21](https://search.abb.com/library/Download.aspx?DocumentID=3HAC074671-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Frequency | 48.5-61.8 (IRC5); 50/60 ±3 % (OmniCore) | Hz | [IRC5 spec p.53](https://search.abb.com/library/Download.aspx?DocumentID=3HAC047400-001&LanguageCode=en&DocumentPartId=&Action=Launch), [OmniCore V line spec p.21](https://search.abb.com/library/Download.aspx?DocumentID=3HAC074671-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Line fuse | 3x25 at 400-600 V; 3x35 at 200-220 V | A | [IRC5 manual p.75](https://search.abb.com/library/Download.aspx?DocumentID=3HAC047136-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Transformer / drive rating | 13 kVA (IRC5 transformer at 200/220/600 V); 13 kVA-650 V (OmniCore E8) | kVA | [IRC5 spec p.109](https://search.abb.com/library/Download.aspx?DocumentID=3HAC047400-001&LanguageCode=en&DocumentPartId=&Action=Launch), [OmniCore V line spec p.24](https://search.abb.com/library/Download.aspx?DocumentID=3HAC074671-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| DC bus voltage | not published for IRC5; "650V" drive label on OmniCore; estimate 540-650 from rectified 400-480 V | V | [OmniCore V line spec p.24](https://search.abb.com/library/Download.aspx?DocumentID=3HAC074671-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] + estimate |
| Power, ISO cube max velocity | 2.9 (IRC5) / 2.8 (OmniCore) | kW | [PS p.27](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch), [PS OmniCore p.24](https://search.abb.com/library/Download.aspx?DocumentID=3HAC080365-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Power, standstill brakes engaged | 0.16 (IRC5) / 0.24 (OmniCore) | kW | same |
| Power, standstill brakes released | 0.71 (IRC5) / 0.87 (OmniCore) | kW | same |
| Controller standby | 200/250 | W | [IRC5 spec p.55](https://search.abb.com/library/Download.aspx?DocumentID=3HAC047400-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Robot ambient operating | +5 to +50 | °C | [PS p.27](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Robot ambient storage | -25 to +55 (+70 < 24 h) | °C | [PS p.26](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Humidity | max 95 at constant temperature | % RH | [PS p.27](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Controller ambient | 0 to +45 (IRC5); +5 to +45 (OmniCore) | °C | [IRC5 spec p.53](https://search.abb.com/library/Download.aspx?DocumentID=3HAC047400-001&LanguageCode=en&DocumentPartId=&Action=Launch), [OmniCore V line spec p.20](https://search.abb.com/library/Download.aspx?DocumentID=3HAC074671-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Altitude | 2,000 max (OmniCore controller); robot not published | m | [OmniCore V line spec p.20](https://search.abb.com/library/Download.aspx?DocumentID=3HAC074671-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Controller vibration (IRC5, operation) | 0.15 | g | [IRC5 spec p.53](https://search.abb.com/library/Download.aspx?DocumentID=3HAC047400-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Foundation flatness | 0.3 | mm | [PS p.26](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Foundation min resonance | 22 | Hz | [PS p.26](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Foundation load, endurance: Fxy / Fz / Txy / Tz | ±7.4 / 14.6 ±4.5 / ±21.0 / ±5.0 | kN, kN, kNm, kNm | [PS pp.25-26](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Foundation load, e-stop: Fxy / Fz / Txy / Tz | ±19.8 / 14.6 ±15.7 / ±37.1 / ±11.4 | kN, kN, kNm, kNm | [PS pp.25-26](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Annual inspections | motor seal, balancer, harness, labels, dampers, mechanical stop | 12 months | [PM pp.123-124](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| SMB battery | 36 | months | [PM p.124](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Balancer bearing grease | 12,000 | h | [PM p.124](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Overhaul | 40,000 | h | [PM p.122](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Expected life: gearboxes / harness / balancer | 40,000 / 40,000 (20,000 extreme) / 40,000 | h | [PM p.125](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Calibration method | Axis Calibration (tool box 3HAC055412-001) | — | [PM p.819](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Live joint data | position, speed, torque, external torque via `GetJointData` | deg, deg/s, Nm | [RAPID reference p.237](https://search.abb.com/library/Download.aspx?DocumentID=3HAC050917-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Streaming rate | up to 250 (EGM option 689-1) | Hz | [EGM manual p.12](https://search.abb.com/library/Download.aspx?DocumentID=3HAC073319-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| RWS event delay classes | immediate / 200 ms / 5 s | — | [RWS guide](https://developercenter.robotstudio.com/api/rwsApi/) [maker document] |
| URDF / meshes | `abb_irb6700_support`, STL per link, Apache-2.0, no inertials | — | [package](https://github.com/ros-industrial/abb/tree/noetic-devel/abb_irb6700_support) [community repository] |

#### Per-axis table (IRB 6700-235/2.65)

| Axis | Working range | Max speed | Motor article no. (type A / type B) | Motor mass | Gearbox mass | Oil type | Oil amount (new gearbox) | Oil change | Max/rated torque, gear type, ratio, motor power/current/voltage, brake, resolver type |
|---|---|---|---|---|---|---|---|---|---|
| 1 | ±170° (option ±220°) | 100 °/s | 3HAC045060-001 / 3HAC055433-001 | 25 kg | 92 kg | Kyodo Yushi TMO 150 | ~3.5 l | every 20,000 h | not published |
| 2 | -65° / +85° | 90 °/s | 3HAC045061-001 / 3HAC055434-001 | 28 kg | 83 kg | Kyodo Yushi TMO 150 | ~3.5 l | every 20,000 h | not published |
| 3 | -180° / +70° | 90 °/s | 3HAC045063-001 / 3HAC055435-001 | 26 kg | 56 kg | Kyodo Yushi TMO 150 | ~2.5 l | every 20,000 h | not published |
| 4 | ±300° | 170 °/s | 3HAC045064-001 / 3HAC055436-001 | 13 kg | not published (inside upper arm) | Mobilgear 600 XP 320 / XMP 320 | ~7.0 l | every 20,000 h | not published |
| 5 | ±130° (±120° with LeanID) | 120 °/s | 3HAC045064-001 / 3HAC055436-001 | 12 kg | not published (inside wrist) | Mobilgear 600 XP 320 / XMP 320 | ~3.5 l | every 20,000 h | not published |
| 6 | ±360° default (max ±93.7 revolutions; ±220° with LeanID) | 190 °/s | 3HAC045066-001 / 3HAC055445-001 | 9 kg | not published | Kyodo Yushi TMO 150 | ~0.5 l | every 20,000 h | not published |

Sources for the table:
- Ranges: [PS p.89](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch); speeds: [PS p.101](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document].
- Motor article numbers (identification numbers from WebConfig, "can not be used for ordering spare parts"), type A vs type B (type B has an evacuation hole on the flange to show failure of the primary seal between gearbox and motor): [PM pp.859-860](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document].
- Motor masses: axis 1 25 kg [PM p.527](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch), axis 2 28 kg [PM p.542](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch), axis 3 26 kg [PM p.555](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch), axis 4 13 kg [PM p.567](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch), axis 5 12 kg [PM p.583](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch), axis 6 9 kg [PM p.598](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document].
- Gearbox masses: axis 1 92 kg [PM p.625](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch), axis 2 83 kg [PM p.709](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch), axis 3 56 kg [PM p.785](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document].
- Oil types and amounts: ABB "Technical reference manual - Lubrication in gearboxes" 3HAC042927-001 Rev AG (2023), section IRB 6700, oil article numbers 3HAC032140-001 (TMO 150) and 11712016-604 (Mobilgear); amounts are "indicative", level must be checked per the product manual; oils must not be mixed. Read through a third-party mirror with an automated page reader, because ABB's own copy now needs a login: [manualslib mirror p.70](https://www.manualslib.com/manual/3604231/Abb-M98.html?page=70) [maker document via third party]. Treat the axis 4/5/6 amounts as needing confirmation against a logged-in copy.
- Oil change interval 20,000 h (duty time counter) for all six gearboxes: [PM p.124](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document].
- Position sensing: resolvers on each motor, read by a serial measurement board (SMB) in the frame with a battery pack; revolution counters are lost if the battery is discharged. — [PM pp.107, 199, 821](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]. Resolver model: not published.
- Brakes: holding brake on every axis motor, released with 24 V DC (internal brake release unit, or external 24 VDC supply on connector R2.MPx during motor replacement). — [PM pp.87, 522, 527](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]. Brake torque: not published.
- Motor cooling: optional fan for axis 1 (fan IP54, "Fan failure stops the robot"); the spec also mentions fans for axis 2 and sometimes axis 3 for extreme usage. — [PS pp.18, 103](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]

#### Closest maker-published motor data (stand-in, not the robot's own motors) — catalogue

- ABB's Motor Unit MU 400 (sold as an additional-axis motor for the same controllers) has mass 27 kg, i.e. the same class as the 25-28 kg axis 1-3 motors. Published MU 400 data: nominal speed 4,700 rpm; low-speed torque 26 Nm; rms torque 20 Nm at 1,880 rpm; torque at nominal speed 10 Nm; max dynamic torque 50 Nm; torque constant 1.17 Nm/A (+5 %/-20 %); iMax 68.4 A; max average winding temperature 140 °C; rotor+brake inertia 49.3e-4 kg·m²; IP67; minimum suitable DC bus voltage 280/453 V; brake 24-60 Nm, 24 V DC ±10 %, < 34 W. MU 200 (10.3 kg, close to the 9-13 kg wrist motors): 7 Nm low-speed, 14 Nm max, 5,000 rpm, Kt 0.76 Nm/A, 30.5 A, brake 7.3-17 Nm. — [Product specification Motor Units and Gear Units 3HAC040147-001 p.39](https://search.abb.com/library/Download.aspx?DocumentID=3HAC040147-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]

#### Published masses (usable as link-mass limits) — maker document

| Assembly | Mass | Source |
|---|---|---|
| Complete robot | 1300 kg | [PM p.45](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Complete arm system (everything above the axis-1 gearbox: frame, balancing device, arms) | 1100 kg (1115 kg LeanID) | [PM p.222](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Axis-1 gearbox + base together | 240 kg | [PM p.665](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Axis-1 gearbox | 92 kg | [PM p.625](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Lower arm + upper arm together | 510 kg (525 kg LeanID) | [PM p.233](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Lower arm | 145 kg | [PM p.424](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Complete upper arm including wrist | 360 kg (375 kg LeanID) | [PM p.244](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Complete wrist | 125 kg | [PM p.367](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Balancing device (excluding cradle) | 140 kg | [PM p.401](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Axis-2 gearbox / axis-3 gearbox | 83 kg / 56 kg | [PM pp.709, 785](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Motors axes 1-6 | 25 / 28 / 26 / 13 / 12 / 9 kg | [PM pp.527-598](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Mechanical stop pin axis 1 | 5 kg | [PM p.518](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |

- Centres of mass and inertia tensors of links: not published.
- Balancing device: spring type ("a tapping sound, caused by the springs inside the cylinder"), mounted at the top rear of the frame, acting on the lower arm. Spring rate and preload: not published. — [PM pp.147-148](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]

#### Kinematic dimensions

- Maker dimension table for 235/2.65 (mm): axis-2 height above floor 780; lower arm E = 1135; upper arm G = 1182.5; wrist length A = 200 (350 with LeanID); other tabulated dimensions D = 2300, F = 1670, H = 209, J = 186; axis-1 turning radius front 532, back 633. — [PS pp.28-29](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- URDF joint origins (m), which reproduce the maker dimensions: joint_1 z = 0.78; joint_2 x = 0.32; joint_3 z = 1.135; joint_4 z = 0.2; joint_5 x = 1.1825; joint_6 x = 0.2; axes Z, Y, Y, X, Y, X. — [irb6700_235_265_macro.xacro](https://raw.githubusercontent.com/ros-industrial/abb/noetic-devel/abb_irb6700_support/urdf/irb6700_235_265_macro.xacro) [community repository]
- Tool flange: 11x M12 on the standard flange with H7 guide-pin hole (drawing). — [PS OmniCore p.84](https://search.abb.com/library/Download.aspx?DocumentID=3HAC080365-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]

#### Payload, wrist torque and inertia limits

- Load diagram for 235/2.65 assumes nominal payload inertia J0 = 15 kg·m² and 50 kg extra load on the upper arm; contours run from 245 kg close to the flange down to 120 kg at large offsets (Z up to about 0.8 m, L up to about 0.5 m). "Vertical wrist" (±10°): max load 280 kg at Zmax 0.327 m, Lmax 0.100 m. — [PS pp.48-50](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Extra loads: 50 kg on the upper arm (included in load diagrams) and 250 kg on the frame of axis 1. — [PS p.23](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Max wrist torque due to payload (235/2.65): axes 4 and 5 1,324 Nm; axis 6 650 Nm; valid at 225 kg ("for reference only"). — [PS p.78](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Max moment of inertia, full axis-5 movement (±130°): axis 5 Ja5 = Load x ((Z + 0.200)² + L²) + max(J0x, J0y) ≤ 250 kg·m²; axis 6 Ja6 = Load x L² + J0z ≤ 185 kg·m². With axis 5 limited (centre line down): ≤ 275 kg·m² and ≤ 250 kg·m². — [PS pp.73-76](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Stopping distances and times (category 0 and 1) for the IRB 6700 are tabulated in a separate open document. — [Product specification - Robot stopping distances 3HAC048645-001](https://search.abb.com/library/Download.aspx?DocumentID=3HAC048645-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] (values not extracted in this session)

#### Supply

| Item | IRC5 | OmniCore V line (V250XT Type B / V400XT) |
|---|---|---|
| Mains voltage | 200-600 V, 3-phase (wye/grounded-Y only; delta supply "voids warranty") | 380-480 VAC, 3-phase |
| Voltage tolerance | +10 %, -15 % | +10 %, -15 % |
| Frequency | 48.5 to 61.8 Hz | 50/60 Hz, ±3 % |
| Line fusing for IRB 6700 | 3x25 A at 400-600 V; 3x35 A at 200-220 V | 3x25 A (rated current = max current in ISO-cube rapid at 380 VAC) |
| Short-circuit rating | 10 kA UL/CSA, 6.5 kA IEC | per rating label; 5 kA for UL installations |
| Transformer / power rating | 13 kVA servo transformer (size 5) for the "IRB 4600, 660, 66XX" class at 200 V, 220 V and 600 V; none at 400-480 V | drive system label 13 kVA-650 V (E8) or 7.5 kVA-650 V (E9) |
| Earth-fault protection | external RCD class B, 300 mA | external RCD required |
| Controller standstill power | typical 200/250 W in MOTORS OFF or MOTORS ON with brakes engaged, customer I/O excluded | not stated |
| Backup at power loss | 20 s (maintenance-free energy bank) | not extracted |
| Cabinet protection | electronics IP54, cooling ducts IP33 | IP54 inner compartment, IP23 cooling channel |
| Size / weight | not extracted | 650 x 475 x 960 mm, 85 kg (V250XT B); 650 x 475 x 1,140 mm, 118 kg (V400XT) |
| Noise | not extracted | < 65 dB(A) motors on, < 60 dB(A) standby |

Sources: IRC5 — [IRC5 spec pp.53-55, 109](https://search.abb.com/library/Download.aspx?DocumentID=3HAC047400-001&LanguageCode=en&DocumentPartId=&Action=Launch), [IRC5 manual pp.75-76](https://search.abb.com/library/Download.aspx?DocumentID=3HAC047136-001&LanguageCode=en&DocumentPartId=&Action=Launch); OmniCore — [OmniCore V line spec pp.19-24](https://search.abb.com/library/Download.aspx?DocumentID=3HAC074671-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]. The 2013 robot data sheet summarises supply as "200-600 V, 50/60 Hz". — [data sheet](https://library.e.abb.com/public/a2698bc8d34a36a048257d4000330712/IRB_6700_EN.pdf) [maker document]

#### Energy figures published by the maker

| Condition | IRC5 | OmniCore | Source |
|---|---|---|---|
| ISO cube at max velocity | 2.9 kW | 2.8 kW | [PS p.27](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch), [PS OmniCore p.24](https://search.abb.com/library/Download.aspx?DocumentID=3HAC080365-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Calibration position, brakes engaged | 0.16 kW | 0.24 kW | same |
| Calibration position, brakes disengaged (motors holding) | 0.71 kW | 0.87 kW | same |
| Other variants, ISO cube (IRC5) | 205/2.80 2.6; 200/2.60 2.6; 175/3.05 2.8; 155/2.85 2.7; 150/3.20 2.7; 300/2.70 3.4; 245/3.00 3.2 kW | — | [PS p.27](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
- Per-cycle energy for a customer cycle is not tabulated; ABB points to RobotStudio. "Smoother movements bring reduced energy consumption." — [PS p.19](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- DC bus voltage: no explicit value for IRC5 in the documents opened. Published hints: OmniCore high-voltage drive system label "650V"; ABB motor units are specified for a "minimum suitable bus voltage in robot controller" of 280/453 V DC. — [OmniCore V line spec p.24](https://search.abb.com/library/Download.aspx?DocumentID=3HAC074671-001&LanguageCode=en&DocumentPartId=&Action=Launch), [MU spec p.39](https://search.abb.com/library/Download.aspx?DocumentID=3HAC040147-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]

#### Environment and foundation

- Robot operating ambient: +5 °C to +50 °C; below 10 °C a warm-up phase is recommended because of oil and grease viscosity; max 95 % humidity at constant temperature. — [PS p.27](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Robot storage: -25 °C to +55 °C, up to +70 °C for less than 24 h, max 95 % humidity. — [PS p.26](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- In high-speed press tending the max ambient is 40 °C. — [data sheet](https://library.e.abb.com/public/a2698bc8d34a36a048257d4000330712/IRB_6700_EN.pdf) [maker document]
- Not for explosive environments. — [PS p.23](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Altitude and vibration limits for the manipulator: not published. Cleanliness: standard and Foundry Plus 2 protection, IP67; clean-room standard ISO 14644-1 is listed only for robots with Clean Room protection. — [PS pp.11-12, 16](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Foundation: flatness 0.3 mm; minimum resonance frequency 22 Hz (the robot has resonances "in the region 10 – 20 Hz"). — [PS p.26](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Loads on foundation, floor mounted, 235/2.65 group — endurance (in operation) / max (emergency stop): Fxy ±7.4 kN / ±19.8 kN; Fz 14.6 ±4.5 kN / 14.6 ±15.7 kN; Txy ±21.0 kNm / ±37.1 kNm; Tz ±5.0 kNm / ±11.4 kNm ("extreme values that are rarely encountered ... never reach their maximum at the same time"). — [PS pp.25-26](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- IRC5 controller: operating 0 °C to +45 °C (+52 °C with option 708-2); storage -25 to +55 °C (+70 °C under 24 h); vibration max about 0.15 g operating, 0.9 g transport; bumps 5 g (11 ms); humidity per EN 60721-3-3 class 3K3 (≤ 85 % RH at 0-30 °C, ≤ 25 g/m³ above 30 °C). — [IRC5 spec p.53](https://search.abb.com/library/Download.aspx?DocumentID=3HAC047400-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- OmniCore V line: operating +5 to +45 °C; max altitude 2,000 m; storage -40 to +55 °C; shock/vibration per ETSI EN 300 019-2-3 class 3.5; same 3K3 humidity. — [OmniCore V line spec p.20](https://search.abb.com/library/Download.aspx?DocumentID=3HAC074671-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]

#### Estimates made in the research note (assumption/estimate)

- Gearbox type (estimate): axes 1, 2, 3 and 6 are filled with Kyodo Yushi TMO 150, an oil that the ABB lubrication manual groups apart from mineral gear oils, while axes 4 and 5 use Mobilgear 600 XP 320 mineral gear oil. This pattern is consistent with cycloidal (RV-type) reducers on axes 1-3 and 6 and conventional gear trains in the upper-arm/wrist for axes 4-5, but ABB does not state the gear type or supplier, so treat this as an estimate.
- Gear ratios (estimate method): with motor nominal speeds of roughly 4,700-5,000 rpm (MU proxy) and axis speeds of 90-190 °/s (15-32 rpm), total ratios would be in the order of 150-310:1. This is an order-of-magnitude estimate from proxy data, not a published value.
- Link masses can be bracketed from the published assembly masses: base + axis-1 gearbox 240 kg; frame/axis-1 structure with balancer and motors ≈ 1100 − 510 = 590 kg (of which balancer 140 kg); lower arm 145 kg; upper arm without wrist ≈ 360 − 125 = 235 kg; wrist 125 kg. Arm system 1100 kg + base/gearbox 240 kg gives 1340 kg against the stated 1300 kg, and lower arm 145 kg + upper arm 360 kg gives 505 kg against 510 kg, so the published figures are rounded handling weights, not exact link masses.
- Inertia tensors will have to come from the STL meshes with these masses (uniform-density approximation) or from identification; the URDF gives no help.

- DC bus (estimate): a 6-pulse rectifier on 400 V mains gives about 400 x 1.35 ≈ 540 V DC unloaded-average (peak 565 V); on 480 V about 650 V. The "650V" on the OmniCore drive label matches the top of the 380-480 V range, so 540-650 V is a reasonable working band for the twin. This is reasoning, not a published IRC5 value.
- The warning/error pairs (34401 then 34402; 34405 then 34400 then 34404; 34307, 34306, 34308) give a ready-made three-level severity model for supply and thermal faults in the twin, but ABB publishes no numeric thresholds.
- Average electrical power in production will sit between the 0.16-0.87 kW standstill figures and the 2.8-2.9 kW ISO-cube figure; the controller's own 200-250 W is included in none of the robot figures explicitly.

#### Spec sheet B — ABB IRB 4600-60/2.05 (medium second choice)

| Parameter | Value | Unit | Source |
|---|---|---|---|
| Rated payload | 60 | kg | [PS IRB 4600 p.15](https://search.abb.com/library/Download.aspx?DocumentID=3HAC032885-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Reach | 2.05 | m | [PS IRB 4600 p.15](https://search.abb.com/library/Download.aspx?DocumentID=3HAC032885-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Robot mass (lifting weight) | 465 | kg | [PM IRB 4600 p.62](https://search.abb.com/library/Download.aspx?DocumentID=3HAC033453-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Mounting | floor, suspended, tilted to 15° | — | [PS IRB 4600 p.21](https://search.abb.com/library/Download.aspx?DocumentID=3HAC032885-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Pose repeatability RP | 0.06 | mm | [PS IRB 4600 p.64](https://search.abb.com/library/Download.aspx?DocumentID=3HAC032885-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Pose accuracy AP | 0.02 | mm | [PS IRB 4600 p.64](https://search.abb.com/library/Download.aspx?DocumentID=3HAC032885-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Linear path repeatability RT / accuracy AT | 0.09 / 0.74 | mm | [PS IRB 4600 p.64](https://search.abb.com/library/Download.aspx?DocumentID=3HAC032885-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Protection class | IP67 | — | [PS IRB 4600 p.24](https://search.abb.com/library/Download.aspx?DocumentID=3HAC032885-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Noise | < 72 | dB(A) | [PS IRB 4600 p.15](https://search.abb.com/library/Download.aspx?DocumentID=3HAC032885-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Axis ranges 1-6 | ±180; +150/-90; +75/-180; ±400; +120/-125; ±400 | ° | [PS IRB 4600 p.62](https://search.abb.com/library/Download.aspx?DocumentID=3HAC032885-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Axis max speeds 1-6 | 175 / 175 / 175 / 250 / 250 / 360 | °/s | [PS IRB 4600 p.65](https://search.abb.com/library/Download.aspx?DocumentID=3HAC032885-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Link offsets d1 / a1 / a2 / a3 / d4 / d6 | 0.495 / 0.175 / 0.900 / 0.175 / 0.960 / 0.135 | m | [xacro](https://raw.githubusercontent.com/ros-industrial/abb/noetic-devel/abb_irb4600_support/urdf/irb4600_60_205_macro.xacro) [community repository] |
| Max wrist torque axes 4-5 / axis 6 | 200 / 105 | Nm | [PS IRB 4600 p.50](https://search.abb.com/library/Download.aspx?DocumentID=3HAC032885-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Power, ISO cube max velocity | 1.53 | kW | [PS IRB 4600 p.15](https://search.abb.com/library/Download.aspx?DocumentID=3HAC032885-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Power, standstill brakes engaged / released | 0.24 / 0.66 | kW | [PS IRB 4600 p.15](https://search.abb.com/library/Download.aspx?DocumentID=3HAC032885-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Ambient operating / storage | +5 to +45 / -25 to +55 | °C | [PS IRB 4600 pp.23-24](https://search.abb.com/library/Download.aspx?DocumentID=3HAC032885-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Foundation flatness / resonance | 0.5 / 22 | mm / Hz | [PS IRB 4600 p.23](https://search.abb.com/library/Download.aspx?DocumentID=3HAC032885-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Foundation load, endurance: Fxy / Fz / Txy / Tz | ±3940 / 4350 ±2460 / ±6850 / ±1610 | N, N, Nm, Nm | [PS IRB 4600 p.22](https://search.abb.com/library/Download.aspx?DocumentID=3HAC032885-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Foundation load, e-stop: Fxy / Fz / Txy / Tz | ±7790 / 4350 ±6360 / ±14090 / ±2960 | N, N, Nm, Nm | [PS IRB 4600 p.22](https://search.abb.com/library/Download.aspx?DocumentID=3HAC032885-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Oil change axes 1, 2, 3, 5-6 | 6,000 first, then 24,000 | h | [PM IRB 4600 pp.120-121](https://search.abb.com/library/Download.aspx?DocumentID=3HAC033453-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Oil change axis 4 | no change needed | — | [PM IRB 4600 p.121](https://search.abb.com/library/Download.aspx?DocumentID=3HAC033453-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Gear oil axes 1 / 2 / 3 | Kyodo Yushi TMO 150: ~2,060 / ~2,740 / ~850 | ml | [lubrication manual mirror p.46](https://www.manualslib.com/manual/3604231/Abb-M98.html?page=46) [maker document via third party] |
| Gear oil axis 4 / axes 5-6 | Optimol Optigear BM 100: ~3,000 / ~1,900 | ml | same, low confidence |
| Battery pack | 36 months or low alert | — | [PM IRB 4600 p.121](https://search.abb.com/library/Download.aspx?DocumentID=3HAC033453-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Overhaul / gearbox life | 40,000 / 40,000 | h | [PM IRB 4600 pp.121-122](https://search.abb.com/library/Download.aspx?DocumentID=3HAC033453-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Gear ratios, motor data, inertias | not published | — | — |
| URDF / meshes | `abb_irb4600_support`, DAE visual + STL collision, Apache-2.0, no inertials | — | [package](https://github.com/ros-industrial/abb/tree/noetic-devel/abb_irb4600_support) [community repository] |

### (c) Component physics cookbook

One row per simulated quantity. "Cobot" = UR10e-class joint with ASSUMED strain-wave gear sizes 32 / 25 / 17, ratio 100, 48 V bus. "Heavy" = IRB 6700-class joint with ASSUMED RV-380N to RV-700N gears and a 3–8 kW, 400 V-class servo motor. The formulas do not depend on these assumptions; only the values do.

| # | Quantity to compute | Formula | Inputs | Typical values — cobot joint | Typical values — heavy-robot joint | Source |
|---|---|---|---|---|---|---|
| 1 | Motor torque | `τm = J_m·ω̇_m + (τ_joint + τ_loss·sign ω)/N` | joint torque, ratio N, rotor+gear inertia | N = 100 (101 in one identification); J_m ≈ 1.2×10^-5 (Size 1) to 6–8×10^-5 kg·m² (Size 3) + gear 0.09–1.07×10^-4 | N ≈ 75–200; J ≈ 27–156×10^-4 kg·m² (1FK7), 7.5–49×10^-4 (ABB MU) | [Clochiatti 2024](https://doi.org/10.1017/S0263574724000833); [1FK7](https://cache.industry.siemens.com/dl/files/106/28683106/att_110828/v1/PFK7S_1206_en.pdf); [ABB-MU](https://search.abb.com/library/Download.aspx?DocumentID=3HAC040147-001&LanguageCode=en&Action=Launch) |
| 2 | Motor current | `I = τm / Kt` (Kt drops with temperature/tolerance: +5 % / −20 %) | τm, Kt | Kt ≈ 0.074–0.136 Nm/A; joint-side gain ≈ 8.5–10.7 N·m/A (UR10e) | Kt ≈ 0.76–1.17 Nm/A (ABB MU 200–400); 1.41–1.57 Nm/A (1FK7) | [Mamedov 2020](https://doi.org/10.3389/frobt.2020.571574); [Raviola 2021](https://www.mdpi.com/2218-6581/10/3/83); [ABB-MU](https://search.abb.com/library/Download.aspx?DocumentID=3HAC040147-001&LanguageCode=en&Action=Launch) |
| 3 | Motor voltage | `V = R·I + L·dI/dt + Ke·ω` (phase-phase RMS: `kE·n/1000` + drops) | I, ω, R, L, Ke | 48 V DC bus; R_eq ≈ (Kt/Km)² ≈ 0.15 Ω (Size 3, derived) | kE 90–100 V/1000 rpm; R_ph 0.074–0.4 Ω; L 1.9–6 mH | [Clochiatti 2024](https://doi.org/10.1017/S0263574724000833); [1FK7 §4.4](https://cache.industry.siemens.com/dl/files/106/28683106/att_110828/v1/PFK7S_1206_en.pdf) |
| 4 | Winding resistance vs temperature | `R(T) = R_ref·[1 + 0.0039·(T − T_ref)]` | winding temperature | +20 % at 75 °C vs 25 °C | +47 % at 140 °C vs 20 °C (derived) | [maxon-KI](https://www.maxongroup.com/medias/sys_master/root/8815460712478/DC-EC-Key-Information-14-EN-42-50.pdf); [Wikipedia](https://en.wikipedia.org/wiki/Electrical_resistivity_and_conductivity) |
| 5 | Copper loss | `P_Cu = R·I²` (3·R_ph·I_rms² for 3-phase) or `τm²/Km²` | I or τm, Km | Km ≈ 0.066 (Size 1), 0.274 Nm/√W (Size 3); ≈ 18–30 W at joint torque limit (derived) | ≈ 160–240 W at stall current (1FK7101, derived) | [Clochiatti 2024](https://doi.org/10.1017/S0263574724000833); [maxon-KI](https://www.maxongroup.com/medias/sys_master/root/8815460712478/DC-EC-Key-Information-14-EN-42-50.pdf) |
| 6 | Winding / housing temperature | two-node: `ΔT_w = (Rth1+Rth2)·P_J / (1 − αCu·(Rth1+Rth2)·R·I²)`; dynamic with τ_w, τ_h | losses, ambient, Rth, time constants | winding τ: seconds to 30 s; housing τ: 1–30 min; joint trips: warn 80 °C, stop 85 °C | Tth 50–70 min; Rth,total ≈ 0.4 K/W (estimate); limit 140 °C average winding | [maxon-KI](https://www.maxongroup.com/medias/sys_master/root/8815460712478/DC-EC-Key-Information-14-EN-42-50.pdf); [1FK7](https://cache.industry.siemens.com/dl/files/106/28683106/att_110828/v1/PFK7S_1206_en.pdf); [UR-UM](https://www.universal-robots.com/download/) |
| 7 | Insulation life | `L = L_ref·2^(−(T_w − T_ref)/10)`; class F 155 °C, H 180 °C | winding temperature history | — | maker operating limit 140 °C (class F) | [DOE tip sheet #7](https://www.energy.gov/sites/prod/files/2014/04/f15/eliminate_voltage_unbalanced_motor_systemts7.pdf); [Wikipedia](https://en.wikipedia.org/wiki/Insulation_system) |
| 8 | Torque derating (ambient, altitude) | multiply continuous torque by table factor | ambient °C, altitude m | UR: reduced performance above 35 °C ambient | 0.96 @45 °C, 0.92 @50 °C; 0.94 @2,000 m; ABB 0.97 @45 °C, 0.94 @52 °C | [1FK7 Table 2-3](https://cache.industry.siemens.com/dl/files/106/28683106/att_110828/v1/PFK7S_1206_en.pdf); [ABB-MU](https://search.abb.com/library/Download.aspx?DocumentID=3HAC040147-001&LanguageCode=en&Action=Launch) |
| 9 | DC bus voltage | `V_dc ≈ 1.35·V_LL` (derived from `3√3·V_pk,ph/π`) | line voltage | 48 V DC supply | 540 V (400 V), 648 V (480 V); mains +10 / −15 % | [Wikipedia Rectifier](https://en.wikipedia.org/wiki/Rectifier); [ABB-IRC5-PS](https://search.abb.com/library/Download.aspx?DocumentID=3HAC047400-001&LanguageCode=en&Action=Launch) |
| 10 | Over / under-voltage trip | compare V_dc with thresholds; chopper on below OV trip | V_dc | UR faults "robot voltage above/below threshold" (levels not published) | OV 820 V DC, UV 240 V (400 V class); OV 410 V, UV 120 V (200 V class); chopper 780 V | [Yaskawa Σ-V p.342](https://www.manualslib.com/manual/1290268/Yaskawa-Sgmjv.html?page=342), [p.343](https://www.manualslib.com/manual/1290268/Yaskawa-Sgmjv.html?page=343); [Schneider](https://www.se.com/us/en/faqs/FA365007) |
| 11 | Voltage-limited speed | `n_max ≈ 1000·U_mot/kE`; limit curve scales with U_mot; need `U_mot > kE·nN/1000` | V_dc, kE, I, R, L | proportional to bus voltage | ≈ 4,700 rpm at 425 V (1FK7101, derived); −15 % volts → −15 % speed ceiling | [1FK7 §4.2](https://cache.industry.siemens.com/dl/files/106/28683106/att_110828/v1/PFK7S_1206_en.pdf); [ABB-MU](https://search.abb.com/library/Download.aspx?DocumentID=3HAC040147-001&LanguageCode=en&Action=Launch) |
| 12 | Sag ride-through test | pass if sag above 50 % / 0.2 s, 70 % / 0.5 s, 80 % / 1 s (SEMI F47) | sag depth, duration | — | sag = 10–90 % of nominal for 0.5 cycle–1 min | [PG&E PQ Bulletin 3](https://PGE.com/assets/pge/docs/contact-us/report-an-issue/Power_Quality_Bulletin_Issue3.pdf); [Wikipedia](https://en.wikipedia.org/wiki/Voltage_sag) |
| 13 | Phase-unbalance heating | `ΔT_total = ΔT_bal·(1 + 2·U%²/100)`; `U% = 100·max dev/avg`; derate above 1 % | three line voltages | n/a (DC-fed joints) | 2 % → +8 % rise; current unbalance 6–10× voltage unbalance | [DOE tip sheet #7](https://www.energy.gov/sites/prod/files/2014/04/f15/eliminate_voltage_unbalanced_motor_systemts7.pdf) |
| 14 | Joint friction | `τ_f = f_c·sign(q̇) + f_v·q̇ (+ Stribeck)`; `f_v(T) = f_v,ref·[1 + α·(T − T_ref)]` | q̇, temperature, load | UR10e: f_c 12.5–13.3 / 5.0 / 2.0–2.7 N·m; f_v 20–21 / 10.4 / 2.5–3.6 N·m·s/rad (Size 4 / 3 / 2); viscous −17…−20 % after +11–14 °C | cold friction up to +70 % vs warm; use RV no-load chart: ≈ 230–490 Nm (RV-380N, 2.5–16.5 rpm, 30 °C) | [Mamedov 2020](https://doi.org/10.3389/frobt.2020.571574); [Raviola 2021](https://www.mdpi.com/2218-6581/10/3/83); [Hao 2021](https://www.mdpi.com/2218-6581/10/1/49); [RV-N p.34](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf) |
| 15 | Gear efficiency / loss | strain-wave `η = Ke(α)·ηR(n, T)`; RV: chart η(T_out, N_out); `P_loss = P_out·(1/η − 1)` | load ratio, speed, temperature | ηR ≈ 75 % (2,000 rpm, 20 °C), 81 % (40 °C), 45 % (−10 °C); Ke 0.93 at 58 % load | ≈ 91 % (RV-380N, 15 rpm, near rated), 73 % at 25 % load; start-up 80 % | [HD-CSG/CSF pp.46–47](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf); [RV-N pp.36–37](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf) |
| 16 | Cold running torque | chart of no-load torque vs temperature; exponential fit (derived) | case / ambient temperature | ≈ ×4–6 from +40 to −10 °C | ×1.7 per −10 °C: 1,200 → 2,100 → 3,600 Nm (RV-380N, +10 / 0 / −10 °C) | [HD-CSG/CSF p.45](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf); [RV-N p.35](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf) |
| 17 | Average torque / speed over duty cycle | strain-wave: cubic speed-time-weighted mean; RV: 10/3-power mean | per-phase T_i, n_i, t_i | exponent 3 | exponent 10/3 | [HD-CSG/CSF p.14](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf); [RV-N p.27](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf) |
| 18 | Gear life (hours) | strain-wave `Lh = Ln·(Tr/Tav)^3·(Nr/Nav)`; RV `Lh = K·(N0/Nm)·(T0/Tm)^(10/3)` | Tav, Nav | Ln = 7,000 h (L10), 35,000 h (L50); Tr = 137 / 67 / 24 Nm (size 32 / 25 / 17); Nr = 2,000 rpm | K = 6,000 h; N0 = 15 rpm; T0 = 3,724 / 4,900 / 7,000 Nm; robot-maker expectation 40,000 h | [HD-CSG/CSF p.12](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf); [RV-N p.9, p.28](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf); [ABB-6700-PM](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&Action=Launch) |
| 19 | Remaining life | `RUL = L·(1 − Σ Δt_i/L_i)` (linear damage sum — derived) | life at each operating window | — | — | derived from row 18 |
| 20 | Torque limit checks | accel ≤ repeated peak / TS1; e-stop ≤ momentary peak / TS2; never reach ratcheting (≈ 8–9× rated) or buckling (≈ 16–17×) | peak torques | 333 / 647 Nm (size 32 repeated / momentary); ratcheting 1,000 Nm; buckling 2,200 Nm | TS1 = 2.5·T0, TS2 = 5·T0 (9,310 / 18,620 Nm for RV-380N) | [HD-CSG/CSF Tables 039-1, 044](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf); [RV-N p.9](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf) |
| 21 | Allowed emergency-stop / collision events (gear) | strain-wave `N = 10^4/(2·(n/60)·t)`; RV `Cem = 775·(TS2/Tem)^(10/3)/(Z4·Nem/60·tem)` | event speed, duration, torque | e.g. 1,190 events (1,680 rpm input, 0.15 s) | Z4 = 46 (RV-380N), 52 (RV-500N / 700N); e.g. 30,729 for the RV-25N example | [HD-CSG/CSF p.13](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf); [RV-N p.29](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf) |
| 22 | Brake wear | count dynamic stops vs ≈ 2,000 allowed (3,000 rpm, external inertia ≤ 3× rotor); check `E = ½Jω²` ≤ max switched energy | speed at stop, inertia | UR brake data not published | 1,400–3,000 J per stop; holding torque 22–41 Nm (Siemens), 7.3–24 Nm min (ABB MU) | [1FK7 §6.3](https://cache.industry.siemens.com/dl/files/106/28683106/att_110828/v1/PFK7S_1206_en.pdf); [Beckhoff](https://infosys.beckhoff.com/content/1033/am8100/1333496971.html); [ABB-MU](https://search.abb.com/library/Download.aspx?DocumentID=3HAC040147-001&LanguageCode=en&Action=Launch) |
| 23 | Bearing life | `L10 = (C/P)^p` (10^6 rev), p = 3 ball / 10/3 roller; `Lnm = a1·a_ISO·L10` | load, speed, κ, e_C | a1: 1 (90 %), 0.64 (95 %), 0.25 (99 %); e_C 0.5–0.6 standard cleanliness, 0.1–0.3 normal contamination | motor bearings: L10h 20,000 h nominal, replace at ≈ 20,000 h / 5 years | [Wikipedia](https://en.wikipedia.org/wiki/Rolling-element_bearing); [JTEKT](https://www.jtekt.co.jp/products/bearing/en/support/bearing-knowledge/5-2000.html); [1FK7](https://cache.industry.siemens.com/dl/files/106/28683106/att_110828/v1/PFK7S_1206_en.pdf) |
| 24 | Vibration lines | bearings: `BPFO = (N/2)·S·(1 − Bd/Pd·cos α)`, `BPFI = (N/2)·S·(1 + Bd/Pd·cos α)`; strain-wave `2·n_in/60`; RV pin mesh `Z4·N_out/60` (derived) | speeds, geometry | 2× input rev (e.g. 66.7 Hz at 2,000 rpm) | 7.7 Hz at 10 rpm output (RV-380N) | [Tractian](https://tractian.com/en/glossary/bearing-fault-frequencies); [HD-CSG/CSF p.21](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf); [RV-N p.29](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf) |
| 25 | Grease life | strain-wave: revolutions LGTn(T) from graph, `LGT = LGTn·(Tr/Tav)^3`; halves per ≈ 15 °C (derived) | grease temperature, Tav | SK-1A: 2.3×10^9 rev @20 °C, 9×10^8 @40 °C, 1.4×10^8 @80 °C | 20,000 h standard; check earlier above 40 °C case; case ≤ 60 °C | [HD-CSG/CSF p.49](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf); [RV-N p.22](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf) |
| 26 | Wear indicators | iron ppm; lost motion growth; repeatability step near end of life; friction offset | wear fraction (row 19) | hysteresis 1 arcmin new; ratcheting accelerates wear | iron ≤ 600 ppm at stable wear, ≥ 1,000 ppm excessive; lost motion +30 % over accuracy life; repeat error 0.02 → 0.05 → 0.16 mm at end | [US 8,435,149](https://patents.google.com/patent/US8435149B2/en); [Liu 2025](https://www.mdpi.com/2075-4442/13/8/362); [Gao 2024](https://ojs30.sv-jme.eu/index.php/sv-jme/article/download/897/334/9893) |
| 27 | Elastic deflection | strain-wave piecewise `θ = T/K1`, `θ1 + (T−T1)/K2`, …; RV `θ = LM/2 + (T − T_3%)/K_t` | joint torque | size 32: K1/K2/K3 = 6.7/11/12 ×10^4 Nm/rad; size 25: 3.1/5.0/5.7 | RV-380N 948, RV-500N 1,620, RV-700N 2,600 Nm/arcmin | [HD-CSG/CSF Table 043-1](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf); [RV-N p.38](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf) |
| 28 | TCP error from joint error | `δx = J(q)·δq`; single joint `δx = r·δθ` (derived) | joint errors, pose | 1 arcmin → 0.38 mm at 1.3 m; repeatability ±0.05 mm | 1 arcmin → 0.77 mm at 2.65 m; lost motion ≤ 1 arcmin per RV | [UR-UM](https://www.universal-robots.com/download/); [RV-N p.9](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf) |
| 29 | Thermal drift | `ΔL = α·L·ΔT`; first-order warm-up with 1–2.5 h settling | link temperature | aluminium 23 µm/m/K | cast iron ≈ 10.8 µm/m/K; measured 0.17–0.21 mm drift, ≈ 150 min to settle (IRB 1200) | [Engineering ToolBox](https://www.engineeringtoolbox.com/linear-expansion-coefficients-d_95.html); [Vocetka 2021](https://www.mdpi.com/2076-3417/11/22/10813) |
| 30 | Cable life | torsion cycles vs guarantee; or operating hours | twist per metre, cycles | 5 million cycles at ±180 °/m guaranteed (igus); > 22 million tested | 40,000 h normal / 20,000 h extreme usage (ABB harness) | [igus test 3486](https://www.igus.ca/contentData/wpck/pdf/global/3486_CFROBOT8.045_LD.pdf); [ABB-6700-PM](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&Action=Launch) |
| 31 | Joint electrical power | `P = τm²/Km² + (kb/kt)·ω_m·τm` (negative = regeneration to DC bus) | τm, ω_m, Km | kt/kb ≈ 0.89; 48 V bus | bleeder resistor above ≈ 780 V bus (480 V class) | [Clochiatti 2024](https://doi.org/10.1017/S0263574724000833); [Schneider](https://www.se.com/us/en/faqs/FA365007) |
| 32 | Robot power / base load | `P_robot = P_base + Σ P_joint + P_brakes` | all joints | ≈ 350 W typical program, 615 W maximum average (UR10e) | 2.6–3.4 kW ISO cube at max speed; 0.62–1.06 kW standing, brakes released; 0.15–0.17 kW brakes engaged; controller 200/250 W | [UR-UM](https://www.universal-robots.com/download/); [ABB-6700-PS](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&Action=Launch); [ABB-IRC5-PS](https://search.abb.com/library/Download.aspx?DocumentID=3HAC047400-001&LanguageCode=en&Action=Launch) |

- Rows marked "derived" (9, 11, 16, 19, 24 RV line, 25 halving rule, 28) are arithmetic or modelling steps built on cited inputs and should be labelled as model assumptions in the product, not as maker data.
- The cobot and heavy-robot columns rest on ASSUMED component sizes (strain-wave 32/25/17 for UR10e; RV-380N…700N and 3–8 kW 400 V-class motors for the heavy arm). The formulas do not depend on that assumption; only the parameter values do.

Still missing for a fully sourced set: Values still missing for a fully sourced parameter set: UR Size 4 motor constants (Km, R, L, thermal resistances); heavy-robot motor R/L/thermal constants from the robot maker (Siemens 1FK7 used as a same-class proxy); identified friction for a 200 kg-class robot; encoder specifications; robot-maker emergency-stop counts for brakes; iron-content limits from a robot maker; IEC 60204-1 / EN 50160 / ITIC / NEMA MG-1 curve values from the standards themselves; Sumitomo Fine Cyclo data.

Short names in the Source column (HD-CSG/CSF, RV-N, 1FK7, ABB-MU, ABB-6700-PS, ABB-6700-PM, ABB-IRC5-PS, UR-UM, maxon-KI, Clochiatti 2024) are spelled out with their tags in appendix (i).

Reading notes: "chart reading" = value read by eye from a catalogue graph (about ±3 % of full scale on linear charts, about ±30 % on log charts). Kollmorgen motor numbers are second-hand (quoted from a research paper). The UR-UM link is UR's general download page; exact UR document links are in appendix (i).

#### Strain-wave gear catalogue data (light robot joint) — catalogue

**Rating table, ratio 100:1** (grease lubrication column for speeds). Standard series CSF has the same torque ratings class as SHF/HFUS units; CSG is the high-torque series. [maker catalogue] — [HD-CSG/CSF Tables 038-1, 038-2, 039-1](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)

| Model (ratio 100) | Rated torque @2000 rpm (Nm) | Repeated peak (Nm) | Limit for average torque (Nm) | Momentary peak (Nm) | Max input speed, grease (rpm) | Limit avg input speed, grease (rpm) | Wave-generator inertia (×10^-4 kg·m²) |
|---|---|---|---|---|---|---|---|
| CSF-17-100 | 24 | 54 | 39 | 108 | 7,300 | 3,500 | 0.079 |
| CSF-20-100 | 40 | 82 | 49 | 147 | 6,500 | 3,500 | 0.193 |
| CSF-25-100 | 67 | 157 | 108 | 284 | 5,600 | 3,500 | 0.413 |
| CSF-32-100 | 137 | 333 | 216 | 647 | 4,800 | 3,500 | 1.69 |
| CSF-40-100 | 265 | 568 | 372 | 1,080 | 4,000 | 3,000 | 4.50 |
| CSG-17-100 | 31 | 70 | 51 | 143 | 7,300 | 3,500 | 0.079 |
| CSG-20-100 | 52 | 107 | 64 | 191 | 6,500 | 3,500 | 0.193 |
| CSG-25-100 | 87 | 204 | 140 | 369 | 5,600 | 3,500 | 0.413 |
| CSG-32-100 | 178 | 433 | 281 | 841 | 4,800 | 3,500 | 1.69 |
| CSG-40-100 | 345 | 738 | 484 | 1,400 | 4,000 | 3,000 | 4.50 |

**Ratcheting and buckling torque (Nm), ratio 100** [maker catalogue] — [HD-CSG/CSF Tables 044-1 to 044-4](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)

| Size | 17 | 20 | 25 | 32 | 40 |
|---|---|---|---|---|---|
| Ratcheting CSF (Nm) | 160 | 260 | 500 | 1,000 | 2,100 |
| Ratcheting CSG (Nm) | 200 | 330 | 650 | 1,300 | 2,700 |
| Buckling CSF, all ratios (Nm) | 330 | 560 | 1,000 | 2,200 | 4,300 |
| Buckling CSG, all ratios (Nm) | 500 | 800 | 1,700 | 3,500 | 6,700 |

- Torsion is piecewise-linear with three spring constants: K1 for 0…T1, K2 for T1…T2, K3 above T2. Torsion angle: `θ = T/K1` (T ≤ T1); `θ = θ1 + (T − T1)/K2` (T1 < T ≤ T2); `θ = θ2 + (T − T2)/K3` (T > T2). For bidirectional load, total = 2·θ + hysteresis loss. Catalogue example CSF-25-100: 2.9 Nm → 9.4×10^-5 rad (0.33 arcmin); 39 Nm → 9.4×10^-4 rad (3.2 arcmin). Table values are reference values; "the minimum value is approximately 80 % of the displayed value". [maker catalogue] — [HD-CSG/CSF Engineering Data p.20; Table 043-1](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)

| Size (ratio ≥ 80) | T1 (Nm) | T2 (Nm) | K1 (×10^4 Nm/rad) | K2 (×10^4 Nm/rad) | K3 (×10^4 Nm/rad) | θ1 (arcmin) | θ2 (arcmin) |
|---|---|---|---|---|---|---|---|
| 17 | 3.9 | 12 | 1.0 | 1.4 | 1.6 | 1.3 | 3.3 |
| 20 | 7.0 | 25 | 1.6 | 2.5 | 2.9 | 1.5 | 3.9 |
| 25 | 14 | 48 | 3.1 | 5.0 | 5.7 | 1.5 | 3.8 |
| 32 | 29 | 108 | 6.7 | 11 | 12 | 1.5 | 4.0 |
| 40 | 54 | 196 | 13 | 20 | 23 | 1.4 | 3.8 |

- Efficiency depends on ratio, input speed, load torque, temperature and lubricant. Efficiency at rated torque, sizes 17–100, ratio 80/100 (Graph 047-6, σ ≈ 3 %), chart reading:

| Ambient temperature | 500 rpm | 1,000 rpm | 2,000 rpm | 3,500 rpm |
|---|---|---|---|---|
| −10 °C | ≈ 65 % | ≈ 54 % | ≈ 45 % | ≈ 35 % |
| 0 °C | ≈ 74 % | ≈ 67 % | ≈ 59 % | ≈ 51 % |
| +20 °C | ≈ 83 % | ≈ 79 % | ≈ 75 % | ≈ 70 % |
| +40 °C | ≈ 86 % | ≈ 84 % | ≈ 81 % | ≈ 79 % |

#### RV (cycloidal) gear catalogue data (heavy robot joint) — catalogue

**Rating table (RV-N)** [maker catalogue] — [RV-N p.9](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf)

| Model | T0 rated torque (Nm) | N0 (rpm) | K (h) | TS1 allowable accel/decel torque (Nm) | TS2 momentary max torque (Nm) | NS0 allowable output speed, 100 % duty (rpm) | NS1, 40 % duty (rpm) | Backlash (arcmin) | Lost motion (arcmin) | Angular transmission error max (arcsec) | Start-up efficiency typ. (%) | Weight (kg) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| RV-100N | 1,000 | 15 | 6,000 | 2,500 | 5,000 | 35 | 83 | 1.0 | 1.0 | 50 | 80 | 13.0 |
| RV-125N | 1,225 | 15 | 6,000 | 3,062 | 6,125 | 35 | 79 | 1.0 | 1.0 | 50 | 80 | 13.9 |
| RV-160N | 1,600 | 15 | 6,000 | 4,000 | 8,000 | 19 | 48 | 1.0 | 1.0 | 50 | 80 | 22.1 |
| RV-380N | 3,724 | 15 | 6,000 | 9,310 | 18,620 | 11.5 | 27 | 1.0 | 1.0 | 50 | 80 | 44 |
| RV-500N | 4,900 | 15 | 6,000 | 12,250 | 24,500 | 11 | 25 | 1.0 | 1.0 | 50 | 80 | 57.2 |
| RV-700N | 7,000 | 15 | 6,000 | 17,500 | 35,000 | 7.5 | 19 | 1.0 | 1.0 | 50 | 80 | 102 |

- Torsion angle (single direction): for load ≤ 3 % of T0, `θ = (T / T_3%) · (lost motion / 2)`; above 3 %, `θ = lost motion/2 + (T − T_3%) / K_t`. Example RV-160N: 30 Nm → ≤ 0.31 arcmin; 1,300 Nm → 0.5 + (1300 − 48)/490 = 3.06 arcmin. [maker catalogue] — [RV-N p.38](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf)

| Model | Torsional rigidity, central value (Nm/arcmin) | Lost-motion measuring torque ±3 % T0 (Nm) | Moment rigidity, central value (Nm/arcmin) |
|---|---|---|---|
| RV-100N | 312 | ±30.0 | 1,400 |
| RV-125N | 334 | ±36.8 | 1,600 |
| RV-160N | 490 | ±48.0 | 2,050 |
| RV-380N | 948 | ±112 | 5,200 |
| RV-500N | 1,620 | ±147 | 6,850 |
| RV-700N | 2,600 | ±210 | 9,000 |

- Efficiency charts (case temperature 30 °C, VIGOGREASE RE0), chart reading:

| Model | Output speed | 25 % of chart torque | 50 % | 75 % | 100 % (≈ rated) |
|---|---|---|---|---|---|
| RV-380N (axis 0–4,000 Nm) | 5 rpm | ≈ 80 % | ≈ 89 % | ≈ 92 % | ≈ 93 % |
| RV-380N | 15 rpm | ≈ 73 % | ≈ 85 % | ≈ 89 % | ≈ 91 % |
| RV-380N | 25 rpm | ≈ 66 % | ≈ 80 % | ≈ 84 % | ≈ 87 % |
| RV-500N (axis 0–6,000 Nm) | 5 rpm | ≈ 70 % | ≈ 80 % | ≈ 86 % | ≈ 89 % |
| RV-500N | 15 rpm | ≈ 58 % | ≈ 70 % | ≈ 77 % | ≈ 82 % |
| RV-500N | 25 rpm | ≈ 46 % | ≈ 61 % | ≈ 70 % | ≈ 76 % |

#### Servo motor catalogue data (heavy robot stand-ins) — catalogue

- Derating vs ambient and altitude (Siemens 1FK7, torque/power factor per EN 60034-6):

| Altitude (m) | < 30 °C | 30–40 °C | 45 °C | 50 °C | 55 °C | 60 °C |
|---|---|---|---|---|---|---|
| 1,000 | 1.07 | 1.00 | 0.96 | 0.92 | 0.87 | 0.82 |
| 1,500 | 1.04 | 0.97 | 0.93 | 0.89 | 0.84 | 0.79 |
| 2,000 | 1.00 | 0.94 | 0.90 | 0.86 | 0.82 | 0.77 |
| 2,500 | 0.96 | 0.90 | 0.86 | 0.83 | 0.78 | 0.74 |
| 3,000 | 0.92 | 0.86 | 0.82 | 0.79 | 0.75 | 0.70 |
| 3,500 | 0.88 | 0.82 | 0.79 | 0.75 | 0.71 | 0.67 |
| 4,000 | 0.82 | 0.77 | 0.74 | 0.71 | 0.67 | 0.63 |

- ABB motor units (ABB's own servo motors for external axes, IRC5 drives) [maker catalogue] — [ABB-MU §2.1.3](https://search.abb.com/library/Download.aspx?DocumentID=3HAC040147-001&LanguageCode=en&Action=Launch):

| Parameter | MU 100 | MU 200 | MU 250 | MU 300 | MU 400 |
|---|---|---|---|---|---|
| Nominal speed Nnom (rpm) | 3,300 | 5,000 | 4,750 | 5,000 | 4,700 |
| Speed at rms torque Nrms (rpm) | 1,650 | 2,000 | 1,800 | 2,000 | 1,880 |
| Low-speed torque T0, 0–10 rpm (Nm) | 1.5 | 7 | 13 | 17 | 26 |
| Torque at rms speed Trms (Nm) | 1.4 | 6.4 | 12 | 12.5 | 20 |
| Torque at nominal speed Tnom (Nm) | 1.0 | 1.0 | 2 | 2.6 | 10 |
| Max dynamic torque Tacc (Nm) | 4.3 | 14 | 28 | 35 | 50 |
| Kt (Nm/A) | 0.453 | 0.76 | 1.11 | 0.967 | 1.17 |
| iMax (A) | 11 | 30.5 | 39.3 | 58 | 68.4 |
| Max average winding temperature (°C) | 140 | 140 | 140 | 140 | 140 |
| Total inertia (×10^-4 kg·m²) | 0.8 | 7.5 | 10.74 | 16.6 | 49.3 |
| Mass (kg) | 4.4 | 10.3 | 13.2 | 15 | 27 |
| Minimum suitable DC bus voltage (V DC) | 280/453 | 280/453 | 280/453 | 280/453 | 280/453 |

- Siemens 1FK7 Compact, 3,000 rpm windings on 3 AC 400/480 V drives [maker catalogue] — [1FK7 manual §7.2, Figs. 7-15, 7-18, 7-21](https://cache.industry.siemens.com/dl/files/106/28683106/att_110828/v1/PFK7S_1206_en.pdf):

| Parameter | 1FK7083-5AF71 | 1FK7101-5AF71 | 1FK7105-5AF71 |
|---|---|---|---|
| Rated speed (rpm) / poles | 3,000 / 8 | 3,000 / 8 | 3,000 / 8 |
| Rated torque MN, 100 K (Nm) / rated current (A) | 10.5 / 7.4 | 15.5 / 11.8 | 26 / 18 |
| Static torque M0, 60 K / 100 K (Nm) | 13.3 / 16 | 22.4 / 27 | 40 / 48 |
| Stall current I0, 60 K / 100 K (A) | 8.6 / 10.4 | 15.7 / 19 | 25 / 31 |
| Optimum power (kW) | 3.3 | 4.87 | 8.17 |
| Max torque (Nm) / max current (A) | 50 / 37 | 80 / 63 | 150 / 109 |
| kT (Nm/A) | 1.52 | 1.41 | 1.57 |
| kE (V per 1,000 rpm, phase-phase RMS) | 97 | 90 | 100 |
| Phase resistance at 20 °C (Ω) | 0.4 | 0.15 | 0.074 |
| Cyclic inductance (mH) | 6.0 | 3.0 | 1.9 |
| Electrical time constant (ms) | 15 | 20 | 26 |
| Mechanical time constant (ms) | 1.41 | 1.80 | 1.4 |
| Thermal time constant (min) | 50 | 60 | 70 |
| Rotor inertia without / with brake (×10^-4 kg·m²) | 27.3 / 35.9 | 79.9 / 92.3 | 156 / 169 |
| Mass without / with brake (kg) | 14 / 16.5 | 21 / 24 | 39.1 / 41.5 |

#### Identified UR10e joint friction used in the cookbook — research paper

- Model used for UR10e identification: linear-in-parameters Coulomb + viscous + offset, `τ_f = f_c·sign(q̇) + f_v·q̇ + f_o`; a Stribeck-type nonlinear model can be fitted afterwards if needed. Identified UR10e joint-side values:

| Joint | Drive gain K (N·m/A) | Viscous f_v (N·m·s/rad) | Coulomb f_c (N·m) | Offset f_o (N·m) |
|---|---|---|---|---|
| 1 (base, Size 4) | 10.0 | 21.25 | 12.54 | 0.20 |
| 2 (shoulder, Size 4) | 10.70 | 20.22 | 13.27 | −0.75 |
| 3 (elbow, Size 3) | 8.46 | 10.38 | 4.99 | 0.20 |
| 4 (wrist 1, Size 2) | 9.0 | 3.58 | 2.0 | 0.05 |
| 5 (wrist 2, Size 2) | 9.48 | 2.49 | 2.69 | −0.01 |
| 6 (wrist 3, Size 2) | 10.12 | 3.03 | 2.30 | 0.04 |

### (d) Controller fault and warning codes by scenario (UR, ABB, KUKA)

#### Full scenario table from the research (23 scenarios)

Codes are from maker documents unless marked (3P) for third party. The last column points to sections of the research note. Cells that say "no sourced value" need a design assumption.

| # | Scenario | Cause | Time-scale | Signal changes (signal, direction, size) | Controller reaction and code | If ignored | Correct procedure | Sources (section) |
|---|---|---|---|---|---|---|---|---|
| 1 | RV reducer wear (heavy arm) | load and duty above rating, aged lubricant, small-angle oscillation | design life 40,000 h (ABB); rated 6,000 h at rated load, scaling with torque^(10/3); first-sign-to-failure: no sourced value (vendor rule of thumb 200–400 h, unverified) | friction torque and motor current up (factory case with a different root cause: about +100 to +119 % joint torque); backlash up from ≤1 arc-min new; noise; surface temperature up (limit 60 °C); energy up | ABB 50204, 50055, 34303→34316; KUKA 26104→26031; FANUC SRVO-046 (3P) | inconsistent path, seizure, line stop | replace gearbox (lifting job), refill oil, leak-down test, fine or reference calibration, absolute accuracy recalibration if fitted; hours not published | 1, 14, 15 |
| 2 | Strain-wave wear / ratcheting (cobot joint) | torque peaks 8–9× rated (crash), grease ageing, life L10 7,000–10,000 h at rated load | slow; after a ratcheting event wear is "excessive" | friction and current up; vibration; position deviation; joint temperature up | UR C153 / C159, C157 / C158, then C163 (>50 stops per 8 h per joint); C331 | joint must be repaired; warranty void if stops ignored | replace whole joint, verify, zero, Dual Robot Calibration or key-waypoint correction | 1, 14, 15 |
| 3 | Lubricant degradation / leak / wrong oil | heat (>40 °C reducer surface), over-fill, seal failure, wrong grade | lubricant life 20,000 h (RV, KUKA 20,000 h or 5 years); shorter when hot | gearbox temperature up; friction up; visible oil at motor flange or sight glass | none directly; later thermal or current events | oil reaches motor brake → arm collapses at power-off (ABB); accelerated wear | replace seals; correct level and type; oil change (drain, new O-ring 24 Nm, refill, level check); add cooling pauses | 1, 14 |
| 4 | Bearing defect (motor or joint) | contamination, loss of lubrication, wear | noises "shortly before failing" (ABB); no hours sourced | scraping / clicking noise; path inconsistency; current sidebands (needs kHz sampling) | none until current or supervision events | joint can seize | motor bearings: replace complete motor; then calibrate | 1, 12 |
| 5 | Dragging brake | demagnetised brake magnets (heat >80 °C), low brake voltage | months; 57 joint-5 failures in 600+ robots over 15 years | joint torque +100 to +119 %; energy ≥2×; motor heat up; accuracy unchanged | none until overload: ABB 34203 / 50055; FANUC SRVO-046 (3P) | sudden line stop | replace motor with brake; calibrate | 2 |
| 6 | Brake no longer holds / worn | wear, oil contamination, brake supply fault | detected at periodic brake test | arm sags at Motors Off; brake test torque low | ABB 37230 warning → 37231 error (reduced max speed); 37101; UR C350A0–A3; UR C284A22 → A21 release-count limit | collapse at power-down; on UR joint can no longer release | ABB: rerun check, exchange motor with brake; UR: replace joint | 2 |
| 7 | Motor overheating from duty cycle | high average torque, short waits | minutes to hours | motor / joint temperature up; current high | UR C261A4 (CB3: 80 °C warn, 85 °C stop); ABB thermal supervision, 20252; KUKA 26104 / 26031 | stop until cooled; insulation life halves per 10 °C (rule of thumb); magnets weaken | wait to cool; add cooling periods or fan; reduce speed / acceleration | 3 |
| 8 | High ambient temperature | summer, oven nearby | hours | all temperatures offset up; UR speed reduced above 35 °C | UR derate then C261A4 / C742A1→A2; ABB 34307→34306→34308, 37209 (SYS HALT); KUKA 26039 / 26040 | stops; shorter lubricant and electronics life | restore ambient (UR ≤50 °C, ABB arm ≤50 °C, IRC5 ≤45 °C, KR C4 ≤45 °C); cooling option | 3, 9 |
| 9 | Low ambient / cold start | unheated hall, Monday start | first 0.5–2.5 h | friction and current up; tool drift 0.15–0.2 mm until warm (about 150 min measured on a small arm) | ABB 50204 / 50055 at start-up; UR C261A5, stops or lower performance | nuisance stops, lower accuracy | warm-up program; ABB speed ramp (v100 ×3 cycles … max) or supervision off until warm | 3, 5, 14 |
| 10 | Controller fan failure / clogged filter | dust, fan wear | hours to days | cabinet and drive temperatures up | UR C274A1, C742A1→A2; ABB 37056 / 37247, 34307→34306, 37209; KUKA 26039 / 26040 | Motors Off / SYS HALT | replace fan, replace filters, clean with ESD vacuum (no compressed air on UR) | 3 |
| 11 | Position-memory battery low then lost | battery age (UR 8–10 years; ABB at schedule or alert; FANUC 1–2 years (3P)) | warning <2 months ahead (ABB) | none in motion signals | ABB 38213 → 38200 → 20032 / 50057; FANUC SRVO-065 → SRVO-062 (3P) | lost revolution counters / mastering at next power-off | replace battery (ideally with controller powered), update revolution counters or re-master | 4, 14 |
| 12 | Encoder / resolver / measurement-link fault | sensor failure, cable screening, connector | sudden or intermittent | position jumps; communication errors | ABB 38101 (SYS FAIL), 38103 (SYS HALT), 38208; UR C263, C265, C160 / C161; KUKA KSS26097 for temperature channel (3P) | calibration lost; no operation | fix cable / board / resolver; replace joint (UR) or motor (ABB); recalibrate | 4 |
| 13 | Accuracy drift after collision | bent parts, slipped counters, deformed stops | sudden | constant offset at tool; no sourced magnitude | at impact: UR C157 / C158; ABB 50204 / 50056 | scrap, repeat collisions | UR: check lids, mounting bolts, tool bolts, joint screws; ABB: update revolution counters, replace deformed stop pin, recalibrate if rebuilt | 5 |
| 14 | Tool-centre-point / calibration error | wrong tool data, uncalibrated after repair, backlash | constant | errors about 1.4–1.5 mm before calibration or backlash compensation on a mid-size arm, 0.06–0.07 mm after | none | quality defects | redefine tool, check counters, recalibrate | 5 |
| 15 | Cable / connector damage (internal harness, motor cable) | flex fatigue, chafing, tight loops after repair | harness life 40,000 h normal, 20,000 h extreme (ABB); intermittent first | erratic messages; current deviation at certain poses; communication drops | ABB 34303→34316, erratic events; UR C4Axx, C50A100 / A101; KUKA 26041, 26042 | stop; short circuit | inspect axis-2/3 areas, connectors, insulation; replace harness or UR robot cable | 6 |
| 16 | Wrong payload setting / overload | tool change without updating payload and centre of gravity | immediate, plus life loss with torque cubed | unexplained torque; 48 V sag on UR at peaks; lab detection of 115–500 g errors | UR C155 / C156 / C158 / C159 / C162, C740A33; ABB 50204 / 50055; KUKA 26104; 1133 (3P) | chronic stops, shortened reducer life | correct payload and centre of gravity; freedrive hold test (UR); reduce acceleration | 7 |
| 17 | Voltage sag / brownout / under-voltage | motor starts, faults, weak supply | 0.5 cycle to 1 min (sag); minutes+ (brownout) | DC-link voltage down; torque headroom down | ABB 34401 → 34402 (Motors Off), 34303; KUKA 26108 → 26036, 26047 (<300 V); UR C740A33 / A11 (48 V bus), CB3 C50A5, C50A85 | stop; repeated stops | check mains (ABB +10 / −15 %, KUKA ±10 %, UR 90–264 VAC), transformer taps, fuses, contactors | 8 |
| 18 | Over-voltage / regeneration | hard deceleration with faulty bleeder / ballast / energy eater; high mains | per deceleration | DC-link or 48 V bus up | ABB 34405 → 34400 → 34404; KUKA 26107 → 26035, 26048; UR C740A34, C340A1 / A2, CB3 C56 | Motors Off with zero torque | check bleeder / ballast resistor and cabling; reduce deceleration | 8 |
| 19 | Phase loss / unbalance / power cut | blown fuse, supply fault | sudden (loss); slow heating (unbalance >1 %) | DC-link ripple; motor heating; 120 Hz vibration (unbalance) | ABB 34251, 34252, 34262; KUKA 26046; ABB 20 s backup then restart function; KUKA battery-backed shutdown | stop; lost data if backup energy faulty (ABB 37104) | restore supply; check three-phase components; power-failure restart | 8 |
| 20 | Loose mounting bolts / weak foundation / floor vibration | missed torque check, presses nearby, foundation below 22 Hz | slow | oscillation 10–20 Hz amplified (ABB arm); position deviation; lab "unstable platform" detectable | UR C153 / C159 protective stops; ABB none specific | accuracy loss, shorter life | re-torque (UR inspection plan; UR10e 4.0 / 3.0 Nm joint screws), isolate vibration, stiffen foundation | 9 |
| 21 | Balancing device problem | spring fatigue (ABB), gas/oil pressure loss (KUKA) | slow; ABB life 40,000 h / 4,000,000 cycles; KUKA check every 5,000 h | axis-2 current up when lifting; tapping or squeaking noise; leak at link ear | KUKA 26104 → 26031 (check counterbalance pressure); ABB none specific | overload stops; bearing damage | ABB: maintenance kit or replace device; KUKA: restore pressure within −5 bar of setpoint | 9 |
| 22 | Performance loss without a fault | hot or cold ambient, brake-check speed limit, safety limits, corner-path failures, friction rise | days to months | cycle time up; energy per cycle up (≥2× on a dragging joint); more protective stops | UR speed reduction above 35 °C; ABB 37231 reduced speed, 50024; UR C163 | hidden capacity loss, then failure | trend torque and energy at fixed temperature and payload; fix root cause | 10, 12 |
| 23 | Teach pendant / safety-system fault | cable damage, loose wire, relay or fuse fault | sudden or intermittent | safety state toggling | UR C4A4 / A5, C50A16, C51, C55A110, C283A9, C314A7; ABB 20010, 37214–37217, 37246 | cannot enable drives | check pendant cable and safety wiring, fuses; replace pendant; monthly safety function test | 6 |

- The table deliberately reuses one measured magnitude (joint torque about doubling, energy at least doubling) for several friction-type rows because it is the only factory measurement found; the build team should treat it as an upper-range "late stage" value and scale earlier stages by assumption.

- Rows 1, 2, 4, 13 and 20 have no sourced numeric magnitude for the early stage; rows 1–6 have no sourced repair hours.

#### Code reference by maker

Universal Robots (codes above C256 are e-Series and later; lower numbers are headed "CB3 and earlier" in the directory) [maker document] — [UR Error Codes Directory](https://www.universal-robots.com/manuals/EN/PDF/Shared/ErrorCodes/ErrorCodes.pdf)
| Code | Text | Use in scenarios |
|---|---|---|
| C153, C159 (A0–A5 per joint) | Position deviates from path | wear, overload, collision |
| C157, C158 (A0–A5) | Collision detected by joint | collision, payload |
| C155, C156, C162 | Cannot maintain position / wrong payload or mounting / stop likely caused by wrong payload or centre of gravity | payload, mounting |
| C163 (A0–A5) | More than 50 protective stops on the same joint within 8 hours | chronic problem; joint repair |
| C160, C161 | Powered off after joint position disagreement / large movement while powered off | encoder, position memory |
| C62A1, C62A11 | Joint temperature High (80 °C) / Shut down (85 °C) | thermal (CB3 generation) |
| C261A4, C261A5, C261A3 | Temperature too high / too low / changed more than allowed | thermal, ambient |
| C742A1, C742A2; C274A1 | Control box temperature close to / above limit; fan is not running | cooling |
| C284A22, C284A21; C350A0–A3; C740A30 | Brake release count near / at limit; failed brake system; brake solenoid not detected | brakes |
| C263A1, C263A2; C265 | Motor encoder unavailable / calibration invalidated; joint encoder | encoder |
| C331A1–A3 | Friction model velocity / current / temperature outside limits | friction |
| C740A11, A33, A34, A15 | 48 V outside range / below min / above max; robot current draw outside range | supply, overload |
| C340A0, A1, A2 | Idle power too high; energy surplus shutdown; energy burst period exceeded | regeneration, over-voltage |
| C50A5 / A6, C50A51 / A52, C50A85, C56, C59 | Power-supply voltage low / high; robot voltage below / above threshold; brown-out reset; over-voltage shutdown; over-current shutdown | supply (CB3 generation) |
| C4A1–A95; C50A100 / A101 | Communication lost with controller / joint / teach pendant; cable not connected / short circuit | cables |
| C50A16, C51, C55, C283A9 | Teach pendant does not respond; CRC failure; safety system error; emergency-stop output disagreement | pendant, safety |

ABB IRC5 [maker document] — [ABB IRC5 trouble shooting](https://library.e.abb.com/public/e6617595547fc6c2c1257cc5004451bd/Operating%20manual_Trouble%20shooting_3HAC020738-001_revK_en.pdf)
| Event | Title | Stated consequence |
|---|---|---|
| 50204 | Motion supervision | halted immediately, returns to path, stays Motors ON |
| 50055 / 50056 / 50052 | Joint load too high / Joint collision / Joint speed error | stop |
| 34203 | Motor current too high | Motors Off |
| 34303, 34304 / 34316, 34317 | Motor current warning / error | warning: close to stopping; error: Motors Off |
| 20252 | Motor temperature high, DRV1 | wait to cool before Motors On |
| 34307 / 34306 / 34308 | Drive unit temperature warning / error / critical | continue / Motors Off / Motors Off zero torque |
| 34256 / 34255 | Rectifier temperature warning / error | continue / Motors Off |
| 37056, 37247, 37209, 37050 | Cooling fan error; circulation fan malfunction; over-temperature in cabinet (SYS HALT); main computer over-temperature | as titled |
| 34401 / 34402 | DC link voltage too low warning / error | continue / Motors Off |
| 34405 / 34400 / 34404 | DC link voltage too high warning / error / critically high | continue / Motors Off / Motors Off zero torque |
| 34251, 34252, 34262 | Incoming mains phase missing; mains missing; mains frequency warning | may stop with DC link low / Motors Off / may stop |
| 37230 / 37231, 37101 | Brake performance warning / error; brake failure | none / reduced max speed / may collapse at Motors Off |
| 38213, 38200, 20032, 50057 | Battery charge low (under 2 months); battery backup lost; rev. counter not updated; joint not synchronized | warning / counters lost / update needed |
| 38101, 38103, 38208 | SMB communication failure (SYS FAIL); lost communication with SMB (SYS HALT); resolver error | calibration information lost |
| 50024 | Corner path failure | fly-by point executed as stop point |
| 37104, 37106 | No backup voltage; low backup energy bank | data not saved at power off |

KUKA KR C4 drive messages (KPP = power pack, KSP = servo pack) [maker document, paraphrased from page scans] — [p.156](https://www.manualslib.com/manual/3786319/Kuka-Kr-C4.html?page=156), [p.157](https://www.manualslib.com/manual/3786319/Kuka-Kr-C4.html?page=157), [p.158](https://www.manualslib.com/manual/3786319/Kuka-Kr-C4.html?page=158), [p.160](https://www.manualslib.com/manual/3786319/Kuka-Kr-C4.html?page=160)
| No. | Message | Stated cause |
|---|---|---|
| 26031 (warning 26104) | IxT overload | axis overloaded, mean continuous current too high |
| 26032 (26105) / 26033 (26106) | Power / ground fault; overcurrent (short circuit) | ground fault; brief overcurrent above power-pack maximum |
| 26035 (26107) / 26036 (26108) | Intermediate circuit voltage too high / too low | over- / under-voltage in operation |
| 26037 / 26038 | Logic supply voltage too high / too low | 27 V supply; check battery |
| 26039 / 26040 | Device temperature too high / heat sink temperature too high | over-temperature; fan, ambient, load, dirt |
| 26041 | Motor phase failure | motor cable or motor |
| 26046 / 26047 / 26048 | Mains phase failure / power supply failure / over-voltage during charging | phase lost / supply below 300 V / mains too high |
| 26050, 26051, 26130, 26132 | ballast circuit and brake cable faults | wording not legible |

Other KUKA and FANUC [third party / field guide; not confirmed by maker documents]
- KUKA: KSS26097 "No valid motor temp received from RDC (axis)"; 1133 "GEAR TORQUE EXCEEDED AXIS"; 284 battery voltage low during last buffering. — [Industrial Monitor Direct](https://industrialmonitordirect.com/blogs/knowledgebase/resolving-kuka-krc4-kss26097-motor-temperature-error-4), [MRO Electric](https://www.mroelectric.com/blog/kuka-error-codes/)
- FANUC: SRVO-046 OVC (overload, by group and axis); SRVO-062 BZAL (battery zero, mastering lost); SRVO-065 BLAL (battery low warning); SRVO-050 Collision Detect (disturbance torque above threshold). — [Industrial Monitor Direct, OVC](https://industrialmonitordirect.com/blogs/knowledgebase/fanuc-ovc-alarm-troubleshooting-without-power-cycle-reset), [BZAL](https://industrialmonitordirect.com/blogs/knowledgebase/fanuc-srvo-062-bzal-alarm-troubleshooting-resolution), [SRVO-050](https://industrialmonitordirect.com/blogs/knowledgebase/fanuc-lr-mate-200i-srvo-050-collision-detect-j2j3-fix)

#### UR voltage, current and power codes (maker document: [Error Codes Directory, PolyScope 5.26](https://www.universal-robots.com/manuals/EN/PDF/Shared/ErrorCodes/ErrorCodes.pdf))

Thresholds are placeholders such as `{float}` in UR's own text; the numeric levels are not published.

| Code | Maker text | Maker suggestion (where given) |
|---|---|---|
| C50A5 / C50A6 | Powersupply voltage too low / too high | "Check 48 V cable between power supply and SCB" (A5) |
| C50A24 | 48V not present (Check internal connection) | — |
| C50A51 / C50A52 | Robot voltage below / above threshold | — |
| C56 | Overvoltage shutdown | none listed (create a myUR case) |
| C59 | Overcurrent shutdown | none listed |
| C60 | Energy surplus shutdown | none listed |
| C61 | Idle power consumption to high | none listed |
| C65 | PSU voltage to high | none listed |
| C72A1 | 0 PSUs are active — "PSU was not able to deliver 48V" | "Check power connection between power supply and Safety Control Board" |
| C72A2 | 1 PSU active, but we expect 2 (UR10) | check PSU–SCB connection and that flash card and robot match |
| C192A25 | Potential brownout detected | — |
| C200A14 / A15 | 48V input is too low / too high | — |
| C200A18 / A19 | Robot voltage is too low / too high | — |
| C305A1 | Power supply voltage too low | (A) check for loose connections, (B) complete reboot, (C) update software, (D) contact UR service |
| C305A2 | Robot cable not connected | check cable CB↔arm, loose connections, reboot, update |
| C305A3 | Short circuit in Robot detected or the wrong Robot is connected to the Control Box | same as above |
| C305A4 | Robot voltage rising slower than expected | verify power supply; verify CB and arm correctly paired |
| C305A6 | Power supply voltage too high: {float} V | check connections/cable, reboot, update |
| C340A0 | Idle power consumption too high | "Ensure supply is not delivering more than 48V", check Energy Eater cable and Energy Eater |
| C340A1 | Energy surplus shutdown — "The power supply is sending energy to the energy eater" | ensure supply ≤ 48 V, update software |
| C340A2 | Energy burst period exceeded, average power: {float}W | same |
| C340A3 | The Energy Removal Device peak power exceeded | same |
| C368A10–A14 | PSU: Thermal protection / 48V constant current trigger / 24V protection / 48V protection / Input protection active | — |
| C378A0 | Failed to measure the robot cable resistance, current too low during measurement | reboot, update, replace base filter board |
| C740A11, A33, A34 | 48V voltage outside allowed range / below minimum / above maximum: {float} | — |
| C740A15 | The {float}A current draw of the robot is outside the allowed range | — |
| C740A45–A53 | PSU 48V voltage/current, 24V, 12V, AC voltage, AC current, AC power, temperature outside allowed range | — |

- "Time Scale Source" value 4 = "Power supply limit reached": the controller slows the trajectory when the supply limit is hit (live in RTDE field `time_scale_source`) — [RTDE Guide](https://docs.universal-robots.com/tutorials/communication-protocol-tutorials/rtde-guide.html) [maker document]

#### UR main codes by theme (maker document, same directory)

| Theme | Code | Maker text | Maker explanation / suggestion |
|---|---|---|---|
| Over-temperature | C62A1 / A11 | Joint temperature: High (80 °C) / Shut down (85 °C) | none listed |
| Over-temperature | C261A4 | Temperature is too high ({float} °C) | ambient too high or robot overloaded; cool environment, stay within limits, reboot, contact service |
| Over-current | C59 | Overcurrent shutdown | none listed |
| Over-current | C740A15 | The {float}A current draw of the robot is outside the allowed range | — |
| Over-current (I/O) | C53 | IO overcurrent detected | — |
| Voltage | C56, C65, C50A5/A6, C200A14/A15, C305A1/A6, C740A33/A34 | see section 4 table | see section 4 table |
| Following error | C153A0–A5 | Position deviates from path, detected by Base…Wrist 3 | "Robot could not follow the path, either there was a collison, or a setting was incorrect"; "Make sure no objects are in the path, check payload, center of gravity and acceleration settings" |
| Following error | C159A0–A5 | Position deviates from path — "The user specified payload is 0kg" | "Make sure the payload mass and center of gravity are correctly specified" |
| Collision | C157A0–A5 | Collision detected by joint | same fix text as C153 |
| Collision | C158A0–A5 | Collision detected by joint (payload 0 kg variant) | same fix text as C159 |
| Torque | C173A0–A11 | Robot motion causes too high joint torques (per joint, optionally with program line) | — |
| Torque | C174 | Robot motion causes too high jump in joint torques | — |
| Torque/safety | C283A26 | Force limitation: A joint exceeded the torque window by {float}Nm | — |
| Static load | C357A0 / A1 | Too high static load — "Payload CoG is outside reach of robot" / "Reorientation of tool causes load on joint to be too high" | re-orient the wrist to bring payload CoG closer to joint axes |
| Repeated stops | C163A0–A5 | More than 50 Protective Stops are detected on the same joint within 8 hours of operation | "indication of either an error in the application, or a hardware failure in a joint"; if settings are correct "the joint needs repair" |
| Payload | C155, C156, C162 | Robot cannot maintain its position, check if payload is correct / Wrong payload or mounting detected / protective stop likely caused by incorrectly specified payload | — |
| Joint encoder | C74A1…A128 | Joint encoder warning: invalid decode, speed reading not valid, supply voltage out of range, temperature out of range, signal lost, signal low, signal saturation | "Check grounding and shielding for EMC problems" (A1) |
| Joint encoder | C75A1…A200 | Joint encoder error (same sub-causes; A200 "Position from joint encoder does not change while motor is running") | "(A) Conduct a complete rebooting sequence, (B) Check grounding and shielding for EMC problems, (C) If this happens more than twice, replace joint" |
| Joint encoder | C77 / C78 | Sudden / large sudden position change detected on the joint-encoder | none listed |
| Motor encoder | C25, C26, C85A200 | Motor Encoder index missing / index drift detected / position from motor encoder does not change while motor is running | none listed |
| Gear | C46, C70, C361A0 | Loose gearbox or bad encoder mounting / Close to gearbox shear limit / Excessive gear torsion registered — "the gear/encoders may be damaged" | contact UR service (C361) |
| Brake | C57A1–A3 | Brake release failure: joint did not move or motor encoder not functioning; large movement during brake release; not able to brake release | none listed |
| Brake | C73 | Brake test failed during selftest, check brakepin | none listed |
| Brake | C284A21 / A22 | Brake release count reached limit / close to the limit | update software, contact UR service |
| Brake | C350A0–A3 | Failed brake system: joint position drifted; state transition not permitted; "The brake system failed to engage" | contact UR service |
| Communication | C4A1 | Lost communication with Controller (SCB↔motherboard) | check Ethernet cable SCB↔motherboard, check scripts/URCaps not overloading comms, reboot |
| Communication | C103A1 | Connection to Safety Control Board lost — "PC did not receive 3 packets in a row" | check Ethernet cable motherboard↔SCB, reboot |
| Communication | C262A17 | Failed to communicate with {deviceName} Joint | check robot cable and connections, reboot, update, contact service |
| Communication | C44 / C51 | CRC check failure on primary / secondary bus — "Most likely an interference on the communication bus" | — |
| Communication | C283A18 | Lost too many Joint safety packages in a row | — |
| Safety limits | C191A1–A37 | Safety system violation: joint position/speed, TCP speed/position/orientation, power, momentum, joint torque window, robot did not stop in time… | — |
| Type mismatch | C364A0 / A1 | Robot type mismatch between configuration and arm / disagreement in the joints | restore original SD card/control box, or `echo "upload robottype" \| nc 127.0.0.1 30001 -q0` per Service Handbook §5.2.12 |

- C62 Thermal issue: "C62A1 Joint temperature: High (80 C)"; "C62A11 Joint temperature: Shut down (85 C)"; "C62A3 Warning: Static load too high"; "C62A13 Shutdown: Static load too high" (printed as "80(C)" / "85(C)" in the PDF) — [Error Codes Directory 5.26, "All Robots" section §1.45](https://www.universal-robots.com/manuals/EN/PDF/Shared/ErrorCodes/ErrorCodes.pdf) [maker document]. Note: a search-result description of UR's HTML directory says codes 1–255 apply to CB3 and earlier; the researcher did not verify that sentence on the page itself.
- e-Series temperature codes: C261A4 "Temperature is too high ({float} degrees Celsius)" — explanation "Ambient temperature is too high or robot is overloaded" — suggestion "(A) Cool down the robot's environment and make sure the robot is operating within recommended limits, (B) Conduct a complete rebooting sequence, (C) Contact your local Universal Robots service provider"; C261A5 "Temperature is too low"; C261A3 "Temperature changed more than allowed: {float} Celsius"; C261A21/A22 Safety Control Board temperature too high/low; C261A23 Energy Removal power sensor temperature too high — suggestion begins "(A) Reduce excessive decelerations in the robot program, (B) Reduce ambient temperature" — [Error Codes Directory 5.26 §2.3](https://www.universal-robots.com/manuals/EN/PDF/Shared/ErrorCodes/ErrorCodes.pdf) [maker document]
- C310 Joint Temperature Manager (only "C310A0 Critical error" listed); C331A3 "The temperature of the friction model is outside the limits" (the controller runs an internal temperature-dependent friction model); C742A1/A2 Control Box temperature "close to the limit" / "above the limit" — suggestion "(A) Reduce the ambient temperature, (B) Improve the ventilation around the Control Box"; C274A1 "Fan is not running — The control box fan must be running to prevent the control box from overheating" — [Error Codes Directory 5.26](https://www.universal-robots.com/manuals/EN/PDF/Shared/ErrorCodes/ErrorCodes.pdf) [maker document]
- PolyScope X code C510 "Limit Violation - Temperature": A0 joint temperature exceeded limits; A2 gear temperature exceeded limits; A3 house temperature exceeded limits; A6 "house temperature was too high compared to the gear temperature, this may be due to missing thermal pads" (no thresholds, no specific fix) (via summary) — [C510 page, SW 10.10](https://www.universal-robots.com/manuals/EN/HTML/SW10_10/Content/prod-err-codes/topics/CODE_510.html) [maker document]
- Self-test temperature alignment: C190A11 "did not warm up to 45 degrees C within 30 minutes"; C190A12 "did not cool down to 45 degrees C within 60 minutes" — [Error Codes Directory 5.26](https://www.universal-robots.com/manuals/EN/PDF/Shared/ErrorCodes/ErrorCodes.pdf) [maker document]
- Hot surfaces: "Check the temperature on the log screen before handling"; "Allow the robot to cool down by powering it off and waiting one hour." The Log tab shows per joint: temperature, load, status, voltage — [UR10e User Manual pp. 33, 220](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Protective stop triggers exposed live: `joint_position_deviation_ratio` — "A C153 or C159 protective stop is triggered if the value is ever equal to or exceeds 1.0"; `collision_detection_ratio` — "A C157 or C158 protective stop is triggered if the value is ever equal to or exceeds 1.0"; per-joint versions exist from 5.26.3 / 10.15.0 — [RTDE Guide](https://docs.universal-robots.com/tutorials/communication-protocol-tutorials/rtde-guide.html) [maker document]
- "Robot stop was previously known as 'Protective Stop'"; "An application which results in daily robot stops is not designed correctly"; automatic acknowledgement of stops "voids the product warranty and masks fault detection" — [User Manual p. 221](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf); [Service Handbook §7.6.1](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker documents]
- Recovery-mode fixed limits: joint speed 30 °/s, tool speed 250 mm/s, force 100 N, momentum 10 kg·m/s, power 80 W; violation → Stop Category 0 — [UR10e User Manual §15.3.1](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Safety-function tolerances: joint position limit 5°; joint speed limit 1.15 °/s; pose limit 3° / 40 mm — [UR10e User Manual, Safety Functions Table, p. 241](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]

#### ABB IRC5 event codes (maker document)

Source for all rows unless noted: [Operating manual - Trouble shooting IRC5, 3HAC020738-001 Rev K (2010), public copy on ABB's library](https://library.e.abb.com/public/e6617595547fc6c2c1257cc5004451bd/Operating%20manual_Trouble%20shooting_3HAC020738-001_revK_en.pdf) [maker document]. This revision predates the IRB 6700 (2013); the current revision is behind login, so numbers should be re-checked on a real controller.

| Condition | Event code and title | Stated behaviour |
|---|---|---|
| Under-voltage (warning) | 34401 DC link voltage too low warning | "Operation will be possible but the system is close to a stopping error"; probable cause: incoming mains voltage to the rectifier too low |
| Under-voltage (stop) | 34402 DC link voltage too low (also 39460 DC Link Voltage Too Low) | "The system goes to Motors Off state" |
| Over-voltage (warning) | 34405 DC link voltage too high warning | operation possible, close to stopping error |
| Over-voltage (stop) | 34400 DC link voltage too high; 34404 DC link voltage is critically high | Motors Off; for 34404 "Motors Off state with zero torque" |
| Phase loss | 34251 Incoming mains phase missing (also 39472) | "The system may stop with DC link too low voltage" |
| Mains loss | 34252 Incoming mains missing; 39505 Mains Voltage to Power Supply Lost | Motors Off / SYS FAIL |
| Mains frequency | 34262 Incoming mains frequency warning | may stop with DC link voltage too low |
| Braking energy path | 34257 Open circuit in bleeder resistor circuit; 34265 DC link short circuit error | Motors Off |
| Motor over-temperature | 20252 Motor temperature high, DRV1 (20254 for DRV2) | "Over temperature in Manipulator Motor ... let the Motor cool down before ordering Motors On again" |
| Drive over-temperature | 34307 warning; 34306 error; 34308 critical; 34256/34255 rectifier temperature warning/error | warning: can continue; error: Motors Off |
| Over-current | 34203 Motor current too high; 34309 Drive transistor current too high | Motors Off |
| Current-loop deviation | 34303/34304 Motor current warning; 34316/34317 Motor current error; 39401 Torque Current Reference Error; 39403 Torque Loop Undercurrent | warning: "close to a stopping error"; error: Motors Off |
| Voltage saturation | 34311 Drive inverter saturated warning; 34318 Drive inverter saturated error | error: Motors Off |
| Overload | 50055 Joint load too high ("Actual torque on joint arg too high. Might be caused by incorrect load data, too high acceleration, high external process forces, low temperature or hardware error"); 50375 Dynamic load too high | — |
| Following / speed error | 50052 Joint speed error ("speed of joint arg is wrong relative the ordered speed due to error in system or collision"); 50050 Position outside reach; 50057 Joint not synchronized | — |
| Collision / jam | 50056 Joint collision ("Actual torque on joint arg is higher than ordered while at low or zero speed"); 50204 Motion supervision (movement "halted immediately", returns along the path, remains Motors ON) | — |
| Brake / contactor | 37101 Brake Failure ("The mechanical unit may collapse when the motors are turned off"); 37001 Motors ON contactor activation error | — |
| Measurement system | 38200 Battery backup lost; 38201 Serial Board not found; 20034 SMB memory is not OK | revolution counters lost on battery loss |
| Logic supply | 39500/39501 Logic Voltage to Drive Unit warning/error; 34406 Drive unit power supply error | — |
| State events | 10011 Motors ON state; 10012 Safety guard stop state; 10013 Emergency stop state; 10014 System failure state; 10015 Manual mode selected | — |

- SMB battery low alert is event "38213 Battery charge low". — [PM p.199](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- The IRC5 product manual's function tests treat the appearance of events 37001 (Motor on activation error), 90227 (Motor contactor conflict), 50056 (Joint collision) and 37101 (Brake failure) in the event log as a failed test. — [IRC5 product manual](https://search.abb.com/library/Download.aspx?DocumentID=3HAC047136-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Collision Detection [613-1]: model-based supervision; on trigger "the motor torques are reversed and the mechanical brakes applied", then the robot backs off along the path and stays in Motors On; defaults: Path and Jog Collision Detection On at level 100 %, Collision Detection Memory 75 ms, tunable 1-300 % with `MotionSup`; outputs `MotSupOn` and `MotSupTrigg`; needs correct load data; without the option detection can only be switched on/off for Auto mode. — [Application manual - Controller software IRC5 pp.271-281](https://search.abb.com/library/Download.aspx?DocumentID=3HAC050798-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Controller self-supervision list includes "Motor temperatures", "Drive system: communication cable, voltage levels, temperatures, motor current and cable, reference quality", "Measurement system: ... resolver function", "AC and DC voltage levels". — [IRC5 spec p.57](https://search.abb.com/library/Download.aspx?DocumentID=3HAC047400-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- A duty-factor warning can be issued on the FlexPendant, and "there is a supervision function to prevent overheating in applications with intensive and frequent movements". — [PS pp.20, 101](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]

### (e) Maintenance schedules and procedure outlines

#### UR10e (e-Series Service Handbook) — maker document

- Robot arm inspection plan (V = visual, F = functional, * = also after heavy collision) — [e-Series Service Handbook SW 5.26/10.12, §4.1.1, p. 9](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker document]:

| # | Check | Type | Interval |
|---|---|---|---|
| 1 | Blue lids * | V | Biannually |
| 2 | Blue lid screws | F | Biannually |
| 3 | Flat rings | V | Biannually |
| 4 | Robot cable | V | Biannually |
| 5 | Robot cable connection | V | Biannually |
| 6 | Robot arm mounting bolts * | F | Monthly |
| 7 | Tool mounting bolts * | F | Monthly |
| 8 | Screws/bolts on joints * | F | Biannually |

- Control box / teach pendant inspection plan — [Service Handbook §4.2.1, p. 13](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker document]:

| # | Check | Type | Interval |
|---|---|---|---|
| 1 | Emergency stop on teach pendant | F | Monthly |
| 2 & 3 | Freedrive button (standard TP) / 3PE buttons | F | Biannually |
| 2 & 3 | Backdrive mode | F | Monthly |
| 2 & 3 | Freedrive mode | F | Biannually |
| 4 | Safety inputs and outputs (if connected) | F | Monthly |
| 5 | Teach pendant cable and connector | V | Biannually |
| 6 | Check and clean air filters on control box | V | Monthly |
| 7 | Terminals in control box | F | Biannually |
| 8 & 9 | Electrical grounding < 1 Ω to control box | F | Annually |
| 8 & 9 | Main power to control box | F | Annually |

- "Robot safety functions is highly recommended to be tested monthly" — [Service Handbook §4.2.2](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker document]
- Visual inspection steps: move to ZERO position; power off and disconnect; inspect cable; check base and tool-flange bolts; "Inspect the flat rings for wear and damage. Replace the flat rings if they are worn out or damaged"; inspect blue lids for cracks; lid screws to 0.4 Nm; "Never use compressed air to clean the robot arm" — [Service Handbook §4.1.2](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker document]
- Functional freedrive check: with correct payload set, pull the arm to a horizontal elongated position and "Verify the robot arm can maintain this position without support"; "You must test Backdrive mode on all joints" — [Service Handbook pp. 15–16](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker document]
- Cleaning agents: water, 70% isopropyl alcohol, 10% ethanol, 10% naphtha (for grease); dwell up to 5 minutes; no bleach. "In rare cases, very small amounts of grease can be visible from the joint. This does not affect the function, use, or durability of the joint." — [Service Handbook §4.1.4](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker document]
- Control box: filter on either side, replaced by pulling off the outer plastic frame; clean inside with an ESD vacuum cleaner, never compressed air — [Service Handbook §4.2.3–4.2.4](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker document]
- Stopping performance: "Test periodically to determine if stopping performance is degraded"; not required if the stop time/distance safety functions are used, because "The robot does continuous monitoring" — [UR10e User Manual §18.1](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Tools: Service tools part no. 200119 (robot arm and control box); spirit level or Dual Robot Calibration tooling part no. 185500; cabinet double-bit key; SD card reader; ESD wristband; for disassembly: new flat rings, wear rings, M3 and M4 roll/forming taps, pre-coated screws or Loctite 243 — [Service Handbook §5.1.1, §5.2.2, p. 35](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker document]
- Joint replacement, common preparation: (1) gather tools; (2) move robot to a suitable position; (3) shut down control box and remove mains; (4) if needed dismount the arm onto a solid surface; (5) remove screws and blue lid; (6) attach ESD wristband clip to a standoff screw; (7) gently unplug cable connectors without bending the PCB — [Service Handbook §5.2.2](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker document]
- Screw-connection joint, disassembly: remove blue lid; unplug power and communication wires; push off the flat ring with a small flat-head screwdriver and slide it over the joint; remove Teflon ring; remove countersunk screws first, then the rest (support the joint — "The joint can fall off"); pull joint and wires out. Assembly is the reverse, with: clean old Loctite from threads with a roll/forming tap; "Always use new precoated screws when possible", otherwise clean and apply Loctite 243; "Always replace the flexible flat black ring with a new one to maintain the IP classification"; replace wear rings if worn; align marks; tighten in the numbered pattern to the specified torque — [Service Handbook §5.2.7](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker document]
- Clamp-connection joint (used on UR5e, UR10e, UR16e at the larger joints): remove blue lid; unplug wires; remove black flat ring; remove screws and clamp on one side; support joint and remove second clamp half; remove joint. Assembly: new flat ring; replace clamp foam seal if damaged "to maintain the IP classification"; dots aligned; assemble joints in a vertical position; tighten in steps — Step 1 one side to a gap of 1.0–1.5 mm; Step 2 other side fully to 5.0 Nm ± 0.50 Nm; Step 3 first side to 5.0 Nm ± 0.50 Nm; Step 4 equal gap at both ends — [Service Handbook §5.2.8](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf); same content in the [Joint Replacement Manual e-Series](https://www.universal-robots.com/manuals/EN/PDF/Shared/joint-manual_e-Series_online/738-379-00_e-Series_e-Series_en_Global.pdf) [maker documents]
- Torque tool rule: "Click the torque tool a minimum of three times before use" — [Service Handbook §5.2.4](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker document]
- After replacement, in order: (a) software update may be needed for the new part; (b) Joint Verification — on first power-on a pop-up requires "Test joints", move each joint with the arrows, press Valid or Failed; (c) Robot Type Validation if joints came from another robot type (C364A1); (d) Zeroing of joints — "Automatically - Dual robot calibration – this is recommended method" or manually in Expert mode with a spirit level (hold the UR logo ~5 s, password prompt, Joint Zeroing, align each joint, Zero Joints; robot powers down after confirmation); (e) Dual Robot Calibration or Program Correction by Key Waypoints — [Service Handbook §5.2.10–5.2.15](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker document]
- Zero-pose definitions for manual zeroing: base offset 180° from the cable at the back of the base; shoulder, elbow, wrist 1 output flanges vertically aligned with base horizontal; wrist 2 aligned like the base with tool flange parallel to wrist 1 output flange; wrist 3 with the tool connector pointing upward — [Service Handbook pp. 49–50](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker document]
- Dual Robot Calibration: "If a joint is replaced on a calibrated robot the calibration is no longer valid"; needs "2 robots (same size and same generation)" and tooling kit 185500 — [Service Handbook §5.2.14](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker document]
- Calibration kit details: kit 185500 (smaller calibration horse, all e-Series) or kit 200977 (larger horse; UR10e, UR16e and UR Series); 0.5 m stand for the smaller horse, 0.81 m for the larger; two robots of the same type and software version; a network cable; mount at tilt 52.4° and base rotation 90° for UR10e; calibration runs automatically after "Proceed" — [Kinematic Calibration User Manual (e-Series, UR Series), §3, §5.1](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/rck-og-PDF_combined_online/UR%20Calibration%20Manual%20Combined.pdf) [maker document]
- Calibration acceptance criteria: mean deviation < 1 mm and < 2 mrad; standard deviation < 0.5 mm and < 1 mrad; difference between Calibration Results and Control Results ≤ 50%; scale-result error below its limit; Go/NoGo check that the tool-flange gap is within 2.5 mm (1.5 mm Go tool passes, 3.5 mm NoGo tool does not) — [Kinematic Calibration User Manual §5.3, §5.5](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/rck-og-PDF_combined_online/UR%20Calibration%20Manual%20Combined.pdf) [maker document]
- Program Correction by Key Waypoints: alternative to recalibration after joint replacement; supports fixed waypoints only, not "Move node with Use Joint Angles selected" — [Service Handbook §5.2.15](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker document]
- Spare-part restriction for the UR10e elbow: see section 1 (size-3 joints made before 12 November 2020 must not be used).
- Wear items named by UR: "Drives, Gaskets, Probes, Filters, Pins, Cables, Stiffener, Interfaces" are wear-out items with potentially shorter useful life — [UR10e User Manual, China RoHS table, p. 236](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Battery "designed to last for the lifetime of the robot… service life is 8 to 10 years, but for e-Series and UR Series it can be replaced" — [UR10e User Manual p. 212](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Warranty conditions tied to maintenance behaviour: unauthorized repair voids warranty; overload, drop, collision damage void warranty; ignoring or auto-resetting robot stops "is considered abuse of the robot which voids the warranty" — [Service Handbook §2.1, §7.6.1](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker document]
- Usage affects friction (wear proxy): across four UR10e units, "The robots with the most operating hours show smaller values for the identified friction coefficients"; variation attributed to "production tolerances of the drives, gears, and bearings, wear, different greases inside the gears, and the different operating hours" — [Gnad et al. 2026, p. 138714](https://cris.unibo.it/retrieve/776fe535-461b-46b7-9113-7f7dc2128857/GnadEtAl_Access2026_Published.pdf) [research paper]

Not published by UR: service life in hours, joint replacement time, grease type or re-greasing interval, calibration duration.

#### ABB IRB 6700 (product manual) — maker document

#### Maintenance schedule (decoded from the table on [PM pp.123-124](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document])
| Activity | Interval |
|---|---|
| Cleaning the robot | Regularly |
| Inspecting the velcro straps | Regularly |
| Inspecting the motor seal (type B motors only) | Every 12 months |
| Inspecting the balancing device | Every 12 months |
| Inspecting the robot cable harness | Every 12 months (replace on damage or near life limit) |
| Inspecting the information labels | Every 12 months |
| Inspecting the dampers | Every 12 months |
| Inspecting the axis-1 mechanical stop | Every 12 months |
| Inspecting gearbox oil levels | On suspected leakage, and after an oil change or any repair where oil was drained |
| Changing oil, axis 1, 2, 3, 4, 5, 6 gearboxes | Every 20,000 operating hours each (duty time counter) |
| Replacing the SMB battery pack | Every 36 months or at battery-low alert (38213) |
| Lubricating the balancing-device spherical roller bearing | Every 12,000 operating hours (grease Tribol GR 100-0 PD, article 3HAA1001-294) |
| Overhaul of complete robot | Every 40,000 operating hours |

- Grease for the balancer bearing and procedure (fill from the upper hole until grease appears in the lower hole). — [PM pp.202-203](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- "Depending on application and operational environment a complete overhaul may be necessary in average around 40000 hours." — [PM p.122](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Extreme usage (high duty factor) "requires specific maintenance, for example, shorter interval for oil change". — [PS p.20](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]

#### Expected component life ([PM p.125](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document])
| Component | Expected life |
|---|---|
| Gearboxes | 40,000 hours |
| Cable harness, normal usage (most material handling) | 40,000 hours |
| Cable harness, extreme usage (press tending, severe palletizing, major axis-1 use) | 20,000 hours |
| Balancing device | 40,000 hours, based on a test of 4,000,000 cycles from initial position to maximum extension and back |

- Service Information System (SIS), included free in RobotWare-OS: duty time counter (sum of Motors-On time), calendar time, "Gearbox supervision. Calculated from advanced algorithms", service-interval alarms on the FlexPendant. — [Product specification - Controller software IRC5 p.33](https://search.abb.com/library/Download.aspx?DocumentID=3HAC050945-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Lifetime drivers named by ABB: duty factor, accelerations, movements of 10° or less (poor lubrication), collisions, emergency stops (prefer stop category 1), temperature, wrong load data. — [PS pp.17-20](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]

#### Replacing a gearbox (axis 1 as the example) — outline
1. Drain the axis-1 gearbox. 2. Remove the cabling from the base. 3. Remove the axis-1 motor (25 kg). 4. Lift away the complete arm system including frame and balancing device as one package (1100 kg). 5. Replace the gearbox (92 kg). 6. Refit in reverse order, tighten (remaining screws 300 Nm), refill oil, leak-down test, recalibrate, test run. — [PM pp.608-647](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Axis 2: unload the balancing-device springs with the robot and lock with the distance tool, remove the front shaft, remove the axis-2 motor (28 kg), lift away lower and upper arms together (510 kg), swap the gearbox (83 kg). — [PM pp.689-727](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Axis 3: remove axis-3 motor (26 kg), lift off the upper arm (360 kg), swap the gearbox (56 kg). — [PM pp.766-805](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Axis 6: remove the turning disc, swap the gearbox; axes 4 and 5 have no separate gearbox procedure (the complete wrist, 125 kg, or upper arm is replaced). — [PM pp.357-381, 806-816](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]

#### Replacing a motor (axis 1 as the example) — outline
1. Attach lifting tools. 2. Replace the motor. 3. Remove lifting tools. Detail steps: remove protection plates, disconnect motor cables, release the brake with a 24 VDC supply, push the motor out with M12/M14 removal tools on guide pins, lift (25 kg); on refit use new O-rings (D=169.5x3 on the cover, 102x3 on the flange) with Shell Gadus S2 grease, rotate the pinion with the rotation tool to mesh, leak-down test, recalibrate. — [PM pp.521-535](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Time required: not published for any replacement. Only published durations: leak-down test wait "approximately 8-10 minutes" ([PM p.210](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch)), rust-preventive drying time 24 h on Foundry Plus ([PM p.646](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch)), drive-unit software update "approximately 3.5 minutes" ([trouble shooting manual, event 39431](https://library.e.abb.com/public/e6617595547fc6c2c1257cc5004451bd/Operating%20manual_Trouble%20shooting_3HAC020738-001_revK_en.pdf)), annual inspection 20 minutes on average ([data sheet](https://library.e.abb.com/public/a2698bc8d34a36a048257d4000330712/IRB_6700_EN.pdf)) [maker document].

#### Calibration after replacement
- "Axis Calibration is a standard calibration method for calibration of IRB 6700" with routines Fine calibration, Update revolution counters and Reference calibration; instructions are shown step by step on the FlexPendant; tool kit "Calibration tool box, Axis Calibration" 3HAC055412-001. Older robots may have been factory-calibrated with Calibration Pendulum (toolkit 3HAC15716-1); "always use the same calibration method as used at the factory". — [PM pp.522, 819](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Procedure: a calibration tool is inserted into a fixed bushing on the axis; RobotWare drives the axis into contact several times and records the position; "the contact force for large robots can be up to 150 kg". — [PM p.831](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Fine calibration is used with no tools or process cabling on the robot; reference calibration restores a stored reference with the robot dressed, and reference values (positions, axis torques, tool data) must be created before the repair. — [PM p.832](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Recalibration is required when "resolver values are changed", i.e. when "motors or parts of the transmission" are replaced; revolution counters must be updated after battery discharge, resolver error or moving an axis with the controller disconnected. — [PM p.821](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Absolute Accuracy robots need a new CalibWare calibration after structural repairs; Wrist Optimization updates axes 4 and 5. — [PM pp.818-820](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- SafeMove loses synchronisation after a new calibration and must be re-synchronised. — [PM p.833](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]

#### Procedures after the event, across makers (from the failure research)

UR e-Series (UR10e)
- Routine: inspection plan with monthly / biannual / annual columns covering blue lids and lid screws, flat rings, robot cable and connection, arm and tool mounting bolts, joint screws; control box plan covering emergency stop, freedrive and backdrive, safety I/O, teach-pendant cable, air filters, terminals, grounding below 1 Ω and mains supply; safety functions "highly recommended to be tested monthly". (Which item sits in which column was lost in extraction.) [maker document] — [UR Service Handbook](https://www.universal-robots.com/manuals/EN/PDF/SW5_19/service-manual_e-series/e-Series_Service_Manual_en.pdf)
- Joint replacement outline: full shutdown; remove blue lid; unplug power and communication wires; push off the flat ring and remove the Teflon ring; support the joint, remove countersunk screws first, then the rest; fit the new joint to the alignment marks; new pre-coated screws (or cleaned screws with Loctite 243), threads cleaned with a tap; tighten in the pictured sequence to torque (UR10e: 4.0 Nm with 4 mm hex from base to lower arm; 3.0 Nm regular / 2.0 Nm countersunk Torx TX20 on the wrists); always fit a new flat ring to keep the IP rating; click the torque tool at least three times before use. Tools: service kit part no. 200119. [maker document] — [UR Service Handbook](https://www.universal-robots.com/manuals/EN/PDF/SW5_19/service-manual_e-series/e-Series_Service_Manual_en.pdf)
- After replacement: joint verification runs automatically at first power-on (test each joint moves correctly, press Valid); then zero the joint, either manually in expert mode with a spirit level or, recommended, by Dual Robot Calibration, which needs two robots of the same size and generation and tooling part no. 185500; otherwise use Program Correction by Key Waypoints (fixed waypoints only). A spare part may need a software update. A size-3 joint made before 12 November 2020 must not be used as a UR10e elbow. [maker document] — [UR Service Handbook](https://www.universal-robots.com/manuals/EN/PDF/SW5_19/service-manual_e-series/e-Series_Service_Manual_en.pdf)
- After any modification: pre-use tests of emergency stop, safeguard input, safety boundaries, mode switch, enabling device and safety outputs. [maker document] — [UR Service Handbook](https://www.universal-robots.com/manuals/EN/PDF/SW5_19/service-manual_e-series/e-Series_Service_Manual_en.pdf)

ABB IRB 6700 (heavy arm)
- Schedule items: cleaning; inspection of motor seal, gearbox oil level (after suspected leak or any oil work), balancing device, cable harness, velcro straps, labels, dampers, axis-1 mechanical stop; oil change for each of the six gearboxes; SMB battery replacement (at interval or at battery-low alert); lubrication of balancing-device bearings; overhaul. Interval columns present: regularly, 6 / 12 / 18 / 24 / 36 months, 12,000 / 20,000 / 40,000 h. [maker document] — [ABB IRB 6700 product manual](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch)
- Gearbox oil change (axis 1 as example): open the oil plug carefully to release possible excess pressure; connect an oil dispenser (pneumatic pump type) to the nipple; open the vent hole; suck out the oil (some remains); refit the plug with a new O-ring at 24 Nm; refill through the same nipple with the vent open; inspect the level. Tools: oil dispenser, collecting vessel, standard toolkit. [maker document] — [ABB IRB 6700 product manual](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch)
- Motor replacement (axis 2 as example): decide the calibration routine first (reference calibration if the tool and dress stay on, fine calibration if all external equipment is removed); drain the gearbox oil; jog to calibration position; secure the lower arm with a lock screw before releasing brakes; release the motor brake with a 24 VDC supply; fit two M10 × 150 guide pins; lift the 28 kg motor off with the lifting accessory; refit with a clean, greased O-ring; refill oil; leak-down test; recalibrate. Special tools: lifting accessory, guide pins, rotation tool, 24 VDC supply, leak-down tester, Axis Calibration tool box. [maker document] — [ABB IRB 6700 product manual](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch)
- Gearbox replacement: separate procedures exist for axes 1, 2, 3 and 6 (axis 1 and 2 run to about 80 pages each and include lifting the complete arm system); wrist axes 4–5 are handled by replacing the wrist unit. Details were not extracted. [maker document] — [ABB IRB 6700 product manual](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch)
- Calibration afterwards: Axis Calibration is the standard method (routines: fine calibration, update revolution counters, reference calibration), guided step by step on the pendant with a tool kit; use the same method as the factory; "to regain 100% Absolute accuracy performance, the robot must be recalibrated for absolute accuracy after repair or maintenance that affects the mechanical structure" (CalibWare); Wrist Optimization improves reorientation accuracy for axes 4 and 5. [maker document] — [ABB IRB 6700 product manual](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch)
- SMB battery replacement: jog to calibration position first (eases the counter update); ESD precautions; clean metal residue off the cover; unscrew the cover, unplug and replace the battery pack; then update revolution counters if lost. [maker document] — [ABB IRB 6700 product manual](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch)
- Cold start procedure: if motion supervision trips at start-up, turn it off, start, and turn it on again at working temperature; otherwise ramp speed over work cycles. [maker document] — [ABB IRB 6700 product manual](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch)

KUKA KR QUANTEC
- Tasks and intervals: cable-set greasing 10,000 h; gear oil change 20,000 h or 5 years (drain via hose at operating temperature); counterbalancing system inspection 5,000 h (pressure within −5 bar of setpoint). [third party / field guide copy of KUKA tasks] — [MaintainX](https://www.getmaintainx.com/assets/kuka/industrial-robot-kr-210-r2700-extra)
- Controller: exchange procedures exist for the external fan, PC fan and batteries; cleaning the controller is a maintenance item. [maker document] — [KUKA KR C4 operating instructions](https://www.manualslib.com/manual/3786319/Kuka-Kr-C4.html)

### (f) Live signals each controller can give, and how

#### UR10e: RTDE (Real-Time Data Exchange) — maker document

- "The RTDE interface is by default available on TCP port 30004"; "output messages at a frequency as high as the real-time control loop frequency (500 Hz on e-Series and ur-Series robots). However, if the controller lacks computational resources, it will skip some output packages"; external clients require the RTDE service to be enabled in security settings; all values also readable in URScript via `get_rtde_value("<Name>")` from 5.22.0 / 10.9.0 — [RTDE Guide](https://docs.universal-robots.com/tutorials/communication-protocol-tutorials/rtde-guide.html) [maker document]
- Control loop / system update frequency 500 Hz — [UR10e User Manual p. 19](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf); [UR12e-1300 data sheet](https://www.universal-robots.com/manuals/EN/DataSheets/UR12e-1300_techsheet_pdf_online/UR12e-1300_techsheet_en.pdf) [maker documents]
- Controller output fields most relevant to a physics/health twin (name | type | maker comment | version) — [RTDE Guide, "Robot Controller Outputs"](https://docs.universal-robots.com/tutorials/communication-protocol-tutorials/rtde-guide.html) [maker document]:

| Field | Type | Maker comment (units as written by UR) | Since |
|---|---|---|---|
| timestamp | DOUBLE | Time elapsed since the controller was started [s] | |
| target_q | VECTOR6D | Target joint positions (unit not stated) | |
| target_qd | VECTOR6D | Target joint velocities (unit not stated) | |
| target_qdd | VECTOR6D | Target joint accelerations (unit not stated) | |
| target_current | VECTOR6D | Target joint currents (unit not stated) | |
| target_moment | VECTOR6D | Target joint moments (torques) (unit not stated) | |
| actual_q | VECTOR6D | Actual joint positions | |
| actual_qd | VECTOR6D | Actual joint velocities | |
| actual_current | VECTOR6D | Actual joint currents | |
| actual_current_window | VECTOR6D | Allowed deviations from target currents | |
| actual_current_as_torque | VECTOR6D | Actual joint currents converted to torques | 5.23.0 / 10.11.0 |
| joint_control_output | VECTOR6D | Joint control currents | |
| actual_joint_voltage | VECTOR6D | Actual joint voltages [V] | |
| joint_temperatures | VECTOR6D | Temperature of each joint in degrees Celsius | |
| joint_mode | VECTOR6INT32 | Joints control modes | |
| joint_position_deviation_ratio(s) | DOUBLE / VECTOR6D | C153 or C159 protective stop if ≥ 1.0 | per-joint 5.26.3 / 10.15.0 |
| collision_detection_ratio(s) | DOUBLE / VECTOR6D | C157 or C158 protective stop if ≥ 1.0 | 5.15.0; per-joint 5.26.3 / 10.15.0 |
| actual_TCP_pose / target_TCP_pose | VECTOR6D | (x,y,z,rx,ry,rz), rotation vector | |
| actual_TCP_speed / target_TCP_speed | VECTOR6D | [m/s] and [rad/s] | |
| actual_TCP_acceleration / target_TCP_acceleration | VECTOR6D | [m/s²] and [rad/s²] | 5.23.0 / 10.11.0 |
| actual_TCP_force | VECTOR6D | Generalized forces in the TCP, payload-compensated | |
| ft_raw_wrench | VECTOR6D | Raw force/torque in tool-flange frame, not payload-compensated | 5.9.0 |
| wrench_calc_from_currents | VECTOR6D | Forces and torques derived from the joint currents | |
| tcp_force_scalar | DOUBLE | TCP force scalar [N] | |
| actual_tool_accelerometer | VECTOR3D | Tool x, y, z accelerometer values | |
| tool_temperature | DOUBLE | Tool temperature in degrees Celsius | |
| tool_output_voltage / tool_output_current | INT32 / DOUBLE | [V] / [mA] | |
| actual_main_voltage | DOUBLE | Safety Control Board: Main voltage | |
| actual_robot_voltage | DOUBLE | Safety Control Board: Robot voltage (48V) | |
| actual_robot_current | DOUBLE | Safety Control Board: Robot current | |
| io_current | DOUBLE | I/O current [mA] | |
| actual_robot_energy_consumed | DOUBLE | Robot Arm energy consumption since controller startup [Wh] | 5.23.0 / 10.11.0 |
| actual_robot_braking_energy_dissipated | DOUBLE | Robot Arm braking energy dissipated since controller startup [Wh] | 5.23.0 / 10.11.0 |
| actual_momentum | DOUBLE | Norm of Cartesian linear momentum | |
| actual_execution_time / target_execution_time | DOUBLE | Controller real-time thread execution time [ms] | |
| control_step | UINT64 | Control time steps since URControl launch | 5.26.0 / 10.13.0 |
| speed_scaling / target_speed_fraction | DOUBLE | Speed scaling of the trajectory limiter / target speed fraction | |
| time_scale_source | INT32 | Cause of time scaling (see below) | 5.17.0 |
| robot_mode | INT32 | Robot mode | |
| safety_status | INT32 | Safety status | 5.4.0 |
| safety_status_bits | UINT32 | Bits 0–11: normal, reduced, protective stopped, recovery, safeguard stopped, system e-stopped, robot e-stopped, e-stopped, violation, fault, stopped due to safety, 3PE input active | |
| robot_status_bits | UINT32 | Bits 0–3: power on, program running, teach button pressed, power button | |
| runtime_state | UINT32 | Program state | |
| elbow_position / elbow_velocity | VECTOR3D | Elbow in Cartesian base coordinates | |
| payload / payload_cog / payload_inertia | DOUBLE / VECTOR3D / VECTOR6D | [kg] / [m] / [kg·m²] (Ixx,Iyy,Izz,Ixy,Ixz,Iyz) | 5.5.0 / 5.11.0 |
| target_gravity / target_base_acceleration | VECTOR3D / VECTOR6D | [m/s²] | 5.26.0 / 10.12.0 |
| target_base_wrench | VECTOR6D | Target wrench in base frame | 5.26.0 / 10.14.0 |
| script_control_line | UINT32 | Script line in control of the robot | 5.9.0 |
| actual_digital_input_bits / actual_digital_output_bits | UINT64 | I/O bit maps | |
| standard_analog_input0/1, standard_analog_output0/1 | DOUBLE | [mA or V] | |
| encoder0_raw / encoder1_raw | INT32 | Raw external (conveyor) encoder counters | |
| output_bit/int/double registers | various | General-purpose registers | |

- Enumerations: `safety_status` 1 NORMAL, 2 REDUCED, 3 PROTECTIVE_STOP, 4 RECOVERY, 5 SAFEGUARD_STOP, 6 SYSTEM_EMERGENCY_STOP, 7 ROBOT_EMERGENCY_STOP, 8 VIOLATION, 9 FAULT, 12 AUTOMATIC_MODE_SAFEGUARD_STOP, 13 SYSTEM_THREE_POSITION_ENABLING_STOP, 14 TP_THREE_POSITION_ENABLING_STOP, 15–16 IMMI stops, 17–20 PROFIsafe states, 22 SAFETY_API_SAFEGUARD_STOP, 23 IO_PLANE_STOP. `robot_mode` 0 DISCONNECTED, 1 CONFIRM_SAFETY, 2 BOOTING, 3 POWER_OFF, 4 POWER_ON, 5 IDLE, 6 BACKDRIVE, 7 RUNNING, 8 UPDATING, 9 POWERING_OFF, 10 ARM_BOOTING, 11 ARM_UPDATING. `joint_mode` 235 RESET, 236 SHUTTING_DOWN, 238 BACKDRIVE, 239 POWER_OFF, 240 READY_FOR_POWER_OFF, 245 NOT_RESPONDING, 246 MOTOR_INITIALISATION, 247 BOOTING, 249 BOOTLOADER, 251 VIOLATION, 252 FAULT, 253 RUNNING, 255 IDLE. `runtime_state` 0 STOPPING, 1 STOPPED, 2 RUNNING, 3 PAUSING, 4 PAUSED, 5 RESUMING, 6 RETRACTING — [RTDE Guide, "Constants"](https://docs.universal-robots.com/tutorials/communication-protocol-tutorials/rtde-guide.html) [maker document]
- `time_scale_source` values: −1 other; 0 program not running; 1 speed not scaled; 2 joint torque limit reached; 3 joint acceleration limit reached; 4 power supply limit reached; 5 momentum safety limit; 6 stopping time safety limit; 7 stopping distance safety limit; 8 tool speed safety limit; 9 elbow speed safety limit; 10 joint speed safety limit; 11 smooth transition after safety state change; 12 safety-API stopping distance; 13 user tool wrench limit; 14–15 external axis; 55 joint speed reduced to respect force limiting because elbow or tool is above base — [RTDE Guide](https://docs.universal-robots.com/tutorials/communication-protocol-tutorials/rtde-guide.html) [maker document]
- Controller inputs available: speed slider mask/fraction, standard/configurable/tool digital outputs and masks, standard analog outputs, input bit/int/double registers, `external_force_torque` — [RTDE Guide, "Robot Controller Inputs"](https://docs.universal-robots.com/tutorials/communication-protocol-tutorials/rtde-guide.html) [maker document]
- Recipe frequency (protocol v2): output frequency configurable 1–500 Hz (via summary of the protocol section) — [RTDE Guide](https://docs.universal-robots.com/tutorials/communication-protocol-tutorials/rtde-guide.html) [maker document]
- Practical experience from researchers: RTDE "did not provide a reliable real-time-capable connection for data recording" without a buffer; with a buffer "No missing time samples or outliers were observed"; `target_moment` behaves as the output of the controller's inverse-dynamics feed-forward — [Gnad et al. 2026, p. 138712](https://cris.unibo.it/retrieve/776fe535-461b-46b7-9113-7f7dc2128857/GnadEtAl_Access2026_Published.pdf); [Clochiatti et al. 2024, pp. 9–10](https://air.uniud.it/retrieve/2a8573a5-4589-4c0e-92b9-14c940095023/electro-mechanical-modeling-and-identification-of-the-ur5-e-series-robot.pdf) [research papers]

- The twin can mirror the RTDE schema one-to-one for its telemetry layer; `actual_robot_voltage × actual_robot_current` gives arm electrical power, and the two Wh counters give a direct check on any energy model.
- Joint vector units (rad, rad/s, rad/s², A, Nm) follow URScript convention but are not written in the RTDE field table; label them as convention, not as a table citation.

#### ABB IRB 6700: RAPID, EGM, Robot Web Services — maker document

- RAPID `GetJointData` (RobotWare Base): reads position (deg), speed (deg/s), torque (Nm) and estimated external torque (Nm) per axis on the arm side; the same values are test signals 4000-4003 (Position, Speed, Torque, External torque) viewable in TuneMaster. — [RAPID reference 3HAC050917-001 pp.237-238, 1786](https://search.abb.com/library/Download.aspx?DocumentID=3HAC050917-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- RAPID `GetMotorTorque` (RobotWare Base) reads current motor torque; readings "vary depending on the gear friction, motor temperature etc." — [RAPID reference p.1295](https://search.abb.com/library/Download.aspx?DocumentID=3HAC050917-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- `TestSignDefine`/`TestSignRead`: 12 channels; internal samples every 0.5 ms (returned as averages for sample times under 4 ms); predefined motor-side signals (speed rad/s, torque_ref Nm, resolver_angle rad, speed_ref) are for additional axes, and robot-axis test signals beyond 4000-4003 are "available on request". — [RAPID reference pp.864-865, 1786](https://search.abb.com/library/Download.aspx?DocumentID=3HAC050917-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Externally Guided Motion, option [689-1]: UDP with Google Protobuf (`egm.proto`), "stable data exchange up to 250 Hz"; position guidance every 4 ms (4.032 ms on a real system) with 10-20 ms control lag; the `EgmRobot` feedback message carries feedBack, planned, motorState, mciState, testSignals, measuredForce, utilizationRate and CollisionInfo. — [Application manual - Externally Guided Motion 3HAC073319-001 pp.12-13, 21, 30](https://search.abb.com/library/Download.aspx?DocumentID=3HAC073319-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Robot Web Services: part of RobotWare-OS; REST over HTTP with XHTML or JSON; "no specific performance data available". — [Controller software spec p.35](https://search.abb.com/library/Download.aspx?DocumentID=3HAC050945-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- RWS limits from ABB's developer documentation: WebSocket subscriptions with priority high (immediate, only persistent RAPID variables and I/O signals, max 64 resources), medium (max delay 200 ms) and low (max delay 5 s); most calls answer in under 50 ms and no more than 20 requests per second are recommended; digest authentication against controller users; services include file, subscription, controller, users and RobotWare (I/O, RAPID, event log, configuration). — [Robot Web Services API guide](https://developercenter.robotstudio.com/api/rwsApi/) [maker document]
- PC Interface, option [616-1]: needed for PC SDK clients and RobotStudio over the LAN (not needed on the service port). — [Application manual - Controller software IRC5 p.303](https://search.abb.com/library/Download.aspx?DocumentID=3HAC050798-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- IoT Data Gateway, option [1582-1] on IRC5 ([3154-1] on OmniCore): a Windows application that publishes controller data as OPC UA or MQTT; each controller needs the option. — [Controller software spec p.78](https://search.abb.com/library/Download.aspx?DocumentID=3HAC050945-001&LanguageCode=en&DocumentPartId=&Action=Launch), [OmniCore V line spec p.8](https://search.abb.com/library/Download.aspx?DocumentID=3HAC074671-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Event log: readable from RobotStudio, Robot Web Services "or any OPC client application". — [IRC5 spec p.57](https://search.abb.com/library/Download.aspx?DocumentID=3HAC047400-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Collision signals `MotSupOn` / `MotSupTrigg` are digital outputs. — [Application manual p.280](https://search.abb.com/library/Download.aspx?DocumentID=3HAC050798-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- PROFIenergy [3021-1] is an OmniCore option for energy-saving pause modes. — [OmniCore V line spec p.118](https://search.abb.com/library/Download.aspx?DocumentID=3HAC074671-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]

#### What can be detected from controller data alone

| Fault | Signal and rate | Result | Lab or factory | Source |
|---|---|---|---|---|
| Added joint friction (foam belt), 2 levels | 130 controller signals, 500 Hz (Yu-Cobot) | AUROC 96.6 % | lab | [research paper / dataset] [voraus-AD](https://ar5iv.labs.arxiv.org/html/2311.04765) |
| Motor mis-commutation | same | AUROC 99.8 % | lab | same |
| Added axis weight 115–500 g | same | AUROC 94.1 % | lab | same |
| Collisions (foam, cables, cardboard) | same | AUROC 87.5 / 84.7 / 88.3 % | lab | same |
| Unstable base platform | same | AUROC 96.1 % | lab | same |
| Mean over 12 anomaly types | same | 93.6 % (best baseline 87.4 %) | lab | same |
| RV reducer eccentric-bearing fault and aged reducer (Hyundai YS080, axis 4) | 3-phase motor current, external Hall sensors, 12.8 kHz | 96.7 % classification (10 observations per class) | lab | [research paper] [Sensors 2020, 20(23), 6845](https://www.mdpi.com/1424-8220/20/23/6845) |
| Servo-motor bearing inner-race fault (Robostar R004, axis 3) | 1 phase current, external sensor, 5 kHz; 8 loads × 10 speeds, 2,748 cycles | 81.5–93.0 % test accuracy depending on method | lab | [research paper] [Mathematics 2023, 11(2), 398](https://www.mdpi.com/2227-7390/11/2/398) |
| Dragging brake / joint degradation (ABB IRB 6400R) | controller joint torque, about 10 Hz | torque +100 to +119 %; no threshold proposed | factory part, lab test | [research paper] [Applied Sciences 2020, 10(21), 7883](https://www.mdpi.com/2076-3417/10/21/7883) |
| Mechanical failures in an automotive fleet (5 failed, 16 healthy robots, up to 3 years) | per-joint torque disturbance (commanded minus measured), about 5 Hz | health-indicator global score 0.70, monotonicity 0.61; no lead time or false-alarm rate reported | factory | [research paper] [arXiv 2608.30804](https://arxiv.org/html/2608.30804v1) |
| Protective stops and grip loss (UR3) | joint currents, temperatures, speeds via MODBUS / RTDE | dataset only | not stated | [dataset] [UCI UR3 CobotOps](https://archive.ics.uci.edu/dataset/963/ur3+cobotops) |

- Confounding: temperature and load change friction as much as or more than wear, so detection needs the same test motion at known temperature and payload. [research paper] — [Bittencourt and Axelsson, abstract](https://www.aminer.org/pub/558c9d02e4b00c3c48e347ea/modeling-and-experiment-design-for-identification-of-wear-in-a-robot-joint)
- NIST's four-level view: controller data (positions, velocities, currents, temperatures) "is not the direct measurement" of tool accuracy degradation, so an external tool-position measurement is added for a quick health check. [research paper] — [NIST](https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=922364)
- Built-in maker supervision that already uses controller data only: UR friction model checks (C331) and protective-stop counter (C163); ABB motion supervision (50204), motor-current deviation warnings (34303 / 34304), cyclic brake check (37230 / 37231), battery 2-month warning (38213), DC-link warnings (34401 / 34405), temperature warnings (34307, 34256); KUKA IxT overload warning (26104) and intermediate-circuit warnings (26107 / 26108). [maker document] — [UR Error Codes Directory](https://www.universal-robots.com/manuals/EN/PDF/Shared/ErrorCodes/ErrorCodes.pdf), [ABB IRC5 trouble shooting](https://library.e.abb.com/public/e6617595547fc6c2c1257cc5004451bd/Operating%20manual_Trouble%20shooting_3HAC020738-001_revK_en.pdf), [KUKA KR C4 p.160](https://www.manualslib.com/manual/3786319/Kuka-Kr-C4.html?page=160)

### (g) Public datasets

There is no public run-to-failure dataset for a UR10e or a heavy-arm gearbox. The open sets below cover smaller arms with planted (seeded) faults.

| Dataset | Robot | Signals | Rate | Faults / conditions | Size | Licence | URL |
|---|---|---|---|---|---|---|---|
| NIST "Degradation Measurement of Robot Arm Position Accuracy" [dataset] | UR5 | per joint: position, velocity, current, acceleration, torque, temperature; tool x, y, z from NIST 7-D sensor | controller 125 Hz | no faults; payload 1.6 / 4.5 lb, half / full speed, cold start; 3 repeats; 18 CSV files | not stated | none stated (NIST public page) | https://www.nist.gov/el/intelligent-systems-division-73500/degradation-measurement-robot-arm-position-accuracy |
| UCI "UR3 CobotOps" [dataset] | UR3 | joint currents, temperatures, speeds J0–J5, gripper current, cycle count | not stated | protective stops, grip losses; 7,409 rows, 20 features, missing values | 1.7 MB | CC BY 4.0 | https://archive.ics.uci.edu/dataset/963/ur3+cobotops |
| AURSAD [dataset] | UR3e + OnRobot screwdriver | robot controller and screwdriver signals | 100 Hz | 2,045 samples: normal 1,420; damaged screw 221; extra component 183; missing screw 218; damaged thread 3 | 6.4 GB | CC BY 4.0 | https://zenodo.org/records/4487073 |
| voraus-AD [dataset] | Yu-Cobot, 6 axes, pick and place | 130 signals: 78 mechanical (targets, encoder positions, torques incl. joint torque sensors) and 52 electrical (motor currents, voltages, supply / brake / robot voltage); no temperatures | 500 Hz (also 100 Hz version) | 1,367 normal and 755 anomalous samples in 12 classes (added friction, mis-commutation, added axis weight, collisions, unstable platform, gripping errors, cable on robot) | 5.3 GB (500 Hz), 1.1 GB (100 Hz) | CC BY-NC-SA 4.0 (non-commercial) | https://github.com/vorausrobotik/voraus-ad-dataset |
| UR5 Cross-Task Anomaly Detection Dataset [dataset] | UR5 (CB3) | joint positions, velocities, motor currents; four tasks | 125 Hz | added mass, increased joint resistance, tool-centre-point offset | 1.47 GB | CC BY 4.0 | https://zenodo.org/records/24983460 |
| Industrial Robot Telemetry Dataset [dataset] | 7-axis industrial robot | joint motion and energy | not stated | normal and "intentionally altered" conditions (types not described) | 269 MB | CC BY 4.0 | https://zenodo.org/records/17855686 |
| TELEMETRY UC2 sample [dataset] | 7-axis arm | speed, torque, angle per axis (21 channels) | about 1 Hz | healthy only | about 5 MB | CC BY 4.0 | https://zenodo.org/records/22117375 |
| PHM Europe 2021 data challenge [dataset] | industrial test bench built with CSEM (listed in an overview as SCARA-robot) | current, position, speed, temperature, humidity, pressure and others | not stated | fault detection, classification, root cause | not stated | CC BY-NC-SA 4.0; registration needed | https://github.com/PHME-Datachallenge/Data-Challenge-2021 |

- An overview of public degradation datasets also lists, without details: Kaggle "Genesis Demonstrator" (pick-and-place robot; acceleration, current, force, speed), UCI "Robot Execution Failures" (force, torque), UBFC "METALLICADOUR" (multi-axis robot faults; current, force, position, torque, vibration), and PHM Society gearbox challenges of 2009 and 2023 (vibration; not robots). [research paper] — [arXiv 2403.13694](https://arxiv.org/pdf/2403.13694)
- Fleet torque data with real failures exists but is proprietary (automotive fleet, 21 robots, 5 failures). [research paper] — [arXiv 2608.30804](https://arxiv.org/html/2608.30804v1)

### (h) Model and 3D file sources, and the MuJoCo-in-browser setup

#### Available robot models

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

Note the conflict: the heavy-arm research note found no KUKA KR 210 R2700-2 package in the ROS-Industrial repositories, while the MuJoCo note found one in `kroshu/kuka_robot_descriptions`. Open both repositories before deciding.

#### UR10e files in detail

**UR ROS2 description** [maker repository]
- Repository: https://github.com/UniversalRobots/Universal_Robots_ROS2_Description — default branch `rolling`, last push 2026-12-08, licence BSD-3-Clause (GitHub API metadata)
- Files for this robot: `config/ur10e/default_kinematics.yaml`, `config/ur10e/joint_limits.yaml`, `config/ur10e/physical_parameters.yaml`, `config/ur10e/visual_parameters.yaml`; identical copies under `config/ur12e/`; xacro in `urdf/ur.urdf.xacro`, `urdf/ur_macro.xacro`, `urdf/inc/ur_common.xacro`, `urdf/inc/ur_joint_control.xacro`, `urdf/inc/ur_transmissions.xacro`, `urdf/inc/ur_sensors.xacro` — [repo tree](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description/tree/rolling)
- Meshes: visual `meshes/ur10e/visual/{base,shoulder,upperarm,forearm,wrist1,wrist2,wrist3}.dae` (COLLADA); collision `meshes/ur10e/collision/{base,shoulder,upperarm,forearm,wrist1,wrist2,wrist3}.stl` — [repo tree](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description/tree/rolling/meshes/ur10e)
- Mesh offsets (m / deg): base yaw 180; shoulder yaw 180; upper_arm z 0.1762, roll 90, yaw −90; forearm z 0.0393, roll 90, yaw −90; wrist_1 z −0.135, roll 90; wrist_2 z −0.12; wrist_3 y −0.0005, z −0.1168, roll 90 — [config/ur10e/visual_parameters.yaml](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description/blob/rolling/config/ur10e/visual_parameters.yaml)
- Licence wording: newer meshes (UR8 Long, UR15, UR18, UR20, UR30, g-Series, Smart Panel) are "Graphical Documentation" under UR's own terms; "All other content is licensed under the BSD-3-Clause license" — the UR10e meshes are not in the restricted list — [README.md](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description/blob/rolling/README.md)
- Joint limits in the file: effort 330/330/150/54/54/54 Nm; velocity 120/120/180/180/180/180 °/s; position ±360° except elbow ±180° (artificially halved for planning); no acceleration limits — [joint_limits.yaml](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description/blob/rolling/config/ur10e/joint_limits.yaml)
- Masses, CoMs and inertia tensors: copied in full in section 3.
- Joint dynamics in the URDF: `<dynamics damping="0" friction="0"/>` on all six joints — [urdf/ur_macro.xacro](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description/blob/rolling/urdf/ur_macro.xacro)

**MuJoCo Menagerie `universal_robots_ur10e`** [third party]
- Repository path: https://github.com/google-deepmind/mujoco_menagerie/tree/main/universal_robots_ur10e
- File list: `ur10e.xml`, `scene.xml`, `README.md`, `CHANGELOG.md`, `LICENSE`, `ur10e.png`, and `assets/` with 20 OBJ meshes: `base_0.obj`, `base_1.obj`, `shoulder_0..2.obj`, `upperarm_0..3.obj`, `forearm_0..3.obj`, `wrist1_0..2.obj`, `wrist2_0..2.obj`, `wrist3.obj` (GitHub tree listing)
- Licence: BSD-3-Clause, "Copyright 2018 ROS Industrial Consortium" — [LICENSE](https://github.com/google-deepmind/mujoco_menagerie/blob/main/universal_robots_ur10e/LICENSE)
- Provenance: "derived from the publicly available URDF description" in ros-industrial `universal_robot` (kinetic-devel, `ur_e_description`); DAE converted to OBJ with Blender and `obj2mjcf`; "Added position-controlled actuators and joint damping and armature. Note that these values have not been carefully tuned"; requires MuJoCo 2.3.3 or later; changelog: 2022-09-07 initial release, 2026-11-01 lights moved to scene XML — [README.md](https://github.com/google-deepmind/mujoco_menagerie/blob/main/universal_robots_ur10e/README.md); [CHANGELOG.md](https://github.com/google-deepmind/mujoco_menagerie/blob/main/universal_robots_ur10e/CHANGELOG.md)
- MJCF numbers, copied from [ur10e.xml](https://github.com/google-deepmind/mujoco_menagerie/blob/main/universal_robots_ur10e/ur10e.xml):
  - Compiler/options: `angle="radian"`, `autolimits="true"`, `integrator="implicitfast"`
  - Joint defaults: range −6.28319…6.28319 rad, **armature 0.1** (all joints)
  - Actuators: `general`, `biastype="affine"`, `gainprm="5000"`, `biasprm="0 -5000 -500"` (position servo kp 5000, kv 500), ctrlrange ±6.2831
  - Class size4 (shoulder_pan, shoulder_lift): **damping 10**, forcerange ±330
  - Class size3 (elbow): **damping 5**, forcerange ±150; size3_limited range and ctrlrange ±3.1415
  - Class size2 (wrist 1–3): **damping 2**, forcerange **±56** (UR publishes 54 Nm)
  - No `frictionloss` is set on any joint

| Body | mass [kg] | inertial pos [m] | diaginertia [kg·m²] | body pos / quat |
|---|---|---|---|---|
| base | 4.0 | 0 0 0 | 0.0061063308908 0.0061063308908 0.01125 | quat 0 0 0 −1 |
| shoulder_link | 7.778 | 0 0 0 | 0.0314743 0.0314743 0.0218756 | pos 0 0 0.181 |
| upper_arm_link | 12.93 | 0 0 0.3065 | 0.423074 0.423074 0.0363656 | pos 0 0.176 0, quat 1 0 1 0 |
| forearm_link | 3.87 | 0 0 0.2855 | 0.11059 0.11059 0.0108844 | pos 0 −0.137 0.613 |
| wrist_1_link | 1.96 | 0 0.135 0 (quat 0.5 0.5 −0.5 0.5) | 0.0055125 0.00510825 0.00510825 | pos 0 0 0.571, quat 1 0 1 0 |
| wrist_2_link | 1.96 | 0 0 0.12 (quat 0.5 0.5 −0.5 0.5) | 0.0055125 0.00510825 0.00510825 | pos 0 0.135 0 |
| wrist_3_link | 0.202 | 0 0.092 0 (quat 0 1 −1 0) | 0.000204525 0.000144346 0.000144346 | pos 0 0 0.12 |

  - Other: `attachment_site` at pos 0 0.1 0; keyframe `home` qpos = −1.5708 −1.5708 1.5708 −1.5708 −1.5708 0; collision geoms are hand-made capsules/cylinder; materials black 0.033, jointgray 0.278, linkgray 0.82, urblue (0.49, 0.678, 0.8).

**STEP / CAD from UR** [maker document]
- "Robot Step file - UR10e/UR12e - e-Series": file `UR10eUR12e.step.zip`, format STEP, last modified Oct 28, 2025, login required; one file covers UR10e and UR12e; two STEP variants because of the M8 connector change at serial 20245202450; governed by UR's "Terms and Conditions for use of Graphical Documentation" (via summary) — https://www.universal-robots.com/download/mechanical-e-series/ur10eur12e/robot-step-file-ur10eur12e-e-series/
- Related UR download pages surfaced by search (not opened): JT file https://www.universal-robots.com/download/mechanical-e-series/ur10eur12e/robot-ur10eur12e-jt-file-e-series/ ; base drilling template STEP https://www.universal-robots.com/download/mechanical-e-series/ur10e/drilling-template-for-robot-base-step-ur10e-e-series/ ; control box STEP https://www.universal-robots.com/download/mechanical-e-series/control-box/control-box-3d-step-file-cb52-e-series/ ; teach pendant STEP https://www.universal-robots.com/download/mechanical-e-series/teach-pendant/standard-teach-pendant-e-series-step-file/
- Researchers' caveat on the CAD: "The available CAD models contain neither closed surfaces (and thus no volumetric information) nor density information" — [Gnad et al. 2026](https://cris.unibo.it/retrieve/776fe535-461b-46b7-9113-7f7dc2128857/GnadEtAl_Access2026_Published.pdf) [research paper]

**URSim (maker simulator)** [maker document]
- "Offline Simulator - UR Series & e-Series - UR Sim for Linux 5.26.3": file `URSim_Linux-5.26.3.140631.tar.gz` plus `.sha256`; last modified October 27, 2026; login required; tested on Linux Mint 17.1 (Ubuntu 14.04 based); install with `tar xvzf`, `./install.sh`, `start-ursim.sh`; known limits: emergency stop, setting input I/O state, collision detection and force mode do not work in the simulator; no software licence stated on the page (via summary) — https://www.universal-robots.com/download/software-ur-series/simulator-linux/offline-simulator-ur-series-e-series-ur-sim-for-linux-5263/
- Non-Linux (virtual machine) builds: https://www.universal-robots.com/download/software-ur-series/simulator-non-linux/offline-simulator-ur-series-e-series-ur-sim-for-non-linux-5263/ (surfaced by search, not opened)
- Docker image `universalrobots/ursim_e-series` (VNC UI on ports 5900/6080, `docker pull universalrobots/ursim_e-series`) — https://hub.docker.com/r/universalrobots/ursim_e-series ; setup guide https://docs.universal-robots.com/Universal_Robots_ROS2_Documentation/doc/ur_client_library/doc/setup/ursim_docker.html (both known from search-result descriptions only, pages not opened)
- UR itself points users to URSim "to evaluate the expected loads in your specific application" and "the accelerations and cycle times of the robot motions with a specific payload" — [UR10e User Manual pp. 45, 98](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf)

- Menagerie's masses (7.778 / 12.93 / 3.87 / 1.96 / 1.96 / 0.202 kg) differ from UR's current published values (7.369 / 13.051 / 3.989 / 2.1 / 1.98 / 0.615 kg) because Menagerie derives from the older ros-industrial description; for a maker-traceable twin, load Menagerie's geometry and collision shapes if convenient but overwrite inertials with the UR YAML values, and treat its damping (10/5/2), armature (0.1) and gains (5000/500) as placeholders, as its README says.
- Menagerie's armature 0.1 kg·m² is far below the reflected drive inertia implied by UR config data (6.02 / 1.92 / 0.61 kg·m², section 10), so it will under-represent joint-side inertia if left unchanged.
- Since URSim runs the real controller software (PolyScope + URControl) but lacks collision detection and force mode, it is a reference for trajectories, timing and controller-side load estimates, not for contact physics.

#### ABB IRB 6700 files in detail

- Repository: `https://github.com/ros-industrial/abb`, branch `noetic-devel`, package `abb_irb6700_support` (version 1.5.0, first release 2025-04-08, last commit to the package 2025-04-08). — [package tree](https://github.com/ros-industrial/abb/tree/noetic-devel/abb_irb6700_support), [package.xml](https://raw.githubusercontent.com/ros-industrial/abb/noetic-devel/abb_irb6700_support/package.xml) [community repository]
- Licence: Apache-2.0 (package.xml and LICENSE file); authors Michael Ripperger and Levi Armstrong (SwRI); maintained by the ROS-Industrial community, not by ABB. — [package.xml](https://raw.githubusercontent.com/ros-industrial/abb/noetic-devel/abb_irb6700_support/package.xml) [community repository]
- URDF files: `abb_irb6700_support/urdf/irb6700_235_265_macro.xacro` (and `irb6700_235_265.xacro`, plus the 200/2.60 pair). — [xacro](https://raw.githubusercontent.com/ros-industrial/abb/noetic-devel/abb_irb6700_support/urdf/irb6700_235_265_macro.xacro) [community repository]
- Meshes, all STL, split per link, with separate visual and collision sets: shared folder `meshes/irb6700/{visual,collision}/` with `base_link.stl` (515 kB visual), `link_1.stl` (747 kB), `link_5.stl` (150 kB), `link_6.stl` (117 kB), `cylinder.stl`, `piston.stl`; variant folder `meshes/irb6700_235_265/{visual,collision}/` with `link_2.stl` (447 kB), `link_3.stl` (402 kB), `link_4.stl` (507 kB). — [package tree](https://github.com/ros-industrial/abb/tree/noetic-devel/abb_irb6700_support) [community repository]
- Colours/materials: STL carries no colour; the xacro applies `material_abb_white` to every visual (RGBA 0.9254902 0.9254902 0.9058824 1, commented as RAL 9003 signal white) and yellow to collision; `abb_resources/urdf/common_colours.xacro` also defines RAL 7035 graphite white (0.7725490 0.7803922 0.7686275 1, "standard robot color May 2014 - current") and the older orange NCS 2070-Y60R (0.7372549 0.3490196 0.1607843 1). — [common_colours.xacro](https://raw.githubusercontent.com/ros-industrial/abb/noetic-devel/abb_resources/urdf/common_colours.xacro) [community repository]
- Inertial data: none; there is no `<inertial>` element on any link and every joint has `effort="0"`. Joint limits and velocities are stated to follow the ABB product specification. — [xacro](https://raw.githubusercontent.com/ros-industrial/abb/noetic-devel/abb_irb6700_support/urdf/irb6700_235_265_macro.xacro), [package.xml](https://raw.githubusercontent.com/ros-industrial/abb/noetic-devel/abb_irb6700_support/package.xml) [community repository]
- Balancer: links `cylinder` and `piston` are driven by mimic joints of joint_2 (revolute, multiplier -0.25; prismatic, multiplier 0.15), a visual approximation, not a closed kinematic loop. — [xacro](https://raw.githubusercontent.com/ros-industrial/abb/noetic-devel/abb_irb6700_support/urdf/irb6700_235_265_macro.xacro) [community repository]
- Frames: `base`, `flange`, `tool0` (tool0 rotated 90° about Y from the flange). — [xacro](https://raw.githubusercontent.com/ros-industrial/abb/noetic-devel/abb_irb6700_support/urdf/irb6700_235_265_macro.xacro) [community repository]
- Ready MuJoCo model: none in MuJoCo Menagerie. — [menagerie listing](https://github.com/google-deepmind/mujoco_menagerie) [community repository]

#### Heavy-arm candidates compared (what is public for each)

| Candidate | Datasheet | Full product spec | Full product manual (maintenance, repair) | Controller manual with electrical data | Free URDF + meshes (repo, variants, formats) | Licence of files | Inertial data in URDF | Ready MuJoCo model | Verdict |
|---|---|---|---|---|---|---|---|---|---|
| **ABB IRB 6700** (235/2.65 etc.) | Yes, [ROB0252EN_A](https://library.e.abb.com/public/a2698bc8d34a36a048257d4000330712/IRB_6700_EN.pdf) [maker document] | Yes, open: [3HAC044265-001 Rev Z, 170 pp.](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) and [OmniCore version 3HAC080365-001 Rev M, 154 pp.](https://search.abb.com/library/Download.aspx?DocumentID=3HAC080365-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] | Yes, open: [3HAC044266-001 Rev AL, 886 pp.](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] | Yes, open: [IRC5 spec 3HAC047400-001](https://search.abb.com/library/Download.aspx?DocumentID=3HAC047400-001&LanguageCode=en&DocumentPartId=&Action=Launch), [IRC5 manual 3HAC047136-001](https://search.abb.com/library/Download.aspx?DocumentID=3HAC047136-001&LanguageCode=en&DocumentPartId=&Action=Launch), [OmniCore V line spec 3HAC074671-001](https://search.abb.com/library/Download.aspx?DocumentID=3HAC074671-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] | Yes: [ros-industrial/abb `abb_irb6700_support`](https://github.com/ros-industrial/abb/tree/noetic-devel/abb_irb6700_support), variants 235/2.65 and 200/2.60, STL visual + STL collision, per link, incl. balancer cylinder/piston [community repository] | Apache-2.0 ([package.xml](https://raw.githubusercontent.com/ros-industrial/abb/noetic-devel/abb_irb6700_support/package.xml)) | None (no `<inertial>`, `effort="0"`) ([xacro](https://raw.githubusercontent.com/ros-industrial/abb/noetic-devel/abb_irb6700_support/urdf/irb6700_235_265_macro.xacro)) | None found | **Pick** |
| ABB IRB 4600 (60/2.05 etc.) | Not opened | Yes, open: [3HAC032885-001 Rev AK, 90 pp.](https://search.abb.com/library/Download.aspx?DocumentID=3HAC032885-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] | Yes, open: [3HAC033453-001 Rev AM, 456 pp.](https://search.abb.com/library/Download.aspx?DocumentID=3HAC033453-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] | Same ABB controller documents as above | Yes: [`abb_irb4600_support`](https://github.com/ros-industrial/abb/tree/noetic-devel/abb_irb4600_support), variants 60/2.05, 40/2.55, 20/2.50, DAE visual + STL collision [community repository] | Apache-2.0 | None | None found | **Medium second choice** |
| ABB IRB 2600 | Not opened | Not opened in this session (same ABB library; expected public, unverified) | Not opened | Same ABB controller documents | Yes: [`abb_irb2600_support`](https://github.com/ros-industrial/abb/tree/noetic-devel/abb_irb2600_support), 12/1.65 and 12/1.85, STL [community repository] | Apache-2.0 | None | None found | Viable but smaller than "medium" car-plant arms |
| KUKA KR QUANTEC (KR 210 R2700-2) | Product page lists data; brochure exists ([kuka.com](https://www.kuka.com/en-de/products/robot-systems/industrial-robots/kr-quantec)) [maker document] | Exists ("Spez KR QUANTEC-2", V12 dated 18.03.2025 seen only as a Scribd copy); KUKA's Download Center now points to KUKA Xpert for specifications and CAD, and an old direct kuka.com PDF link returned the Download Center with 0 results ([redirect observed](https://www.kuka.com/-/media/kuka-downloads/imported/6b77eecacfe542d3b736af377562ecaa/0000182736_en.pdf)) [maker document]; ([Scribd copy](https://www.scribd.com/document/885835520/Spez-Kr-Quantec-2-En)) [third party] | Not found open (assembly/operating instructions are in KUKA Xpert; not verified) | Not found open | **No KR 210 R2700-2 package.** [ros-industrial/kuka_experimental](https://github.com/ros-industrial/kuka_experimental) has only the older `kr210l150`, `kr150_2`, `kr150r3100_2`, `kr120r2500pro`, `kr16_2` (DAE) [community repository] | BSD in package.xml; repo Apache-2.0 | Present but CAD-derived and not physical (base_link 1572.9 kg, link_1 1385.5 kg in [kr210l150_macro.xacro](https://raw.githubusercontent.com/ros-industrial/kuka_experimental/melodic-devel/kuka_kr210_support/urdf/kr210l150_macro.xacro)) | None found (Menagerie has only `kuka_iiwa_14`) | Rejected: current model has no open URDF and no open manual |
| KUKA KR 16 / KR CYBERTECH | Not opened | Not opened | Not found open | Not found open | Only old `kr16_2` in [kuka_kr16_support](https://github.com/ros-industrial/kuka_experimental/tree/melodic-devel/kuka_kr16_support); no CYBERTECH package [community repository] | BSD | CAD-derived | None found | Rejected |
| FANUC R-2000iC/210F | Yes: [product page + datasheet PDF link](https://www.fanucamerica.com/products/robots/series/r-2000/r-2000ic-210f) (payload 210 kg, reach 2655 mm, mass 1090 kg, ±0.05 mm, average power 3 kW, wrist moments 1360/1360/735 Nm, wrist inertia 225.4/225.4/196 kg·m²) [maker document] | No separate full specification found | No: the product page links only the datasheet, controller flyer and brochure; no manuals [maker document] | Only a controller product-info flyer linked | Yes: [`fanuc_r2000ic_support`](https://github.com/ros-industrial/fanuc/tree/noetic-devel/fanuc_r2000ic_support) with `r2000ic210f` xacro (mesh folders 125l, 165f, 210l, 270f), STL [community repository] | BSD | None | None found (Menagerie has only `fanuc_crx5ia`) | Good datasheet (publishes wrist inertia and average power) but no open maintenance data |
| FANUC R-2000iD | Not opened | Not found | Not found | Not found | No package in [ros-industrial/fanuc](https://github.com/ros-industrial/fanuc) [community repository] | n/a | n/a | None | Rejected |
| FANUC M-20iD/25, M-710iC | Not opened | Not found | Not found | Not found | `fanuc_m20ib_support` (m20ib25), `fanuc_m20ia_support`, `fanuc_m710ic_support` (m710ic50, m710ic45m), STL; no M-20iD package ([repo](https://github.com/ros-industrial/fanuc)) [community repository] | BSD | None | None | Rejected for the same manual gap |
| Yaskawa GP180 | Not opened | Not opened | Partly: Yaskawa's public knowledge base has per-type "Maintenance Inspection Schedule", "Grease Procedure (PM)", "Battery Replacement", "Parts" and "Alignment Mark Locations" articles for GP180, readable without login; the grease article names Molywhite RE No.00 and Alvania EP grease 2, with details in images ([GP180 section](https://knowledge.motoman.com/hc/en-us/sections/23819070198935-GP180), [grease article](https://knowledge.motoman.com/hc/en-us/articles/27536931640722-Grease-Procedure-PM-GP180-YR-1-06VX180-A00-Manipulator)) [maker document] | Not opened | Yes: [`motoman_gp180_support`](https://github.com/ros-industrial/motoman/tree/noetic-devel/motoman_gp180_support), gp180 and gp180_120, STL; URDF carries joint effort limits (8237.59 / 10419.57 / 7453.05 / 1671.05 / 1081.18 / 926.73 Nm for S/L/U/R/B/T) ([xacro](https://raw.githubusercontent.com/ros-industrial/motoman/noetic-devel/motoman_gp180_support/urdf/gp180_macro.xacro)) [community repository] | BSD-3-Clause | None | None found | **Runner-up heavy arm** (best non-ABB mix of open maintenance articles + URDF) |
| Yaskawa GP25 | Not opened | Not opened | Knowledge-base grease procedure exists ([GP25 article](https://knowledge.motoman.com/hc/en-us/articles/29023317991314-Grease-Procedure-PM-GP25-YR-1-06VXH25-A00-Manipulator)) [maker document] | Not opened | Yes: [`motoman_gp25_support`](https://github.com/ros-industrial/motoman/tree/noetic-devel/motoman_gp25_support), gp25 / gp25_12 / gp25_20, DAE [community repository] | BSD-3-Clause | None | None found | Alternative medium arm |

#### MuJoCo in the browser: recommendation

- Feasible today: use the official `@mujoco/mujoco` npm package (Apache-2.0, MuJoCo 4.1.0, single-thread build) directly from the React and three.js app.
- Give MuJoCo a mesh-free physics model per arm; render separate compressed GLB meshes in three.js driven by `data.xpos` / `data.xquat`.
- Get joint torque from `mj_inverse` (`qfrc_inverse`) on the planned motion; use forward `mj_step` with servo actuators only where a fault's visible effect is needed.
- Robots: Menagerie UR10e as is; heavy arm built from FANUC's official R-2000iC/210F description (or KUKA KR 210 R2700-2), both Apache-2.0 with inertial data. ABB IRB 6700 has no inertial data.
- Keep a TypeScript recursive Newton-Euler routine plus a recorded replay as the stage fallback.

#### Step list for the recommended setup

1. Spike (half a day): `npm install @mujoco/mujoco@4.1.0` in a Vite project; load the Menagerie UR10e XML with visual geoms and mesh assets removed; confirm in Chrome and Safari on a MacBook that `mj_step`, `mj_inverse`, `mj_setConst` and writes to `dof_frictionloss`, `dof_damping`, `actuator_forcerange`, `body_mass` behave.
2. Benchmark in that spike: 20 model instances, 2 ms timestep, `implicitfast`, contacts disabled; record ms per step and steps per frame at 60 fps in both browsers. Decide main thread or worker from the result.
3. Build the heavy arm offline in Python MuJoCo: expand the FANUC (or KUKA) xacro; add the `<mujoco><compiler .../></mujoco>` block; load and save MJCF; add `position` or `pid` actuators with `forcerange` from the effort limits; add `armature`, `damping`, small non-zero `frictionloss`; replace collision meshes with primitives or drop collisions; check total mass and gravity torques against the datasheet.
4. Convert visual meshes (DAE or OBJ) to per-link GLB with decimation and Draco or Meshopt compression; keep each link's origin at the body frame.
5. Add a payload body on each flange, and a slack joint on the joints where backlash will be demonstrated.
6. App loop: fixed 2 ms step with a capped catch-up loop; per arm either set `qpos, qvel, qacc` from the trajectory and call `mj_inverse`, or set `ctrl` and call `mj_step`; then copy `xpos`/`xquat` to three.js groups; hand `qfrc_inverse` or `qfrc_actuator` and `qvel` to the electricity, heat and wear layer.
7. Degradation controls: plain writes to the model arrays; after mass, inertia or armature changes save state, call `mj_setConst`, restore state.
8. Hardening: exact version pin; `dispose()` wrappers for every WASM object; service-worker caching of WASM and meshes; watchdog that switches to recorded replay if init fails or a state goes non-finite; third-party licence notices.
9. Cross-check: implement RNEA in TypeScript from the same masses and inertias and compare with `qfrc_inverse` on test motions (frictionless case should match closely).

#### Risks and fallbacks

| Risk | Likelihood (researcher's judgement) | Fallback |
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

#### Fallback options compared (the researcher's own assessment, not a published comparison)

Honest pros and cons for a demo that must be reliable on stage:

| Option | For | Against |
|---|---|---|
| MuJoCo WASM (`@mujoco/mujoco`), single-thread | Official, Apache-2.0, exact torques, live parameter edits, no server, no special headers, works offline once cached | 5.9 MB WASM to download, bindings still labelled WIP, manual memory management, Safari not explicitly tested |
| Hand-written RNEA in TypeScript | A few hundred lines, zero dependencies, deterministic, trivially fast, nothing to load; gives torque for a known motion exactly | Inverse dynamics only: no forward simulation, so no "arm lags or fails because torque ran out", no backlash dynamics; friction and saturation must be added by hand; must be validated against MuJoCo offline |
| pinocchio-js | RNEA and forward dynamics from URDF, small binary | Single maintainer, very low adoption, no frictionloss, actuator or backlash model |
| Rapier or Jolt | Mature WASM engines, good for boxes on conveyors | No documented way to read true joint torque; maximal-coordinate joints by default; not designed for robot dynamics accuracy |
| MuJoCo on a server plus WebSocket | Full native MuJoCo, any feature, official viewer exists | Needs a server and venue network; latency and connection loss are the classic stage failures; cost scales with viewers |
| Pre-recorded replay | Cannot fail; torques computed offline by native MuJoCo | Not interactive; parameter sliders would be fake unless several variants are pre-computed |

### (i) Document list

#### UR10e documents

| Title | URL | What it contains |
|---|---|---|
| UR10e Technical specification (updated November 2026) [maker document] | https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/ | Current one-page datasheet: payload, reach, joint ranges/speeds, F/T sensor, IP, noise, weight, control box and pendant data. Its dimension drawing appears to be from another model. |
| UR12e-1300 Technical Data Sheet (updated November 2026) [maker document] | https://www.universal-robots.com/manuals/EN/DataSheets/UR12e-1300_techsheet_pdf_online/UR12e-1300_techsheet_en.pdf | Same arm under the Generation 7 name: 615 W max / 350 W average, 500 Hz, correct dimension drawing, payload-vs-CoG curve, base and tool flange drawings. |
| Technical Specifications Robot Arm (e-Series), SW 10.15 HTML [maker document] | https://www.universal-robots.com/manuals/EN/HTML/SW10_15/Content/guide-inst_man_e-series/tech_spec_unified_robotArm_e-series.htm | Unified table for UR3e-540 / UR7e-920 / UR12e-1300 including moving mass and base size (read via summary). |
| Collective data sheet e-Series/UR20/UR30 (published December 2024; URL says 11_2023) [maker document] | https://www.universal-robots.com/media/1829346/11_2023_collective_data-sheet.pdf | Side-by-side specs incl. cleanroom class by speed, 615/350 W, control box PSU output 1500 W, cable options and weights. |
| UR10e technical details, update 19 Sept 2019 (10 kg version) [third party host of maker document] | https://pocc-techpark.media.uconn.edu/wp-content/uploads/sites/2880/2020/10/UR10e_technical_details_ur10e_en.pdf | Original 10 kg datasheet: 615 W max average / 350 W typical, cleanroom 5, 17 safety functions, older control box size. |
| UR10e User Manual, PolyScope 5, SW 5.26 (711-039-00) [maker document] | https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf | Tech specs, mounting and stand loads, mains electrical table, I/O electrical specs, payload rules, safety limits, stopping time/distance graphs (10 kg and 12.5 kg), storage, maintenance, declarations, environmental test certificate, safety functions table. |
| e-Series Service Handbook, SW 5.26 / 10.12 [maker document] | https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf | Inspection plans, cleaning, tools, joint disassembly/assembly (screw and clamp), torque tables, joint verification, robot type validation, zeroing, dual robot calibration overview, robot cable, control box service, software, log viewer, LEDs/fuse, robot stop guidance. |
| Joint Replacement Manual e-Series (738-379-00) [maker document] | https://www.universal-robots.com/manuals/EN/PDF/Shared/joint-manual_e-Series_online/738-379-00_e-Series_e-Series_en_Global.pdf | Shorter joint replacement guide: handling, mounting orientations, torque values, clamp/screw procedures, robot type validation. |
| Kinematic Calibration User Manual (e-Series, UR Series), PolyScope 5 [maker document] | https://www.universal-robots.com/manuals/EN/PDF/SW5_26/rck-og-PDF_combined_online/UR%20Calibration%20Manual%20Combined.pdf | Dual Robot Calibration kits, mounting angles, network setup, procedure, acceptance criteria, Go/NoGo check, troubleshooting, calibration.conf reset, key-waypoint program correction. |
| Calibration manual download page [maker document] | https://www.universal-robots.com/download/manuals-e-seriesur-series/calibration/calibration-manual-e-series-ur-series/ | Landing page for the calibration manual (surfaced by search, not opened). |
| Error Codes Directory, All Robots, PolyScope 5.26 [maker document] | https://www.universal-robots.com/manuals/EN/PDF/Shared/ErrorCodes/ErrorCodes.pdf | 171 pages of C-codes with explanation and suggestion text; legacy codes C1–C2xx and e-Series codes C259–C749. |
| Error code C510 page (PolyScope X, SW 10.10) [maker document] | https://www.universal-robots.com/manuals/EN/HTML/SW10_10/Content/prod-err-codes/topics/CODE_510.html | Temperature limit violation sub-codes for joint, gear and house temperatures. |
| DH Parameters for calculations of kinematics and dynamics [maker document] | https://www.universal-robots.com/articles/ur/application-installation/dh-parameters-for-calculations-of-kinematics-and-dynamics/ | Nominal DH parameters, link masses, centres of mass and (UR10e and larger) inertia matrices for all UR models. |
| Max. joint torques (CB3 and e-Series) [maker document] | https://www.universal-robots.com/articles/ur/robot-care-maintenance/max-joint-torques-cb3-and-e-series/ | Joint size per axis for each model and max torque per size. |
| Real-Time Data Exchange (RTDE) Guide [maker document] | https://docs.universal-robots.com/tutorials/communication-protocol-tutorials/rtde-guide.html | Port, rate, full input/output field list with types and comments, enumerations, protocol packages. |
| Universal_Robots_ROS2_Description [maker repository] | https://github.com/UniversalRobots/Universal_Robots_ROS2_Description | URDF/xacro, `config/ur10e/*.yaml` (kinematics, joint limits, masses, CoMs, inertia tensors, mesh offsets), DAE visual and STL collision meshes; BSD-3-Clause. |
| MuJoCo Menagerie — universal_robots_ur10e [third party] | https://github.com/google-deepmind/mujoco_menagerie/tree/main/universal_robots_ur10e | MJCF `ur10e.xml`, `scene.xml`, 20 OBJ meshes, untuned damping/armature/gains; BSD-3-Clause (ROS-Industrial copyright). |
| Robot STEP file UR10e/UR12e e-Series [maker document] | https://www.universal-robots.com/download/mechanical-e-series/ur10eur12e/robot-step-file-ur10eur12e-e-series/ | STEP CAD of the arm (login required; UR Graphical Documentation terms). |
| URSim for Linux 5.26.3 (UR Series & e-Series) [maker document] | https://www.universal-robots.com/download/software-ur-series/simulator-linux/offline-simulator-ur-series-e-series-ur-sim-for-linux-5263/ | Free offline PolyScope/URControl simulator (login required), install steps and known limitations. |
| URSim e-Series Docker image [maker repository] | https://hub.docker.com/r/universalrobots/ursim_e-series | Containerised URSim with VNC UI (known from search description only). |
| Gnad et al., "A Complete Set of Physically Consistent Dynamics Parameters for the Universal Robots UR5e and UR10e", IEEE Access 14, 2026 [research paper] | https://cris.unibo.it/retrieve/776fe535-461b-46b7-9113-7f7dc2128857/GnadEtAl_Access2026_Published.pdf | Four UR10e and two UR5e identified: link inertias, gear ratio 101, UR-config torque constants and drive inertias, per-robot Coulomb/viscous friction. |
| Mamedov & Mikhel, "Practical Aspects of Model-Based Collision Detection", Front. Robot. AI 7:571574, 2020 [research paper] | https://pmc.ncbi.nlm.nih.gov/articles/PMC7805958/ | UR10e (10 kg) identified drive gains, reflected inertia, viscous/Coulomb/offset friction, link parameters. |
| Clochiatti et al., "Electro-mechanical modeling and identification of the UR5 e-series robot", Robotica, 2024 [research paper] | https://air.uniud.it/retrieve/2a8573a5-4589-4c0e-92b9-14c940095023/electro-mechanical-modeling-and-identification-of-the-ur5-e-series-robot.pdf | UR5e motor/reducer inertia, torque constants, direction-dependent friction, electrical power model, joint hardware discussion (size-3 joints shared with UR10e elbow). |
| Petrone, Ferrentino, Chiacchio, "The Dynamic Model of the UR10 Robot and its ROS2 Integration", arXiv:2502.11940, 2025 [research paper] | https://arxiv.org/abs/2502.11940 | UR10 drive gains and nonlinear friction-current parameters. |
| Raviola et al., "Effects of Temperature and Mounting Configuration on the Dynamic Parameters Identification of Industrial Robots", Robotics 10(3):83, 2021 [research paper] | https://www.mdpi.com/2218-6581/10/3/83 | UR3/UR5 torque constants, G = 101, change of viscous friction with joint temperature, mounting effects. |
| Madsen, "Joint Dynamics and Adaptive Feedforward Control of Lightweight Industrial Robots", PhD thesis, Aarhus University, 2020 (includes Madsen et al., Control Engineering Practice 101:104462) [research paper] | https://openbooks.kb.dk/au/catalog/download/384/258/1331?inline=1 | UR-co-supervised work on UR5e joints: sensors per joint, friction as a function of velocity, load and temperature, stiffness, hysteresis, kinematic error. |
| UR forum: drive gains / joint_sizeX.conf location [third party] | https://forum.universal-robots.com/t/i-want-to-get-the-drive-gains-of-ur16e-about-the-joint-motor/18534 | Community pointer to `.urcontrol/joint_sizeX.conf` `torque_constant` field (no values). |

#### ABB documents and heavy-arm model sources

| Title | URL | What it contains |
|---|---|---|
| Product specification - IRB 6700 (IRC5), 3HAC044265-001 Rev Z (2026) | https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch | Variants, weight, foundation loads, environment, noise, power consumption, dimensions, load diagrams, wrist torque, inertia limits, TCP acceleration, ranges, ISO 9283, speeds, options, colours, lifetime factors |
| Product specification - IRB 6700 (OmniCore), 3HAC080365-001 Rev M (2026) | https://search.abb.com/library/Download.aspx?DocumentID=3HAC080365-001&LanguageCode=en&DocumentPartId=&Action=Launch | Same structure for OmniCore; OmniCore power figures; base plate; tool flange drawings |
| Product manual - IRB 6700, 3HAC044266-001 Rev AL (2026-09) | https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch | Installation, maintenance schedule, expected component life, oil change and inspection procedures, repair (motors, gearboxes, arms, wrist, balancer, harness, SMB), component weights, calibration, type A/B motors |
| IRB 6700 data sheet ROB0252EN_A (Nov 2013) | https://library.e.abb.com/public/a2698bc8d34a36a048257d4000330712/IRB_6700_EN.pdf | Summary specs, base footprint, supply, ISO-cube power, marketing reliability claims |
| Product specification - Controller IRC5, 3HAC047400-001 Rev AO | https://search.abb.com/library/Download.aspx?DocumentID=3HAC047400-001&LanguageCode=en&DocumentPartId=&Action=Launch | Supply voltage/tolerance/frequency, fusing, transformers, environment, supervision functions, Connected Services options |
| Product manual - IRC5, 3HAC047136-001 Rev AI | https://search.abb.com/library/Download.aspx?DocumentID=3HAC047136-001&LanguageCode=en&DocumentPartId=&Action=Launch | Power connection, line fusing by robot, RCD, drive system layout, function tests, spare parts |
| Product specification - OmniCore V line RW 7, 3HAC074671-001 Rev V | https://search.abb.com/library/Download.aspx?DocumentID=3HAC074671-001&LanguageCode=en&DocumentPartId=&Action=Launch | Supported manipulators, supply, fusing, drive system types and ratings, environment, altitude, options |
| Product manual - OmniCore V250XT, 3HAC073447-001 Rev G | https://search.abb.com/library/Download.aspx?DocumentID=3HAC073447-001&LanguageCode=en&DocumentPartId=&Action=Launch | Controller installation and maintenance (downloaded, not mined in detail) |
| Product manual - OmniCore V400XT, 3HAC081697-001 Rev L | https://search.abb.com/library/Download.aspx?DocumentID=3HAC081697-001&LanguageCode=en&DocumentPartId=&Action=Launch | Controller installation and maintenance (downloaded, not mined in detail) |
| Operating manual - Trouble shooting IRC5, 3HAC020738-001 Rev K (2010) | https://library.e.abb.com/public/e6617595547fc6c2c1257cc5004451bd/Operating%20manual_Trouble%20shooting_3HAC020738-001_revK_en.pdf | Full event-log list with descriptions, consequences, causes and actions |
| Application manual - Controller software IRC5, 3HAC050798-001 Rev Z | https://search.abb.com/library/Download.aspx?DocumentID=3HAC050798-001&LanguageCode=en&DocumentPartId=&Action=Launch | Collision Detection, Connected Services agent, PC Interface, sockets, multitasking |
| Product specification - Controller software IRC5, 3HAC050945-001 Rev AG | https://search.abb.com/library/Download.aspx?DocumentID=3HAC050945-001&LanguageCode=en&DocumentPartId=&Action=Launch | Option list and numbers, Service Information System, Robot Web Services, IoT Data Gateway |
| Application manual - Controller software OmniCore RW 7, 3HAC066554-001 Rev Z | https://search.abb.com/library/Download.aspx?DocumentID=3HAC066554-001&LanguageCode=en&DocumentPartId=&Action=Launch | OmniCore equivalents (downloaded, not mined in detail) |
| Application manual - Externally Guided Motion, 3HAC073319-001 Rev L | https://search.abb.com/library/Download.aspx?DocumentID=3HAC073319-001&LanguageCode=en&DocumentPartId=&Action=Launch | EGM rates, protobuf message contents, configuration |
| Technical reference manual - RAPID Instructions, Functions and Data types, 3HAC050917-001 Rev AC | https://search.abb.com/library/Download.aspx?DocumentID=3HAC050917-001&LanguageCode=en&DocumentPartId=&Action=Launch | GetJointData, GetMotorTorque, TestSignDefine, testsignal constants |
| Technical reference manual - System parameters RW 6, 3HAC050948-001 Rev AD | https://search.abb.com/library/Download.aspx?DocumentID=3HAC050948-001&LanguageCode=en&DocumentPartId=&Action=Launch | Parameter definitions for motion supervision, motors, brakes (definitions only; robot values are not in it) |
| Product specification - Motor Units and Gear Units, 3HAC040147-001 Rev AA | https://search.abb.com/library/Download.aspx?DocumentID=3HAC040147-001&LanguageCode=en&DocumentPartId=&Action=Launch | ABB MU 80-400 motor and brake data (proxy for axis motors) |
| Product specification - Robot stopping distances according to ISO 10218-1, 3HAC048645-001 Rev AG | https://search.abb.com/library/Download.aspx?DocumentID=3HAC048645-001&LanguageCode=en&DocumentPartId=&Action=Launch | Category 0/1 stopping distances and times per robot, including IRB 6700; phase-out note |
| Technical reference manual - Lubrication in gearboxes, 3HAC042927-001 Rev AG (2023), third-party mirror | https://www.manualslib.com/manual/3604231/Abb-M98.html?page=70 | Oil type, article number and amount per axis for all ABB robots (ABB's own copy needs login) |
| Robot Web Services API guide (ABB Developer Center) | https://developercenter.robotstudio.com/api/rwsApi/ | REST/WebSocket protocol, subscription priorities, limits, authentication |
| ros-industrial/abb, package abb_irb6700_support | https://github.com/ros-industrial/abb/tree/noetic-devel/abb_irb6700_support | URDF/xacro, STL meshes, Apache-2.0 |
| Product specification - IRB 4600, 3HAC032885-001 Rev AK | https://search.abb.com/library/Download.aspx?DocumentID=3HAC032885-001&LanguageCode=en&DocumentPartId=&Action=Launch | IRB 4600 equivalents of the robot specification |
| Product manual - IRB 4600, 3HAC033453-001 Rev AM | https://search.abb.com/library/Download.aspx?DocumentID=3HAC033453-001&LanguageCode=en&DocumentPartId=&Action=Launch | IRB 4600 maintenance, repair, calibration |
| FANUC R-2000iC/210F product page | https://www.fanucamerica.com/products/robots/series/r-2000/r-2000ic-210f | Datasheet values, wrist moments and inertia, average power; no manuals |
| Yaskawa Motoman knowledge base, GP180 | https://knowledge.motoman.com/hc/en-us/sections/23819070198935-GP180 | Maintenance inspection schedules, grease procedures, battery replacement, parts lists |
| KUKA KR QUANTEC product page | https://www.kuka.com/en-de/products/robot-systems/industrial-robots/kr-quantec | Variant list, KR C5 controller, links to Download Center |

#### Component catalogues and papers used in the physics cookbook

| Short name | Document | URL |
|---|---|---|
| HD-CSG/CSF | Harmonic Drive LLC, "Component Set CSG/CSF" catalogue incl. Engineering Data (58 pp.) [maker catalogue] | https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf |
| RV-N | Nabtesco "RV N Series" catalogue CAT.140829 rev 008 (60 pp., distributor-hosted copy) [maker catalogue] | https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf |
| 1FK7 | Siemens "1FK7 Synchronous Motors, Configuration Manual 12/2006", 6SN1197-0AD16-0BP1 [maker catalogue] | https://cache.industry.siemens.com/dl/files/106/28683106/att_110828/v1/PFK7S_1206_en.pdf |
| ABB-MU | ABB "Product specification – Motor Units and Gear Units", 3HAC040147-001 rev AA [maker catalogue] | https://search.abb.com/library/Download.aspx?DocumentID=3HAC040147-001&LanguageCode=en&Action=Launch |
| ABB-6700-PS | ABB "Product specification IRB 6700", 3HAC044265-001 rev Z [maker catalogue] | https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&Action=Launch |
| ABB-6700-PM | ABB "Product manual IRB 6700", 3HAC044266-001 rev AL [maker catalogue] | https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&Action=Launch |
| ABB-IRC5-PS | ABB "Product specification Controller IRC5", 3HAC047400-001 rev AO [maker catalogue] | https://search.abb.com/library/Download.aspx?DocumentID=3HAC047400-001&LanguageCode=en&Action=Launch |
| UR-UM | Universal Robots "UR10e User Manual, PolyScope 5" and e-Series error-code list [maker catalogue] | https://www.universal-robots.com/download/ |
| maxon-KI | maxon "Key information" (motor theory section of the catalogue, Nov 2014) [maker catalogue] | https://www.maxongroup.com/medias/sys_master/root/8815460712478/DC-EC-Key-Information-14-EN-42-50.pdf |
| Clochiatti 2024 | Clochiatti, Scalera, Boscariol, Gasparetto, "Electro-mechanical modeling and identification of the UR5 e-series robot", Robotica 42 (2024) 2430–2452, open access [research paper] | https://doi.org/10.1017/S0263574724000833 |

#### Documents used for failure scenarios, codes and procedures

| Title | URL | What it contains |
|---|---|---|
| UR Error Codes Directory, all robots, edition 5.26 | https://www.universal-robots.com/manuals/EN/PDF/Shared/ErrorCodes/ErrorCodes.pdf | Used for failure scenarios, codes and procedures |
| UR Service Handbook e-Series (text read was the SW 5.26 / 10.12 edition; the PDF path found by search is the SW5_19 folder, same file name) | https://www.universal-robots.com/manuals/EN/PDF/SW5_19/service-manual_e-series/e-Series_Service_Manual_en.pdf | Used for failure scenarios, codes and procedures — portal page for the 5.26 PDFs: https://www.universal-robots.com/manuals/EN/HTML/SW5_26/Content/Landingpages/Web/LandingPDF.htm |
| UR10e User Manual, PolyScope 5, SW 5.26 (exact PDF path not verified; portal page as above) | https://www.universal-robots.com/manuals/EN/HTML/SW5_26/Content/Landingpages/Web/LandingPDF.htm | Used for failure scenarios, codes and procedures |
| ABB Product manual IRB 6700, 3HAC044266-001 rev. AL (2026) | https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch | Used for failure scenarios, codes and procedures |
| ABB Product specification IRB 6700, 3HAC044265-001 | https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch | Used for failure scenarios, codes and procedures |
| ABB Operating manual, Trouble shooting IRC5, 3HAC020738-001 rev. K (2010; event numbers are stable but newer RobotWare adds more) | https://library.e.abb.com/public/e6617595547fc6c2c1257cc5004451bd/Operating%20manual_Trouble%20shooting_3HAC020738-001_revK_en.pdf | Used for failure scenarios, codes and procedures |
| ABB Product specification Controller IRC5, 3HAC047400-001 | https://search.abb.com/library/Download.aspx?DocumentID=3HAC047400-001&LanguageCode=en&DocumentPartId=&Action=Launch | Used for failure scenarios, codes and procedures |
| ABB Technical reference manual, System parameters, 3HAC050948-001 (same ABB library link pattern; this ID's link was not opened) | https://search.abb.com/library/Download.aspx?DocumentID=3HAC050948-001&LanguageCode=en&DocumentPartId=&Action=Launch | Used for failure scenarios, codes and procedures |
| KUKA KR C4 Operating Instructions (BA KR C4 GI V4 en, 2011), copy on ManualsLib | https://www.manualslib.com/manual/3786319/Kuka-Kr-C4.html | Used for failure scenarios, codes and procedures |
| Harmonic Drive reducer catalogue (CSG/CSF engineering data section) | https://www.harmonicdrive.net/_hd/content/documents1/reducer_catalog.pdf | Used for failure scenarios, codes and procedures |
| Nabtesco RV-N series catalogue (linked from product page) | https://precision.nabtesco.com/en/products/detail/RV-N | Used for failure scenarios, codes and procedures |

Cost and statistics sources are listed row by row in appendix (j).

### (j) Full cost and factory-context table

Dealer listings, guides and surveys are third party; "maker" is a maker document; "official statistics" and "official" are government or industry-body data. "Snippet only" means the researcher saw only a search-result extract.

| Item | Value or range | Currency/unit | Year | Source |
|---|---|---|---|---|
| **Robots** | | | | |
| UR10e new, web-shop list (arm + control box + pendant weights listed) | 35,736 | EUR excl. VAT | 2026 | [dealer listing] https://unchainedrobotics.de/en/products/robot/cobot/universal-robots-ur10e-2 |
| UR10e new, reseller estimate | 45,000–60,000 | USD | 2025 | [third-party guide] https://standardbots.com/blog/universal-robot-price |
| FANUC R-2000iC/210F, new unused surplus | 29,000 | EUR EXW excl. VAT | 2026 listing (built 2023) | [dealer listing] https://www.machineseeker.ie/fanuc-r2000ic%2F210f/i-21856993 |
| KUKA KR 210 R2700-2, new, KR C4 | 23,275 (was 28,860) | EUR excl. VAT | 2026 listing (built 2021) | [dealer listing] https://www.machineseeker.com/mss/kuka+kr+210 |
| ABB IRB 6700-235/2.65, new unused, 24-month warranty | 13,900–15,900 | EUR EXW excl. VAT | 2026 listing (built 2019) | [dealer listing] https://www.machineseeker.com/abb-roboter+6700+235%2F265/i-23325866 |
| Average value per industrial robot installed worldwide (derived) | about 30,800 | USD | 2025 | [official statistics] https://ifr.org/img/worldrobotics/Executive_Summary_WR_2026_-_Industrial_Robots.pdf |
| Complete cobot cell | 40,000–150,000 | USD | 2025 | [third-party guide] https://standardbots.com/blog/universal-robot-price |
| Cobot arm share of deployed cell cost | 40–50 | % | 2026 | [third-party guide] https://grabarobot.com/blog/universal-robots-price-guide-2026/ |
| Cobot palletising cell, turnkey from | 85,000 | USD | 2026 | [maker] https://robotiq.com/solutions/palletizing |
| **Parts and service** | | | | |
| UR joint Size 4 (base/shoulder), new | 8,850–9,119 | USD | 2026 | [dealer listing] https://automationdistribution.com/universal-robots-joint-size-4/ |
| UR joint Size 3 (elbow), new | 6,523–7,816 | USD | 2026 | [dealer listing] https://automationdistribution.com/universal-robots-joint-size-3/ |
| UR joint Size 2 (wrist), new | 6,254–6,507 | USD | 2026 | [dealer listing] https://automationdistribution.com/universal-robots-joint-size-2-wrist-2-ur10e/ |
| UR e-Series Size 4 joint: repair / replacement service | 2,882 / 6,925 | USD | 2026 | [dealer listing] https://automationdistribution.com/universal-robots-joint-replacement-e-series-size-4 |
| UR control box (UR10e, excl. pendant) | 8,357–9,862 | USD | 2026 | [dealer listing] https://automationdistribution.com/universal-robots-controller-box-ur5-ur10e-excluding-tp/ |
| UR e-Series teach pendant | 3,465 | USD | 2026 | [dealer listing] https://automationdistribution.com/universal-robots-teach-pendant-e-series/ |
| UR safety control board | 4,829 | USD | 2026 | [dealer listing] https://automationdistribution.com/universal-robots-safety-control-board-cb5-5/ |
| UR dual calibration tool | 17,260 | USD | 2026 | [dealer listing] https://automationdistribution.com/universal-robots-dual-calibration-tool-ur-series-and-ur10e-ur12e-ur16e/ |
| ABB robot servo motor (aftermarket, 3HAC040656-002) | 3,709 | USD | 2026 | [dealer listing] https://www.inrobots.shop/products/abb-3hac040656-002-abb-servo-motors |
| ABB manipulator harness axes 1–4 (aftermarket, IRB 6600/7600) | 1,990 | USD | 2026 | [dealer listing] https://www.inrobots.shop/products/abb-3hac14940-1-cable-wire-irb-6600 |
| Heavy-robot teach pendants (aftermarket: KUKA SmartPAD-2 / ABB FlexPendant / FANUC iPendant used) | 1,599 / 1,999 / 2,300 | USD | 2026 | [dealer listing] https://www.inrobots.shop/products/00-291-556-smartpad-2 |
| FANUC servo drive A06B-6240-H308 (aftermarket) | 5,221 | USD | 2026 | [dealer listing] https://www.inrobots.shop/products/fanuc-a06b-6240-h308-servo-drives |
| Field service technician (US integrator) | 115–150 per hour; 8 h minimum; x1.2 / x1.5 / x2 overtime; 550 priority fee | USD | 2025 | [price list] https://goinfinitum.com/wp-content/uploads/2025/05/Infinitum-Service-labor-Rates-5-2025.pdf |
| ABB IRB 6700 annual inspection time | 20 | minutes | 2013 | [maker] https://library.e.abb.com/public/a2698bc8d34a36a048257d4000330712/IRB_6700_EN.pdf |
| **Downtime** | | | | |
| Automotive, large plant | 2,300,000 | USD per hour | 2024 | [survey] https://assets.new.siemens.com/siemens/assets/api/uuid:1b43afb5-2d07-47f7-9eb7-893fe7d0bc59/TCOD-2024_original.pdf |
| FMCG | 36,000 | USD per hour | 2024 | [survey] same Siemens report |
| SME manufacturers, top end | 150,000 | USD per hour | 2024 | [survey] same Siemens report |
| Cross-industry typical (ABB Value of Reliability, n=3,215) | about 125,000 | USD per hour | 2023 | [survey via guide] https://reliamag.com/topics/guides/industrial-downtime-cost-benchmarks |
| Heavy industry / food and beverage / discrete (approximate, aggregator) | 187,500 / 30,000–50,000 / 10,000–50,000 | USD per hour | 2024–2026 | [third-party guide] https://reliamag.com/topics/articles/cost-unplanned-downtime-manufacturing |
| Incidents and hours lost per large plant | 25 incidents and 27 h per month; 326 h per year | count / hours | 2024 | [survey] Siemens report |
| Mean recovery time per incident | 81 (49 in 2019) | minutes | 2024 | [survey] Siemens report |
| **Energy** | | | | |
| US industrial electricity, annual average | 8.51 | US cents/kWh | 2025 | [official statistics] https://www.eia.gov/electricity/monthly/epm_table_grapher.php?t=epmt_5_3 |
| US industrial electricity, Jan–Sep | 9.14 | US cents/kWh | 2026 | [official statistics] same EIA table |
| US industrial by state (New Mexico low, Hawaii high; California 24.17, Texas 6.99, Michigan 9.43) | 6.18–40.89 | US cents/kWh | Sep 2026 | [official statistics] https://www.eia.gov/electricity/monthly/epm_table_grapher.php?t=epmt_5_6_a |
| EU-27 non-household, 500–1,999 MWh band, excl. VAT | 0.1800 | EUR/kWh | H1 2026 | [official statistics] https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Electricity_price_statistics |
| Germany, same band, excl. VAT (provisional) | 0.2058 (H2 2025: 0.2264) | EUR/kWh | H1 2026 | [official statistics] Eurostat nrg_pc_205 API (URL in section 5) |
| UR10e power, typical / maximum | 350 / 615 | W | 2020 / 2026 | [maker] https://pocc-techpark.media.uconn.edu/wp-content/uploads/sites/2880/2020/10/UR10e_technical_details_ur10e_en.pdf |
| ABB IRB 6700 power, ISO cube | 2.85 | kW | 2013 | [maker] https://library.e.abb.com/public/a2698bc8d34a36a048257d4000330712/IRB_6700_EN.pdf |
| FANUC R-2000iC/210F average power | 3 | kW | 2026 | [maker] https://www.fanucamerica.com/products/robots/series/r-2000/r-2000ic-210f |
| Energy saving from velocity/acceleration tuning, KUKA KR210 (measured) | 16.4–32 | % | 2019 | [academic paper] https://iris.unimore.it/bitstream/11380/1193865/1/RCIM_final.pdf |
| Energy saving from smoother acceleration (Chalmers, lab) | 30–40 (+5–10 multi-robot) | % | 2015 | [academic/press] https://spectrum.ieee.org/robots-with-smooth-moves-are-more-efficient |
| **Lifetimes and resale** | | | | |
| ABB IRB 6700 design MTBF | 400,000 | hours | 2013 | [maker] ABB datasheet (URL above) |
| ABB IRB 6700 gearbox oil change / gear inspection-overhaul | 20,000 h / 8 years at 3 shifts | hours / years | 2014 | [maker] https://library.e.abb.com/public/5b6d380748837739c1257d0a0033bc87/External_IRB%206700%20Low%20Line_June%202014.pdf |
| Yaskawa maintenance interval | 6,000 | servo hours | 2026 | [maker] https://www.motoman.com/en-us/about/blog/steps-for-proactive-robot-reliability-and-safety |
| UR official service-life hours | none stated (30,000 h denied by UR staff) | hours | 2021 | [maker forum] https://forum.universal-robots.com/t/operating-hours-counter-ur/16286 |
| Used KUKA KR 210 R2700 (KRC4, 2014–2017) | 11,000–13,500 | EUR excl. VAT | 2026 | [dealer listing] https://www.machineseeker.com/mss/kuka+kr+210 |
| Used KUKA KR 210 (KRC2, 2004–2007) | 3,200–7,500 | EUR excl. VAT | 2026 | [dealer listing] same page |
| Used UR cobots, all models | 10,000–40,000 | USD | 2025 | [third-party guide] https://standardbots.com/blog/universal-robot-price |
| Germany tax useful life, industrial robots (AfA Maschinenbau 5.1) | 6 | years | table of 2001, in force | [official] BMF AfA-Tabelle Maschinenbau (URL in section 7) |
| US MACRS default for property without class life | 7 (GDS) / 12 (ADS) | years | 2025 returns | [official] https://www.irs.gov/publications/p946 |
| US bonus depreciation / Section 179 limit | 100% / 2,500,000 | % / USD | 2025 | [official] https://www.irs.gov/publications/p946 |
| **Factory context** | | | | |
| UR10e payload / reach / ambient / humidity | 12.5 kg / 1300 mm / 0–50 °C / ≤90% RH | — | 2026 | [maker] https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/ |
| Cobot palletising rate; pallet formats | up to 13 cycles/min; 48x40 in, 1200x800, 1200x1000 mm | — | 2026 | [maker] https://robotiq.com/solutions/palletizing |
| EPAL Euro pallet | 800 x 1,200 x 144 mm; 25 kg; 1,500 kg load | — | 2026 | [standards body] https://www.epal-pallets.org/eu-en/load-carriers/epal-euro-pallet |
| ABB IRB 6700 payload / reach / mass / base / ambient / supply | 150–300 kg / 2.6–3.2 m / 1,250–1,280 kg / 1004x720 mm / +5 to +50 °C / 200–600 V 50/60 Hz | — | 2013 | [maker] ABB datasheet (URL above) |
| FANUC R-2000iC/210F payload / reach / mass | 210 kg / 2655 mm / 1,090 kg | — | 2026 | [maker] FANUC America (URL above) |
| Robots per spot-welding station | up to 8 | robots | 1990s–2000s | [maker] https://library.e.abb.com/public/ffeef958455c7a67c1256ddd00347088/04-09m185.pdf |
| Body-shop size (case studies, snippet only) | about 150 (Jaguar XF) to 330 (Mercedes A-class); 3,900 spot welds per body | robots | 2000s | [third-party] https://www.automate.org/robotics/case-studies/growing-the-a-class-in-a-robot-park |
| Body-in-white takt (GAC Yichang, snippet only) | 46 | seconds | 2020s | [maker] https://www.abb.com/global/en/areas/robotics/applications/spot-welding |
| Global installations / stock | 603,307 / 5,079,078 | units | 2025 | [official statistics] IFR executive summary (URL above) |
| Installations: electronics / automotive / metal and machinery | 142,235 / 138,429 / 108,571 | units | 2025 | [official statistics] IFR executive summary |
| Automotive robot density: Germany / US / Japan / China | 1,311 / 1,287 / 1,248 / 938 | robots per 10,000 employees | about 2019–2020 | [official statistics] https://ifr.org/ifr-press-releases/news/us-robot-density-in-car-industry-ranks-7th-worldwide |
| Manufacturing robot density: Korea / Germany / US / China / world | 1,220 / 449 / 307 / 166 / 132 | robots per 10,000 employees | 2024 | [third-party report of IFR] https://www.therobotreport.com/ifr-reports-robot-density-increase-across-europe-asia-americas/ |
