# Robot simulation software and factory digital-twin platforms, and their use for machines already in production (state: December 2026)

Research date: 11 Dec 2026. Vendor-reported numbers are marked "vendor claim". Items older than 2025 are flagged "(older)". Where a search summary was the only evidence and the page itself was not opened, the item is marked "(search snippet)". Anything not backed by a URL is placed under Inferences or Gaps.

---

## 1. Robot simulation / offline programming tools: purpose, fidelity, price, users

### Takeaway
Every mainstream robot simulator is built for one of four jobs: design/layout, offline programming (OLP), virtual commissioning (testing PLC/robot code before start-up), or AI training. Their physics stops at motion, reach, collisions, cycle time and (in a few OEM tools) torque-derived energy/duty/reducer-life estimates; none of them simulates motor heating, gearbox wear or cost over months as a first-class feature, and prices range from free (open-source, OEM "basic" tiers) to roughly EUR 4k (RoboDK) to roughly USD 4.5k-9k per seat/GPU per year (Omniverse, DELMIA) with the Siemens/Rockwell/virtual-commissioning class sold by quote only.

### Cited Findings

**NVIDIA Isaac Sim / Omniverse / "Mega" blueprint (AI training + factory-scale simulation)**
- Mega is an Omniverse Blueprint for developing and testing robot fleets in a digital twin before deployment; in Oct 2025 it was expanded with libraries for factory-scale twins, Siemens was first to support it and FANUC and Foxconn Fii first to connect robot models — [NVIDIA newsroom](https://nvidianews.nvidia.com/news/nvidia-us-manufacturing-robotics-physical-ai), [NVIDIA blog](https://blogs.nvidia.com/blog/mega-omniverse-blueprint)
- At GTC on 16 Mar 2026 NVIDIA said FANUC, ABB Robotics, Yaskawa and KUKA (combined installed base "exceeding 2 million robots") are integrating Omniverse libraries and Isaac simulation frameworks into their virtual commissioning solutions and Jetson modules into controllers; the release says nothing about wear, health or maintenance — [NVIDIA newsroom](https://nvidianews.nvidia.com/news/nvidia-and-global-robotics-leaders-take-physical-ai-to-the-real-world)
- GTC 2026 also brought Newton 1.0 GA (GPU physics engine by NVIDIA, Google DeepMind and Disney Research, Linux Foundation, Apache-2.0), the Omniverse DSX blueprint (AI-factory twin) and a Physical AI Data Factory blueprint — [Hugging Face/NVIDIA overview](https://huggingface.co/blog/nvidia/state-of-simulation-for-physical-ai), [NVIDIA blog](https://blogs.nvidia.com/blog/gtc-2026-virtual-worlds-physical-ai/)
- Fidelity: Isaac Lab actuator models are ideal PD ("implicit"), explicit models that clip effort to motor limits, a DC-motor model with velocity-based saturation, and learned MLP/LSTM actuator nets; friction is static/dynamic/viscous per joint. No motor heating or thermal derating appears in the actuator docs — [Isaac Lab actuator docs](https://isaac-sim.github.io/IsaacLab/main/source/api/lab/isaaclab.actuators.html)
- Price: Omniverse Enterprise is licensed per GPU; a developer-forum post cites USD 4,500 per GPU per year, UK reseller Scan lists GBP 4,809.49 per GPU-year, and a 2026 reseller list quotes EUR 5,800 per GPU-year for the combined AI Enterprise + Omniverse subscription (none is an official list price) — [NVIDIA forum](https://forums.developer.nvidia.com/t/updated-pricing-plans-for-omniverse-enterprise/282857), [Scan](https://www.scan.co.uk/products/nvidia-omniverse-enterprise-subscription-per-gpu-1-year), [pi3g](https://pi3g.com/nvidia-ai-enterprise-subscription-cost-in-2026/)

**Siemens Process Simulate / Tecnomatix (OLP + virtual commissioning, automotive body shops)**
- Process Simulate plugs in each robot vendor's RCS (Realistic Controller Simulation) module, a vendor black box that computes the real controller's trajectory; without RCS the built-in motion planner gives cycle times that are "likely not accurate" — [Siemens support](https://support.sw.siemens.com/en-US/okba/PL7008948/RCS-vs-OLP/index.html), [Univ. Modena paper](https://iris.unimore.it/bitstream/11380/1193865/1/RCIM_final.pdf)
- It can read energy values from an RCS module, but at the time of the Siemens blog this worked only for KUKA KRC 8.3, and "accuracy of energy values depends on the RCS module implementation done by the robot vendors" (older, vendor blog) — [Siemens Tecnomatix blog](https://blogs.sw.siemens.com/tecnomatix/production-simulation-and-energy-efficiency-in-the-automotive-industry/)
- RRS-based simulation was reported to predict cycle time to within about 3% (2006, older) — [Industrial Robot journal](https://www.emerald.com/insight/content/doi/10.1108/ir.2006.04933aab.001/full/html)
- Price: not published; quote only (no price found on Siemens pages) — [Siemens product page](https://www.siemens.com/en-gb/products/tecnomatix/offerings/process-simulate-x-standard/)

**Dassault DELMIA / 3DEXPERIENCE Robotics (OLP + "virtual twin" of work cells)**
- Offline robot programming, layout and workcell simulation; library of 2,000+ robot models from 25 vendors; Dassault's web store lists a DELMIA robotics/manufacturing-engineering role at USD 8,675 per user per year (about EUR 6,943 on the Italian store); vendor claims up to 80% less programming time — [3DS store](https://www.3ds.com/store/plm-express-manufacturing-engineering.md), [DELMIA Robotics](https://www.3ds.com/products/delmia/robotics)

**Visual Components (owned by KUKA) and KUKA.Sim / iiQWorks.Sim**
- KUKA acquired Visual Components in Dec 2017; version 5.0 (Mar 2026) is positioned as one environment for factory layout, process simulation, robot OLP and virtual commissioning, hardware-neutral, with 1,200+ robot models from 30+ brands — [KUKA news](https://www.kuka.com/pl-pl/firma/prasa/news/2026/03/visual-components-5_0), [Wikipedia](https://en.wikipedia.org/wiki/Visual_Components)
- KUKA.Sim (now iiQWorks.Sim) is built on the same platform; there is a free "Basic" tier, paid add-ons (Modeling, Connectivity, ArcWelding) are 1-year floating licenses; no list price is published (unofficial pages quote about USD 2,000) — [KUKA.Sim](https://www.kuka.com/kuka-sim), [G2](https://www.g2.com/products/kuka-sim/pricing)
- KUKA states its simulation tools can predict energy consumption before field use — [KUKA efficiency page](https://www.kuka.com/en-de/company/sustainability/efficiency-in-automation)
- Visual Components pricing is not published — [G2](https://www.g2.com/products/visual-components/pricing)

**RoboDK (brand-neutral OLP, cheapest commercial option)**
- Professional permanent license EUR 3,995 (+ EUR 1,500/yr maintenance after year one); Robot Calibration EUR 17,995; Educational EUR 145/yr; free 30-day trial; "RoboDK for Web" runs in the browser but RoboDK recommends the desktop app for industrial-scale work — [RoboDK pricing](https://robodk.com/pricing), [RoboDK for Web docs](https://robodk.com/doc/en/Basic-Guide-RoboDK-Web.html)

**ABB RobotStudio**
- Runs ABB's real controller software virtually; Signal Analyzer exposes "Total Motor Power/Energy" (motor energy only; the controller cabinet is excluded) — [ABB community](https://tech-community.robotics.abb.com/t/how-can-i-measure-the-amount-of-energy-consumed-by-the-robot-in-kwh/7541)
- Licenses are cloud-based floating or node-locked for 3 months to 5 years; an ABB page shows RobotStudio Desktop "from USD 3,400"; forum users mention about USD 1,000-1,500/yr for premium — [ABB license page](https://www.abb.com/global/en/areas/robotics/products/software/robotstudio-suite/robotstudio-license), [ABB RobotStudio Desktop](https://new.abb.com/products/robotics/robotstudio/robotstudio-desktop)

**FANUC ROBOGUIDE**
- Offline simulator with a virtual FANUC controller; optional functions estimate duty, reducer (gearbox) life and power consumption from simulated motor torque (details in section 2) — [FANUC ROBOGUIDE catalog](https://fanuc.co.jp/en/product/catalog/pdf/robot/ROBOGUIDE(E)-13.pdf)
- Price is not published; one third-party blog cites roughly USD 5,000-6,000 per seat per year (unverified); a 30-day trial exists — [third-party blog](https://industrialmonitordirect.com/blogs/knowledgebase/fanuc-roboguide-pricing-and-free-trial-download-guide)

**Yaskawa MotoSim EG-VRC**
- Feature list includes cable simulation, motor load factor estimation and life estimation; Yaskawa says users can "look at the duty cycle of the robot, so the life of the motors and reducers can be monitored" — [Yaskawa datasheet](https://yaskawaindia.in/admin/uploads/products/MotoSim-EG-VRC-1.pdf), [Yaskawa blog](https://www.motoman.com/About/Blog/The-Ins-and-Outs-of-MotoSim-EG-VRC)

**Rockwell Emulate3D, machineering iPhysics, ISG-virtuos (virtual commissioning of machines/lines against PLCs)**
- Emulate3D connects simulated equipment to real or emulated controllers to test logic before installation; in Nov 2026 Rockwell integrated Omniverse/OpenUSD/RTX to scale it from single machines to whole factories ("Emulate3D Factory Test") — [Rockwell press release](https://www.rockwellautomation.com/en-au/company/news/press-releases/Rockwell-Automation-Integrates-NVIDIA-Omniverse-into-Emulate3D-to-Advance-Industrial-Simulation-and-AI-Powered-Factory-Design.html), [NVIDIA case study](https://www.nvidia.com/en-us/case-studies/rockwell-automation/)
- iPhysics is a real-time physics-based 3D simulation for virtual commissioning of mechatronic machines and testing PLC programs — [SPS exhibitor listing](https://sps.mesago.com/nuernberg/en/exhibitor-search.detail.html/machineering-gmbh--co-kg/mf_6_0012357109_5259377_10000128202601.html)
- ISG-virtuos runs deterministic real-time simulation at 1 ms cycles against real controllers over fieldbus (hardware-in-the-loop), also used after commissioning for training and maintenance — [Computer&Automation](https://www.computer-automation.de/industrial-software/real-time-simulation-of-plants-and-factories-337899.htm)
- No list prices are published for any of the three — [DirectIndustry listing](https://directindustry.com/prod/emulate3d/product-70115-2247107.html)

**Open-source / research physics engines (AI training, research)**
- MuJoCo: Apache-2.0, differentiable, GPU-capable, simulates dynamics only; Genesis: batched RL simulation with six unified solvers (rigid, FEM, MPM, SPH, PBD, fluid); Drake is developed by Toyota Research Institute, which is partnering on Newton's contact modelling — [Hugging Face/NVIDIA overview](https://huggingface.co/blog/nvidia/state-of-simulation-for-physical-ai), [comparison matrix](https://jslee02.github.io/awesome-robotics-libraries/COMPARISONS.html)
- Gazebo is open source under Apache 2.0; Webots is free (paid support from CHF 500/yr); CoppeliaSim Edu is free for education only and commercial Pro licences are paid (third-party listing: from about USD 2,380/yr) — [robotics simulator list](https://wikiwand.com/en/Robotics_simulator), [simulation guide](https://cybernachos.github.io/robotics-overview/simulation-platforms-guide), [CoppeliaSim licensing](https://manual.coppeliarobotics.com/en/licensing.htm), [CoppeliaSim pricing](https://coppeliarobotics.com/pricing)

**Newer software platforms**
- Realtime Robotics Resolver: cloud tool launched at Automate 2025 that automates design, path planning and optimisation of multi-robot workcells; Series B led by Mitsubishi Electric (USD 21.1M first tranche); adoption reported among "top global automakers" (Aug 2026, not confirmed against a primary source) — [BusinessWire launch](https://www.businesswire.com/news/home/20250512747642/en), [BusinessWire Series B](https://www.businesswire.com/news/home/20240528367498/en)
- Intrinsic Flowstate: web-based environment to build and simulate robot applications and move them to production; Intrinsic left Alphabet's "Other Bets" and joined Google in Feb 2026 to work with DeepMind/Gemini; pricing is by developer subscription with top tier "contact account manager" — [TechCrunch](https://techcrunch.com/2026/02/25/alphabet-owned-robotics-software-company-intrinsic-joins-google), [Flowstate docs](https://flowstate.intrinsic.ai/docs/account/developer_subscriptions/)
- Wandelbots NOVA: vendor-agnostic robot operating/programming layer integrated with Isaac Sim; used by Volkswagen Sachsen for virtual planning of a pick-and-place cell; licence required for virtual controllers and real-robot connection; price not public — [NVIDIA case study](https://www.nvidia.com/en-us/case-studies/volkswagen-with-wandelbots-nova-and-isaac-sim), [Wandelbots docs](https://docs.wandelbots.io/25.4/setup), [G2](https://www.g2.com/products/wandelbots/pricing)
- Duality AI Falcon: digital-twin simulator for synthetic data and testing AI/robot perception; customers cited include DARPA, Honeywell, P&G, NASA JPL, US Army; funding roughly USD 15-16M (sources conflict) — [SiliconANGLE (2023, older)](https://siliconangle.com/2023/11/09/digital-twin-firm-duality-ai-launches-cloud-based-platform-testing-robots/), [Caplight](https://www.caplight.com/company/duality)

### Inferences
- The tools split cleanly by buyer: OEM tools (RobotStudio, ROBOGUIDE, KUKA.Sim, MotoSim) are bought by integrators and robot programmers; Process Simulate/DELMIA by automotive and aerospace manufacturing-engineering departments; Emulate3D/iPhysics/ISG-virtuos by machine builders and controls engineers; Isaac/MuJoCo/Genesis by AI and robotics R&D teams. None is bought by a maintenance or reliability manager.
- The 2026 trend is consolidation onto OpenUSD/Omniverse (all four big robot OEMs, Siemens, Rockwell, PTC), which standardises geometry and rendering but, on the evidence found, adds no degradation physics.
- For a newcomer, the physics engines (MuJoCo, Newton, Genesis) are free building blocks; the missing layer is validated component models (motor thermal, reducer life, friction vs temperature), not rigid-body dynamics.

### Gaps
- No published prices for Process Simulate, Visual Components, Emulate3D, iPhysics, ISG-virtuos, Flowstate (top tier) or NOVA.
- URSim (Universal Robots' offline controller simulator) and NX MCD were not covered by any retrieved source; from general knowledge URSim is a free download that emulates the UR controller without physics, and NX Mechatronics Concept Designer is Siemens' machine-level virtual commissioning tool, but neither statement is sourced here.
- Could not confirm from a primary source whether Isaac Sim itself remains free/open source in 2026.

---

## 2. Do any tools simulate wear, thermal load, energy or remaining life under a duty cycle?

### Takeaway
Yes, but only narrowly: FANUC ROBOGUIDE and Yaskawa MotoSim estimate reducer life, duty and (FANUC) power from the simulated motor torque of one program, ABB RobotStudio exposes motor energy and has a little-documented gearbox-heat add-in, and KUKA Load checks payload only. These are catalogue-formula (L10 bearing life) calculations for one OEM's robots and one program at a time; independent validation is thin and one study found RobotStudio's energy figure far below the measured wall-plug energy.

### Cited Findings
- FANUC ROBOGUIDE options: "Life estimation" (reducer life from motor torque), "Duty estimation" (robot load so programs can be written with less load) and "Power consumption" estimation, used to optimise a program to cut power and extend reducer life — [FANUC ROBOGUIDE catalog](https://fanuc.co.jp/en/product/catalog/pdf/robot/ROBOGUIDE(E)-13.pdf)
- A third-party write-up says the ROBOGUIDE reducer-wear estimate needs a separate Duty Estimation licence and yields statistical averages that do not capture temperature or lubrication (non-FANUC source, treat with caution) — [third-party blog](https://industrialmonitordirect.com/blogs/knowledgebase/fanuc-roboguide-reducer-wear-simulation-configuration)
- Yaskawa holds US patent 8,731,886 for a simulator that estimates speed-reducer life from the operation program; life is defined as L10 (run time until cumulative failure rate reaches 10%) and scales with a rated/actual speed ratio and a torque ratio raised to a reducer-type-dependent exponent — [Google Patents](https://patents.google.com/patent/US8731886)
- MotoSim EG-VRC lists "motor load factor estimation" and "life estimation"; no energy-consumption function was found in Yaskawa materials — [Yaskawa datasheet](https://yaskawaindia.in/admin/uploads/products/MotoSim-EG-VRC-1.pdf)
- ABB RobotStudio has a "Gearbox Heat" add-in, but the only public trace found is an unanswered 2019 forum question asking how to use it and export its output — [ABB community](https://tech-community.robotics.abb.com/discussion/11368/how-to-use-gearbox-heat-addin-is-it-possible-to-get-data-as-a-list-like-signal-analyser-result)
- RobotStudio energy accuracy: a 2024 DAAAM study on an ABB IRB 1100 (OmniCore) measured wall power with an energy meter and found measured energy up to "almost 1100%" higher than RobotStudio's for a slow single-axis move, explained by a near-constant offset of about 140-180 W that the authors attribute to controller/pendant consumption not being simulated (plus possible friction/mass modelling errors) — [DAAAM 2024 paper](https://www.daaam.info/Downloads/Pdfs/proceedings/proceedings_2024/051.pdf)
- KUKA Load is a web service that checks static and dynamic payload (mass, centre of mass, inertia) against a KUKA robot's limits; it is not a thermal or life simulator — [KUKA Load](https://www.kuka.com/en-de/products/robot-systems/software/cloud-software/kuka-load)
- Harmonic Drive life ratings are based on the wave-generator bearing; L10 is defined at rated torque and 2,000 rpm input (e.g. 7,000 h L10 for CSF, 10,000 h for CSG); a secondary source says life scales with the cube of rated/average torque and inversely with speed (about 8x life at half torque) — [Harmonic Drive basics](https://www.harmonicdrive.net/media/3355/final-vol-1_basics-of-strain-wave-gears_md6698_harmonicdrive_v2.pdf), [humanoid.guide explainer](https://humanoid.guide/?p=18086)
- Nabtesco's RV catalogue contains a "Rated Service Life" section and a selection procedure comparing calculated service life with required life (formula not retrieved) — [Nabtesco RV catalogue](https://en.nabtesco.de/fileadmin/05_downloads/03_kataloge/produktkatalog_rv.pdf)
- Thermal: standard industrial robots have no gearbox temperature sensors; a 2025/2026 Stuttgart paper estimates lubricant temperature of a cycloidal gear with a two-state heat model plus Luenberger/Kalman observer and reaches 1.3 K mean absolute error, but needs a housing temperature sensor — [arXiv 2610.23881](https://arxiv.org/abs/2610.23881)
- An academic energy model for industrial robots includes both mechanical and electrical contributions and treats the OEM RCS module as a black box for trajectories — [Univ. Modena paper](https://iris.unimore.it/bitstream/11380/1193865/1/RCIM_final.pdf)
- Energy simulation for a Franka arm under-predicted measured energy by roughly 4-5% in one reported case (372-378 J simulated vs 392 J measured; percentage is this researcher's arithmetic) — [arXiv 2411.03194](https://arxiv.org/pdf/2411.03194)
- Physics-based twin tooling outside robotics: Siemens Simcenter "executable digital twin" (xDT) turns multiphysics models into reduced-order models that run in real time beside the asset as virtual sensors and for failure prediction (fact sheet includes a robot-arm demo); Ansys Twin Builder builds simulation-based twins with "hybrid analytics" including thermal networks and connects to IIoT platforms — [Siemens xDT fact sheet](https://resources.sw.siemens.com/en-US/fact-sheet-simcenter-executable-digital-twin), [Ansys Twin Builder](https://www.ansys.com/products/systems/ansys-twin-builder)
- MathWorks case: CentraleSupélec built a Simscape Multibody digital twin of a five-joint arm to generate synthetic fault data because real failures are rare; they note field data is noisier than calibration tests — [MathWorks story](https://au.mathworks.com/company/mathworks-stories/predictive-maintenance-reduces-industrial-robot-downtime.html)

### Inferences
- The OEM life estimators are essentially the reducer makers' catalogue L10 formulas driven by simulated torque/speed. They answer "is this program too hard on axis 2?", not "what will this specific machine look like after 8 months at 38 degC with a worn bearing".
- Nobody found offers scenario sweeps (payload x speed x duty x temperature x fault) with fast-forward in time; each OEM tool evaluates one program on one robot model, and only for that OEM's robots.
- Energy prediction is achievable to within a few percent for motor energy when friction and temperature are modelled, but wall-plug energy needs controller/base-load terms that simulators omit (DAAAM result). A startup should model base load explicitly.
- Motor thermal models and reducer life are the parts where a brand-neutral product would need its own validated component library; general simulators do not ship them.

### Gaps
- Official ABB documentation of the Gearbox Heat Prediction add-in (inputs, outputs, supported robots) could not be retrieved; ABB page fetch timed out.
- No independent accuracy study of ROBOGUIDE or MotoSim life estimates versus real reducer failures was found.
- Exact Nabtesco RV life formula and exponent were not retrieved (catalogue section located only).
- KUKA.Sim energy function details and accuracy were not found beyond KUKA's general statement.
- A search summary mentioned a Leibniz University Hannover study validating a temperature-dependent energy model on a KUKA KR 16 ("temperature-dependent friction provides significant improvement of energy modeling accuracy"); the exact source URL was not verified, so it is not listed as a cited finding.

---

## 3. Factory-scale operational digital twins: synced with live data, or planning models? Real results?

### Takeaway
The large "factory twin" programmes (NVIDIA Omniverse customers, Siemens Digital Twin Composer, Rockwell Emulate3D) are overwhelmingly planning, layout, logistics and virtual-commissioning models; the live-data layer is mostly dashboards and context graphs (AVEVA, AWS TwinMaker, Microsoft Fabric) rather than executable physics. Published results are almost all vendor projections (BMW about 30% planning efficiency, Foxconn more than 30% kWh reduction expected, PepsiCo 20% throughput), and the only "health" products running on live robot data at scale are the robot OEMs' own cloud services.

### Cited Findings
- Omniverse factory users named by NVIDIA: BMW, Foxconn, Caterpillar, Lucid, Toyota (via idealworks iw.sim), TSMC, Wistron, Pegatron, Belden, KION, Schaeffler, Accenture, Kenmec — [NVIDIA newsroom](https://nvidianews.nvidia.com/news/nvidia-us-manufacturing-robotics-physical-ai), [NVIDIA blog](https://blogs.nvidia.com/blog/how-digital-twins-scale-industrial-ai)
- BMW: NVIDIA's case study cites projected 30% savings from optimised factory planning (projection, vendor claim); IoT Analytics cites BMW cutting production set-up time from weeks to days while launching 40 new vehicles — [NVIDIA BMW case study](https://www.nvidia.com/en-us/case-studies/bmw-group-develop/), [IoT Analytics](https://iot-analytics.com/why-no-vendor-owns-the-full-digital-twin-tech-stack/)
- Foxconn: expects its Mexico facility twin to cut kWh use by more than 30% annually (forecast); thermal simulation reported 150x faster with PhysicsNeMo surrogate models — [NVIDIA blog](https://blogs.nvidia.com/blog/foxconn-blackwell-omniverse), [NVIDIA customer story](https://www.nvidia.com/en-gb/customer-stories/foxconn-develops-physical-ai-enabled-smart-factories-with-digital-twins/)
- Schaeffler plans to bring at least half of its 100+ plants into Omniverse by 2030 and simulates AGVs, material flow and human-robot collaboration; no measured results published — [Schaeffler](https://schaeffler-tomorrow.com/en/article/a-metaverse-for-the-factory-of-the-future)
- KION/Accenture: physics-accurate warehouse twins used to train and test autonomous forklifts for GXO — [NVIDIA newsroom](https://nvidianews.nvidia.com/news/nvidia-and-global-robotics-leaders-take-physical-ai-to-the-real-world)
- Siemens Digital Twin Composer (launched CES, 6 Jan 2026): merges Siemens 2D/3D twin data with real-time data (MES, QMS, PLC code, IIoT) in an Omniverse-rendered scene; "currently in early access with select customers"; PepsiCo pilot reported up to 90% of issues found before physical changes, 20% throughput increase, 10-15% capex reduction (vendor claims); no price published — [Siemens press release](https://news.siemens.com/en-us/digital-twin-composer-ces-2026)
- Siemens Industrial Copilot for maintenance is built on Senseye Predictive Maintenance (sensor/ML based, on Azure); pilots reportedly cut reactive maintenance time by 25% on average (vendor claim, Mar 2025) — [Siemens press release](https://press.siemens.com/global/en/pressrelease/siemens-expands-industrial-copilot-new-generative-ai-powered-maintenance-offering)
- AVEVA (AVEVA World 2026) pitches a "living digital twin" combining historian/IoT time series with asset structures, 3D engineering models and events via its CONNECT cloud — [ARC Advisory](https://www.arcweb.com/industry-best-practices/aveva-world-2026-digital-twin-perspective-strategy-innovations-market)
- Hexagon Digital Factory starts from laser-scan reality capture (point clouds) for factory planning; its operational twin for process plants integrates operational, engineering and real-time data — [Hexagon](https://hexagon.com/resources/resource-library/hexagon-digital-factory), [Verdantix](https://www.verdantix.com/expertise/reports/hexagon-ppm-elevates-remote-operations-of-industrial-facilities-with-visual-digital-twins)
- AWS IoT TwinMaker: knowledge graph + 3D scene composer (glTF/GLB) with sensor data overlays viewed in Grafana; AWS's own guide shows no end-of-support notice, while a reseller page says it no longer accepts new customers (conflict, unresolved) — [AWS docs](https://docs.aws.amazon.com/iot-twinmaker/latest/guide/what-is-twinmaker.html); contradicted by [innFactory](https://innfactory.de/en/cloud/aws/products/iot-twinmaker/)
- Microsoft: "digital twin builder" in Fabric Real-Time Intelligence is a low-code ontology/data-modelling tool, still labelled preview in the docs found, and distinct from Azure Digital Twins — [Microsoft Learn](https://learn.microsoft.com/en-us/fabric/real-time-intelligence/digital-twin-builder/overview)
- PTC sold ThingWorx (IoT) and Kepware (connectivity) to TPG; announced 5 Nov 2025, completed by Mar 2026, reported value up to USD 725M — [PTC](https://www.ptc.com/en/about/tpg-to-acquire-ptcs-industrial-connectivity-and-iot-businesses), [ARC Advisory](https://www.arcweb.com/blog/ptc-completes-sale-kepware-thingworx-tpg), [RCR Wireless](https://www.rcrwireless.com/20251111/internet-of-things/ptc-sells-kepware-thingworx)
- OEM live-data services: FANUC ZDT has 35,000-40,000+ robots connected and claims 2,000+ prevented unplanned-downtime cases (as of 2025; vendor claim), including diagnosis of reducer deterioration per axis — [FANUC ZDT brochure](https://www.fanucamerica.com/docs/default-source/robotics-files/fanuc-zero-down-time-brochure.pdf), [FANUC ZDT catalog](https://www.fanuc.co.jp/en/product/catalog/pdf/robot/ZDT(E)-05.pdf)
- ABB Condition-Based Maintenance compares each robot's motion data with ABB's worldwide robot database to estimate likelihood and timeframe of a fault and flags the most "stressed" robots; Connected Services claims up to 25% fewer incidents and 60% faster response (vendor claims) — [ABB CBM](https://www.abb.com/global/en/areas/robotics/services/data-driven-services/condition-based-maintenance)
- KUKA iiQoT tracks energy consumption across the fleet and offers condition monitoring, asset management and predictive maintenance — [KUKA](https://www.kuka.com/en-de/company/sustainability/efficiency-in-automation)
- Adoption: IoT Analytics sizes stand-alone digital-twin software at USD 1.3B in 2025 growing to USD 4.2B by 2030 (27% CAGR) inside a USD 175B enabling-software ecosystem, with 1,500+ vendors; 48.2% of 500 smart-factory respondents (2024) named digital twins a top 3-5-year priority — [IoT Analytics, 26 Aug 2026](https://iot-analytics.com/why-no-vendor-owns-the-full-digital-twin-tech-stack/)
- Siemens' 2026 Digital Transformation Report: 35% of organisations have twin initiatives implemented or in progress, 45% plan to within five years, 44% cite data consistency across systems as a barrier (as reported by a trade article) — [Automation.com](https://www.automation.com/article/from-ai-pilots-to-plant-floors-case-for-digital-twins)
- Tulip, Bright Machines, Machina Labs: Tulip is a frontline-operations app platform (raised USD 120M in Dec 2025); Bright Machines sells automation software/robotics and a design tool using Omniverse; Machina Labs does AI-driven robotic metal forming (USD 124M Series C, Mar 2026). None is positioned as a machine-health twin (search snippets; product descriptions not opened) — [CB Insights](https://www.cbinsights.com/compare/bright-machines-vs-tulip-interfaces), [RAISE summit list](https://www.raisesummit.com/news/20-physical-ai-companies-to-watch-in-2026)

### Inferences
- "Factory digital twin" in 2026 mostly means a 3D planning and logistics model that is refreshed for projects, plus a separate live dashboard layer. Truly executable, continuously synced physics twins exist mainly as bespoke Simcenter/Ansys reduced-order models on single assets.
- The only parties with live, per-robot health data at scale are the OEMs (FANUC ZDT, ABB, KUKA iiQoT, Yaskawa), and each covers only its own brand. A mixed-brand plant has no single robot-health twin; this is the most obvious structural opening.
- Real, audited results are scarce; almost every number is a projection or pilot figure from the vendor.

### Gaps
- No measured results found for Mercedes-Benz or Hyundai Omniverse programmes.
- Nothing 2026-specific found on Siemens Insights Hub; Bosch's twin offering, Praxie, Symbio and Third Wave Automation returned no usable sources (general knowledge suggests Symbio is robot-programming AI and Third Wave makes autonomous forklifts, i.e. low relevance, but this is unsourced).
- AWS IoT TwinMaker's lifecycle status needs checking on the AWS product lifecycle page.

---

## 4. Automatic twin creation from datasheets, manuals, CAD or drawings

### Takeaway
As of December 2026 the state of the art is (a) agent-driven CAD-to-OpenUSD pipelines from NVIDIA and partners that still need human review and produce uncalibrated physical properties, (b) research systems that infer URDF joint structure from 3D shapes, (c) LLM extraction of datasheet facts into Asset Administration Shells at about 62-79% completeness, and (d) one very recent academic system, Doc2DT, that builds kinematic twins of industrial robots from 2D drawings and manuals. No commercial product was found that reads documents and outputs a validated dynamic/thermal/wear model.

### Cited Findings
- Doc2DT (Sungkyunkwan University; reported 3 Dec 2026; Advanced Engineering Informatics, DOI 10.1016/j.aei.2026.105424): LLM + vision-language model reads 2D design drawings, specification sheets and paper manuals, builds a knowledge graph of component connections and generates a digital twin without 3D CAD; a "physics and geometric verification loop" sweeps joints through their range and checks against the working envelope in the drawing; tested on Yaskawa, ABB, FANUC and Staubli robots and linked in real time to four robots; no accuracy numbers, dynamics, wear or thermal modelling reported; authors plan to extend to machine tools and 3D printers — [TechXplore](https://techxplore.com/news/2026-12-doc2dt-ai-robot-digital-twins.html)
- NVIDIA (10 Dec 2026) showcased frontier AI agents (named in the post: GPT-6 Astra via Codex, Claude Code with Opus 5.5) building simulations: an agent converted ABB YuMi CAD to OpenUSD and configured joints and collision geometry, but "estimated physical properties were not calibrated against the real robot"; other demos needed humans to catch interpenetrating objects and unstable grasps ("Automated tests missed problems he could feel") — [NVIDIA blog](https://blogs.nvidia.com/blog/developers-simulation-frontier-ai-agents/)
- NVIDIA publishes a "CAD-to-SimReady" agent skill (convert CAD to OpenUSD, assign materials and physics, validate) with human review at each step; SimReady Central has 2,000+ assets — [NVIDIA developer blog](https://developer.nvidia.com/blog/5-steps-to-create-simready-assets-for-robotics-with-frontier-ai-models/), [NVIDIA blog](https://blogs.nvidia.com/blog/developers-simulation-frontier-ai-agents/)
- Falkor (a Kongsberg company): "Falkor Surface" turns customers' CAD and engineering data into facility-scale twins; agents are said to "understand dense technical documentation, spatial relationships and real-world physics" (vendor description via NVIDIA) — [NVIDIA blog](https://blogs.nvidia.com/blog/developers-simulation-frontier-ai-agents/)
- PTC Onshape "SimReady Publisher" exports CAD to OpenUSD for Isaac Sim (CAD-to-OpenUSD bridge used by FANUC America and others) — [NVIDIA newsroom](https://nvidianews.nvidia.com/news/nvidia-and-global-robotics-leaders-take-physical-ai-to-the-real-world)
- MetAI (Taipei; USD 4M seed Jan 2025 with NVIDIA, its first Taiwanese startup investment): converts CAD into SimReady factory/warehouse twins, claims simulation-setup time cut from thousands of hours to about 3 minutes; TSMC reportedly uses it for utility/piping twins — [TechCrunch](https://techcrunch.com/2025/01/14/nvidia-backs-metai-a-taiwanese-startup-that-creates-ai-powered-digital-twins/)
- URDF-Anything (NeurIPS 2025): 3D multimodal LLM infers part segmentation and joints from point clouds/images and outputs URDF; about 50% better physical executability than baselines on PartNet-Mobility; input is object geometry, not CAD or documents — [arXiv 2511.00940](https://arxiv.org/abs/2511.00940)
- ArtiWorld/Arti4URDF (Nov 2025) generates link-joint graphs and URDF from point clouds of rigid assets — [arXiv 2511.12977](https://arxiv.org/html/2511.12977v1)
- A 2023 MIT-led study found GPT-4 could translate CAD-like primitives to URDF but joints had to be added by hand because the CAD representation carried no kinematic relations (older) — [arXiv 2307.14377](https://arxiv.org/pdf/2307.14377)
- Datasheet to AAS: Xia et al. (IEEE Access 2024) use LLM agents to turn technical text into Asset Administration Shell models with a 62-79% "effective generation rate"; AAS-RAIL (2026 preprint) uses retrieval-augmented in-context learning to generate AAS instances from PDF datasheets; a 2026 preprint proposes quality metrics for LLM-generated AAS — [arXiv 2403.17209](https://arxiv.org/abs/2403.17209v4), [AASbyLLM GitHub](https://github.com/YuchenXia/AASbyLLM), [arXiv 2609.07334](https://arxiv.org/pdf/2609.07334), [arXiv 2609.07290](https://arxiv.org/pdf/2609.07290)
- Parallax Worlds says it "automatically generates digital twins from site data" and lets teams create thousands of edge cases by natural-language prompt — [Pear VC](https://pear.vc/parallax-worlds-seed-round/)

### Inferences
- What AI can do today: geometry conversion, joint/limit extraction, nameplate/spec extraction. What it cannot yet do reliably: inertial parameters, friction, motor constants, thermal resistances and reducer life parameters, which are rarely in public datasheets and must be calibrated against the real machine (NVIDIA's own YuMi demo says so).
- Doc2DT is the closest published analogue to the startup's step 1 and proves feasibility for kinematics; it is days old, academic, and silent on accuracy, which leaves room but also shows the idea is no longer unique.
- A practical pipeline is likely "LLM extraction into a structured schema (AAS-like) -> template physics model per component class -> automatic sanity checks -> calibration from live data", with a human sign-off step.

### Gaps
- No accuracy figures for Doc2DT; the paper itself was not read (press summary only).
- No evidence found of Siemens or NVIDIA shipping a datasheet/manual-to-twin feature (only CAD-to-USD).
- No funded startup found whose core product is document-to-machine-twin generation; search coverage is limited so one may exist.

---

## 5. Browser-based 3D robot/twin viewers and platforms

### Takeaway
A web-first twin UI is well supported by existing open components (three.js `urdf-loader`, glTF, OpenUSD-in-browser experiments) and several products already render live robots or machines in the browser (Foxglove, Viam, Formant, RoboDK for Web, Vention, realvirtual WEB, Intrinsic Flowstate, AWS TwinMaker scenes), but all of them are visualisation/observability or programming front ends, not wear or energy simulators.

### Cited Findings
- Foxglove: runs in browser or desktop; 3D panel renders URDF models with live joint states; Free tier (10 GB); Pro pricing is reported inconsistently (one Foxglove page says from USD 20/month plus usage, another capture shows 3 users included then USD 42/user/month); Enterprise custom; open-source Studio discontinued — [Foxglove pricing](https://foxglove.dev/pricing), [Foxglove URDF support](https://foxglove.dev/blog/announcing-foxglove-studios-improved-urdf-support)
- Viam: usage-based (e.g. USD 0.15/GB upload, USD 0.25/GB egress, USD 0.02/min remote control); hosted web app with real-time and historical sensor dashboards — [Viam pricing](https://www.viam.com/pricing), [Viam docs](https://docs.viam.com/data-ai/data/visualize)
- Formant: cloud robot-fleet observability/teleoperation; pricing on request — [Formant pricing](https://formant.io/pricing/)
- RoboDK for Web: RoboDK running in a browser, aimed at integrator sales demos and light use — [RoboDK blog](https://robodk.com/blog/robodk-web)
- Vention: MachineLogic programs are simulated in the browser and deployed to the MachineMotion controller; the controller displays the positional difference between digital and physical twin — [Vention docs](https://docs.vention.io/docs/robot-programming-and-scene-assets-in-machinelogic)
- realvirtual WEB: open-source three.js-based browser 3D HMI/digital-twin viewer for manufacturing that loads GLB/glTF — [realvirtual](https://realvirtual.io/en/products/web/)
- Open building blocks: `urdf-loader` (three.js URDF loader and web component, originating from NASA JPL), URDF Studio (React Three Fiber viewer for URDF/MJCF/USD) — [npm urdf-loader](https://npmjs.com/package/urdf-loader), [ROS Discourse](https://discourse.openrobotics.org/t/web-based-urdf-visualization-tool-and-library-opensourced-from-nasa-jpl/14404), [URDF Studio](https://raw.githubusercontent.com/OpenLegged/URDF-Studio/main/README.md)
- Rockwell's Emulate3D was announced in 2024 as combining multiple dynamic twins and visualising them as a complete factory through a web app (search snippet); an NVIDIA demo built a browser-based OpenUSD application with telemetry (ISS model) — [Rockwell press release](https://rockwellautomation.com/en-ie/company/news/press-releases/Rockwell-Automation-Brings-Autonomous-Operations-to-Life-Using-NVIDIA-Omniverse.html), [NVIDIA blog](https://blogs.nvidia.com/blog/developers-simulation-frontier-ai-agents/)
- Intrinsic Flowstate is itself a web-based development and simulation environment — [TechCrunch](https://techcrunch.com/2026/02/25/alphabet-owned-robotics-software-company-intrinsic-joins-google)

### Inferences
- The viewer is commodity; a movable 3D robot with per-component highlighting can be built on three.js + URDF/glTF in weeks. Differentiation has to come from the condition/prediction layer shown on top of it.
- Foxglove/Formant/Viam target robot developers and fleet operators of mobile robots; none targets factory maintenance staff with component-level health of servo machines.

### Gaps
- Zetamotion was not researched. "MachineMotion AI" was not confirmed in Vention sources found.
- No WebGPU-specific industrial twin product was verified.

---

## 6. Standards and data formats for building twins

### Takeaway
For a newcomer the practical priority is: URDF (and MJCF) to describe the moving robot, OpenUSD/glTF for 3D scenes and interchange with the Omniverse ecosystem, OPC UA (Robotics companion spec OPC 40010) for live data from controllers, and the Asset Administration Shell for the "digital nameplate" and datasheet facts; AutomationML, MTConnect and umati matter mainly when integrating with German plant engineering or machine tools.

### Cited Findings
- OPC UA for Robotics (OPC 40010-1, Release 1.02 dated 8 Sep 2025, by VDMA/OPC Foundation) covers asset management and condition monitoring: asset configuration and runtime data for manipulators, axes, motors, controllers and software, and "typical parameters needed for condition monitoring like motor temperature, load, on time", plus part number, brand and serial number of main components — [OPC Foundation use cases](https://reference.opcfoundation.org/specs/OPC-40010-1/5), [OPC Foundation spec page](https://opcfoundation.org/developer-tools/documents/view/218)
- Asset Administration Shell: a metamodel in which an asset is described by submodels; IDTA publishes submodel templates such as Digital Nameplate (IDTA 02006, v3.0.1, Oct 2025) so nameplate data from different manufacturers is interoperable — [IDTA Digital Nameplate](https://industrialdigitaltwin.org/en/wp-content/uploads/sites/2/2025/10/IDTA-02006-3-0-1_Submodel_Digital-Nameplate.pdf), [arXiv 2406.14470](https://arxiv.org/html/2406.14470)
- AutomationML is an engineering data-exchange format that can be used to represent product-process-resource networks as input for AAS (search snippet) — [arXiv 2510.00933](https://arxiv.org/pdf/2510.00933)
- OpenUSD is the scene format all four big robot OEMs, Siemens, Rockwell and PTC are adopting through Omniverse; CAD-to-OpenUSD is the standard on-ramp — [NVIDIA newsroom](https://nvidianews.nvidia.com/news/nvidia-and-global-robotics-leaders-take-physical-ai-to-the-real-world), [Rockwell](https://www.rockwellautomation.com/en-au/company/news/press-releases/Rockwell-Automation-Integrates-NVIDIA-Omniverse-into-Emulate3D-to-Advance-Industrial-Simulation-and-AI-Powered-Factory-Design.html)
- URDF, MJCF and USD are the three robot-description formats supported side by side by current web viewers, and URDF is what LLM research systems generate — [URDF Studio](https://raw.githubusercontent.com/OpenLegged/URDF-Studio/main/README.md), [arXiv 2511.00940](https://arxiv.org/abs/2511.00940)

### Inferences
- Plain-words summary: URDF = text file listing a robot's links, joints, limits and masses (the skeleton); MJCF = MuJoCo's richer equivalent that also holds actuator and friction settings; OpenUSD = the 3D "scene file" big vendors are converging on; AutomationML = how plant engineers exchange cell layouts and wiring between tools; AAS = a machine's standard digital ID card and datasheet; OPC UA Robotics = the standard socket and vocabulary for reading a robot's live values; MTConnect/umati = the same idea for CNC machine tools.
- None of these formats has standard fields for degradation state, thermal parameters or remaining life; a startup needs its own schema for those (possibly as custom AAS submodels to stay standards-friendly).
- OPC 40010 defines motor temperature and load as standard variables, but whether a given installed controller actually exposes them (and at what sampling rate) varies by OEM and option package; this is a data-access risk, not a standards gap.

### Gaps
- No source retrieved on MTConnect; no source on how widely OPC 40010 is actually enabled on installed robots.
- umati: a search summary described it as a separate OPC UA information model for machine tools aimed at MES/ERP/cloud partners, with no confirmed formal link to OPC 40010; the source URL was not verified.
- A search summary cited a 2023 IEEE Access overview (Miny et al.) concluding that none of AAS, AutomationML, MTP or OPC UA device models covers all use cases alone; the paper was not retrieved.

---

## 7. Sim-to-real gap and why operational twins fail in practice

### Takeaway
Evidence says kinematics and cycle time transfer well (about 3% with OEM controller models), motor energy can be within a few percent if friction and temperature are modelled but wall-plug energy can be badly off, and wear/remaining-life prediction has almost no independent real-world validation. Operational twins mostly fail for organisational and data reasons: expensive expert-built models, missing maintenance/failure history, fragmented data, model drift nobody owns, false alerts and unclear ROI.

### Cited Findings
- Cycle time via RRS/RCS controller models: within about 3% (2006, older) — [Industrial Robot journal](https://www.emerald.com/insight/content/doi/10.1108/ir.2006.04933aab.001/full/html)
- RobotStudio motor-energy vs measured wall energy: up to about 1100% gap on a slow move, driven by a constant 140-180 W un-modelled base load (IRB 1100) — [DAAAM 2024](https://www.daaam.info/Downloads/Pdfs/proceedings/proceedings_2024/051.pdf)
- Friction parameters drift with joint temperature (e.g. after long stops), and weak identification can corrupt inertial parameter estimates (study on two EFORT industrial robots) — [Robotics (MDPI) 2021](https://dx.doi.org/10.3390/robotics10010049)
- Friction in the transmission is named as one of the largest sources of the reality gap; newer benchmarks learn simulated joint friction and armature from real trajectories — [arXiv 2008.05777](https://arxiv.org/pdf/2008.05777), [REALM benchmark](https://arxiv.org/pdf/2512.19562)
- A 2026 physics-informed twin for a UR10e cobot reports 98.2% similarity with real responses and 99.7% synchronisation accuracy using torque, vibration and thermal patterns (single-lab result; paper not opened) — [Springer](https://link.springer.com/article/10.1007/s44291-026-00241-8)
- Fault data are scarce and imbalanced, so robot PHM research leans on simulated fault data and transfer learning (one study reports 96.95% bearing-fault diagnostic accuracy; search snippet) — [Applied Sciences (MDPI)](https://www.mdpi.com/2076-3417/15/23/12509), [MathWorks story](https://au.mathworks.com/company/mathworks-stories/predictive-maintenance-reduces-industrial-robot-downtime.html)
- A 2026 Frontiers paper claiming 25% lower energy and 47% lower fixture wear from a Unity twin measured wear over only 100 grasps and has internal inconsistencies, illustrating how weak much "digital twin" wear evidence is — [Frontiers in Mechanical Engineering](https://www.frontiersin.org/journals/mechanical-engineering/articles/10.3389/fmech.2026.1783396/full)
- IoT Analytics: digital twin is "a poorly defined purchasing category"; the stack has five layers and few vendors are strong in more than two or three; "Adopters should NOT begin by selecting a digital twin platform" — [IoT Analytics](https://iot-analytics.com/why-no-vendor-owns-the-full-digital-twin-tech-stack/)
- ABI Research: most twin deployments never move beyond isolated pilots because the engineering ecosystem is disconnected — [ABI Research](https://www.abiresearch.com/blog/digital-twins-for-mid-market-industrial-machine-builders)
- Predictive maintenance: "false alerts remain commonplace" (IoT Analytics, 2024); McKinsey notes savings are often offset by the cost of unavoidable false positives; yet 95% of adopters report positive ROI and 27% amortise within a year (self-reported survey) — [IoT Analytics release](https://iot-analytics.com/wp-content/uploads/2023/11/INSIGHTS-RELEASE-Predictive-maintenance-market-5-highlights-for-2024-and-beyond-vf.pdf), [McKinsey](https://www.mckinsey.com/capabilities/operations/our-insights/establishing-the-right-analytics-based-maintenance-strategy)
- Most plants never feed technicians' repair notes (the confirmed/false-alarm label) back into predictive models — [IoT Analytics 2026](https://iot-analytics.com/as-ai-accelerates-the-20b-smart-maintenance-market-who-will-close-the-loop-from-alert-to-repair/)
- Practitioner accounts: twins fail when "no decision depends on the twin, the data is not trusted, or nobody owns the model"; physics models go stale as conditions change and staff stop looking at a dashboard that is wrong too often (opinion pieces) — [m365.fm blog](https://www.m365.fm/community/u/mirko-p/blog/why-digital-twin-projects-fail-avoid/), [Momento Substack](https://gotomomento.substack.com/p/a-digital-twin-is-just-a-model-and)
- Historical failure modes listed by an investor essay (Oct 2026): brittle hand-written rules, expert days per model, slow high-fidelity runs, generic population averages instead of the specific asset, and no clear buyer; GE Predix cited as a scaled-back bet — [Moonshot Projects Substack](https://sauravgopal.substack.com/p/why-ai-digital-twins-will-create)
- Academic surveys: cost and integration uncertainty limit adoption in legacy plants and traditional ROI metrics miss indirect benefits; O&M staff "consistently indicated that digital twins are not delivering on their promise" — [J. Intelligent Manufacturing 2025](https://link.springer.com/10.1007/s10845-025-02727-w), [Emerald asset-lifecycle study](https://www.emerald.com/jmapl/article/177/4/184/1228855/Digital-twins-in-the-asset-life-cycle-are-we-there)

### Inferences
- Predicting absolute remaining life from first principles is not credible today; reducer L10 formulas give a statistical life for a population, not a date for one gearbox. A defensible claim is relative ranking ("scenario B consumes life 2.3x faster than A") plus calibrated updates from live data.
- The cost-to-build problem is exactly what LLM-based auto-building attacks; the drift and ownership problems are what a live-data link attacks. Both parts of the startup's plan map onto documented failure causes, but the validation gap (proving predictions against real failures) will be the hard commercial hurdle because failures are rare and OEMs hold the fleet data.
- Wall-plug energy and cost predictions need base-load, controller, cooling and idle terms; otherwise errors can be very large at low duty.

### Gaps
- No independent study found that compares simulated wear/life predictions for industrial robots with actual field failures.
- No quantified false-alert rate for robot-specific predictive maintenance found.

---

## 8. Startups (2024-2026) near "digital twin for robot health / virtual testing of production machines"

### Takeaway
No startup was found that is positioned exactly as "AI-built digital twin that fast-forwards wear, heat, energy and cost for installed robot arms and servo machines". The nearest are Parallax Worlds (auto-generated site twins to stress-test robots before deployment), Cyberwave (programmable twins of robots and machines for developers), MetAI and Falkor (AI-built factory twins from CAD), and sensor-based machine-health players (OnePredict, Rotomate); the academic Doc2DT covers the document-to-twin step.

### Cited Findings
- Parallax Worlds (San Francisco): USD 4M seed led by Pear VC announced 20 Nov 2025 (USD 4.9M total; Kakao Ventures, GS Futures, Lightscape and others); "modern reliability testing platform for robots" that virtualises production environments, auto-generates twins from site data, creates thousands of edge cases by prompt, integrates with Omniverse/Unreal/Unity; customers Orangewood Labs, BotBuilt, Rainier Labs; nothing stated about wear, heat or energy — [Pear VC](https://pear.vc/parallax-worlds-seed-round/), [The Robot Report](https://www.therobotreport.com/parallax-worlds-raises-4m-stress-test-robots-hyper-realistic-digital-twins/)
- Cyberwave (Milan, founded 2025): EUR 7M led by United Ventures (Oct 2025); platform turns robots, sensors and machines into digital twins developers can simulate and control with little code; early pilots with European manufacturers in automotive, construction and logistics — [Tech.eu](https://tech.eu/2025/10/08/cyberwave-raises-eur7m-to-make-the-physical-world-programmable/)
- MetAI (Taipei): USD 4M seed with NVIDIA (Jan 2025); CAD to SimReady twins for fabs and warehouses — [TechCrunch](https://techcrunch.com/2025/01/14/nvidia-backs-metai-a-taiwanese-startup-that-creates-ai-powered-digital-twins/)
- RIIICO: "5 million" seed (currency not confirmed) to "digitalize established factories" (brownfield factory twins; details not opened) — [Machine Maker](https://themachinemaker.com/hannover-messe/riiico-secures-5-million-in-seed-funding-to-digitalize-established-factories/) (search snippet)
- Sunrise Robotics (Ljubljana): USD 8.5M seed led by Plural (Jun 2025) for simulation-first robot cells for high-mix manufacturing; a EUR 34.5M Series A led by Atomico was reported in Dec 2026 by a single outlet (unverified) — [Tech.eu](https://tech.eu/2025/06/13/sunrise-robotics-emerges-from-stealth-with-85m-to-democratise-factory-automation/), [The Recursive](https://www.therecursive.com/slovenian-sunrise-robotics-raises-eur34-5m-series-a-led-by-atomico.md)
- OnePredict (South Korea): about USD 25M Series C to scale "industrial digital twin AI"; GuardiOne monitors equipment health from noise, vibration, current and temperature (date of round not confirmed) — [eeNews Europe](https://www.eenewseurope.com/en/industrial-ai-digital-twin-startup-raises-25m-to-scale-up)
- Rotomate (Finland): EUR 2.1M pre-seed (Jun 2026) for AI that automates industrial reliability analysis (not a twin) — [Dealroom](https://dealroom.co/news/134277-rotomate-raises-2-1m-pre-seed-to-automate-industrial-reliability-analysi/)
- PhysicsX (London): USD 300M Series C led by Temasek (Jun 2026, about USD 2.4B valuation; NVIDIA and Siemens among investors) for AI surrogate models that predict engineering behaviour in seconds; Cognite at about USD 170M ARR; Siemens bought Altair for about USD 10B in 2025 — [Moonshot Projects Substack](https://sauravgopal.substack.com/p/why-ai-digital-twins-will-create)
- Realtime Robotics, Wandelbots, Intrinsic, Duality AI: see section 1; all are pre-deployment programming/planning/simulation, none is a health twin.

### Inferences
- The white space is real but narrowing from three directions: (1) academic document-to-twin work (Doc2DT), (2) NVIDIA-ecosystem agents that make twin building cheap, (3) OEM cloud services that own live robot data. A newcomer's defensible wedge is brand-neutral, component-level degradation/energy/cost modelling plus scenario sweeps, which none of the three provides.
- Parallax Worlds is the closest in narrative ("stress-test", "reliability testing") and could extend from task reliability to hardware degradation; it should be watched most closely.
- Funding sizes for adjacent seed-stage companies are USD 4-9M, a useful benchmark.

### Gaps
- Funding trackers (Crunchbase/PitchBook) were not accessible; a stealth or very recent startup in this exact niche could have been missed.
- Parallax Worlds' technical inputs (video, scans, CAD) and whether it models actuators are not disclosed in sources found.
- Could not verify OnePredict's round date or Sunrise Robotics' Series A from a second source.

---

## 9. Comparison table and gaps nobody covers well

### Takeaway
On the evidence gathered, nobody combines all three of the startup's steps; incumbents each cover one slice (OEM tools: torque-based life/energy for their own brand; factory twins: layout and live dashboards; AI agents and Doc2DT: automatic geometry/kinematics), and the uncovered ground is brand-neutral, component-level wear/heat/energy/cost prediction across many scenarios, automatically built and then calibrated by live data.

### Cited Findings

Sources for every row are the citations given in sections 1-8 for that tool/company; "n/p" = no public price found. The last column is this researcher's judgement (inference), not a sourced fact.

| Tool / company | Main use in one plain sentence | Models wear / heat / energy? | Uses live data? | Auto-builds twin from documents? | Price | Closeness to the startup's idea |
|---|---|---|---|---|---|---|
| NVIDIA Isaac Sim / Omniverse / Mega | Train and test robots and plan factories in a photoreal physics world | No (torque/friction actuator models only) | Optional via partners; mostly planning | CAD-to-USD by agents, not from datasheets; physics uncalibrated | about USD 4.5k per GPU-year (unofficial) | Low-Medium: platform others build on, no degradation physics |
| Siemens Process Simulate / Tecnomatix | Program and validate robot cells and lines before build | Energy only via vendor RCS (limited); no wear/heat | No (engineering phase) | No | n/p (quote) | Low: pre-production engineering |
| Siemens Digital Twin Composer | Combine 3D factory model with MES/PLC/IoT data for decisions | No component physics | Yes (real-time ops data) | No | n/p, early access | Medium on step 3 at factory level; nothing at component level |
| Siemens Simcenter xDT / Ansys Twin Builder | Expert-built physics model reduced to run beside an asset as virtual sensors | Yes, if engineers build it (thermal, structural) | Yes | No (manual expert modelling) | n/p (enterprise) | Medium-High technically, but slow/expensive and not robot-specific |
| Dassault DELMIA Robotics | Offline-program and simulate robot cells in 3DEXPERIENCE | No | No | No | about USD 8.7k per user-year | Low |
| Visual Components / KUKA.Sim | Layout, OLP and virtual commissioning, multi-brand | KUKA says energy can be predicted; no wear/heat | PLC connectivity for commissioning | No | n/p; KUKA.Sim Basic free | Low |
| RoboDK | Low-cost brand-neutral offline programming | No | No (calibration add-on only) | No | EUR 3,995 perpetual | Low |
| ABB RobotStudio (+ CBM service) | Program ABB robots on a virtual controller; separate cloud service scores fleet health | Motor energy; gearbox-heat add-in (undocumented); CBM is statistical | CBM/Connected Services: yes, ABB robots only | No | from about USD 3.4k; CBM n/p | Medium: closest OEM on health, brand-locked, no scenario sweeps |
| FANUC ROBOGUIDE (+ ZDT) | Program FANUC robots offline; estimate duty, reducer life and power for a program | Yes: torque-based reducer life, duty, power (one program, FANUC only) | ZDT: yes, 35-40k robots, FANUC only | No | n/p (about USD 5-6k/yr unverified) | Medium: has the calculators, not the product |
| Yaskawa MotoSim EG-VRC | Program Yaskawa robots offline with motor load and life estimation | Yes: load factor and reducer life | No (separate monitoring products) | No | n/p | Medium-Low |
| KUKA Load / iiQoT | Check payload limits; cloud fleet monitoring incl. energy | Load only; iiQoT tracks energy | iiQoT: yes, KUKA only | No | n/p | Low-Medium |
| Emulate3D / iPhysics / ISG-virtuos | Test PLC and machine code against a real-time virtual machine | No | Controller-in-the-loop; some post-commissioning use | No | n/p | Low |
| MuJoCo / Newton / Genesis / Gazebo / Drake / Webots / CoppeliaSim | Free or cheap physics engines for research and AI training | No built-in | No | No | Free (CoppeliaSim commercial paid) | Low: building blocks |
| Realtime Robotics Resolver | Cloud automation of multi-robot cell design and path planning | No | No | No | n/p | Low |
| Intrinsic Flowstate / Wandelbots NOVA | Web/agnostic platforms to build, simulate and deploy robot apps | No | Runtime connection to robots (control, not health) | No | n/p | Low-Medium (web-first, multi-brand) |
| AVEVA / AWS TwinMaker / MS Fabric twin builder / Hexagon | Context graphs and 3D scenes with live plant data overlays | No physics | Yes (dashboards) | No | usage/quote | Low-Medium (data layer only) |
| Foxglove / Viam / Formant | Browser observability and fleet tools for robot developers | No | Yes | No | Free to about USD 42/user/mo (Foxglove); usage (Viam) | Low: UI analogue only |
| Parallax Worlds | Auto-generated site twins to stress-test robots before deployment | Not stated | Not stated | "From site data" (not documents) | n/p; USD 4.9M raised | Medium: closest startup narrative, pre-deployment focus |
| Cyberwave | Developer platform that makes robots/machines programmable twins | Not stated | Yes (simulate and control) | Not stated | n/p; EUR 7M raised | Medium |
| MetAI / Falkor (Kongsberg) | AI converts CAD/engineering data into factory-scale twins | No | Not stated | From CAD (Falkor: also technical docs) | n/p | Medium on step 1 at facility scale |
| Doc2DT (academic, Dec 2026) | LLM+VLM builds robot twins from 2D drawings and manuals | No (kinematics, joint limits) | Linked in real time to four robots | Yes | Research | High on step 1 only |
| OnePredict / Senseye / Rotomate | Sensor- and ML-based machine health and reliability | Data-driven condition, no simulation | Yes | No | n/p | Medium on goal, different method |

### Inferences
Clear gaps nobody covers well (judgement based on sections 1-8):
1. Brand-neutral robot/servo health twin: OEM services (ZDT, ABB CBM, iiQoT) work only on their own robots; mixed fleets and third-party servo machines have nothing equivalent.
2. Scenario sweeps with fast-forward: no tool runs payload x speed x duty cycle x ambient temperature x fault variants over simulated months to compare wear, heat, energy and cost; OEM calculators evaluate one program at a time.
3. Motor/drive thermal and wall-plug energy and cost: simulators give motor energy at best; base load, cooling, temperature-dependent friction and cost per part are missing or inaccurate.
4. Documents to physics, not just documents to geometry: AI can now extract kinematics and nameplate data, but nobody auto-builds calibrated dynamic, thermal and life models; this needs a component library plus live-data calibration.
5. Validation and trust: there is almost no published comparison of predicted versus actual component life for industrial robots; a credible, transparent validation method would itself be a differentiator.
6. A twin for the maintenance/production buyer: existing tools are sold to programmers, integrators and simulation engineers; none presents component condition, risk and cost in plain terms to a plant or maintenance manager in a browser.
7. Closing the loop: few systems feed confirmed repairs/false alarms back into models; a twin that learns from work orders would address a documented failure cause.

Counter-risks to weigh: OEMs control controller data access and already hold fleet failure data; all four are now moving onto Omniverse and could add health features; Doc2DT shows step 1 is being researched in the open; and absolute life prediction is scientifically weak, so positioning should favour relative comparisons and calibrated estimates.

### Gaps
- The table's "not stated" cells reflect missing public information, not confirmed absence of a feature.
- Prices marked n/p require vendor quotes; unofficial figures are flagged in section 1.
- Search was web-only and US-indexed; Chinese and Japanese vendors/startups (and non-English sources) are under-represented.
