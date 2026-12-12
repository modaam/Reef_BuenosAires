# Physics AI / AI for hardware engineering: who simulates, tests, tunes and controls physical hardware with AI (state as of December 2026)

Research date: 2026-12-11. Method note for the report writer: most findings below come from web-search result summaries; only four pages were read in full (JuliaHub Dyad 3.0 blog, PhysicsX Series C release, Machine Design auto-tuning article, SiliconANGLE Nominal Series C article). Two pages returned HTTP 403 (Neuron Industries GlobeNewswire release, Design World motion-software article), so those items rest on search snippets and secondary coverage. Funding figures from aggregators (CB Insights, ZoomInfo, Seedtable, "newmarketpitch", vendor-roundup blogs) are flagged where they were not confirmed by a primary source. Onyx itself was deliberately not researched.

---

## 1. Which startups build AI/ML "physics models" or learned simulators of machines?

### Takeaway
The well-funded "physics AI" startups (PhysicsX, Neural Concept, Luminary Cloud, Vinci, Emmi AI, Navier AI, BeyondMath, SimScale, Rescale, Quanscient, Monumo) almost all sell to design/R&D engineers: they train neural surrogates on simulation (CFD/FEA/EM) data plus CAD geometry so a prediction takes seconds instead of hours. Only JuliaHub (Dyad) and, as a stated ambition, PhysicsX explicitly reach into "digital twins in operation"; none was found to target servo machines or factory robots already running on a shop floor.

### Cited Findings

**PhysicsX (London) — largest pure-play**
- $300M Series C announced 8 June 2026, led by Temasek, at ~$2.4B valuation; new investors M&G Investments and Intrepid Growth Partners; existing investors include Applied Materials, Atomico, General Catalyst, July Fund, NGP, NVIDIA, Radius and Siemens — [PhysicsX press release](https://physicsx.ai/newsroom/physicsx-announces-300m-series-c-to-accelerate-physics-ai-for-industrial-engineering)
- Describes itself as an "AI-native engineering platform"; AI models predict physical behaviour in seconds rather than hours/days; funds go to larger pre-trained "Large Physics Models" — [PhysicsX press release](https://physicsx.ai/newsroom/physicsx-announces-300m-series-c-to-accelerate-physics-ai-for-industrial-engineering)
- Company claim (no case study given) that the platform spans "from early-stage design and manufacturing through to real-time digital twins in operation"; CEO says real-world data is ingested to "augment and improve" simulation results — [PhysicsX press release](https://physicsx.ai/newsroom/physicsx-announces-300m-series-c-to-accelerate-physics-ai-for-industrial-engineering)
- 300+ staff; recognised revenue doubled YoY, booked revenue tripled, customer count more than doubled (no absolute figures); no customers named, sectors are aerospace/defence, automotive, semiconductors, materials, energy, industrial machinery, data centres — [PhysicsX press release](https://physicsx.ai/newsroom/physicsx-announces-300m-series-c-to-accelerate-physics-ai-for-industrial-engineering)
- Semiconductors expected to become its largest segment in 2026 — [SiliconANGLE](https://siliconangle.com/2026/06/08/physicsx-reels-300m-speed-hardware-design-ai/)
- Total funding listed as $487M — [CB Insights](https://www.cbinsights.com/investor/physicsx) (aggregator). One outlet headline says "$225m" for the same round — [UKTN](https://uktech.news/ai/physicsx-raises-225m-to-accelerate-ai-for-industrial-engineering-20260609) (conflict; primary source says $300M).

**Neural Concept (Lausanne)**
- $100M Series C (December 2025; older than 2026) led by Growth Equity at Goldman Sachs Alternatives, with Forestay, Alven, HTGF, D.E. Shaw Ventures, Aster — [Tech.eu](https://tech.eu/2025/12/18/neural-concept-raises-100m-to-scale-ai-native-engineering/)
- Funds for a generative-CAD capability planned for early 2026 and partnerships with NVIDIA, Siemens, Ansys, Microsoft, AWS — [SiliconANGLE](https://siliconangle.com/2025/12/18/ai-aided-design-software-startup-neural-concept-raises-100m-accelerate-product-engineering/)
- Total raised ~$137M over 11 rounds; prior $27M Series B in 2024 — [CB Insights](https://www.cbinsights.com/company/neural-concept/financials) (aggregator)

**Luminary Cloud (US)**
- $72M Series B (September 2025; older) led by N47 with Sutter Hill Ventures and NVentures, for "physics AI" tools for engineers — [SiliconANGLE](https://siliconangle.com/2025/09/15/luminary-cloud-raises-72m-advance-ai-driven-physical-product-design/)
- Totals conflict: $187M over 4 rounds per [CB Insights](https://www.cbinsights.com/company/luminary-cloud/financials) vs $244M per [ZoomInfo](https://www.zoominfo.com/financial/luminary-cloud-inc/538154176). No 2026 round found.

**Vinci (US) — fastest riser**
- Emerged from stealth 2 December 2025 focused on semiconductor design/simulation with $46M total (Seed led by Eclipse, Series A led by Xora Innovation) — [BusinessWire](https://businesswire.com/news/home/20251202284985/en/Vinci-Emerges-from-Stealth-to-Transform-Semiconductor-Design-and-Simulation)
- Then raised a $250M Series B at $1.5B valuation co-led by Advent, Temasek and Xora; plans to broaden to more physics and hardware "from memory and advanced computing to vehicles, aircraft and satellites" — [Advent International](https://www.adventinternational.com/vinci-raises-250m-series-b-at-1-5b-valuation/) (exact 2026 date not captured)
- Total disclosed funding $296M — [ABI Research](https://www.abiresearch.com/market-research/insight/7788656-investments-in-ai-native-simulation-unveil)

**Emmi AI (Linz, Austria)**
- €15M seed (described as Austria's largest seed) from 3VC, Speedinvest, Serena, PUSH; founded 2024 as a JKU spin-off; builds AI simulation models for fluid dynamics, multiphysics and solid mechanics to turn days-long simulations into seconds — [JKU press release](https://www.jku.at/en/news-events/press-releases/detail/news/jku-spin-off-emmi-ai-sichert-sich-mit-15-millionen-euro-groesste-seed-finanzierungsrunde-in-oesterreich/) (undated in results; no later round found)

**Navier AI (US, YC)**
- $6.1M raised over 3 rounds; latest $5.6M seed on 15 December 2025 with Y Combinator — [CB Insights](https://www.cbinsights.com/company/navier-ai/financials) (aggregator; product details not retrieved)

**BeyondMath (London)**
- "Digital wind tunnel" physics-AI for CFD; working with F1 teams as of August 2024 — [TechCrunch](https://techcrunch.com/2024/08/20/beyond-maths-digital-wind-tunnel-puts-a-physics-based-ai-simulation-to-work-on-f1-cars) (older)
- Siemens now lists a product "BeyondMath GPStudio", described as a generative-physics platform with a pre-trained foundation model that needs no training on the customer's own simulation data (vendor claim) — [Siemens product page](https://www.siemens.com/en-us/products/beyondmath-gpstudio/)
- Funding figures conflict ($8M seed Aug 2024 / $8.5M / $18.5M seed as of Feb 2026) — [CB Insights](https://www.cbinsights.com/company/beyondmath/financials) (aggregator)

**SimScale (Munich)**
- Cloud CAE with 700,000+ users; launched a "foundation AI model" for centrifugal pump simulation built with NVIDIA PhysicsNeMo in March 2025 (older) — [BusinessWire](https://businesswire.com/news/home/20250318043077/en/SimScale-Unveils-the-Worlds-First-Foundation-AI-Model-for-Centrifugal-Pump-Simulation-Built-with-NVIDIA-PhysicsNeMo)
- €25M growth funding in 2024, total ~$60.3M — [AI Market Watch](https://www.ai-market-watch.com/company/simscale) (aggregator); no 2026 round found. 2026 activity: "Engineering AI" enterprise pilot programme and a 350-leader survey report — [SimScale report page](https://www.simscale.com/research-reports/state-of-engineering-ai-2026/)

**Rescale (US)**
- $115M Series D (April 2025; older) from NVIDIA, Applied Ventures and others; total >$260M; "AI physics" = models trained on simulation data, claimed up to 1,000x faster — [VentureBeat](https://venturebeat.com/ai/115-million-just-poured-into-this-startup-that-makes-engineering-1000x-faster-and-bezos-altman-and-nvidia-are-all-betting-on-its-success)
- 23 July 2026: funded partner in the US DOE "Genesis Mission" Agentic HPC Pipeline Initiative with LBNL, LLNL, ORNL; agentic AI on Rescale guides engineers through code selection, input configuration, monitoring and results analysis — [HPCwire](https://www.hpcwire.com/off-the-wire/rescale-awarded-funding-under-does-genesis-mission-for-agentic-digital-engineering/)
- Platform runs 1,250+ HPC/AI packages including Ansys, Siemens, COMSOL solvers — [Sacra](https://sacra.com/c/juliahub)

**Quanscient (Finland)**
- €10M Series A (26 May 2026) led by 55 North and B&C Group; cloud multiphysics simulation combined with AI and quantum algorithms — [Tech.eu](https://tech.eu/2026/05/26/quanscient-lands-eur10m-to-advance-ai-and-quantum-native-hardware-engineering/)

**Monumo (Cambridge, UK)**
- AI-driven electric-motor design; £10.5M seed (early 2024; older) — [StartupRise](https://startuprise.co.uk/monumo-secures-10-5million-in-seed-funding/); £750k Innovate UK grant Aug 2024 — [Tech.eu](https://tech.eu/2024/08/07/monumos-innovations-in-electric-drive-design-a-ps750000-boost-from-innovate-uk/); 2026 profile says it is growing commercially on seed funding only — [Entrepreneur UK](https://uk.entrepreneur.com/entrepreneurs/uk100-start-ups-monumo-2). No 2026 round found.

**JuliaHub / Dyad (US) — the one that overlaps "twins + control"**
- $65M Series B announced 30 April 2026, led by Dorilton, with General Catalyst, AE Ventures and Bob Muglia; launched Dyad 3.0 the same day (Dyad 1.0 June 2025, 2.0 December 2025) — [JuliaHub blog](https://juliahub.com/blog/juliahub-raises-65m-series-b-launches-dyad-3.0)
- Dyad is pitched as "Claude Code for the physical world": autonomous agents connected to physics simulation, controls, safety analysis and embedded code generation; "Spec in. Design out." — [JuliaHub blog](https://juliahub.com/blog/juliahub-raises-65m-series-b-launches-dyad-3.0)
- Method: scientific machine learning (SciML) = physics-based models in a purpose-built modelling language combined with streaming real-world data; neural surrogates; largely automatic creation of model-predictive controllers; automatic control/embedded code generation — [JuliaHub blog](https://juliahub.com/blog/juliahub-raises-65m-series-b-launches-dyad-3.0)
- Operations-stage example: Binnies (water) with Williams Grand Prix Technologies built a pump digital twin from four sensor inputs that predicts pump faults "with over 90% accuracy" (single vendor example, no test detail) — [JuliaHub blog](https://juliahub.com/blog/juliahub-raises-65m-series-b-launches-dyad-3.0)
- Partnership with Synopsys (Nov 2025) to integrate Dyad into Ansys TwinAI for SciML-based hybrid digital twins — [Digital Engineering 24/7](https://www.digitalengineering247.com/article/juliahub-partners-with-synopsys-to-power-sciml-based-digital-twins/news)
- The launch page does not mention CAD files, datasheets or documents as inputs — [JuliaHub blog](https://juliahub.com/blog/juliahub-raises-65m-series-b-launches-dyad-3.0)

**2025–2026 newcomers / adjacent "physics AI" labels**
- Physical Superintelligence launched 1 September 2026 with a $58M seed led by Breakthrough Energy Ventures ("AI-native physics lab", "virtual physicists") — [Unite.AI](https://www.unite.ai/physical-superintelligence-raises-58m-seed-round/)
- Project Prometheus (Bezos-backed) targets AI for engineering and manufacturing in computing, aerospace and automotive — [Wikipedia](https://en.wikipedia.org/wiki/Project_Prometheus_(company)); a ~$12B Series B on 11 June 2026 is reported but flagged as unconfirmed by one roundup — [StartupHub.ai](https://www.startuphub.ai/ai-news/ai-news/2026/physics-ai-industrial-engineering-fifteen-billion-week-2026-06-15) (aggregator)
- Pasteur Labs acquired FOSAI to push AI-driven physics simulation for space/defence — [Digital Engineering 24/7](https://www.digitalengineering247.com/article/pasteur-labs-buys-ai-startup-fosai-to-accelerate-adoption-of-ai-driven-physics-simulation-for-space-defense-applications)

### Inferences
- Inputs for this whole group are CAD/mesh geometry plus solver outputs (and sometimes test data); the output is a fast field/performance prediction or an optimised design. The paying customer is an R&D/simulation department at an OEM (semiconductor equipment, automotive, aerospace). This is a different buyer from a plant maintenance or machine-builder service team.
- Capital is concentrating at the top (PhysicsX $2.4B, Vinci $1.5B) and around semiconductors — far from mid-market factory machinery.
- JuliaHub/Dyad is the closest technical analogue in this group to a "twin from physics + live data that also produces controllers", and it is the best public reference point for what Onyx-style "agents for simulation and control" look like in product form.

### Gaps
- Collimator: no reliable information found on an acquisition or current status in two searches; treat "acquired?" as unresolved.
- Navier AI product/customer details and Emmi AI's round date (researcher recollection: April 2025, unverified here) were not retrieved.
- Pricing: no public pricing found for any company in this group (enterprise contracts).
- Named customers for PhysicsX, Vinci, Luminary were not surfaced in this session.

---

## 2. Who does AI auto-tuning of controllers / servo drives / motion control, or AI-based system identification?

### Takeaway
Drive/CNC vendors already ship auto-tuning inside their own commissioning software (Beckhoff, FANUC, Panasonic, Siemens, Rockwell and others), and the newest versions are branded "AI" — but each works only on that vendor's drives and runs at commissioning time. No independent startup was found that sells vendor-neutral AI servo tuning or system identification; the nearest startups are Neuron Industries (AI-native controller replacing the PLC) and JuliaHub (automatic MPC synthesis), while RL-control startups (Phaidra, Imubit) serve process plants and data centres, not machines.

### Cited Findings
- Auto-tuning routines (step tests, iterative heuristics) have existed for more than a decade but "often require an experienced operator to set initial conditions and refine the auto-tuner's output" — [Machine Design, 17 Nov 2025](https://machinedesign.com/automation-iiot/article/55328343/physical-ai-in-motion-how-machine-learning-drives-next-gen-industrial-automation)
- Panasonic MINAS A7 + PANATERM "precAIse tuning" (2024): vendor claims 45% better positioning settling time than expert manual tuning, in one-tenth of the time — [Machine Design](https://machinedesign.com/automation-iiot/article/55328343/physical-ai-in-motion-how-machine-learning-drives-next-gen-industrial-automation)
- FANUC AI Servo Tuning: resonance fixes that took a day to two weeks are "done in half a day"; FANUC AI Servo Monitor builds a baseline over a few days on local hardware and flags deviations to predict servo/spindle drive failures — [Machine Design](https://machinedesign.com/automation-iiot/article/55328343/physical-ai-in-motion-how-machine-learning-drives-next-gen-industrial-automation)
- Beckhoff TwinCAT 3 Autotuning (TE5960): identifies mechanics and load inertia, sets controller parameters and filters in seconds, results checked in a Bode plot (classical identification, not marketed as ML) — [Beckhoff](https://www.beckhoff.com/te5960)
- Most servo vendors offer autotuning software; "EasyTune" is cited as an AI-driven autotuner honed by machine learning; some tools use AI to retune for a machine reassigned to new tasks or showing wear over time — [Design World](https://www.designworldonline.com/trends-in-software-ecosystems-for-motion/) (page returned 403; from search snippet, vendor of EasyTune not confirmed)
- Siemens positions AI as augmenting classical control (cascaded PID, feed-forward, jerk-limited profiles) with data-driven adaptation; Beckhoff emphasises ML condition monitoring from encoder/IMU/thermistor data; Bosch Rexroth says newer approaches cut commissioning time and manual fine-tuning — [Automation World](https://www.automationworld.com/factory/motion/article/55330964/ai-driven-motion-control-how-machine-learning-optimizes-motors-reduces-downtime-and-cuts-energy-costs)
- Siemens Eigen Engineering Agent (GA at Hannover Messe, April 2026) works inside TIA Portal on PLC, HMI, drive, hardware, network and documentation tasks; Siemens claims 2–5x faster execution and up to 50% higher engineering efficiency (company claims) — [Tarry Singh blog](https://www.tarrysingh.com/blog/hannover-messe-2026-delivered-an-industrial-ai-arms); earlier Industrial Copilots ran on Azure OpenAI, Eigen's models are undisclosed — [PAC analyst note](https://sitsi.pacanalyst.com/hannover-messe-2026-industrial-ai-between-business-value-tech-advancements-and-hype/)
- Analog Devices research (May 2026): an in-context-learning model that learns to control any electric motor from a single run example (research, not a product) — [Analog Devices](https://www.analog.com/en/ai/electric-motor-calibration-breakthrough.html)
- A 2026 academic review covers AI-enabled identification, autonomous tuning and intelligent control of servo systems as a future direction — [Engineering High-Performance Manufacturing review](https://journal.hep.com.cn/ehpm/EN/10.2738/ENGHPM.2026.0011)
- MathWorks R2026a (27 April 2026) added Simulink Copilot and Polyspace Copilot; Copilot answers are grounded in the open model and MathWorks docs — [BusinessWire](https://www.businesswire.com/news/home/20260427271191/en/MathWorks-Brings-Trusted-AI-to-Embedded-Systems-Development-in-MATLAB-and-Simulink-Release-2026a); System Identification Toolbox supports neural ODE / deep-learning models of nonlinear dynamics — [MathWorks docs](https://www.mathworks.com/help/ident/getting-started-1.html?s_tid=CRUX_lftnav)
- Neuron Industries (California): oversubscribed $10M seed (29 Oct 2026). "Cortex" AI industrial controller + "Synapse" environment: engineers describe machine behaviour in plain English, get readable control code and test it before deployment; demoed converting a legacy PLC program on existing equipment with ~3 hours of human-agent engineering and 8 hours downtime — [GlobeNewswire](https://www.globenewswire.com/news-release/2026/10/29/3391788/0/en/neuron-industries-raises-an-oversubscribed-10-million-seed-round-to-cut-industrial-automation-development-from-months-to-days.html) (403 on fetch; from snippet) and [Drives & Controls](https://drivesncontrols.com/us-start-up-raises-10m-to-give-industrial-controls-a-fundamental-rethink/)
- Process-industry AI control (brief): Phaidra raised a $50M+ Series B (Sept/Oct 2025) led by Collaborative Fund with Index, NVIDIA, Sony Innovation Fund, for AI agents that control "AI factory"/data-centre cooling — [AI Insider](https://theaiinsider.tech/2025/10/13/collaborative-fund-leads-phaidras-50m-series-b-to-build-the-ai-factories-of-the-future/). Imubit does closed-loop AI optimisation for hydrocarbon processors; no reliable recent funding data found.

### Inferences
- Auto-tuning is treated by incumbents as a free feature of the drive, not a product. A startup charging for tuning alone competes with "free and already installed".
- The unserved gap is cross-vendor and over-time: nobody found tracks how a tuned axis drifts over months across mixed drive brands. Vendor tools tune once at commissioning; Design World's remark about retuning for wear is the only hint of lifecycle tuning.
- Neuron Industries shows investors will fund an AI attack on the PLC/controls layer for brownfield machines, but its angle is code generation and controller replacement, not a physics twin or health model.

### Gaps
- No vendor-specific 2026 detail found for Rockwell (Kinetix/FactoryTalk) or Bosch Rexroth (ctrlX) AI tuning features.
- No reinforcement-learning servo-tuning startup was found despite three differently-phrased searches; absence is suggestive, not proof.
- Could not confirm who makes "EasyTune" (source page blocked).

---

## 3. Which companies build AI agents/platforms for hardware and test engineers, and how do they differ from a digital twin?

### Takeaway
This is the hottest-funded adjacent category in 2026: Nominal ($3B valuation), Sift, Flow Engineering, Synera, P-1 AI. They are data and workflow layers — they store test telemetry, check requirements, or orchestrate existing tools with agents — and they serve aerospace/defence/automotive R&D and test teams. They do not hold a predictive physics model of an individual machine, which is the core of a digital twin.

### Cited Findings
- **Nominal**: $240M Series C (9 Nov 2026) led by Lightspeed and Insight at $3B valuation, after an $80M Series B-2 led by Founders Fund at $1B in March 2026. Ingests sensor readings, logs, video, simulation results and engineering documentation; "Nominal Analyst" agent investigates test data; 80+ commercial/government customers including five of the seven largest defence contractors; named: Anduril, HII, Hermeus. Digital twins are not mentioned; simulation is only a data source — [SiliconANGLE](https://siliconangle.com/2026/11/09/ai-powered-hardware-testing-and-engineering-startup-nominal-r); [Nominal B-2 release](https://www.globenewswire.com/news-release/2026/03/05/3250350/0/en/Nominal-Valued-at-1B-as-Founders-Fund-Leads-80M-Acceleration-Round.html)
- Nominal says it will extend from test data into an "intelligence platform" with agents spanning design, testing, manufacturing and operations — [Silicon Valley Invest Club summary](https://siliconvalleyinvestclub.com/2026/11/09/nominal-raises-240-million-at-a-3-billion-valuation/) (secondary)
- **Sift**: $42M Series B (24/25 March 2026) led by StepStone with GV, Riot, Fika, Contrary; total $67M; telemetry/observability for mission-critical machines; customers ULA, Astranis, K2 Space, Parallel Systems; supports air-gapped/on-prem — [Sift blog](https://siftstack.com/mission-critical/we-raised-42m-to-replace-the-legacy-tooling-hardware-engineers-still-depend-on); [Pulse 2.0](https://pulse2.com/sift-42-million-series-b/amp/)
- **Flow Engineering**: $50M Series B at $750M valuation (30 Sept 2026) from Valor, Atreides, Sequoia; agents align CAD drawings with requirements, simulation results and test evidence — [TechCrunch](https://techcrunch.com/2026/09/30/valor-atreides-and-sequoia-back-ai-startup-flow-engineering-at-750m-valuation/)
- **Synera** (Bremen): $40M Series B (April 2026); agent teams run across existing engineering tools including simulation; used at NASA, BMW, Airbus, Hyundai — [The Next Web](https://thenextweb.com/news/synera-40m-series-b-agentic-ai-engineering)
- **P-1 AI**: $50M Series A (29 July 2026) led by NEA, total $73M after a $23M seed (2025, Radical Ventures); "Archie" AI engineer for mechanical, electrical, thermal, fluids and systems design at data-centre, automotive, aerospace/defence customers; Jeff Immelt joined the board — [Goodwin](https://www.goodwinlaw.com/en/news-and-events/news/2026/07/announcements-technology-goodwin-advises-p-1-ai-50-million-series-a-financing); [The SaaS News](https://www.thesaasnews.com/news/p-1-ai-raises-50m-series-a/)
- **Foxglove**: $40M Series B (late 2025; older), ~$58M total; data/observability platform for robotics developers — [The Robot Report via reader](https://hn.jakechampion.name/reader/https://www.therobotreport.com/foxglove-raises-40m-scale-data-platform-roboticists); [CB Insights](https://www.cbinsights.com/company/foxglove-studio/financials)
- **Formant**: monitoring/operations infrastructure for robot fleets (no funding data found) — [SignalFire](https://www.signalfire.com/portfolio/formant)
- Chip/PCB agents (brief, out of scope): ChipAgents $134M Series A across two 2026 rounds — [Technologies.org](https://technologies.org/chipagents-secures-50m-series-a1-reinforcing-the-shift-toward-agentic-ai-in-chip-design/); Agentrys $24.5M (Aug 2026) — [Nextronics Times](https://www.nextronicstimes.com/startup/agentrys-raises-24-5-million-to-automate-chip-design-with-ai-agents/)
- Survey context: copilots are far more common than autonomous agents in engineering (67% adoption in requirements engineering to 76% in simulation/CAE), with full autonomy limited by the high-consequence nature of engineering decisions — [SimScale 2026 report press release](https://www.globenewswire.com/news-release/2026/03/24/3261277/0/en/Engineering-AI-Is-Redefining-Product-Design-as-Teams-Test-Nearly-4x-More-Design-Options.html) (vendor-run survey of 350 leaders)

### Inferences
- Difference from a digital twin, in plain words: Nominal/Sift/Foxglove answer "what happened in this test?" from recorded data; Flow/Synera/P-1 answer "does the design meet the spec and can an agent do the engineering chores?"; a digital twin answers "what will this specific machine do next, and what if I change X?" The first two need no physics model of the asset.
- Companies most similar to the Onyx description ("research agents for hardware simulation and control"), ranked by closeness: JuliaHub Dyad (agents + simulation + controller synthesis), P-1 AI Archie, Synera, Rescale's agentic HPC pipeline, Siemens Eigen Engineering Agent, MathWorks Simulink Copilot, Neuron Industries. All are R&D/engineering-desk tools.
- Nominal's stated move toward manufacturing and operations is the main expansion risk from this category, but its installed base is defence/aerospace test ranges, not factory machinery.

### Gaps
- Epsilon3 and Violet Labs: no usable 2026 results in two searches.
- Quilter (PCB layout AI): only an unattributed snippet of a $10M Series A led by Benchmark; not verified.
- No pricing found for Nominal or Sift.

---

## 4. What do the big incumbents offer, and what is their "AI digital twin" claim in plain words?

### Takeaway
Incumbents sell three things under "AI digital twin": (a) fast surrogate/reduced-order models trained on their own solvers (Ansys TwinAI/SimAI, Siemens Simcenter+Altair, NVIDIA PhysicsNeMo/Apollo); (b) photoreal 3D factory scenes fed with live data for layout and virtual commissioning (Siemens Digital Twin Composer, NVIDIA Omniverse, Dassault); and (c) fleet health analytics tied to their own equipment (FANUC ZDT, GE Vernova, AVEVA PI). All require substantial expert setup; none claims to auto-build a machine twin from documents.

### Cited Findings
- **NVIDIA**: GTC 2026 (16–19 March) featured the Omniverse DSX Blueprint (AI-factory twins) and Mega Omniverse Blueprint (test robot fleets in a facility twin before deployment) — [NVIDIA blog](https://blogs.nvidia.com/blog/gtc-2026-virtual-worlds-physical-ai/); FANUC, ABB Robotics, Yaskawa and KUKA are integrating Omniverse libraries and Isaac simulation into their virtual-commissioning tools — [Robotics 24/7](https://www.robotics247.com/article/nvidia-gtc-2026-nvidia-global-robotics-leaders-look-to-take-physical-ai-to-the-real-world)
- NVIDIA Apollo (announced Nov 2025): open physics-AI model family across fluids, structures, electromagnetics, multiphysics, semiconductors, weather; early partners Applied Materials, Cadence, Lam, Luminary Cloud, KLA, PhysicsX, Rescale, Siemens, Synopsys — [NVIDIA blog](https://blogs.nvidia.com/blog/apollo-open-models). A 2026 release expands the NVIDIA Agent Toolkit with PhysicsNeMo and CUDA-X for engineering (body not read) — [NVIDIA IR](https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Expands-NVIDIA-Agent-Toolkit-With-NVIDIA-PhysicsNeMo-and-CUDA-X-Libraries-to-Transform-How-the-World-Engineers-Designs-and-Builds/default.aspx)
- **Siemens**: completed the ~$10B Altair acquisition (simulation, HPC, data science/AI) — [Siemens press release](https://press.siemens.com/global/en/pressrelease/siemens-acquires-altair-create-most-complete-ai-powered-portfolio-industrial-software). Digital Twin Composer (CES 2026): combines 2D/3D twin data with real-time operations data in an Omniverse-based scene; early access; PepsiCo cited with 20% throughput gain, 10–15% lower capex and up to 90% of issues found before build (Siemens figures) — [Siemens press release](https://news.siemens.com/en-us/digital-twin-composer-ces-2026/). Siemens also describes AI reduced-order models trained on high-fidelity simulation data for faster twin predictions — [Siemens whitepaper](https://assets.new.siemens.com/siemens/assets/api/uuid:463d60d3-f14b-46d7-bd52-a944e0597368/LinkedIn-Whitepaper-Twin-Ai-1200x1500px-EN.pdf). Siemens is an investor in PhysicsX — [PhysicsX release](https://physicsx.ai/newsroom/physicsx-announces-300m-series-c-to-accelerate-physics-ai-for-industrial-engineering)
- **Ansys (now Synopsys)**: Twin Builder builds simulation-based twins with "Hybrid Analytics" (ML + physics) for predictive maintenance; deploys to Azure IoT, PTC ThingWorx, SAP — [Ansys Twin Builder](https://www.ansys.com/products/systems/ansys-twin-builder). 2026 R1 added a ROM Wizard in TwinAI, better validation metrics and a Hammerstein LPV ROM — [Ansys 2026 R1 webinar](https://www.ansys.com/webinars/ansys-2026-r1-ansys-digital-twin-whats-new). TwinAI blends physics models with AI and real-world data — [Ansys TwinAI](https://www.ansys.com/products/digital-twin/ansys-twinai)
- **Dassault Systèmes**: 3D UNIV+RSES extends 3DEXPERIENCE into generative AI and "Industrial World Models"; virtual twin concept widened from product to organisation and value model — [CIMdata commentary](https://www.cimdata.com/en/resources/complimentary-reports-research/commentaries/item/29876-virtual-twins-powered-by-ai-dassault-systemes-2026-enovia-user-conference-commentary); at Hannover Messe 2026 it showed NVIDIA physical-AI libraries integrated into factory virtual twins — [Dassault event page](https://myevents.3ds.com/hannover-messe-2026)
- **MathWorks**: Simulink Copilot (R2026a) — [BusinessWire](https://www.businesswire.com/news/home/20260427271191/en/MathWorks-Brings-Trusted-AI-to-Embedded-Systems-Development-in-MATLAB-and-Simulink-Release-2026a)
- **FANUC ZDT (operations-stage, robots)**: 35,000+ robots connected and 2,000+ unplanned-downtime cases prevented as of Dec 2025; collector sends robot controller data to FANUC cloud analytics, which notifies service and customer with recommended actions; covers mechanical, process, system and maintenance health; FANUC controllers only — [FANUC ZDT brochure](https://www.fanucamerica.com/docs/default-source/robotics-files/fanuc-zero-down-time-brochure.pdf); Japanese datasheet cites 40,000+ and an on-prem option — [FANUC datasheet](https://www.fanuc.co.jp/en/product/catalog/pdf/robot/ZDT(E)-05.pdf)
- **PTC, AVEVA, Hexagon, GE Vernova** (low-authority roundup sources; verify before use): PTC launched Creo 13 AI guidance, Windchill AI and ServiceMax AI in 2026 and reportedly sold ThingWorx/Kepware to TPG; AVEVA's twin is built on the PI System historian plus predictive analytics; Hexagon pairs reality capture with HxGN SDx; GE Vernova runs asset-performance twins for power fleets and reportedly sold Proficy to TPG ($600M, closed 2 March 2026) — [AI Digital Twin Company roundup](https://aidigitaltwincompany.com/best-digital-twin-companies-2026/); [Viewpoint Analysis roundup](https://www.viewpointanalysis.com/post/digital-twin-software-options-2026)

### Inferences
- Plain-words version of the incumbent claim: "we already have the physics solver and the CAD; AI makes the model run fast enough to sit next to the live machine." The twin is hand-built by simulation experts per asset type and sold as an enterprise project.
- Robot OEM services (FANUC ZDT and equivalents) are the most direct functional overlap with "health tracking of factory robots", but each is locked to one brand's controller data. Mixed-brand cells and non-robot servo machines are structurally under-served.
- Siemens is the most dangerous incumbent: it owns the drives (SINAMICS), the PLC engineering tool (TIA Portal + Eigen agent), simulation (Simcenter + Altair), the factory twin (Digital Twin Composer) and a stake in PhysicsX.

### Gaps
- ABB, KUKA, Yaskawa robot health services and Siemens drive analytics (e.g. Drivetrain Analyzer/Senseye) returned no results in this session.
- Synopsys/Ansys SimAI specifics and any joint Synopsys roadmap were not found.
- PTC/AVEVA/Hexagon/GE Vernova items are from SEO-style roundups; the TPG transactions in particular need primary confirmation.

---

## 5. Does anyone build twins automatically from datasheets/manuals/drawings using LLMs? Does anyone target machines already running in factories?

### Takeaway
No commercial product was found that reads datasheets/manuals and automatically produces a behavioural (physics) twin of a machine. The idea exists in academic work — LLM agents turning datasheets into Asset Administration Shell data models — but those are structured "nameplate" twins, not simulations. Operations-stage coverage exists, but from a different camp: sensor-based predictive-maintenance companies (Tractian, Augury) and OEM services (FANUC ZDT), none of which builds a physics twin or tracks calibration.

### Cited Findings
- LLM agent system that generates standardised Asset Administration Shell (AAS) digital-twin models from datasheet text, evaluated across several LLMs with RAG; scope limited to sensors, actuators, controllers and network devices — [arXiv 2403.17209](https://arxiv.org/abs/2403.17209v3)
- Related work on LLM agents with digital twins for industrial autonomous systems, tested on documentation from 20 industrial automation components — [arXiv 2606.20761](https://arxiv.org/pdf/2606.20761)
- Proposal to use LLMs + AAS to pull information from manuals, sensors and ERP/MES into standard submodels; tested only on simulated data, industrial-partner data is future work — [Springer chapter](https://link.springer.com/chapter/10.1007/978-3-032-05748-8_50)
- A component maker (Firgelli) publishes a "Digital Twin & AI Data Standard" for linear actuators, i.e. machine-readable datasheets aimed at AI/twin use — [Firgelli](https://www.firgelliauto.com/pages/digital-twin-and-ai-data-standard-for-actuators)
- Nominal ingests "engineering data and documentation tied to the hardware" alongside sensor data, but for analysis of tests, not twin generation — [SiliconANGLE](https://siliconangle.com/2026/11/09/ai-powered-hardware-testing-and-engineering-startup-nominal-r)
- JuliaHub's Dyad takes a written specification in and produces models/controllers ("Spec in. Design out."), and agents scan scientific literature to improve models; datasheets/documents are not named as inputs — [JuliaHub blog](https://juliahub.com/blog/juliahub-raises-65m-series-b-launches-dyad-3.0)
- Operations stage — **Tractian**: $130M Series D (22 Oct 2026) at $1.4B led by Sapphire with M&G Catalyst; ARR passed $100M in Sept 2026 (~90% YoY); own sensors plus AI agents for failure detection, root-cause analysis and repair recommendations, queryable in natural language — [Tractian blog](https://tractian.com/en/blog/tractian-raises-series-d-to-scale-physical-ai); [Dealroom](https://dealroom.co/news/165332-tractian-crosses-100m-arr-alongside-130m-series-d/)
- Operations stage — **Augury**: $75M Series F (Feb 2025; older) at $1B+ valuation led by Lightrock, for AI that detects malfunctions in factory machines — [BusinessWire](https://www.businesswire.com/news/home/20250219700559/en/Augury-Announces-$75-Million-of-Funding-and-Maintains-$1B-Valuation-as-it-Accelerates-Leadership-in-Industrial-AI-Solutions); later launched an AI monitor for low-RPM machinery — [Drives & Controls](https://drivesncontrols.com/first-ai-monitor-for-low-rpm-machinery-follows-75m-injection/)
- Operations stage — **Syncrowin** (Australia): $3M pre-seed (Oct 2026) for an equipment-health platform combining sensor telemetry, anomaly detection and maintenance logs — [Tveniu](https://tveniu.com/en/news/industrial-ai-startup-syncrowin-bags-3-million-pre-seed-for-predictive-maintenance/)
- Operations stage — FANUC ZDT (robots, own brand only) — [FANUC brochure](https://www.fanucamerica.com/docs/default-source/robotics-files/fanuc-zero-down-time-brochure.pdf); FANUC AI Servo Monitor (servo/spindle drives) — [Machine Design](https://machinedesign.com/automation-iiot/article/55328343/physical-ai-in-motion-how-machine-learning-drives-next-gen-industrial-automation)
- Commissioning stage — realvirtual runs a cell's PLC program on a virtual Bosch Rexroth ctrlX CORE while robot and plant stay simulated, and mentions AI-assisted PLC porting — [realvirtual blog](https://realvirtual.io/en/blog/)
- Market signal: one funding analysis says digital-twin money is concentrating on operational products that connect real-world data with monitoring, simulation, prediction and optimisation — [New Market Pitch](https://newmarketpitch.com/blogs/news/digital-twin-funding-analysis) (aggregator)

### Inferences
- "Twin from documents + live data" appears to be open commercial whitespace as of December 2026; the nearest evidence is academic (AAS generation) and it stops at static data models. This is a differentiator but also a warning: nobody has yet shown documents alone yield a twin accurate enough to predict behaviour.
- The operations-stage incumbents the new startup would actually meet in a factory are Tractian/Augury (bolt-on vibration sensors, rotating equipment, statistical health models) and OEM services. Their weak spot relative to the idea: they do not model servo axes/kinematics, do not use the controller's own signals across brands, do not do virtual testing, and do not track calibration. Repair recommendations exist (Tractian) but an explicit repair-vs-replace economic decision was not found anywhere.
- Calibration tracking for robots/servo machines did not surface in any source — either a genuine gap or a niche served by metrology vendors not captured here.

### Gaps
- No search surfaced a startup explicitly doing LLM-generated simulation models from PDFs; three phrasings tried. Stealth companies would not appear.
- Did not verify whether Tractian/Augury ingest PLC/drive data or only their own sensors.
- Robot-calibration tracking vendors (metrology side) were not researched.

---

## 6. What are the common weaknesses and complaints?

### Takeaway
The recurring complaints are: surrogates need many expensive simulation runs and only work inside a narrow design family; auto-tuners and physical-AI tools still need experts; results are vendor-reported with little independent validation; and true autonomy is rare because engineering errors are costly.

### Cited Findings
- Experts decline to state how many simulations are "enough" to train a reliable reduced-order model, and the time to build a surrogate "should not be underestimated"; expensive runs force accuracy trade-offs — [Digital Engineering 24/7](https://www.digitalengineering247.com/article/read-this-before-you-develop-a-surrogate-simulation-model/cfd)
- A team's attempt at one surrogate covering many valve types failed ("the AI model got confused"); they had to build narrower per-family models — [Engineering.com](https://www.engineering.com/?p=151175)
- No common reporting standard for surrogate models; few papers report how data were sampled, whether uncertainty was quantified, or how limitations were handled, which makes reliability hard to assess in high-stakes use — [arXiv 2502.06753](https://arxiv.org/html/2502.06753v3)
- Explainability methods struggle with engineering constraints such as correlated inputs, dynamical systems and strict reliability requirements — [arXiv 2604.14240](https://arxiv.org/html/2604.14240)
- Only 8% of surveyed organisations say surrogate-type AI models are extensively deployed in workflows; copilots dominate over autonomous agents — [Manufacturing Dive on SimScale survey](https://www.manufacturingdive.com/news/ai-improving-engineering-productivity-as-adoption-accelerates-simscale/815883)
- Auto-tuning "often require[s] an experienced operator"; sim-to-real gap named as the obstacle for RL trained in digital twins; robotics foundation models "may require AI and robotics experts to exploit in their present form" — [Machine Design](https://machinedesign.com/automation-iiot/article/55328343/physical-ai-in-motion-how-machine-learning-drives-next-gen-industrial-automation)
- Headline numbers are vendor claims without independent benchmarks: Siemens Eigen (2–5x, 50%, 80%) — [Tarry Singh blog](https://www.tarrysingh.com/blog/hannover-messe-2026-delivered-an-industrial-ai-arms); Siemens/PepsiCo figures — [Siemens](https://news.siemens.com/en-us/digital-twin-composer-ces-2026/); JuliaHub ">90%" from a single example — [JuliaHub blog](https://juliahub.com/blog/juliahub-raises-65m-series-b-launches-dyad-3.0); Panasonic 45% — [Machine Design](https://machinedesign.com/automation-iiot/article/55328343/physical-ai-in-motion-how-machine-learning-drives-next-gen-industrial-automation)
- Vendor lock-in: OEM health services work only on the OEM's controllers (FANUC ZDT supports R-30iA/iB/iB Plus) — [FANUC](https://www.fanucamerica.com/products/robots/zdt-zero-down-time)

### Inferences
- Long sales cycles and expert dependence are implied by the customer lists (Fortune 100, defence primes, semiconductor OEMs) and by the absence of any public pricing; no source stated sales-cycle length directly.
- The "narrow model" problem (valve example) applies directly to machine twins: a twin generalising across robot brands/axes from documents alone should be expected to face the same failure mode unless anchored by live data per asset.
- Because nearly all performance evidence in this market is self-reported, a new entrant offering verifiable before/after accuracy on a customer's own machine would stand out.

### Gaps
- No independent accuracy benchmarks or customer complaints (reviews, forum threads) were retrieved for specific vendors.
- No direct evidence on sales-cycle length, churn or pricing.
- SimScale report's "barriers" section content was not retrieved (only headline stats).

---

## 7. Compact comparison table

### Takeaway
Nothing found matches the new startup's full combination (document-built + live-data twin of factory robots/servo machines, used in operation for virtual testing, health, calibration and repair-vs-replace). Closest by use case are brand-locked OEM health services and sensor-based predictive-maintenance scale-ups; closest by technology is JuliaHub Dyad and Ansys TwinAI.

### Cited Findings
Sources for each row are the citations in sections 1–5. "Closeness" is the researcher's judgment (inference), not a sourced fact.

| Company | What it does in one plain sentence | Inputs | Method | Machine life stage | Funding / status | Closeness to new startup and why |
|---|---|---|---|---|---|---|
| JuliaHub (Dyad 3.0) | AI agents build physics+data models of systems and generate their controllers | Written spec, sensor streams, lab test data | Hybrid: equation-based models + SciML, neural surrogates, auto MPC | Design mainly; one operations example (pumps) | $65M Series B Apr 2026 | Medium-high: hybrid twin + control + live data, but engineer-desk tool, no datasheet ingestion, not robots/servos |
| Ansys TwinAI / Twin Builder (Synopsys) | Turns simulation models into fast twins fused with sensor data | Simulation models, sensor data | Hybrid ROM + ML | Design to operation | Incumbent | Medium-high: same "hybrid twin in operation" claim, but expert-built per asset, enterprise projects |
| FANUC ZDT / AI Servo Monitor | Watches FANUC robots/drives and warns before failure | Robot controller and servo data | Cloud/edge analytics, learned baselines | Operation | Incumbent; 35k–40k robots | High on use case (robot/servo health), low on openness: FANUC-only, no twin, no virtual testing |
| Tractian | Sensors plus AI agents that diagnose machine faults and recommend repairs | Own vibration/condition sensors, maintenance data | ML on real sensor data + LLM agents | Operation | $130M Series D Oct 2026, $1.4B, >$100M ARR | Medium-high: same buyer and health/repair job; no physics twin, no servo/kinematics, no calibration |
| Augury | AI machine-health monitoring for factory equipment | Own sensors | ML on real sensor data | Operation | $75M Series F Feb 2025, ~$1B | Medium: same buyer; rotating equipment focus |
| Siemens (Eigen agent, Digital Twin Composer, Simcenter/Altair, drives) | Full stack from drive tuning to factory-scale 3D twins with live data | CAD, PLC projects, simulation, plant data | Physics solvers, ROMs, LLM agents, Omniverse | Design, commissioning, some operation | Incumbent; Altair ~$10B | Medium: owns every layer but Siemens-centric and project-heavy |
| NVIDIA (Omniverse, Isaac, PhysicsNeMo/Apollo) | Tooling others use to build factory twins and physics surrogates | USD/CAD scenes, simulation data | Neural surrogates, simulation, RL | Design and commissioning | Platform | Low-medium: enabler/possible supplier, not a product competitor |
| Neuron Industries | AI-native controller that writes and tests machine control code from plain English | Plain-English behaviour, legacy PLC code | LLM code generation + pre-deployment testing | Commissioning / retrofit | $10M seed Oct 2026 | Medium: same machines and brownfield angle; controls replacement, not twin/health |
| Drive vendors' auto-tuning (Beckhoff TE5960, Panasonic precAIse, FANUC AI Servo Tuning, others) | One-click tuning of that vendor's servo axis | Axis excitation/response data | Classical identification, some ML | Commissioning | Bundled features | Medium on the tuning slice only; single-vendor, one-time |
| PhysicsX | Neural "large physics models" that replace slow simulation for design teams | CAD, simulation data, some real data | Neural nets trained on simulation (+ real data) | Design; claims operations twins | $300M Series C Jun 2026, $2.4B | Low-medium: R&D buyer, component physics, not machine-level operations |
| Vinci | AI-native simulation platform starting with semiconductors | Design geometry/physics | AI-native computational platform | Design | $250M Series B, $1.5B | Low |
| Neural Concept | AI surrogate + generative design for product engineering | CAD, simulation data | 3D deep learning trained on simulations | Design | $100M Series C Dec 2025 | Low |
| Luminary Cloud | Cloud simulation that also trains physics-AI models | CAD, simulation | GPU solvers + neural surrogates | Design | $72M Series B Sep 2025 | Low |
| Emmi AI / Navier AI / BeyondMath / SimScale / Quanscient | Fast AI or cloud simulation for CFD/multiphysics | CAD, simulation data | Neural surrogates / cloud solvers | Design | Seed to Series C | Low |
| Rescale | Cloud HPC platform adding AI physics and agentic simulation workflows | Solver jobs, simulation data | HPC + surrogates + agents | Design | $115M Series D 2025; DOE grant 2026 | Low |
| Monumo | AI-optimised electric motor designs | Motor design parameters | Simulation + optimisation/ML | Design | £10.5M seed 2024 | Low: motors, but design-stage only |
| P-1 AI (Archie) | AI "engineer" that does multi-discipline hardware design tasks | Engineering artefacts, specs | LLM agent trained on engineering data | Design | $50M Series A Jul 2026 | Low-medium: agent pattern similar to Onyx; no operations |
| Synera / Flow Engineering | Agents that orchestrate engineering tools / check designs against requirements | CAD, requirements, simulation results | LLM agents over existing tools | Design | $40M B / $50M B at $750M | Low |
| Nominal / Sift | Stores and analyses hardware test telemetry with AI | Sensor logs, video, sim results, documents | Data platform + LLM analyst | Test/validation; Nominal aiming at operations | $240M C at $3B / $42M B | Medium-low: could expand toward operations; no asset physics model; defence/aerospace base |
| MathWorks | Modelling, system identification and control-design toolchain with new copilots | Models, measured I/O data | Equations, system ID (incl. neural ODE), LLM copilot | Design | Incumbent | Low-medium: the manual toolchain the startup would automate |
| Phaidra / Imubit | AI closed-loop control for data centres / process plants | Plant historian data | RL / deep learning on real data | Operation | Phaidra $50M+ Series B 2025 | Low: proves operations-stage AI control sells, but different asset class |

### Inferences
- Positioning implication: the startup sits between two camps that do not currently overlap — physics-AI/agent companies (design stage, document/CAD-rich, no live machines) and machine-health companies (operation stage, sensor-rich, no physics or documents). The whitespace is real, but each camp could extend toward it (Nominal and PhysicsX both state operations ambitions; Tractian brands itself "physical AI").
- The most credible near-term head-on competitor on the shop floor is the robot/drive OEM's own service contract, so multi-brand coverage and non-robot servo machines are the natural wedge.

### Gaps
- Table rows for PTC, AVEVA, Hexagon, GE Vernova, ABB, KUKA omitted because sourcing in this session was too weak to characterise their method reliably.
- Closeness ratings are judgment calls and should be revisited once the Onyx-specific research is merged.
