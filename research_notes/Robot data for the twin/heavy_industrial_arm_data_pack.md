# Heavy industrial 6-axis arm for the physics digital twin: candidate comparison and data pack (pick: ABB IRB 6700-235/2.65; medium second choice: ABB IRB 4600-60/2.05)

Research date: 11 December 2026. Source tags used throughout: **[maker document]**, **[maker repository]**, **[community repository]**, **[research paper]**, **[third party]**. Page numbers are PDF pages of the revision that was live on the research date. "Not published" means: not found in any public maker document opened in this session.

Method note: the ABB PDFs were opened directly from ABB's library by document ID and text-extracted; tables whose column order is ambiguous in plain text (maintenance schedule, power table, motor table, drive table) were decoded from word coordinates on the page. Values taken from a third-party mirror or from an automated page reader are flagged where they occur.

## 1. Which heavy 6-axis industrial arm has the most public data, and which should be picked?

### Takeaway
ABB IRB 6700 is the clear pick: it is the only candidate for which the maker's full product specification (170 pp.), full product manual (886 pp. with maintenance schedule, component life, repair procedures, component masses, calibration), controller specification/manual, software manuals and a ROS-Industrial URDF + per-link STL package (Apache-2.0) are all openly downloadable without login. Its weak points are the same as every other candidate (no maker-published link inertias, motor data or gear ratios) plus one lifecycle caveat: ABB marked the IRB 6700 "phased out from the product offer" in 2025, although its documents are still being revised in 2026.

### Cited Findings

#### Comparison table (what is public, checked in this session)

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

#### Supporting facts
- The ROS-Industrial `abb` repository (default branch `noetic-devel`) contains `abb_irb6700_support`, `abb_irb4600_support`, `abb_irb2600_support`, `abb_irb6640_support`, `abb_irb6600_support`, `abb_irb6650s_support`, `abb_irb7600_support` and others; `abb_experimental` now holds only a metapackage because its packages were promoted in release 1.5.0 (2025-04-08). — [GitHub tree](https://github.com/ros-industrial/abb), [CHANGELOG](https://raw.githubusercontent.com/ros-industrial/abb/noetic-devel/abb_irb6700_support/CHANGELOG.rst) [community repository]
- MuJoCo Menagerie has no heavy industrial arm: its arm models are `universal_robots_ur10e`, `universal_robots_ur5e`, `kuka_iiwa_14`, `fanuc_crx5ia`, `franka_*`, `kinova_gen3`, `ufactory_*` etc.; no ABB, KUKA KR, FANUC R-2000 or Yaskawa GP model. — [google-deepmind/mujoco_menagerie](https://github.com/google-deepmind/mujoco_menagerie) [community repository]
- ABB's 2013 data sheet positions the IRB 6700 for "Spot Welding, Material Handling and Machine Tending" in "both the automotive and general industries" with payloads 150 to 300 kg and reaches 2.6 to 3.2 m. — [IRB 6700 data sheet ROB0252EN_A](https://library.e.abb.com/public/a2698bc8d34a36a048257d4000330712/IRB_6700_EN.pdf) [maker document]
- Lifecycle caveat: the stopping-distance specification's revision AD (release R25.3) states "IRB 6700 is phased out from the product offer"; the IRC5 controller specification (release 25A) and the OmniCore V line specification (release 25A) both list "Phased out IRB 6700, IRB 7600". The OmniCore V line supported-manipulator table now lists IRB 6710/6720/6730/6740/6760 instead. — [3HAC048645-001 Rev AG, revision table](https://search.abb.com/library/Download.aspx?DocumentID=3HAC048645-001&LanguageCode=en&DocumentPartId=&Action=Launch), [3HAC047400-001 Rev AO p.10](https://search.abb.com/library/Download.aspx?DocumentID=3HAC047400-001&LanguageCode=en&DocumentPartId=&Action=Launch), [3HAC074671-001 Rev V pp.14, 19](https://search.abb.com/library/Download.aspx?DocumentID=3HAC074671-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Despite the phase-out, ABB re-issued the IRB 6700 product manual on 2026-09-15 (Rev AL) and the product specifications in 2026 (Rev Z and Rev M). — [3HAC044266-001 p.2-3](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch), [3HAC044265-001 p.2-3](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch), [3HAC080365-001](https://search.abb.com/library/Download.aspx?DocumentID=3HAC080365-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Several ABB documents that used to be open now redirect to a Microsoft login (checked by document ID): Technical reference manual "Lubrication in gearboxes" 3HAC042927-001, Operating manual "Trouble shooting IRC5" 3HAC020738-001 (current revision), "Service Information System" 3HAC050944-001, "Event logs for RobotWare 7" 3HAC066553-001, circuit diagram 3HAC043446-005, spare-parts manual 3HAC049105-001. The IRB 6700 product manual itself says the lubrication manual is "available for registered users via ABB Robotics One". — [3HAC044266-001 p.166](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]

### Inferences
- The decisive difference is the maintenance/repair layer: ABB publishes the whole product manual openly, FANUC publishes none, KUKA has moved specifications behind its Xpert portal, and Yaskawa publishes maintenance as knowledge-base articles whose numbers sit in images. For a twin that must show health, failures and maintenance procedures, that outweighs the phase-out.
- The phase-out matters little for a simulator of "robots found in car plants": the installed base is what the twin represents. If a currently sold model is required later, the IRB 6710–6740 family is the like-for-like successor, but no ROS-Industrial package exists for it (not in the repository listing).
- Variant choice: IRB 6700-235/2.65 is one of the two variants with meshes, and it shares motors, gearboxes and masses with the 205/2.80, 175/3.05 and 150/3.20 variants, so most numbers carry over.
- Runner-up for "heavy": Yaskawa GP180 over FANUC R-2000iC/210F, because open maintenance articles plus URDF effort limits beat a datasheet-only source; FANUC's datasheet is, however, the only one that publishes allowable wrist inertia and an average power figure in a single page.

### Gaps
- KUKA Xpert, FANUC customer portal and Yaskawa instruction manuals were not opened (login or not attempted); statements about them are limited to what the public pages showed.
- ABB IRB 2600 documents were not opened; public availability is assumed from the pattern, not verified.
- No published research paper with a full identified inertial/friction parameter set for the IRB 6700 (or IRB 6640, KR 210) was found in two searches. Leads not verified in this session: Stig Moberg's Linköping thesis "Modeling and Control of Flexible Manipulators" (2010), which the search result describes as an extended flexible-joint model with frequency-domain grey-box identification for "a modern industrial robot" ([thesis record](https://www.avhandlingar.se/avhandling/18e0e64460/)) [research paper]; and general identification method papers ([Gautier & Briot power-model identification](https://core.ac.uk/download/31553322.pdf), [Brescia 2021 friction/temperature study](https://dx.doi.org/10.3390/robotics10010049)) [research paper], none of which names these robots in the snippets seen.

## 2. Pick: ABB IRB 6700-235/2.65 — identity, per-axis data, kinematics, masses, loads

### Takeaway
ABB publishes identity, ranges, speeds, ISO 9283 performance, load/inertia limits, foundation loads, component masses and motor article numbers for the IRB 6700; it does not publish gear ratios, gearbox type, motor electrical data, brake data, link centres of mass or link inertias, so those must be estimated or identified.

### Cited Findings

#### Identity
- Variants: 235 kg/2.65 m, 205/2.80, 200/2.60, 175/3.05, 155/2.85, 150/3.20, 300/2.70, 245/3.00; with LeanID dress pack the 235/2.65 becomes 220 kg. — [PS p.14](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Robot weight 1300 kg (all variants; excludes DressPack and tools). — [PS p.24](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch), [PM p.45](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]. The 2013 data sheet said 1250 - 1280 kg. — [data sheet](https://library.e.abb.com/public/a2698bc8d34a36a048257d4000330712/IRB_6700_EN.pdf) [maker document]
- Mounting: floor only, installation angle 0° ("no tilting allowed around X-axis or Y-axis"). — [PS pp.23-24](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Footprint: robot base 1004 x 720 mm. — [data sheet](https://library.e.abb.com/public/a2698bc8d34a36a048257d4000330712/IRB_6700_EN.pdf) [maker document]. Base fastening: 8 holes on a Ø800 mm circle, M24 x 100 screws quality 8.8, two guide-pin holes. — [PS p.31](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]. Optional base plate 353 kg (manual) / 360 kg, colour RAL 9005 (OmniCore spec). — [PM p.68](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch), [PS OmniCore p.32](https://search.abb.com/library/Download.aspx?DocumentID=3HAC080365-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- ISO 9283 performance for 235/2.65 (rated load, 1.6 m/s, average of a small number of robots): pose accuracy AP 0.03 mm, pose repeatability RP 0.05 mm, pose stabilization time 0.16 s (within 0.5 mm), path accuracy AT 1.7 mm, path repeatability RT 0.08 mm. — [PS p.99](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Absolute Accuracy option (CalibWare-calibrated): average 0.35 mm, max 0.75 mm, 100 % within 1 mm (all variants except LeanID). — [PS p.44](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Protection: IP67 for the whole manipulator, Standard and Foundry Plus. — [PS p.27](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Airborne noise: < 71 dB(A) Leq outside the working space. — [PS p.27](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Colour options: NCS 2070-Y60R "ABB orange standard" (209-1), RAL 9003 "ABB white standard" (209-2), RAL 7035 "ABB Graphite White std" (209-202). — [PS p.152](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Maximum Cartesian design acceleration at nominal load (235/2.65): 22 m/s² controlled motion, 41 m/s² emergency stop (includes gravity). — [PS p.79](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Reliability marketing claims (2013): "minimum time between failures has been calculated at a significant 400,000 hours", power consumption "lowered by 15 percent", annual inspection "on average ... 20 minutes". — [data sheet](https://library.e.abb.com/public/a2698bc8d34a36a048257d4000330712/IRB_6700_EN.pdf) [maker document]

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

#### Closest maker-published motor data (proxy, not the robot's own motors)
- ABB's Motor Unit MU 400 (sold as an additional-axis motor for the same controllers) has mass 27 kg, i.e. the same class as the 25-28 kg axis 1-3 motors. Published MU 400 data: nominal speed 4,700 rpm; low-speed torque 26 Nm; rms torque 20 Nm at 1,880 rpm; torque at nominal speed 10 Nm; max dynamic torque 50 Nm; torque constant 1.17 Nm/A (+5 %/-20 %); iMax 68.4 A; max average winding temperature 140 °C; rotor+brake inertia 49.3e-4 kg·m²; IP67; minimum suitable DC bus voltage 280/453 V; brake 24-60 Nm, 24 V DC ±10 %, < 34 W. MU 200 (10.3 kg, close to the 9-13 kg wrist motors): 7 Nm low-speed, 14 Nm max, 5,000 rpm, Kt 0.76 Nm/A, 30.5 A, brake 7.3-17 Nm. — [Product specification Motor Units and Gear Units 3HAC040147-001 p.39](https://search.abb.com/library/Download.aspx?DocumentID=3HAC040147-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]

#### Kinematic dimensions
- Maker dimension table for 235/2.65 (mm): axis-2 height above floor 780; lower arm E = 1135; upper arm G = 1182.5; wrist length A = 200 (350 with LeanID); other tabulated dimensions D = 2300, F = 1670, H = 209, J = 186; axis-1 turning radius front 532, back 633. — [PS pp.28-29](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- URDF joint origins (m), which reproduce the maker dimensions: joint_1 z = 0.78; joint_2 x = 0.32; joint_3 z = 1.135; joint_4 z = 0.2; joint_5 x = 1.1825; joint_6 x = 0.2; axes Z, Y, Y, X, Y, X. — [irb6700_235_265_macro.xacro](https://raw.githubusercontent.com/ros-industrial/abb/noetic-devel/abb_irb6700_support/urdf/irb6700_235_265_macro.xacro) [community repository]
- Tool flange: 11x M12 on the standard flange with H7 guide-pin hole (drawing). — [PS OmniCore p.84](https://search.abb.com/library/Download.aspx?DocumentID=3HAC080365-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]

#### Published masses (usable as link-mass constraints)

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

#### Payload, wrist torque and inertia limits
- Load diagram for 235/2.65 assumes nominal payload inertia J0 = 15 kg·m² and 50 kg extra load on the upper arm; contours run from 245 kg close to the flange down to 120 kg at large offsets (Z up to about 0.8 m, L up to about 0.5 m). "Vertical wrist" (±10°): max load 280 kg at Zmax 0.327 m, Lmax 0.100 m. — [PS pp.48-50](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Extra loads: 50 kg on the upper arm (included in load diagrams) and 250 kg on the frame of axis 1. — [PS p.23](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Max wrist torque due to payload (235/2.65): axes 4 and 5 1,324 Nm; axis 6 650 Nm; valid at 225 kg ("for reference only"). — [PS p.78](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Max moment of inertia, full axis-5 movement (±130°): axis 5 Ja5 = Load x ((Z + 0.200)² + L²) + max(J0x, J0y) ≤ 250 kg·m²; axis 6 Ja6 = Load x L² + J0z ≤ 185 kg·m². With axis 5 limited (centre line down): ≤ 275 kg·m² and ≤ 250 kg·m². — [PS pp.73-76](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Stopping distances and times (category 0 and 1) for the IRB 6700 are tabulated in a separate open document. — [Product specification - Robot stopping distances 3HAC048645-001](https://search.abb.com/library/Download.aspx?DocumentID=3HAC048645-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] (values not extracted in this session)

### Inferences
- Gearbox type (estimate): axes 1, 2, 3 and 6 are filled with Kyodo Yushi TMO 150, an oil that the ABB lubrication manual groups apart from mineral gear oils, while axes 4 and 5 use Mobilgear 600 XP 320 mineral gear oil. This pattern is consistent with cycloidal (RV-type) reducers on axes 1-3 and 6 and conventional gear trains in the upper-arm/wrist for axes 4-5, but ABB does not state the gear type or supplier, so treat this as an estimate.
- Gear ratios (estimate method): with motor nominal speeds of roughly 4,700-5,000 rpm (MU proxy) and axis speeds of 90-190 °/s (15-32 rpm), total ratios would be in the order of 150-310:1. This is an order-of-magnitude estimate from proxy data, not a published value.
- Link masses can be bracketed from the published assembly masses: base + axis-1 gearbox 240 kg; frame/axis-1 structure with balancer and motors ≈ 1100 − 510 = 590 kg (of which balancer 140 kg); lower arm 145 kg; upper arm without wrist ≈ 360 − 125 = 235 kg; wrist 125 kg. Arm system 1100 kg + base/gearbox 240 kg gives 1340 kg against the stated 1300 kg, and lower arm 145 kg + upper arm 360 kg gives 505 kg against 510 kg, so the published figures are rounded handling weights, not exact link masses.
- Inertia tensors will have to come from the STL meshes with these masses (uniform-density approximation) or from identification; the URDF gives no help.

### Gaps
- Not published by ABB in open documents: rated/max joint torques for axes 1-3, gear type and ratio, motor power/voltage/current, brake torque, resolver type, link centres of mass and inertias, balancer spring data.
- Oil amounts come from a mirror of the ABB lubrication manual read by an automated reader; the page-70 values quoted above (3.5 / 3.5 / 2.5 / 7.0 / 3.5 / 0.5 l) should be confirmed in ABB Robotics One.
- The spare-parts manual and circuit diagram (which would give motor spare-part numbers and wiring) are behind login.

## 3. Pick: controller, electrical supply, energy and fault codes

### Takeaway
The IRB 6700 runs on IRC5 (200-600 V, +10 %/-15 %, 13 kVA transformer class, 3x25 A fuses at 400-600 V) or OmniCore V250XT Type B / V400XT (380-480 V, +10 %/-15 %, 3x25 A, drive system labelled 13 kVA-650 V). ABB publishes ISO-cube power (2.9 kW on IRC5, 2.8 kW on OmniCore) and standstill power, and a complete public event-code list exists in an older (2010) revision of the IRC5 troubleshooting manual.

### Cited Findings

#### Controller models
- The IRC5 specification for this robot names the IRC5 controller with RobotWare; the product manual covers "IRC5, OmniCore"; the OmniCore product specification added "support for OmniCore V400XT" in release 23D and references the OmniCore V line specification. — [PS p.11](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch), [PM p.3](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch), [PS OmniCore p.7](https://search.abb.com/library/Download.aspx?DocumentID=3HAC080365-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- IRC5 drive system: one Main Drive Unit, "MDU-790A (for large robots)", up to three additional drive units. — [IRC5 product manual p.120](https://search.abb.com/library/Download.aspx?DocumentID=3HAC047136-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- OmniCore drive system for "IRB 4600 or larger": type E8 = drive unit HV DSQC3062 + power unit HVHP DSQC3070, labelled "13kVA-650V"; type E9 = power unit HVLP DSQC3072, "7.5kVA-650V". — [OmniCore V line spec p.24](https://search.abb.com/library/Download.aspx?DocumentID=3HAC074671-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]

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

#### Energy figures published by the maker (IRB 6700-235/2.65)
| Condition | IRC5 | OmniCore | Source |
|---|---|---|---|
| ISO cube at max velocity | 2.9 kW | 2.8 kW | [PS p.27](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch), [PS OmniCore p.24](https://search.abb.com/library/Download.aspx?DocumentID=3HAC080365-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
| Calibration position, brakes engaged | 0.16 kW | 0.24 kW | same |
| Calibration position, brakes disengaged (motors holding) | 0.71 kW | 0.87 kW | same |
| Other variants, ISO cube (IRC5) | 205/2.80 2.6; 200/2.60 2.6; 175/3.05 2.8; 155/2.85 2.7; 150/3.20 2.7; 300/2.70 3.4; 245/3.00 3.2 kW | — | [PS p.27](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document] |
- Per-cycle energy for a customer cycle is not tabulated; ABB points to RobotStudio. "Smoother movements bring reduced energy consumption." — [PS p.19](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- DC bus voltage: no explicit value for IRC5 in the documents opened. Published hints: OmniCore high-voltage drive system label "650V"; ABB motor units are specified for a "minimum suitable bus voltage in robot controller" of 280/453 V DC. — [OmniCore V line spec p.24](https://search.abb.com/library/Download.aspx?DocumentID=3HAC074671-001&LanguageCode=en&DocumentPartId=&Action=Launch), [MU spec p.39](https://search.abb.com/library/Download.aspx?DocumentID=3HAC040147-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]

#### Fault behaviour and event codes (IRC5 event log)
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

### Inferences
- DC bus (estimate): a 6-pulse rectifier on 400 V mains gives about 400 x 1.35 ≈ 540 V DC unloaded-average (peak 565 V); on 480 V about 650 V. The "650V" on the OmniCore drive label matches the top of the 380-480 V range, so 540-650 V is a reasonable working band for the twin. This is reasoning, not a published IRC5 value.
- The warning/error pairs (34401 then 34402; 34405 then 34400 then 34404; 34307, 34306, 34308) give a ready-made three-level severity model for supply and thermal faults in the twin, but ABB publishes no numeric thresholds.
- Average electrical power in production will sit between the 0.16-0.87 kW standstill figures and the 2.8-2.9 kW ISO-cube figure; the controller's own 200-250 W is included in none of the robot figures explicitly.

### Gaps
- Numeric trip thresholds (DC-link limits, motor temperature limit, position-error limit) are not published.
- Event codes for OmniCore/RobotWare 7 are in a login-only document.
- IRC5 rated kVA for the IRB 6700 at 400-480 V (no transformer) is only on the cabinet name plate, not in the open documents.

## 4. Pick: environment limits and foundation

### Takeaway
Robot: +5 to +50 °C operating, -25 to +55 °C storage, 95 % RH, floor flatness 0.3 mm, foundation resonance ≥ 22 Hz, endurance foundation loads of ±7.4 kN / 14.6 ±4.5 kN / ±21.0 kNm / ±5.0 kNm. Controller limits are tighter (0 or +5 to +45 °C, 2,000 m altitude on OmniCore).

### Cited Findings
- Robot operating ambient: +5 °C to +50 °C; below 10 °C a warm-up phase is recommended because of oil and grease viscosity; max 95 % humidity at constant temperature. — [PS p.27](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Robot storage: -25 °C to +55 °C, up to +70 °C for less than 24 h, max 95 % humidity. — [PS p.26](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- In high-speed press tending the max ambient is 40 °C. — [data sheet](https://library.e.abb.com/public/a2698bc8d34a36a048257d4000330712/IRB_6700_EN.pdf) [maker document]
- Not for explosive environments. — [PS p.23](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Altitude and vibration limits for the manipulator: not published. Cleanliness: standard and Foundry Plus 2 protection, IP67; clean-room standard ISO 14644-1 is listed only for robots with Clean Room protection. — [PS pp.11-12, 16](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Foundation: flatness 0.3 mm; minimum resonance frequency 22 Hz (the robot has resonances "in the region 10 – 20 Hz"). — [PS p.26](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Loads on foundation, floor mounted, 235/2.65 group — endurance (in operation) / max (emergency stop): Fxy ±7.4 kN / ±19.8 kN; Fz 14.6 ±4.5 kN / 14.6 ±15.7 kN; Txy ±21.0 kNm / ±37.1 kNm; Tz ±5.0 kNm / ±11.4 kNm ("extreme values that are rarely encountered ... never reach their maximum at the same time"). — [PS pp.25-26](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- IRC5 controller: operating 0 °C to +45 °C (+52 °C with option 708-2); storage -25 to +55 °C (+70 °C under 24 h); vibration max about 0.15 g operating, 0.9 g transport; bumps 5 g (11 ms); humidity per EN 60721-3-3 class 3K3 (≤ 85 % RH at 0-30 °C, ≤ 25 g/m³ above 30 °C). — [IRC5 spec p.53](https://search.abb.com/library/Download.aspx?DocumentID=3HAC047400-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- OmniCore V line: operating +5 to +45 °C; max altitude 2,000 m; storage -40 to +55 °C; shock/vibration per ETSI EN 300 019-2-3 class 3.5; same 3K3 humidity. — [OmniCore V line spec p.20](https://search.abb.com/library/Download.aspx?DocumentID=3HAC074671-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]

### Inferences
- The 14.6 kN static Fz equals about 1,490 kg-force, the same order as the 1300 kg robot plus load, which is a useful sanity check for the rigid-body model's total mass.

### Gaps
- Manipulator altitude and vibration limits are not stated in the robot documents.

## 5. Pick: maintenance schedule, service life, replacement procedures, calibration

### Takeaway
The open product manual gives a complete schedule (annual inspections, oil change every 20,000 h on all six gearboxes, SMB battery every 36 months, balancer bearing grease every 12,000 h, overhaul around 40,000 h), expected component life (gearboxes 40,000 h; harness 40,000 h normal / 20,000 h extreme; balancer 40,000 h) and step-by-step repair chapters with tools and weights, but no labour times.

### Cited Findings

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

### Inferences
- For the twin's wear model, 40,000 h gearbox life with a 20,000 h oil interval implies one oil change per gearbox life in normal duty; ABB's SIS-style "gearbox supervision" suggests modelling consumed life as a function of torque and speed history rather than clock hours.
- Because no labour times are published, any "time to repair" shown in the product must be labelled an estimate or collected from service partners.

### Gaps
- No published repair durations; no failure-rate data beyond the 400,000 h marketing figure.
- The SIS operating manual (algorithm description, counters) is behind login.

## 6. Pick: live controller data and interfaces

### Takeaway
Joint position, speed, arm-side torque and estimated external torque are readable in RAPID on a base RobotWare system; high-rate streaming (250 Hz) needs the paid EGM option; Robot Web Services is included and gives REST/WebSocket access with 200 ms or 5 s event delay classes; OPC UA/MQTT needs the IoT Data Gateway option. No documented live signal for motor temperature or energy was found.

### Cited Findings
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

### Inferences
- A practical data path for the twin with no paid options: a background RAPID task samples `GetJointData` for six axes and writes persistent variables or signals, which RWS pushes over WebSocket (high priority for PERS/IO). Expect tens of hertz at best; 250 Hz needs EGM.
- Motor current is not exposed directly; it must be derived from torque and a torque constant (for example the MU proxy Kt), which is an estimate.

### Gaps
- No open ABB document found that lists a live motor-temperature or energy-consumption signal for IRC5; RWS resource-level documentation (motion system, energy) was not reachable beyond the overview page.
- OmniCore-specific option numbers for EGM and RWS (RWS 2.0) were not extracted.

## 7. Pick: 3D and model files

### Takeaway
A ready URDF/xacro with per-link STL meshes exists under Apache-2.0 for exactly the 235/2.65 variant, including a kinematic approximation of the balancing cylinder; it has no inertial data, no joint effort limits and single-colour meshes.

### Cited Findings
- Repository: `https://github.com/ros-industrial/abb`, branch `noetic-devel`, package `abb_irb6700_support` (version 1.5.0, first release 2025-04-08, last commit to the package 2025-04-08). — [package tree](https://github.com/ros-industrial/abb/tree/noetic-devel/abb_irb6700_support), [package.xml](https://raw.githubusercontent.com/ros-industrial/abb/noetic-devel/abb_irb6700_support/package.xml) [community repository]
- Licence: Apache-2.0 (package.xml and LICENSE file); authors Michael Ripperger and Levi Armstrong (SwRI); maintained by the ROS-Industrial community, not by ABB. — [package.xml](https://raw.githubusercontent.com/ros-industrial/abb/noetic-devel/abb_irb6700_support/package.xml) [community repository]
- URDF files: `abb_irb6700_support/urdf/irb6700_235_265_macro.xacro` (and `irb6700_235_265.xacro`, plus the 200/2.60 pair). — [xacro](https://raw.githubusercontent.com/ros-industrial/abb/noetic-devel/abb_irb6700_support/urdf/irb6700_235_265_macro.xacro) [community repository]
- Meshes, all STL, split per link, with separate visual and collision sets: shared folder `meshes/irb6700/{visual,collision}/` with `base_link.stl` (515 kB visual), `link_1.stl` (747 kB), `link_5.stl` (150 kB), `link_6.stl` (117 kB), `cylinder.stl`, `piston.stl`; variant folder `meshes/irb6700_235_265/{visual,collision}/` with `link_2.stl` (447 kB), `link_3.stl` (402 kB), `link_4.stl` (507 kB). — [package tree](https://github.com/ros-industrial/abb/tree/noetic-devel/abb_irb6700_support) [community repository]
- Colours/materials: STL carries no colour; the xacro applies `material_abb_white` to every visual (RGBA 0.9254902 0.9254902 0.9058824 1, commented as RAL 9003 signal white) and yellow to collision; `abb_resources/urdf/common_colours.xacro` also defines RAL 7035 graphite white (0.7725490 0.7803922 0.7686275 1, "standard robot color May 2014 - current") and the older orange NCS 2070-Y60R (0.7372549 0.3490196 0.1607843 1). — [common_colours.xacro](https://raw.githubusercontent.com/ros-industrial/abb/noetic-devel/abb_resources/urdf/common_colours.xacro) [community repository]
- Inertial data: none; there is no `<inertial>` element on any link and every joint has `effort="0"`. Joint limits and velocities are stated to follow the ABB product specification. — [xacro](https://raw.githubusercontent.com/ros-industrial/abb/noetic-devel/abb_irb6700_support/urdf/irb6700_235_265_macro.xacro), [package.xml](https://raw.githubusercontent.com/ros-industrial/abb/noetic-devel/abb_irb6700_support/package.xml) [community repository]
- Balancer: links `cylinder` and `piston` are driven by mimic joints of joint_2 (revolute, multiplier -0.25; prismatic, multiplier 0.15), a visual approximation, not a closed kinematic loop. — [xacro](https://raw.githubusercontent.com/ros-industrial/abb/noetic-devel/abb_irb6700_support/urdf/irb6700_235_265_macro.xacro) [community repository]
- Frames: `base`, `flange`, `tool0` (tool0 rotated 90° about Y from the flange). — [xacro](https://raw.githubusercontent.com/ros-industrial/abb/noetic-devel/abb_irb6700_support/urdf/irb6700_235_265_macro.xacro) [community repository]
- Ready MuJoCo model: none in MuJoCo Menagerie. — [menagerie listing](https://github.com/google-deepmind/mujoco_menagerie) [community repository]

### Inferences
- For the browser, the nine STL files (about 4 MB) should be converted to glTF and given the RAL 7035 colour for a current-production look; the URDF colour (RAL 9003) is the clean-room white.
- A MuJoCo/URDF physics model needs: masses from section 2, inertias computed from meshes, joint torque limits (not published; estimate from load diagram and wrist torques), and the balancer modelled as a spring force rather than the mimic joints.

### Gaps
- Maker CAD downloads (ABB product page / RobotStudio library) were not opened in this session, so their format and licence are unverified.
- Mesh provenance (whether derived from ABB CAD) is not stated in the package.

## 8. Pick: the maker's own health service

### Takeaway
ABB's offering has two layers: on-controller Service Information System counters, and cloud "Connected Services" (Condition Monitoring & Diagnostics, Backup Management, Remote Access, Fleet Assessment, Asset Optimization) plus a report-based Condition-Based Maintenance service.

### Cited Findings
- Paragraph for the report: ABB Connected Services runs as a software agent inside the controller (formerly an external Remote Service box) that collects service data and sends it over HTTPS, outbound only, to ABB's cloud via wired LAN or an ABB 3G/4G gateway; the controller must be covered by a service agreement and registered by serial number, and customers view results in the MyRobot web application. — [Application manual - Controller software IRC5 pp.110-112](https://search.abb.com/library/Download.aspx?DocumentID=3HAC050798-001&LanguageCode=en&DocumentPartId=&Action=Launch), [IRC5 spec pp.78, 117](https://search.abb.com/library/Download.aspx?DocumentID=3HAC047400-001&LanguageCode=en&DocumentPartId=&Action=Launch), [OmniCore V line spec p.107](https://search.abb.com/library/Download.aspx?DocumentID=3HAC074671-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- The suite is described as five services: Condition Monitoring & Diagnostics (round-the-clock monitoring, trend analytics for mechanical units and controller measurements, e-mail/SMS alerts for critical alarms), Backup Management, Remote Access, Fleet Assessment (described as limiting the risk of critical failures in gearboxes and motors) and Asset Optimization; ABB's headline claims are up to 25 % fewer incidents and 60 % faster response. — [ABB Connected Services page](https://www.abb.com/global/en/areas/robotics/services/data-driven-services/connected-services) [maker document] (read via search-result summary; the page itself timed out when opened)
- Condition-Based Maintenance (CBM) analyses each robot's motion cycle to find the most stressed robots, compares them with a benchmark from ABB's fleet data and delivers a report with a joint usage score per robot, aimed at preventing unexpected gearbox breakdown. — [ABB Condition-Based Maintenance page](https://www.abb.com/global/en/areas/robotics/services/data-driven-services/condition-based-maintenance) [maker document] (read via search-result summary)
- The product manual ties this to maintenance planning: "ABB Connected Services and its Assessment tools can help you to identify the real stress level of your robot"; the product specification lists "Service Information System (SIS) / Condition Based Maintenance (CBM)" as "RobotWare functionality / Customer service analysis" and says the duty factor impact "can be analyzed in the add-in Mechanical Analysis in RobotStudio ... and Service Information System (SIS) data in the controller". — [PM p.122](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&DocumentPartId=&Action=Launch), [PS pp.18, 22](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- On the controller, SIS gives duty time, calendar time and gearbox supervision alarms; ABB describes the technology as one that "predicts robot service needs". — [Controller software spec p.33](https://search.abb.com/library/Download.aspx?DocumentID=3HAC050945-001&LanguageCode=en&DocumentPartId=&Action=Launch), [OmniCore V line spec p.37](https://search.abb.com/library/Download.aspx?DocumentID=3HAC074671-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]

### Inferences
- ABB's service works at the level of usage scores, counters and alarms; nothing public shows per-component physics (temperature, wear state) exposed to the customer. That is the opening for a physics-based twin.

### Gaps
- The two abb.com service pages could not be opened directly (timeouts), so the wording above is from search summaries and should be re-read before quoting.

## 9. Medium second choice: ABB IRB 4600-60/2.05 (lighter pack)

### Takeaway
The IRB 4600 has the same depth of open ABB documentation as the IRB 6700 (specification Rev AK and 456-page manual Rev AM, both 2026) and a ROS-Industrial package with DAE visual meshes, so it can reuse the whole IRB 6700 pipeline (same controllers, event codes, interfaces).

### Cited Findings
- Variants: 60 kg/2.05 m, 45/2.05, 40/2.55, 20/2.50; floor, inverted (180°) or tilted up to 15°. — [PS IRB 4600 pp.15, 21](https://search.abb.com/library/Download.aspx?DocumentID=3HAC032885-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Weight: "The IRB 4600 robot weighs 465 kg" (lifting instruction). — [PM IRB 4600 p.62](https://search.abb.com/library/Download.aspx?DocumentID=3HAC033453-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Ranges: axis 1 ±180°; axis 2 +150°/-90°; axis 3 +75°/-180°; axis 4 ±400° default; axis 5 +120°/-125°; axis 6 ±400° default. — [PS IRB 4600 p.62](https://search.abb.com/library/Download.aspx?DocumentID=3HAC032885-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Max speeds (60/2.05): 175 / 175 / 175 / 250 / 250 / 360 °/s for axes 1-6. — [PS IRB 4600 p.65](https://search.abb.com/library/Download.aspx?DocumentID=3HAC032885-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- ISO 9283 (60/2.05): pose repeatability 0.06 mm; pose accuracy 0.02 mm; linear path repeatability 0.09 mm and path accuracy 0.74 mm (at 250 mm/s); stabilization 0.10 s to within 0.4 mm. — [PS IRB 4600 p.64](https://search.abb.com/library/Download.aspx?DocumentID=3HAC032885-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Wrist torque (60/2.05): 200 Nm axes 4-5, 105 Nm axis 6, at 60 kg. — [PS IRB 4600 p.50](https://search.abb.com/library/Download.aspx?DocumentID=3HAC032885-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Power (60/2.05): ISO cube max velocity 1.53 kW; calibration position 0.24 kW brakes engaged, 0.66 kW brakes disengaged. — [PS IRB 4600 p.15](https://search.abb.com/library/Download.aspx?DocumentID=3HAC032885-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Noise < 72 dB(A); protection IP67 (Standard, Foundry Plus, Foundry Prime). — [PS IRB 4600 pp.15, 24](https://search.abb.com/library/Download.aspx?DocumentID=3HAC032885-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Environment: operating +5 to +45 °C; storage -25 to +55 °C (+70 °C under 24 h); 95 % RH. — [PS IRB 4600 pp.23-24](https://search.abb.com/library/Download.aspx?DocumentID=3HAC032885-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Foundation (floor): endurance / max — Fxy ±3940 N / ±7790 N; Fz 4350 ±2460 N / 4350 ±6360 N; Txy ±6850 Nm / ±14090 Nm; Tz ±1610 Nm / ±2960 Nm; flatness 0.5 mm; resonance ≥ 22 Hz. — [PS IRB 4600 pp.22-23](https://search.abb.com/library/Download.aspx?DocumentID=3HAC032885-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Maintenance: oil change on axis 1, 2, 3 and 5-6 gearboxes first at 6,000 h, second at 24,000 h, then every 24,000 h (duty time counter); axis-4 gearbox "No change needed"; oil-level, harness, labels, dampers, mechanical stop inspections every 12 months; battery pack 36 months or low alert (38213); overhaul every 40,000 h. — [PM IRB 4600 pp.120-121](https://search.abb.com/library/Download.aspx?DocumentID=3HAC033453-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Expected life: gearboxes 40,000 h; harness 40,000 h normal / 20,000 h extreme; SIS calculates gearbox service for axes 1-3 only. — [PM IRB 4600 p.122](https://search.abb.com/library/Download.aspx?DocumentID=3HAC033453-001&LanguageCode=en&DocumentPartId=&Action=Launch) [maker document]
- Oil (60/2.05, 45/2.05, 40/2.55): Kyodo Yushi TMO 150 in axes 1/2/3 at about 2,060 / 2,740 / 850 ml; Optimol Optigear BM 100 in axis 4 (about 3,000 ml) and axes 5-6 (about 1,900 ml). — [ABB lubrication manual 3HAC042927-001 Rev AG via manualslib p.46](https://www.manualslib.com/manual/3604231/Abb-M98.html?page=46) [maker document via third party]; the automated reader flagged the axis mapping as its "best reading", so confirm before use.
- URDF: `abb_irb4600_support/urdf/irb4600_60_205_macro.xacro`; joint origins (m) joint_1 z 0.495, joint_2 x 0.175, joint_3 z 0.9, joint_4 z 0.175, joint_5 x 0.960, joint_6 x 0.135; visual meshes DAE per link, collision STL; no inertial elements; Apache-2.0. — [xacro](https://raw.githubusercontent.com/ros-industrial/abb/noetic-devel/abb_irb4600_support/urdf/irb4600_60_205_macro.xacro), [package](https://github.com/ros-industrial/abb/tree/noetic-devel/abb_irb4600_support) [community repository]

### Inferences
- The IRB 4600 is a sensible "medium" companion because every controller-side item in sections 3, 6 and 8 applies unchanged, and its DAE meshes may already carry materials.

### Gaps
- Motor article numbers, component masses and per-variant weights for the IRB 4600 were not extracted (they are in the open product manual).
- Same non-published items as the IRB 6700: gear ratios, motor electrical data, inertias.

## 10. Consolidated spec sheets and document list

### Takeaway
The two tables below are the single-page inputs for the twin; every row has a source, and "not published" rows mark what must be estimated or identified.

### Cited Findings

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

#### Spec sheet B — ABB IRB 4600-60/2.05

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

#### Document list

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

### Inferences
- The "not published" rows in spec sheet A are exactly the parameters a physics engine needs most (joint torque limits, ratios, rotor inertia, link inertias, friction). Plan to fill them by (a) mesh-based inertia computation constrained by the published assembly masses, (b) proxy motor data from the MU specification, and (c) fitting against the maker's own published outputs: ISO-cube power 2.9 kW, standstill power 0.16/0.71 kW, max axis speeds, max TCP accelerations 22/41 m/s², foundation loads and stopping distances.

### Gaps
- Stopping-distance values for the IRB 6700 were not extracted from 3HAC048645-001 although the document is open.
- OmniCore V250XT/V400XT manuals, the OmniCore application manual and the system-parameters manual were downloaded but only keyword-searched.
