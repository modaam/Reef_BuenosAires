# Onyx is not our main rival. Robot makers are.

*Status: December 2026. Labels used below: **[C]** = confirmed on a primary source. **[R]** = reported by a database or search snippet, not verified. **[I]** = our own inference. "Not found" means not found in this research. It does not mean "does not exist".*

## Bottom line

- **Onyx overlaps very little with us.** It is a tool for engineers who *design* hardware in a lab. Nothing in its public material is about machines already running in a factory. [C for the facts, I for the conclusion]
- **Onyx changed its product around August 2026.** The "digital twin" pitched in May (Onyx Engine) is archived. It now sells AI agents that run hardware tests on their own (Onyx Agent / Platform). [C]
- **Onyx is very early.** About 5 people, a small undisclosed seed round, no named customers, no public prices. [C / R]
- **Our real rivals on the factory floor are the robot makers' own health tools** (FANUC, ABB, KUKA, Yaskawa, Mitsubishi). Each one works only on its own brand.
- **No single product found does all five of our features.** Each feature exists somewhere, but weaker, single-brand, or sold to a different buyer.
- **The real gap:** one brand-neutral twin, with no extra sensors, that explains a problem in physical terms and turns it into a money decision.
- **Biggest risks:** getting data out of robot controllers, proving our predictions are right, and false alarms.

## Onyx in depth

### Who they are

| Fact | Status |
|---|---|
| Onyx Robotics Inc., Boston / Cambridge. Founder and CEO: Ted Lutkus. Site: [onyxresearch.ai](https://www.onyxresearch.ai/) | [C] |
| About 5 employees on [LinkedIn](https://www.linkedin.com/company/onyx-robotics) | [C] |
| Is this the company from the May 2026 Plug and Play pitch? | [I] About 90% sure. No page shows the pitch or the exact tagline. |
| Seed round dated 1 March 2026, amount not public. Investors: Sancus Ventures, MassRobotics. Plug and Play named as a funder. | [R] ([PitchBook](https://pitchbook.com/profiles/company/588899-98), [Crunchbase](https://www.crunchbase.com/organization/onyxengine-inc)). Sancus lists Onyx in its [portfolio](https://www.sancus.vc/portfolio) [C]. |
| Resident at The Engine (MIT-linked incubator). "SOC 2 Type II" security badge on the site. | [C] as stated by [Onyx](https://www.onyxresearch.ai/company) |

Do not confuse it with onyx.app (enterprise search, San Francisco). That is a different company.

### What they build and how it works

- **Old product: Onyx Engine (January 2025 to mid-2026).** [C] You upload sensor logs from a machine (position, speed, control signal). Their cloud trains a neural network that copies how the machine moves. You download it and use it as a simulator to design controllers. This was the "digital twin". The [code](https://github.com/onyx-robotics/onyx-engine) was archived on 2 August 2026.
- **New product: Onyx Agent (free, open source) plus Platform (hosted, paid).** [C] Coding agents (Claude Code or Codex) work in a loop: propose an idea, change the code, run the test on a real lab test bench or in simulation, read the score, repeat. All results go into a shared record so agents do not repeat tests. "Research agents" means exactly this. ([GitHub](https://github.com/onyx-robotics/onyx-agent))
- **What the customer must bring.** [C] Their own code, their own test bench, a script that runs the test, and their own AI subscription.
- **What is never an input in their public material.** Datasheets, drawings, CAD files, or data from factory controllers. [C]

### How far along they are

- One public demo: 120 agents ran 1,200 experiments in 1.5 hours to find a physics model for one robot actuator. This is a company claim, not independently checked. ([LinkedIn](https://www.linkedin.com/company/onyx-robotics))
- The agent code has about 100 GitHub stars and was last updated on 30 November 2026. [C]
- No named customers, case studies, prices, papers or patents were found.
- All public examples are lab-scale: one motor, one battery, one actuator.

### How much they overlap with us

| Our feature | Onyx |
|---|---|
| (a) Virtual testing | Partial. They test control code for R&D, on a lab bench or in simulation. No 3D simulator of installed machines. |
| (b) Health and a moving maintenance date | None found |
| (c) Spotting inefficiency | None found |
| (d) Calibration tracking | Pitch wording only ("tuning, calibration"). No tracking product found. |
| (e) Repair vs replace | None found |
| Twin built from documents | No. Their twin came from sensor logs only. |

A move by Onyx into maintenance looks unlikely soon [I]: tiny team, a developer-tools investor, and an R&D roadmap. We cannot see private pilots.

### What we can learn from them

- **Fit the twin to each machine with live data.** Their old product did this for motor and actuator motion. Documents alone will not be enough.
- **Free open-source tool plus paid platform gets attention fast.** About 100 stars in four months.
- **A twin alone is hard to sell.** [I] They dropped the stand-alone twin within months of pitching it. Sell the decision the twin enables.
- **Their agent loop (try, measure, keep the best) is reusable.** We could use the same idea to fit our twin to machine data automatically.
- **Their weak points are our openings.** They need skilled engineers and a test bench, have no machine-maker knowledge built in, and offer nothing for maintenance teams.

## The other competitors

### By group: how each one does it

| Group (examples) | How they do it | What they lack versus us |
|---|---|---|
| **Robot makers' health tools**: [FANUC ZDT](https://www.fanucamerica.com/products/robots/zdt-zero-down-time), [ABB](https://www.abb.com/global/en/areas/robotics/services/data-driven-services/condition-based-maintenance), [KUKA iiQoT](https://www.kuka.com/iiqot), [Yaskawa](https://www.yaskawa-global.com/product/i3-mechatronics/failure_prediction), [Mitsubishi](https://www.mitsubishielectric.com/fa/products/rbt/robot/pmerit/msp/prevention.html), [Kawasaki](https://kawasakirobotics.com/?p=5841) | Read data already in the robot controller (motor torque and current, alarms, usage counters). No extra sensors. Watch gearbox wear trends and send alerts or reports. | Own brand only. No calibration tracking. No money decision. No public prices. |
| **Drive makers**: [Siemens Drivetrain Analyzer](https://www.siemens.com/en-us/products/digital-drivetrain/analyzer-edge/), [Mitsubishi MR-J5](https://us.mitsubishielectric.com/fa/en/products/drv/servo/pmerit/mr-j5/amp/maintenance), [Beckhoff](https://beckhoff.com/b-ssd); [one-click servo tuning](https://machinedesign.com/automation-iiot/article/55328343/physical-ai-in-motion-how-machine-learning-drives-next-gen-industrial-automation) from Panasonic, FANUC, Beckhoff | The drive acts as the sensor for one axis (friction, vibration, torque). Tuning is done once at start-up. | Own brand, one axis at a time. Mitsubishi's gear check does not run during normal production. |
| **Independent predictive maintenance**: [Tractian](https://tractian.com/en/blog/tractian-raises-series-d-to-scale-physical-ai) ($1.4B value, over $100M yearly revenue), [Augury](https://www.businesswire.com/news/home/20250219700559/en/Augury-Announces-$75-Million-of-Funding-and-Maintains-$1B-Valuation-as-it-Accelerates-Leadership-in-Industrial-AI-Solutions), [Guidewheel](https://www.guidewheel.com/pricing), [Siemens Senseye](https://www.siemens.com/en-us/industries/automotive/industrial-robots-predictive-maintenance) | Stick-on vibration and temperature sensors on steadily turning machines (pumps, fans, motors). Senseye is different: it uses data the plant already has, works across brands, and has a robot torque example. | No robot or servo-axis product found (except Senseye). No physics model, calibration or money view. |
| **Calibration tools**: [Dynalog AutoCal](https://www.automate.org/products/dynalog-inc/autocal), [Cognibotics](https://universal-robots.com/plus/products/cognibotics-ab/cognibotics-cobot-calibration), [RoboDK](https://robodk.com/doc/en/Robot-Calibration-LaserTracker.html) | AutoCal: the robot runs a quick accuracy check between cycles and corrects itself. Others: a one-time job with a laser tracker or a clamp fixture. | Calibration is an event (after a crash or repair), not tracked over time. No link to wear. |
| **Robot simulators**: [FANUC ROBOGUIDE](https://fanuc.co.jp/en/product/catalog/pdf/robot/ROBOGUIDE%28E%29-13.pdf), [Yaskawa MotoSim](https://yaskawaindia.in/admin/uploads/products/MotoSim-EG-VRC-1.pdf), ABB RobotStudio, Siemens Process Simulate, RoboDK, [NVIDIA Isaac / Omniverse](https://nvidianews.nvidia.com/news/nvidia-and-global-robotics-leaders-take-physical-ai-to-the-real-world) | Program and test robots before start-up. ROBOGUIDE and MotoSim also estimate gearbox life and load for one program from simulated torque. | No wear or heat over months. Own brand. Buyer is the robot programmer, not maintenance. |
| **Factory digital twins**: [Siemens Digital Twin Composer](https://news.siemens.com/en-us/digital-twin-composer-ces-2026/), NVIDIA Omniverse, Rockwell Emulate3D | 3D factory models for layout and planning, with live data shown on top. | No physics at part level. Most results are vendor forecasts. |
| **Expert-built physics twins**: [Ansys Twin Builder](https://www.ansys.com/products/systems/ansys-twin-builder), [Siemens Simcenter](https://resources.sw.siemens.com/en-US/fact-sheet-simcenter-executable-digital-twin), [JuliaHub Dyad](https://juliahub.com/blog/juliahub-raises-65m-series-b-launches-dyad-3.0) ($65M round) | Physics model plus sensor data, running beside the machine. Closest to us in technology. | Hand-built by experts for each asset. Not built from datasheets. Not robot-specific. |
| **Physics-AI startups**: [PhysicsX](https://physicsx.ai/newsroom/physicsx-announces-300m-series-c-to-accelerate-physics-ai-for-industrial-engineering) ($2.4B value), [Vinci](https://www.adventinternational.com/vinci-raises-250m-series-b-at-1-5b-valuation/), [Neural Concept](https://tech.eu/2025/12/18/neural-concept-raises-100m-to-scale-ai-native-engineering/) | Neural networks trained on simulation results and CAD, so a design check takes seconds, not hours. | Sold to design teams. Not for running machines. (PhysicsX says it also reaches "twins in operation"; no example given.) |
| **Hardware test-data and agent platforms**: [Nominal](https://siliconangle.com/2026/11/09/ai-powered-hardware-testing-and-engineering-startup-nominal-r) ($3B value), [Sift](https://siftstack.com/mission-critical/we-raised-42m-to-replace-the-legacy-tooling-hardware-engineers-still-depend-on), [Flow Engineering](https://techcrunch.com/2026/09/30/valor-atreides-and-sequoia-back-ai-startup-flow-engineering-at-750m-valuation/), [Synera](https://thenextweb.com/news/synera-40m-series-b-agentic-ai-engineering), [Neuron Industries](https://drivesncontrols.com/us-start-up-raises-10m-to-give-industrial-controls-a-fundamental-rethink/) | Store and analyse test data, or let agents do engineering chores. Same family as Onyx. | No model of one specific machine. Customers are aerospace and defence R&D. |
| **Twin building from documents**: [Doc2DT](https://techxplore.com/news/2026-12-doc2dt-ai-robot-digital-twins.html) (university research, December 2026), [datasheet research](https://arxiv.org/abs/2403.17209v4), [NVIDIA agents](https://blogs.nvidia.com/blog/developers-simulation-frontier-ai-agents/), [MetAI](https://techcrunch.com/2025/01/14/nvidia-backs-metai-a-taiwanese-startup-that-creates-ai-powered-digital-twins/) | Doc2DT reads 2D drawings and manuals and builds a moving robot model. Tested on Yaskawa, ABB, FANUC and Stäubli. Others turn CAD into 3D scenes. | Geometry and joints only. No wear, heat or energy. No accuracy numbers. No commercial product found. |
| **Repair-vs-replace tools**: [IBM Maximo AIP](https://www.ibm.com/products/maximo/asset-investment-planning), [IFS Copperleaf](https://www.ifs.com/copperleaf) | Plan where to spend money across thousands of assets, mostly for utilities. | No robot data. No single-machine answer found. |
| **Nearby startups**: [Parallax Worlds](https://pear.vc/parallax-worlds-seed-round/) ($4.9M), [Cyberwave](https://tech.eu/2025/10/08/cyberwave-raises-eur7m-to-make-the-physical-world-programmable/) (€7M), [Nabtesco gear twin](https://www.nabtesco.de/en/service/faq/technologies/digitalization) | Parallax: auto-built site twins to stress-test robots before deployment. Nabtesco (gearbox maker): estimates gearbox condition and remaining life from speed and torque. | Parallax: before deployment only. Nabtesco: own gears only, sold to robot makers. |

### By feature: who is closest

| Our feature | Closest today | What is still open |
|---|---|---|
| (a) Virtual testing in our 3D simulator | ROBOGUIDE and MotoSim life estimates; Parallax Worlds | Many "what if" cases over months, any brand |
| (b) Health and a moving maintenance date | Robot makers' tools. Mitsubishi shows time left per axis from real moves, but [says itself](https://www.mitsubishielectric.com/fa/products/rbt/robot/pmerit/msp/prevention.html) the values are only a guide. | One view across brands and servo machines |
| (c) Inefficiency (energy, heat, tuning) | [ABB energy service](https://www.abb.com/global/en/areas/robotics/services/data-driven-services/energy-efficient-service) (consulting); KUKA paid energy module | Nobody found links rising energy on the same task to wear or bad tuning |
| (d) Calibration tracking | Dynalog AutoCal; Cognibotics | Continuous drift tracking, with re-calibration triggered by wear |
| (e) Repair vs replace in money | IBM Maximo AIP, Copperleaf (portfolio level); simple calculators from KUKA and ABB | A per-machine answer fed by live condition data |
| Twin from documents | Doc2DT (research) | Physics (friction, heat, wear), not only geometry |

## What this means for us

### Where the real gap is

- **Mixed-brand plants and non-robot servo machines.** Robot makers stop at their own brand. Sensor companies do not cover robots. FANUC reports [35,000+ connected robots](https://www.fanucamerica.com/docs/default-source/robotics-files/fanuc-zero-down-time-brochure.pdf) (vendor figure); the world has over [5 million](https://ifr.org/ifr-press-releases/news/five-million-robots-now-operate-in-factories-globally/27154).
- **Telling "the program changed" from "the machine changed".** [I] A model of expected torque and energy for the exact move is what cuts false alarms.
- **Linking wear, accuracy, energy and money in one place.** Today these are four separate products for four separate buyers.
- **Lab research supports the method.** Gearbox faults can be seen from motor current alone ([one study: 96.7%](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7730984/)). But this is lab data, not factory data.

### Where we should NOT compete

- **3D viewers and physics engines.** Free building blocks exist. The value is the health layer on top. [I]
- **Factory-scale 3D twins** (Siemens, NVIDIA) and **design-stage physics AI** (PhysicsX, Vinci).
- **Lab test agents and test-data platforms** (Onyx, Nominal).
- **Stick-on sensors for pumps and fans** (Tractian, Augury).
- **Servo tuning alone.** It comes free inside the drive.
- **Promising an exact failure date.** The science is weak. Offer rankings and comparisons instead. [I]

### Biggest risks

- **Data access.** Getting fast torque data out of each brand's controller may need licences, add-on options and IT approval. Not measured in this research.
- **Robot makers own the data and the failure history.** All four big ones are moving onto NVIDIA Omniverse and could add health features.
- **Documents do not contain everything.** Friction, heat and wear values are rarely in datasheets. NVIDIA's own demo says its auto-built robot model was [not calibrated](https://blogs.nvidia.com/blog/developers-simulation-frontier-ai-agents/) against the real robot.
- **False alarms destroy trust.** This is the top buyer complaint ([McKinsey](https://www.mckinsey.com/capabilities/operations/our-insights/prediction-at-scale-how-industry-can-get-more-value-out-of-maintenance)).
- **Proof is hard.** Real failures are rare, so checking our predictions takes time.
- **Step one is no longer unique.** Doc2DT shows twin-from-documents is now public research.
- **Neighbours can move in.** Nominal and PhysicsX state plans to reach operations. Senseye already has a robot example.
- **The "predictive maintenance" label is out of favour with investors.** One tracker reports a [92% funding drop](https://tracxn.com/d/trending-business-models/startups-in-predictive-maintenance-in-manufacturing/__NwYSeBjK8oTIDxvqKMCOwGoqRwDWSSZUoy5NB_Nlz6Y) in 2026 (partial-year data) [R].

### What to verify next

1. **Onyx identity and pitch.** Ask Plug and Play or Ted Lutkus directly. Listen to the [podcast](https://www.iheart.com/podcast/1333-the-foundry-alley-335821792/) product walkthrough. Open a Platform account to see what is really there.
2. **Controller data access.** For FANUC, ABB, KUKA and Yaskawa: which signals, how fast, which licence, what cost.
3. **Read the full Doc2DT paper** and test the idea on our own documents.
4. **Talk to about 10 maintenance managers in mixed-brand plants.** Do they use ZDT or iiQoT? What do they pay? What annoys them? No first-hand user complaints were found.
5. **Check Tractian's blog on robotic-arm and calibration monitoring.** Is it a product or only an article? ([link](https://tractian.com/en/blog/robotic-arm-monitoring-for-automated-manufacturing-cells))
6. **Fill the blind spots.** Stäubli, Nachi, Epson, Denso; Bosch Rexroth, B&R, Omron; FANUC and Hexagon calibration products; Chinese, Japanese and Korean startups; stealth startups (funding databases were blocked).
7. **Find real repair costs.** The cost of a gearbox replacement (parts plus hours) was not found. The money feature needs it.

## Sources

Most links are placed next to the claims above. Key ones:

- **Onyx:** [website](https://www.onyxresearch.ai/) · [company page](https://www.onyxresearch.ai/company) · [LinkedIn](https://www.linkedin.com/company/onyx-robotics) · [Onyx Agent code](https://github.com/onyx-robotics/onyx-agent) · [Onyx Engine code (archived)](https://github.com/onyx-robotics/onyx-engine) · [directory listing](https://robotsinc.com/listings/onyx-robotics-ai-powered-tooling-for-robotics-controls-physics-simulation/) · [PitchBook](https://pitchbook.com/profiles/company/588899-98) · [Crunchbase](https://www.crunchbase.com/organization/onyxengine-inc) · [Sancus portfolio](https://www.sancus.vc/portfolio) · [podcast](https://www.iheart.com/podcast/1333-the-foundry-alley-335821792/)
- **Robot and drive makers:** [FANUC ZDT](https://www.fanucamerica.com/products/robots/zdt-zero-down-time) · [ABB condition-based maintenance](https://www.abb.com/global/en/areas/robotics/services/data-driven-services/condition-based-maintenance) · [KUKA iiQoT](https://www.kuka.com/iiqot) · [Mitsubishi MELFA Smart Plus](https://www.mitsubishielectric.com/fa/products/rbt/robot/pmerit/msp/prevention.html) · [Siemens Senseye for robots](https://www.siemens.com/en-us/industries/automotive/industrial-robots-predictive-maintenance) · [servo tuning overview](https://machinedesign.com/automation-iiot/article/55328343/physical-ai-in-motion-how-machine-learning-drives-next-gen-industrial-automation)
- **Predictive maintenance and calibration:** [Tractian](https://tractian.com/en/blog/tractian-raises-series-d-to-scale-physical-ai) · [Dynalog AutoCal](https://www.automate.org/products/dynalog-inc/autocal) · [Cognibotics](https://universal-robots.com/plus/products/cognibotics-ab/cognibotics-cobot-calibration) · [Nabtesco](https://www.nabtesco.de/en/service/faq/technologies/digitalization)
- **Physics AI, agents, twins:** [PhysicsX](https://physicsx.ai/newsroom/physicsx-announces-300m-series-c-to-accelerate-physics-ai-for-industrial-engineering) · [JuliaHub Dyad](https://juliahub.com/blog/juliahub-raises-65m-series-b-launches-dyad-3.0) · [Nominal](https://siliconangle.com/2026/11/09/ai-powered-hardware-testing-and-engineering-startup-nominal-r) · [Doc2DT](https://techxplore.com/news/2026-12-doc2dt-ai-robot-digital-twins.html) · [NVIDIA agents demo](https://blogs.nvidia.com/blog/developers-simulation-frontier-ai-agents/) · [Parallax Worlds](https://pear.vc/parallax-worlds-seed-round/)
- **Money and market:** [IBM Maximo AIP](https://www.ibm.com/products/maximo/asset-investment-planning) · [IFS Copperleaf](https://www.ifs.com/copperleaf) · [IFR robot count](https://ifr.org/ifr-press-releases/news/five-million-robots-now-operate-in-factories-globally/27154) · [McKinsey on false alarms](https://www.mckinsey.com/capabilities/operations/our-insights/prediction-at-scale-how-industry-can-get-more-value-out-of-maintenance)
