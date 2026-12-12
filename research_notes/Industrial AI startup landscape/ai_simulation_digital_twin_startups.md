# AI simulation, physics-AI and industrial digital-twin startups — landscape notes

State as of 11 December 2026. Researcher notes for the report writer. Self-contained.

**How to read these notes**

- "Confirmed" = stated on a page I fetched this round (company site, press article, list page). The source link sits next to the claim.
- "Aggregator" = the figure comes from a funding tracker or list page (newmarketpitch, Tracxn, Caplight, CB Insights snippets). Treat as approximate.
- "(mem.)" = from my own background knowledge, NOT re-verified this round. Use with care or re-check.
- "Inference" = my reading, not a sourced fact.
- Company claims (ROI, accuracy, revenue) are the company's own unless I say otherwise.
- Important limit: the web-search budget for this session ran out after about 30 searches. Everything after that came from fetching specific pages directly (company sites, articles and list pages already surfaced). This narrows coverage; see section D.

---

## (A) Long list

### Takeaway

I found well over 90 companies. Almost all sit in one of five boxes: (1) neural surrogates for design simulation, (2) simulators for training and testing robot AI, (3) 3D "visual" factory twins built from scans, (4) AI on live plant data (process plants and rotating machines, not robots), (5) robot-cell software where the twin is a programming and commissioning tool. I found no funded startup whose product is a living, per-machine twin of a 6-axis robot arm built from datasheets plus live controller data and used for health, energy, calibration and repair-vs-replace decisions.

### A1. Already known from round one (one line each, no depth; only status changes noted)

| Name | One line | Status change found this round | Source |
|---|---|---|---|
| PhysicsX | Neural surrogates for engineering simulation | $300M Series C at $2.4B valuation, June 2026; ~$50M revenue expected 2026; 300+ staff | [Contrary Research](https://research.contrary.com/report/physicsx) |
| Vinci | Physics foundation model, thermal/fluid for chips | $250M Series B at $1.5B, Oct 2026; $296M total | [Contrary Research](https://research.contrary.com/report/physicsx) |
| Neural Concept | Engineering AI linked to CAD, early design | $100M Series C, Dec 2025; $136.8M total | [Contrary Research](https://research.contrary.com/report/physicsx) |
| Luminary Cloud | Pre-trained physics models (SHIFT) | $72M Series B Sept 2025; Private Cloud product Feb 2026 | [Contrary Research](https://research.contrary.com/report/physicsx) |
| Emmi AI | Real-time AI simulation | **Acquired by Mistral AI, May 2026** | [Contrary Research](https://research.contrary.com/report/physicsx) |
| Navier AI | AI CFD | Not re-checked | — |
| Quanscient | Cloud multiphysics | Not re-checked | — |
| Monumo | AI motor design | Not re-checked | — |
| SimScale | Cloud simulation | Not re-checked | — |
| Rescale | Cloud HPC for simulation, now surrogate tooling | $115M Series D Apr 2025; $272.8M total | [Contrary Research](https://research.contrary.com/report/physicsx) |
| BeyondMath | Foundational physics model | $10M seed extension Feb 2026; $20.3M total | [Contrary Research](https://research.contrary.com/report/physicsx) |
| JuliaHub (Dyad) | Agentic system modelling for industrial twins | $65M Series B, 30 Apr 2026, led by Dorilton; Dyad 3.0 | [SiliconANGLE](https://siliconangle.com/2026/04/30/agentic-engineering-startup-juliahub-lands-65m-automate-design-testing-industrial-products/) |
| Parallax Worlds | Robot stress-testing in hyper-real twins | $4M seed Nov 2025, $4.9M total | [Automate.org](https://www.automate.org/news/parallax-worlds-raises-4-9m-to-stress-test-robots-before-they-hit-the-factory-floor) |
| Cyberwave | Twin infrastructure for physical AI | $7.7M seed Oct 2025 (aggregator) | [newmarketpitch](https://newmarketpitch.com/blogs/news/digital-twin-top-startups-fundraising) |
| MetAI | AI-generated factory twins, controller simulator | $4M seed Jan 2025 (aggregator) | [newmarketpitch](https://newmarketpitch.com/blogs/news/digital-twin-top-startups-fundraising) |
| Falkor | Industrial work-surface twin for process plants | **Falkor is the renamed Kongsberg Digital** ("Kongsberg Digital is now Falkor"; legal entity Falkor AS; rename date not stated; kongsbergdigital.com redirects to falkor.com). So the "Kongsberg Digital" lead and "Falkor" are the same company. | [falkor.com](https://falkor.com/) |
| Onyx Robotics | Covered in round one | Not re-checked | — |

### A2. New and verified companies

Columns: name | country | founded | funding / stage | what it does | how the twin or simulator is built (inputs → method → output) | life stage | live machine data? | robots / servo machines? | relevance | source.

#### Group 1 — Simulators and data for robot AI (sim-to-real)

| Name | Country | Founded | Funding / stage | What it does | How it is built | Stage | Live data? | Robots? | Rel. | Source |
|---|---|---|---|---|---|---|---|---|---|---|
| Antioch | US (New York) | ~2025 (inferred from Dec 2025 pre-seed) | $4.25M pre-seed Dec 2025; $8.5M seed Apr 2026 at $60M valuation; $32M Series A Sept 2026 led by Greylock; ~$40.5M total | Cloud simulation so robot teams test thousands of cases before touching hardware | Customer's robot geometry + sensor layout + software stack → built on NVIDIA / World Labs models with Antioch libraries, then "hardware-calibrated" against real test data, with learned components → many parallel virtual robot instances | Design / pre-deployment testing | Uses real logs to calibrate, not a continuous live link (inference) | Yes, but focus is perception systems: vehicles, farm and construction machines, drones | **High** | [TechCrunch](https://techcrunch.com/2026/04/16/this-simulation-startup-wants-to-be-the-cursor-for-physical-ai/), [TNW](https://thenextweb.com/news/antioch-32m-series-a-greylock-physical-ai-simulation), [SiliconANGLE](https://siliconangle.com/2026/09/08/antioch-raises-32m-to-move-robot-testing-into-simulation/) |
| Lightwheel | China (Beijing) / US | 2023 (mem.) | RMB 1B (~$145M) strategic round Mar 2026; further round mid-2026 (Tracxn lists $148M Series B, 23 Jun 2026); total ~$293–298M (aggregators; valuation figures conflict) | Sim assets, human demonstration data and evaluation for robot training | Artists/pipeline build physically accurate "SimReady" assets and scenes → used in NVIDIA Isaac → synthetic behaviour data + RoboFinals evaluation | Robot AI training | No | Yes (robot learning), not machine health | Medium | [lightwheel.ai](https://www.lightwheel.ai/), [EqualOcean](https://www.equalocean.com/news/2026031121786-light-wheel-intelligence-raises-rmb-1b-build-physical-ai-infrastructure), [Tracxn](https://tracxn.com/d/companies/lightwheel/__zX7qXBLiYJVc6uxbnoX-UtYJqBmD19wVNEiIbV6LTBA) |
| Genesis AI | US / France | 2024–25 (mem.) | $105M seed Jul 2025 (Eclipse, Khosla); $500M Series A at $3.5B, 17 Nov 2026 | Robot foundation model, now full-stack with own hardware | Own physics engine generates synthetic data + human glove data → trains robot model | Robot AI training | No | Yes | Low–Med | [TechCrunch](https://techcrunch.com/2026/11/17/genesis-ai-raises-500-million-to-deploy-electric-glove-wearing-robots/), [Robotics 24/7](https://www.robotics247.com/article/genesis-ai-announces-500m-series-a-at-3.5b-valuation) |
| Physicl | Not stated (founder previously ran nfinite) | Not stated | $10M seed, Nov 2026, led by Inovia | High-fidelity 3D scenes for robot and world-model training | "Unstructured, incomplete" real-world info → pipeline → 3D scenes with correct geometry, materials, physics; Studio product has 10,000 environments, 100,000 assets | Robot AI training | No | Indirect | Low | [TechCrunch](https://techcrunch.com/2026/11/06/physicl-raises-10m-to-make-the-digital-world-real-enough-for-robots/) |
| Duality AI | US | 2018 (mem.) | ~$15M total, Series A Dec 2021 (aggregators conflict; no 2026 round found) | "Digital twin simulator" (Falcon) for testing AI robots and autonomy | Catalogue of sim-ready "system, item and space twins" in an Unreal-based editor; virtual sensors tuned to match observed data; Falcon 6.4 adds an editor agent | Design / validation | Tunes twins to observed data (not continuous) | Robots and autonomy; P&G manufacturing vision case | Medium | [duality.ai](https://www.duality.ai/), [Caplight](https://www.caplight.com/company/duality) |
| Zeromatter | US (Mountain View) | Not stated | Not found | Physics-based sensor simulation for autonomy and robots | In-house physics engine for camera, lidar, radar, IR; co-simulation with customer models in their cloud | Design | No | Robots, drones, vehicles | Low | [zeromatter.com](https://www.zeromatter.com/) |
| Vsim | UK (Manchester) | ~2022–23 (mem.) | $21.5M round led by EQT Ventures, ~$24M total, ~$100M valuation (Sept 2024; **older info**) | New real-time physics engine for robot training | Founders built NVIDIA simulation tech; details stealth | Robot AI training | No | Yes | Low | [TechCrunch](https://techcrunch.com/2024/09/25/vsim-founded-by-nvidia-alums-raises-21-5m-for-robotics-simulation-tech) |
| Bifrost AI | Not stated | Not stated | Amount not stated; backers include Sequoia, Lux, Airbus Ventures | Synthetic 3D data and policy benchmarking for physical AI | Library of 3D assets → generated labelled scenes (RGB, IR, depth) | Robot AI training | No | Indirect | Low | [bifrost.ai](https://www.bifrost.ai/) |
| General Robotics (ex-Scaled Foundations) | US | 2023 (mem.) | Khosla + E14 (2023); Accenture invested 14 Apr 2026 (amount undisclosed) | "GRID" intelligence layer to deploy AI on any robot | Orchestrates foundation models with simulation (AirGen, Isaac Sim) and real data | Development / deployment | Partly | Yes | Low–Med | [generalrobotics.company](https://www.generalrobotics.company/), [NVIDIA docs](https://docs.nvidia.com/learning/physical-ai/going-further-with-robotics/latest/develop-simulate-and-deploy-intelligence-with-general-robotics/index.html), [GeekWire](https://www.geekwire.com/2023/chatgpt-for-robots-microsoft-vets-lead-new-startup-that-helps-create-instructions-for-machines/) |
| Microagi | Germany (Munich) | 2025 | $55M seed, Jul 2026, led by Hummingbird (claimed largest German seed) | Data layer ("Atlas") that adapts partner robot models to a specific factory | Factory recordings from own capture hardware → "multiplied" (method not explained; one source says expanded in simulation) → fine-tune partner models → keeps learning from floor data | Robot deployment | Yes (post-deployment loop) | Yes, factory robots | Medium | [SiliconANGLE](https://siliconangle.com/2026/07/16/microagi-nabs-55m-teach-factory-robots-work/), [Sifted](https://sifted.eu/articles/munich-robotics-startup-microagi-raises-55m-germanys-largest-ever-seed-round) |
| Outworld Labs | US (YC F2026) | 2026 | YC | Physics-engine sim platform for training/evaluating robot foundation models | Own physics engine; augments real data via large-scale sim | Robot AI training | No | Yes | Low | [YC robotics directory](https://www.ycombinator.com/companies/industry/robotics) |
| Moving Atoms | US (YC S2026) | 2026 | YC | Action-conditioned video model that simulates robot actions | Learned world model pre-trained on video | Robot AI training | No | Yes | Low | [YC robotics directory](https://www.ycombinator.com/companies/industry/robotics) |
| Faraday | US (YC F2026) | 2026 | YC | Builds RL environments from an industrial customer's workflows to train agents | Customer workflows → simulated environment | Training | Unknown | No | Low | [YC industrials directory](https://www.ycombinator.com/companies/industry/industrials) |
| Simantic | Canada (Waterloo) | 2025 | ~$600K; YC F2026 | Hardware simulation so engineers and AI validate firmware before hardware exists | Virtual hardware environments (detail thin) | Design | No | Embedded systems | Low–Med | [Dealroom](https://dealroom.co/news/142509-waterloo-student-startup-simantic-raises-600k-joins-y-combinator/) |

#### Group 2 — Robot-cell software where the twin is a programming / commissioning tool

| Name | Country | Founded | Funding / stage | What it does | How it is built | Stage | Live data? | Robots? | Rel. | Source |
|---|---|---|---|---|---|---|---|---|---|---|
| Wandelbots | Germany (Dresden, mem.) | 2017 (mem.) | ~$123M raised (third-party figure); no 2026 round found | Vendor-neutral robot operating system (NOVA) + cloud | "Virtual robots" in simulated cells; NVIDIA Omniverse / Isaac Sim extension; at Hannover Messe 2026 used Omniverse NuRec to digitise real facilities; links simulation to shop floor "for continuous refinement" | Commissioning + operation (control) | Yes: PROFINET, Modbus TCP, OPC UA; NOVA Cloud collects production data | **Yes: UR, ABB, KUKA, FANUC, Yaskawa, Stäubli logos** | **High** | [NOVA page](https://www.wandelbots.com/nova-platform), [NVIDIA blog](https://blogs.nvidia.com/blog/ai-manufacturing-hannover-messe/), [RAISE list](https://www.raisesummit.com/post/20-physical-ai-companies-to-watch-in-2026) |
| Sunrise Robotics | Slovenia (Ljubljana) | ~2023–24 (inferred) | $8.5M seed Jun 2025 (Plural); $40M Series A, 1 Dec 2026 (Atomico) | Standard dual-arm robot cell for high-mix factories | Builds a virtual replica of each customer workstation → trains the cell's AI in that simulation → over-the-air updates, fleet learning | Commissioning + operation | Yes (fleet learning) | **Yes (own cells)** | **High** | [Dealroom](https://dealroom.co/news/177446-sunrise-robotics-raises-40m-series-a-led-by-atomico-to-scale-autonomous-robot-cells-for-european-factories), [Tech.eu](https://tech.eu/2025/06/13/sunrise-robotics-emerges-from-stealth-with-85m-to-democratise-factory-automation/) |
| Intrinsic | US | 2021 (mem.) | Was Alphabet "other bet"; **joined Google 25 Feb 2026** (no price) | Flowstate: web development environment + simulation engine for robot apps | Modular "skills", simulation-to-production pipeline | Commissioning | Limited | Yes | Medium (now a big-tech unit) | [TechCrunch](https://techcrunch.com/2026/02/25/alphabet-owned-robotics-software-company-intrinsic-joins-google), [SiliconANGLE](https://siliconangle.com/2026/06/22/intrinsic-unveils-next-gen-accessible-automated-industrial-ai-robotic-assembly/) |
| Fuzzy Logic Robotics | France (mem.) | 2018 (mem.) | Not found this round | "Physical AI" for industrial robots: WeldMate welding, Fuzzy Studio simulation, universal real-time control, MCP gateway for AI agents | Component library of interactive robot twins; scan part → pick seams → generate path | Commissioning + control | Real-time control | **Yes, brand-agnostic** | Medium–High | [flr.io](https://www.flr.io/) |
| ProtoTwin | UK (London) | 2023 | Not found | Browser-based simulation of machines and robots to test control logic | CAD import (Onshape / files) → assign behaviours → script control logic → deterministic real-time physics; mentions "post-deployment digital twins" | Design / commissioning | Not described | Yes (machines, robots) | Medium | [prototwin.com](https://prototwin.com/), [StartUs Insights](https://www.startus-insights.com/innovators-guide/digital-twin-startups-for-industry-4-0/) |
| Twin Robotics | France | 2020 | Not found | Twin software for robot cells and non-destructive testing | CAD input + path planning + sensor modelling + calibration → simulated cell | Commissioning | Not described | Yes | Medium | [StartUs Insights](https://startus-insights.com/innovators-guide/digital-twin-startups-to-watch) |
| Simumatik | Spain / Sweden (not stated) | Not stated | Now "a Virtualware product" (site footer) | Virtual-commissioning twins for industry and education | Component-based emulation (detail not on page) | Commissioning, training | No | Machines | Low–Med | [simumatik.com](https://simumatik.com/) |
| MetAI | Taiwan | — | See A1 | — | — | — | — | — | — | — |
| Odin Robotics | US (YC F2026) | 2026 | YC | OS connecting robots to factory machines and data | Not described | Operation | Yes | Yes | Low–Med | [YC industrials directory](https://www.ycombinator.com/companies/industry/industrials) |

#### Group 3 — Robot and machine operations: debugging, health, service (closest to the new startup's "operate" side)

| Name | Country | Founded | Funding / stage | What it does | How it works | Stage | Live data? | Robots? | Rel. | Source |
|---|---|---|---|---|---|---|---|---|---|---|
| Alloy Robotics | Australia (Sydney) / US | 2025 | $8M seed at $80M valuation, Aug 2026 (Square Peg); ~$10.5M total | AI agents that find root causes of robot-fleet failures | Fleet logs, telemetry, video, sensor data + Slack/Jira context → agents search for anomalies, regressions, repeat failures; MCP server for coding agents | Operation (engineering debugging) | **Yes** | Yes: drones, humanoids, ag, maritime; ~1,000 robots supported; not factory arms specifically | **High** | [Pulse 2.0](https://pulse2.com/alloy-robotics-raises-8-million-at-80-million-valuation-to-help-engineers-debug-robot-fleets-with-ai-agents/?noamp=mobile) |
| Mantle Machines | US (YC F2026) | 2026 | YC | Field service for automated machines: technicians + AI | **Ingests manuals, tickets, logs, operating procedures**; keeps each unit's configuration and repair history; connects telemetry where available → AI triage and diagnosis → guided local technician | Operation (maintenance) | Where available | Automated machinery generally | **High** (documents + data record per machine; sold as service) | [Fondo launch post](https://fondo.com/blog/mantle-machines-combines-field-technicians-with-ai-maintenance-operations) |
| Rotomate | Finland (Helsinki) | 2024 | €2.1M pre-seed, Jun 2026 (Kvanted) | "AI reliability engineer": recommendations instead of alarms | Machine + operational data + maintenance records → root cause and suggested action | Operation | Yes | Rotating equipment in heavy industry (Metsä, SSAB, Aurubis), not robots | Medium–High | [TNW](https://thenextweb.com/news/rotomate-pre-seed-funding-industrial-ai) |
| Roboworx | US | Not stated | Not a VC story found | Robot field-service company; added predictive analytics to its Robot Service Manager (Feb 2026) | Past service records + telemetry + usage counters (cycles, distance) → ML flags parts likely to fail | Operation | Partly | Service robots, AMRs (not factory arms) | Medium | [RoboticsTomorrow](https://www.roboticstomorrow.com/news/2026/02/11/roboworx-adds-ai-powered-predictive-analytics-to-robot-service-manager/26133/) |
| Oxmaint | US (Sunnyvale) | Not stated | Maintenance-software vendor (not a deep-tech startup) | Markets "digital twin predictive maintenance" for industrial robots | Claims: OEM data → physics kinematic/dynamic model per axis, gear train, bearing + thermal and fatigue models + ML on failure history; robot controller data via OPC-UA/MQTT/OEM API plus 3–5 added sensors → RUL for gearboxes, bearings, servo motors, cables, brakes → auto work orders | Operation | Claimed | **Claims FANUC, ABB, KUKA, Yaskawa, UR** | **High as a claim; no customers, case studies or method shown** | [Oxmaint article](https://oxmaint.com/article/digital-twin-predictive-robot-failure-2026) |
| Augury | US / Israel | 2011 (mem.) | $75M at $1B+ valuation, Feb 2025 | Machine-health AI for plants, now "Operations Agent" and "Reliability Agent" | Own vibration/IoT sensors + plant data → "context graph" → ranked alerts with root cause and fix; human analysts in the loop | Operation | Yes | **No robots**; rotating equipment (motors, pumps, gearboxes, fans, compressors) | Medium (benchmark for PdM) | [augury.com](https://www.augury.com/), [TechCrunch](https://techcrunch.com/2025/02/19/augury-raises-73m-on-a-1b-valuation-for-ai-to-detect-malfunctions-in-factory-machines) |
| Pairio | US (YC S2026) | 2026 | YC | Technician takes a photo of a broken machine; AI searches thousands of manual pages | Manuals → retrieval | Operation (repair) | No | Any machine | Low–Med | [YC](https://ycombinator.com/companies/pairio) |
| Viam | US | 2020 (mem.) | Not checked | Platform to build, deploy and operate robots and machines; fleet monitoring, OTA | Common APIs across vendor arms, cameras, sensors | Operation | Yes | Yes (arms APIs); no predictive maintenance stated | Low–Med | [viam.com](https://www.viam.com/) |
| Foxglove | US | 2021 (mem.) | Not checked this round | Data platform for physical AI: recordings, visualisation, search | Robot/sim recordings indexed by device, time, topic | Development / operation | Yes (logs) | Yes; no twin or health feature | Low–Med | [foxglove.dev](https://foxglove.dev/) |
| Deploy Robotics / Asim | US (YC F2026) | 2026 | YC | Real-time failure catching with teleop hand-off / independent robot crash testing | — | Operation / testing | Yes / No | Yes | Low | [YC robotics directory](https://www.ycombinator.com/companies/industry/robotics) |

#### Group 4 — "Physical AI foundation model for sensor data" and "world model for industry"

| Name | Country | Founded | Funding / stage | What it does | How it works | Stage | Live data? | Robots? | Rel. | Source |
|---|---|---|---|---|---|---|---|---|---|---|
| Archetype AI | US | 2023 (mem.) | $13M seed Apr 2024 (Venrock); $35M Series A, 20 Nov 2025 (IAG Capital, Hitachi Ventures; Bezos Expeditions, Amazon Industrial Innovation Fund, Samsung Ventures). Totals conflict across trackers ($35M vs $83M) | "Newton": one foundation model trained directly on sensor signals; "Newton Agents" for industrial monitoring (launched Jun 2026) | Multi-sensor time series → pre-trained model fuses them → agents: anomaly discovery, operating-state monitoring, rare-event detection, root cause, remaining useful life; runs edge / on-prem / air-gapped | Operation | **Yes** | Not mentioned; machines and assets generally | **High** | [archetypeai.io](https://www.archetypeai.io/), [Business Wire](https://www.businesswire.com/news/home/20251120000333/en), [Engineering.com](https://www.engineering.com/physical-ai-could-change-how-manufacturers-understand-their-machines/) |
| Applied Computing | UK (London) | 2023 | $20M Series A, Jul 2026, led by KBR, with Databricks Ventures | "Orbital": foundation model for refineries and petrochemical plants | Time-series model + physics-based model + language model; predicts plant state from sensors; what-if simulation of changes | Operation | Yes | No (process plants) | Medium–High (method) | [TNW](https://thenextweb.com/news/applied-computing-20m-series-a-orbital-oil-gas) |
| World Labs | US | 2024 (mem.) | ~$1B raised Feb 2026 (NVIDIA, AMD, Autodesk) | Generative 3D world models; says it will focus more on robotics | Learns 3D worlds from images/video | Robot AI training / design | No | Indirect | Low | [Dealroom](https://dealroom.co/news/126031-fei-fei-lis-world-labs-raises-1b-for-spatial-ai/) |
| AMI Labs (Advanced Machine Intelligence) | France / US (mem.) | 2025–26 (mem.) | $1.03B at $3.5B valuation (per Synaptic) | Yann LeCun's lab: action-conditioned world models | Research stage | — | No | Indirect | Low | [Synaptic](https://synaptic.com/resources/market-overviews/from-bits-to-atoms-physical-ai), [Sapphire](https://sapphireventures.com/blog/physical-ai-chatgpt-moment/) |
| Embo | US (San Francisco) | 2026 (inferred) | $110M seed, Nov 2026, led by a16z | Unified world model for robots trained on internet video | Video pre-training | Robot AI | No | General robots | Low | [Dealroom](https://dealroom.co/news/175093-embo-raises-110m-seed-to-build-robot-brains-with-world-models/) |
| World Mechanics | Not stated | 2026 | $30M, launched 9 Dec 2026 | Interpretability research for world models / physical AI | Research | — | No | No | Low | [CryptoBriefing](https://cryptobriefing.com/world-mechanics-30m-physical-ai-interpretability/) |
| Decart; General Intuition | — | — | Not checked | Real-time generative world models; world models from gameplay data | — | — | No | No | Low | [Sapphire](https://sapphireventures.com/blog/physical-ai-chatgpt-moment/) |
| Project Prometheus | US | Formally Nov 2025 | $12B Series B at $41B valuation, Jun 2026; $18.2B total | "Artificial general engineer"; generates much of its own data; may buy companies to improve their manufacturing | Not public | Design + manufacturing | Unknown | Unknown | Medium (capital threat, unclear product) | [Contrary Research](https://research.contrary.com/report/physicsx) |
| Periodic Labs | US | 2025 (mem.) | Amount not on site; backers a16z, Felicis, DST, NVentures, Accel | AI scientists + robotic labs for materials discovery | Out of scope; one industrial angle: chip heat-dissipation work with a semiconductor maker | — | — | No | Low | [periodic.com](https://periodic.com/) |

#### Group 5 — Operations twins and AI for process plants, energy systems and whole factories

| Name | Country | Founded | Funding / stage | What it does | How it is built | Stage | Live data? | Robots? | Rel. | Source |
|---|---|---|---|---|---|---|---|---|---|---|
| Akselos | Switzerland | 2012 (mem.) | ~$29M total; follow-on Sept 2025 (aggregator) | "Structural Performance Management": continuous structural health of critical equipment | **Existing drawings + sensor data + inspections + historian** → physics model with patented reduced-basis FEA (re-solves in seconds, claims ~1,000x faster) → fatigue, cracking, buckling, **remaining useful life**, CAPEX timing | Operation | **Yes, no new sensors** | No (LNG, FPSO hulls, refining, wind) | **High (method and decision use)** | [akselos.com](https://akselos.com/), [newmarketpitch](https://newmarketpitch.com/blogs/news/digital-twin-top-startups-fundraising) |
| Basetwo | Canada (mem.) | 2021 (mem.) | $3.8M seed May 2022; $11.5M Series A Jan 2025 | AI agents that build hybrid twins for pharma / chemical processes | **Agent creates the twin from validated library models + team models + process context, including operating procedures and equipment specs**; hybrid = mass balance, kinetics, transport + ML; user inspects, edits, deploys; pulls batch records from historian | Process development + operation | Yes (historian; "drift in real time") | No | **High (how the twin gets built)** | [basetwo.ai](https://www.basetwo.ai/), [Glasswing](https://glasswing.vc/blog/basetwo-series-a-fundraise/) |
| Geminus AI | US | 2018 (mem.) | Series A Jan 2024: $13M (press) vs $15M (CB Insights); ~$19M total; 40 staff Jun 2026 (aggregator) | Physics-informed AI for industrial operations | Simulators + historical data + live sensor feeds + operating context → fused model with uncertainty estimates | Operation | Yes | No (oil & gas, grids; SLB partner) | Medium–High | [geminus.ai](https://www.geminus.ai/), [CB Insights](https://www.cbinsights.com/company/geminusai/financials) |
| TwinThread | US | ~2016 (mem.) | $7.1M total; last round seed Feb 2020 (aggregator, **old**) | Industrial cloud of "operational twins" with pre-built solutions (quality, asset reliability, energy, asset life) | Connects existing historians (AVEVA, AspenTech, OPC, MQTT) → data-driven models | Operation | Yes | No | Medium | [twinthread.com](https://www.twinthread.com/), [newmarketpitch](https://newmarketpitch.com/blogs/news/digital-twin-top-startups-fundraising) |
| Cognite | Norway | 2017 | **Being acquired by Schneider Electric for $3.1B, all cash, announced 30 Jun 2026** (closing pending); 2025 revenue >$170M; 800+ staff | Industrial data platform + knowledge graph + "Atlas AI" agents | Unified data model contextualising plant data; agents act on it | Operation | Yes | No | Medium (exit benchmark) | [SiliconANGLE](https://siliconangle.com/2026/06/30/schneider-electric-acquires-cognite-3-1b-industrial-ai-push/) |
| Falkor (ex-Kongsberg Digital) | Norway | — | See A1 | Twin built by contextualising SCADA, historians, ERP, CMMS, **P&IDs, CAD and engineering documents**, plus process simulation (K-Spice, LedaFlow) | — | Operation | Yes | No | Medium | [falkor.com](https://falkor.com/) |
| Phaidra | US | 2019 (mem.) | $50M Series B Oct 2025 (Collaborative Fund); $92.5M total | AI agents controlling data-centre cooling and power | Learned control on live plant data (site does not describe method) | Operation / control | Yes | No | Medium | [phaidra.ai](https://www.phaidra.ai/), [PR Newswire](https://www.prnewswire.com/news-releases/collaborative-fund-leads-phaidras-50m-series-b-to-build-the-ai-factories-of-the-future-302572418.html) |
| etalytics | Germany (Darmstadt) | 2020 (mem.) | ~$18M total; Series A extension Oct 2025 (aggregator) | Twins of industrial energy systems (cooling, heating, electrical) with AI optimisation | System twin → predictive analytics → open-loop advice, then closed-loop control inside limits | Operation / control | Yes | No | Medium (energy angle) | [etalytics.com](https://www.etalytics.com/) |
| Newtwen | Italy (Padua) | 2020 | EU-funded; amounts not stated | Real-time physics twins that estimate hidden temperatures inside electric powertrain parts | Own platform "Twin Fabrica" generates compact physics models → **run on microcontrollers** as virtual sensors | Design + operation (embedded) | Yes (on-device) | Motors / inverters (servo-relevant physics) | **Medium–High (heat estimation)** | [newtwen.com](https://www.newtwen.com/), [StartUs Insights](https://startus-insights.com/innovators-guide/digital-twin-startups-to-watch) |
| RTDT Laboratories | Switzerland (Zurich) | 2022 | $4M pre-seed Jul 2025 (aggregator); Swisscom Ventures and others | Blade-level monitoring for wind turbines | Own sensor patches + physics-based and data-driven modules → loads, stall margin, stress/strain | Operation | Yes | No | Low–Med | [rtdt.ai](https://www.rtdt.ai/) |
| Juna.ai | Germany (Berlin) | 2023 (mem.) | Not on site | Factory AI platform: process control, energy, quality agents | IT/OT data → "Factory Model" + knowledge graph → agents with human in loop | Operation | Yes | No | Medium | [juna.ai](https://www.juna.ai/) |
| Lumaril | US (New York) | Not stated | $66M Series A at $400M valuation, ~1 Nov 2026 (Elad Gil); $78M total | Captures operator know-how and adjusts plant controls in real time; free "Monocle" AI PLC historian | Connects to existing control systems; no twin or simulation claimed | Operation / control | Yes | Not stated | Medium | [Pulse 2.0](https://pulse2.com/lumaril-raises-66-million-series-a-at-400-million-valuation-to-expand-industrial-ai-platform/), [Dealroom](https://dealroom.co/news/167277-lumaril-raises-66m-series-a-to-run-factories-on-autopilot/) |
| Arrakis | UK / France | Not stated | $7.5M seed (Accel) + $30M Series A (Blossom) = ~$38M; left stealth 22 Jul 2026; $140M post-money | "AI deployment company": installs AI agents for mission-critical industrial operations | Services-heavy deployment | Operation | Yes | Not stated | Low–Med | [TNW](https://thenextweb.com/news/arrakis-ai-startup-38-million-stealth-industrial) |
| Maneva | Not verified | Not verified | $27M Series A, Jun 2026, led by U.S. Venture Partners | "Industrial AI company" (page blocked; detail not verified) | Not verified | Operation | — | — | Unknown | [Axios](https://www.axios.com/pro/supply-chain-deals/2026/06/10/maneva-27m-series-a-for-factory-ai) |
| Linexa | Germany (Munich) | Not stated | €2M pre-seed led by Project A (angels incl. Festo CEO, Celonis co-founder, ex-KUKA CTO) | Makes existing production lines "AI-capable" | **Reads PLC control code at machine level → standardises across vendors → "complete digital twin" of the line** → agents monitor and optimise | Operation (brownfield) | Yes | Lines and machines (via PLC), not robot dynamics | **High (auto-built twin from an existing artefact)** | [Munich Startup](https://www.munich-startup.de/en/news/linexa-raises-e2-million-in-pre-seed-funding) |
| Tomorrow Things | Germany (mem.) | Not stated | $1.7M seed Mar 2024 (aggregator) | "Things OS": operating system and SaaS for machines, lines, factories, sold to machine builders; has a "Things Twin" product | Not explained on site (I recall standards-based machine twins, **mem., unverified**) | Operation | Yes | Machines generally | Medium–High (per-machine twin for OEMs) but thin evidence | [tomorrowthings.com](https://www.tomorrowthings.com/), [newmarketpitch](https://newmarketpitch.com/blogs/news/digital-twin-top-startups-fundraising) |
| Almetra (ex-Deltia) | Germany (Berlin) | 2022 | €16.3M Series A, Jun 2026 (blisce/) | AI cameras over lines turn video into cycle-time and utilisation data; now "data and control layer" | Video + machine data; no virtual replica | Operation | Yes | Moving toward robotics | Low–Med | [TNW](https://thenextweb.com/news/berlins-almetra-raises-e16-3m-to-turn-factory-video-into-live-data) |
| Harmoni | US | 2023 | $10M Series A, Sept 2026 (Bessemer) | Magnetic tablets + AI assistant (HAL) on old factory machines | Worker-entered and tablet data | Operation | Partly | No | Low | [Dealroom](https://dealroom.co/news/149702-harmoni-raises-10m-to-retrofit-americas-old-factories-with-ai/) |
| Invisible AI | US | 2018 (mem.) | Not on site | Cameras record every manual assembly cycle; "Vision Execution System" | Vision | Operation | Yes (video) | No | Low | [invisible.ai](https://www.invisible.ai/), [NVIDIA blog](https://blogs.nvidia.com/blog/ai-manufacturing-hannover-messe/) |
| Retrocausal | US | 2019 (mem.) | Not on site | Vision copilots for manual assembly | Vision | Operation | Yes (video) | No | Low | [retrocausal.ai](https://retrocausal.ai/) |
| Tulip | US | 2014 (mem.) | Not checked | Frontline operations platform; "Factory Playback" syncs machine telemetry, workflows, video | No-code apps + telemetry | Operation | Yes | No | Low | [NVIDIA blog](https://blogs.nvidia.com/blog/ai-manufacturing-hannover-messe/) |
| MakinaRocks | South Korea | 2017 (mem.) | Not on site | Industrial AI agents (control, predictive operations, drawings) for Hyundai, Samsung SDI, POSCO etc. | Runway AI platform | Operation | Yes | Partly | Low–Med | [makinarocks.ai](https://www.makinarocks.ai/) |
| Intemic | Spain | 2022 | Not found | AI for complex process companies (StartUs describes equipment twins and predictive maintenance; current site reads as AI services) | Mixed | Operation | Yes | No | Low | [intemic.com](https://www.intemic.com/), [StartUs Insights](https://startus-insights.com/innovators-guide/digital-twin-startups-to-watch) |
| Tangent Works | Belgium (mem.) | 2013 (mem.) | Acquisition **not confirmed** | Automatic time-series model building (forecasting, anomaly detection), incl. asset health | AutoML on time series | Operation | Yes | No | Low | [tangent.works](https://www.tangent.works/) |

#### Group 6 — Visual / spatial factory twins (geometry, not behaviour)

| Name | Country | Founded | Funding / stage | What it does | How it is built | Stage | Live data? | Robots? | Rel. | Source |
|---|---|---|---|---|---|---|---|---|---|---|
| NavVis | Germany (Munich) | 2013 | €73.7M / $85M Series D, Aug 2026 (The Jordan Company); ~$161M total | Photoreal "spatial twins" of factories; 1,500+ customers | Wearable laser scanners → continuously updated spatial record | Planning / operation reference | No (spatial) | Used to plan robot rollouts | Low–Med | [TNW](https://thenextweb.com/news/navvis-73-7m-series-d-spatial-twin-industrial-ai) |
| RIIICO | Germany | 2021 (mem.) | $5M seed Jun 2025 (Pi Labs; Volvo Cars Tech Fund) | 3D factory twins for layout planning | LiDAR scan → AI recognises machines and structures → object-based 3D twin | Planning | No | No | Low–Med | [Tech.eu](https://tech.eu/2025/06/12/boosting-industrial-efficiency-riiico-s-ai-solution-raises-5m-in-seed-funding/) |
| Samp | France (Paris) | 2020 (mem.) | €6M Sept 2024; ~$10.65M total; **marked "acquired" by one tracker — acquirer not verified** | "Shared Reality" twin of industrial sites | 3D scans → AI reality model; AI links P&ID symbols to 3D | Operation (documentation) | No | No | Low | [samp.ai](https://www.samp.ai/), [HTGF](https://www.htgf.de/en/htgf-financing-samp/), [newmarketpitch](https://newmarketpitch.com/blogs/news/digital-twin-top-startups-fundraising) |
| Prevu3D | Canada (Montreal) | 2017 (mem.) | ~$16M total; $3.7M Mar 2026 (aggregator) | Reality platform: scans, CAD/BIM overlay, links to CMMS/ERP | LiDAR / SLAM / drone → mesh | Planning / operation reference | Links to IoT | No | Low | [prevu3d.com](https://www.prevu3d.com/) |
| Twinzo | Slovakia | 2018 (mem.) | $2.5M seed Dec 2023 (aggregator) | Live 3D plant twin for intralogistics | 3D plant model + real-time location system + SAP/MES/OPC-UA data | Operation | Yes (locations) | Forklifts, not robots | Low–Med | [twinzo.com](https://twinzo.com/) |

#### Group 7 — Physics-AI and engineering-AI for design (new names beyond round one)

| Name | Country | Founded | Funding / stage | What it does | How it is built | Stage | Live data? | Robots? | Rel. | Source |
|---|---|---|---|---|---|---|---|---|---|---|
| Flexcompute | US | 2015 | $81.9M total; strategic investment from Samsung Ventures and Applied Ventures, Oct 2026 | GPU-native solvers (CFD, electromagnetics) + "Physics Twin" queried by AI agents | Own solvers generate training data; neural nets + first-principles | Design | No | No | Low–Med | [flexcompute.com](https://www.flexcompute.com/), [Contrary Research](https://research.contrary.com/report/physicsx) |
| NP Company | France | 2025 | €6M pre-seed, Jun 2026 (Partech; Mistral founders as angels) | Pre-trained transformer physics simulator, no customer-specific training claimed | Pre-trained on industrial physics data | Design | No | No | Low | [Tech.eu](https://tech.eu/2026/06/02/backed-by-mistral-ai-founders-np-company-secures-eur6m-pre-seed-to-advance-ai-for-engineering/) |
| P-1 AI | US | 2024 | $50M Series A Jul 2026 (NEA); $73M total | "Archie", an agentic AI engineer (mechanical, electrical, thermal, systems) | Agents | Design | No | No | Low–Med | [Contrary Research](https://research.contrary.com/report/physicsx) |
| Monolith AI | UK | 2016 | **Acquired by CoreWeave, Oct 2025** | ML on test and simulation data (BMW, Siemens) | Test data → surrogate | Design / test | No | No | Low | [Contrary Research](https://research.contrary.com/report/physicsx) |
| ToffeeX | UK | 2019 | £6M total (Series A Nov 2022; **old**) | Physics-driven generative design for thermal/fluid parts | Physics optimisation | Design | No | No | Low | [Contrary Research](https://research.contrary.com/report/physicsx) |
| Pasteur Labs | US (New York) | 2019–21 (mem.) | $10.5M seed 2023 (aggregator); bought FOSAI Aug 2025 | "Simulation Intelligence" platform | AI + simulators, differentiable pipelines | Design | No | No | Low | [pasteurlabs.ai](https://pasteurlabs.ai/), [PR Newswire](https://www.prnewswire.com/news-releases/pasteur-labs-acquires-ai-startup-fosai-to-accelerate-adoption-of-ai-driven-physics-simulation-for-space--defense-applications-302535200.html) |
| Modelon | Sweden (Lund) | 2004 (outside "startup" window) | Not checked | Modelon Impact: cloud system simulation, now with an AI agent | Modelica component libraries assembled by engineers | Design | Not described | No | Low–Med (same modelling family as JuliaHub) | [modelon.com](https://modelon.com/) |
| Archgen Labs | US (YC F2026) | 2026 | YC | AI thermal analysis for chip design | Surrogate | Design | No | No | Low | [YC industrials directory](https://www.ycombinator.com/companies/industry/industrials) |
| nTop | US | 2015 (mem.) | Not checked | Parametric design platform feeding solvers or "Physics AI" | — | Design | No | No | Low | [ntop.com](https://www.ntop.com/) |
| Leo AI | Israel / US (mem.) | 2023 (mem.) | Not on site | AI engineer for mechanical teams; "Large Mechanical Model" trained on 3D CAD; grounded in PLM and 1M+ engineering sources | CAD + PLM + documents | Design | No | No | Low–Med (document grounding) | [getleo.ai](https://www.getleo.ai/) |
| Foundation EGI | US | 2023 (mem.) | Amount not stated; E14 Fund, Stata Venture Partners | Generates drawings, work steps, manuals from 3D CAD | CAD → documents | Design / manufacturing engineering | No | No | Low | [foundationegi.com](https://www.foundationegi.com/) |
| Dirac | US | 2022 (mem.) | Not on site | BuildOS: CAD → work instructions with 3D animation | CAD | Manufacturing engineering | No | No | Low | [diracinc.com](https://www.diracinc.com/) |
| CloudNC | UK | 2015 (mem.) | Not on site | CAM Assist: AI CNC toolpaths; 1,000+ factories | CAD/CAM | Manufacturing engineering | No | CNC | Low | [cloudnc.com](https://www.cloudnc.com/) |
| Machina Labs | US | 2019 (mem.) | Not on site | AI-guided robotic sheet-metal forming factories | Own process control | Production | Own cells | Uses robot arms | Low | [machinalabs.ai](https://www.machinalabs.ai/) |
| Physna | US | 2015 (mem.) | Not checked | "Physical AI for parts, CAD and 3D data" (page title only) | — | Design | No | No | Low | [physna.com](https://www.physna.com/) |
| Spread AI | Germany (Berlin) | 2019 (mem.) | $30M Series B Apr 2026; $46M total (aggregator) | "Product twins" from scattered engineering data (PLM, SAP) | Ontology / knowledge graph over engineering systems | Design / engineering | No | KUKA is a reference customer | Low–Med | [spread.ai](https://www.spread.ai/), [newmarketpitch](https://newmarketpitch.com/blogs/news/digital-twin-top-startups-fundraising) |

#### Group 8 — Long tail from a funding tracker (single aggregator source; not individually verified)

All from [newmarketpitch's ranked list of 129 digital-twin startups](https://newmarketpitch.com/blogs/news/digital-twin-top-startups-fundraising). Descriptions are the tracker's labels.

| Name | Total raised / last round | Tracker label | Possible relevance |
|---|---|---|---|
| Gigaton | $32M+; $26M Series A Jun 2026 | AI industrial process optimisation | Medium |
| Sight Machine | $79M+; growth equity Dec 2023 | AI manufacturing analytics and twins | Medium |
| Peaxy | $44M; Series B Jun 2023 | Industrial digital twin software | Medium |
| Cosmo Tech | $25M+; Dec 2024 | Enterprise simulation and twins | Low–Med |
| Phantasma Labs | ~$3M seed Sept 2026 | Factory twins for AI scheduling | Medium |
| nhance.ai | $1.5M seed Jul 2024 | Industrial asset twins | Medium |
| Dockware | $2.5M seed Jul 2025 | Industrial operations twin software | Medium |
| TaDa | $2.1M seed Oct 2025 | Industrial facility twins | Low–Med |
| Flyted | $2.5M | Industrial facility twins | Low–Med |
| Aleph Digital Technologies | $750K seed Jan 2025 | Factory twins | Low–Med |
| Crion Technologies | $420K Sept 2025 | Industrial asset management twins | Low–Med |
| TwinLabs.ai | $500K seed Mar 2024 | Industrial process optimisation twins | Low–Med |
| Multiscale Technologies | $11M Series A Sept 2024 | Semiconductor manufacturing twins | Low–Med |
| Threedy | $10M Series A Feb 2024 | Industrial 3D data and twin platform | Low |
| Veerum | $23M | Industrial asset twin visualisation | Low |
| uino | $97M (Series C Jun 2022) | Industrial twin visualisation | Low |
| DataMesh | Undisclosed (Series B2 Mar 2022) | Enterprise twin and XR platform | Low |
| Turba Labs | $52M+; Series A Oct 2026 | Twins of GPU clusters | Low |
| Zendir | $2.2M+ seed Nov 2024 | Twin software for complex systems | Low |
| Intangles | $40M; $30M Series B Oct 2025 | Vehicle diagnostics and predictive maintenance | Low–Med (health twin for vehicles) |
| Twaice / Accure / Powerline | $69M / $35M+ / $7M | Battery analytics twins | Low (asset-health analogue) |
| Gradyent, ThinkLabs AI, Neara, Gridsight | $41M / $33M / $119M / $31M | Heat-network and power-grid twins | Low |

Other names surfaced once on list pages (not verified further): The Digital Twin (South Africa, equipment replicas), nextMO (Germany, production-planning simulator), AIOTEL (India), Geminum (Australia, mining) — [StartUs Insights](https://www.startus-insights.com/innovators-guide/digital-twin-startups-for-industry-4-0/); ReSim, Applied Intuition, Nominal, Formant — [Sapphire](https://sapphireventures.com/blog/physical-ai-chatgpt-moment/); Null Labs, Shepherd Robotics, Horizontal, Verno — [YC](https://www.ycombinator.com/companies/industry/industrials); EDAG, Agile Robots, Fogsphere, Gessmann — [NVIDIA Hannover Messe 2026 blog](https://blogs.nvidia.com/blog/ai-manufacturing-hannover-messe/).

### A3. Status of the unverified leads you gave me

| Lead | Result |
|---|---|
| Akselos, Basetwo AI, TwinThread, Twinzo, Prevu3D, Samp, Cognite | All confirmed; see tables. Cognite is being bought by Schneider ($3.1B). Samp flagged "acquired" by one tracker, acquirer unverified. |
| Duality AI, Lightwheel, Antioch, Genesis AI, Bifrost AI, Foxglove | Confirmed; see tables. |
| Scaled Foundations / General Robotics | Same company: Scaled Foundations is now General Robotics ([NVIDIA docs](https://docs.nvidia.com/learning/physical-ai/going-further-with-robotics/latest/develop-simulate-and-deploy-intelligence-with-general-robotics/index.html)). |
| Rerun | rerun.io redirects to rerun.com; content not fetched. Exists; details not verified this round. |
| Simerse | Not verified (no source found). |
| Collimator | **collimator.ai now redirects to a domain-for-sale page** (Dec 2026). Likely shut down or absorbed; no announcement found. Inference, not confirmed. |
| Modelon, Tangent Works, Pasteur Labs, Flexcompute | Confirmed; see tables. Tangent Works acquisition not confirmed. |
| Inductiva | **inductiva.ai shows an expired-domain parking page** (Dec 2026). Status unknown; possibly defunct or moved domain. |
| Physna, nTop, Foundation EGI, Dirac, Leo AI, CloudNC, Machina Labs | Exist; design / manufacturing-engineering tools; low relevance. |
| Atomic Industries | Site shows only the company name; nothing verified. |
| Intrinsic | Joined Google, Feb 2026. |
| Wandelbots, Fuzzy Logic Robotics, Sunrise Robotics | Confirmed; see Group 2. |
| Kinetic Vision | A Cincinnati technology consulting firm, **not a startup** ([site](https://www.kinetic-vision.com/)). |
| Bright Machines | Site blocked (403); only a list mention ("VLA models for adaptive assembly lines", [Synaptic](https://synaptic.com/resources/market-overviews/from-bits-to-atoms-physical-ai)). Not verified. |
| Invisible AI, Retrocausal, Tulip | Confirmed; vision / frontline tools, low relevance. |
| Kongsberg Digital | Renamed Falkor. |
| World Labs, Project Prometheus, Periodic Labs, Archetype AI / Newton | Confirmed; see Group 4. "Newton" is Archetype AI's model, not a separate company. |
| "Atlas" | Not a company here: it is the name of Microagi's platform and of Cognite's agent product (Atlas AI). |
| RoboTwin, Rune, Praxis, Zeta | Not verified; no source found this round. |
| Unlearn | Out of scope (clinical-trial twins), as you said. |

### Gaps in (A)

- Founding years marked (mem.) or "not stated" need a database check.
- Funding for many private companies is from one aggregator; several trackers conflict (Lightwheel valuation, Duality totals, Archetype totals, Geminus Series A size).
- Team sizes were rarely available: PhysicsX 300+, Cognite 800+, Sunrise 60+, Almetra ~40, Geminus ~40, Microagi ~20, Duality ~32 (aggregator).

---

## (B) Deep profiles of the most relevant companies

### 1. Archetype AI (Newton) — "foundation model for sensor data"

- **What it claims.** One model, trained directly on raw sensor signals (not text, not images of plots), that learns how physical systems behave and works on machines it has not seen. On top sit ready-made "Newton Agents": anomaly discovery, operating-state monitoring, rare-event detection, task verification, root cause, remaining useful life, failure prediction. — [archetypeai.io](https://www.archetypeai.io/), [Engineering.com](https://www.engineering.com/physical-ai-could-change-how-manufacturers-understand-their-machines/)
- **How it works (as far as public).** Inputs are multi-sensor time series (accelerometers, gyros, radar, cameras, microphones, temperature, electrical signals). The model fuses them into one representation. Agents are generated for a task "without manually developing a new underlying algorithm each time". How onboarding to a new machine actually happens (fine-tuning, few examples, calibration) is not explained anywhere I could read. — [Engineering.com](https://www.engineering.com/physical-ai-could-change-how-manufacturers-understand-their-machines/), [The Decoder via search summary](https://the-decoder.com/archetype-ais-newton-model-learns-from-sensor-data-to-answer-complex-real-world-questions/)
- **Deployment.** Edge (down to Raspberry Pi / Intel Atom class), on-prem, air-gapped, or cloud. APIs and a free trial. — [archetypeai.io](https://www.archetypeai.io/), [Engineering.com](https://www.engineering.com/physical-ai-could-change-how-manufacturers-understand-their-machines/)
- **Traction.** One case: "one model" covering hundreds of oil wells with 90%+ accuracy on operating states (operator unnamed). City of Bellevue pedestrian-safety agent. A founder post names Kajima. Company says results come in "three to six months". — [archetypeai.io](https://www.archetypeai.io/)
- **Funding.** $13M seed (Apr 2024), $35M Series A (Nov 2025), with Hitachi Ventures, Amazon Industrial Innovation Fund, Samsung Ventures, Bezos Expeditions. No 2026 round found. — [Business Wire](https://www.businesswire.com/news/home/20251120000333/en)
- **Pricing.** Not public.
- **How real is it?** Product is shipping and has industrial investors. But I found no benchmarks, no accuracy figures on machines, no independent validation; the trade article itself says the grand vision is "still a long way" from today's applications. — [Engineering.com](https://www.engineering.com/physical-ai-could-change-how-manufacturers-understand-their-machines/)
- **Weaknesses (inference).** No physics or design knowledge of the machine goes in: it cannot say what the machine *should* do, only what it usually does. No simulator, so no virtual testing. No robots mentioned. No documents as input.

### 2. Antioch — calibrated simulation of the customer's own robot

- **What it does.** Cloud tool that builds a simulation of the customer's system (hardware, sensors, software, models) and lets teams run thousands of tests, reinforcement learning or data generation before using real hardware. — [TNW](https://thenextweb.com/news/antioch-32m-series-a-greylock-physical-ai-simulation)
- **How it builds the simulator.** Hybrid: "programs what is known" (geometry, sensor layout), learns the rest from real data. Starts from third-party models (NVIDIA, World Labs) with its own domain libraries. Described as "hardware-calibrated". A customer says sim matched physical tests "including in scenarios we deliberately held out of calibration". The company expects learned parts to replace more of the simulator over time. The calibration procedure itself is not published. — [TechCrunch](https://techcrunch.com/2026/04/16/this-simulation-startup-wants-to-be-the-cursor-for-physical-ai/), [SiliconANGLE](https://siliconangle.com/2026/09/08/antioch-raises-32m-to-move-robot-testing-into-simulation/)
- **Who builds it.** Antioch plus the customer's robotics engineers (developer tool).
- **Focus.** Mostly sensor and perception systems: trucks, farm and construction machines, drones. General manipulation is "further off". — [TechCrunch](https://techcrunch.com/2026/04/16/this-simulation-startup-wants-to-be-the-cursor-for-physical-ai/)
- **Traction and funding.** Large multinationals as early engagements (unnamed), MIT CSAIL researcher; $40.5M raised in under a year; Greylock on the board. Pricing not disclosed.
- **Weaknesses.** Value depends entirely on fidelity; leans on other companies' models; customers are robot *builders*, not factories running robots; a testing tool, not an operations twin (no health, wear, energy).

### 3. Wandelbots (NOVA) — vendor-neutral layer on industrial robot arms

- **What it does.** NOVA OS runs robot applications on an industrial PC across brands; Developer Tools and NOVA Flow for programming; NOVA Cloud for instances, teams, integrations. — [NOVA page](https://www.wandelbots.com/nova-platform)
- **How the twin is built and used.** "Virtual robots" in simulated cells for testing motion; an Omniverse / Isaac Sim extension ("Ghost Teaching" to set poses and check reach); cloud instances with no physical robot. At Hannover Messe 2026, NVIDIA says Wandelbots uses Omniverse NuRec to digitise real facilities into physically accurate simulations and links simulation to the shop floor "for continuous refinement". The page does not say who builds the cell twin. — [NOVA page](https://www.wandelbots.com/nova-platform), [NVIDIA blog](https://blogs.nvidia.com/blog/ai-manufacturing-hannover-messe/)
- **Live connection.** PROFINET, Modbus TCP, OPC UA, APIs; streams motion from AI policies; does not replace PLC or safety functions.
- **Traction.** Partnerships with SCHUNK and EY (Mar 2026) to scale to mid-sized European manufacturers; Schaeffler case; ~$123M raised (third-party figure). — [Wandelbots news](https://www.wandelbots.com/news/wandelbots-schunk-and-ey-join-forces-to-scale-physical-ai), [RAISE list](https://www.raisesummit.com/post/20-physical-ai-companies-to-watch-in-2026)
- **What it does not show.** No monitoring, health, wear, energy or predictive maintenance on the product page.
- **Why it matters (inference).** It already sits on the controller data of every major arm brand. It is the most natural partner or the most dangerous entrant for a robot-arm health twin.

### 4. Sunrise Robotics — a twin of every workstation, but only for its own cells

- **How it works.** Builds a virtual replica of each customer workstation, trains the cell's AI in that simulation, then ships a standard dual-arm cell; lessons from one line reach the whole fleet over the air. Claims deployment "ten times faster and cheaper". How the replica is built is not disclosed. — [Tech.eu](https://tech.eu/2025/06/13/sunrise-robotics-emerges-from-stealth-with-85m-to-democratise-factory-automation/), [Dealroom](https://dealroom.co/news/177446-sunrise-robotics-raises-40m-series-a-led-by-atomico-to-scale-autonomous-robot-cells-for-european-factories)
- **Traction.** Cells in customer production for 18 months; one cell handles 1,000+ parts a day; runs a full shift unattended; 60+ staff; $40M Series A (Atomico), Dec 2026.
- **Weaknesses (inference).** Closed system: the twin serves Sunrise hardware, not the installed base of other robots. Twin is for task learning, not machine health.

### 5. Akselos — physics-based operations twin with remaining life, built from existing drawings and data

- **How it works.** Takes drawings, existing sensor data, inspection records and historian data (no new sensors) → builds a full structural physics model using reduced-basis finite-element analysis, which re-solves in seconds → continuously computes fatigue, cracking, buckling, hotspots and remaining useful life as operating conditions change. — [akselos.com](https://akselos.com/)
- **Use.** "Run harder, safer, longer": throughput re-rating, life extension, CAPEX timing, risk. Shell Bonga FPSO: 230 real hotspots out of 15,000 candidates, 33% lower OPEX (company claim). A WEF Lighthouse site: six more years of asset life.
- **Positioning.** The company publishes an explainer on how its physics method differs from neural-network physics AI. Compliant with API 579 and ASME codes.
- **Funding.** ~$29M total; follow-on Sept 2025 (aggregator).
- **Weaknesses (inference).** Expert-built models for very large, very expensive static assets; the economics do not obviously carry down to a €30–100k robot. But it is the clearest proof that "maintenance date moves with real conditions" sells when backed by physics and codes.

### 6. Basetwo — an agent builds the hybrid twin from specs, procedures and plant data

- **How it works.** An AI agent creates the digital twin from a library of validated unit models plus the team's own models and "process context"; the platform connects to data sources "along with operating procedures and equipment specs"; engineers inspect, edit and deploy. Models are hybrid: mass balance, kinetics and transport equations with ML. — [basetwo.ai](https://www.basetwo.ai/)
- **Use.** Process development, scale-up, tech transfer, drift anticipation, root cause in pharma and chemicals. Claims 6 of top-20 pharma, 1,000+ production workflows.
- **Funding.** $11.5M Series A (Jan 2025). Company-reported results: up to 40% faster cycle times, 25% higher quality. — [Glasswing](https://glasswing.vc/blog/basetwo-series-a-fundraise/)
- **Weaknesses (inference).** Chemical and bioprocess physics only; no mechanical machines, no robots. But it is the nearest working example of "AI agent builds the twin from documents plus data, human checks it".

### 7. Applied Computing (Orbital) — "foundation model for the plant"

- **How it works.** Three parts: a time-series model, a physics-based model and a language model. Predicts plant state from sensor data, respecting chemistry and equipment limits; operators can simulate the effect of a change; flags an anomaly, finds a cause and tests a fix "within minutes". — [TNW](https://thenextweb.com/news/applied-computing-20m-series-a-orbital-oil-gas)
- **Traction.** Claims double-digit millions ARR within 18 months (unverified; declined to give customer count). KBR led the round and embedded Orbital in its own platform.
- **Weaknesses.** Crowded against AspenTech, AVEVA, Cognite, Seeq; safety stakes; the article questions whether $20M can compete with installed bases.

### 8. Linexa and Tomorrow Things — machine-level twins from what the machine already has

- **Linexa.** Reads the control (PLC) code of existing machines, converts it into one data model across vendors, and calls the result a "complete digital twin" of the line that agents use to monitor and optimise. Brownfield focus. €2M pre-seed; angels from Festo, Celonis, ex-KUKA. One large German food maker as customer. — [Munich Startup](https://www.munich-startup.de/en/news/linexa-raises-e2-million-in-pre-seed-funding)
- **Tomorrow Things.** "Things OS" for machine builders, distributors and factories; machines sold "AI-ready" with built-in support and insights; app marketplace planned for autumn 2026; a "Things Twin" product exists but the site does not explain it. — [tomorrowthings.com](https://www.tomorrowthings.com/)
- **Weaknesses (inference).** Both model logic and data structure, not physics: no wear, heat or energy model. Linexa's twin is of control logic, not of the machine's behaviour.

### 9. The agentic maintenance layer: Alloy Robotics, Rotomate, Mantle Machines

- **Alloy Robotics.** Agents read fleet logs, telemetry, video and engineering chatter to find anomalies, regressions and repeat failures, with links back to the raw signals. One customer cut a field-test analysis from a day to under 10 minutes. Users are robot *makers'* engineers. $8M seed at $80M valuation. — [Pulse 2.0](https://pulse2.com/alloy-robotics-raises-8-million-at-80-million-valuation-to-help-engineers-debug-robot-fleets-with-ai-agents/?noamp=mobile)
- **Rotomate.** Machine data + maintenance records → root cause + recommended action for rotating equipment. Customers Metsä, SSAB, Aurubis. €2.1M. — [TNW](https://thenextweb.com/news/rotomate-pre-seed-funding-industrial-ai)
- **Mantle Machines.** Ingests manuals, tickets, logs and procedures, keeps a per-unit configuration and repair record, connects telemetry, and sends guided technicians. **Flat monthly fee per machine** covering install, preventive maintenance and repair. Claims 250+ technicians. — [Fondo](https://fondo.com/blog/mantle-machines-combines-field-technicians-with-ai-maintenance-operations)
- **Common weakness (inference).** These are language-model reasoning layers over records. None has a physical or simulated model of the machine, so none can run a what-if test or compute remaining life from load.

### 10. Robot-specific health: who actually claims it

- **Oxmaint.** A maintenance-software vendor whose marketing describes almost exactly the new startup's health feature: per-axis physics models from OEM data, thermal and fatigue models, ML, controller data from FANUC / ABB / KUKA / Yaskawa / UR, RUL for gearboxes, servo motors, cables, brakes, automatic work orders. It gives a hypothetical 20-robot example at $120,000 for platform and licences, and a pilot of 8–12 weeks on 3–5 robots. No named customers, case studies or method. — [Oxmaint](https://oxmaint.com/article/digital-twin-predictive-robot-failure-2026)
- **Roboworx.** Service company using service history + usage counters to predict part failures; service robots and AMRs. — [RoboticsTomorrow](https://www.roboticstomorrow.com/news/2026/02/11/roboworx-adds-ai-powered-predictive-analytics-to-robot-service-manager/26133/)
- **Augury.** The $1B+ machine-health leader lists bearings, motors, pumps, gearboxes, compressors — not robots. — [augury.com](https://www.augury.com/)
- **Research signal.** A trade article notes robot failures are rare, so teams build twins to generate synthetic fault data for robot arms. — [MathWorks story](https://au.mathworks.com/company/mathworks-stories/predictive-maintenance-reduces-industrial-robot-downtime.html)
- **Inference.** The robot-arm health twin is described in marketing and research but I found no venture-backed startup shipping it with evidence. The real incumbents are likely the robot makers' own tools (FANUC, ABB, KUKA monitoring services — **mem., not researched this round**).

### Pricing and business models seen across the field

- Paid pilot of one to three months, then custom contract (PhysicsX). — [Contrary Research](https://research.contrary.com/report/physicsx)
- Performance-based: "only gets paid if the robot actually works" (Microagi). — [search summary of TNW/Sifted coverage](https://thenextweb.com/news/microagi-55m-seed-robot-training-data-shift)
- Outcome-based, throughput-linked pricing, with a free historian as the wedge (Lumaril). — [Pulse 2.0](https://pulse2.com/lumaril-raises-66-million-series-a-at-400-million-valuation-to-expand-industrial-ai-platform/)
- Flat monthly fee per machine, service included (Mantle). — [Fondo](https://fondo.com/blog/mantle-machines-combines-field-technicians-with-ai-maintenance-operations)
- Subscription or pay-as-you-go service with analytics bundled free (Roboworx). — [RoboticsTomorrow](https://www.roboticstomorrow.com/news/2026/02/11/roboworx-adds-ai-powered-predictive-analytics-to-robot-service-manager/26133/)
- Free trial / self-serve for developers (Archetype, Duality, Fuzzy Studio, ProtoTwin). — company sites above
- Payback framing: under 24 months (RTDT), 4–6 months (Oxmaint, hypothetical). — [rtdt.ai](https://www.rtdt.ai/), [Oxmaint](https://oxmaint.com/article/digital-twin-predictive-robot-failure-2026)
- Almost nobody publishes list prices.

### Weaknesses documented in sources (not inference)

- Surrogates lose accuracy on new designs; one PhysicsX customer said each new use case needed about six weeks of data curation and retraining and rated it 1/10 as a replacement for incumbent tools; delivery is services-heavy with a six-month backlog. — [Contrary Research](https://research.contrary.com/report/physicsx)
- Adoption is shallow: many engineering teams try AI simulation tools, few rely on them. — [Contrary Research](https://research.contrary.com/report/physicsx)
- Sim-to-real: Antioch's value holds only "if the simulation is sufficiently high fidelity". — [TechCrunch](https://techcrunch.com/2026/04/16/this-simulation-startup-wants-to-be-the-cursor-for-physical-ai/)
- A widely quoted robot result (82% → 99.5% task success) was in simulation only. — [MarketScale](https://www.marketscale.com/industries/industrial-iot/auburn-and-kitechs-robot-checker-lifted-task-success-from-82-to-995-in-simulation.md)
- Failure data is scarce for robots, which limits pure data-driven prediction. — [MathWorks story](https://au.mathworks.com/company/mathworks-stories/predictive-maintenance-reduces-industrial-robot-downtime.html)
- Expert dependence: Microagi and Arrakis put engineers on site with each customer; Augury keeps certified vibration analysts in the loop. — [SiliconANGLE](https://siliconangle.com/2026/07/16/microagi-nabs-55m-teach-factory-robots-work/), [augury.com](https://www.augury.com/)
- Funding is concentrating: digital-twin equity funding $497.2M to 21 Sept 2026, up 18.2%, while the number of funded companies fell 37.9% (single tracker). — [newmarketpitch](https://newmarketpitch.com/blogs/news/digital-twin-funding-analysis)
- Scale of the design-side field: 120+ startups building AI for CAE with ~$2.3B of venture money as of 2026. — [Contrary Research](https://research.contrary.com/report/physicsx)

---

## (C) Patterns

### Takeaway

There are five common ways to build a twin or simulator. Each is owned by a different group of companies, and each stops at a boundary: design tools stop when the machine ships, robot simulators stop at deployment, and operations AI has no physical model. The new startup's idea sits across those boundaries.

### The five common approaches, in plain words

1. **Teach a neural network to imitate a physics solver (design stage).** Feed it shapes and thousands of past simulation results; it then predicts airflow, heat or stress in seconds. Built by the vendor's experts or pre-trained. No live data. Examples: PhysicsX, Vinci, Neural Concept, Luminary, BeyondMath, NP Company, Flexcompute. Sells to design engineers. — [Contrary Research](https://research.contrary.com/report/physicsx), [Tech.eu](https://tech.eu/2026/06/02/backed-by-mistral-ai-founders-np-company-secures-eur6m-pre-seed-to-advance-ai-for-engineering/)

2. **Build a game-like 3D world so robot AI can practise and be tested (pre-deployment).** Geometry from CAD or scans, physics from an engine, then tune it with real logs so it behaves like the real robot. Built by robotics engineers with the vendor's tools. Examples: Antioch, Lightwheel, Genesis, Duality, Physicl, Parallax Worlds, Zeromatter, Vsim. Sells to robot makers. — sources in Group 1

3. **Scan the factory to get an accurate 3D picture (geometry only).** Laser scan or LiDAR, then AI labels machines and pipes. Shows where things are, not how they behave. Examples: NavVis, RIIICO, Prevu3D, Samp; Twinzo adds live positions. — sources in Group 6

4. **Learn from live plant data, sometimes with physics mixed in (operations stage).**
   - Pure data: Archetype AI (sensor foundation model), Augury (vibration), TwinThread, Rotomate, Lumaril, Juna, Cognite.
   - Physics + data hybrid: Basetwo, Geminus, Applied Computing, etalytics, Newtwen, JuliaHub.
   - Pure fast physics: Akselos.
   These stay connected to the asset. They cover process plants, rotating equipment, energy systems and structures. — sources in Groups 3–5

5. **Use the twin as the programming and commissioning tool for a robot cell.** The cell is modelled so programs and AI can be tried virtually, then pushed to the real controller. Examples: Wandelbots, Intrinsic, Sunrise Robotics, Fuzzy Logic Robotics, ProtoTwin, Twin Robotics, MetAI. The twin is rarely kept alive for health once production starts. — sources in Group 2

**An emerging sixth pattern: agents assemble the model from documents or code.** Basetwo's agent uses equipment specs and operating procedures; Linexa parses PLC code; Falkor contextualises P&IDs, CAD and engineering documents; Mantle ingests manuals and tickets; JuliaHub Dyad 3.0 is "agentic"; an ICML 2026 paper ("Digital Twin Builder") shows a multi-agent LLM system generating industrial twins from plain-language process descriptions. — [basetwo.ai](https://www.basetwo.ai/), [Munich Startup](https://www.munich-startup.de/en/news/linexa-raises-e2-million-in-pre-seed-funding), [falkor.com](https://falkor.com/), [Fondo](https://fondo.com/blog/mantle-machines-combines-field-technicians-with-ai-maintenance-operations), [ICML 2026](https://icml.cc/virtual/2026/67875)

### Who stays connected to live machine data

- **Operations-stage, live:** Archetype AI, Augury, Akselos, Basetwo, Geminus, Applied Computing, TwinThread, Cognite, Falkor, Phaidra, etalytics, Newtwen (on-device), Rotomate, Alloy, Lumaril, Juna, Linexa, Twinzo, Wandelbots (control and production data), Sunrise (fleet learning), Microagi (post-deployment loop).
- **Design or pre-deployment only:** all of pattern 1, most of pattern 2, pattern 3, and the engineering-AI tools.

### Who covers robots, servo machines or lines; who models wear, heat, energy or remaining life

- **Robots / cells:** Wandelbots, Sunrise, Intrinsic, Fuzzy Logic, ProtoTwin, Twin Robotics, MetAI, Antioch, Parallax, Alloy, Microagi. All for programming, testing or debugging — none for health.
- **Remaining life:** Akselos (structures), Archetype (claimed, generic), TwinThread ("Asset Life" solution), Oxmaint (claimed for robots, no evidence), battery twins (Twaice, Accure). — [twinthread.com](https://www.twinthread.com/)
- **Heat:** Newtwen (hidden temperatures in motors and inverters), Phaidra and etalytics (cooling plants), Vinci (chip design).
- **Energy:** etalytics, TwinThread "Perfect Energy", Juna (energy agent), Phaidra.
- **Calibration:** Antioch and Duality calibrate the *simulator* to the hardware; Twin Robotics lists calibration in cell simulation. I found nobody tracking the *machine's own* calibration drift over time.

### What nobody does (inference from everything above; absence of evidence, with the search limits in section D)

1. **A living twin of an individual industrial robot arm.** Robot twins exist before deployment (patterns 2 and 5). Machine-health AI exists after deployment (pattern 4) but skips robots. I found no venture-backed startup joining the two for 6-axis arms. The only close description is vendor marketing without evidence (Oxmaint).
2. **Datasheet in, working twin out.** Document-driven building exists for process plants (Basetwo, Falkor) and for service records (Mantle), not for the physical behaviour of a mechanical machine.
3. **One twin for both virtual testing and live health.** Simulators (Antioch, Parallax) and health monitors (Archetype, Augury) are separate companies with separate models.
4. **Maintenance date that moves with real load, for machines.** Done with physics for big structures (Akselos). For factory machines, vendors give alerts and "recommendations", not a physics-backed moving date.
5. **Repair-versus-replace in money terms.** Akselos speaks of CAPEX timing for large assets. I found no startup offering this decision for robots or standard factory machines.
6. **Machine-level energy, heat and calibration inefficiency in one view.** Energy tools work at plant-system level; heat tools at component-design or embedded level; calibration tracking over time was not found.

### Risks to that white space (inference)

- Wandelbots, Intrinsic/Google and the robot makers already hold the controller data and could add health features.
- Archetype AI already lists remaining useful life and could be pointed at robots.
- Project Prometheus has $18B and an open-ended mandate in engineering and manufacturing.
- Schneider–Cognite shows incumbents will pay billions for the operations data layer and may bundle machine-health agents.

---

## (D) Search log and what was not covered

### Searches run (about 30 before the session's search budget was exhausted)

Queries, in order of theme: "industrial digital twin AI startups funding 2026"; "physics AI startups market map 2026 simulation foundation model"; "robot simulation startup raises seed sim-to-real digital twin robot cell 2026"; "physical AI foundation model sensor data startup Archetype AI Newton funding 2026"; "factory digital twin AI startup raises Series A 2026 manufacturing"; "machine digital twin predictive maintenance startup remaining useful life physics-informed 2026"; "world model industrial startup factory robots funding 2026"; "Tracxn top digital twin startups manufacturing list"; Arrakis / Lumaril / Maneva; "startup AI digital twin industrial robot arm health monitoring predictive maintenance robot fleet 2026"; "neural surrogate / learned simulator startup seed 2026"; "virtual commissioning startup AI PLC robot cell simulation funding"; Akselos; Basetwo; Samp / Prevu3D / Twinzo; Duality AI; Lightwheel; Genesis AI / Scaled Foundations / General Robotics; Wandelbots / Intrinsic; Sunrise / Fuzzy Logic / RoboTwin; Archetype AI how it works; Antioch how it works; TwinThread / Tangent Works / Cognite; Collimator / Modelon / Pasteur Labs / Inductiva; "robot predictive maintenance startup industrial robots gearbox wear"; Geminus / Applied Computing / Phaidra; "Y Combinator 2025 2026 simulation digital twin robotics physics AI"; "Hannover Messe 2026 startups digital twin AI"; Alloy / Rotomate; Microagi; RIIICO / Linexa / Almetra; Lumaril; "startup builds machine digital twin automatically from manuals datasheets documents AI agents".

### List pages mined

[Contrary Research PhysicsX report](https://research.contrary.com/report/physicsx); [Bessemer "50 startups… physical AI"](https://www.bvp.com/atlas/50-startups-transforming-industries-with-physical-ai); [Sapphire Ventures physical AI map](https://sapphireventures.com/blog/physical-ai-chatgpt-moment/); [Synaptic physical AI overview](https://synaptic.com/resources/market-overviews/from-bits-to-atoms-physical-ai); [AI Funding physical AI toolchain](https://aifunding.me/insights/physical-ai-toolchain-2026); [RAISE "20 physical AI companies"](https://www.raisesummit.com/post/20-physical-ai-companies-to-watch-in-2026); [newmarketpitch 129 digital-twin startups](https://newmarketpitch.com/blogs/news/digital-twin-top-startups-fundraising); StartUs Insights ([Industry 4.0](https://www.startus-insights.com/innovators-guide/digital-twin-startups-for-industry-4-0/), [to watch](https://startus-insights.com/innovators-guide/digital-twin-startups-to-watch)); YC directories ([industrials](https://www.ycombinator.com/companies/industry/industrials), [robotics](https://www.ycombinator.com/companies/industry/robotics) — only partly loaded); [NVIDIA Hannover Messe 2026 partner blog](https://blogs.nvidia.com/blog/ai-manufacturing-hannover-messe/).

### Pages that failed or were blocked

- 403 blocked: Seedtable "19 best digital twin startups 2026"; CB Insights manufacturing digital twins market; CB Insights physical AI models market map; Axios (Maneva); brightmachines.com.
- Rate-limited (safety check): p-1.ai, tulip.co, tractian.com, formant.io, Morningstar (Newton Agents release).
- Redirects not followed: rerun.io → rerun.com; ethon.ai → ethon.com; artiminds.com redirected to an unrelated domain (not followed; treat ArtiMinds as unverified).
- Dead or empty: collimator.ai (for-sale page); inductiva.ai (expired-domain page); olisrobotics.com (placeholder only); atomic.industries (name only); realvirtual.io (title only); tomorrowthings.com/things-twin (404); AWS blog on Archetype (body did not load).

### Not covered (be honest with the reader)

- **Search budget cut the hunt short.** Planned but not run: sweeps for China, Japan, Korea and India; "executable digital twin"; "simulation-based predictive maintenance"; robot energy optimisation; calibration-tracking startups; Tracxn, Crunchbase, F6S and Wellfound lists; VC maps from a16z, Eclipse, Lux, Construct, Point72 and Speedinvest; NVIDIA Inception / Omniverse partner showcases; Hannover Messe startup-award lists.
- **Robot makers' own monitoring products** (FANUC, ABB, KUKA, Yaskawa, UR) were not researched; they are likely the real competition for robot health.
- **Unverified leads:** Simerse, RoboTwin, Rune, Praxis, Zeta, Atomic Industries, Bright Machines, ArtiMinds, Olis Robotics, Tractian, Formant, EthonAI (only a search snippet: CHF 15M / $16.5M Series A led by Index), Dream Labs ($90M seed, Oct 2026, snippet only), PLCs.ai ($4M seed, snippet only), Isembard ($50M Series A, Mar 2026, [ADS Group](https://www.adsgroup.org.uk/knowledge/industry-member-news/isembard-raises-50m-to-open-25-ai-powered-factories/)).
- **No refresh this round** for Navier AI, Quanscient, Monumo, SimScale, Onyx Robotics.
- **Group 8** rests on one aggregator; none of those companies was opened individually.
- **Archetype AI technical depth** is limited to its site and one trade interview; its papers and the Newton Agents press release were not read in full.
- **Samp's acquirer**, **Falkor's rename date and ownership**, **Collimator's and Inductiva's fate**, and **Tomorrow Things' twin method** remain open.
