# 595 companies checked. None found building our twin.

*Status: 11 December 2026. Labels: **[claim]** = the vendor's own statement, not checked by anyone else. **[unverified]** = from a search summary, one weak source, or a funding tracker. "Not found" means not found in this research. It does not mean "does not exist". Most product descriptions in this report come from the vendors' own websites.*

*Words used: **twin** = a computer model of one real machine. **Controller** = the computer that runs a robot or machine. **PLC** = the small industrial computer that controls a machine or line. **CNC** = a computer-controlled machine tool. **P&ID** = a piping and instrument drawing of a plant. **YC** = Y Combinator, a US startup accelerator. **Seed, Series A, B, C** = funding rounds, from earliest to later.*

## 1. Bottom line

- **We found 595 named companies with at least one source** (some are only a name on a list), plus 153 leads we could not verify and about 100 big companies, research groups and out-of-scope names. The first report missed most of them. This list is still not complete (see section 5).

| Vertical | Companies named | Rated "High" for us |
|---|---|---|
| Predictive maintenance and machine health | 118 | 9 |
| AI simulation, physics AI, digital twins | 115 | 5 |
| Robot software (health, calibration, control, simulation) | 101 | 7 |
| AI agents for hardware engineering and testing (Onyx family) | 99 | 0 |
| Factory-operations AI (copilots, energy, connectivity, money) | 148 | 2 |
| Document-to-twin | 14 (13 companies + 1 university project) | 3 |

- **Nobody found does our whole idea**: a twin of one robot arm, built from its documents, kept alive by controller data, and used for virtual tests, health, a moving maintenance date, energy, calibration and money decisions.
- **Closest on robot health:** [Predictronics](https://predictronics.com/News_Factory_Sentinel_FAQ.html), [MakinaRocks](https://www.ddaily.co.kr/page/view/2026042316195995825) (1,400+ Hyundai robots) and [Siemens Senseye](https://www.siemens.com/en-us/industries/automotive/industrial-robots-predictive-maintenance). All three learn "normal" from data already in the controller. None has a physics model, reads documents, gives a date or a money answer.
- **Closest on "documents + live data":** [Dawn Industries](https://www.ycombinator.com/companies/dawn-industries), [Edmund](https://tech.eu/2026/04/09/edmund-secures-eur25m-to-bring-ai-driven-troubleshooting-to-the-factory-floor/) and [Mantle Machines](https://www.ycombinator.com/companies/mantle-machines). All three explain or fix a fault after it happens. None predicts.
- **Closest on a physical model of one robot:** [Xaba](https://www.therobotreport.com/xaba-raises-6m-build-synthetic-brains-industrial-robots/) (used for accuracy and control) and the university project [Doc2DT](https://www.newswise.com/articles/skku-team-develops-doc2dt-ai-that-turns-robot-drawings-into-digital-twins) (builds a robot model from drawings and manuals; geometry only).
- **Our pitch is already being advertised without proof.** [Oxmaint](https://oxmaint.com/article/digital-twin-predictive-robot-failure-2026) and [iFactory AI](https://ifactoryapp.com/predictive-maintenance/predictive-maintenance-industrial-robots-joint-servo-controller) describe robot twins, remaining life and repair-vs-replace on marketing pages. No customers, method or case were found for either.
- **The method that fits us exists, but not for robots.** "Physics model + live data" is funded and sold for compressors ([Novity](https://www.novity.us/)), turbines ([Mechademy](https://www.mechademy.com/)) and big structures ([Akselos](https://akselos.com/)). Experts build those models by hand.
- **The biggest threats are not small startups.** They are the robot makers' own tools, Siemens, Autodesk (bought MaintainX), Schneider (buying Cognite) and software that already sits on the robot controller, such as Wandelbots.

## 2. The ways startups do it

| # | Approach, in plain words | Examples | What goes in → what comes out | Weak point |
|---|---|---|---|---|
| 1 | **Add a sensor, learn "normal", alert on change** | Tractian, Augury, Infinite Uptime, Samotics | Own vibration, sound or electric-current sensor → cloud AI → alert, often checked by a human analyst | Built for steady machines (pumps, fans). A robot's motion changes all the time. Hardware per machine. A power clamp sees the whole machine, not each robot axis. |
| 2 | **Read data already in the controller** | Predictronics, MakinaRocks, Siemens Senseye, MachineMetrics | Torque, current, position from the robot or CNC controller → learned "normal" → health score per joint, alerts | Robot makers decide who gets the data. Must re-learn when the robot program changes. Catches only slow wear. |
| 3 | **Expert-built physics + machine learning ("hybrid twin")** | Novity, Mechademy, Akselos, gemineers | A physics model of how the machine should behave + plant data → gap between the two → time-to-failure window or remaining life | Each model is hand-built by the vendor's experts for one machine type. None found for robot arms. |
| 4 | **Neural networks trained on simulations** | PhysicsX, Vinci, Antioch, Lightwheel | CAD, past simulation results, test logs → fast virtual tests for designers or robot builders | Stops when the machine ships. No live health. One PhysicsX customer needed about six weeks of rework per new use case ([Contrary Research](https://research.contrary.com/report/physicsx)). |
| 5 | **AI copilots that read manuals + live data** | Edmund, Dawn Industries, LineWise, MaintainX | Manuals, PLC program, logs, live signals → language model → cause and repair steps; a human approves | Works after the stop. No numbers-based model of the machine. The documents-only version is crowded and easy to copy. |
| 6 | **Twins built from CAD, scans, documents or control code** | Doc2DT (research), Linexa, Operon, MetAI | Drawings, datasheets, PLC code, laser scans → structured model, 3D scene or moving robot model | Gives geometry or logic, not wear, heat or energy. Almost nobody publishes how accurate the reading is. |
| 7 | **One big AI model for all sensor data** | Archetype AI, BrightAI, Applied Computing | Any sensor streams → pre-trained model → anomalies and remaining life "on machines it has not seen" | No public proof on robots or factory machines. Knows what a machine usually does, not what it should do. |
| 8 | **AI agents that run tests on real hardware** (Onyx family) | Onyx, Hilstart, BootLoop, Arena (Atlas) | Design documents + the customer's lab test bench → agents write and run tests → reports, better code | Lab and design stage only. In one benchmark, AI passed 29% of tasks that work in simulation but fail on real hardware ([Evident Machines](https://www.ycombinator.com/companies/evident-machines)) [claim]. |

Two smaller groups also touch our features:

- **Accuracy and calibration, three ways:** measure the robot from outside and correct it (Insphere, Cognibotics); learn a model of the robot and correct inside the controller (Xaba); or give the robot a camera so exact accuracy matters less (Inbolt, Linkwiz). Calibration is sold as a one-time job or a live correction. Nobody tracks drift over time.
- **Pay by use:** Formic, Findustrial and linx4 finance machines and bill by hours or cycles. They measure use, not condition.

## 3. Closest to us

| Company | Country | Money / stage | What it does | How it does it | Overlap with us | What it lacks versus us |
|---|---|---|---|---|---|---|
| [Predictronics](https://predictronics.com/News_Factory_Sentinel_FAQ.html) | US | US$3.2M + grants; small | Robot health monitor | Motor current, position, speed from the controller → learned "normal" → score per joint, checked every 12–24 h | Robot health with no extra sensors | No twin, date, calibration, energy or money. Customer's IT must set up a server. |
| [MakinaRocks](https://www.ddaily.co.kr/page/view/2026042316195995825) | South Korea | Revenue ₩14.3bn in Q1–Q3 2026 [claim]; funding [unverified] | Robot anomaly detection inside a wider AI platform | Robot motion data → deep learning on normal behaviour + compares robots doing the same task → warning about 5 days ahead [claim] | Largest robot-health rollout found (1,400+ Hyundai robots) | Project work for big Korean groups. 5 days is short for planning. No twin, calibration or money. |
| [Siemens Senseye](https://www.siemens.com/en-us/industries/automotive/industrial-robots-predictive-maintenance) | UK, owned by Siemens | Acquired 2022 | Predictive maintenance with a robot use case | Torque data the plant already has → automatic behaviour models → abnormal trend points to a grease leak | Works across brands, no sensors, at car-plant scale | No simulator, calibration, energy or money. |
| [Dawn Industries](https://www.ycombinator.com/companies/dawn-industries) | US | YC Summer 2026; 3–4 people | Finds and fixes faults on robot and CNC cells | Live PLC, robot and CNC signals + maker's manuals + the cell's fault history → cause → one safe fix for the operator to approve | Same ingredients as us, already on FANUC and UR cells; traces CNC drift | Acts after a fault. No physics model, no forecast, no money. |
| [Xaba](https://www.therobotreport.com/xaba-raises-6m-build-synthetic-brains-industrial-robots/) | Canada | $8M seed | AI control layer for robots and CNC | Physics-informed neural network acts as a twin of one robot's real behaviour → corrected motion, generated programs | A learned physical model per robot; "10x accuracy" [claim] | Model is used to control, not to track health. No documents. No published proof. |
| [Edmund](https://tech.eu/2026/04/09/edmund-secures-eur25m-to-bring-ai-driven-troubleshooting-to-the-factory-floor/) | Czech Republic | €2.5M (Apr 2026) | Troubleshooting assistant for technicians | Documents + PLC program + maintenance logs + live data → AI agents → cause and repair steps | Same inputs as us; a named paying factory (Amcor) | After-the-stop only. No prediction, simulator, energy or money. |
| [Mantle Machines](https://www.ycombinator.com/companies/mantle-machines) | US | YC Fall 2026; 2 founders | Maintenance service at a flat monthly fee per machine | Manuals + repair history + telemetry → record per unit → guided technicians | Documents + data per machine, robot arms included; sells uptime | Its "twin" is a record, not a model. Labour-heavy. Claims [unverified]. |
| [Oxmaint](https://oxmaint.com/article/digital-twin-predictive-robot-failure-2026) | US | Maintenance-software vendor | Advertises "digital twin" health for robots | Says: maker's data → physics model per axis + machine learning; controller data + 3–5 sensors → remaining life per part | Describes almost exactly our health feature | [claim] only: no customers, method or case shown. |
| [iFactory AI](https://ifactoryapp.com/predictive-maintenance/predictive-maintenance-industrial-robots-joint-servo-controller) | US | Not found | Advertises robot joint and servo prediction and a repair-vs-replace engine | Says: controller and drive data → machine learning → wear scores; cost model → replace advice | Same feature list, money included | [claim] only. Admits 6–12 months of tuning per fleet and 70–80% accuracy. |
| [Wandelbots](https://www.wandelbots.com/nova-platform) | Germany | About $123M [unverified] | Brand-neutral robot software with simulation | One layer over six robot brands; program in a simulated cell; live link to the real one | Already on controller data across brands; virtual testing | No health, wear, energy or calibration today. |
| [Cognibotics](https://cognibotics.com/en/products/mptoolsuite) | Sweden | Not found | Robot calibration | Laser-tracker measurement → model of the robot's bending and geometry errors → correction | Calibration across six brands | A one-time job with measuring hardware. No tracking over time. |
| [Insphere](https://www.insphereltd.com/) | UK | £3.7M + £1.5M reported [unverified] | Live accuracy correction | Sensors around the cell measure the robot's true position 10 times a second and correct it | Could log accuracy drift | Hardware in every cell. No health or money view. |
| [Autumn Labs](https://www.autumnlabs.io/) | US | YC Summer 2024; 3 people | Monitoring for robot stations | Station, robot and factory-system data → states, alerts, root cause, health forecast | Robot cells in operation at named contract manufacturers | Line statistics. No machine model, calibration or money. |
| [Novity](https://www.novity.us/) | US | $7.8M | Failure prediction with a time window | Physics of how the machine fails + machine learning on stored plant data + manuals → "12 to 20 days" window | Our method: physics + data + documents | Compressors and pumps only. Models are hand-built. |
| [Mechademy](https://www.unite.ai/?p=534162) | US | $12.5M+ total | Hybrid twins for turbines | Physics model per asset + machine learning; simulation reduces the history needed | "Simulate, then compare with live data" | Turbomachinery only. Expert-built. |
| [Archetype AI](https://www.archetypeai.io/) | US | $13M + $35M | One AI model for sensor data | Any sensor stream → pre-trained model → ready agents for anomalies and remaining life | Could be pointed at robots with no per-machine model | No physics, documents or simulator. No robot proof. |
| [iPercept](https://www.ipercept.io/) | Sweden | €5M + $16.5M | "Fitness tracker" for CNC machines | Own device measures tiny motion errors → names the worn part and the action | Best-funded startup on servo-axis machines | Own hardware. CNC only. No twin, energy or money. |
| [gemineers](https://www.gemineers.com/) | Germany | Not found | Twin of each CNC machining process | Fast CNC controller data + physics of cutting and wear → deviations, anomalies | Physics + controller data; 15-minute install [claim] | Twin of the cut and the part, not of machine health or value. |
| [Akselos](https://akselos.com/) | Switzerland | About $29M [unverified] | Physics twin of big structures | Existing drawings + sensor and inspection data → fast physics model → remaining life, when to spend capital | Built from drawings; life moves with conditions; money decisions | Static structures. Expert-built. Not machines. |
| [Basetwo](https://www.basetwo.ai/) | Canada | $11.5M Series A | Agent-built twins of pharma and chemical processes | AI agent assembles a physics + machine learning twin from a model library, procedures and equipment specs; engineers check it | "Agent builds the twin from documents + data, human checks" | Chemical processes only. No machines. |

Also considered, and why they are not in the table:

- **Formic** (US): rents out robot cells and watches its own fleet. More a possible customer than a rival. How it judges robot condition is not disclosed.
- **Arena (Atlas)** (US, $62M): reads manuals and compares with live instrument data, but in electronics labs. Plan to move onto machines is unconfirmed.
- **Antioch, Parallax Worlds**: virtual testing of robots before deployment. No health after deployment.
- **Alloy Robotics, Rotomate, Control Seat, Infinite Uptime**: useful methods, wrong machines (drones and mobile robots; pumps, mills, kilns).
- **Deeply, IconPro**: list robots, but with little public detail on signals or results.
- **Cosmo Tech**: maintain-vs-replace planning, but for whole fleets of utility assets.
- **Linexa**: builds a "twin" from PLC code. It models logic, not wear.
- **Onyx**: lab test agents for R&D teams. No factory, health or document input (earlier research).

## 4. What it means for us

**Who is truly closest**

- **By job (robot health):** Predictronics, MakinaRocks, Siemens Senseye. They prove that gearbox trouble shows up in controller data without extra sensors.
- **By ingredients (documents + live signals):** Dawn Industries is the most dangerous newcomer. It already reads manuals and live signals on robot cells. The step from "fix the fault" to "forecast the fault" is short.
- **By technology:** Xaba (a learned physical model of one robot) plus Doc2DT (model from documents). Put together, they are the core of our twin. Nobody has put them together.

**Which approach we should take**

- **Combine approaches 2, 3 and 6.** Documents give the first model (what the robot should do). Controller data fits it to the real robot (what it does). Physics turns the gap into wear. No stick-on sensors.
- **Give a time window, not an exact date.** Novity does this ("12 to 20 days").
- **Use the copilot (approach 5) as the screen, not as the product.** Copilots alone are easy to copy.
- **Earn trust in steps:** read-only, then "approve this action", then automatic for proven cases. Dawn does this.
- **Prove the twin on real tests it has not seen.** Antioch's customer said the simulation matched real tests kept out of tuning ([TechCrunch](https://techcrunch.com/2026/04/16/this-simulation-startup-wants-to-be-the-cursor-for-physical-ai/)) [claim].
- **Do not build every connector.** Open tools exist: [United Manufacturing Hub](https://tech.eu/2026/01/08/united-manufacturing-hub-bags-eur5m-to-power-a-shared-data-backbone-for-factories/), [Litmus](https://litmus.io/), and an open-source FANUC robot connector from [Flexxbotics](https://flexxbotics.com/).
- **A price per machine per month has precedent** (Mantle, Formic).

**What nobody was found doing**

- A robot-arm twin built from datasheets and manuals, then kept in step with live controller data.
- One twin used for both virtual testing and live health.
- A maintenance date per joint that moves with real load, speed and heat.
- Tracking calibration drift over time.
- Comparing the energy a robot uses with the energy it should use for the same task.
- A repair-vs-replace answer in money for one machine, from live condition.

Caution: a gap can also mean "hard to sell". Robot health rounds are tiny while robot makers raise hundreds of millions.

**Biggest threats**

- **Robot makers' own tools** (FANUC, ABB, KUKA, Yaskawa; Universal Robots reportedly forecasts gear wear [unverified]). They hold the data and bundle monitoring into service contracts.
- **Siemens:** owns Senseye and showed an agent for PLC engineering in 2026.
- **Autodesk–MaintainX:** [about $3.6B](https://www.nasdaq.com/press-release/autodesk-acquire-maintainx-advancing-unified-platform-operations-2026-05-28), closed August 2026. Autodesk now has the leading maintenance app plus twin and simulation products.
- **Schneider–Cognite:** [$3.1B](https://siliconangle.com/2026/06/30/schneider-electric-acquires-cognite-3-1b-industrial-ai-push/), announced June 2026, closing pending. Big companies pay billions for the factory data layer.
- **Players already on the controller:** Wandelbots, Mujin, MakinaRocks with Hyundai, Formic on its own fleet. Each could add health features.
- **Neighbours moving in:** Dawn, Edmund and LineWise from "explain" to "predict"; Archetype AI pointing its model at robots; Autumn Labs with robot-station data.
- **Very large generalists:** Lumaril ($66M), Noetive ($41M), Project Prometheus. None is robot-specific today.

**Lessons**

- **Robot makers may not cooperate.** READY Robotics raised about $40M for a brand-neutral robot system and shut down in 2024. It could not persuade robot makers to work with it ([The Robot Report](https://www.therobotreport.com/standard-bots-acquires-ready-robotics-ip-advance-ai-robot-training/)).
- **Data access is the main obstacle.** Predictronics says the main challenge is whether the robot maker lets you collect the signals ([Predictronics](https://predictronics.com/News_Robot_Failures.html)) [unverified, search summary].
- **Rare failures make proof slow.** A Predictronics pilot on 20 robots saw one failure in six months ([use case](https://predictronics.com/Use_Case_Factory_Sentinel.html)). iFactory admits 6–12 months of tuning.
- **False alarms are the standing complaint.** Augury, Aerie and Waites still have human experts confirm findings.
- **Broad platforms struggled.** Uptake raised about $258M and ended as a truck-fleet tool that [Bosch plans to buy](https://www.bosch-presse.de/pressportal/us/en/press-release-30080.html).
- **Pay-per-use finance under-delivered.** relayr, bought for about $300M, was [wound down in 2025](https://www.investmentweek.com/p/650e645c-b417-459f-bdd8-05bd340b9812/). Sell the money feature to plant owners first, financiers later.
- **Energy savings from better robot motion may be small.** One ABB study found about 4% ([ResearchGate](https://www.researchgate.net/publication/263202228_Energy_Efficient_Trajectories_for_an_Industrial_ABB_Robot)) [unverified, search summary].

## 5. What was not covered

- **The web-search limit cut every hunt short.** Each of the seven researchers ran out of searches (after 3 to 46 queries) and then could only open pages they already knew.
- **China, Japan and Taiwan are thin.** Most Chinese sites and databases were blocked. Taiwan has two confirmed names. Chinese robot-health startups are almost surely under-counted.
- **Startup databases were not mined:** Tracxn, CB Insights, Crunchbase, F6S, Seedtable, Dealroom, G2 (blocked or no search budget).
- **Trade-show lists were not mined:** Hannover Messe, Automatica, Automate, SPS, iREX.
- **Several investor portfolios were not read:** Founders Fund, Khosla, General Catalyst, Lux, a16z, Toyota Ventures, Earlybird, The Engine's resident list, Plug and Play batch lists.
- **Robot makers' own tools were not re-researched this round.** They come from the earlier report.
- **Many numbers are unverified:** funding totals, founding years and valuations often come from one tracker or a search summary.
- **Most product claims are the vendors' own.** No independent test, user review or customer complaint was found for any product.
- **Prices are almost unknown.** No price per robot was found anywhere.
- **Where the notes disagree:**
  - iPercept: own device with no controller link (2026 site) vs "no added sensors" (2025 article).
  - MakinaRocks: its own pages give different fleet numbers (from 400 to 1,500 robot models or arms; the 2026 press says 1,400+ Hyundai robots), and its funding is unclear.
  - Mantle Machines: one researcher calls it a pure service, another a per-machine "twin".
  - Tractian's $130M Series D: on its own blog per earlier research, tracker-only in the newer notes.
  - Formic's uptime (99.6% vs 99.3%) and total funding ($59M to $209M).
  - RobCo's 2026 round ($100M vs $40M).
  - LineWise and Faraday: each is described in two different ways.

## 6. Full list (appendix)

- Every company named in the research notes, grouped by vertical, sorted from High to Low relevance.
- Renamed companies are merged into one row (new name first).
- One row per company. Exception: very small look-alike companies that the notes knew only by name or one-line label share a row. Every name is still written out.
- "Relevance" is how close the company is to our idea. It is this report's reading of the notes.
- "Not stated" in the country column means the notes do not say.
- Descriptions are mostly the vendors' own words, shortened. Funding figures marked "aggregator", "list" or "search summary" are unverified.


### 6.1 Predictive maintenance and machine health

118 names.

| Name | Country | What it does and how | Relevance | Status note | Source |
|---|---|---|---|---|---|
| Predictronics | US | Robot health score per joint from motor current, position and speed already in the controller; learns "normal", checks every 12–24 h; alerts and "worst robots" reports | High | Small (US$3.2M + grants); newest site news is 2023; results are its own claims | [FAQ](https://predictronics.com/News_Factory_Sentinel_FAQ.html) |
| MakinaRocks | South Korea | Learns normal robot motion data with deep learning and compares robots doing the same task; warns about 5 days ahead; 1,400+ Hyundai robots in 2026 | High | Vendor/Hyundai claims; funding and stock-listing details conflict and are unverified | [ddaily](https://www.ddaily.co.kr/page/view/2026042316195995825) |
| Siemens Senseye | UK (owned by Siemens) | Uses torque data the plant already has; flags abnormal joint torque trends that point to grease leaks before gearbox failure; 10,000+ machines at one car maker | High | Acquired by Siemens in 2022 | [Siemens](https://www.siemens.com/en-us/industries/automotive/industrial-robots-predictive-maintenance) |
| iFactory AI | US | Claims joint, servo and brake failure prediction from controller and drive data, plus a repair-vs-replace engine | High | Marketing pages only: no funding, customers or founders found | [page](https://ifactoryapp.com/predictive-maintenance/predictive-maintenance-industrial-robots-joint-servo-controller) |
| Oxmaint | US | Maintenance-software vendor that advertises a per-axis physics + machine learning "digital twin" for FANUC/ABB/KUKA/Yaskawa/UR robots with remaining life per part | High | Vendor claim only: no customers, case studies or method shown | [article](https://oxmaint.com/article/digital-twin-predictive-robot-failure-2026) |
| iPercept | Sweden | One own device on a CNC machine measures tiny motion errors and names the worn part (bearing, ballscrew, guide, spindle) with an action | High | $16.5M Series A Sep 2026; notes conflict on sensor vs controller (a 2025 article said no added sensor) | [tech.eu](https://tech.eu/2026/09/29/swedish-machine-fitness-tracker-ipercept-raises-165m//) |
| Novity | US | Physics model of how a machine fails + machine learning on data the plant already stores (+ optional vibration sensor); gives a time-to-failure window and cites manuals | High | $7.8M (2024); compressors and pumps, no robots | [novity.us](https://www.novity.us/) |
| Mechademy | US | Physics model of expected behaviour per turbine/compressor + machine learning on plant data; uses simulation to need less history | High | $9.5M Series A Nov 2026; no robots | [Unite.AI](https://www.unite.ai/?p=534162) |
| Archetype AI | US | "Newton": one AI model trained on raw sensor signals; ready agents for anomalies, root cause and remaining life on machines it has not seen | High | $35M Series A Nov 2025; totals conflict across trackers; no public proof on robots | [archetypeai.io](https://www.archetypeai.io/) |
| IconPro | Germany | APOLLO software: condition monitoring and failure forecasts for machine tools, measuring machines and robots from machine data | Medium | Signals not disclosed; robot reference is a small linear-robot maker | [iconpro.com](https://www.iconpro.com/en/predictive-maintenance/) |
| Control Seat | US | Own wireless sensors (vibration, ultrasound, temperature) and/or PLC data; explains the likely cause and what to check | Medium | YC Summer 2026, team of 2; pumps and motors, not robots | [controlseat.com](https://www.controlseat.com/) |
| Factory AI (f7i.ai) | Australia | Anomaly detection on existing sensors, PLC and plant-control data, bundled with its own maintenance software; "live in 14 days"; from $35 per user per month | Medium | Antler-backed; that the Antler listing and f7i.ai are the same firm is the researcher's assumption | [f7i.ai](https://f7i.ai/) |
| Rotomate | Finland | "AI reliability engineer": reads existing machine data + maintenance records, gives root cause and the action to take | Medium | €2.1M pre-seed Jun 2026; process industry, not robots | [TNW](https://thenextweb.com/news/rotomate-pre-seed-funding-industrial-ai) |
| Deeply | South Korea | Microphones + sound AI; used for robot ageing analysis and sub-second quality checks on car lines | Medium | Chosen by Bosch (Jun 2026, headline only) | [deeplyinc.com](https://deeplyinc.com/) |
| Neuron Soundware | Czech Republic | Clip-on sound and vibration sensors with edge AI learn each machine's healthy sound; lists robots and CNC; no PLC link | Medium | Funding figures conflict (€10.4M vs $14.9M) | [neuronsw.com](https://www.neuronsw.com/) |
| Quantiix (formerly 3d Signals) | Israel | Clip-on current and sound sensors on power leads; machine states, early failure warnings and energy per machine; no PLC link | Medium | Renamed from 3d Signals | [quantiix.ai](https://www.quantiix.ai/) |
| Samotics | Netherlands | Reads motor current and voltage in the electrical cabinet (no sensor on the machine); health and energy view | Medium | Technology now inside ABB drives; last round found is 2021 | [samotics.com](https://www.samotics.com/) |
| Faraday Predictive | UK | Cabinet-mounted box does model-based analysis of motor voltage and current; health + energy; from £3,250 per monitor | Medium | Older company | [faradaypredictive.com](https://www.faradaypredictive.com/) |
| Shoreline AI | US | Self-install wireless sensors + a library of "30,000+" ready physics models of assets + human experts | Medium | Seed 2022 (amount not found); vendor claims | [shorelineai.us](https://shorelineai.us/) |
| UptimeAI | US / India | "AI expert": plant data + P&IDs and incident history, 1,000+ failure-mode libraries and agents; pushes actions to maintenance software | Medium | $14M Series A Jul 2024 | [uptimeai.com](https://www.uptimeai.com/) |
| OnePredict | South Korea | Failure timing and cause for turbines, substations and lines; analysis runs on site in 2–4 weeks | Medium | ₩51.8bn raised; IPO planned; no robot product found | [onepredict.ai](https://onepredict.ai/) |
| minto.ai | India | Motor-current device at the panel + manuals, work orders and nameplate data; language-model reasoning with human-checked facts | Medium | Funding not found | [minto.ai](https://www.minto.ai/) |
| Infinite Uptime | India / US | Own rugged sensors + plant data; tells staff exactly what to fix; "Plant Fusion" ranks maintenance, spares and replacement by risk; 24x7 human review | Medium | $35M Series C Mar 2025; heavy process plants, not robots | [TechCrunch](https://techcrunch.com/2025/03/10/infinite-uptime-bags-35m-to-help-factories-optimize-equipment-usage) |
| Aerie Industrial (formerly Nanoprecise) | Canada | 6-in-1 wireless sensor + "agentic" platform over maintenance records and documents; a human expert confirms every finding | Medium | Renamed from Nanoprecise in 2026; Series C amount disputed | [aerieindustrial.ai](https://aerieindustrial.ai/) |
| Tractian | US / Brazil | Own sensors + maintenance software + AI diagnosis; moving toward CNC machines | Medium | $120M Series C Dec 2024; $130M Series D (Oct 2026) is on Tractian's own blog per earlier research, aggregator-only in the newer notes | [tractian.com](https://tractian.com/en) |
| Augury | US / Israel | Own vibration sensors + AI + human analysts; now sells "Operations" and "Reliability" agents; no robots | Medium | $75M at $1B+ (Feb 2025) | [TechCrunch](https://techcrunch.com/2025/02/19/augury-raises-73m-on-a-1b-valuation-for-ai-to-detect-malfunctions-in-factory-machines) |
| SeADvance | France | Simulates how equipment ages from lifetime, usage and repair history (no sensors); forecasts failures 24–72 months ahead | Medium | Seed Feb 2025; first case is gas meters | [JDE](https://www.lejournaldesentreprises.com/article/la-deeptech-seadvance-leve-des-fonds-pour-son-outil-de-prediction-de-pannes-2118970) |
| Wormsensing | France | Thin stick-on vibration sensors + analytics for gearboxes, ball screws and spindles | Medium | €9.5M Series A (date and currency conflict) | [wormsensing.com](https://www.wormsensing.com/) |
| Amiral Technologies | France | DiagFit software detects faults from time-series data before any failure history exists | Medium | $3.3M (2021), search summary | [amiraltechnologies.com](https://www.amiraltechnologies.com/) |
| Ekkono | Sweden | Small machine-learning library that machine builders embed; learns per unit and predicts remaining life of wear parts | Medium | HMS Networks is a shareholder | [ekkono.ai](https://www.ekkono.ai/) |
| Brains Technology | Japan | "Impulse" platform builds anomaly-detection models automatically from sensor, sound and video data | Medium | Robots not stated | [brains-tech.co.jp](https://www.brains-tech.co.jp/impulse/) |
| Frequency Exploration (频率探索) | China | Own sensors + physics-based fault models on vibration, sound, temperature and current; fault type and life prediction | Medium | Series A Aug 2023 (older info) | [PEdaily](https://news.pedaily.cn/202308/520211.shtml) |
| BrightAI | US | Sticker sensors, drones and a technician wearable feed "foundation models" for utilities and infrastructure | Medium | $97M Series A Nov 2026; not factories | [SiliconANGLE](https://siliconangle.com/?p=855218) |
| ai-omatic (aiomatic) | Germany | "Digital maintenance assistant" on machine data the plant already has; says it supports robots and machine tools | Medium | About €2M (2024); one site address now shows unrelated content, status unclear | [ai-omatic.com](https://ai-omatic.com/) |
| MicroAI | US | AI that runs on the machine's own small chip + agents over telemetry and manuals | Medium | Funding not found | [micro.ai](https://micro.ai/) |
| Talos | US | Retrofit sensors on transformers, turbines and pumps; correlates changes across a plant | Medium | YC Fall 2026; power grid, not factories | [YC](https://www.ycombinator.com/companies/talos-us) |
| SCEMAI | Portugal | "Industrial watchdog": all sensors on one platform for predictive maintenance | Medium | 1–10 staff | [scemai.com](https://scemai.com/) |
| Elmodis | Poland | Edge device reads motor current and voltage; efficiency and failure figures | Medium | — | [elmodis.com](https://www.elmodis.com/) |
| MIPU Predictive Hub | Italy | Machine, production and process health software; claims 20% energy-cost cut | Medium | Vendor claim | [mipu.eu](https://www.mipu.eu/) |
| MotorSense | South Korea | Wireless sensors + AI for motor failure prediction | Medium | Headline-level evidence | [VentureSquare](https://www.venturesquare.net/tag/%ec%98%88%ec%a7%80%eb%b3%b4%ec%a0%84/) |
| DiagRAMS Technologies | France | Software that predicts failures from production and maintenance data already in the plant | Medium | €1.2M (2023); own site unreachable | [ActuIA](https://www.actuia.com/actualite/diagrams-technologies-leve-12-million-deuros-pour-accelerer-le-developpement-de-sa-solution-de-maintenance-predictive-dediee-a-lindustrie/) |
| Lianzhi Tech (联智科技) | China | Online monitoring and diagnosis of electric motors | Medium | Search summary only; 2019 round (old) | [36Kr](https://www.36kr.com/p/1724550660097) |
| Grobotics | Israel | "Machine-independent edge AI for real-time failure prediction" | Medium | Search summary only (grant listing) | [Innovation Authority](https://innovationisrael.org.il/en/importWinner/517281820) |
| FutureMain | South Korea | Portable diagnostic device + AI that explains the fault and predicts remaining life | Low | Accuracy figure is its own claim | [futuremain.com](https://www.futuremain.com/) |
| Groundup.ai | Singapore | Own (mainly sound) sensors + AI root cause | Low | $4.25M Series A Apr 2025 | [groundup.ai](https://groundup.ai/) |
| Sensemore | Turkey | Own measuring devices + AI; claims warning 2–4 months ahead; also energy monitoring | Low | Vendor claim | [sensemore.io](https://sensemore.io/) |
| Senzoro | Austria | Ultrasound sensors + AI that says when action is needed | Low | — | [senzoro.ai](https://www.senzoro.ai/) |
| Astriis | France | AI + signal processing for defects in rotating machines | Low | €1.7M Oct 2025 | [JDE](https://www.lejournaldesentreprises.com/breve/la-deeptech-grenobloise-astriis-leve-17-million-deuros-2128740) |
| Aingura IIoT | Spain | Own AI for useful life and energy; current site shows infrastructure, not machine tools | Low | — | [ainguraiiot.com](https://www.ainguraiiot.com/) |
| NeuCloud (寄云科技) | China | Industrial data platform with health-assessment and diagnosis apps | Low | — | [neucloud.cn](https://www.neucloud.cn/) |
| Spector.ai | US / India | AI agents over an "asset health knowledge graph" | Low | About $6.7M Jan 2026; no named customers | [Inc42](https://inc42.com/?p=544394) |
| Viking Analytics | Sweden | Software that works with 50+ vibration sensor brands; ranks machines without failure history | Low | €3M Series A 2023 (search summary) | [vikinganalytics.se](https://vikinganalytics.se/) |
| VIE Technologies | US | External sensors build a virtual model of each power transformer | Low | $15M Series A Mar 2025 (aggregator) | [vietechnologies.com](https://www.vietechnologies.com/) |
| IoTFlows | US | Low-cost stick-on sensors for uptime and health; public prices ($99–119 per device per month) | Low | — | [iotflows.com](https://www.iotflows.com/) |
| AssetWatch | US | Stick-on sensor monitoring service | Low | $75M Series C Apr 2025 (aggregator) | [NewMarketPitch](https://newmarketpitch.com/blogs/news/predictive-maintenance-list-deals) |
| Waites | US | Wireless vibration sensors + AI + 24/7 human analysts | Low | — | [waites.net](https://waites.net/) |
| KCF Technologies | US | Wireless vibration platform; $199 trial with 48 sensors | Low | Founded 2000, not a startup | [kcftech.com](https://kcftech.com/) |
| Petasense | US | Wireless vibration sensors + reliability cloud | Low | — | [petasense.com](https://petasense.com/) |
| Treon | Finland | Wireless vibration sensors used by other brands; courting ex-Amazon Monitron users | Low | €6.8M round; one headline says "68m" (unverified) | [treon.fi](https://treon.fi/) |
| Feelit | Israel | Sticker sensors for valves and pipes | Low | $8.3M Series A+ Sep 2025 | [CTech](https://www.calcalistech.com/ctechnews/article/bk3kt1ujxg) |
| Dynamox | Brazil | Wireless sensors + AI platform | Low | — | [dynamox.net](https://dynamox.net/en) |
| I-care | Belgium | Sensors + AI + expert maintenance services; 1,000+ staff | Low | 20+ years old, not a startup | [icareweb.com](https://www.icareweb.com/en/) |
| MOVUS | Australia | "Prescriptive AI" ranking actions; energy module | Low | — | [movus.com.au](https://www.movus.com.au/) |
| Razor Labs | Israel | Sensor fusion + vision for mining equipment | Low | Publicly listed (unverified) | [razor-labs.com](https://www.razor-labs.com/) |
| Omen AI | US | Coolant sensors and diagnostics for data centres | Low | $31M Series A Jun 2026 (search summary) | [DCD](https://www.datacenterdynamics.com/en/news/omen-ai-raises-31m-to-develop-fluid-monitoring-system-for-data-centers/) |
| Everactive | US | Site now shows batteryless chips only | Low | Machine-health service no longer on site (cautionary case) | [everactive.com](https://everactive.com/) |
| Asystom | France | Multi-sensor beacons | Low | Marked "acquired" by an aggregator; site error | [NewMarketPitch](https://newmarketpitch.com/blogs/news/predictive-maintenance-top-startups-fundraising) |
| Predsense | Austria | Anomaly reports with cost savings per asset from existing sensor data | Low | Founded 2024; list page only | [StartUs](https://www.startus-insights.com/innovators-guide/predictive-maintenance-companies) |
| PREDICTO | Bulgaria | Vibration + temperature sensor with AI forecasts | Low | Founded 2023; list page only | [StartUs](https://www.startus-insights.com/innovators-guide/predictive-maintenance-companies) |
| NodeHub | Portugal | Edge sensors with anomaly detection that needs no labels | Low | Founded 2024; list page only | [StartUs](https://www.startus-insights.com/innovators-guide/predictive-maintenance-companies) |
| Uptake | US | Now predictive maintenance for truck fleets, ranked by cost impact | Low | About $258M raised; Bosch announced plan to buy it (Mar 2026); closing unverified | [Bosch](https://www.bosch-presse.de/pressportal/us/en/press-release-30080.html) |
| Avathon (formerly SparkCognition) | US | Knowledge graph + agents for heavy-asset industries | Low | Renamed from SparkCognition | [avathon.com](https://avathon.com/) |
| Falkonry | US | Time-series anomaly detection | Low | Acquired by IFS (2023) | [Verdantix](https://www.verdantix.com/insights/blogs/ifs-acquires-falkonry-to-capitalize-on-manufacturing-demands-for-greater-automation-and-sustainability) |
| Precognize | Israel | Statistical failure prediction from existing plant sensors | Low | Acquired by Samson (2018) | [CTech](https://www.calcalistech.com/ctech/articles/0,7340,L-3740774,00.html) |
| ControlRooms.ai | US | Troubleshooting agents for refinery and chemical control rooms | Low | $10M (2023); 2026 status unverified | [controlrooms.ai](https://www.controlrooms.ai/) |
| Aperio | US / Israel | Checks the quality of industrial sensor data before AI uses it | Low | — | [aperio.ai](https://aperio.ai/) |
| Intelligent Core | UK | "Real-time autonomous intelligence" for industry | Low | £2M Dec 2025; detail unverified | [tech.eu](https://tech.eu/tag/predictive-maintenance/) |
| Odysight.ai | Israel | Tiny cameras + AI inside hard-to-reach machinery | Low | Publicly listed | [odysight.ai](https://www.odysight.ai/) |
| proteanTecs | Israel | Health monitoring built into chips | Low | Old info (2019) | [tech.eu](https://tech.eu/tag/predictive-maintenance/) |
| Presenso | Israel | Machine-learning failure prediction | Low | Historic; later sale to SKF is unverified | [CTech](https://www.calcalistech.com/tags/Predictive_Maintenance) |
| Tisar | Israel | Predictive maintenance for rotating machinery | Low | Search summary only | [Startupim](https://startupim.com/company/tisar-ltd) |
| J-Solution & Pattern& | South Korea | AI failure prediction tested in two factories (city project) | Low | Search summary only | [etnews](https://etnews.com/20261125000398) |
| RONDS (容知日新) | China | Sensors + cloud AI + remote experts for heavy industry | Low | Publicly listed, not a startup | [ronds.com.cn](https://www.ronds.com.cn/) |
| CyberInsight (天泽智云) | China | "Industrial AI solutions" | Low | Only the site title was read; details unverified | [cyber-insight.com](https://www.cyber-insight.com/) |
| Tangent Works | Belgium | Automatic time-series models (forecasts, anomalies), also for asset health | Low | Acquisition not confirmed | [tangent.works](https://www.tangent.works/) |
| RTDT Laboratories | Switzerland | Sensor patches + physics and data models for wind-turbine blades | Low | $4M pre-seed Jul 2025 (aggregator) | [rtdt.ai](https://www.rtdt.ai/) |
| Intangles | India | "Physics-based AI" twin of trucks; flags faults before error codes | Low | $30M Series B Oct 2025; vehicles | [intangles.ai](https://www.intangles.ai/) |
| Stratio; Preteckt; FleetPulse | Portugal / various | Vehicle and fleet health (outside our scope) | Low | Preteckt acquired; list mentions only | [NewMarketPitch](https://newmarketpitch.com/blogs/news/predictive-maintenance-top-startups-fundraising) |
| Twaice; Accure; Powerline; Electra Vehicles; Oktogrid; Delfos Energy; Raptor Maps; Gecko Robotics; Axo; irmos; Preventio; Monaire; Ceto | Various | Battery, grid, renewables, structures, HVAC and marine health (outside our scope) | Low | List mentions only | [NewMarketPitch](https://newmarketpitch.com/blogs/news/predictive-maintenance-top-startups-fundraising) |
| Infimesh; CorrosionRADAR; Credence Robotics; JUCONN; Solid State AI; Avian IoT; WindVox; WearVue; SolarisAI; AirNXT; WattsUp; Click Maint; Kilsar; Blade Diagnostics; Novi | Various | Named on predictive-maintenance list pages; not investigated | Low | Name only | [StartUs](https://www.startus-insights.com/innovators-guide/predictive-maintenance-companies) |

### 6.2 AI simulation, physics AI and digital twins

115 names.

| Name | Country | What it does and how | Relevance | Status note | Source |
|---|---|---|---|---|---|
| Akselos | Switzerland | Physics twin of big structures built from existing drawings + sensor and inspection data; re-solves in seconds; gives remaining life and when to spend capital | High | About $29M total (aggregator); static structures, not machines | [akselos.com](https://akselos.com/) |
| Basetwo | Canada | An AI agent builds a physics + machine learning twin of pharma/chemical processes from model libraries, procedures and equipment specs; engineers check it; warns of drift | High | $11.5M Series A Jan 2025; no machines or robots | [basetwo.ai](https://www.basetwo.ai/) |
| gemineers | Germany | Fast CNC controller data + physics models of cutting force, tool bending and wear; twin of each machining process and part; install under 15 minutes | High | 30+ customers (own claim); CNC only | [gemineers.com](https://www.gemineers.com/) |
| Antioch | US | Cloud simulator of the customer's own robot, tuned against real test data; runs thousands of virtual tests before real hardware | High | $40.5M raised in 2026; sells to robot builders; pre-seed figure conflicts ($4.24M–$4.5M) | [TNW](https://thenextweb.com/news/antioch-32m-series-a-greylock-physical-ai-simulation) |
| Parallax Worlds | US | Phone walk-through becomes a 3D twin of the site; robot is trained there; now sells AI-trained robots by the hour | High | $4.9M total; twin is of the room, not of the robot's wear | [parallaxworlds.com](https://www.parallaxworlds.com/) |
| Standard Physics (formerly Inviscid AI) | US | Agents run real physics solvers for design; the same engine controls data-centre cooling live from telemetry | Medium | YC Winter 2026, team of 2; fluids and heat only | [YC](https://www.ycombinator.com/companies/standard-physics) |
| Dualizer | US | Agents build physics-based twins of process plants from diagrams and plant data; sizing, bottlenecks, energy | Medium | YC Fall 2026, team of 3 | [YC](https://www.ycombinator.com/companies/dualizer) |
| Applied Computing | UK | "Orbital": time-series model + physics model + language model for refineries; what-if simulation of changes | Medium | $20M Series A Jul 2026; revenue claim unverified | [TNW](https://thenextweb.com/news/applied-computing-20m-series-a-orbital-oil-gas) |
| Geminus AI | US | Fuses simulators, history and live sensors into one model with uncertainty, for oil, gas and grids | Medium | Series A size conflicts ($13M vs $15M) | [geminus.ai](https://www.geminus.ai/) |
| Newtwen | Italy | Compact physics models that run on the drive's chip and estimate hidden temperatures inside motors and inverters | Medium | EU-funded; amounts not stated | [newtwen.com](https://www.newtwen.com/) |
| Tomorrow Things | Germany | "Things OS" for machine builders, with a per-machine "Things Twin" | Medium | $1.7M seed (aggregator); twin method not explained | [tomorrowthings.com](https://www.tomorrowthings.com/) |
| JuliaHub (Dyad) | Not stated | Agent-assisted system modelling for industrial twins | Medium | $65M Series B Apr 2026; models are expert-built | [SiliconANGLE](https://siliconangle.com/2026/04/30/agentic-engineering-startup-juliahub-lands-65m-automate-design-testing-industrial-products/) |
| MetAI | Taiwan | Turns CAD into simulation-ready 3D factory and warehouse twins in minutes | Medium | $4M seed Jan 2025; later funding and US move unverified | [TechCrunch](https://techcrunch.com/2025/01/14/nvidia-backs-metai-a-taiwanese-startup-that-creates-ai-powered-digital-twins/) |
| Cyberwave | Italy | Developer platform that turns robots and machines into programmable twins | Medium | €7M Oct 2025 (earlier research) | [tech.eu](https://tech.eu/2025/10/08/cyberwave-raises-eur7m-to-make-the-physical-world-programmable/) |
| ProtoTwin | UK | Browser simulation of machines and robots from CAD to test control logic | Medium | Funding not found | [prototwin.com](https://prototwin.com/) |
| Twin Robotics | France | Twin software for robot cells: CAD, path planning, sensor modelling, calibration | Medium | List page only | [StartUs](https://startus-insights.com/innovators-guide/digital-twin-startups-to-watch) |
| SyncTwin | Germany | Builds one versioned 3D factory model from business systems, CAD, even PowerPoint and Excel floor plans; interface for agents | Medium | — | [synctwin.ai](https://www.synctwin.ai/) |
| Duality AI | US | "Falcon" twin simulator for testing robot and autonomy AI; twins tuned to observed data | Medium | About $15M total (aggregators conflict) | [duality.ai](https://www.duality.ai/) |
| MatAlytics | Not stated | Neural networks trained on stress simulations give real-time structural health of components | Medium | Momenta-backed | [matalytics.com](https://www.matalytics.com/) |
| Cloudworx | Not stated | Browser "process twin" combining 3D, sensor data and AI | Medium | ABB SynerLeap member | [SynerLeap](https://synerleap.com/companies/) |
| TwinThread | US | Cloud "operational twins" on existing plant data with ready asset-reliability and asset-life packages | Medium | $7.1M total; last round 2020 (old) | [twinthread.com](https://www.twinthread.com/) |
| Falkor (formerly Kongsberg Digital) | Norway | Plant twin that links control data, maintenance records, P&IDs, CAD and engineering documents with process simulation | Medium | Renamed from Kongsberg Digital | [falkor.com](https://falkor.com/) |
| SKAI Intelligence | South Korea | Twins of industrial sites used to make training data for robot AI | Medium | Series A Jun 2026 | [VentureSquare](https://www.venturesquare.net/1090663/) |
| SimWE (云道智造) | China | Multiphysics simulation platform; trains virtual robot arms before deployment | Medium | — | [ibe.cn](https://www.ibe.cn/) |
| Drift | US | "AI engineering agent" that builds robots faster in simulation | Medium | Antler-backed; tagline only | [Antler](https://www.antler.co/portfolio) |
| Project Prometheus | US | "Artificial general engineer" for engineering and manufacturing; product not public | Medium | $18.2B raised (one source) | [Contrary](https://research.contrary.com/report/physicsx) |
| Lightwheel | China / US | Simulation assets, human demonstration data and tests for robot learning | Low | About $293–298M total (aggregators; valuations conflict) | [lightwheel.ai](https://www.lightwheel.ai/) |
| machineering | Germany | iPhysics: physics twin from CAD to test PLC and robot programs before hardware exists | Low | Founded 2009, not a startup | [machineering.com](https://www.machineering.com/) |
| Simumatik | Sweden / Spain | Web twins of machines to test automation before hardware | Low | Now a Virtualware product | [simumatik.com](https://simumatik.com/) |
| Robotec.ai | Poland | Simulation and site twins made from scans for autonomous systems | Low | Now part of AMD | [robotec.ai](https://robotec.ai/) |
| Samp | France | 3D scans become a plant model linked to P&IDs, documents and maintenance records | Low | Marked "acquired" by one tracker; buyer unverified | [samp.ai](https://www.samp.ai/) |
| NavVis | Germany | Wearable laser scanners make photo-real "spatial twins" of factories | Low | $85M Series D Aug 2026 | [TNW](https://thenextweb.com/news/navvis-73-7m-series-d-spatial-twin-industrial-ai) |
| RIIICO | Germany | LiDAR scan + AI makes object-based 3D factory twins for layout planning | Low | $5M seed Jun 2025 | [tech.eu](https://tech.eu/2025/06/12/boosting-industrial-efficiency-riiico-s-ai-solution-raises-5m-in-seed-funding/) |
| Prevu3D | Canada | Scans become 3D site models linked to maintenance and business systems | Low | About $16M total (aggregator) | [prevu3d.com](https://www.prevu3d.com/) |
| Twinzo | Slovakia | Live 3D plant twin showing locations and system data for intralogistics | Low | $2.5M seed 2023 (aggregator) | [twinzo.com](https://twinzo.com/) |
| Intemic | Spain | AI for process companies (list page says equipment twins; site reads as services) | Low | — | [intemic.com](https://www.intemic.com/) |
| Peaxy | Not stated | Industrial digital-twin software | Low | $44M; aggregator label only | [NewMarketPitch](https://newmarketpitch.com/blogs/news/digital-twin-top-startups-fundraising) |
| Phantasma Labs | Not stated | Factory twins for AI production scheduling | Low | About $3M seed Sep 2026 (aggregator) | [NewMarketPitch](https://newmarketpitch.com/blogs/news/digital-twin-top-startups-fundraising) |
| InfoSeeds | South Korea | Twins that follow industrial process changes | Low | Headline only | [VentureSquare](https://www.venturesquare.net/1132748/) |
| HIBARI | Japan | Student startup: AI + digital-twin solutions for factories | Low | Undisclosed round Feb 2026 | [The Bridge](https://thebridge.jp/2026/03/hibari-raises-funding-from-jdla-and-deep30) |
| Mobiltech | South Korea | Simulation-to-real training for logistics robots | Low | Headline only | [VentureSquare](https://www.venturesquare.net/1134969/) |
| Tongyuan (同元软控) | China | MWORKS system-modelling platform | Low | Thin evidence | [tongyuan.cc](https://www.tongyuan.cc/) |
| Physicl | Not stated | Turns real-world captures into physically correct 3D scenes for robot training | Low | $10M seed Nov 2026 | [TechCrunch](https://techcrunch.com/2026/11/06/physicl-raises-10m-to-make-the-digital-world-real-enough-for-robots/) |
| Genesis AI | US / France | Own physics engine makes training data for a robot foundation model | Low | $500M Series A Nov 2026 | [TechCrunch](https://techcrunch.com/2026/11/17/genesis-ai-raises-500-million-to-deploy-electric-glove-wearing-robots/) |
| Zeromatter | US | Physics-based simulation of cameras, lidar and radar | Low | — | [zeromatter.com](https://www.zeromatter.com/) |
| Vsim | UK | New real-time physics engine for robot training | Low | $21.5M (Sep 2024, older info) | [TechCrunch](https://techcrunch.com/2024/09/25/vsim-founded-by-nvidia-alums-raises-21-5m-for-robotics-simulation-tech) |
| Bifrost AI | Not stated | Synthetic 3D data and tests for physical AI | Low | — | [bifrost.ai](https://www.bifrost.ai/) |
| General Robotics (formerly Scaled Foundations) | US | "GRID" layer that combines AI models with simulation and real data to run robots | Low | Renamed from Scaled Foundations | [generalrobotics.company](https://www.generalrobotics.company/) |
| Outworld Labs | US | Physics-engine simulation for training robot AI models | Low | YC Fall 2026 | [YC](https://www.ycombinator.com/companies/outworld-labs) |
| Moving Atoms | US | Video model that simulates robot actions | Low | YC Summer 2026 | [YC](https://www.ycombinator.com/companies/industry/robotics) |
| One Robot | US | World models for robot tests and training | Low | YC Winter 2026 | [YC](https://www.ycombinator.com/companies/one-robot) |
| SE3 Labs; Enact; Fern | US | Real-world training and benchmark environments for robot AI models | Low | YC 2026; taglines only | [YC](https://www.ycombinator.com/companies/se3-labs) |
| Lucky Robots | US | Game engine that generates training data for physical AI | Low | Antler-backed | [luckyrobots.com](https://luckyrobots.com/) |
| Veeda | Not stated | World models that simulate physical reality for robot learning | Low | Portfolio listing only | [Innovation Endeavors](https://www.innovationendeavors.com/portfolio) |
| World Labs | US | Generative 3D world models | Low | About $1B raised Feb 2026 | [Dealroom](https://dealroom.co/news/126031-fei-fei-lis-world-labs-raises-1b-for-spatial-ai/) |
| AMI Labs | France / US | Research lab for action-conditioned world models | Low | $1.03B (one source) | [Synaptic](https://synaptic.com/resources/market-overviews/from-bits-to-atoms-physical-ai) |
| Embo | US | World model for robots trained on internet video | Low | $110M seed Nov 2026 | [Dealroom](https://dealroom.co/news/175093-embo-raises-110m-seed-to-build-robot-brains-with-world-models/) |
| World Mechanics | Not stated | Research on understanding world models | Low | $30M, Dec 2026 (single weak source) | [CryptoBriefing](https://cryptobriefing.com/world-mechanics-30m-physical-ai-interpretability/) |
| Decart; General Intuition | Not stated | Generative world models (not checked) | Low | List mention only | [Sapphire](https://sapphireventures.com/blog/physical-ai-chatgpt-moment/) |
| Periodic Labs | US | AI scientists + robot labs for materials discovery | Low | Out of scope | [periodic.com](https://periodic.com/) |
| PhysicsX | UK | Neural networks that imitate engineering simulation for design teams | Low | $300M Series C at $2.4B (Jun 2026) | [Contrary](https://research.contrary.com/report/physicsx) |
| Vinci | US | Physics foundation model for heat and stress, chip focus | Low | $250M Series B Oct 2026 | [vinci4d.ai](https://www.vinci4d.ai/) |
| Neural Concept | Not stated | Engineering AI linked to CAD for early design | Low | $100M Series C Dec 2025 | [Contrary](https://research.contrary.com/report/physicsx) |
| Luminary Cloud | Not stated | Pre-trained physics models for design | Low | $72M Series B Sep 2025 | [Contrary](https://research.contrary.com/report/physicsx) |
| Emmi AI | Not stated | Real-time AI simulation | Low | Acquired by Mistral AI (May 2026) | [Contrary](https://research.contrary.com/report/physicsx) |
| Rescale | Not stated | Cloud computing for simulation, now with agents | Low | $115M Series D Apr 2025 | [Contrary](https://research.contrary.com/report/physicsx) |
| BeyondMath | UK | Foundational physics AI model for engineering simulation | Low | Total conflicts ($18.5M vs $20.3M) | [tech.eu](https://tech.eu/2026/02/25/beyondmath-secures-185m-to-expand-the-worlds-largest-foundational-physics-ai-model/) |
| Flexcompute | US | Fast physics solvers + "Physics Twin" that agents can query | Low | $81.9M total | [flexcompute.com](https://www.flexcompute.com/) |
| NP Company | France | Pre-trained transformer physics simulator | Low | €6M pre-seed Jun 2026 | [tech.eu](https://tech.eu/2026/06/02/backed-by-mistral-ai-founders-np-company-secures-eur6m-pre-seed-to-advance-ai-for-engineering/) |
| ToffeeX | UK | Physics-driven generative design of thermal and fluid parts | Low | £6M total (2022, old) | [Contrary](https://research.contrary.com/report/physicsx) |
| Pasteur Labs | US | "Simulation intelligence" platform | Low | $10.5M seed 2023 (aggregator) | [pasteurlabs.ai](https://pasteurlabs.ai/) |
| Navier AI | US | Agents that run fluid simulation end to end | Low | YC Winter 2024 | [YC](https://www.ycombinator.com/companies/navier-ai) |
| Quanscient; Monumo; SimScale | Not stated (SimScale: Germany) | Cloud multiphysics; AI motor design; cloud simulation with an AI agent | Low | Not re-checked this round | [SimScale](https://www.simscale.com/press/simscale-opens-engineering-ai-agents/) |
| Godela | US | "AI physics engine" to replace simulations and prototypes | Low | YC Spring 2025 | [YC](https://www.ycombinator.com/companies/godela) |
| Trim | US | Model that simulates physical systems over time | Low | YC Winter 2025 | [YC](https://www.ycombinator.com/companies/trim) |
| Neural Physics | US | Foundation physics models for product design | Low | MIT delta v 2026 | [MIT News](https://news.mit.edu/2026/mit-startups-inspire-with-impressive-presentations-demo-day-0916) |
| Topological; Axial; CognaSIM; Finite Systems; ReynKo; Talos Innovation; Enginira; Earthflow AI; Maingen; Archgen Labs | US / Denmark / UK | Small design-stage simulation and physics-AI tools | Low | Taglines from accelerator and investor pages | [YC](https://www.ycombinator.com/companies/topological) · [Antler](https://www.antler.co/portfolio) · [Root](https://root.vc/portfolio) |
| Collimator | Not stated | System-modelling tool | Low | Web address now a for-sale page; likely shut down (inference) | [collimator.ai](https://collimator.ai/) |
| Inductiva | Not stated | Simulation tooling | Low | Web address expired; status unknown | [inductiva.ai](https://inductiva.ai/) |
| nhance.ai; Dockware; TaDa; Flyted; Aleph Digital Technologies; Crion Technologies; TwinLabs.ai; Multiscale Technologies; Threedy; Veerum; uino; DataMesh; Turba Labs; Zendir | Various | Asset, facility and factory twin software from one funding tracker | Low | Single aggregator; not individually checked | [NewMarketPitch](https://newmarketpitch.com/blogs/news/digital-twin-top-startups-fundraising) |
| Gradyent; ThinkLabs AI; Neara; Gridsight | Various | Heat-network and power-grid twins | Low | Single aggregator | [NewMarketPitch](https://newmarketpitch.com/blogs/news/digital-twin-top-startups-fundraising) |
| The Digital Twin; nextMO; AIOTEL; Geminum | South Africa / Germany / India / Australia | Equipment replicas, planning simulator and mining twins named once on a list | Low | Not verified further | [StartUs](https://www.startus-insights.com/innovators-guide/digital-twin-startups-for-industry-4-0/) |

### 6.3 Robot software (health, calibration, control, simulation)

101 names.

| Name | Country | What it does and how | Relevance | Status note | Source |
|---|---|---|---|---|---|
| Dawn Industries (VIM) | US | Reads live PLC, robot, CNC and drive signals + error codes + maker's manuals + the cell's own fault history; finds the cause and stages one safe fix for the operator to approve; traces CNC drift to tool wear or heat | High | YC Summer 2026, 3–4 people; no named customers | [YC](https://www.ycombinator.com/companies/dawn-industries) |
| Xaba | Canada | Physics-informed neural network that acts as a twin of one robot's real (elastic, dynamic) behaviour; used to correct motion and write robot and PLC programs | High | $8M total; "10x accuracy" is its own claim | [Robot Report](https://www.therobotreport.com/xaba-raises-6m-build-synthetic-brains-industrial-robots/) |
| Cognibotics | Sweden | Measures a robot with a laser tracker, fits a model of its bending and geometry errors, and applies a correction; works on ABB, KUKA, FANUC, Yaskawa, UR, Comau | High | Funding not found; calibration is a one-time job, not tracked over time | [cognibotics.com](https://cognibotics.com/en/products/mptoolsuite) |
| Insphere | UK | Measuring sensors fixed around the cell track where the robot really is (10 times a second) and correct it live; also sells robot diagnostics | High | Funding reported (£3.7M + £1.5M), dates unconfirmed | [insphereltd.com](https://www.insphereltd.com/) |
| Wandelbots | Germany | One software layer (NOVA) over UR, ABB, KUKA, FANUC, Yaskawa, Stäubli robots; program in a simulated cell, run on the real one; collects production data | High | About $123M raised (third-party figure); no health features shown | [wandelbots.com](https://www.wandelbots.com/nova-platform) |
| Formic | US | Rents out robot cells for a monthly fee and keeps them running; its own software watches uptime, cycle time and sensor data for anomalies | High | $50M round Oct 2026; uptime figures differ (99.6% vs 99.3%); total funding unclear | [formic.co](https://formic.co/) |
| Autumn Labs | US | "Datadog for industrial robots": monitoring layer for robot stations and test stations; equipment states, alerts, root cause, health forecast | High | YC Summer 2024, team of 3; logos include Pegatron, Sanmina | [autumnlabs.io](https://www.autumnlabs.io/) |
| READY Robotics | US | Brand-neutral robot operating system (ForgeOS) | Medium | Shut down Aug 2024 after about $40M; robot makers would not cooperate; software sold to Standard Bots | [Robot Report](https://www.therobotreport.com/standard-bots-acquires-ready-robotics-ip-advance-ai-robot-training/) |
| Olis Robotics | US | Box at the robot controller + cameras for remote monitoring, error replay and recovery (UR, FANUC, more) | Medium | $4.1M (2023); site now shows only a logo, status unverified | [Robot Report](https://www.therobotreport.com/olis-robotics-brings-in-4-1m/) |
| Linkwiz | Japan | 3D-scans each part and rewrites the robot's taught path so it corrects itself; deviation data to its cloud | Medium | Suzuki and Toyota Tsusho invested Feb 2026; totals conflict ($4M vs $22M) | [linkwiz.co.jp](https://linkwiz.co.jp/products/l-robot/) |
| Alloy Robotics | Australia / US | AI agents read robot fleet logs, telemetry and video to find root causes of failures | Medium | $8M seed at $80M valuation Aug 2026; customers build robots, not factories | [PR Newswire](https://www.prnewswire.com/news-releases/alloy-robotics-raises-8m-to-help-engineers-debug-robot-fleets-with-ai-agents-302849699.html) |
| WAKU Robotics | Germany | Maintenance platform for robot and machine fleets with rule-based condition alerts and a maintenance agent | Medium | "15,000+ machines" is its own claim | [waku-robotics.com](https://www.waku-robotics.com/) |
| Flexxbotics | US | Connects robots to machines and factory IT; open-source FANUC robot connector (speed, force, torque data); rule-based control | Medium | Funding unclear ($2.9M–$10M) | [flexxbotics.com](https://www.flexxbotics.com/) |
| Sunrise Robotics | Slovenia | Builds a virtual copy of each workstation, trains its own dual-arm cell there, updates the fleet over the air | Medium | $40M Series A Dec 2026; closed system (own cells only) | [Dealroom](https://dealroom.co/news/177446-sunrise-robotics-raises-40m-series-a-led-by-atomico-to-scale-autonomous-robot-cells-for-european-factories) |
| Ravn Labs | Not stated | "AI field engineers that deploy, troubleshoot and maintain robots" | Medium | Antler 2026; tagline only | [Antler](https://www.antler.co/portfolio) |
| Inbolt | France | 3D camera + AI corrects the robot path to the real part position; works on six robot brands | Medium | $34M total | [MMH](https://www.mmh.com/article/inbolt_raises_12.5m_to_bring_sight_and_intelligence_to_industrial_robots) |
| Fuzzy Logic Robotics | France | Brand-neutral simulation and real-time control; welding product; gateway that lets AI apps talk to industrial robots | Medium | Funding not found | [flr.io](https://flr.io/) |
| Augmentus | Singapore / US | Scan or CAD in, robot program out; adapts paths to each part | Medium | $11M Series A+ Jul 2025 | [augmentus.tech](https://www.augmentus.tech/) |
| Hirebotics | US | Cobot welding cells with a cloud app showing production data and AI tips; $80 per cobot per month | Medium | — | [hirebotics.com](https://www.hirebotics.com/) |
| Roboworx | US | Robot field-service firm; predicts part failures from service history and usage counters (service robots, not arms) | Medium | Not a venture story | [RoboticsTomorrow](https://www.roboticstomorrow.com/news/2026/02/11/roboworx-adds-ai-powered-predictive-analytics-to-robot-service-manager/26133/) |
| Dynalog (AutoCal) | Not stated | Robot runs a quick accuracy check between cycles and corrects drift automatically | Medium | From earlier research; search-summary level | [Automate.org](https://www.automate.org/products/dynalog-inc/autocal) |
| Microagi | Germany | Records factory work with its own capture hardware to adapt partner robot AI models to one factory; paid only if the robot works | Medium | $55M seed Jul 2026 | [SiliconANGLE](https://siliconangle.com/2026/07/16/microagi-nabs-55m-teach-factory-robots-work/) |
| Trener Robotics (formerly T-Robotics) | Norway / US | Pre-trained "skills" so existing ABB, UR, FANUC robots take plain-language tasks | Medium | $32M Series A Feb 2026; headquarters unverified | [Business Wire](https://www.businesswire.com/news/home/20260210315522/en) |
| Luffy AI | UK | Tiny self-tuning neural controllers that run on the motor drive and keep adapting | Medium | £8.1M Series A Jul 2026; pilots only | [TNW](https://thenextweb.com/news/luffy-ai-8-1m-series-a-neuroplastic-motor-control) |
| AISing | Japan | Tiny learning algorithms on the machine's chip; AI added to control loops; 80+ customers | Medium | — | [aising.jp](https://aising.jp/) |
| Formant | US | Cloud monitoring and AI agents for robot fleets (mostly mobile robots) | Medium | About $45M total (search summary) | [formant.ai](https://formant.ai/) |
| Ember Robotics | US | "Datadog for robots": telemetry and diagnostics for robot makers | Medium | YC Summer 2024, team of 2 | [emberrobotics.com](https://www.emberrobotics.com/) |
| RoboMon (Daaco Works) | Not verified | Cloud health monitoring add-on for Universal Robots cobots | Medium | Search summary only | [MMS](https://mmsonline.com/products/cobot-monitoring-for-universal-robots-equipment) |
| Intrinsic | US | "Flowstate" platform to build robot applications with simulation | Medium | Moved from Alphabet into Google (Feb 2026) | [TechCrunch](https://techcrunch.com/2026/02/25/alphabet-owned-robotics-software-company-intrinsic-joins-google) |
| Odin Robotics | US | Robot arms plus an "OS" linking robots to factory machines and data | Medium | YC Fall 2026, team of 2 | [YC](https://www.ycombinator.com/companies/odin-robotics) |
| Mujin | Japan / US | Robot controller that drives 10+ robot brands without teaching, with a live site twin | Medium | ¥59.6bn raised in total | [Kepple](https://kepple.co.jp/articles/t83-7l28mqp) |
| AICA | Switzerland | Force-adaptive control software for contact tasks | Low | CHF 2.35M Apr 2025; site now shows only a "new chapter early 2027" teaser | [Venture Kick](https://venturekick.ch/AICA-closes-a-235-CHF-million-investment-round-bringing-realtime-intelligence-to-industrial-control) |
| Eureka Robotics | Singapore | 3D camera + controller for high-precision robot picking | Low | $11M Series A Dec 2024 (list) | [eurekarobotics.com](https://www.eurekarobotics.com/) |
| Micropsi Industries | Germany / US | Camera-based learned control that corrects robot motion | Low | No news found after Apr 2024; status unclear | [micropsi-industries.com](https://www.micropsi-industries.com/) |
| Rapid Robotics | US | Robots-as-a-service | Low | Wound down in 2025 (investor page) | [Bee Partners](https://beepartners.vc/rapid-robotics/) |
| Symbio Robotics | US | AI assembly control for car makers | Low | Team reported down 50% (search summary) | [CB Insights](https://www.cbinsights.com/company/symbio-robotics) |
| ArtiMinds | Germany | Robot programming and process analytics | Low | Web address redirects to an unrelated site; status unknown | artiminds.com (not followed) |
| RoboDK | Not stated | Robot simulation and calibration software (laser-tracker method) | Low | From earlier research | [robodk.com](https://robodk.com/doc/en/Robot-Calibration-LaserTracker.html) |
| Telekinesis | Germany | Describe a task in words; agents simulate and write the robot program | Low | — | [telekinesis.ai](https://www.telekinesis.ai/) |
| Jacobi Robotics | US | AI motion planning and palletizing software | Low | $5M seed Jul 2024 | [jacobirobotics.com](https://jacobirobotics.com/press) |
| Realtime Robotics | US | Cloud motion planning for multi-robot cells | Low | — | [rtr.ai](https://rtr.ai/) |
| Chitose Robotics | Japan | Integration platform and "retrofit physical AI" for existing robots | Low | Method not described | [chitose-robotics.com](https://chitose-robotics.com/) |
| Tangram Vision | US | Sensor calibration software | Low | — | [tangramvision.com](https://www.tangramvision.com/) |
| PickNik Robotics | US | "MoveIt Pro" developer platform for robot arms | Low | Acquired by Qualcomm (Sep 2026) | [picknik.ai](https://picknik.ai/) |
| Mech-Mind | China | 3D cameras and vision software for robot guidance | Low | Listed in Hong Kong, not a startup | [mech-mind.com](https://www.mech-mind.com/) |
| Sereact | Germany | AI picking for warehouse robots | Low | $116M Series B | [sereact.ai](https://www.sereact.ai/) |
| InOrbit | US | Software to run fleets of (mostly mobile) robots | Low | Series A Sep 2025 | [Robot Report](https://www.therobotreport.com/globant-invests-inorbit-series-a-funding-advance-robot-orchestration/) |
| Viam | US | Platform to build and operate robots; fleet monitoring; no predictive maintenance | Low | About $117M total (search summary) | [viam.com](https://www.viam.com/) |
| RobCo | Germany | Modular robots with AI vision and no-code software | Low | Round reported two ways: $100M Series C (Jan 2026) vs $40M at $1B (Oct 2026) | [Robot Report](https://www.therobotreport.com/robco-raises-100m-scale-industrial-automation/) |
| Alias Robotics | Spain | Robot cybersecurity and tamper-proof "black box" | Low | — | [aliasrobotics.com](https://aliasrobotics.com/) |
| Acumino | US | AI "robot workers" for dexterous tasks | Low | $12M seed Jun 2026 (list) | [Expo 2026](https://expo2026.pnptc.events/startups) |
| Launchpad Build AI | US / UK | "Manufacturing language model" + robotics to design automation faster | Low | $11M Series A Oct 2025 (list) | [launchpad.build](https://www.launchpad.build/) |
| Vention | Canada | Online platform to design, order and run automation cells | Low | $110M Series D Jan 2026 (list) | [tracker](https://newmarketpitch.com/blogs/news/robotics-software-list-deals) |
| Mowito; Tangent Robotics; Extend Robotics; YK-Robotics | Not checked | Edge autonomy; perception software; remote operation; robot cell programming and simulation | Low | Deal-tracker list only | [tracker](https://newmarketpitch.com/blogs/news/industrial-robotics-funding-analysis) |
| IGS (Virtuous) | Not checked | Simulation software used by SCHUNK for pick-and-place | Low | Blog mention only | [NVIDIA](https://blogs.nvidia.com/blog/automatica-robotics-2025) |
| Robocurve | US | Open-source real-world benchmarks of AI-controlled robots | Low | YC Summer 2026 | [YC](https://www.ycombinator.com/companies/robocurve) |
| Asim | US | Independent crash and safety tests for robots | Low | YC Fall 2026 | [YC](https://www.ycombinator.com/companies/asim-group) |
| Deploy Robotics | US | Robot deployment and monitoring; flags failures and hands over to remote operators | Low | YC Fall 2026; one-liner only | [YC](https://www.ycombinator.com/companies/industry/industrial) |
| Pivot Robotics | US | "AI for robot arms in factories" | Low | YC Winter 2024 | [YC](https://www.ycombinator.com/companies/pivot-robotics) |
| Tekton Dynamics | UK | AI control layer for welding robots | Low | YC Winter 2024 | [YC](https://www.ycombinator.com/companies/tekton-dynamics) |
| Sable Robotics | US | Teaches standard robot arms to tend machines using AI agents | Low | Founded 2026 | [sablerobotics.ai](https://sablerobotics.ai/) |
| Bulin AI | Not stated | Turns plain language into tested robot skills using simulation and safety checks | Low | — | [bulin.ai](https://bulin.ai/) |
| Libra Robotics | US | AI picks robot and tooling for a task, tests in simulation then on its own testbeds | Low | YC Fall 2026, team of 2 | [YC](https://www.ycombinator.com/companies/libra-robotics) |
| Robox | US | "Design engine for physical automation" for integrators | Low | MIT delta v 2026 | [MIT News](https://news.mit.edu/2026/mit-startups-inspire-with-impressive-presentations-demo-day-0916) |
| Miru | US | Manage and roll out robot configuration files | Low | YC Summer 2024 | [YC](https://www.ycombinator.com/companies/miru-ml) |
| Agency Tool Company | US | Ships software updates to field robots; tests on target hardware | Low | YC Summer 2026 | [YC](https://www.ycombinator.com/companies/agency-tool-company) |
| Reshape Automation | US | "Robotics procurement AI" | Low | Schematic portfolio; tagline only | [Schematic](https://www.schematicventures.com/) |
| Mbodi AI; Physical Turing; Relling; Prox; Forge Robotics; The Robot Learning Company | US / Germany | Robot learning and robot deployment startups | Low | YC 2025; taglines only | [YC](https://www.ycombinator.com/companies/mbodi-ai) |
| NeuBlox; Gitinama; Scalable Robotics; Cerulion; Thinking Robots; AIR Robotics | US / not stated | Robot runtime, safety node, welding-robot programming, robot OS and simulation | Low | MassRobotics residents; short listings | [MassRobotics](https://www.massrobotics.org/type/resident/) |
| Imitation Machines; Hinoki Technologies; Chassy; Vibe Robotics; NODE Robotics; Aimbo Robotics | Australia / Japan / US / Switzerland | Robot learning service, control, software infrastructure, interfaces, navigation | Low | Investor and event listings; taglines only | [Antler](https://www.antler.co/portfolio) · [Schematic](https://www.schematicventures.com/) · [Momenta](https://www.momenta.one/portfolio) |
| RLWRLD; DexForce; CynLr; Nomagic; MX-ON; Machina Labs | South Korea / China / India / Poland / US | Robot foundation model; sim-trained robot software; robot vision; warehouse picking; factory robot integration; robotic sheet-metal forming | Low | Not about robot health | [Nomagic](https://nomagic.ai/) · [CynLr](https://www.cynlr.com/) · [DexForce](https://www.dexforce.com/) |
| Nines; Proprio Robotics; Darwin Robotics; Boost Robotics | US | Robots that maintain or assemble data-centre equipment (robot is the tool, not the patient) | Low | YC 2025–2026 | [YC](https://www.ycombinator.com/companies/nines) |
| iGAM; Robotbids; UsedRobotsAI | US / Spain | Used-robot refurbisher, marketplace and dealer; condition checks are done by people, no AI | Low | — | [iGAM](https://igam.com/robot-capabilities/) |

### 6.4 AI agents for hardware engineering, testing and controls (the Onyx family)

99 names.

| Name | Country | What it does and how | Relevance | Status note | Source |
|---|---|---|---|---|---|
| Onyx (Onyx Robotics) | US | Lets coding agents run tests on the customer's own lab test bench or simulation, keep a shared record of experiments and propose the next one; earlier product learned a motor's behaviour from bench data | Medium | About 5 people, small undisclosed seed, no named customers (earlier research); sells to R&D teams, not factories | [onyx-robotics.com](https://www.onyx-robotics.com/) |
| Arena (Atlas) / Arena Physica | US | "AI hardware engineer": reads manuals, schematics and design files + live data from lab instruments; compares measured with expected behaviour and suggests the cause | Medium | $62M total (Apr 2025); plan to run on machines ("Atlas Edge") unconfirmed; that Sancus's "Arena" is this firm is the researcher's inference | [SiliconANGLE](https://siliconangle.com/2025/04/08/arena-ai-raises-30m-accelerate-innovation-hardware-testing-atlas/) |
| MOVEdot | US | Agents analyse physical test data (sensors, video) and run simulation tools; automatic test reports | Medium | YC Fall 2025, 10 people; test project with Tractian | [YC](https://www.ycombinator.com/companies/movedot) |
| Hilstart | US | Agents write tests from schematic and requirements, the user approves every limit, tests run on the real circuit board through its own test box | Medium | YC Summer 2026 | [hilstart.io](https://hilstart.io) |
| BootLoop | US | Agent reads datasheets and schematics, writes firmware and tests it on real hardware with lab instruments | Medium | YC Summer 2025; funding figures conflict ($130K–$500K) | [YC](https://www.ycombinator.com/companies/bootloop) |
| HyperBench | US | Agents trace a fault across code and hardware, reproduce it on the customer's bench, fix and retest | Medium | YC Fall 2026, 2 people, private beta | [hyperbench.ai](https://hyperbench.ai/) |
| Daqstra | US | One layer over mixed test hardware (NI, PLCs, custom) that stores every test run and lets software repeat tests | Medium | YC Summer 2026, 3 people | [daqstra.com](https://www.daqstra.com/) |
| Nominal | US | Stores and analyses hardware test data with an AI analyst; says it will extend to operations | Medium | $80M at $1B (Mar 2026) then $240M at $3B (Nov 2026) per earlier research | [SiliconANGLE](https://siliconangle.com/2026/03/05/hardware-testing-startup-nominal-raises-80m-1b-valuation/) |
| P-1 AI (Archie) | US | AI engineer that reads specs and standards, extracts requirements and builds models in existing engineering tools (design side only) | Medium | $50M Series A Jul 2026; $73M total | [p-1.ai](https://p-1.ai/) |
| Monolith AI | UK | Machine learning on engineering test data: recommends the next test, finds anomalies | Medium | Acquired by CoreWeave (2025) | [monolithai.com](https://www.monolithai.com/) |
| Secondmind | UK | Data-efficient machine learning that chooses test-bench experiments to calibrate engines faster | Medium | Last round found 2023 ($16M) | [secondmind.ai](https://secondmind.ai/products/calibration) |
| Epsilon3 | US | Procedures and operations software for complex hardware; AI flags telemetry anomalies mid-run | Medium | — | [epsilon3.io](https://www.epsilon3.io) |
| Neuron Industries | US | New AI-native industrial controller meant to replace PLCs | Medium | $10M seed; YC Summer 2026 | [Pulse 2.0](https://pulse2.com/neuron-industries-raises-10-million-seed-round-to-build-ai-native-industrial-automation-platform) |
| Evident Machines | US | Lab that tests AI models on real electrical-engineering tasks; models passed only 29% of tasks that pass in simulation but fail on real hardware | Low | YC Fall 2026, 2 people; own benchmark | [YC](https://www.ycombinator.com/companies/evident-machines) |
| Simantic | US / Canada | Simulated microcontrollers so coding agents can test firmware without a board | Low | YC Fall 2026; about $600K | [YC](https://www.ycombinator.com/companies/simantic) |
| Root Access | US | AI coding tool for embedded engineers that reads datasheets and schematics | Low | $2.1M pre-seed Sep 2025 | [Robot Report](https://www.therobotreport.com/root-access-develops-tool-engineers-embedded-systems-raises-preseed-funding/) |
| Foxglove | US | Data platform for robot recordings: search, visualisation, agents | Low | — | [foxglove.dev](https://foxglove.dev) |
| Rerun | Sweden | Open-source data logging and visualisation for physical AI | Low | Not checked in depth | [rerun.com](https://rerun.com/) |
| TofuPilot | Switzerland | Open-core hardware test-data platform; AI root cause in preview | Low | — | [tofupilot.com](https://www.tofupilot.com) |
| PreScalar | US | Modular test stations + software for production-line testing of products | Low | $7M seed Oct 2026 | [Tech Funding News](https://techfundingnews.com/prescalar-7m-seed-factory-firmware-test-stations/) |
| Instrumental | US | Cameras record every unit on electronics lines; AI agents find root causes of defects | Low | — | [instrumental.com](https://instrumental.com) |
| Sift | US | Telemetry storage and monitoring for mission-critical hardware | Low | $42M Series B Mar 2026 (earlier research) | [Sift](https://siftstack.com/mission-critical/we-raised-42m-to-replace-the-legacy-tooling-hardware-engineers-still-depend-on) |
| Flow Engineering | Not stated | Requirements and systems-engineering platform with AI | Low | $50M Series B at $750M valuation reported (date not confirmed) | [TechCrunch](https://techcrunch.com/2026/09/30/valor-atreides-and-sequoia-back-ai-startup-flow-engineering-at-750m-valuation/) |
| Synera | Germany | Agents that run engineering tools (75+) for simulation prep and costing | Low | $40M Series B Apr 2026 | [TNW](https://thenextweb.com/news/synera-40m-series-b-agentic-ai-engineering) |
| SweepMe!; Hardware Intelligence; Lark; Twolabs; Code Metal; Embedder | Germany / US | Lab-instrument control with an AI agent; chip-test debugging; aerospace test tools; engineering training data; code translation; firmware agent | Low | Listings and headlines only | [YC](https://www.ycombinator.com/companies/hardware-intelligence) · [Root](https://root.vc/portfolio) · [MassRobotics](https://www.massrobotics.org/type/resident/) |
| OTee | Norway | Virtual PLC: control software on standard computers | Low | €5.3M seed Apr 2026 | [AI Insider](https://theaiinsider.tech/2026/04/28/norways-otee-raises-e5-3m-in-seed-funding-for-its-industrial-ai-control-platform/) |
| Software Defined Automation (SDA) | Germany / US | Version control and backup for PLC code; AI explains differences between versions | Low | $10M seed 2022 | [A3](https://www.automate.org/news/software-defined-automation-brings-multi-vendor-ai-powered-engineering-code-analysis-and-integrated-plc-vulnerability-management-to-automate-2026-software-defined-automation) |
| Copia Automation | US | Git-style version control and backup for industrial code from 9+ vendors | Low | $26M Jun 2026; $55M total | [TNW](https://thenextweb.com/news/copia-automation-26m-industrial-ot-code-resilience) |
| Outerport; Autonomy Logic; Pictor.us; Sancho; Plaxio; Composabl (Amesa); Ai-OPs; Invertix; twentyfour26 | US / not stated | Small controls-engineering and control-agent tools (control design, open-source PLC stack, workcell integration, PLC coding, self-learning control agents, AI-run machining cells) | Low | Listings only; Composabl's address now redirects to amesa.com (rename unconfirmed) | [YC](https://www.ycombinator.com/companies/outerport) · [Momenta](https://www.momenta.one/portfolio) · [Catapult](https://catapult.vc/portfolio/) |
| Leo AI | Israel / US | Copilot for mechanical engineers trained on 3D CAD and grounded in engineering documents | Low | $9.7M seed 2025 | [getleo.ai](https://www.getleo.ai) |
| CoLab Software | Canada | Design-review platform with AI that checks CAD and drawings | Low | $72M Series C Nov 2025 | [SiliconANGLE](https://siliconangle.com/2025/11/10/colab-gets-72m-funding-capture-knowledge-worlds-best-engineers/) |
| Dirac | US | Turns CAD into step-by-step assembly instructions | Low | $10.7M Aug 2025 | [Aviation Week](https://aviationweek.com/aerospace/emerging-technologies/dirac-raises-107m-assembly-instruction-software) |
| Foundation EGI | US | Generates drawings, work steps and manuals from 3D CAD (the reverse of document-to-model) | Low | — | [foundationegi.com](https://www.foundationegi.com) |
| Dessia Technologies | France | Agents that reason over CAD geometry, rules and documents to check designs | Low | — | [dessia.io](https://www.dessia.io) |
| Saphira AI | US | Copilot for safety certification of robots and machinery | Low | YC Summer 2024, 7 people | [YC](https://www.ycombinator.com/companies/saphira-ai) |
| HERA | US | "Physical AI tools" for heavy-engineering teams | Low | YC Summer 2026; one-liner only | [YC](https://www.ycombinator.com/companies/manufacturingintelligence) |
| CloudNC | UK | AI that generates CNC machining strategies; 1,000+ factories (own claim) | Low | — | [cloudnc.com](https://www.cloudnc.com) |
| Camfer | US | Text-to-CAD "AI mechanical engineer" | Low | YC lists it as inactive | [YC](https://www.ycombinator.com/companies/camfer) |
| Hestus; Adam; Trace.Space; Stell; Rollup; Violet Labs; Axiomatic AI; Vorelios; Atech; Zoo (KittyCAD); Toolpath; Limitless Labs; MorphoAI; REV1; Dalus; Normal; Apiphany; Better Futures (EVA); Physna; nTop | US / Europe | Design copilots, requirements tools, text-to-CAD, CNC programming aids and engineering-knowledge assistants | Low | Design stage only; mostly listings or home pages | [YC](https://www.ycombinator.com/companies/hestus-inc) · [SynerLeap](https://synerleap.com/companies/) |
| Quilter; Flux; Diode Computers; JITX; Cadstrom; atopile; siliXon; ProtoFlow AI; Confetti; CopperPilot | US / UK / India | AI for circuit-board design and validation | Low | Design stage only | [Synaptic](https://synaptic.com/resources/tip-offs/agentic-design-automation-startups-and-founders) |
| Cadify; Backflip; DraftAid; Drafter; Quarter20; Duro; Prewitt Ridge; Integrate; DeepSim; Elodin | Mostly US | Hardware-engineering tools from a 2024 investor map | Low | Not re-verified since Nov 2024 | [Scale VP](https://www.scalevp.com/blog/building-the-next-generation-of-hardware-why-ai-powered-engineering-tools-matter) |
| Architect Labs; Bronco AI; Chipmind; Tattvam AI; BoolSi; Agentrys; ChipStack; Ergodex AI | US / UK / Switzerland | Agents for chip design and verification (outside our scope) | Low | ChipStack acquired by Cadence | [Synaptic](https://synaptic.com/resources/tip-offs/agentic-design-automation-startups-and-founders) |

### 6.5 Factory-operations AI (copilots, energy, connectivity, money decisions)

148 names.

| Name | Country | What it does and how | Relevance | Status note | Source |
|---|---|---|---|---|---|
| Edmund | Czech Republic | AI agents link technical documents, the machine's PLC program, maintenance logs and live machine data; tells a technician the fault, the cause and the repair steps | High | €2.5M Apr 2026; Amcor: 26% shorter repairs (company-reported); works after a stop, no prediction | [tech.eu](https://tech.eu/2026/04/09/edmund-secures-eur25m-to-bring-ai-driven-troubleshooting-to-the-factory-floor/) |
| Mantle Machines | US | Maintenance service for robots and machines at a flat monthly fee per unit; reads manuals, repair history and telemetry into a per-unit record that guides technicians | High | YC Fall 2026, 2 founders; notes conflict on whether it is software or a pure service; "250+ technicians" is its own claim | [YC](https://www.ycombinator.com/companies/mantle-machines) |
| MaintainX (now Autodesk) | US | Mobile maintenance and work-order software; AI answers technicians from manuals and data; 11,000+ companies | Medium | Bought by Autodesk for about $3.6B (closed Aug 2026) | [Nasdaq](https://www.nasdaq.com/press-release/autodesk-acquire-maintainx-advancing-unified-platform-operations-2026-05-28) |
| LineWise | US | Links PLC logs, maintenance records, manuals and sensor data; ranks likely causes of a line fault and guides the fix | Medium | $1.1M pre-seed; another note describes the same YC company as selling factory data for AI training (possible pivot) | [YC](https://www.ycombinator.com/launches/NSm-linewise-ai-copilot-for-manufacturers) |
| Sidekick | US | Text-message agent that answers from the shop's documents, reads live machine data and opens work orders | Medium | YC Summer 2026, one founder | [YC](https://www.ycombinator.com/companies/textsidekick) |
| Pairio | Germany | Phone app: photo + voice question, answer from thousands of manual pages | Medium | YC 2026, 3 people; no machine data | [YC](https://ycombinator.com/companies/pairio) |
| Acturo | Germany | "AI service engineer" for machine builders' field technicians: likely diagnosis and spare parts before the visit | Medium | €1.8M pre-seed Dec 2026 (Jungheinrich spin-out) | [Dealroom](https://dealroom.co/news/180446-jungheinrich-spins-out-acturo-with-1-8m-for-an-ai-service-engineer/) |
| remberg | Germany | Maintenance software with an AI copilot over asset history and documents; no sensor data | Medium | €15M Series A+ May 2025 | [remberg.com](https://remberg.com/) |
| Ramblr | Germany | Vision AI agents that guide technicians through maintenance tasks and record them | Medium | 11–50 staff | [ramblr.ai](https://www.ramblr.ai/) |
| MachineMetrics | US | Reads CNC controller data; "Max AI" answers plain-language questions over live machine data; 10,000+ machines | Medium | Last round found 2021 | [machinemetrics.com](https://www.machinemetrics.com/) |
| Guidewheel | US | One clip-on sensor on the power cable shows run/stop and energy per machine | Medium | $31M Series B Aug 2024 | [guidewheel.com](https://www.guidewheel.com/) |
| Sensorfact | Netherlands | Clip-on sensors for machine-level energy monitoring and savings advice for small factories | Medium | Reported acquired by ABB (2025); method not re-verified | [tech.eu](https://tech.eu/on/sensorfact) |
| etalytics | Germany | Twin of a site's cooling and heating systems; AI sets the lowest-energy operating points | Medium | €16M Series A; savings are vendor claims | [etalytics.com](https://etalytics.com/) |
| Mogulinker (蘑菇物联) | China | AI control of compressed-air rooms sold as shared energy savings with no upfront cost | Medium | Series C; 10–30% saving is its own claim | [mogulinker.com](https://www.mogulinker.com/) |
| plus10 | Germany | Mines fast PLC signals of high-speed lines for losses and suggests fixes | Medium | — | [plus10.de](https://www.plus10.de/) |
| SteelSense | US | Works out true screw tightness from torque data the screwdriver already records | Medium | MassRobotics resident | [steelsense.com](https://steelsense.com/) |
| Lumaril | US | Connects to existing control systems, builds a live model of the plant and changes settings itself; paid on extra output | Medium | $66M Series A at $400M (late 2026); no customers named | [Pulse 2.0](https://pulse2.com/lumaril-raises-66-million-series-a-at-400-million-valuation-to-expand-industrial-ai-platform/) |
| Noetive | US | Self-improving AI "brain" for factories with its own sensing pod | Medium | $41M seed Sep 2026 | [SiliconANGLE](https://siliconangle.com/2026/09/16/noetive-launches-with-41m-to-bring-self-improving-ai-to-factories-and-logistics/) |
| Forgis (formerly Xelerit) | Switzerland | AI layer over existing machines, robots and lines; "30% less downtime" from unnamed pilots | Medium | $4.5M pre-seed Nov 2025 | [Venture Kick](https://venturekick.ch/Forgis-secures-USD-45-million-to-bring-AIpowered-intelligence-to-European-factories) |
| Arden | US | "Live model of how the factory works"; agents schedule, monitor machines, model cost; site leads with quoting and purchasing | Medium | YC Spring 2026, 3 people | [YC](https://www.ycombinator.com/companies/arden) |
| Litmus | US | Edge software that collects and standardises PLC and CNC data and lets AI models query it | Medium | New funding Nov 2025 (amount not stated); robot driver not confirmed | [litmus.io](https://litmus.io/) |
| United Manufacturing Hub (UMH) | Germany | Open-source hub that puts all factory data in one real-time place | Medium | €5M Jan 2026 | [tech.eu](https://tech.eu/2026/01/08/united-manufacturing-hub-bags-eur5m-to-power-a-shared-data-backbone-for-factories/) |
| HighByte | US | No-code hub that models plant data at the edge and serves it to AI | Medium | $12M Series A 2024 | [highbyte.com](https://www.highbyte.com/) |
| ENLYZE | Germany | Connects directly to machine controllers; data flowing in 2–3 weeks; ready machine-uptime apps | Medium | Funding not found | [enlyze.com](https://enlyze.com/) |
| Cognite | Norway | Industrial data platform with knowledge graph and AI agents | Medium | Schneider Electric agreed to buy it for $3.1B (Jun 2026, closing pending) | [SiliconANGLE](https://siliconangle.com/2026/06/30/schneider-electric-acquires-cognite-3-1b-industrial-ai-push/) |
| CVector | US | Links equipment health, energy use and commodity prices to money ("did that change save money?") at plant level | Medium | $5M seed Jan 2026 | [TechCrunch](https://techcrunch.com/2026/01/26/ai-startup-cvector-raises-5m-for-its-industrial-nervous-system) |
| Cosmo Tech | France | Simulates a whole fleet of assets to plan maintain-vs-replace spending | Medium | $25M+ (aggregator); fleet level, not single machines | [cosmotech.com](https://cosmotech.com/) |
| Cenotian | Not stated | "Market maker for robotics": wants to make industrial robots a financed asset class | Medium | $48M (headline only, Dec 2026) | [tech.eu](https://tech.eu/tag/robotics/) |
| Findustrial | Austria | Software for machine builders to bill by use, with links to refinancing banks; no condition model | Medium | 18 staff | [findustrial.io](https://www.findustrial.io/) |
| linx4 / Linxfour | Austria | Finances machines and bills by use; no machine learning in the product (Dec 2025) | Medium | About 10 staff | [Tech Funding News](https://techfundingnews.com/financing-by-usage-how-linxfour-is-bringing-pay-per-use-to-industrial-equipment/) |
| relayr | Germany | Data analysis behind Munich Re's pay-per-use machine financing | Medium | Bought 2018 for about $300M; wound down in 2025 | [Investment Week](https://www.investmentweek.com/p/650e645c-b417-459f-bdd8-05bd340b9812/) |
| UDMTEK | South Korea | Converts PLC logic of any brand into a common language; equipment motion playback and predictive maintenance on PLC data | Medium | Funding not stated | [udmtek.com](https://www.udmtek.com/) |
| Juna.ai | Germany | AI agents that advise operators on settings to save energy in heavy industry | Low | $7.5M seed Nov 2024; no measured results published | [TechCrunch](https://techcrunch.com/2024/11/18/juna-ai-wants-to-use-ai-agents-to-make-factories-more-energy-efficient) |
| Gigaton (formerly Carbon Re) | UK | Self-learning control that replaces the control stack in cement and steel plants | Low | $26M Series A Jun 2026 | [TNW](https://thenextweb.com/news/gigaton-26m-series-a-autonomous-plants) |
| Phaidra | US | AI agents controlling data-centre cooling | Low | $50M Series B Oct 2025 | [phaidra.ai](https://www.phaidra.ai/) |
| Kelvin | Not stated | Turns AI decisions into controlled actions through existing control systems | Low | Results from unnamed customers | [kelvin.ai](https://kelvin.ai/) |
| Imubit | US | Closed-loop neural-network control for refineries | Low | $50M total (2021, old) | [Imubit](https://imubit.com/blog/imubit-announces-50-million-in-total-funding-to-expand-its-ai-process-optimization-platform) |
| Tvarit | Germany | Process physics + machine learning for metal casting; quality and energy advice | Low | Savings are vendor claims | [tvarit.com](https://tvarit.com/) |
| Fero Labs | US | Explainable machine learning that recommends process settings | Low | Last round 2023 | [ferolabs.com](https://www.ferolabs.com/) |
| Oden Technologies | US | Process AI that recommends settings to line operators | Low | Vendor claims | [oden.io](https://oden.io/) |
| EthonAI | Switzerland | Causal AI that finds which factors cause quality losses | Low | $16.5M Series A May 2024 | [TechStartups](https://techstartups.com/2024/05/30/ai-startup-ethonai-raises-16m-in-funding-led-by-index-ventures-to-boost-factory-efficiency-with-ai/) |
| Manex AI | Germany | Agents for quality and efficiency on business, production and quality-system data | Low | €8M seed Jun 2025 | [iConnect007](https://iconnect007.com/article/145610/manex-ai-closes-8-million-seed-round-to-enable-autonomous-factories/145607/smt) |
| Almetra (formerly Deltia) | Germany | AI cameras over assembly lines turn video into cycle-time data | Low | €16.3M Series A Jun 2026; renamed from Deltia | [TNW](https://thenextweb.com/news/berlins-almetra-raises-e16-3m-to-turn-factory-video-into-live-data) |
| Sight Machine | US | Manufacturing analytics platform with agents | Low | $79–85M raised (sources differ) | [sightmachine.com](https://sightmachine.com/) |
| Tulip | US | No-code apps for frontline factory work with AI | Low | $120M Series D; date and valuation differ between sources | [Built In](https://builtin.com/articles/tulip-raises-120m-series-d-1b-valuation-20260116) |
| Squint | US | Records experts on video and turns it into step-by-step augmented-reality guides | Low | $40M Series B Aug 2025 | [SiliconANGLE](https://siliconangle.com/2025/08/12/squint-gets-40m-funding-accelerate-human-machine-collaboration-manufacturing/) |
| Amper | US | Box on the power cord reads machine use | Low | Acquired by ECI Software Solutions (Dec 2025) | [ECI](https://www.ecisolutions.com/products/amper/) |
| Verdigris | US | Per-circuit electrical monitoring at 8,000 samples a second | Low | Now sells to data centres, not factories | [verdigris.co](https://verdigris.co/) |
| Datanomix | US | Reads CNC controller data; predicts scrap and tool problems | Low | About $21M total (CB Insights) | [datanomix.io](https://www.datanomix.io/) |
| Savvy Data Systems | Spain | Captures PLC and CNC data for machine-tool builders; 700+ installations (own claim) | Low | — | [savvydatasystems.com](https://www.savvydatasystems.com/) |
| Cybus | Germany | Factory data hub linking shop floor and IT | Low | — | [cybus.io](https://www.cybus.io/en/) |
| IXON | Netherlands | Remote access and machine-data cloud for machine builders | Low | — | [ixon.cloud](https://www.ixon.cloud/) |
| Makula | Germany | Maintenance and field-service software with an AI copilot over manuals and service records | Low | — | [makula.io](https://www.makula.io/) |
| KNOWRON | Germany | AI knowledge assistant over manuals and expert voice notes | Low | — | [knowron.com](https://www.knowron.com/) |
| Augmentir | US | Turns existing files into digital work procedures with AI agents | Low | — | [augmentir.ai](https://www.augmentir.ai/) |
| Limble | US | Maintenance software with three AI tools | Low | $58M at $450M (2023, old) | [IndDist](https://www.inddist.com/home/news/22959619/limble-limble-launches-3-aipowered-solutions-designed-to-aid-maintenance-teams) |
| Augmented Industries | Germany | AI-made work instructions and troubleshooting guides | Low | €4.5M pre-seed Sep 2025 | [tech.eu](https://tech.eu/2025/09/30/augmented-industries-raises-eur45m-pre-seed-for-faster-ai-guided-workflows/) |
| Fracttal | Chile / Spain | Maintenance software with AI predictive features | Low | US$35M Jan 2026 (search summary) | [MBN](https://mexicobusiness.news/cloudanddata/news/fracttal-raises-us35-million-scale-ai-predictive-maintenance) |
| M2X | Japan | Maintenance cloud with a voice AI agent | Low | ¥1.14bn Series A Jul 2026 | [Kepple](https://kepple.co.jp/articles/0szf7pfhbfh) |
| Syncrowin | Australia | "AI operating system" to cut breakdowns in heavy industry | Low | $3M pre-seed Oct 2026; method not stated | [Startup Daily](https://www.startupdaily.net/?p=140986) |
| Nexxa.ai | US | Agents that run on existing industrial engineering software | Low | $9M seed Jan 2026 | [AI Insider](https://theaiinsider.tech/2026/01/22/nexxa-ai-raises-9m-seed-round-to-develop-ai-agents-for-heavy-industry/) |
| context/fab | Germany | "Agent operating system for manufacturing": live graph of production context | Low | 11–50 staff | [contextfab.ai](https://contextfab.ai/) |
| IndustrialMind.ai | US | "AI manufacturing engineer": drawing review, quoting, production monitoring, root cause | Low | Antler-backed | [industrialmind.ai](https://industrialmind.ai/) |
| Arrakis | UK / France | Installs AI agents for critical industrial operations (services-heavy) | Low | About $38M; left stealth Jul 2026 | [TNW](https://thenextweb.com/news/arrakis-ai-startup-38-million-stealth-industrial) |
| Maneva | Canada | Turns existing factory camera video into alerts and actions | Low | $27M Series A Jun 2026; headquarters from one source | [Pulse 2.0](https://pulse2.com/maneva-raises-27-million-series-a-to-improve-manufacturing-efficiency-with-video-to-action-ai/) |
| Harmoni | US | Tablets + AI assistant on old factory machines | Low | $10M Series A Sep 2026 | [Dealroom](https://dealroom.co/news/149702-harmoni-raises-10m-to-retrofit-americas-old-factories-with-ai/) |
| Sentics | Germany | Existing cameras build a live twin of people and vehicles for safety and control of driverless carts | Low | 11–50 staff | [sentics.de](https://www.sentics.de/) |
| Faraday (YC) | US | Described two ways: training environments built from a company's workflows, or self-improving agents coordinating machines and robots | Low | YC Fall 2026; notes conflict | [YC](https://www.ycombinator.com/companies/industry/industrial) |
| horizontal. | Germany | Agents that replan production and investigate quality issues | Low | YC Fall 2026, 5 people | [YC](https://www.ycombinator.com/companies/horizontal) |
| SPARETECH | Germany | Helps cut spare-parts spend and stock | Low | 51–100 staff | [Expo 2026](https://expo2026.pnptc.events/startups) |
| EquipBook | Not stated | AI price estimate for used construction equipment from typed-in condition; no machine data | Low | — | [equipbook.ai](https://equipbook.ai/) |
| REUZEIT; Moov; Machinio; Gearflow; DIREXYON; cap-on | US / Canada / Germany | Used-equipment pricing and marketplaces, parts marketplace, long-term capital planning, pay-per-use for machine builders | Low | No condition scoring from machine data found; Machinio marked acquired | [Moov](https://www.moov.co/) · [CB Insights](https://www.cbinsights.com/company/machinio) |
| encentive; ecoplanet; Ndustrial; Enerzyz; LiLz; FourJaw; Auk Industries; i Smart Technologies; Faclon Labs | Germany / US / Singapore / Japan / UK / India | Energy management, load shifting and simple machine monitoring | Low | Mostly meter or plant level, not per machine | [ecoplanet](https://www.ecoplanet.tech/) · [encentive](https://www.encentive.de/) · [Antler](https://www.antler.co/portfolio) |
| ProcessMiner; Axion (formerly Axion Ray); Procense; Acerta; Arch Systems; Wizata; Braincube; Intelecy; Haber; INEEJI; Gauss Labs; Profet AI; craftworks | US / Canada / Europe / South Korea / Taiwan | Process-optimisation and quality analytics on plant data | Low | Not aimed at robots or single machines | [ProcessMiner](https://www.businesswire.com/news/home/20260428906356/en/) · [Wizata](https://www.wizata.com/) · [INEEJI](https://www.ineeji.com/) |
| Allus AI; OpenVector; Bucket Robotics; Hundred; Superb AI; SmartMore; robolaunch; TWEVO; Detect Technologies; Adacotech; Invisible AI; Retrocausal; elunic | US / South Korea / China / Turkey / Portugal / Japan / Germany | Camera-based inspection, safety and assembly monitoring | Low | Vision on products and people, not machine health | [YC](https://www.ycombinator.com/companies/allus-ai) · [mt.co.kr](https://www.mt.co.kr/future/2026/04/07/2026032913191531325) |
| Pico MES; First Resonance; Skydisc; Plataine; Arcstone; Black Lake | US / Japan / Israel / Singapore / China | Production-management and scheduling software with AI features | Low | — | [Black Lake](https://www.blacklake.cn/) · [Arcstone](https://www.arcstone.co/) |
| Prefix; Ynteq; Organizely; Rebulk; Rebolt; AssetFindr; AnyMaint; EML; Contextere | US / Indonesia / Israel / Japan / Canada | Small maintenance-software and maintenance-agent startups | Low | Listings and headlines only | [YC](https://www.ycombinator.com/companies/rebolt) · [Antler](https://www.antler.co/portfolio) · [SignalBase](https://www.trysignalbase.com/news/funding/ynteq-raises-2-9m-seed-funding) |
| Modern Industrials; Galvant; Geospan; Mapping Intelligence; Opero; MANTA Machine Services; SiC Systems; GroundControl; BackOps; Uptool; Bizmark; Tiny; Dartboard; Khotan; OpEra; Torus; Edviro; Kanopy; Decision Engines; Raven; Chem Tech | US / Australia / Singapore / Denmark | Back-office, scheduling and "AI runs the factory" agents for manufacturers and infrastructure | Low | Taglines from accelerator and investor pages | [Antler](https://www.antler.co/portfolio) · [YC](https://www.ycombinator.com/companies/bizmark) · [Momenta](https://www.momenta.one/portfolio) |

### 6.6 Document-to-twin (documents, drawings or control code turned into a model)

14 names.

| Name | Country | What it does and how | Relevance | Status note | Source |
|---|---|---|---|---|---|
| Doc2DT (Sungkyunkwan University) | South Korea | Research: AI reads 2D drawings, spec sheets and manuals, builds a moving robot model, checks it against the drawn working range, links it live to the real robot; tested on four robot brands | High | University research, not a company; geometry and joints only (no wear, heat or energy); no accuracy numbers | [Newswise](https://www.newswise.com/articles/skku-team-develops-doc2dt-ai-that-turns-robot-drawings-into-digital-twins) |
| Operon | US | Parses P&IDs, schematics, datasheets and scans into one structured model of a plant that people and agents can query | High | YC (batch listed as W2027); no live data and no physics | [YC](https://www.ycombinator.com/companies/operon) |
| Linexa | Germany | Reads the PLC control code of existing machines from many vendors and turns it into one data model it calls a "digital twin" of the line; agents monitor it | High | €2M pre-seed Apr 2026; models logic, not physics or wear | [Munich Startup](https://www.munich-startup.de/en/news/linexa-raises-e2-million-in-pre-seed-funding) |
| SPREAD AI | Germany | Connects engineering systems and documents into "product twins" (a knowledge graph); agents trace a field failure back to a part | Medium | $46M total (aggregator); twin of the product, not of a running machine | [spread.ai](https://www.spread.ai/) |
| PLCs.ai | Not confirmed | Loads a PLC project into a graph so plant staff can ask questions about the control code; only controls engineers approve code | Medium | $4M seed; about 200 users; headquarters and date unconfirmed | [MarketScale](https://www.marketscale.com/industries/industrial-iot/at-plcsai-about-200-people-can-understand-plc-code-but-only-controls-engineers-approve-it) |
| Circuit | US | Turns manuals, schematics, CAD and exploded views into guided troubleshooting and quoting steps | Medium | $30M angel round Feb 2026 | [Utility Dive](https://www.utilitydive.com/press-release/20260226-circuit-raises-30m-to-bring-purpose-built-ai-into-manufacturing-and-servic) |
| Octonomy | Germany | Agents answer technical questions for heavy-machinery operators from technical documentation | Medium | $20M seed Nov 2025; ">95% accuracy" is its own claim | [SiliconANGLE](https://siliconangle.com/2025/11/03/industrial-ai-startup-octonomy-raises-20m-seed-funding/) |
| Embedd | UK | Models chips as exact "digital twins" and generates drivers, tests and simulations from them | Medium | $2.7M pre-seed Aug 2026; chips, not machines | [embedd.it](https://www.embedd.it) |
| Veecle | Germany | One interface that gives coding agents hardware knowledge, simulations and virtual devices | Medium | 11–50 staff; chips and embedded | [veecle.io](https://www.veecle.io/) |
| Verno | US | AI that edits P&IDs, carries changes through linked documents and checks rules | Medium | YC Fall 2026, 4 people; design documents only | [YC](https://www.ycombinator.com/companies/verno) |
| GEMBA | Japan | Uses plant drawings as the base for shop-floor AI | Low | ¥45M raised (search summary) | [Kepple](https://kepple.co.jp/articles/5khd3n-3l) |
| Werk24 | Germany | Reads 2D engineering drawings into structured data; €1.25 per page | Low | — | [werk24.io](https://werk24.io) |
| CADDi | Japan / US | Makes archives of engineering drawings searchable by shape | Low | $114M Series D Sep 2026 | [SiliconANGLE](https://siliconangle.com/2026/09/16/caddi-raises-114m-at-1-2b-valuation-to-bring-manufacturing-ai-to-north-america/) |
| Interloom | Germany | Builds a "context graph" of how problems get solved from tickets and work orders | Low | $16.5M Mar 2026; records, not machines | [Fortune](https://fortune.com/2026/03/23/interloom-ai-agents-raises-16-million-venture-funding/) |

### 6.7 Context: big companies, research groups and out-of-scope names (not counted in the 595)

104 names.

| Name | Country | What it does and how | Relevance | Status note | Source |
|---|---|---|---|---|---|
| FANUC (Zero Down Time, AI Servo Monitor) | Japan | Robot maker's own health tool: reads torque, current and alarms already in its controller; own brand only | High | Big company; from earlier research | [FANUC](https://www.fanucamerica.com/products/robots/zdt-zero-down-time) |
| ABB (robot condition-based maintenance) | Switzerland | Health record per robot from controller data; also holds Sensorfact and Samotics technology | High | Big company; Sensorfact purchase reported, not re-verified | [ABB](https://www.abb.com/global/en/areas/robotics/services/data-driven-services/condition-based-maintenance) |
| KUKA (iiQoT) | Germany | Robot maker's own fleet monitoring; paid energy module | High | Big company; from earlier research | [KUKA](https://www.kuka.com/iiqot) |
| Yaskawa; Mitsubishi Electric (MELFA); Kawasaki | Japan | Robot makers' own failure-prediction tools; own brand only | High | Big companies; from earlier research | [Mitsubishi](https://www.mitsubishielectric.com/fa/products/rbt/robot/pmerit/msp/prevention.html) |
| Siemens (Senseye, Drivetrain Analyzer, Eigen Engineering Agent) | Germany | Owns Senseye; showed an agent that automates PLC engineering (2026) | High | Big company | [ABI Research](https://www.abiresearch.com/blog/software-defined-automation-vendors-leading-industrial-ai) |
| Autodesk (MaintainX, Tandem, FlexSim) | US | Now owns the leading maintenance app plus twin and simulation products | High | Big company; bought MaintainX for about $3.6B | [Nasdaq](https://www.nasdaq.com/press-release/autodesk-acquire-maintainx-advancing-unified-platform-operations-2026-05-28) |
| Schneider Electric (Cognite) | France | Buying the Cognite industrial data platform for $3.1B | High | Big company; closing pending; one of the notes saw this from a single source | [SiliconANGLE](https://siliconangle.com/2026/06/30/schneider-electric-acquires-cognite-3-1b-industrial-ai-push/) |
| Universal Robots (UR Connect) | Not stated | Reported to forecast joint gear wear on its own cobots | Medium | Search summary only; page returned an error | [UR](https://www.universal-robots.com/services/ur-connect) |
| Nabtesco (digital gear twin) | Not stated | Gearbox maker's model estimates gearbox condition and remaining life from speed and torque, sold to robot makers | Medium | From earlier research; own gears only | [Nabtesco](https://www.nabtesco.de/en/service/faq/technologies/digitalization) |
| Danfoss; Lenze; NORD; Beckhoff | Europe | Drive makers selling "the drive as a sensor" for one axis | Medium | Big companies | [Danfoss](https://www.danfoss.com/en/about-danfoss/our-businesses/drives/knowledge-center/condition-monitoring-with-intelligent-drives/) |
| Bosch (Uptake); IFS (Falkonry, Copperleaf); IBM (Maximo); Google (Intrinsic); Qualcomm (PickNik); AMD (Robotec.ai); CoreWeave (Monolith AI); Mistral AI (Emmi AI); ECI Software Solutions (Amper); Cadence (ChipStack); Samson (Precognize); Virtualware (Simumatik) | Various | Big companies that bought startups in this field or run asset-investment planning tools | Medium | Acquirers | [Bosch](https://www.bosch-presse.de/pressportal/us/en/press-release-30080.html) |
| NVIDIA (Omniverse, Isaac) | US | Simulation platform under many robot twins (Antioch, Wandelbots, Lightwheel) | Medium | Big company | [NVIDIA](https://blogs.nvidia.com/blog/ai-manufacturing-hannover-messe/) |
| Modelon; Gamma Technologies; Fraunhofer IESE; deepsense.ai; Liquid Instruments | Various | Proof points, not startups: agents that turn a PDF or drawing into a running simulation model; twins from documents; 93% P&ID symbol reading; prompt-to-test-instrument | Medium | Established firms and research | [Modelon](https://www.modelon.com/blog/from-spec-to-simulation-an-ai-agent-builds-a-data-center-cooling-model/) |
| Rockwell; CODESYS; Unitronics | US / Germany / Israel | Control-system makers adding AI agents for PLC programming | Low | Big companies | [ABI Research](https://www.abiresearch.com/blog/software-defined-automation-vendors-leading-industrial-ai) |
| Mind Robotics; Standard Bots; Path Robotics; Foundry Robotics; Eka Robotics; Physical Intelligence; Skild; Figure; Flexiv; Neuromeka; Peer Robotics; Agile Robots | US / China / South Korea / Germany | Robot makers and "robot brain" companies taking most of the money (rounds of $100M–$500M) | Low | Outside our scope; Standard Bots bought READY Robotics' software | [TechCrunch](https://techcrunch.com/2026/03/11/rivian-mind-robotics-series-a-500m-fund-raise-industrial-ai-powered-robots/) |
| Gastops; Cassia Networks; Elisa IndustrIQ; C3 AI; Kinetic Vision; Surplex; TRUMPF; Munich Re; Commerzbank | Various | Not startups: older vendors, a consulting firm, a used-machine auction house, and firms that tried pay-per-use machine financing | Low | Context only | [Investment Week](https://www.investmentweek.com/p/650e645c-b417-459f-bdd8-05bd340b9812/) |
| Bild AI; 9 Mothers; Loopr AI; Unlearn; Magentic; Forgepoint; C-Infinity; Freeform; Dodge AI | Various | Checked and found outside our scope (construction estimating, counter-drone, visual inspection, clinical twins, procurement, back office, metal printing, software maintenance) | Low | Out of scope | [tech.eu](https://tech.eu/2026/09/17/magentic-raises-18m-to-automate-industrial-operations-with-ai-agents/) |
| Haystack Ag; LiftLabs; Mito Robotics; Nexterity; p!ng; Redefine Surgery; ReviMo; Revolute Robotics; Tatum Robotics; Variable Machines; RISE Robotics; Dyna Robotics; Anyscale; Pacific Machines; Valgo; WIM Robotics; Duatic; Frickly Systems; HTMS; Security Robotics; Waveye; CELUS; COMPREDICT; Flexion Robotics; mimic robotics; Devol Robots; Inception Robotics; Broz; Octavian Robotics; Khameleon; EDAG; Fogsphere; Gessmann; ReSim; Applied Intuition; Null Labs; Shepherd Robotics; SST Wireless | Various | Names seen on accelerator, investor and event lists beside the companies above; not in our field or not investigated | Low | Name only | [MassRobotics](https://www.massrobotics.org/massrobotics-accelerator-directory/) |

### 6.8 UNVERIFIED leads (could not be confirmed; do not treat as facts)

153 names. These came from the research brief, a researcher's memory, or a search snippet. No page was opened that confirms what they do. They may well exist.

| Area | Names (unverified) | Why unverified |
|---|---|---|
| Predictive maintenance | Praemo | Recalled by a researcher; company site unreachable |
| Robot software | Apera AI; CapSen; Roboception; Wiest AG; Teconsult; drag&bot; Synapticon; Movensys; HowToRobot; Sojo Industries; GrayMatter Robotics; Dexterity; Third Wave; RoboTwin; HAL Robotics; Plus One Robotics; igus smart plastics; Acubed; Scout; Hellbender | Leads from the brief; no source retrieved (sites blocked or search limit reached) |
| Simulation and twins | Simerse; Rune (Rune Technologies); Praxis; Zeta; Atomic Industries; Bright Machines; Dream Labs; Isembard | No source found, or seen only as a snippet (Dream Labs: $90M seed; Isembard: $50M Series A; Atomic Industries: site shows only a name) |
| Factory-operations AI | UpKeep; Fiix; Dozuki; Poka; QAD Redzone; Fabriq; Zaptic; Praxie; Thread; Rivet; Crosser; Sentinum; Enertiv; Metron; Energyly; Elementary; Landing AI; Rhize; Mavarick; Lumafield; Bluewhite; Voltaiq; Machinery Partner; Boom & Bucket; gindumac; DataProphet; Aquant; Bruviti; Neuron7; XMPro; Ripik.ai; Maintastic; Datch; Praxis AI; Maive; Seebo | Leads not checked or only thinly checked (search limit, blocked pages); Seebo is said to belong to Augury |
| Hardware engineering agents | Hadrian; Daedalus; Reflow; Generative Engineering; Hanomi; Revel; Quartic; Valispace; Emerald; Orbital; Achira; Aleph; Spectral Labs; Motif; Pillar; Mecha; Nexa; Ubicept; Bedrock Robotics; Tensr; AssembleAI; RL Core Technologies; Matta; Arda; Integuide; VerifAIX; Zenithon; logcat.ai | Leads from the brief with no source found, or seen only as a headline (Arda: reported $160M Series A; Matta: $14M) |
| Germany, Austria, Switzerland | Perfact; Konux; Synaos; Neura Robotics; Aivy; Tacto; ISG; Nispera; Kinexon; Kontext; Assemblean; Kreatize; Up2parts; Lytra | Regional leads not confirmed (search limit) |
| France and rest of Europe | Cartesiam; Akeoplus; Spare Parts 3D; Transition Technologies PSC; AIUT; ReliaSol; NEM Solutions; Zerynth | Not confirmed; ReliaSol's web address now shows unrelated content (possibly closed) |
| Israel and India | Vanti; Altizon; Flutura; Asimov Robotics | Not confirmed; Vanti's web address is for sale (possibly closed) |
| China | 因联科技; 博华科技; 昆仑数据; 硕橙科技; 创新奇智; 全应科技; 天准; 灵猴; 镁伽; 松应科技; 节卡; 珞石; 安脉盛; 工奇数智 | Names recalled or seen in a search summary; Chinese sites were blocked |
| Japan | Preferred Networks; Musashi AI; ABEJA; Arent; MODE; Robit; Hmcomm; Melon; SparkPlus | Not confirmed (search limit, sites not reachable) |
| South Korea | AIMS; Suresoft; Ziovision; Moviclab; Wizcore; AIBiz; Vivity AI; MyMeta; Industrial AI (인더스트리얼AI) | Not confirmed (database pages blocked) |
| Taiwan and Singapore | Aidentyx; Synergies | Not confirmed |
