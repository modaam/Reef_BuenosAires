# Universal Robots UR10e (e-Series, 12.5 kg) — data pack for a physically correct digital twin and maintenance model

Research date: 11 December 2026. All maker documents were opened on that date; versions are stated per source.

**Source tags used throughout**
- `[maker document]` = Universal Robots (UR) datasheet, manual, support article or docs page on universal-robots.com / docs.universal-robots.com
- `[maker repository]` = GitHub repository owned by UniversalRobots
- `[research paper]` = peer-reviewed paper, thesis or arXiv preprint
- `[third party]` = anything else (Google DeepMind Menagerie, third-party-hosted copies, etc.)

**How each source was read (matters for trust)**
- Read directly as text/PDF by me (highest confidence): UR10e datasheet Nov 2026, UR12e-1300 datasheet Nov 2026, UR10e "technical details" 2019 sheet, collective datasheet (Dec 2024), UR10e User Manual SW 5.26, e-Series Service Handbook SW 5.26/10.12, Error Codes Directory 5.26, Joint Replacement Manual, Kinematic Calibration User Manual, RTDE guide (raw HTML), GitHub raw files (ROS2 description, MuJoCo Menagerie), Gnad et al. 2026, Clochiatti et al. 2024, Mamedov & Mikhel 2020 (tables from raw HTML), Madsen 2020 thesis.
- Read through an automated page summariser (medium confidence, flagged `(via summary)` below): UR DH-parameter article, UR max-joint-torque article, UR unified e-Series tech-spec HTML page, UR STEP download page, URSim download page, C510 error page, Raviola et al. 2021, Petrone et al. 2025. Where possible these were cross-checked against a directly-read source.

**Naming note that affects everything below.** In the current UR line-up the 12.5 kg / 1300 mm e-Series arm is sold both as "UR10e" (PolyScope 5 / CB5 documentation) and as "UR12e" / "UR12e-1300" (Generation 7 / PolyScope X documentation). UR's own files treat them as the same mechanics: the STEP download is "UR10e/UR12e", the service-manual torque table is "UR10e / UR12e / UR16e", the DH article heads its table "UR10e/UR12e" (via summary), and the ROS2 description `config/ur12e/*.yaml` files are byte-identical to `config/ur10e/*.yaml` (I diffed them). The serial-number key in the UR10e Declaration of Incorporation reads "0 = UR10e, 1 = UR12e, 2 = UR10e (12kg payload)" — [UR10e User Manual SW 5.26, p. 231](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document].

---

## 1. Identity: payload, reach, weight, footprint, mounting, repeatability, IP, noise, materials, cables, tasks

### Takeaway
The UR10e is a 6-axis collaborative arm rated 12.5 kg payload (since May 2021; 10 kg before), 1300 mm reach, ±0.05 mm repeatability (ISO 9283), IP54, Ø190 mm footprint, about 33.3–33.5 kg including cable, mountable in any orientation. UR's own documents disagree with each other on weight, noise, elbow range and the number of safety functions; the conflicts are listed below and must not be silently resolved.

### Cited Findings
- Payload 12.5 kg / 27.6 lbs; reach 1300 mm / 51.2 in; 6 rotating joints — [UR10e Technical specification, "Updated November 2026"](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document]
- Payload stated as "10 kg / 22 lb or 12.5 kg / 27.5 lb" depending on unit; "You can verify the payload capacity of your robot by checking the label on the robot arm" — [UR10e User Manual SW 5.26, pp. 18, 97](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- "Effective May 2021: UR10e specification improvement to 12.5kg maximum payload." — [UR10e User Manual SW 5.26, Declaration of Incorporation, p. 231](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Rated payload depends on centre-of-gravity offset; the published curve holds 12.5 kg out to roughly 100–120 mm CoG offset and falls to roughly 9.5–10 kg at 350 mm (read from a graph, so approximate) — [UR12e-1300 Technical Data Sheet, Nov 2026, p. 2](https://www.universal-robots.com/manuals/EN/DataSheets/UR12e-1300_techsheet_pdf_online/UR12e-1300_techsheet_en.pdf) [maker document]
- "Payloads above 10kg are extended horizontally away from the elbow joint"; "Movement with high payload is with tool oriented vertically downward"; higher payload "can cause the robot to move at reduced speeds and lower acceleration" — [UR10e User Manual SW 5.26, p. 97](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Pose repeatability per ISO 9283: ±0.05 mm — [UR10e Technical specification Nov 2026](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document]
- Maximum TCP speed 4 m/s (2026 datasheet); "Typical TCP speed 1 m/s" (2019 sheet) — [UR10e Technical specification Nov 2026](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document]; [UR10e technical details, "UPDATE 190919"](https://pocc-techpark.media.uconn.edu/wp-content/uploads/sites/2880/2020/10/UR10e_technical_details_ur10e_en.pdf) [third party host of a maker document]
- Weight including cable: **33.3 kg / 73.5 lbs** — [UR10e Technical specification Nov 2026](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) and "Robot arm weight 33.3 kg / 73.5 lb" in [UR10e User Manual SW 5.26, p. 18](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]; contradicted by **33.5 kg / 73.9 lbs** in [collective data sheet, "Published December 2024"](https://www.universal-robots.com/media/1829346/11_2023_collective_data-sheet.pdf), [UR12e-1300 data sheet Nov 2026](https://www.universal-robots.com/manuals/EN/DataSheets/UR12e-1300_techsheet_pdf_online/UR12e-1300_techsheet_en.pdf) and the [2019 sheet](https://pocc-techpark.media.uconn.edu/wp-content/uploads/sites/2880/2020/10/UR10e_technical_details_ur10e_en.pdf)
- Moving mass (no base) 26.1 kg / 57.5 lb and "Base size: Size 4" for UR12e-1300 (via summary) — [Technical Specifications Robot Arm (e-Series), SW 10.15 HTML](https://www.universal-robots.com/manuals/EN/HTML/SW10_15/Content/guide-inst_man_e-series/tech_spec_unified_robotArm_e-series.htm) [maker document]
- Footprint Ø190 mm; base flange bolt circle Ø170 mm with 4 × Ø8.4 holes, Ø120 inner feature, Ø8 pin hole and Ø8×13 slot — [UR12e-1300 data sheet p. 2](https://www.universal-robots.com/manuals/EN/DataSheets/UR12e-1300_techsheet_pdf_online/UR12e-1300_techsheet_en.pdf); [UR10e User Manual p. 42](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Base fixing: four M8 strength-class 8.8 bolts tightened to 20 Nm ("Torque values have been updated SW 5.18"); re-mounting accuracy via ISO 2338 Ø8 h6 pins — [UR10e User Manual p. 43](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Tool flange EN ISO 9409-1-50-4-M6; four M6 class 8.8 bolts tightened to 8 Nm; Ø6 pin hole — [UR10e datasheet](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/); [UR10e User Manual p. 47](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Mounting: "Any orientation" — [UR10e datasheet](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/); "mounted sideways, upside-down or in an angle (±45°)" — [Joint Replacement Manual e-Series, ch. 4](https://www.universal-robots.com/manuals/EN/PDF/Shared/joint-manual_e-Series_online/738-379-00_e-Series_e-Series_en_Global.pdf) [maker document]
- Stand requirement: "minimum resonance frequency of 45 Hz". Base loads for stand design (worst case × safety factor 2.5), as extracted from the manual's two tables. During category 0/1/2 stops: Mz 990 Nm, Fz 1700 N, Mxy 1460 Nm, Fxy 1160 N. During normal operation: Mz 830 Nm, Fz 1450 N, Mxy 860 Nm, Fxy 860 N. (The PDF text layer printed the numbers out of column order — "990 1700 UR10e 1460 1160" — so the column assignment should be re-checked visually against the PDF before use.) — [UR10e User Manual pp. 45–46](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- IP classification: arm IP54, teach pendant IP54, control box IP44 — [UR10e datasheet Nov 2026](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document]
- Cleanroom (ISO 14644-1), UR10e arm: "Class 5 at ≤ 40%*, Class 6 at 80%*" (*velocity and payload); control box class 6 — [collective data sheet, Published December 2024](https://www.universal-robots.com/media/1829346/11_2023_collective_data-sheet.pdf) [maker document]. Older statement: arm class 5, control box class 6 — [2019 sheet](https://pocc-techpark.media.uconn.edu/wp-content/uploads/sites/2880/2020/10/UR10e_technical_details_ur10e_en.pdf). The Nov 2026 UR10e and UR12e datasheets no longer list a cleanroom class.
- Noise: arm "< 65 dB(A)" — [UR10e datasheet Nov 2026](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/), [collective sheet Dec 2024](https://www.universal-robots.com/media/1829346/11_2023_collective_data-sheet.pdf); contradicted by "Robot Arm: Less than 60 dB(A); Control Box: Less than 50 dB(A)" — [UR10e User Manual SW 5.26, p. 18](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) and "< 60 dB(A)" in [UR12e-1300 data sheet](https://www.universal-robots.com/manuals/EN/DataSheets/UR12e-1300_techsheet_pdf_online/UR12e-1300_techsheet_en.pdf) [maker documents]
- Materials: "Aluminum, plastic, steel" (datasheet); "Aluminium, PC/ASA plastic" (manual); arm "is composed of aluminium tubes, articulated by six joints" — [UR10e datasheet](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/); [UR10e User Manual pp. 6, 18](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Cables: robot arm cable 6 m / 236 in standard; teach pendant cable 4.5 m / 177 in. Robot cable options: standard PVC 1, 2, 3, 6, 12 m × Ø12.1 mm; high-flex PUR 6 and 12 m × Ø13.4 mm or Ø14.6 mm — [UR10e User Manual p. 19](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Robot cable limits: "maximum robot cable connection from the robot arm to the Control Box is 12 meter"; only permitted extension is one 6 m high-flex cable plus one 3 m high-flex cable — [e-Series Service Handbook SW 5.26/10.12, §5.3.1](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker document]
- Cable gross weights: standard 6 m 2 kg, 12 m 3.25 kg; high-flex 6 m 2.3 kg, 12 m 4.5 kg — [collective data sheet Dec 2024, p. 2](https://www.universal-robots.com/media/1829346/11_2023_collective_data-sheet.pdf) [maker document]
- Tool connector M8 8-pin female; robots "with serial no. 20245202450 or higher" have the female M8 connector (earlier units male), hence two STEP variants (via summary) — [UR STEP download page](https://www.universal-robots.com/download/mechanical-e-series/ur10eur12e/robot-step-file-ur10eur12e-e-series/) [maker document]
- Integrated tool-flange force/torque sensor: force range ±100.0 N, precision ±5.0 N, accuracy ±5.5 N; torque range ±10.0 Nm, precision ±0.2 Nm, accuracy ±0.5 Nm — [UR10e datasheet Nov 2026](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document]
- Tool I/O: 2 digital in, 2 digital out, 2 analog in or 1 × RS-485; supply 12/24 V, 2 A dual pin / 1 A single pin — [UR10e datasheet Nov 2026](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document]
- Link geometry from the datasheet drawing (mm): base-to-shoulder 180.7, upper arm 612.7, forearm 571.55, wrist offsets 119.85 and 174.15, reach radius R1300, base Ø190 — [UR12e-1300 data sheet p. 2](https://www.universal-robots.com/manuals/EN/DataSheets/UR12e-1300_techsheet_pdf_online/UR12e-1300_techsheet_en.pdf) [maker document]
- Control box (standard, CB5): 460 × 449 × 254 mm, 12 kg, powder-coated steel, IP44; 16 DI, 16 DO, 2 AI, 2 AO, 4 quadrature digital inputs; Modbus TCP, EtherNet/IP adapter, PROFINET device, PROFIsafe, ROS/ROS2; Ethernet 1 Gb/s, USB 2.0, USB 3.0, Mini DisplayPort — [UR10e datasheet Nov 2026](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document]. The 2019 sheet gave 475 × 423 × 268 mm — [2019 sheet](https://pocc-techpark.media.uconn.edu/wp-content/uploads/sites/2880/2020/10/UR10e_technical_details_ur10e_en.pdf)
- Teach pendant: 300 × 231 × 50 mm, 1.6 kg including 1 m cable, 1280 × 800 px, IP54 — [UR10e datasheet Nov 2026](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document]
- Safety functions: "23 configurable safety functions" (Nov 2026 datasheet), "21 configurable safety functions" (User Manual SW 5.26), "17 configurable safety functions" (2019 sheet and Dec 2024 collective sheet); all PLd Category 3 per EN ISO 13849-1; each safety function PFH < 1.8E-07 — [datasheet](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/); [User Manual pp. 18, 240](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf); [collective sheet](https://www.universal-robots.com/media/1829346/11_2023_collective_data-sheet.pdf) [maker documents]
- Intended use / typical tasks, maker wording: "intended for industrial use, to handle tools/end effectors and fixtures, or to process or transfer components or products"; the manual names palletizing as the typical high-payload case. Not for food-contact/hygienic use ("UR joint grease leaks, and can also be released as vapor") — [UR10e User Manual pp. 15–16, 97](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]

### Differences: 12.5 kg UR10e versus the older 10 kg UR10e
- Rated payload 10 kg → 12.5 kg, "Effective May 2021" — [User Manual p. 231](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- The manual carries two separate stopping time/distance data sets: "Robot Scenario 1: 10 kg" and "Robot Scenario 2: 12.5 kg" (graphs only, no tabulated numbers) — [User Manual §14.2, pp. 190–198](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Elbow joint hardware changed: "Using size 3 joints manufactured before November 12, 2020, as a replacement for any UR10e size 3 elbow joint (either UR10e with 12,5kg max. payload or UR10e with 10kg max. payload) may damage the housing"; older size-3 spares may only go into UR5e — [Service Handbook, "Important Notice about Size 3 Joint on UR10e", p. 52–53](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker document]
- Reach (1300 mm), repeatability (±0.05 mm), joint ranges/speeds, footprint, F/T sensor figures and 615 W/350 W power figures are the same on the 2019 (10 kg) sheet and later 12.5 kg sheets — [2019 sheet](https://pocc-techpark.media.uconn.edu/wp-content/uploads/sites/2880/2020/10/UR10e_technical_details_ur10e_en.pdf); [collective sheet Dec 2024](https://www.universal-robots.com/media/1829346/11_2023_collective_data-sheet.pdf)
- Differences to the CB3-generation UR10 (10 kg, not e-Series), for completeness: DH d1 0.1273 vs 0.1807 m, a2 −0.612 vs −0.6127, a3 −0.5723 vs −0.57155, d4 0.163941 vs 0.17415, d5 0.1157 vs 0.11985, d6 0.0922 vs 0.11655; link masses 7.1/12.7/4.27/2/2/0.365 kg vs 7.369/13.051/3.989/2.1/1.98/0.615 kg (via summary for the article; the current RTDE page states only the 500 Hz e-Series rate and gives no CB3 figure) — [UR DH article](https://www.universal-robots.com/articles/ur/application-installation/dh-parameters-for-calculations-of-kinematics-and-dynamics/) [maker document]; CB3 masses confirmed in [config/ur10/physical_parameters.yaml](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description/blob/rolling/config/ur10/physical_parameters.yaml) [maker repository]

### Inferences
- For a twin, treat "UR10e (12.5 kg)" and "UR12e-1300" as one mechanical model with one parameter set; the difference is controller generation (CB5/PolyScope 5 vs CB7/PolyScope X) and documentation, not arm geometry or mass (basis: identical ROS2 config files, shared STEP file, shared torque table).
- The 33.3 vs 33.5 kg and 60 vs 65 dB(A) conflicts cannot be resolved from the documents; pick one and store the other as an alternative with its source.
- The dimension drawing printed on the Nov 2026 **UR10e** datasheet shows numbers (243.5, 213.2, 85.35, 151.8, 128, R500) that do not match the UR10e DH parameters and a chart titled "UR12e payload curve"; it looks like a template error. Use the UR12e-1300 sheet's drawing, which matches the DH parameters.

### Gaps
- Per-application "typical tasks" list for the UR10e on the product web page: the current product pages I could reach describe only UR12e and series-level marketing; no UR10e task list was found.
- Sum of UR-published link masses (29.104 kg, without base) does not match the "moving mass (no base) 26.1 kg" figure; UR does not explain the difference.

---

## 2. Per joint: size class, range, speed, torque, gear, motor, brake, encoder, mass

### Takeaway
UR publishes joint size class, working range, maximum speed and maximum joint torque. It does not publish gear type/ratio, motor type, brake type, encoder type/resolution or individual joint masses in its datasheets or manuals; what is known about those comes from hints in UR manuals/error codes and from research papers (gear ratio 101:1 taken from UR controller config files, strain-wave gears, PMSM motors, two absolute encoders per joint).

### Cited Findings

| Joint | Size class | Working range | Max speed | Max joint torque |
|---|---|---|---|---|
| Base (J0) | Size 4 | ±360° | ±120°/s | 330 Nm |
| Shoulder (J1) | Size 4 | ±360° | ±120°/s | 330 Nm |
| Elbow (J2) | Size 3 | ±360° (datasheet) / ±160° (user manual) | ±180°/s | 150 Nm |
| Wrist 1 (J3) | Size 2 | ±360° | ±180°/s | 54 Nm |
| Wrist 2 (J4) | Size 2 | ±360° | ±180°/s | 54 Nm |
| Wrist 3 (J5) | Size 2 | ±360° | ±180°/s | 54 Nm |

- Ranges and speeds — [UR10e Technical specification Nov 2026](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document]
- Elbow range conflict: "± 360 ° for all joints except Elbow ± 160 °" — [UR10e User Manual SW 5.26, p. 18](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]; the ROS2 description notes "due to the physical construction of the robot, it's impossible to rotate the 'elbow_joint' over more than approx +- 1 pi (the shoulder lift joint gets in the way)" and limits it to ±180° — [config/ur10e/joint_limits.yaml](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description/blob/rolling/config/ur10e/joint_limits.yaml) [maker repository]
- Joint sizes and torque by size: Size 0 = 9 Nm, Size 1 = 28 Nm, Size 2 = 54 Nm, Size 3 = 150 Nm, Size 4 = 330 Nm; UR10/UR10e/UR12e = Size 4, 4, 3, 2, 2, 2. Caveat from UR: "The torque values are for the joint itself. You cannot use the full value in your application." (via summary; article dated 26 Aug 2015) — [Max. joint torques, UR support article](https://www.universal-robots.com/articles/ur/robot-care-maintenance/max-joint-torques-cb3-and-e-series/) [maker document]. Same numbers as `max_effort` 330/330/150/54/54/54 — [joint_limits.yaml](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description/blob/rolling/config/ur10e/joint_limits.yaml) [maker repository]
- "acceleration limits are not publicly available" — [joint_limits.yaml](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description/blob/rolling/config/ur10e/joint_limits.yaml) [maker repository]
- "During stopping motion, the joints are allowed to exceed the maximum nominal operating torque." — [UR10e User Manual p. 45](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Internal joint torque limit: "Exceeding the internal joint torque limit (each joint) results in a Cat 0 Stop… not accessible to the user; it is a factory setting" (value not given) — [UR10e User Manual, Safety Functions Table, p. 241](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Brake: "Each joint brake has a friction clutch that enables movement during high forced torque"; "The brake inside each joint is not designed for manual release"; do not back-drive "more than 160 degrees to ensure the robot can find its original physical position" — [Service Handbook §5.2.1](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker document]. Error texts name a "brake solenoid" and "brakepin" (C740A30 "The brake solenoid could not be detected"; C73 "Brake test failed during selftest, check brakepin") — [Error Codes Directory 5.26](https://www.universal-robots.com/manuals/EN/PDF/Shared/ErrorCodes/ErrorCodes.pdf) [maker document]
- Brake release counter exists: C284A21 "Brake release count reached limit … The joint can no longer release the brakes"; C284A22 "Brake release count is close to the limit, remaining brake releases: {unsigned}" (limit value not published) — [Error Codes Directory 5.26](https://www.universal-robots.com/manuals/EN/PDF/Shared/ErrorCodes/ErrorCodes.pdf) [maker document]
- Encoders: error texts describe a magnetic joint encoder — C74A1 "Readhead misalignment, ring damaged or external magnetic field present", C74A64 "Signal low =Too far from magnetic ring" — plus a separate motor encoder (C25 "Motor Encoder index missing", C263/C341/C375 "Motor Encoder") — [Error Codes Directory 5.26](https://www.universal-robots.com/manuals/EN/PDF/Shared/ErrorCodes/ErrorCodes.pdf) [maker document]. "Very strong magnetic fields can damage the robot" — [User Manual p. 33](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf)
- Per-joint sensing on the e-Series, from a UR-co-supervised industrial PhD: each joint has "a three-phase Permanent Magnet Synchronous Machine (PMSM) as well as a strain-wave transmission" and measures "the angular position of the input axle, the angular position of the output axle, the phase currents of the PMSM, and the temperature"; "two absolute rotary encoders per joint, one at each side of the transmission" — [Madsen, "Joint Dynamics and Adaptive Feedforward Control of Lightweight Industrial Robots", PhD thesis, Aarhus University, 2020, pp. 12–13, 50](https://openbooks.kb.dk/au/catalog/download/384/258/1331?inline=1) [research paper]
- Gear ratio: "the known gear ratios iG = 101 (the same gear ratio for all joint sizes)"; "values of the lumped rotor inertia of the motors for the different joint sizes are stated in the config files of the UR robots" — [Gnad et al., IEEE Access 14:138706–138721, 2026, pp. 138712–138713](https://cris.unibo.it/retrieve/776fe535-461b-46b7-9113-7f7dc2128857/GnadEtAl_Access2026_Published.pdf) [research paper]. Also "G = 101" for UR3/UR5 (via summary) — [Raviola et al., Robotics 10(3):83, 2021](https://www.mdpi.com/2218-6581/10/3/83) [research paper]. Contradicted by "all joints use a 100:1 reduction gear in the form of a HFUS-2SH strain wave gearing produced by Harmonic Drive AG" (size 3 identified as HFUS-25-2SH, size 1 as HFUS-14-2SH, from catalogue matching and teardown photos) — [Clochiatti et al., Robotica 2024, doi 10.1017/S0263574724000833, p. 10](https://air.uniud.it/retrieve/2a8573a5-4589-4c0e-92b9-14c940095023/electro-mechanical-modeling-and-identification-of-the-ur5-e-series-robot.pdf) [research paper]
- UR10e motor torque constants and drive inertia (taken by the authors from UR config files, not identified): k_m = 119.68, 119.68, 98.32, 107.56, 107.56, 107.56 mNm/A (joints 1–6); drive inertia referred to the gearbox output Θ_D = 6.020, 6.020, 1.915, 0.612, 0.612, 0.612 kg·m² — [Gnad et al. 2026, Table 5](https://cris.unibo.it/retrieve/776fe535-461b-46b7-9113-7f7dc2128857/GnadEtAl_Access2026_Published.pdf) [research paper]
- Motor make (inference by the authors, not confirmed by UR): UR robots "are equipped with custom brushless AC motors manufactured by Kollmorgen", powered "from a 48 VDC bus" — [Clochiatti et al. 2024, p. 16](https://air.uniud.it/retrieve/2a8573a5-4589-4c0e-92b9-14c940095023/electro-mechanical-modeling-and-identification-of-the-ur5-e-series-robot.pdf) [research paper]
- Location of the maker values: controller folder `.urcontrol`, files `joint_sizeX.conf` with a `torque_constant` field (community post on the UR forum, no values given) — [UR forum thread 18534](https://forum.universal-robots.com/t/i-want-to-get-the-drive-gains-of-ur16e-about-the-joint-motor/18534) [third party]
- Joint-to-joint fasteners for UR10e/UR12e/UR16e: Base→J0, J0→J1, J1→upper arm, upper arm→J2, J2→elbow counterpart, elbow counterpart→lower arm: 4.0 Nm, hex key 4 mm; lower arm→J3, J3→J4, J4→J5, J5→tool F/T sensor: 3.0 Nm regular / 2.0 Nm countersunk, Torx TX20 — [Service Handbook §5.2.4](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker document]
- Blue lid screws by joint size: size 2e M3×8 ×3; size 3e M3×12 ×4; size 4e M3×8 ×6; lid screw torque 0.4 Nm — [Service Handbook pp. 10, 36](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker document]

### Inferences
- Derived (calculation, not published as such): rotor-side lumped inertia = Θ_D / 101² = 5.90×10⁻⁴ kg·m² (size 4), 1.88×10⁻⁴ kg·m² (size 3), 6.00×10⁻⁵ kg·m² (size 2). The size-3 figure agrees in magnitude with Clochiatti's independently identified UR5e size-3 motor (4.6–8.0×10⁻⁵) plus catalogue reducer inertia (1.07×10⁻⁴), total ≈1.5–1.9×10⁻⁴ kg·m².
- Derived (calculation): joint-side drive gain = k_m × 101 = 12.09 Nm/A (size 4), 9.93 Nm/A (size 3), 10.86 Nm/A (size 2). Independently identified UR10e drive gains of 10.0, 10.70, 8.46, 9.0, 9.48, 10.12 Nm/A (Mamedov & Mikhel 2020) are 7–17% lower, so the choice of source changes current-to-torque conversion noticeably.
- Derived (calculation): motor-side speed at joint maximum = 120°/s × 101 = 2020 rpm (size 4 joints); 180°/s × 101 = 3030 rpm (size 3 and size 2 joints).
- 101 vs 100: the 101 figure traces to UR's own controller configuration (two independent groups), the 100 figure to catalogue matching; 101 is the better-supported value.

### Gaps
- Gear type and ratio, motor type/winding data, brake type/holding torque, encoder type and resolution (bits/counts): **not published** by UR in any datasheet, user manual, service handbook or support article I opened.
- Rated (continuous) joint torque: **not published** (only "max" 330/150/54 Nm).
- Individual joint module mass: **not published** (only link masses that include the joints, see section 3).
- Joint acceleration limits: **not published** (stated explicitly in the UR ROS2 repo).
- Phase resistance, inductance, back-EMF constant, thermal resistance/capacitance of joints: **not published**; no research paper with identified UR10e thermal parameters was found.

---

## 3. Kinematics and dynamics published by UR: DH parameters, link masses, centres of mass, inertia

### Takeaway
UR publishes a full nominal DH set, link masses, centres of mass and (for the UR10e and larger) inertia matrices. The same numbers are carried at higher precision in UR's ROS2 description YAML, which I read directly and which should be the working source. Each real robot also has individual calibration deltas that are not in these nominal values.

### Cited Findings
- DH parameters UR10e/UR12e (a [m], d [m], alpha [rad]; theta is the joint variable) (via summary, cross-checked below):

| Joint | a [m] | d [m] | alpha [rad] |
|---|---|---|---|
| 1 | 0 | 0.1807 | π/2 |
| 2 | −0.6127 | 0 | 0 |
| 3 | −0.57155 | 0 | 0 |
| 4 | 0 | 0.17415 | π/2 |
| 5 | 0 | 0.11985 | −π/2 |
| 6 | 0 | 0.11655 | 0 |

  — [DH Parameters for calculations of kinematics and dynamics, UR support article](https://www.universal-robots.com/articles/ur/application-installation/dh-parameters-for-calculations-of-kinematics-and-dynamics/) [maker document]. Cross-check: the same six lengths appear in [config/ur10e/default_kinematics.yaml](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description/blob/rolling/config/ur10e/default_kinematics.yaml) (0.1807, −0.6127, −0.57155, 0.17415, 0.11985, 0.11655) [maker repository], in the UR12e datasheet drawing, and in Table 2.1 of the Madsen thesis.
- Link masses and centres of mass (DH link frames) (via summary; masses match the YAML exactly):

| Link | Mass [kg] | Centre of mass [m] (x, y, z) |
|---|---|---|
| 1 (shoulder) | 7.369 | [0.021, 0.000, 0.027] |
| 2 (upper arm) | 13.051 | [0.38, 0.000, 0.158] |
| 3 (forearm) | 3.989 | [0.24, 0.000, 0.068] |
| 4 (wrist 1) | 2.1 | [0.000, 0.007, 0.018] |
| 5 (wrist 2) | 1.98 | [0.000, 0.007, 0.018] |
| 6 (wrist 3) | 0.615 | [0, 0, −0.026] |

  — [UR DH article](https://www.universal-robots.com/articles/ur/application-installation/dh-parameters-for-calculations-of-kinematics-and-dynamics/) [maker document]
- Inertia: UR's article states inertia is negligible for UR3e/UR5e and matters from UR10 upward, and lists 3×3 matrices for UR10e (via summary). The directly-read, higher-precision copy is in the UR ROS2 repo (units kg·m², frames as defined by the `rotation` block of the same file) — [config/ur10e/physical_parameters.yaml](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description/blob/rolling/config/ur10e/physical_parameters.yaml) [maker repository]:

| Link | ixx | ixy | ixz | iyy | iyz | izz |
|---|---|---|---|---|---|---|
| shoulder | 0.03408 | 0.00002 | −0.00425 | 0.03529 | 0.00008 | 0.02156 |
| upper_arm | 0.02814 | 0.00005 | −0.01561 | 0.77068 | 0.00002 | 0.76943 |
| forearm | 0.01014 | 0.00008 | 0.00916 | 0.30928 | 0.0 | 0.30646 |
| wrist_1 | 0.00296 | −0.00001 | 0.0 | 0.00222 | −0.00024 | 0.00258 |
| wrist_2 | 0.00296 | −0.00001 | 0.0 | 0.00222 | −0.00024 | 0.00258 |
| wrist_3 | 0.00040 | 0.0 | 0.0 | 0.00041 | 0.0 | 0.00034 |

- The same YAML gives: base_mass 4.0 kg with the comment "This mass might be incorrect"; shoulder 7.369, upper_arm 13.051, forearm 3.989, wrist_1 2.1, wrist_2 1.98, wrist_3 0.615 kg; base link cylinder radius 0.075 m, length 0.038 m — [physical_parameters.yaml](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description/blob/rolling/config/ur10e/physical_parameters.yaml) [maker repository]
- Centres of mass in URDF link frames (the file's comments give the mapping from the UR article): shoulder (0.021, −0.027, 0.0); upper_arm (−0.2327, 0.0, 0.158); forearm (−0.33155, 0.0, 0.068); wrist_1 (0.0, −0.018, 0.007); wrist_2 (0.0, 0.018, −0.007); wrist_3 (0.0, 0.0, −0.026) m. Inertial-frame rotations: shoulder roll π/2; wrist_1 roll π/2; wrist_2 roll −π/2; others 0 — [physical_parameters.yaml](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description/blob/rolling/config/ur10e/physical_parameters.yaml) [maker repository]
- URDF joint origins (nominal): shoulder z 0.1807; upper_arm roll 1.570796327; forearm x −0.6127; wrist_1 x −0.57155, z 0.17415; wrist_2 y −0.11985, roll 1.570796327; wrist_3 y 0.11655, roll 1.570796326589793, pitch π, yaw π; hash `calib_5119701370761913513` — [default_kinematics.yaml](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description/blob/rolling/config/ur10e/default_kinematics.yaml) [maker repository]
- Per-robot calibration: every new robot is Dual-Robot calibrated at the factory; calibration deltas live in `root/.urcontrol/calibration.conf` ("delta arrays"); "Robot software versions 5.8 and later saves calibration results in the robot arm" — [Kinematic Calibration User Manual, §3, §5.7](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/rck-og-PDF_combined_online/UR%20Calibration%20Manual%20Combined.pdf); [Service Handbook §5.2.14](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker documents]
- Outside assessment of UR's numbers: "Complete dynamics parameters are not provided by the manufacturer. The available CAD models contain neither closed surfaces … nor density information"; manufacturer "does provide approximate values of mass and COM positions" — [Gnad et al. 2026, abstract and p. 138712](https://cris.unibo.it/retrieve/776fe535-461b-46b7-9113-7f7dc2128857/GnadEtAl_Access2026_Published.pdf) [research paper]

### Inferences
- Sum of UR link masses 1–6 = 29.104 kg (calculation); with the YAML's uncertain 4.0 kg base this is 33.104 kg, close to the 33.3 kg arm weight, which suggests the published "link" masses already include the joint modules.
- The summarised article shows the first inertia element of link 6 as 0.0000 while the YAML has 0.00040; use the YAML.
- UR does not state at what payload generation these masses were measured; the article is dated 2018 (before the 12.5 kg change) and the YAML still uses the same values for both ur10e and ur12e, so UR treats them as unchanged.

### Gaps
- No UR-published rotor inertias, friction, joint stiffness or damping (confirmed by the URDF: every joint has `<dynamics damping="0" friction="0"/>`) — [urdf/ur_macro.xacro](https://github.com/UniversalRobots/Universal_Robots_ROS2_Description/blob/rolling/urdf/ur_macro.xacro) [maker repository]
- Base link mass: only an admitted guess (4.0 kg) exists.

---

## 4. Electrical: mains input, 48 V bus, power consumption, I/O supply, under/over-voltage and power loss

### Takeaway
The control box accepts 90–264 VAC (nameplate 100–240 VAC), 47–440 Hz, feeds the arm from an internal 48 V supply, and UR quotes 615 W maximum and about 350 W for a typical program for the UR10e. UR publishes voltage/current fault codes but not the numeric trip thresholds, and does not publish power per program type beyond "typical".

### Cited Findings
- Mains electrical specification table: input voltage min 90 / max 264 VAC; external mains fuse 15–16 A (90–200 V) or 8–16 A (200–264 V); input frequency 47–440 Hz; stand-by power < 1.5 W; nominal operating power min 90 W / typ 250 W / max 500 W — [UR10e User Manual SW 5.26, §6.7, p. 56](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Nameplate power source 100–240 VAC, 47–440 Hz; Short-Circuit Current Rating (SCCR) 200 A; system update frequency 500 Hz — [UR10e User Manual p. 19](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Power consumption UR10e: "Maximum power 615 W" (Nov 2026 datasheet); "Maximum power 615 W / Moderate operating settings 350 W" (collective sheet Dec 2024); "Power consumption (average) 615 W; Approx. 350 W using a typical program" (User Manual SW 5.26); "Maximum Average 615 W; Typical with moderate operating settings (approximate) 350 W" (2019 sheet) — [datasheet](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/); [collective sheet](https://www.universal-robots.com/media/1829346/11_2023_collective_data-sheet.pdf); [User Manual p. 18](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf); [2019 sheet](https://pocc-techpark.media.uconn.edu/wp-content/uploads/sites/2880/2020/10/UR10e_technical_details_ur10e_en.pdf)
- Control box "Power supply output 1500 W" (CB 5.5/5.6 and OEM); OEM DC model input 24–48 VDC — [collective data sheet Dec 2024, p. 2](https://www.universal-robots.com/media/1829346/11_2023_collective_data-sheet.pdf) [maker document]
- 48 V bus: RTDE field `actual_robot_voltage` is described as "Safety Control Board: Robot voltage (48V)" — [RTDE Guide](https://docs.universal-robots.com/tutorials/communication-protocol-tutorials/rtde-guide.html) [maker document]; error text "PSU was not able to deliver 48V", "Check 48 V cable between power supply and SCB" — [Error Codes Directory 5.26](https://www.universal-robots.com/manuals/EN/PDF/Shared/ErrorCodes/ErrorCodes.pdf) [maker document]
- Braking energy: "This energy is flowing back into the Control Box and gets dissipated as heat" (RTDE field `actual_robot_braking_energy_dissipated`); the dissipator is called the "energy eater" / "Energy Removal Device" in error codes C340/C746 — [RTDE Guide](https://docs.universal-robots.com/tutorials/communication-protocol-tutorials/rtde-guide.html); [Error Codes Directory](https://www.universal-robots.com/manuals/EN/PDF/Shared/ErrorCodes/ErrorCodes.pdf) [maker documents]
- Stored energy / hazards: "Allow 30 seconds for the robot to discharge any stored energy" after unplugging; "high voltages (up to 600 V) can be present inside these power supplies for several hours after the Control Box has been switched off" — [UR10e User Manual pp. 42, 214](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Control box I/O supply: internal 24 V supply [PWR–GND] 23 / 24 / 25 V (min/typ/max), current 0–2 A ("3.5A for 500ms or 33% duty cycle"); external 24 V input [24V–0V] 20 / 24 / 29 V, 0–6 A; fuse Mini Blade, max 10 A, min 32 V rating — [UR10e User Manual p. 74](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf); fuse details (10 A fast-acting, 32 VDC, interrupting rating 1000 A) — [Service Handbook §7.4.2](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker documents]
- Digital I/O (IEC 61131-2): outputs 0–1 A, voltage drop 0–0.5 V, leakage 0–0.1 mA, PNP; inputs −3 to 30 V, OFF region −3 to 5 V, ON region 11 to 30 V, input current 2–15 mA — [UR10e User Manual p. 75](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Tool I/O supply: 24 V mode 23.5 / 24 / 24.8 V; 12 V mode 11.5 / 12 / 12.5 V; supply current single pin typ 1000 mA, dual pin typ 2000 mA, peak 2000 mA "for max 1 second, duty cycle max: 10%"; capacitive load max 8000 µF with 400 ms soft start; tool digital outputs 600 mA typ / 1000 mA max sourcing/sinking; tool analog inputs 12-bit, 0–10 V or 4–20 mA — [UR10e User Manual pp. 102–106](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Power cord: "For <200 Vac countries, use power cord with 15A ampacity. For >200 Vac countries, use power cord with 10A ampacity"; grounding check "<1Ω to control box" in the annual inspection — [UR10e User Manual p. 55](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf); [Service Handbook §4.2.1](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker documents]
- Behaviour on faults: "If any safety function limit is exceeded or a fault is detected … UR defines the safe state as a stop with removal of drive power (either a stop category 1 or 0 immediate removal of power)"; emergency stop = Stop Cat 1 "with power removed from the robot actuators and the tool I/O. Controller I/O go 'low'" — [UR10e User Manual, Safety Functions Table, p. 240](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Voltage/current/power-related error codes (titles verbatim; thresholds are placeholders such as `{float}` in UR's own text) — [Error Codes Directory, PolyScope 5.26](https://www.universal-robots.com/manuals/EN/PDF/Shared/ErrorCodes/ErrorCodes.pdf) [maker document]:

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
- Research estimate of electrical efficiency on a UR5e (same family, smaller): mechanical/electrical energy ratio 84.17% and 83.83% over two test trajectories — [Clochiatti et al. 2024, Table VIII](https://air.uniud.it/retrieve/2a8573a5-4589-4c0e-92b9-14c940095023/electro-mechanical-modeling-and-identification-of-the-ur5-e-series-robot.pdf) [research paper]

### Inferences
- Three different "power" statements exist in the same manual (615 W, ~350 W typical, and a 90/250/500 W nominal-operating table). The 90/250/500 W mains table appears to be a generic control-box table reused across models, since 500 W max is below the 615 W UR10e figure; the datasheet's 615 W / 350 W pair is the UR10e-specific one.
- Idle draw of the powered system is not stated for the UR10e; 90 W (table minimum) is the only maker number that could stand in for it, and it should be labelled as such.

### Gaps
- Numeric under-voltage and over-voltage trip thresholds for the 48 V bus: **not published** (error texts use `{float}`).
- Exact behaviour and ride-through time on mains loss: **not published**; the manuals state only the safe state (drive power removed) and that brakes are engaged after stops.
- Power per program type (pick-and-place vs palletizing etc.): **not published**; only "typical program / moderate operating settings ≈ 350 W".
- Bus capacitance, joint supply current limits, motor phase current limits: **not published**.

---

## 5. Environment limits

### Takeaway
Operating ambient is 0–50 °C with reduced performance above 35 °C, humidity ≤ 90% RH non-condensing, pollution degree 2, indoor use. Long-term storage is 10–30 °C at 20–60% RH. No altitude limit was found in the UR10e documents I read.

### Cited Findings
- Operating ambient 0–50 °C (32–122 °F); "At ambient temperatures above 35°C, the robot may operate at reduced speed and performance" — [UR10e User Manual p. 18](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf); "Reduced performance from 35 °C and up" — [UR12e-1300 data sheet](https://www.universal-robots.com/manuals/EN/DataSheets/UR12e-1300_techsheet_pdf_online/UR12e-1300_techsheet_en.pdf) [maker documents]
- Humidity ≤ 90% RH (non-condensing) for arm, control box and teach pendant — [UR10e datasheet Nov 2026](https://www.universal-robots.com/manuals/latest/en/datasheets/ur10e/) [maker document]
- "The robot and Control Box are intended for inside use where, normally, only non-conductive pollution occurs i.e. Pollution degree 2 environments." — [UR10e User Manual p. 15](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Cold start: "Starting up the robot in lower temperatures can result in lower performance, or stops, due to temperature dependent oil and grease viscosity… can require a warmup phase." — [UR10e User Manual p. 57](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Long-term storage (≥ 6 months): 10–30 °C, RH 20–60%; run robots at least yearly with "a light load program rotating in all joints at least 90 degrees 5 times in each direction to distribute the lubricants"; battery service life 8–10 years; SD-card flash may need re-flashing — [UR10e User Manual §17.4, p. 212](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Climatic/mechanical test certificate reproduced in the UR10e manual (issued for UR3/UR5/UR10 arms and control boxes, 25 August 2017): IEC 60068-2-1 Test Ae −5 °C 16 h; IEC 60068-2-2 Test Be +35 °C 16 h and +50 °C 16 h; IEC 60068-2-64 Test Fh random vibration 5–10 Hz +12 dB/octave, 10–50 Hz 0.00042 g²/Hz, 50–100 Hz −12 dB/octave, 1.66 grms, 3 × 1½ h; IEC 60068-2-27 Test Ea shock 11 g, 11 ms, 3 × 18 shocks — [UR10e User Manual p. 239](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Mounting surface "sturdy, vibration-free"; stand free of external vibration, resonance ≥ 45 Hz — [UR10e User Manual pp. 41, 44, 46](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Control box clearance 200 mm each side for airflow; 915 mm in front to open the door for service — [UR10e User Manual pp. 49, 214](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- IP: arm IP54, pendant IP54, control box IP44; "The robot must not be operated in environments that exceed those corresponding to the IP ratings" — [UR10e User Manual p. 47](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Cleanroom: see section 1 (Class 5 at ≤ 40%, Class 6 at 80% speed/payload).
- Magnetic fields: "Do not expose the robot to permanent magnetic fields." — [UR10e User Manual p. 33](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]

### Inferences
- The vibration/shock numbers are test levels the CB3-generation hardware passed "in general terms with only a few minor issues", reproduced in the e-Series manual; they are evidence of tested levels, not stated operating limits for the UR10e.

### Gaps
- Altitude limit: **not published** in the UR10e User Manual SW 5.26, the datasheets or the service handbook (full-text search for "altitude" returned nothing).
- Short-term transport temperature range (distinct from long-term storage): **not published** in the documents read.
- Operating vibration/shock limits as a specification: **not published**.

---

## 6. Temperatures, protections, protective stops and main error codes

### Takeaway
UR documents a joint over-temperature warning at 80 °C and shutdown at 85 °C in the legacy code C62; the newer e-Series codes (C261, C310, C510) report temperature faults without publishing thresholds. Protective ("robot") stops are triggered by path deviation and collision-detection ratios that are available live over RTDE, and more than 50 stops on one joint within 8 hours raises its own code.

### Cited Findings
- C62 Thermal issue: "C62A1 Joint temperature: High (80 C)"; "C62A11 Joint temperature: Shut down (85 C)"; "C62A3 Warning: Static load too high"; "C62A13 Shutdown: Static load too high" (printed as "80(C)" / "85(C)" in the PDF) — [Error Codes Directory 5.26, "All Robots" section §1.45](https://www.universal-robots.com/manuals/EN/PDF/Shared/ErrorCodes/ErrorCodes.pdf) [maker document]. Note: a search-result description of UR's HTML directory says codes 1–255 apply to CB3 and earlier; I did not verify that sentence on the page itself.
- e-Series temperature codes: C261A4 "Temperature is too high ({float} degrees Celsius)" — explanation "Ambient temperature is too high or robot is overloaded" — suggestion "(A) Cool down the robot's environment and make sure the robot is operating within recommended limits, (B) Conduct a complete rebooting sequence, (C) Contact your local Universal Robots service provider"; C261A5 "Temperature is too low"; C261A3 "Temperature changed more than allowed: {float} Celsius"; C261A21/A22 Safety Control Board temperature too high/low; C261A23 Energy Removal power sensor temperature too high — suggestion begins "(A) Reduce excessive decelerations in the robot program, (B) Reduce ambient temperature" — [Error Codes Directory 5.26 §2.3](https://www.universal-robots.com/manuals/EN/PDF/Shared/ErrorCodes/ErrorCodes.pdf) [maker document]
- C310 Joint Temperature Manager (only "C310A0 Critical error" listed); C331A3 "The temperature of the friction model is outside the limits" (the controller runs an internal temperature-dependent friction model); C742A1/A2 Control Box temperature "close to the limit" / "above the limit" — suggestion "(A) Reduce the ambient temperature, (B) Improve the ventilation around the Control Box"; C274A1 "Fan is not running — The control box fan must be running to prevent the control box from overheating" — [Error Codes Directory 5.26](https://www.universal-robots.com/manuals/EN/PDF/Shared/ErrorCodes/ErrorCodes.pdf) [maker document]
- PolyScope X code C510 "Limit Violation - Temperature": A0 joint temperature exceeded limits; A2 gear temperature exceeded limits; A3 house temperature exceeded limits; A6 "house temperature was too high compared to the gear temperature, this may be due to missing thermal pads" (no thresholds, no specific fix) (via summary) — [C510 page, SW 10.10](https://www.universal-robots.com/manuals/EN/HTML/SW10_10/Content/prod-err-codes/topics/CODE_510.html) [maker document]
- Self-test temperature alignment: C190A11 "did not warm up to 45 degrees C within 30 minutes"; C190A12 "did not cool down to 45 degrees C within 60 minutes" — [Error Codes Directory 5.26](https://www.universal-robots.com/manuals/EN/PDF/Shared/ErrorCodes/ErrorCodes.pdf) [maker document]
- Hot surfaces: "Check the temperature on the log screen before handling"; "Allow the robot to cool down by powering it off and waiting one hour." The Log tab shows per joint: temperature, load, status, voltage — [UR10e User Manual pp. 33, 220](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Protective stop triggers exposed live: `joint_position_deviation_ratio` — "A C153 or C159 protective stop is triggered if the value is ever equal to or exceeds 1.0"; `collision_detection_ratio` — "A C157 or C158 protective stop is triggered if the value is ever equal to or exceeds 1.0"; per-joint versions exist from 5.26.3 / 10.15.0 — [RTDE Guide](https://docs.universal-robots.com/tutorials/communication-protocol-tutorials/rtde-guide.html) [maker document]
- "Robot stop was previously known as 'Protective Stop'"; "An application which results in daily robot stops is not designed correctly"; automatic acknowledgement of stops "voids the product warranty and masks fault detection" — [User Manual p. 221](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf); [Service Handbook §7.6.1](https://www.universal-robots.com/manuals/EN/PDF/Shared/service-manual_e-series/e-Series_Service_Manual_en.pdf) [maker documents]
- Recovery-mode fixed limits: joint speed 30 °/s, tool speed 250 mm/s, force 100 N, momentum 10 kg·m/s, power 80 W; violation → Stop Category 0 — [UR10e User Manual §15.3.1](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Safety-function tolerances: joint position limit 5°; joint speed limit 1.15 °/s; pose limit 3° / 40 mm — [UR10e User Manual, Safety Functions Table, p. 241](https://www.universal-robots.com/manuals/EN/PDF/SW5_26/user-manual-UR10e-PDF_online/711-039-00_UR10e_User_Manual_en_Global.pdf) [maker document]
- Main error codes by theme (maker title, meaning, maker's suggested fix) — all from [Error Codes Directory, PolyScope 5.26](https://www.universal-robots.com/manuals/EN/PDF/Shared/ErrorCodes/ErrorCodes.pdf) [maker document]:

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

### Inferences
- For the twin's thermal model, 80 °C (warning) and 85 °C (stop) are the only maker-published joint temperature thresholds; they sit in the legacy code family, so label them "maker-published, legacy code C62; e-Series threshold not separately stated".
- The existence of C331 (friction model velocity/current/temperature limits) and of a per-joint temperature sensor shows the real controller compensates friction as a function of temperature; a twin that models temperature-dependent friction is matching real controller behaviour.

### Gaps
- Numeric e-Series temperature thresholds for joint, gear, house, Safety Control Board and control box: **not published**.
- Over-current trip levels per joint size: **not published**.
- Numeric position-deviation and collision-detection thresholds behind the ratio = 1.0: **not published**.
- Brake release count limit: **not published**.

---

## 7. Maintenance from the service manual

### Takeaway
UR's maintenance model is inspection-and-replace: monthly, biannual and annual checks, with whole-joint replacement as the repair unit, followed by joint verification, zeroing and ideally Dual Robot Calibration. UR does not publish an expected service life in hours, a lubrication interval, or a time-to-replace figure in the current manuals.

### Cited Findings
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

### Inferences
- A maintenance model for the twin can be built from: the two inspection tables (calendar-based), the C163 rule (> 50 stops per joint in 8 h → repair), the brake-release counter (C284), the flat-ring/IP rule (new ring at every joint opening), and the calibration acceptance thresholds. None of these gives an hours-based life.
- "Biannually" in UR's table is read here as twice a year; UR does not define the word.

### Gaps
- Expected service life in hours: **not published** in the Service Handbook, User Manual or Joint Replacement Manual (full-text search for "35,000", "35000", "service life", "hours of" found only the battery statement). A targeted web search for an official "35,000 hours" statement returned no UR source; treat that figure as unverified.
- Joint replacement duration: **not published**.
- Grease type, re-lubrication interval, gear oil change: **not published**; UR's procedure is whole-joint replacement and the manuals describe no re-greasing.
- Flat-ring and wear-ring part numbers and wear limits: not in the pages read (the Service Handbook's spare-parts chapter refers elsewhere).
- Dual Robot Calibration duration: **not published**.

---

## 8. Live controller data: RTDE output fields, rate, units

### Takeaway
RTDE on TCP port 30004 streams controller state at up to 500 Hz on the e-Series, including per-joint target/actual position, velocity, current, voltage, temperature, control output, the 48 V bus voltage and current, energy counters and safety status. Units for the basic joint vectors are not written in UR's field table.

### Cited Findings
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

### Inferences
- The twin can mirror the RTDE schema one-to-one for its telemetry layer; `actual_robot_voltage × actual_robot_current` gives arm electrical power, and the two Wh counters give a direct check on any energy model.
- Joint vector units (rad, rad/s, rad/s², A, Nm) follow URScript convention but are not written in the RTDE field table; label them as convention, not as a table citation.

### Gaps
- Sensor resolution/noise for `joint_temperatures`, `actual_current`, `actual_joint_voltage`: **not published**.
- Units and range of `actual_tool_accelerometer`: not stated in the table.

---

## 9. Official 3D and model files: URDF/xacro, MuJoCo Menagerie, STEP, URSim

### Takeaway
UR's own ROS2 description is the authoritative simulation model (BSD-3-Clause, DAE visual + STL collision meshes, maker masses/inertias, zero damping/friction). MuJoCo Menagerie's UR10e is a third-party derivative with different masses and hand-set, admittedly untuned damping/armature/gains. STEP CAD and URSim are free from UR but require a login.

### Cited Findings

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

### Inferences
- Menagerie's masses (7.778 / 12.93 / 3.87 / 1.96 / 1.96 / 0.202 kg) differ from UR's current published values (7.369 / 13.051 / 3.989 / 2.1 / 1.98 / 0.615 kg) because Menagerie derives from the older ros-industrial description; for a maker-traceable twin, load Menagerie's geometry and collision shapes if convenient but overwrite inertials with the UR YAML values, and treat its damping (10/5/2), armature (0.1) and gains (5000/500) as placeholders, as its README says.
- Menagerie's armature 0.1 kg·m² is far below the reflected drive inertia implied by UR config data (6.02 / 1.92 / 0.61 kg·m², section 10), so it will under-represent joint-side inertia if left unchanged.
- Since URSim runs the real controller software (PolyScope + URControl) but lacks collision detection and force mode, it is a reference for trajectories, timing and controller-side load estimates, not for contact physics.

### Gaps
- STEP and URSim file sizes: not shown on the pages.
- Licence terms text for the STEP "Graphical Documentation" was not opened; check before redistributing meshes derived from the STEP file in a browser product.
- Docker Hub page details were not read first-hand.

---

## 10. Published research: identified UR10e / UR10 / UR5e dynamics and friction

### Takeaway
The best single source is Gnad et al. (IEEE Access 2026): four UR10e arms identified, with gear ratio 101, UR-config motor torque constants and drive inertias, and per-robot Coulomb and viscous friction. Friction varies strongly between individual robots (viscous spread of roughly ±50% on the big joints) and falls with temperature (viscous coefficients dropped about 9–26% on UR3/UR5 after a 30-minute warm-up; the UR5 joints rose roughly 10–17 °C in that test).

### Cited Findings

**Gnad, Gattringer, Müller, Lahoud, Cannella, Di Leva, Carricato, Wenninger — "A Complete Set of Physically Consistent Dynamics Parameters for the Universal Robots UR5e and UR10e", IEEE Access vol. 14, pp. 138706–138721, 2026, DOI 10.1109/ACCESS.2026.3726682** — [open-access PDF](https://cris.unibo.it/retrieve/776fe535-461b-46b7-9113-7f7dc2128857/GnadEtAl_Access2026_Published.pdf) [research paper]
- Gear ratio i_G = 101 for all joint sizes; rotor inertias from "the config files of the UR robots", fixed (not identified); friction model = viscous + Coulomb per joint; robots preheated and trajectory repeated before recording "to account for the warming up of the harmonic-drive gears".
- Table 5 (all w.r.t. the gearbox output):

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

- Table 4, averaged rigid-body set "UR10e-mean" (inertia tensors w.r.t. the paper's joint frames; blank entries were not identifiable/zero by symmetry assumption; σ across four robots in brackets):

| Link | m [kg] | m·c_y [kg·m] | m·c_z [kg·m] | Θ_xx [kg·m²] | Θ_yy [kg·m²] | Θ_zz [kg·m²] |
|---|---|---|---|---|---|---|
| 1 | — | — | — | — | — | 0.010 (0.000) |
| 2 | 13.122 (0.200) | — | 4.000 (0.193) | 1.631 (0.135) | 1.631 (0.135) | 0.020 (0.001) |
| 3 | 4.005 (0.050) | — | 1.318 (0.112) | 0.608 (0.133) | 0.608 (0.133) | 0.004 (0.000) |
| 4 | 2.132 (0.032) | 0.217 (0.005) | — | 0.024 (0.001) | 0.003 (0.000) | 0.024 (0.001) |
| 5 | 2.062 (0.030) | — | 0.272 (0.013) | 0.039 (0.003) | 0.039 (0.003) | 0.004 (0.001) |
| 6 | 0.641 (0.008) | 0.061 (0.010) | — | 0.012 (0.004) | 0.004 (0.001) | 0.012 (0.004) |

- Verification torque RMS error for UR10e-4: [3.16, 2.11, 1.75, 0.68, 0.54, 0.77] Nm; averaged vs robot-specific models differ by "below 5 %" of maximum joint torque; "The identified inertia parameters agree well among the robots, whereas the friction parameters vary"; robots with most operating hours show smaller friction.

**Mamedov & Mikhel — "Practical Aspects of Model-Based Collision Detection", Frontiers in Robotics and AI 7:571574, 2020, DOI 10.3389/frobt.2020.571574** — [PMC7805958](https://pmc.ncbi.nlm.nih.gov/articles/PMC7805958/) [research paper]
- Robot: UR10e described as "33.5 kg, has a 10 kg payload" (i.e. the 10 kg generation). Table 2 (columns as printed; the unit labels for J and f_v are as printed in the paper):

| Joint | K [N·m·A⁻¹] | J [kg·m] | f_v [N·s] | f_c [N·m] | f_o [N·m] |
|---|---|---|---|---|---|
| 1 | 10.0 | 0 | 21.25 | 12.54 | 0.20 |
| 2 | 10.70 | 3.74 | 20.22 | 13.27 | −0.75 |
| 3 | 8.46 | 0 | 10.38 | 4.99 | 0.20 |
| 4 | 9.0 | 0.07 | 3.58 | 2.0 | 0.05 |
| 5 | 9.48 | 0.23 | 2.49 | 2.69 | −0.01 |
| 6 | 10.12 | 0.44 | 3.03 | 2.30 | 0.04 |

- K = identified drive gain (joint torque per ampere), J = reflected rotor inertia, f_v viscous, f_c Coulomb, f_o offset from motor current offset. Validation torque RMS = [2.81, 4.16, 1.90, 0.70, 0.65, 0.46] Nm. UR's own disturbance estimate is modelled as τ = diag(K)(I_target − I_real). Identified link masses (Table 1): 4.83, 7.93, 2.48, 2.16, 2.16, 0.22 kg (these are physically-consistent regression results, not weighed masses, and differ from UR's published masses).

**Clochiatti, Scalera, Boscariol, Gasparetto — "Electro-mechanical modeling and identification of the UR5 e-series robot", Robotica (2024), DOI 10.1017/S0263574724000833** — [open PDF](https://air.uniud.it/retrieve/2a8573a5-4589-4c0e-92b9-14c940095023/electro-mechanical-modeling-and-identification-of-the-ur5-e-series-robot.pdf) [research paper]
- UR5e joints 1–3 are size 3 (the same size class as the UR10e elbow). Identified motor-side values:

| Joint (size) | J_m [kg·m²] | J_r reducer [kg·m²] | k_v [Nm·s/rad] | T_c direct [Nm] | T_c reverse [Nm] | k_t [Nm/A] |
|---|---|---|---|---|---|---|
| 1 (size 3) | 6.6119×10⁻⁵ | 10.7×10⁻⁵ | 0.475×10⁻³ | 0.0938 | 0.071 | 0.1091 |
| 2 (size 3) | 4.6147×10⁻⁵ | 10.7×10⁻⁵ | 1.073×10⁻³ | 0.0973 | 0.113 | 0.1071 |
| 3 (size 3) | 7.9773×10⁻⁵ | 10.7×10⁻⁵ | 0.382×10⁻³ | 0.0750 | 0.083 | 0.1022 |
| 4 (size 1) | 1.2249×10⁻⁵ | 0.91×10⁻⁵ | 0.295×10⁻³ | 0.0206 | 0.008 | 0.0793 |
| 5 (size 1) | 1.1868×10⁻⁵ | 0.91×10⁻⁵ | 0.114×10⁻³ | 0.0201 | 0.001 | 0.0744 |
| 6 (size 1) | 1.1981×10⁻⁵ | 0.91×10⁻⁵ | 0.188×10⁻³ | 0.0276 | 0.005 | 0.0769 |

- Friction model: viscous + Coulomb smoothed by tanh(ω/ε), ε = 10⁻³, with different Coulomb torque depending on power-flow direction (motor→load "direct", load→motor "reverse"). Gear ratio assumed 100:1 (HFUS-2SH). Candidate equivalent motors from the Kollmorgen TBM2G catalogue (authors' matching, not confirmed): size 3 ≈ TBM2G-06826x, motor constant 0.27426 Nm/√W, rotor inertia 5.18×10⁻⁵ kg·m², peak continuous torque 1.54 Nm; k_t/k_b ≈ 0.89. Electrical power model per motor: W = τ_m²/k_m² + (k_b/k_t)·ω_m·τ_m. Trajectory efficiency ≈ 84%.

**Petrone, Ferrentino, Chiacchio — "The Dynamic Model of the UR10 Robot and its ROS2 Integration", arXiv:2502.11940, 2025** — [arXiv HTML](https://arxiv.org/html/2502.11940v1) [research paper] (via summary)
- Robot called "the UR10" (variant not specified). Motor drive gains [N·m/A], "ground truth" column: 13.9557, 13.8669, 11.5049, 11.5438, 11.6143, 11.4149; authors' estimate: 13.5841, 14.2959, 11.3716, 11.2408, 11.7682, 11.7681. Friction-current parameters per joint (f_v, f_o, f_c, α, ν; no units given in the paper): J1 1.0640, −1.0066, 2.0506, 7.9467, −0.0185; J2 0.9944, 0.9563, −2.4017, −59.9536, −0.0019; J3 0.6796, −0.8120, 1.6478, 19.8251, −0.0053; J4 0.3159, −0.1767, 0.4688, 134.8982, −0.0186; J5 0.2244, −0.1924, 0.4760, 331.4421, −0.0118; J6 0.2358, −0.2453, 0.5980, 459.1933, −0.0130.

**Raviola, Guida, De Martin, Pastorelli, Mauro, Sorli — "Effects of Temperature and Mounting Configuration on the Dynamic Parameters Identification of Industrial Robots", Robotics 10(3):83, 2021, DOI 10.3390/robotics10030083** — [MDPI](https://www.mdpi.com/2218-6581/10/3/83) [research paper] (via summary)
- UR3 and UR5 (generation not stated). Gear ratio G = 101. Torque constants used [Nm/A]: UR5 0.1350, 0.1361, 0.1355, 0.0957, 0.0865, 0.0893; UR3 0.1249, 0.1249, 0.0934, 0.0453, 0.0453, 0.0453.
- Temperature effect: UR5 joint temperatures cold [25.2, 24.9, 22.2, 26.1, 22.4, 23.2] °C vs after 30 min warm-up [36.5, 34.6, 32.6, 37.9, 39.7, 40.1] °C; change in viscous coefficients UR5: −8.8%, −21.0%, −13.6%, −23.5%, −21.1%, −15.5% (joints 1–6); UR3: −10.6%, −11.6%, −19.5%, −26.4%, −25.5%, −23.9%. Viscous coefficients fall approximately linearly with temperature in the tested range. Wall mounting changes identifiable base parameters from 52 to 54.

**Madsen, Rosenlund, Brandt, Zhang — "Comprehensive modeling and identification of nonlinear joint dynamics for collaborative industrial robot manipulators", Control Engineering Practice 101:104462, 2020; reproduced in Madsen's PhD thesis, Aarhus University, 2020 (company supervisors from Universal Robots)** — [thesis PDF](https://openbooks.kb.dk/au/catalog/download/384/258/1331?inline=1) [research paper]
- UR5e joint friction is modelled as f = f_v + f_l + f_T:
  - velocity: f_v = sgn(ω)·(F_C + (F_S − F_C)·exp[−(|ω|/V_S)^μ]) + F_V1·ω − F_V2·|ω|·ω + F_V3·ω³ (Coulomb, Stribeck, three viscous terms)
  - load: f_l = F_l·sgn(ω)·τ_l² (friction grows with squared load torque)
  - temperature: f_T = sgn(ω)·√|ω|·(F_T1 + F_T2·T + F_T3·T⁻³)
- Experimental conditions: velocity and load tests at joint temperature 35 °C; load test with 7.5 kg payload; temperature test by cooling the robot to 9 °C then running at about 20 °C ambient for 1 h 56 min; "the temperature only affects the viscous friction"; temperature "measured with a temperature sensor built into the joints". Also models kinematic error, position-dependent backlash and hysteresis (GMS model) of the strain-wave gear; reference transmission datasheet is Harmonic Drive HFUS.
- The numeric coefficient values are in the paper's figures/tables and were not extracted in this pass.

### Inferences
- For a first physically grounded UR10e joint model: reflected drive inertia 6.02 / 6.02 / 1.92 / 0.61 / 0.61 / 0.61 kg·m², Coulomb ≈ 11 / 12 / 9 / 2.7 / 2.7 / 2.6 Nm and viscous ≈ 22 / 25 / 7.8 / 2.5 / 2.7 / 2.0 Nm·s/rad (Gnad mean), with unit-to-unit spread given by the σ row. These are warm-robot values.
- Mamedov's independent UR10e friction (f_c 12.5 / 13.3 / 5.0 / 2.0 / 2.7 / 2.3 Nm; f_v 21.3 / 20.2 / 10.4 / 3.6 / 2.5 / 3.0) falls inside the Gnad per-robot range, which supports both.
- A temperature factor for viscous friction of roughly −1% to −2% per °C around 25–40 °C can be computed from Raviola's table (e.g. UR5 joint 2: −21.0% over 9.7 °C), but it is from UR3/UR5 hardware, a linear fit over a narrow range, and must be labelled an estimate if applied to the UR10e.
- At maximum base speed (120°/s = 2.094 rad/s) the Gnad mean friction on joint 1 is about 10.96 + 22.24 × 2.094 ≈ 57.5 Nm (calculation), i.e. roughly 17% of the 330 Nm maximum joint torque, so friction is a first-order term in any energy or heat model.

### Gaps
- No paper was found with UR10e-specific temperature-dependent friction coefficients, thermal network parameters, or wear-versus-hours curves.
- No paper gives UR10e motor resistance, inductance or back-EMF constants measured on the robot.
- Madsen's numeric friction coefficients (UR5e) remain to be transcribed from the paper.
- The primary maker file behind the 101 ratio and torque constants (`urcontrol.conf` / `joint_sizeX.conf` inside the controller or URSim) was not opened; values here are as reported by the papers.

---

## Consolidated UR10e spec sheet

Conflicting maker values are kept on separate rows. "Derived" rows are arithmetic on cited values.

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

---

## List of documents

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
