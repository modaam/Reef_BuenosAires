# AI software startups for industrial robots and robot cells — research notes

State as of 11 December 2026. Researcher notes for the report writer; no further research assumed.

**How to read this file**

- **[F]** = confirmed on a page fetched in this round (company site, press release or trade article).
- **[S]** = taken from a search-result summary in this round; the page itself was not opened. Treat as likely but not verified.
- **[M]** = from the brief or from the researcher's memory, NOT checked in this round. Never treat as fact.
- "Company claim" = the number comes from the vendor and no independent check was found.
- Research was cut short: the shared web-search budget ran out after about 40 searches, and page fetches were then rate-limited. Section D lists exactly what was not covered. The list below is long but NOT complete.

---

## (A) Long-list

### Takeaway

- 70+ companies were found with a source; about 15 are directly relevant to the new startup's product.
- The closest matches on robot health are Predictronics, MakinaRocks, Senseye (Siemens) and iFactory AI. The closest on accuracy are Xaba and Insphere. The closest on robots-as-a-service fleet monitoring is Formic.
- No company was found that builds a robot twin from datasheets plus live data and links it to health, calibration and money decisions in one product.

Column "Covers": H = health/monitoring, T = twin/simulation, C = calibration/accuracy, E = energy, M = money view. Lower-case = partial or claimed only.

### A1. Robot health, monitoring, uptime, fleet operations

| Name | Country | Founded | Funding / stage | What it does (one sentence) | How (data in → method → output) | Robot brands | Covers | Relevance | Source |
|---|---|---|---|---|---|---|---|---|---|
| Predictronics | US (Norwood, Ohio) | 2013 | Private; ISID/Dentsu Soken named as affiliate/investor; amount not found | Sells "Factory Sentinel for Industrial Robots", a ready-made robot health monitor, on its PDX platform | Motor current, position, speed from the controller (another summary adds torque, vibration, temperature) → machine-learned baseline of normal behaviour → health score per robot and per joint, alerts, "worst robots" reports [F] | "All articulated arm robots as long as the data is available"; no brands named [F] | H | High | [FAQ](https://www.predictronics.com/News_Factory_Sentinel_FAQ.html), [site](https://predictronics.com) |
| MakinaRocks | South Korea (Seoul) | 2017 | $10M Series A as of Jan 2021; later rounds not verified [F] | Industrial AI firm with a robot-arm anomaly detection case in car plants | "Sensor and numeric data" from robot arms → unsupervised deep-learning anomaly model per process, run in an MLOps platform → warnings "at least five days ahead" (company claim) [F] | "Diverse manufacturers", none named; Hyundai Robotics MOU 2021 [F] | H | High | [case study](https://www.makinarocks.ai/en/use-case/anomaly-detection-of-industrial-robots), [MOU](https://www.prnewswire.com/news-releases/makinarocks-hyundai-robotics-sign-mou-to-advance-ai-based-industrial-robot-arm-anomaly-detection-301208152.html) |
| Senseye (now Siemens Senseye Predictive Maintenance) | UK origin; owned by Siemens | Startup; acquisition year not re-checked [M: 2022] | Acquired | General predictive maintenance software with a published robot use case in automotive | Existing torque data → automatic behaviour models → flags abnormal torque trends that point to grease leaks and reducer failure [F] | Not named [F] | H | High | [Siemens robot page](https://www.siemens.com/en-us/industries/automotive/industrial-robots-predictive-maintenance) |
| iFactory AI | US (Sunnyvale) | Not stated | Not found | Markets an "AI software layer" for predictive maintenance of robot joints, servos, controllers and brakes | Torque signatures, servo current ripple, vibration, position error, temperatures, fault codes, technician notes → "ensemble ML" → reducer wear score, backlash remaining life, work orders to the maintenance system (all company claims) [F] | Names FANUC, KUKA, ABB, Yaskawa, Siemens, Rockwell as drive/controller vendors [F] | H, c | High on paper; evidence weak | [product page](https://ifactoryapp.com/predictive-maintenance/predictive-maintenance-industrial-robots-joint-servo-controller) |
| Neuron Soundware | Czech Republic (Prague) | Not stated | Backed by Inven Capital; amount not stated [F] | Acoustic predictive maintenance that lists robots among monitored machines | Clip-on sound and vibration sensors → edge unit → model of each machine's healthy sound → anomaly alerts; no controller link needed [F] | Any (sensor-based) | H | Medium | [site](https://www.neuronsw.com/) |
| IconPro (APOLLO) | Germany (Aachen, RWTH spin-off) [S] | Not stated | Private; "25+ employees" [S] | Predictive maintenance and condition monitoring software, mainly for machine tools and measuring machines | Control data (programs, errors) plus temperature, vibration, pressure, sound → ML anomaly and trend models → failure and calibration-need forecasts [F] | Robots not mentioned on the use-case page [F]; a brochure says it can connect to robots [S] | H, c | Medium-Low | [use cases](https://iconpro.com/en/use-cases/predictive-maintenance/) |
| OnePredict | South Korea (Seoul) | Not stated | Pre-IPO round reported; KOSDAQ filing planned [F] | Industrial AI for motors, substations, turbines | Manufacturing/operations data → MLOps platform → root-cause and failure-timing predictions [F] | Industrial robots NOT mentioned [F] | H | Low (lead did not hold up) | [site](https://onepredict.ai/) |
| Rotomate | Finland | 2024 | €2.1M pre-seed, June 2026, led by Kvanted [F] | "AI reliability assistant" that sits on top of existing condition monitoring | Machine data + maintenance records → analysis → root cause and recommended actions [F] | Robots not mentioned [F] | H | Low-Medium (method is relevant, asset is not) | [tech.eu](https://tech.eu/2026/06/10/rotomate-raises-eur21m-to-automate-industrial-reliability-analysis) |
| Formic | US (Chicago) | 2020 | $50M growth round (equity + debt) Oct 2026, led by Mercato Partners (secondary source) [F] | Robots-as-a-service: owns, installs, monitors and maintains robot cells for a flat monthly fee | Sensor data, production rate, uptime, cycle time → "Core" control software + "Colony"/"Cortex" AI anomaly detection → remote technicians fix issues [F] | Not stated; KUKA and an own-brand arm appear in site images (inference) [F] | H, m | High | [site](https://formic.co/), [Robot Report 2024](https://www.therobotreport.com/formic-focuses-on-ease-of-use-new-robot-software/), [funding](https://www.under30ceo.com/manufacturing-automation-formic-50m-raise/) |
| Hirebotics | US (Nashville) | Not stated | Not stated | Sells app-controlled cobot welding, cutting and painting cells with a cloud app (Beacon) | Live production data per cell (parts, arc-on time, cycle time, consumables) → cloud app → dashboards, remote support, "AI Suggestions" on paid tier [F] | Universal Robots, FANUC CRX [F] | h, m | Medium | [site](https://www.hirebotics.com/) |
| Flexxbotics | US | Not stated | Unclear: sources give $2.9M to $10M total; SEC Form D shows ~$5.9M sold July 2026 [S] | Software that connects robots, machines and factory systems and automates responses to drift | Protocol-level machine data → baselines and operating rules → rule-based "autonomous process control"; AI optional [F] | "1,000+ makes and models of factory equipment" (company claim) [F] | h | Medium | [site](https://www.flexxbotics.com/) |
| Formant | US | 2017 [S] | ~$45M total; last round $21M Oct 2023 [S] | Cloud platform for robot fleet monitoring, intervention and AI agents | Robot telemetry and alarms → cloud + agentic AI → dashboards, alerts, faster alarm resolution (60% faster on 47 Intel alarms, company claim) [F] | "Every kind of robot"; cases are mobile/field robots, not factory arms [F] | H | Medium | [site](https://formant.ai/) |
| InOrbit | US (Mountain View) | 2017 | Series A Sept 2025 (reported $10M; total ~$12.8M) [F][S] | "RobOps" software that coordinates fleets of robots, people and AI agents | Fleet data → orchestration platform → monitoring and coordination; open-sourcing "OpenRobOps" in 2026 [F][S] | Mostly mobile robots; arms not specified [F] | H | Low-Medium | [Robot Report](https://www.therobotreport.com/globant-invests-inorbit-series-a-funding-advance-robot-orchestration/) |
| Viam | US | Not stated | ~$117M total; $30M March 2025 [S] | Developer platform to build, deploy and operate robots with vendor-neutral arm APIs | Open-source server on the machine → cloud → fleet monitoring, over-the-air updates, data capture, ML training [F] | Logos: Universal Robots, UFactory, Yaskawa, Dobot [F] | h | Low-Medium | [site](https://www.viam.com/) |
| Alloy Robotics | Australia / US (Sydney, San Francisco) | 2025 | $8M seed Aug 2026 at $80M valuation, led by Square Peg; ~$10.5M total [F] | AI agents that find the root cause of robot failures from fleet data | Logs, telemetry, video, sensor data + Slack/Jira context → AI agents → findings tied to mission, timestamp and signal [F] | Drones, navigation, humanoids, etc.; industrial arms not mentioned [F] | H | Medium (method), Low (market) | [press release](https://www.prnewswire.com/news-releases/alloy-robotics-raises-8m-to-help-engineers-debug-robot-fleets-with-ai-agents-302849699.html) |
| Ember Robotics | US (San Francisco) | YC Summer 2024 | ~$500k pre-seed Sept 2024 [S] | "Datadog for robots": edge-first hardware and system diagnostics | Edge diagnostics on the robot → fleet-wide monitoring [S] | Robots and IoT in general; team of 2 [S] | H | Low-Medium | [YC](https://www.ycombinator.com/companies/ember-robotics) |
| MachineMetrics (UR connector) | US | Not checked | Not checked | Machine monitoring platform with a Universal Robots connector | Cobot status data → cloud → productivity insight, alerts, remote troubleshooting (2022 item, may be outdated) [S] | Universal Robots | h | Low-Medium | [automation.com](https://www.automation.com/article/machinemetrics-universal-robots-automate-robot) |
| RoboMon (Daaco Works) | Not verified | Not verified | Not verified | Cloud monitoring add-on for Universal Robots cobots | URCap on the robot → cloud → health monitoring; 14-day free trial then subscription [S] | Universal Robots (PolyScope 3.5+) | H | Medium (small player) | [mmsonline](https://mmsonline.com/products/cobot-monitoring-for-universal-robots-equipment) |
| Odin Robotics | US (San Francisco) | YC Fall 2026 | YC-stage; team of 2 [F] | Robot arms for existing factories with an "OS" linking robots to machines, data and software | Not detailed [F] | Not stated | h | Low-Medium (very early) | [YC](https://www.ycombinator.com/companies/odin-robotics) |
| RobCo | Germany (Munich) | 2020 | $100M Series C, Jan 2026, co-led by Lightspeed and Lingotto [S] | Modular robots with AI vision and no-code software, sold as a full stack | Own hardware + software; no published health-monitoring detail found [S] | Own robots | h | Low-Medium | [Robot Report](https://www.therobotreport.com/robco-raises-100m-scale-industrial-automation/) |
| Alias Robotics | Spain (Basque Country) | 2018 | Backed by European Innovation Council; amount not stated [F] | Robot cybersecurity: endpoint protection and tamper-evident "black box" for robots | Software agent on the robot → security monitoring and forensics [F] | Arms, AGVs, ROS; ABB and KUKA logos shown [F] | — | Low (adjacent) | [site](https://aliasrobotics.com/) |

Note, out of scope but important: Universal Robots' own "UR Connect" is reported to include "predictive gear wear analysis" that forecasts joint wear [S] ([UR page](https://www.universal-robots.com/services/ur-connect); the page returned 404 on fetch, so this rests on the search summary only).

### A2. Accuracy, calibration, AI control

| Name | Country | Founded | Funding / stage | What it does | How (data in → method → output) | Robot brands | Covers | Relevance | Source |
|---|---|---|---|---|---|---|---|---|---|
| Xaba | Canada (Toronto) | 2022 | $8M total seed; $6M extension April 2025 led by Hitachi Ventures [F] | "xCognition": AI control layer that models a robot's real physical behaviour and generates robot and PLC programs | Robot/cell data + text specs → physics-informed neural network acting as a digital twin of the robot's elastic and dynamic behaviour, plus graph neural networks → corrected motion, generated programs; "10x accuracy" (company claim) [F] | None named; "new and legacy" robots, CNC, PLCs [F] | C, T | High | [Robot Report](https://www.therobotreport.com/xaba-raises-6m-build-synthetic-brains-industrial-robots/), [Machine Design](https://www.machinedesign.com/automation-iiot/video/55309822/xaba-qa-integrating-physical-ai-with-physics-and-mechanics-of-industrial-machines) |
| Insphere | UK (Bristol & Bath Science Park) [S] | "Over a decade" ago [F] | £3.7M round and £1.5M from Foresight Williams reported, dates not confirmed [S] | "IONA" sensor network measures where the robot really is and corrects it; also sells robot diagnostics and calibration | External metrology sensors around the cell → position measured at 10 frames/s, with machine learning → guidance/correction through its ORA software; target better than 0.1 mm [F] | Not named [F] | C, h, t | High | [site](https://www.insphereltd.com/), [metrology.news 2023](https://metrology.news/advancing-aerospace-robotics-with-metrology-guidance) |
| Inbolt | France (Paris) | 2019 | $12.5M Oct 2026 led by Shift4Good; $34M total [F] | 3D-vision guidance so robots adapt to parts that are not exactly where expected | 3D camera → AI software layer → real-time correction of the robot path [F] | FANUC, ABB, KUKA, Yaskawa, Comau, Universal Robots; 200+ robots in 100+ factories (company claim) [F] | C | Medium | [MMH](https://www.mmh.com/article/inbolt_raises_12.5m_to_bring_sight_and_intelligence_to_industrial_robots) |
| AICA | Switzerland (EPFL spin-off) [S] | Not stated | CHF 2.35M, April 2025, led by Momenta; Schaeffler is investor and user [F] | Real-time force-adaptive control software for contact tasks | Force/sensor feedback → impedance control + learned motion → adaptive robot behaviour; "hardware-agnostic" [F] | Not named | C | Medium | [Venture Kick](https://venturekick.ch/AICA-closes-a-235-CHF-million-investment-round-bringing-realtime-intelligence-to-industrial-control) |
| Luffy AI | UK | 2019 [S] | £8.1M Series A, July 2026, led by BGF [F] | Self-tuning "neuroplastic" controllers, first for electric motor drives | Small neural networks trained in simulation, then adapt during operation on the device, no cloud [F] | Motors/drives today; robotics is a later target [F] | C, e | Medium | [tech.eu](https://tech.eu/2026/07/07/luffy-secures-ps81m-to-scale-real-time-adaptive-control-technology) |
| Micropsi Industries | Germany / US | Not stated | $30M Series B Feb 2022; nothing newer found [S] | "MIRAI": camera-based learned control that corrects robot motion during a task | Cameras → learned control from real-world data → real-time motion correction [F] | Not stated | C | Medium-Low; status unclear | [site](https://www.micropsi-industries.com/about) |
| Linkwiz | Japan (Hamamatsu) | Not checked | Suzuki Global Ventures invested Feb 2026; totals conflict between $4M and $22M [S] | "L-ROBOT" auto-corrects robot paths for welding/coating; "L-QUALIFY" inspection | 3D scan of each part → software adjusts the robot program [S] | Not checked | C | Medium | [StartupIntros](https://startupintros.com/news/linkwiz-series-c-extension-2026-02-20) |
| Trener Robotics (formerly T-Robotics) | Norway / US (HQ not verified) | Not checked | $32M Series A Feb 2026; >$38M total [S] | "Acteris": pre-trained skills so robots take plain-language instructions | Human demos, robot data, process video → pre-trained skill models → executable automation; first use is CNC tending [S] | ABB, Universal Robots, FANUC [S] | — | Medium-Low | [Business Wire](https://www.businesswire.com/news/home/20260210315522/en) |
| Jacobi Robotics | US (Berkeley) [S] | Not checked | $5M seed July 2024; no later round found [F] | AI motion planning and mixed-case palletizing software | Cell model → fast motion planner → robot programs; sells through ABB, Fortna, Formic [F] | ABB named as partner [F] | T | Low-Medium | [press page](https://jacobirobotics.com/press) |
| Realtime Robotics | US | Not checked | Series A $31.4M (2021); later raises reported, undated [S] | "Resolver": cloud motion planning that optimises multi-robot cells | Cell model → cloud planner run in parallel → collision-free paths, interlocks, shorter cycle time [F] | KUKA logo; integrations with Visual Components and Mitsubishi tools [F] | T | Low-Medium | [site](https://rtr.ai/) |
| Augmentus | Singapore / US | 2019 | $11M Series A+ July 2025; Applied Ventures strategic investment Oct 2025 [F][S] | No-code robot programming from 3D scans for finishing and welding | 3D scan → point cloud → automatic toolpaths, adjusted in real time [F] | "Major brands", none named [F] | c, T | Medium-Low | [Robot Report](https://www.therobotreport.com/augmentus-gets-funding-scale-robotics-software-high-mix-production/) |
| Chitose Robotics | Japan | Not stated | Not stated | "Kurubo" integration platform and "retrofit physical AI" for existing industrial robots | Not described on the site [F]; visual-feedback, calibration-free control is [M] | Not stated | c | Low-Medium | [site](https://chitose-robotics.com/) |
| Tangram Vision | US | Not stated | Not stated | "MetriCal" sensor calibration software, now with hand-eye support | Multi-sensor data → one joint optimisation → calibration plus quality report [F] | Sensor-level, not robot-brand specific | C (sensors) | Low-Medium | [site](https://www.tangramvision.com/) |
| Telekinesis | Germany | Not stated | Not stated | "Agentic OS": describe a task in words, agents simulate and write the robot program | Prompt → AI agent → Python robot code tested in simulation (NVIDIA Isaac Sim in preview) [F] | "10+ hardware OEMs", UR10e shown [F] | T | Low-Medium | [site](https://www.telekinesis.ai/) |
| PickNik Robotics | US | 2015 (product history) | Acquired by Qualcomm, Sept 2026 [F] | "MoveIt Pro" developer platform for robot-arm applications | ROS-based skills library, behaviour trees, simulation [F] | Not named | T | Low | [site](https://picknik.ai/) |
| Mech-Mind | China | Not stated | Listed in Hong Kong (09615.HK), so no longer a startup [F] | 3D cameras and vision/AI software for robot guidance | 3D camera → vision + deep learning → robot guidance [F] | Not stated | c | Low | [site](https://www.mech-mind.com/) |
| Flexiv | US / China | 2016 | Growth round led by Invus, March 2026, size undisclosed [F] | Force-sensing "adaptive" robot maker | Own hardware [F] | Own robots | — | Low (robot maker) | [RoboticsTomorrow](https://www.roboticstomorrow.com/news/2026/03/19/flexiv-secures-capital-from-leading-evergreen-investor-to-scale-global-deployment-of-adaptive-robots/26287/) |
| Sereact | Germany | Not stated | $116M Series B led by Headline [F] | AI picking for warehouse robots | Vision-language model → picks; ~1 remote intervention per 53,000 picks (company claim) [F] | Not stated | — | Low | [site](https://www.sereact.ai/) |
| Mujin | Japan / US | Not checked | $133M Series D+, Dec 2025 [F via list] | Intelligent robot controller for logistics/manufacturing | Not researched | Multiple | — | Low | [deal tracker](https://newmarketpitch.com/blogs/news/industrial-robotics-funding-analysis) |
| Acumino | Not checked | Not checked | $12M seed, June 2026 [F via list] | AI software for teaching robots in factories | Not researched | — | — | Low | [deal tracker](https://newmarketpitch.com/blogs/news/industrial-robotics-funding-analysis) |
| Mowito | Not checked | Not checked | $3M seed, July 2026 [F via list] | Edge autonomy software for industrial robots | Not researched | — | — | Low | [deal tracker](https://newmarketpitch.com/blogs/news/industrial-robotics-funding-analysis) |
| Eureka Robotics | Not checked | Not checked | $11M Series A, Dec 2024 [F via list] | 3D vision for robotic bin picking (high-accuracy focus is [M]) | Not researched | — | c | Low | [deal tracker](https://newmarketpitch.com/blogs/news/industrial-robotics-funding-analysis) |
| microagi | Not checked | Not checked | $55M seed, July 2026 [F via list] | Adapts robot AI models to industrial tasks | Not researched | — | — | Low | [deal tracker](https://newmarketpitch.com/blogs/news/industrial-robotics-funding-analysis) |
| Launchpad Build AI | US / UK (El Segundo, Edinburgh) | Not stated | $11M Series A, Oct 2025 [F via list] | "Manufacturing language model" plus robotics to design and deliver automation faster | Not detailed; claims 50% time and cost saving (company claim) [F] | Not stated | — | Low | [site](https://www.launchpad.build/) |
| Tangent Robotics; Extend Robotics | Not checked | Not checked | $4.5M seed; $3.3M seed (both Sept 2026) [F via list] | Perception/manipulation software; remote operation software | Not researched | — | — | Low | [deal tracker](https://newmarketpitch.com/blogs/news/industrial-robotics-funding-analysis) |

### A3. Digital twins, simulation, programming, testing

| Name | Country | Founded | Funding / stage | What it does | How | Robot brands | Covers | Relevance | Source |
|---|---|---|---|---|---|---|---|---|---|
| Wandelbots | Germany | Not stated | No 2026 round found [S] | "NOVA": one software layer to simulate, program and run robots of different brands | Brand-neutral API + link to NVIDIA Isaac Sim/Omniverse → program in the twin, deploy to the real robot [F][S] | Partner logos: Universal Robots, Stäubli, Yaskawa, KUKA, FANUC, ABB, Agibot; customers Schaeffler, Volkswagen [F] | T | Medium-High | [site](https://www.wandelbots.com/), [NVIDIA/VW case](https://www.nvidia.com/en-us/case-studies/volkswagen-with-wandelbots-nova-and-isaac-sim) |
| Intrinsic | US (now inside Google) | 2021 spin-out | Moved from Alphabet into Google, Feb 2026 [F] | "Flowstate" platform for building robot applications; Foxconn joint venture | Simulation + AI vision/grasp models + Gemini models [F] | Not named | T | Medium | [TechCrunch](https://techcrunch.com/2026/02/25/alphabet-owned-robotics-software-company-intrinsic-joins-google) |
| Fuzzy Logic Robotics | France [M] | Not stated | Not stated | "Fuzzy Studio" simulation and control; now a welding product (WeldMate) and an AI-agent gateway | Library of interactive robot models ("robotic digital twins") → no-code programming → real-time control [F] | "Not tied to one brand", none named [F] | T | Medium | [site](https://flr.io/) |
| Antioch | US (New York) | 2025 | ~$4.24M pre-seed, Dec 2025 [F] | Cloud simulation so robot teams test software on thousands of twins in parallel | Simulation on NVIDIA Omniverse, hooked into the software release pipeline [F] | Robot builders (construction, security) [F] | T | Low-Medium | [Robot Report](https://www.therobotreport.com/antioch-raises-pre-seed-funding-accelerate-ai-robotics-testing/) |
| Physicl | Not stated | Not stated | $10M seed, Nov 2026, led by Inovia [F] | Turns real-world captures into physically accurate 3D scenes for robot training | Images/lidar → 3D assets with geometry, materials, physics → synthetic training data [F] | Industrial robots not mentioned [F] | T | Low | [TechCrunch](https://techcrunch.com/2026/11/06/physicl-raises-10m-to-make-the-digital-world-real-enough-for-robots/) |
| Duality AI | US [M] | Not stated | Backers shown: Drive Capital, HG Ventures, Lemnos [F] | "Falcon" digital-twin simulator for testing autonomy and generating synthetic data | Unreal-based twins tuned to match observed data [F] | Arms not mentioned [F] | T | Low | [site](https://www.duality.ai/) |
| Lightwheel | Not stated | Not stated | Not stated | Simulation assets, human demonstration data and evaluation for robot learning | Physically accurate simulated worlds → training data and model tests [F] | Arms not mentioned [F] | T | Low | [site](https://www.lightwheel.ai/) |
| Robotec.ai | Poland (Warsaw) | Not stated | Now part of AMD [F] | Digital twins and physics simulation for autonomous systems | "Digital twin of a real site in 7 days" (company claim) [F] | Mostly mobile/mining/warehouse [F] | T | Low | [site](https://robotec.ai/) |
| Simumatik | Sweden origin [M]; a Virtualware product [F] | Not stated | Not stated | Digital twin and virtual commissioning platform | Emulation of machines and controls [F] | Not stated | T | Low | [site](https://simumatik.com/) |
| YK-Robotics | Not checked | Not checked | ~$1.2M seed, Oct 2026 [F via list] | Software to program, simulate and operate robot cells | Not researched | — | T | Low-Medium (unresearched) | [deal tracker](https://newmarketpitch.com/blogs/news/industrial-robotics-funding-analysis) |
| Robocurve | US (San Francisco) | YC Summer 2026 | $10M seed [S] | Independent, open-source benchmarks of AI-controlled robots in the real world | Real-robot evaluation runs [S] | — | — | Low | [YC](https://www.ycombinator.com/companies/robocurve) |
| Outworld Labs; Moving Atoms; Enact; Asim | US (YC 2026) | 2026 | YC-stage [F] | Physics simulation for robot models; video model that simulates robot actions; physical benchmark sites; independent robot safety testing | Not researched | — | T | Low | [YC robotics list](https://www.ycombinator.com/companies/industry/robotics) |
| IGS (Virtuous) | Not checked | Not checked | Not checked | Omniverse-based simulation software used by SCHUNK for pick-and-place | Not researched | — | T | Low | [NVIDIA blog](https://blogs.nvidia.com/blog/automatica-robotics-2025) |
| Vention | Canada [M] | Not checked | $110M Series D, Jan 2026 [F via list] | Online platform to design, order and run automation cells; "MachineMotion AI" controller | Not researched (fetch blocked) | Several [M] | t | Low-Medium | [deal tracker](https://newmarketpitch.com/blogs/news/robotics-software-list-deals) |

### A4. Shut down, absorbed, or shrinking

| Name | What happened | Lesson | Source |
|---|---|---|---|
| READY Robotics (US) | Shut down Aug 2024 after raising about $40M; its brand-neutral "ForgeOS" was bought by Standard Bots in Nov 2024 [F] | It "had difficulty persuading robot manufacturers to work with ForgeOS" [F] | [Robot Report](https://www.therobotreport.com/standard-bots-acquires-ready-robotics-ip-advance-ai-robot-training/) |
| Rapid Robotics (US) | "Wound down in 2025" per an investor's portfolio page; no other coverage found [F] | Robots-as-a-service is hard to sustain | [Bee Partners](https://beepartners.vc/rapid-robotics/) |
| Symbio Robotics (US) | Listed as alive, but team reported down 50% in a year [S] | AI assembly control for carmakers did not scale visibly | [CB Insights](https://www.cbinsights.com/company/symbio-robotics) |
| Micropsi Industries | No funding or product news found after April 2024; site still live in 2026 [F][S] | Status uncertain | [site](https://www.micropsi-industries.com/about) |
| ArtiMinds (Germany) | Its web address artiminds.com now redirects to an unrelated foreign domain; the redirect was not followed | Possible lapsed domain or company change; status unknown | Observed on fetch of https://www.artiminds.com/ |
| Intrinsic, PickNik, Robotec.ai, Senseye | Absorbed by Google (Feb 2026), Qualcomm (Sept 2026), AMD, Siemens respectively [F] | Big tech and industrial groups are buying robot software | See rows above |

### A5. Used-robot and refurbishment players

| Name | What it does | AI used? | Source |
|---|---|---|---|
| iGAM (US, Detroit) | Buys, tests, refurbishes and resells FANUC, KUKA, ABB, Yaskawa robots | No. Manual checks by technicians: controller hours, alarm history, backlash, sounds, drive current, encoder feedback [F] | [iGAM](https://igam.com/robot-capabilities/) |
| Robotbids | Marketplace for new and used robots, 12.5% seller fee, opened April 2025 | No. Sellers upload condition reports, videos, maintenance history; optional inspection [F] | [RoboticsTomorrow](https://www.roboticstomorrow.com/news/2025/04/16/sell-new-used-robots-with-confidence-%E2%80%94-robotbids-the-marketplace-built-on-trust-opened-this-week/24596) |
| UsedRobotsAI (Spain) | Used robot supplier with 6-month warranty [S] | Not shown | [site](https://usedrobotsai.com/) |
| Surplex | A market-report page claims an "AI-driven condition assessment tool" that cuts inspection time 40%. NOT confirmed from any primary source; treat as unverified [S] | Claimed only | [market report page](https://www.marketreportanalytics.com/reports/used-and-refurbished-robots-61402) |

### A6. Already known from round one (one line each, not re-researched)

- Olis Robotics, Dynalog, Cognibotics, RoboDK, Cyberwave, MetAI, Onyx Robotics, Doc2DT: no new information gathered.
- Parallax Worlds: $4M seed in Nov 2025 led by Pear, $4.9M total; customer Orangewood Labs [S] ([Robot Report](https://www.therobotreport.com/parallax-worlds-raises-4m-stress-test-robots-hyper-realistic-digital-twins/)).
- Sunrise Robotics: $8.5M seed June 2025; scans a workstation, builds a twin, trains control in simulation [S] ([Fortune](https://fortune.com/2025/06/13/sunrise-robotics-seed-funding-8-5-million-plural-industrial-robots/)).

### A7. Out of scope, one summary line

- "Robot brain" and full-stack robot makers are absorbing most of the money: Mind Robotics (Rivian spin-out) raised $115M seed, $500M Series A (March 2026) and $400M (May 2026) [S] ([TechCrunch](https://techcrunch.com/2026/03/11/rivian-mind-robotics-series-a-500m-fund-raise-industrial-ai-powered-robots/)); Standard Bots $200M (June 2026), Path Robotics $300M (Nov 2026), Foundry Robotics $100M (Oct 2026), Eka Robotics $150M (Oct 2026) per a third-party deal tracker [F via list] ([tracker](https://newmarketpitch.com/blogs/news/robotics-software-list-deals)). Physical Intelligence, Skild and Figure were not researched.

### A8. Leads from the brief that could NOT be checked (no source retrieved; do not cite as fact)

Apera AI (site blocked), CapSen, Roboception, Wiest AG, Teconsult, drag&bot, Synapticon, Movensys, HowToRobot, Sojo Industries, GrayMatter Robotics, Machina Labs, Dexterity, Third Wave, RoboTwin, HAL Robotics (site certificate error), Plus One Robotics, igus smart plastics, "Acubed", "Scout". Also not checked: robot-related work at Augury, Treon, Novity, Hellbender (these surfaced in searches as general industrial monitoring or camera firms, not robot-specific).

---

## (B) Deep profiles of the most relevant companies

### B1. Predictronics — robot health from controller signals

**Cited findings**

- Founded 2013 by researchers from the University of Cincinnati's Center for Intelligent Maintenance Systems; based in Norwood, Ohio. — [Predictronics](https://predictronics.com)
- Product: "Factory Sentinel for Industrial Robots", described as "a ready-to-deploy platform to monitor industrial robots, prevent unexpected failures". It sits on the PDX platform. — [Predictronics](https://predictronics.com)
- Data: it "takes motor, current, position and speed data and runs it through a machine learning algorithm to model the baseline behavior of a robot". — [FAQ](https://www.predictronics.com/News_Factory_Sentinel_FAQ.html)
- Setup: it "collects about 30 data files from the robot" to learn normal behaviour, then collects data "every 12 or 24 hours". Continuous streaming is not needed. — [FAQ](https://www.predictronics.com/News_Factory_Sentinel_FAQ.html)
- Connection: no protocol is named. The customer "will also need to retrieve robot data from controllers" and "a designated IT specialist is needed to set up a server". — [FAQ](https://www.predictronics.com/News_Factory_Sentinel_FAQ.html)
- Output: an overall health indicator per robot, joint-level detail, text/email alerts, and periodic reports showing the "five to 10 worst robots". — [FAQ](https://www.predictronics.com/News_Factory_Sentinel_FAQ.html)
- Scope: "medium to large articulated arm robots"; works "for all articulated arm robots" if the data exists. Main buyers are car makers. — [FAQ](https://www.predictronics.com/News_Factory_Sentinel_FAQ.html)
- Stated limits: "Instantaneous failures cannot be predicted"; and "the primary challenge is whether or not the robot manufacturer enables the collection of these parameters". — [FAQ](https://www.predictronics.com/News_Factory_Sentinel_FAQ.html); [robot failures article](https://predictronics.com/News_Robot_Failures.html) (second quote from search summary)
- Named customers on the site (not robot-specific): Daikin, Emerson, Komatsu, Maxion Wheels, Nippon Steel, TVS, Hino Motors. Partners include Siemens MindSphere (a robot health app) and AWS. — [Predictronics](https://predictronics.com)
- The newest news items on the homepage are from 2023. — [Predictronics](https://predictronics.com)

**Inferences**

- This is the nearest existing product to the "health tracking" part of the new startup. It gives a health score, not a moving maintenance date, not a cost view, not calibration.
- Batch data pulls every 12 to 24 hours mean it is trend monitoring, not real-time.
- No news since 2023 suggests low commercial momentum, but this is a guess from the website alone.

**Gaps:** pricing, number of robots monitored, robot brands actually connected, funding.

### B2. MakinaRocks — anomaly detection across thousands of robot arms

**Cited findings**

- Founded 2017, Seoul and Silicon Valley; $10M Series A as of January 2021. — [PR Newswire](https://www.prnewswire.com/news-releases/makinarocks-hyundai-robotics-sign-mou-to-advance-ai-based-industrial-robot-arm-anomaly-detection-301208152.html)
- Method: a self-developed "unsupervised learning-based anomaly detection algorithm" learns "the data distribution patterns of robotic arms during normal operation"; custom models per production process; fleet managed in an MLOps environment. — [MakinaRocks case study](https://www.makinarocks.ai/en/use-case/anomaly-detection-of-industrial-robots)
- Result claimed: anomalies detected "at least five days ahead of time" in an automotive plant doing assembly, painting and welding. — [MakinaRocks case study](https://www.makinarocks.ai/en/use-case/anomaly-detection-of-industrial-robots)
- Scale claims conflict: "over 10,000 robotic arms in operation" at the plant, "over 1,500 robotic arm models from diverse manufacturers" on the fetched page, and "more than 400 robot arm models" in a search summary of another page. — [case study](https://www.makinarocks.ai/en/use-case/anomaly-detection-of-industrial-robots); [second page](https://makinarocks.ai/?p=980)
- January 2021 agreement with Hyundai Robotics to build deep-learning failure prediction and connect it to Hyundai's "Robot Monitoring System (HRMS)", including model updates after task changes or repairs. — [PR Newswire](https://www.prnewswire.com/news-releases/makinarocks-hyundai-robotics-sign-mou-to-advance-ai-based-industrial-robot-arm-anomaly-detection-301208152.html)

**Inferences**

- MakinaRocks sells a general industrial AI platform; robots are one use case delivered as a project, not a packaged robot product.
- The need to retrain after a program change or repair is a known weak point of baseline-learning methods; the Hyundai agreement names it explicitly.

**Gaps:** exact signals used, accuracy, false alarm rate, customer name, pricing, funding after 2021.

### B3. Senseye (Siemens) — torque-trend monitoring at car-plant scale

**Cited findings**

- The Siemens app "detects abnormal torque trends and leads your maintenance technicians to the potential grease leak issues", which can cause reducer failure on a single axis. — [Siemens](https://www.siemens.com/en-us/industries/automotive/industrial-robots-predictive-maintenance)
- One global car maker monitors more than 10,000 machines of 100 types with 500+ users, using existing sensor data. — [Siemens](https://www.siemens.com/en-us/industries/automotive/industrial-robots-predictive-maintenance)
- The old senseye.io address now redirects to Siemens. — observed on fetch of https://www.senseye.io/

**Inferences**

- This is the strongest proof that gearbox (reducer) problems can be caught from torque data that robots already produce, with no extra sensors.
- It is now an incumbent product, sold inside Siemens' service business.

**Gaps:** brands supported, connection method, pricing. The main Senseye product page could not be fetched (rate-limited).

### B4. iFactory AI — the broadest claims, the thinnest proof

**Cited findings**

- Positions itself as "the AI software intelligence layer — not a robot manufacturer or hardware vendor", based in Sunnyvale. — [iFactory](https://ifactoryapp.com/predictive-maintenance/predictive-maintenance-industrial-robots-joint-servo-controller)
- Claimed inputs: joint torque signatures, servo current ripple, vibration, position error, winding temperature, drive fault codes, brake current, plus technician shift reports and repair records. — same page
- Claimed outputs: harmonic reducer wear score, gear backlash remaining life, encoder drift alert, capacitor ageing, brake wear, work orders into the maintenance system. — same page
- Claimed performance: 4 to 8 weeks' warning, 70 to 80% accuracy for joint and servo failures, "6–12 months of tuning needed for production accuracy". No sources, no named customers. — same page

**Inferences**

- The page reads as search-optimised marketing. It shows what buyers are being promised, not what is proven.
- Its feature list (reducer wear, encoder drift, remaining life) is the closest written match to the new startup's health scope, so it is worth a direct product check.

**Gaps:** whether a working robot product exists, founding date, funding, customers.

### B5. Formic — how a robots-as-a-service firm watches its own fleet

**Cited findings**

- Founded 2020, Chicago. Flat recurring monthly fee covering "equipment, software, maintenance, financing and monitoring", no upfront cost. — [under30ceo, citing an Oct 2026 release](https://www.under30ceo.com/manufacturing-automation-formic-50m-raise/)
- $50M growth funding in Oct 2026 led by Mercato Partners with debt from S2G. — same source (secondary; not checked against the original release)
- Scale: "hundreds of robots", 100+ plants in 30+ states, 750,000+ production hours, 97% renewal. — same source
- Uptime: 99.6% in that article; Formic's own site showed 99.30% over the last 12 months and 804,237 production hours when fetched. The two figures differ. — [Formic](https://formic.co/)
- Software: "Core" captures sensor data, production rates, uptime and cycle times; "Colony 2.0" uses AI across all robots to predict anomalies; technicians fix issues by remote access. — [Robot Report, Feb 2024](https://www.therobotreport.com/formic-focuses-on-ease-of-use-new-robot-software/)
- 2026 site wording: "Cortex" does perception, learning, anomaly detection and over-the-air updates; "Core" does real-time, safety-rated motion. — [Formic](https://formic.co/)
- At launch Formic said customers pay nothing for downtime (2021 item, may no longer apply). — [automation.com, 2021](https://www.automation.com/en-us/articles/august-2021/first-fully-customized-robotics-service-hire) (search summary)

**Inferences**

- Formic carries the cost of downtime and repairs itself, so it has a direct money reason to predict failures. It is both a possible customer and a possible competitor for fleet health software.
- It publishes uptime, not component health, energy or accuracy. Its monitoring appears built for its own standard cells, not sold as a product.

**Gaps:** robot brands, what signals feed anomaly detection, whether it does repair-versus-replace analysis.

### B6. Xaba — a learned physical model of the robot inside the controller

**Cited findings**

- Founded 2022, Toronto; $8M seed total, latest $6M led by Hitachi Ventures (April 2025). — [Robot Report](https://www.therobotreport.com/xaba-raises-6m-build-synthetic-brains-industrial-robots/)
- xCognition is a "proprietary physics-informed deep artificial neural network model"; earlier coverage describes a digital twin of the robot's elastic, dynamic and mechanical traits. — [Machine Design](https://www.machinedesign.com/automation-iiot/video/55309822/xaba-qa-integrating-physical-ai-with-physics-and-mechanics-of-industrial-machines); [Business Wire 2024](https://www.businesswire.com/news/home/20240109300568/en) (search summary)
- Claim: it "improved accuracy and consistency of the commercial robot by a factor of 10X" in a two-phase test (trajectory, then drilling an aluminium plate) with Lockheed Martin. — [Machine Design](https://www.machinedesign.com/automation-iiot/video/55309822/xaba-qa-integrating-physical-ai-with-physics-and-mechanics-of-industrial-machines)
- It also generates robot programs and PLC code from text ("PLCfy") and has a large-format 3D printing product ("xTrude"). — [Robot Report](https://www.therobotreport.com/xaba-raises-6m-build-synthetic-brains-industrial-robots/)
- Other company claims: 10x repeatability and accuracy, 40x faster deployment, 90% less downtime. — [Control.com, May 2025](https://control.com/news/ai-powered-xcognition-from-xaba-pushes-robotic-automation-forward/)

**Inferences**

- Xaba is the nearest startup to "AI model of the individual robot's real behaviour", but it uses the model to control and program the robot, not to track health or drift over time.
- Sources do not say what measurement is needed to train the model (a laser tracker is likely but unconfirmed).
- The product spread (accuracy, code generation, 3D printing) on $8M suggests thin focus.

**Gaps:** robot brands, sensors, how it connects to controllers, pricing, paying customers.

### B7. Insphere — measure the robot from outside and correct it live

**Cited findings**

- UK firm with "over a decade" in "metrology sensor technology and software to control and improve manufacturing processes". — [Insphere](https://www.insphereltd.com/)
- Products: IONA robot tracking, ORA control software, plus Renishaw RCS robot diagnostics and calibration tools and calibration services. — [Insphere](https://www.insphereltd.com/)
- IONA measures at 10 frames per second and uses machine learning; Project ACCUFAS with the University of Sheffield AMRC aims for better than 0.1 mm. — [metrology.news, Oct 2023](https://metrology.news/advancing-aerospace-robotics-with-metrology-guidance)
- The site lists "digital twin, predictive maintenance, rapid automated commissioning, and IoT connectivity" as offerings. — [Insphere](https://www.insphereltd.com/)
- Funding reported: £3.7M round and £1.5M from Foresight Williams; grants from aerospace and Innovate UK programmes. Dates not confirmed. — [M&E Week](https://www.mandeweek.co.uk/news/insphere-secures-major-funding-milestone-signalling-inflection-point-companys-growth) (search summary)

**Inferences**

- Because IONA sits in the cell permanently, it could log accuracy drift over time. No source says it sells that as a tracking service.
- It needs installed hardware per cell, which fits aerospace budgets more than general factories.

**Gaps:** sensor type, price, robot brands, measured accuracy results.

### B8. Wandelbots — brand-neutral layer plus simulation twin

**Cited findings**

- NOVA "bridges digital twins and the shop floor" and connects IT and factory systems; partner logos include Universal Robots, Stäubli, Yaskawa, KUKA, FANUC and ABB. — [Wandelbots](https://www.wandelbots.com/)
- Volkswagen Sachsen used NOVA with NVIDIA Isaac Sim to "train, test, and validate advanced robotics skills in the digital twin environment" and move them to the plant. — [NVIDIA case study](https://www.nvidia.com/en-us/case-studies/volkswagen-with-wandelbots-nova-and-isaac-sim) (search summary)
- Schaeffler simulates robot workflows in Omniverse with NOVA for real-time control and cycle-time optimisation. — [RoboticsTomorrow, June 2025](https://www.roboticstomorrow.com/news/2025/06/11/from-simulation-to-scale-wandelbots-and-schaeffler-bridge-virtual-and-physical-automation-with-nvidia-omniverse/24901/) (search summary)
- March 2026: collaboration with SCHUNK and EY aimed at mid-sized firms. — [Wandelbots blog](https://www.wandelbots.com/blog-main) (search summary)

**Inferences**

- Wandelbots is the strongest multi-brand connection layer still independent. Its twin is geometric and behavioural (does the program work?), not a wear or health model.
- A health/twin startup could sit on top of such a layer instead of building every brand connector itself.

**Gaps:** exact controller list, pricing, funding since 2022, monitoring features.

### B9. Inbolt — vision that makes absolute accuracy matter less

**Cited findings**

- Paris, founded 2019; $12.5M in Oct 2026 led by Shift4Good; $34M total. — [MMH](https://www.mmh.com/article/inbolt_raises_12.5m_to_bring_sight_and_intelligence_to_industrial_robots)
- "Hardware-agnostic AI software layer" with 3D vision that adjusts control loops in real time. — same source
- Supports FANUC, ABB, KUKA, Yaskawa, Comau, Universal Robots; 200+ robots in 100+ factories; customers include Bosch, Ford, Stellantis, Toyota. — same source

**Inferences**

- Guidance by camera is a substitute for re-calibration in many tasks: if the robot looks before it acts, drift hurts less. This weakens the calibration pitch for assembly-type tasks but not for machining, drilling or measuring.

**Gaps:** pricing; whether it logs robot drift data.

### B10. Fleet-debugging tools (Alloy Robotics, Formant) — AI agents over robot logs

**Cited findings**

- Alloy pulls "fleet logs, telemetry, video, and sensor data" plus Slack and Jira context; agents look for anomalies, regressions and recurring failures and link findings to mission, timestamp and signal. — [Alloy press release, Aug 2026](https://www.prnewswire.com/news-releases/alloy-robotics-raises-8m-to-help-engineers-debug-robot-fleets-with-ai-agents-302849699.html)
- Alloy: close to 1,000 robots, 10,000+ missions analysed; one customer cut field-test analysis from a day to under ten minutes (company claims). — same source
- Formant's agentic AI, tested with Intel Foundry Automation on 47 real alarms, cut time to resolution by 60% (company claim). — [Formant](https://formant.ai/)

**Inferences**

- The "AI agent reads the logs and explains the failure" pattern is funded and moving fast, but its customers are companies that build new robots (drones, mobile robots, humanoids), not factories running FANUC or ABB arms.
- The same pattern applied to controller alarm logs of installed industrial arms looks open.

**Gaps:** whether either supports industrial arm controllers.

---

## (C) Patterns: common approaches, and what was not found

### Takeaway

Robot software startups cluster in three places: making robots easier to program, making them see, and (for robot builders) watching fleets. Health of the installed base of ordinary factory arms is served by a few small or absorbed players. Nothing found joins health, accuracy, energy and money in one twin.

### Common approaches (plain words)

1. **Learn "normal" from the robot's own signals, flag the drift.** Take motor current, torque, position and speed from the controller, learn a baseline per robot and per program, and score each joint. Used by Predictronics, MakinaRocks and Senseye. — [Predictronics FAQ](https://www.predictronics.com/News_Factory_Sentinel_FAQ.html); [MakinaRocks](https://www.makinarocks.ai/en/use-case/anomaly-detection-of-industrial-robots); [Siemens](https://www.siemens.com/en-us/industries/automotive/industrial-robots-predictive-maintenance)
2. **Add your own sensors and skip the controller.** Clip-on sound and vibration sensors with an edge box, "no PLC integration required". Used by Neuron Soundware. — [Neuron Soundware](https://www.neuronsw.com/)
3. **Watch the fleet you own.** Robots-as-a-service firms collect uptime, cycle time and sensor data from their own standard cells and fix things remotely. Used by Formic and Hirebotics. — [Formic](https://formic.co/); [Hirebotics](https://www.hirebotics.com/)
4. **Cloud observability for robot builders.** Agents on the robot send logs and video to the cloud; AI now explains failures. Used by Formant, InOrbit, Viam, Alloy, Ember. — [Alloy](https://www.prnewswire.com/news-releases/alloy-robotics-raises-8m-to-help-engineers-debug-robot-fleets-with-ai-agents-302849699.html); [Formant](https://formant.ai/)
5. **Fix accuracy three ways.** (a) Measure from outside and correct live (Insphere). (b) Learn a physical model of the robot and correct inside the controller (Xaba). (c) Give the robot eyes so absolute accuracy matters less (Inbolt, Micropsi, Mech-Mind). — [Insphere](https://www.insphereltd.com/); [Xaba](https://www.therobotreport.com/xaba-raises-6m-build-synthetic-brains-industrial-robots/); [Inbolt](https://www.mmh.com/article/inbolt_raises_12.5m_to_bring_sight_and_intelligence_to_industrial_robots)
6. **Twins for programming and testing, not for wear.** Wandelbots, Intrinsic, Fuzzy Logic, Realtime Robotics and Telekinesis use a simulated cell to write and check programs. Antioch, Physicl, Lightwheel and Duality use simulated worlds to train and test AI. — [Wandelbots](https://www.wandelbots.com/); [Antioch](https://www.therobotreport.com/antioch-raises-pre-seed-funding-accelerate-ai-robotics-testing/)

### Cross-brand support (who really works across brands)

- Named multi-brand lists were found only for Inbolt (FANUC, ABB, KUKA, Yaskawa, Comau, UR), Trener (ABB, UR, FANUC) and iFactory (claims only). — [MMH](https://www.mmh.com/article/inbolt_raises_12.5m_to_bring_sight_and_intelligence_to_industrial_robots); [Business Wire](https://www.businesswire.com/news/home/20260210315522/en)
- Health vendors say "any robot if the data is available" and name no brands. — [Predictronics FAQ](https://www.predictronics.com/News_Factory_Sentinel_FAQ.html)
- No source in this round named OPC UA or a specific vendor interface as the connection method for any health product. This is a gap in public information, not proof of absence.

### Weaknesses and complaints found

- **Getting the data out of the robot is the main obstacle.** Predictronics: "the primary challenge is whether or not the robot manufacturer enables the collection of these parameters." — [Predictronics](https://predictronics.com/News_Robot_Failures.html) (search summary)
- **Robot makers do not cooperate with neutral layers.** READY Robotics had "difficulty persuading robot manufacturers to work with ForgeOS" and closed. Standard Bots says many arms lack interfaces for real-time control. — [Robot Report](https://www.therobotreport.com/standard-bots-acquires-ready-robotics-ip-advance-ai-robot-training/)
- **Setup is heavy.** Predictronics needs an IT specialist and a server; iFactory says 6 to 12 months of tuning. — [FAQ](https://www.predictronics.com/News_Factory_Sentinel_FAQ.html); [iFactory](https://ifactoryapp.com/predictive-maintenance/predictive-maintenance-industrial-robots-joint-servo-controller)
- **Only slow failures are caught.** "Instantaneous failures cannot be predicted." — [FAQ](https://www.predictronics.com/News_Factory_Sentinel_FAQ.html)
- **Numbers are vendor claims.** Xaba's 10x, MakinaRocks' five days, iFactory's 70 to 80% have no independent check; MakinaRocks' own fleet numbers disagree with each other. — sources above
- **Energy savings from better motion may be small.** One ABB study found energy-optimal paths only about 4% better than the commercial fastest path; other studies report much more in special cases. — [ResearchGate](https://www.researchgate.net/publication/263202228_Energy_Efficient_Trajectories_for_an_Industrial_ABB_Robot) (search summary)
- No user reviews or customer complaints about any of these products were found. Review sites were not reached.

### What was NOT found (within the limits in section D)

- No startup building a robot twin automatically from datasheets and technical documents.
- No product where the maintenance date moves with real load, speed and temperature. Health scores and alerts exist; a living maintenance schedule was not seen.
- No validated, cross-brand prediction of reducer (gearbox) remaining life from a startup. Senseye shows torque-trend detection; iFactory claims a wear score without proof; Universal Robots reportedly offers gear wear prediction for its own cobots only.
- No startup tracking accuracy drift over time as a service. Calibration is sold as a one-off job or as live correction.
- No startup monitoring energy per robot. Only academic work appeared.
- No simulation of wear or life for a given duty cycle.
- No repair-versus-replace or cost-of-ownership tool. Formic's flat fee hides this inside its own business.
- No confirmed AI grading of used robots. Refurbishers rely on technicians.

### Inferences

- Money is flowing to robot brains and full-stack robot makers (hundreds of millions per round) while robot health software rounds are tiny or absent. Either investors see health as a feature of the robot maker's own tools, or the installed-base opportunity is under-served. Both readings fit the evidence.
- The safest technical entry is the one Senseye and Predictronics proved: use signals the controller already has. The hardest part is commercial and technical access to those signals across brands.
- Robots-as-a-service operators, used-robot dealers and large car plants are the buyers with the clearest money reason to want remaining-life and repair-versus-replace answers.
- A new entrant should expect robot makers to treat cross-brand health data as theirs; partnering with a neutral connection layer (Wandelbots, Flexxbotics) may be faster than building connectors alone.

---

## (D) Search log and what was not covered

### Searches run (about 40 returned results)

Robot health and monitoring: "industrial robot predictive maintenance AI startup funding 2026"; "robot health monitoring software startup multi-brand FANUC ABB KUKA reducer failure prediction"; "robot fleet monitoring uptime software startup industrial arms"; brand-agnostic edge device query; Predictronics (two); MakinaRocks; IconPro; OnePredict; Ember Robotics; Formic fleet monitoring; Flexxbotics; Alloy Robotics; Formant/InOrbit/Viam; RobCo; cobot predictive maintenance URCap; Chinese-language query on reducer failure prediction.

Accuracy and control: "robot calibration accuracy AI software startup"; accuracy drift/laser tracker replacement query; Xaba; Linkwiz; Luffy AI; AICA; Micropsi; Inbolt; Insphere; Jacobi/Realtime Robotics; Trener.

Twins and simulation: "robot digital twin startup raises seed 2026"; Wandelbots; Augmentus/Fuzzy Logic; Intrinsic.

Other: Robot Report funding roundup 2026; YC robotics infrastructure; shut-downs (READY, Rapid, Symbio); robot energy optimisation; used-robot refurbishment AI; Mind Robotics.

### Pages fetched (about 60 succeeded)

Company sites, press releases, The Robot Report, TechCrunch, tech.eu, MMH, the YC robotics directory, NVIDIA's Automatica 2025 post, and two third-party deal trackers (newmarketpitch.com; treat as secondary).

### Failed or blocked

- Web search budget exhausted: five planned searches did not run (StartUs Insights lists, vision-based calibration startups, Japan/Korea robot failure prediction, iFactory background, Flexxbotics connectivity).
- Fetch rate limit at the end: Siemens Senseye product page, RoboMon, Wiest AG, Teconsult, Eureka Robotics, Movensys, HowToRobot, Vention, Ember and Robocurve YC pages, GrayMatter, drag&bot, Synapticon, Standard Bots, Plus One, Roboception.
- Blocked or broken: Modern Machine Shop article on Predictronics (403), automation.com (403), A3 YC article (403), Apera AI (403), UR Connect (404), Cybernetix Ventures (address not found), HAL Robotics (certificate error), ArtiMinds (redirects to unrelated domain, not followed), Robot Report top-startups PDF (unreadable).

### Not covered

- List sources named in the brief: Tracxn, CB Insights, StartUs Insights, F6S, MassRobotics residents, Automate and Automatica exhibitor lists, the UR+ marketplace, and VC portfolios (Eclipse, Lux, Construct, Cybernetix, Speedinvest, HAX, Playground, Toyota Ventures). None were mined.
- Asia: only one Chinese query and no Japanese or Korean discovery searches succeeded. Chinese robot-health startups are almost certainly under-counted.
- Calibration specialists from the laser-tracker world (Wiest, Teconsult and similar) were not verified.
- Pricing: found only for Hirebotics (Beacon Pro $80/month per cobot, Beacon Care $5,000/year), Robotbids (12.5% fee) and model type for Formic (flat monthly). Nothing for health or calibration software.
- Company size: found only for IconPro (25+), Ember (2), Odin (2).
- User complaints and reviews: none found.
- The YC directory showed only 50 of 161 robotics companies; the deal tracker page was read only back to late 2024.
- The 20 leads in A8 remain unverified.
