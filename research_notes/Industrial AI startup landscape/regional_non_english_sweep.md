# Regional / non-English sweep: industrial AI startups outside the US English-language press (state as of 11 Dec 2026)

**Read this first (method limits).** The shared web-search budget for this research turn ran out after my first 16 searches (10 further local-language searches were refused by the tool). Everything after that was done by fetching known pages directly: company websites, local press articles surfaced by the first searches, and local startup-media tag pages (VentureSquare, Kepple, The Bridge, PR TIMES, tech.eu, Le Journal des Entreprises, Munich Startup, PEdaily, Sina Finance). Consequences:

- Breadth is good for Europe, Israel, India, Korea, Japan; **China is thin** (most Chinese sites and 36Kr/Baidu Baike returned blank or blocked pages) and **Taiwan has only two verified names**.
- "How it works" comes mostly from the companies' own websites, i.e. vendor claims, not independent tests.
- Evidence tags used throughout: **[C]** = confirmed on a page I fetched (URL given); **[S]** = from a search-result summary only, page not opened or blocked; **[M]** = my background memory, NOT verified in this sweep (treat as a lead). "n/s" = not stated in the source.
- Founding years marked [M] are unverified.

---

## (A) Long-list by region

### Takeaway
About 110 companies verified to exist and be active (or with a documented status change) across 15+ countries. Only a handful touch industrial robot arms directly; the robot-specific ones cluster in Korea (MakinaRocks with Hyundai, Deeply), Germany (IconPro, Wandelbots, WAKU), Sweden (Cognibotics), Japan (Linkwiz, Mujin) and France/Singapore (Inbolt, Fuzzy Logic, Augmentus, Eureka). No company found combines a robot twin built from documents + live health + calibration tracking + repair-vs-replace economics.

Columns: name (local name) | country | founded | funding/stage | vertical | what it does | how (data in → method → output) | robots/servo machines? | relevance | source.

### A1. South Korea

| Name | Ctry | Founded | Funding / stage | Vertical | What it does | How (data → method → output) | Robots / servo? | Rel. | Source |
|---|---|---|---|---|---|---|---|---|---|
| MakinaRocks (마키나락스) | KR | 2017 [M] | 2026 Q1–Q3 revenue ₩14.3bn, 2.9x prior year [C]; press headlines call it "first AI listing this year" (2026) – listing details not verified [C headline only] | Predictive maintenance + factory AI platform | Industrial AI platform (Runway MLOps, agents, drawing AI); co-developed robot predictive maintenance "RPMS" with Hyundai Motor | Robot **motion data** → own unsupervised deep-learning model trained on normal operation, plus comparison of robots doing the same task → drive-unit diagnosis, setup-anomaly detection, alerts ≥5 days before failure; MLOps manages ~1,500 arms of several makers [C]. Exact signals (torque/current) not disclosed | **Yes – core case** (1,400+ Hyundai robots in 2026: Asan → Ulsan, India, Jeonju, Ulsan EV, Kia Hwaseong EV) | **High** | https://www.ddaily.co.kr/page/view/2026042316195995825 ; https://makinarocks.ai/use-case/industrial-robot-anomaly-detection-automotive-factory/ ; https://makinarocks.ai/news |
| OnePredict (원프레딕트) | KR | 2016 [M]; founder is SNU mech-eng professor [C] | Cumulative ₩51.8bn raised; passed KOSDAQ tech evaluation, preliminary IPO review targeted within 2026; S-OIL strategic investment [C] | Predictive maintenance → "AI Native Factory" | pdx (asset/line-level AI platform), cyclone (data + MLOps), guardione turbo / substation | On-site data collection and "AI-ready data" → AI diagnosis, root cause, failure timing → report + work order; 2–4 weeks of on-site retraining vs ~13 months typical (company claim) [C] | Not stated (turbines, substations, lines; rail, defence, data-centre cooling) | Med-High | https://www.tech42.co.kr/?p=121596 ; https://www.mt.co.kr/future/2026/04/07/2026032411170057332 ; https://onepredict.ai/ |
| Deeply (디플리) | KR | 2017 [C] | ₩2.5bn investment reported Jun 2026; selected by Bosch (Jun 2026) [C headlines] | Sound AI for quality + machine condition | "Listen AI": listens to machines and assembly steps | Microphones → own sound models on analysis server → pass/fail in <1 s per unit; used for **robot equipment ageing analysis**, motor noise, connector-click/bolt fastening; links to robot arms and MES [C] | **Yes** (robot ageing by sound; robot fastening sound on auto lines) | Med-High | https://deeplyinc.com/ ; https://www.mt.co.kr/future/2026/04/07/2026032913191531325 ; https://www.venturesquare.net/tag/%ec%98%88%ec%a7%80%eb%b3%b4%ec%a0%84/ |
| UDMTEK (유디엠텍) | KR | n/s | n/s | Factory AI on PLC data | Converts PLC control logic of any controller brand into a common language; OPTRA platform | PLC data via OPC/Modbus (OPTRA Edge) → monitoring, **equipment motion playback**, pattern analysis, predictive maintenance; "PLC eXpert"; US branch in Austin [C]. Exhibited at a Toyota internal tech show (Dec 2025 headline) [C] | Indirect (any PLC-driven equipment) | Med-High | https://www.udmtek.com/ ; https://www.venturesquare.net/tag/%ec%98%88%ec%a7%80%eb%b3%b4%ec%a0%84/ |
| FutureMain (퓨처메인) | KR (Suwon) | n/s | n/s | Predictive maintenance | ExRBM platform + portable diagnostic device | Equipment measurement data → proprietary AI with explainable diagnosis → auto fault diagnosis, remaining useful life, work orders; RAG "AI Smart Manual". Logos: Aramco, Bosch Rexroth, GM, LG, Samsung, HD Hyundai, SK [C] | Not stated | Med | https://www.futuremain.com/ |
| MotorSense (모터센스) | KR | n/s (spin-off) | n/s | Predictive maintenance (motors) | Wireless sensors + AI for motor failure prediction; showed at Hannover Messe 2026 and SMATEC 2026 [C headlines][S] | Add-on wireless sensors → AI → failure prediction | Motors | Med | https://www.venturesquare.net/tag/%ec%98%88%ec%a7%80%eb%b3%b4%ec%a0%84/ |
| INEEJI (인이지) | KR (Seongnam) | n/s | n/s | Process AI / energy | Explainable prediction for furnaces, kilns, boilers | Process data → deep temporal networks (UNIST/KAIST tech) → predicted values + guide settings; fuel savings [C] | No | Low-Med | https://www.ineeji.com/ |
| Gauss Labs (가우스랩스) | KR/US | 2020 [M] | SK hynix shown as customer/partner [C] | Factory AI (semiconductor) | Virtual metrology (Panoptes VM/IM) | Process + wafer state data → auto-trained models → predicted metrology for every wafer [C] | No | Low | https://gausslabs.ai/ |
| SKAI Intelligence (스카이인텔리전스) | KR | n/s | Series A from DS Investment Partners (Jun 2026); later round at ~₩100bn valuation [C] | Twin / simulation | Digital twins of industrial sites used to generate synthetic training data for robot AI | Site twin → synthetic data → robot model training [C] | Robots (training, not health) | Med | https://www.venturesquare.net/1090663/ ; https://www.venturesquare.net/1098169/ |
| RLWRLD | KR | n/s | ~$26M seed-2, ~$41M total seed (Feb 2026) [S] | Robot foundation model | Trains robot models on industrial site data [S] | – | Robots (control, not health) | Low-Med | https://www.crowdfundinsider.com/2026/02/264497-south-koreas-rlwrld-raises-26m-funding-to-scale-industrial-robotics-ai/ (403 on fetch) |
| InfoSeeds (인포시즈) | KR | n/s | Scale-up TIPS (Dec 2026) [C] | Twin | Digital twins that follow industrial process changes | n/s | n/s | Low-Med | https://www.venturesquare.net/1132748/ |
| MX-ON / MX Robotics (엠엑스온) | KR | n/s | n/s | Factory AI + robots | Integrated "autonomous manufacturing" (manufacturing AI + robotics) [C headline] | n/s | Yes (integration) | Low | https://www.venturesquare.net/1134131/ |
| Mobiltech (모빌테크) | KR | n/s | Leads ₩9bn national deep-tech R&D [C headline] | Simulation | Sim-to-real training for logistics robots | Virtual environment → trained policy → real robot | Mobile robots | Low | https://www.venturesquare.net/1134969/ |
| J-Solution & Pattern& (제이솔루션·패턴앤) | KR (Daegu) | n/s | Daegu city AI-solution demonstration project 2025–26 [S] | Predictive maintenance | Cross-validated AI failure prediction in two different factories | n/s | n/s | Low | https://etnews.com/20261125000398 |
| Superb AI (슈퍼브에이아이) | KR | n/s | n/s | Factory vision AI | Vision foundation model "ZERO" for defect detection and safety; used by Toyota, Denso Ten, Nippon Steel [C] | Images/CCTV → pretrained vision model → defects/safety events | No | Low | https://www.mt.co.kr/future/2026/04/07/2026032913191531325 |
| Neuromeka (뉴로메카) | KR | n/s | n/s | Robot maker (one line) | Cobots, industrial, mobile and delta robots [C title only] | – | Robot maker | Low | https://www.neuromeka.com/ |

### A2. Japan

| Name | Ctry | Founded | Funding / stage | Vertical | What it does | How | Robots / servo? | Rel. | Source |
|---|---|---|---|---|---|---|---|---|---|
| Linkwiz (リンクウィズ) | JP (Hamamatsu [M]) | 2015 [M] | Investment from Suzuki Global Ventures and Toyota Tsusho announced 18 Feb 2026 [C] | Robot software (self-correction + inspection) | Makes industrial robots correct their own taught paths per workpiece; in-line 3D inspection; cloud for deviation data; "L-Git" robot-program versioning SaaS (waiting list Oct 2026) | 3D point-cloud scan of each workpiece → match stored reference features → regenerate/correct teaching coordinates → send to robot, no line stop; deviation data to LINKWIZ FACTORY CLOUD. Mainly welding [C] | **Yes – core** (corrects for part variation, not robot kinematic calibration) | **High** | https://linkwiz.co.jp/ ; https://linkwiz.co.jp/products/l-robot/ |
| Brains Technology (ブレインズテクノロジー) | JP | Impulse launched 2014 [C]; company older [M] | n/s | Predictive maintenance / anomaly detection | "Impulse" anomaly-detection platform; Aug 2026 launched physical-AI / robot-introduction support | Sensor time series (temp, pressure, voltage, vibration, speed) + audio, image, video, 3D → patented auto-modelling ML → precursor/anomaly detection, factor visualisation; "35,000+ models running". Licence: usage-based or purchase [C]. Nabtesco (robot gear maker) appears in case studies [C] | Not stated for robots | Med | https://www.brains-tech.co.jp/impulse/ |
| AISing (エイシング) | JP (Tokyo) | 2016 (10th anniversary Dec 2026) [C] | Taisei Lamic investment (Jun 2026); Tokyo Gas capital alliance [C] | Edge AI inside machine control | Tiny learning algorithms (AiiR series) that run on microcontrollers; AI predictor added to PID loops (Omron project); vibration-suppression AI | Sensor/camera data → on-device model → alert to PLC or corrected control value. 80+ customers incl. Omron, Kawasaki Heavy, Hitachi Construction Machinery, Mabuchi Motor [C] | Control of machines; robots not a named product | Med | https://aising.jp/ |
| Mujin | JP | 2011 [C] | Series D first close ¥36.4bn (¥20.9bn equity + ¥15.5bn debt), cumulative ¥59.6bn; investors NTT, QIA, Salesforce Ventures (Dec 2025) [C] | Robot OS + digital twin (one line) | MujinOS / Mujin Controller drives robots of 10+ makers without teaching; real-time site twin | Motion planning + site twin | Yes (control) | Med | https://kepple.co.jp/articles/t83-7l28mqp |
| Adacotech (アダコテック) | JP | 2012 [M] | n/s | Inspection AI | CPU-only, few-sample anomaly detection on images/video; video-based equipment "predictive signs" | Images/video/multi-sensor → non-neural feature method → anomalies [C] | No | Low-Med | https://adacotech.co.jp/ |
| Skydisc (スカイディスク) | JP (Fukuoka) | 2013 [M] | n/s | Factory AI | Now mainly AI production scheduler "最適ワークス"; earlier abnormal-sound AI with Toyota Motor Kyushu (2021) [C] | Orders → AI schedule | No | Low | https://skydisc.jp/ |
| M2X | JP | Dec 2022 [C] | Series A total ¥1.14bn (Jul 2026) [C] | Maintenance SaaS | Maintenance cloud with AI agent (voice → structured fault record, Q&A); plans sensor connection; customers Toyota Motor Kyushu, Lotte, Rengo [C] | Human records → AI agent | No | Low-Med | https://kepple.co.jp/articles/0szf7pfhbfh |
| EML (設備保全総合研究所) | JP | n/s | Pre-Series A, DNX Ventures + Delight Ventures (Sep 2025) [S] | Maintenance planning | "EMLink" – maintenance plans/history, asset visibility [S] | n/s | No | Low | https://thebridge.jp/2025/09/eml-manufacturing-invisible-assets-visualization |
| HIBARI | JP (Numazu) | Nov 2024 [C] | Undisclosed round from JDLA + Deep30 (Feb 2026) [C] | Twin + AI | KOSEN student startup: AI + digital-twin solutions for factories | n/s | n/s | Low-Med | https://thebridge.jp/2026/03/hibari-raises-funding-from-jdla-and-deep30 |
| i Smart Technologies | JP (Aichi) | 2016 [M] | Grew out of Asahi Tekko practice [C] | Retrofit IoT | iXacs: bolt-on monitoring of old lines + kaizen/CO2 consulting [C] | Retrofit signals → waste visualisation | No | Low | https://istc.co.jp/ |
| Chitose Robotics (チトセロボティクス) | JP | n/s | n/s | Robot software | "crewbo" integration platform for industrial/collaborative robots; "retrofit physical AI" [C] | n/s on page | Yes | Low-Med | https://chitose-robotics.com/ |
| GEMBA | JP | n/s | ¥45M raised; building "GEMBA AI" on factory drawings [S] | Factory AI from drawings | Uses plant drawings as the base for shop-floor AI [S] | Drawings → AI | n/s | Low-Med | https://kepple.co.jp/articles/5khd3n-3l |
| LiLz | JP | n/s | n/s | Energy / inspection AI | "LiLz Insight" AI agent won 2026 Energy Conservation Grand Prize chairman's award [C headline] | n/s | No | Low | https://prtimes.jp/main/html/rd/p/000000086.000042105.html |

### A3. China (thin – see limits)

| Name | Ctry | Founded | Funding / stage | Vertical | What it does | How | Robots / servo? | Rel. | Source |
|---|---|---|---|---|---|---|---|---|---|
| Frequency Exploration (频率探索) | CN (Jiangsu) | 2021 [C] | Series A "tens of millions RMB", Yonghua + Changzhou Hi-tech (Aug 2023 – old) [C] | Predictive maintenance | "Equipment guardian" – AI replaces vibration analysts | Own wired/wireless sensors + gateways → mechanism (physics) models + small-data fault algorithms on vibration, sound, temperature, current → fault type, severity, life prediction in minutes; 40+ fault types, 50+ equipment types; plans LLM for customer data [C] | Not stated | Med | https://news.pedaily.cn/202308/520211.shtml |
| Lianzhi Tech (联智科技) | CN | n/s | Pre-A tens of millions RMB led by Turing VC (Oct 2019 – old) [S] | Predictive maintenance (motors) | Online monitoring/diagnosis of electric motors; Tsinghua EE team [S] | n/s | Motors | Med | https://www.36kr.com/p/1724550660097 (blocked on fetch) |
| NeuCloud (寄云科技) | CN (Beijing) | ~2013 (site copyright) | n/s | Industrial data platform + predictive maintenance apps | IIoT, time-series analysis, "Neu.ai" industrial agent platform, digital-twin apps for oil & gas | OT/IT data → ontology + generative AI + fault knowledge base → health assessment, diagnosis (case: Baoji Oilfield Machinery) [C] | Not stated | Low-Med | https://www.neucloud.cn/ |
| Mogulinker (蘑菇物联) | CN (Guangdong) | ~2016 (10th anniversary Mar 2026) [C] | Series C ~200M (currency n/s) [C] | Energy efficiency AI | AI control of compressed-air and utility rooms; "AI energy custody" (energy-as-a-service, no upfront cost) | 260,000 cloud-connected utility devices → AI control → 10–30% energy saving (claim); 6,000+ customers [C] | No | Med (energy model) | https://www.mogulinker.com/ |
| RONDS (容知日新) | CN (Anhui) | 2007 [M]; listed [M] | Public – not a startup | Predictive maintenance incumbent | Sensors + edge + cloud AI diagnosis + remote experts for heavy industry [C] | Add-on sensors → AI + experts | Not stated | Low (benchmark) | https://www.ronds.com.cn/ |
| CyberInsight (天泽智云) | CN | n/s | n/s | Industrial AI / PHM | Site title only: "industrial AI solutions" [C]. PHM heritage and Foxconn link are [M], unverified | n/s | [M] machine tools; unverified | ? | https://www.cyber-insight.com/ |
| SimWE (云道智造/云道智能) | CN (Beijing) | 2014 [C] | n/s | Simulation / physical AI | Simdroid multiphysics platform; Sim-PI trains virtual robot arms and humanoids before deployment; Sim-WM world model [C] | Physics simulation → training data | Robots (training) | Med | https://www.ibe.cn/ ; https://cj.sina.com.cn/articles/view/1726276573/66e4e3dd020018zbc |
| Lightwheel (光轮智能) | CN/US | 2023 [M] | n/s | Simulation data | SimReady asset library, egocentric data, "RoboFinals" simulation evaluation platform [C] | Sim assets → behaviour data → model evaluation | Robots (training) | Low-Med | https://www.lightwheel.ai/ |
| DexForce (跨维智能) | CN (Shenzhen) | 2021 [M] | n/s | Robot software / sim-to-real | DexVerse/PickWiz software, 3D sensors, humanoid W1; simulation-synthesised data [C] | Sim data → policy → robot | Yes (not health) | Low | https://www.dexforce.com/ |
| Mech-Mind (梅卡曼德) | CN | 2016 [C] | Listed in Hong Kong (09615.HK) [C]; Series C ~¥1bn 2021 [C] | Robot 3D vision (one line) | 3D cameras + Mech-Vision / Mech-Viz robot programming | Vision → path planning | Yes (vision) | Low | https://www.mech-mind.com/ ; https://en.wikipedia.org/wiki/Mech-Mind_Robotics |
| SmartMore (思谋科技) | CN | 2019 [M] | n/s | Factory AI / vision | Vision sensors, "industrial large model", robots; 730 enterprises served (claim) [C] | Vision AI | Some | Low | https://global.smartmore.com/ |
| Black Lake (黑湖科技) | CN (Shanghai) | 2016 [M] | n/s | Factory SaaS + agents | Cloud MES with AI agents for quoting/scheduling; 30,000+ factories (claim) [C] | Production data → agents | No | Low | https://www.blacklake.cn/ |
| Tongyuan (同元软控) | CN | n/s | n/s | System simulation | MWORKS modelling platform [C, thin] | – | n/s | Low | https://www.tongyuan.cc/ |

### A4. Germany / Austria / Switzerland

| Name | Ctry | Founded | Funding / stage | Vertical | What it does | How | Robots / servo? | Rel. | Source |
|---|---|---|---|---|---|---|---|---|---|
| IconPro | DE (Aachen [M]) | n/s | n/s; AWS startup partner [C] | Predictive maintenance + predictive quality | APOLLO: condition monitoring / predictive maintenance for **machine tools, measuring machines and robots**; ARES (predictive quality); TSAF (time-series anomalies) | Machine operations, conditions and events → ML → predictions/dashboards. Users: linrob (robot systems), OGP Messtechnik and Festo (measuring machines). Signal sources not disclosed [C] | **Yes** | **High** | https://www.iconpro.com/ ; https://www.iconpro.com/en/predictive-maintenance/ |
| Wandelbots | DE (Dresden) | 2017 [M] | n/s on site | Robot software + simulation | NOVA: one software layer over robots of many brands; links digital twin and shop floor; "simulation and live production in sync" at Schaeffler | Robot controllers + twin → program, simulate, deploy, manage fleet. Partner logos: UR, Yaskawa, KUKA, FANUC, ABB, Stäubli, NVIDIA, Microsoft, SAP; customers VW, Schaeffler [C]. No health/calibration feature described | **Yes** (control/sim) | **High** (adjacent; could add health) | https://wandelbots.com/ |
| gemineers | DE (Aachen) | n/s | n/s | CNC digital twin | Digital twin of each machining process and part | High-frequency CNC data (spindle load/power, temperature, vibration) + optional sensors → physics models of cutting force, tool deflection, wear → on-machine shape deviation, anomalies, OEE; install <15 min; partners DMG MORI, GROB, Fraunhofer IPT; 30+ customers [C] | **CNC – core** | **High** | https://www.gemineers.com/ |
| SPREAD AI | DE (Berlin) | ~2019 [M] | n/s on site | Engineering knowledge graph / product twin | Turns scattered engineering data into "product twins" | PLM, CAD, ERP, simulation, tests, requirements, **documents**, tickets → shared ontology (40+ connectors) → AI agents answer questions, trace failures to parts/requirements, impact graphs. Logos VW, Audi, Mercedes, BMW, Bosch, Airbus; KUKA testimonial. Price by connected systems and users [C] | Products, not machines in operation | **High** (closest "twin from documents") | https://www.spread.ai/ |
| WAKU Robotics | DE (Radeberg [S]) | n/s | n/s | Robot maintenance software | WAKU Care: maintenance platform for robot and machine fleets + "Intelligent Maintenance Agent" | Machine data via REST / MQTT / OPC UA → condition-based rules, anomaly alerts → cases, work orders, spare parts. Covers mobile robots, industrial arms, cobots, humanoids. 100+ companies, 15,000+ machines (claim). 14-day free trial [C] | **Yes** (fleet maintenance) | Med-High | https://www.waku-robotics.com/ |
| aiomatic | DE (Hamburg) | n/s | €2M round 2024 incl. EIT Manufacturing; 26 staff; 15–20 customers (Aug 2024 – old) [C] | Predictive maintenance | "Digital maintenance assistant"; claims 8x faster deployment; says it supports complex robotic systems and machine tools | Existing machine data → pattern detection → warnings [C] | Claimed | Med-High | https://www.eit.europa.eu/news-events/news/innovative-ai-start-aiomatic-shapes-future-predictive-maintenance (note: aiomatic.com now shows an unrelated-looking consultancy page – status unclear) |
| ENLYZE | DE (Cologne [M]) | n/s | n/s | Machine data platform | Connects directly to machine controllers; managed data stack | Controller data + edge devices → contextualised data in 2–3 weeks → OEE, traceability, downtime capture. Monthly "pay-as-you-grow" subscription [C] | Any controller-driven machine | Med | https://www.enlyze.com/ |
| SyncTwin | DE | n/s | n/s | Twin / simulation | OpenUSD factory twins for people and AI agents | ERP, MES, PLM, CAD, spreadsheets, even PowerPoint/Excel floorplans → one versioned OpenUSD model → agent API [C] | Not stated | Med | https://www.synctwin.ai/ |
| machineering | DE (Munich) | 2009 [C] (pre-2012) | Owner-managed [C] | Virtual commissioning | iPhysics: physics twin from CAD to test PLC and robot programs before hardware exists; 1,600+ licences [C] | CAD → physics model ↔ PLC/robot programs | Yes (simulation) | Med | https://www.machineering.com/ |
| TVARIT | DE (Frankfurt) / IN | 2019 [C] | State of Hesse support [C] | Process AI for metals | TiA: prescriptive AI for die casting, furnaces, steel | PLC/DCS/SCADA/MES/lab data via OPC UA/MQTT → ML + process knowledge → settings; claims up to 30% less energy, 45% less scrap; Mitsubishi Electric partner [C] | No (process) | Med | https://tvarit.com/ |
| Akselos | CH (Lausanne [M]) | 2012 [M] | n/s | Structural physics twin | Live structural twin of large assets | Existing drawings + sensor, inspection, historian data → reduced-basis FEA (claims 1,000x faster, within 1% of FEA) → real structural condition, life extension ("+6 years", 64% capital saving cited from WEF paper), supports repair-or-replace calls. Shell, Adriatic LNG, Braskem [C] | No (static assets) | Med-High (asset-life economics) | https://akselos.com/ |
| remberg | DE (Munich) | 2018 [C] | €15M Series A+ (May 2025), €28M total; Acton, Oxx, Earlybird, Speedinvest [C] | Maintenance platform | AI maintenance platform; QR code on machine → AI chat with repair suggestions from history; 150+ customers, 1M+ assets [C] | Asset history → AI copilot | No | Med | https://www.munich-startup.de/109860/remberg-series-a/ |
| Senzoro | AT (Vienna) | n/s | n/s | Predictive maintenance | Ultrasound condition monitoring (own sensors SI 2, ST 8/9); customers Siemens, Voith [C] | Ultrasound sensors → analytics | n/s | Med | https://www.senzoro.ai/ |
| craftworks | AT (Vienna) | n/s | n/s | Factory AI | navio MLOps platform; predictive maintenance / quality projects; voestalpine, Audi, ÖBB [C] | Customer data → custom ML | n/s | Low-Med | https://www.craftworks.ai/ |
| plus10 | DE (Stuttgart/Augsburg) | n/s | n/s | Factory AI | Shannon / Darwin / Hopper: operator assistance from high-frequency machine data [C] | High-frequency line data → ML → fix suggestions | Automated lines | Med | https://plus10.de/ |
| elunic | DE (Munich) | n/s | n/s | Factory AI | AI.SEE inspection; "eluna" office AI replaced ShopfloorGPT [C] | – | No | Low | https://www.elunic.com/ |
| micropsi industries | DE (Berlin [M]) | n/s | n/s | Robot software | MIRAI / MIRAI 2: camera-guided robot skills without CAD or camera calibration [C] | Camera → learned controller | Yes | Low-Med | https://www.micropsi-industries.com/ |
| Synera | DE | n/s | n/s | Engineering AI agents | Agents for CAE pre-processing, RFQ, design-to-cost; NASA, Airbus, BMW, Hyundai Motor Group [C] | CAD/CAE → agents | No | Low-Med | https://www.synera.ai/ |
| Sereact | DE (Stuttgart [M]) | n/s | $116M Series B led by Headline [C] | Robot AI (warehouse) | Cortex model runs picking robots [C] | – | Robots (not health) | Low | https://sereact.ai/ |
| Linexa | DE (Munich) | n/s | €2M pre-seed led by Project A [S] | Factory AI on PLC logic | Links machine control logic to a unified data model as a base for AI [S] | PLC logic → data model | Indirect | Med | https://www.computer-automation.de/steuern-und-regeln/startup-entwickelt-ki-plattform-fuer-industrielle-steuerungssysteme-917215.htm (not opened) |

### A5. France / Luxembourg

| Name | Ctry | Founded | Funding / stage | Vertical | What it does | How | Robots / servo? | Rel. | Source |
|---|---|---|---|---|---|---|---|---|---|
| Inbolt | FR | n/s | n/s on site | Robot software | Real-time 3D guidance so robots adapt to part position | Robot-mounted 3D camera + AI model trained on CAD → pose in <80 ms → corrected motion to controller; station twin from CAD to check reach/cycle time. FANUC, ABB, KUKA, Yaskawa, UR, Comau; Stellantis, Ford, thyssenkrupp, Beko [C] | **Yes** | Med-High | https://www.inbolt.com/ |
| Fuzzy Logic Robotics | FR | n/s | n/s; active in 2026 [C] | Robot software | Brand-agnostic real-time control + simulation (Fuzzy Studio/RTC); pivot to "Physical AI": WeldMate welding cell and an **MCP gateway connecting AI apps to industrial robots** [C] | Scan part → select seams → produce; no-code sequencer | **Yes** | Med-High | https://flr.io/ |
| SeADvance | FR (Marseille) | n/s | Seed closed Feb 2025 (Advans Lab, Rise Partners); larger round planned [C] | Ageing simulation / long-range failure prediction | Simulates how equipment ages and predicts failures **24–72 months ahead**, without sensors | Equipment lifetime, usage and maintenance history → engineering + AI simulation → failure/error forecast, updated live. First case: 3,200 gas meters for NaTran. Licence model [C] | No (meters; targets rail, air, energy) | Med-High (maintenance date that moves; planning horizon) | https://www.lejournaldesentreprises.com/article/la-deeptech-seadvance-leve-des-fonds-pour-son-outil-de-prediction-de-pannes-2118970 |
| Amiral Technologies | FR (Grenoble/Paris) | n/s | n/s | Predictive maintenance | DiagFit failure-prediction software with "blind mode"; Airbus, SNCF, Thales, Schneider, Volvo, Framatome [C] | Time-series → automated detection/diagnosis | Not stated | Med | https://www.amiraltechnologies.com/ |
| DiagRAMS Technologies | FR (Lille) | 2019 [C] | €1.2M (Sep 2023) after €1.7M (2021); Ponticelli strategic investor (old) [C] | Predictive maintenance | Inria-derived software using data already in the plant, no new sensors | Production + maintenance data → anomaly detection, diagnosis, failure prediction; claims energy benefit [C] | Not stated | Med | https://www.actuia.com/actualite/diagrams-technologies-leve-12-million-deuros-pour-accelerer-le-developpement-de-sa-solution-de-maintenance-predictive-dediee-a-lindustrie/ |
| Astriis | FR (Grenoble) | 2022 [C] | €1.7M (Oct 2025: €0.7M equity + €1M debt); France 2030 laureate [C] | Predictive maintenance | "Astrion" SaaS: AI + signal processing for rotating-machine defects; tested by EDF, TotalEnergies [C] | Signals → AI | Rotating machines | Low-Med | https://www.lejournaldesentreprises.com/breve/la-deeptech-grenobloise-astriis-leve-17-million-deuros-2128740 |
| Samp | FR | n/s | n/s | Twin from scans + documents | "Shared Reality" twin of process plants | 3D laser scans → AI equipment-level model → linked to P&IDs, technical documents, CMMS, historians; self-service updates. Teréga, SUEZ, Storengy [C] | No (plants) | Med (method) | https://www.samp.ai/ |
| Dessia Technologies | FR (Antony) | n/s | Bpifrance, EIT Manufacturing, GoCapital logos [C] | Engineering AI | Agents that reason on CAD geometry, rules, documents; Renault, Safran, Airbus, Valeo [C] | CAD/PLM/docs → executable knowledge → verify/generate designs | No | Low-Med | https://www.dessia.io/ |
| Braincube | FR (Issoire) | 2007 [C] (pre-2012) | n/s | Process AI | Real-time process optimisation platform [C] | Process data → AI | No | Low | https://www.braincube.com/ |
| Wizata | LU | n/s | n/s | Process AI | Plant "digital twin" data hub + AI lab + closed-loop control; Holcim, ArcelorMittal, SKF; 100+ plants (claim) [C] | Plant data → models → recommendations/closed loop | No | Low-Med | https://www.wizata.com/ |

### A6. Nordics

| Name | Ctry | Founded | Funding / stage | Vertical | What it does | How | Robots / servo? | Rel. | Source |
|---|---|---|---|---|---|---|---|---|---|
| Cognibotics | SE (Lund) | 2013 [M] | n/s | **Robot calibration** + robot motion tech | MPToolSuite / "CogniCal" elasto-kinematic calibration; cobot calibration; plus own robots (HKM1800, SigmaTau) and a robot language | Measurement with C-Track or third-party laser tracker → elasto-kinematic model of mechanical imperfections and deflection → "parameter key" → Accuracy Add-On applies it via post-processor, online processor or inside the controller. Brands: ABB, Comau, Yaskawa, KUKA, UR, FANUC. Sold as package, service, add-on [C]. Not described as AI/ML | **Yes – calibration core** | **High** | https://cognibotics.com/ ; https://cognibotics.com/en/products/mptoolsuite |
| IPercept | SE (Stockholm) | n/s | n/s | CNC machine health | One patented device on the moving side of a machine tool; "Motion Pattern Method" | Single add-on device, **no controller integration**, self-configures in ~2 h → component-level health trends (bearings, ballscrews, guides, spindle) + recommended action, spindle dynamic test, utilisation. 50+ machine brands; Saab, Toyota, Bosch, Scania. 30-day technical evaluation [C] | **CNC axes/spindles – core** | **High** | https://www.ipercept.io/ |
| Viking Analytics | SE (Gothenburg) | n/s | n/s | Predictive maintenance software | MultiViz vibration analytics, sensor-agnostic (50+ sensor brands) | Vibration data via MQTT → unsupervised per-sensor models ("modes") → prioritised alerts, no thresholds [C] | Rotating machines | Med | https://vikinganalytics.se/ |
| Ekkono | SE | n/s | HMS Networks became shareholder; Danfoss licence, Siemens agreement [C] | Edge ML | Tiny C/C++ library for on-device training; per-unit models, virtual sensors, RUL; Volvo, Alfa Laval, Atlas Copco [C] | Device sensor data → incremental learning on device | Embedded in machines | Med | https://www.ekkono.ai/ |
| Rotomate | FI (Helsinki) | 2024 [C] | €2.1M pre-seed led by Kvanted (Jun 2026) [C] | Reliability AI | Reads machine + operational data + maintenance records → root cause + suggested action; Metsä, SSAB, Aurubis [C] | Existing data → AI analysis | Heavy plant | Med | https://thenextweb.com/news/rotomate-pre-seed-funding-industrial-ai |
| Simumatik | SE (now "a Virtualware product") [C] | n/s | Owned by Virtualware [C] | Virtual commissioning | Web-based machine twins to test automation before hardware; Bosch BGSW, Kornit [C] | Emulation | Yes (simulation) | Low-Med | https://simumatik.com/ |
| Intelecy | NO (Oslo) | n/s | n/s | Process AI | No-code ML for process engineers; TINE, Shell [C] | Process data → models → predictions to control system | No | Low | https://www.intelecy.com/ |
| Treon | FI | n/s | Headline: "lands 68m" (currency/date not verified – page blocked) [S] | Sensors + industrial AI | Wireless condition-monitoring sensors [S] | Add-on sensors | n/s | Low-Med | https://www.computerweekly.com/news/366641450/Treon-lands-68m-to-accelerate-industrial-AI-innovation |

### A7. Netherlands / UK

| Name | Ctry | Founded | Funding / stage | Vertical | What it does | How | Robots / servo? | Rel. | Source |
|---|---|---|---|---|---|---|---|---|---|
| Samotics | NL | n/s | €14.5M round Dec 2021 (old) [C]; ABB strategic technology partner [C] | Predictive maintenance + energy | SAM4: monitors motor-driven equipment from the electrical cabinet | Current + voltage at the motor control cabinet (or ABB drives) → electrical signature analysis + human reliability engineers → diagnosis, urgency, action; energy-performance view; <60 min install [C] | Motors/pumps (fixed-speed style assets; not servo robots) | Med-High (method: no sensor on machine) | https://www.samotics.com/ ; https://tech.eu/tag/predictive-maintenance/ |
| Sensorfact | NL | n/s | n/s on site ([M]: reported acquired by ABB in 2025 – verify) | Energy + machine monitoring for SMEs | Energy, gas, compressed air, OEE, predictive maintenance; 4,000+ customers [C] | Add-on sensors → software + advice | No | Med (energy) | https://www.sensorfact.eu/ |
| IXON | NL | n/s | n/s | Machine-builder IIoT | Remote access + service portal; 2,500+ machine builders [C] | Edge gateway → cloud | Indirect | Low | https://www.ixon.cloud/ |
| INSPHERE | UK | "over a decade" [C] | Grant-funded software project [C] | **Robot accuracy / metrology** | IONA robot tracking system + ORA software; resells Renishaw RCS robot diagnostics/calibration | Metrology sensors track the robot in real time → guidance/monitoring of robotic machining; AMRC Cymru, NCC [C] | **Yes – accuracy** | Med-High | https://www.insphereltd.com/ |
| Monolith AI | UK | n/s | **Now part of CoreWeave** [C] | Engineering test AI | Self-learning models on test data; test-plan optimisation, anomaly detection in test channels, system calibration module; BMW, Mercedes, Honda, Nissan [C] | Test-bench data → ML | No (R&D labs) | Med | https://www.monolithai.com/ |
| PhysicsX | UK | n/s | n/s on site ([S]: $300M round led by Temasek mentioned in Chinese press, 2026) | AI simulation | Physics-AI platform for engineering; CAD-P agents; Siemens Energy, Microsoft, NVIDIA [C] | Simulation data → physics AI | No (design) | Low-Med | https://www.physicsx.ai/ ; https://cj.sina.com.cn/articles/view/1726276573/66e4e3dd020018zbc |
| Luffy AI | UK | n/s | n/s | Adaptive control AI | "Neuroplastic" controllers (~10 KB, ~21 µs) that replace or complement control loops in robots, drives, furnaces [C] | On-controller adaptive network | Yes (control) | Med | https://www.luffy.ai/ |
| Intelligent Core | UK | n/s | £2M (Dec 2025) [C] | Industrial AI | "Real-time autonomous intelligence" for critical industries [C snippet] | n/s | n/s | Low | https://tech.eu/tag/predictive-maintenance/ |

### A8. Italy / Spain / Portugal / Turkey / Central-Eastern Europe

| Name | Ctry | Founded | Funding / stage | Vertical | What it does | How | Robots / servo? | Rel. | Source |
|---|---|---|---|---|---|---|---|---|---|
| Newtwen | IT (Padua) | n/s | EU-funded; NVIDIA Inception [C] | Embedded physics twin | Real-time physics models that run on the microcontroller as **virtual thermal sensors** for motors/inverters; "Twin Fabrica" generates them [C] | Design data → reduced physics model → runs in the drive → temperature estimates + control | Motors/drives (component level) | Med-High (method) | https://www.newtwen.com/ |
| MIPU Predictive Hub | IT | 2012 [C] | n/s | Predictive maintenance + energy | Machine / production / process health; claims 20% energy-cost cut [C] | n/s | n/s | Med | https://www.mipu.eu/ |
| Aingura IIoT | ES (San Sebastián) | n/s | Linked to INZU Group; EU/CDTI project funding [C] | Industrial AI (machine tools heritage [M]) | Proprietary AI for energy efficiency, useful life, maintenance; cases now infrastructure/utilities [C] | n/s on site | [M] machine tools/servo – not confirmed on site | Med | https://www.ainguraiiot.com/ |
| Savvy Data Systems | ES (San Sebastián) | n/s | n/s | Machine data platform | Captures PLC/CNC/SCADA data, edge-fog-cloud AI; 700+ installations; machine-tool builders; Airbus, CAF [C] | Controller data → platform | CNC | Med | https://www.savvydatasystems.com/ |
| Delfos Energy | ES (Barcelona) | n/s | €6.3M (Jan 2024 – old) [C] | Renewables "virtual engineer" | Real-time AI for renewable asset performance [C snippet] | n/s | No | Low | https://tech.eu/tag/predictive-maintenance/ |
| Stratio (Automotive) | PT | n/s | $12M Series A (Nov 2021 – old) [C] | Predictive fleet maintenance | AI on vehicle data [C snippet] | Vehicle data → AI | No | Low | https://tech.eu/tag/predictive-maintenance/ |
| Sensemore | TR | n/s | n/s | Machine health | Machine Health AI + data-acquisition devices; energy monitoring / decarbonisation; logos Arçelik, Bosch, Ford, Siemens, Toyotetsu, Baykar; claims detection 2–4 months ahead [C] | Own devices → AI | Not stated | Med | https://sensemore.io/ |
| robolaunch | TR [M] | n/s | Simya VC, Driventure [C] | Factory vision AI | Inline surface inspection for automotive with station twin for synthetic defects; Ford Otosan, Beko [C] | Cameras → vision AI | No | Low | https://www.robolaunch.io/ |
| Neuron Soundware | CZ (Prague) | n/s | Inven Capital; Horizon Europe/TACR grants [C] | Predictive maintenance (sound) | nEdge devices learn each machine's healthy sound | Acoustic + vibration add-on sensors → edge AI → ranked anomalies; no PLC integration; lists **CNC, robots, welding machines**; Siemens, E.ON, ABB logos [C] | **Yes (listed)** | Med-High | https://www.neuronsw.com/ |
| twinzo | SK [M] | product since 2019 [C] | n/s | Live 3D factory twin | Location + SAP/MES/OPC-UA data in a live 3D model; Škoda, ABB, Denso [C] | RTLS + systems → 3D twin | No (flows) | Low-Med | https://www.twinzo.com/ |
| Elmodis | PL (Kraków) | n/s | SET Ventures, Innovation Nest, Meidensha [C] | Motor analytics + energy | Edge devices measure motor current/voltage → hundreds of KPIs → efficiency + failure prevention; Xylem [C] | Electrical signals → ML | Motors | Med | https://www.elmodis.com/ |
| Robotec.ai | PL (Warsaw) | n/s | **Now part of AMD** [C] | Simulation / twins | RoSi simulation, AIKROS operational twin, SLINGSHOT auto-generates simulation-ready site twins from LiDAR/photos [C] | Scans → twin → robot validation | Robots (simulation) | Med | https://robotec.ai/ |
| Nomagic | PL | n/s | n/s | Warehouse robot AI | "AI Brain" for picking robots with 24/7 monitoring; Zalando, ASOS [C] | – | Robots (not health) | Low | https://nomagic.ai/ |
| Edmund | CZ (Prague) | n/s | €2.5M led by FORWARD.one [S] | Fault-analysis AI | AI platform for failure analysis in industry [S] | n/s | n/s | Med | https://www.startbase.de/news/edmund-erhaelt-25-mio-euro-fuer-ki-plattform-zur-fehleranalyse-in-der-industrie/ (not opened) |

### A9. Israel

| Name | Ctry | Founded | Funding / stage | Vertical | What it does | How | Robots / servo? | Rel. | Source |
|---|---|---|---|---|---|---|---|---|---|
| Quantiix (formerly 3d Signals) | IL | n/s | **Rebranded** from 3d Signals [C] | Machine monitoring / "Physical AI for manufacturing" | Shop-floor visibility, defect and failure warnings, energy analysis | Clip-on **current + acoustic sensors on power leads, no PLC integration** → dEdge device → cloud models trained on production data with user labelling → machine states, suspect parts, failure warnings "hours before a stop", energy by machine [C] | CNC and any machine | Med-High | https://www.quantiix.ai/ |
| Razor Labs | IL | n/s | Listed [M] | Predictive maintenance (mining) | DataMind AI: sensor fusion for mobile fleets and fixed plant | Vibration, oil analysis, condition reports, maintenance records, historian → fused diagnosis + recommended action; Glencore pilot, Newcrest [C] | No | Low-Med | https://www.razor-labs.com/ |
| Feelit | IL | n/s | $8.3M Series A (Sep 2025) [C] | Sensor + AI | Printed nano-material sticker sensors on valves, pipes, steam traps; Merck, Henkel, Continental [C] | Sticker sensor → edge → analytics | No | Low | https://www.feelit.tech/ |
| Plataine | IL | n/s | n/s | Factory AI | AI agents for scheduling, material and tool tracking in composites/aerospace [C] | IIoT + scheduling AI | No | Low | https://www.plataine.com/ |
| Odysight.ai (ex-ScoutCam) | IL | n/s | NASDAQ + TASE: ODYS; $0.9M revenue 9M-2026, $16M backlog [C] | Visual predictive maintenance | Micro-cameras + AI inside hard-to-reach machinery; NASA, Honeywell, Elbit [C] | Embedded cameras → vision AI | No | Low | https://www.odysight.ai/ |
| Augury | IL/US | n/s | $75M at ~$1bn+ (Feb 2025) [S] | Machine health (one line – covered elsewhere) | Vibration/acoustic sensors + AI; ~80% brownfield, little robot use [S] | Add-on sensors | No robots | Benchmark | https://siliconangle.com/2025/02/19/augury-raises-75m-ai-driven-industrial-equipment-health-repair-process-optimization/ |
| Grobotics | IL | 2026 [S] | Innovation Authority startup-fund grant [S] | Edge AI failure prediction | "Machine-independent Edge-AI for real-time failure prediction" [S] | n/s | n/s | Med (new entrant) | https://innovationisrael.org.il/en/importWinner/517281820 (403 on fetch) |
| AnyMaint | IL | n/s | Innovation Authority listing [S] | Maintenance SaaS | Claims up to 70% less downtime [S] | n/s | n/s | Low | https://innovationisrael.org.il/en/importWinner/516325263 |
| Tisar | IL | n/s | n/s | Predictive/prescriptive maintenance | Rotating machinery [S] | n/s | n/s | Low | https://startupim.com/company/tisar-ltd |
| proteanTecs | IL | n/s | $35M (2019 – old) [C] | Chip/electronics health | In-chip monitoring of electronics health [C snippet] | On-chip agents → analytics | No | Low | https://tech.eu/tag/predictive-maintenance/ |
| Presenso | IL | n/s | Siemens partnership 2019 (old); [M] later bought by SKF | Predictive maintenance (historic) | ML failure prediction [C snippet] | – | – | Historic | https://www.calcalistech.com/tags/Predictive_Maintenance |

### A10. India

| Name | Ctry | Founded | Funding / stage | Vertical | What it does | How | Robots / servo? | Rel. | Source |
|---|---|---|---|---|---|---|---|---|---|
| Infinite Uptime | IN (Pune) / US | n/s | n/s on site | Prescriptive maintenance for heavy industry | PlantOS sold as "Production Outcomes as a Service"; **Plant Fusion ranks maintenance, spares and replacement by risk** | Own + third-party sensors, PLC/historian, process, inspection, oil data → dynamic FMEA + 24x7 human review → prescription as work order → validated outcome. ~1,000 plants in 26–28 countries (site figures inconsistent); JSW, Vedanta, THK, CEAT [C] | No (kilns, mills, cranes, gearboxes) | Med-High (business model + replacement prioritisation) | https://www.infinite-uptime.com/ |
| minto.ai | IN (Hyderabad) | projects since 2017 [C] | n/s | Equipment intelligence | spiderAI: agentic system over signals **plus manuals, maintenance history, work orders**; iHz device does motor-current analysis at the panel (no sensor on machine) | Signals + documents + human-verified facts → LLM-based reasoning → ranked findings with evidence, job cards; SAIL, Tata Steel [C] | No (process plants) | Med-High (documents + live data) | https://www.minto.ai/ |
| Aerie Industrial (formerly Nanoprecise) | CA / IN | n/s | **Rebranded** from Nanoprecise [C] | Predictive maintenance | AerieMD 6-in-1 wireless sensor + AerieOS "agentic reliability platform" with evidence trail, plant memory, MCP server | Sensors + CMMS + documents → per-asset baseline → diagnosis, expert-confirmed → work request; Petronas, Tata Steel [C] | No | Med | https://aerieindustrial.ai/ |
| Faclon Labs | IN (Mumbai) / US | n/s | n/s | IIoT + AI platform | I/O Sense dashboards, Bruce AI copilot, no-code ML; energy management + vibration monitoring [C] | Modbus/OPC/LoRa → unified namespace → ML | No | Low-Med | https://faclon.com/ |
| UptimeAI | IN/US [M] | n/s | n/s | Reliability AI agents | Root-cause, maintenance-optimisation, HAZOP agents that read **P&IDs**, FMEA, trends; push to CMMS; Shell, BPCL, Cemex [C] | Plant data + documents → agents | No | Med | https://www.uptimeai.com/ |
| Intangles | IN (Pune) | 2014 [C] | $30M led by Avataar (Oct 2025) [C] | Vehicle predictive health | "Physics-based AI" + digital twin of vehicles; flags faults before trouble codes [C] | Vehicle data → physics + ML | No (trucks) | Low-Med | https://www.intangles.ai/ |
| CynLr | IN | n/s | $15M total [C] | Robot vision | Vision stack + dual-arm systems that handle unknown objects [C] | Vision hardware + software | Robots (not health) | Low | https://www.cynlr.com/ |
| Haber | IN origin [M], HQ Chicago [C] | n/s | n/s | Process AI | "Mt. Fuji" connects to control systems and recommends/acts within bounds; 100+ sites; Tata Steel, ITC [C] | Control-system data → AI | No | Low | https://www.haberwater.com/ |
| Detect Technologies | IN origin [M], HQ Houston [C] | n/s | n/s | Safety vision AI | T-Pulse on existing cameras; Shell, Koch [C] | Cameras → vision AI | No | Low | https://detecttechnologies.com/ |
| Peer Robotics | IN origin [M], HQ Detroit [C] | n/s | n/s | Mobile robots | Autonomous pallet movers [C] | – | AMR maker | Low | https://www.peerrobotics.ai/ |

### A11. Taiwan / Singapore

| Name | Ctry | Founded | Funding / stage | Vertical | What it does | How | Robots / servo? | Rel. | Source |
|---|---|---|---|---|---|---|---|---|---|
| MetAI | TW | ~2023 [C] | $4M seed: NVIDIA, Kenmec, Solomon, SparkLabs Taiwan (Jan 2025 – old) [C] | Twin / simulation | Turns CAD into simulation-ready 3D environments in minutes + synthetic data; fabs, warehouses | CAD → AI conversion → "SimReady" twin (Kenmec warehouse: thousands of hours → ~3 minutes, claim) [C]. Planned US HQ move in 2025 – outcome not verified | Layout-level (AMRs, automation) | Med-High (twin generation) | https://techcrunch.com/2025/01/14/nvidia-backs-metai-a-taiwanese-startup-that-creates-ai-powered-digital-twins/ |
| Profet AI (杰倫智能) | TW | n/s | n/s | Factory AutoML + agents | No-code ML and "Domain Twin" for manufacturers; 400+ APAC clients; equipment-condition warnings among use cases [C] | Structured factory data → AutoML → agents | No | Low-Med | https://www.profetai.com/ |
| Augmentus | SG / US | n/s | n/s | Robot software | "Describe the job, AI programs the robot": AutoPath generates native robot code from CAD or 3D scan; Pro version adapts paths to each part in real time | Scan/CAD → AI path planning + simulation checks → code for ABB, FANUC, KUKA, Yaskawa, Kawasaki, UR, Doosan, etc. [C] | **Yes** | Med-High | https://www.augmentus.tech/ |
| Eureka Robotics | SG | n/s | n/s | Robot vision / precision | 3D camera + controller + StereoPick (includes calibration step); FANUC, ABB, UR, AUBO, Yaskawa; Pratt & Whitney, Subaru [C] | Stereo vision AI | **Yes** | Med | https://www.eurekarobotics.com/ |
| Groundup.ai | SG | n/s | $4.25M Series A led by Tin Men Capital [C] | Predictive maintenance | "Cognitive Maintenance": health scores, anomaly detection, AI root cause; Coca-Cola Bottling Saudi, Singapore Navy, Etihad Rail [C] | Sensors → agentic AI | n/s | Med | https://groundup.ai/ |
| Auk Industries | SG [M] | n/s | n/s | Retrofit machine monitoring | Plug-and-play edge nodes on any machine → OEE and performance baselines; Fonterra, YKK, Mattel [C] | Add-on signals → analytics | Any machine | Low-Med | https://www.auk.industries/ |
| Arcstone | SG | n/s | n/s | Factory software | MES suite + AI app builder; Gartner Cool Vendor 2022 [C] | – | No | Low | https://www.arcstone.co/ |

### Inferences (A)
- Robot-arm health as a standalone product is rare; it appears as a use case inside broader platforms (MakinaRocks, IconPro, Neuron Soundware, Deeply, aiomatic, WAKU).
- Robot accuracy is served by metrology-plus-model specialists (Cognibotics, INSPHERE) and by "see the part and adapt" companies (Linkwiz, Inbolt, Augmentus, Eureka, micropsi) that sidestep calibration rather than track it.

### Gaps (A)
- Founding years and funding totals are missing for many rows because company sites omit them and I could not search databases.
- China, Taiwan and Turkey are under-covered.

---

## (B) Deep profiles – the 10 most relevant

### Takeaway
The closest functional overlaps are MakinaRocks (robot health at fleet scale), IconPro (robot/machine-tool condition monitoring), Cognibotics (robot calibration), Linkwiz (robot self-correction), IPercept and gemineers (moving-machine health/twins for CNC), Wandelbots (robot software layer with simulation), SPREAD (twin from engineering documents), Akselos (physics twin tied to asset-life money decisions) and OnePredict (Korea's scaled predictive-maintenance player). None covers the whole proposition.

### 1. MakinaRocks (마키나락스), South Korea
- **How it works:** Co-developed "RPMS" with Hyundai Motor. Uses robot **motion data** and deep learning; functions are drive-unit condition diagnosis, setup-anomaly detection and change alerts. Own unsupervised model learns the data distribution of normal operation; robots doing the same task are compared to rank which need inspection; models are tailored per process — [ddaily](https://www.ddaily.co.kr/page/view/2026042316195995825); [use case](https://makinarocks.ai/use-case/industrial-robot-anomaly-detection-automotive-factory/)
- **Deployment:** Started at Hyundai Asan; expanding to Ulsan, India, Jeonju, Ulsan EV plant and Kia Hwaseong EV; 1,400+ robots in 2026; MLOps environment manages hundreds of robots from different makers (site says ~1,500 arms) — same sources.
- **Claims:** Failure predicted ~5 days ahead with >90% accuracy (company/Hyundai statement, not independent) — [ddaily](https://www.ddaily.co.kr/page/view/2026042316195995825)
- **Wider product:** Runway MLOps, agentic control of PLCs in a battery "software-defined factory", PLC code interpretation (94% accuracy claim), drawing AI "DrawX", defence ship maintenance — [use cases](https://makinarocks.ai/use-cases/?cat=12); [news](https://makinarocks.ai/news)
- **Traction 2026:** Cumulative revenue ₩14.3bn by Q3 (2.9x); ₩2.75bn Chungnam TP project; ₩11.8bn MOTIE R&D consortium (hot forging) — [news](https://makinarocks.ai/news)
- **Pricing:** not found.
- **Weaknesses (inference):** project/platform business tied to large Korean groups; no public sign of a physics twin, calibration tracking, energy or repair-vs-replace output; signals used are undisclosed; five-day horizon is short for maintenance planning.

### 2. IconPro, Germany
- **How it works:** APOLLO = condition monitoring and predictive maintenance for machine tools, measuring devices and robots; tracks machine operations, conditions and events; ARES for root-cause/prediction, TSAF for time-series anomaly detection — [site](https://www.iconpro.com/); [use-case page](https://www.iconpro.com/en/predictive-maintenance/)
- **References:** linrob uses APOLLO for predictive maintenance of its robot systems; OGP Messtechnik and Festo for measuring machines — [use-case page](https://www.iconpro.com/en/predictive-maintenance/)
- **Pricing:** site says "without costly development or licences"; no numbers — [site](https://www.iconpro.com/)
- **Weaknesses (inference):** small firm selling software plus services; data sources/methods not disclosed; robot reference is a small linear-robot maker, not a 6-axis OEM fleet.

### 3. Cognibotics, Sweden
- **How it works:** "CogniCal" elasto-kinematic calibration: measure with C-Track or a third-party laser tracker; fit a model of mechanical imperfections and deflections; output a "parameter key"; the Accuracy Add-On applies it through a post-processor (fixed programs), an online processor (runtime positions) or integrated in the motion kernel — [MPToolSuite](https://cognibotics.com/en/products/mptoolsuite)
- **Coverage:** ABB, Comau, Yaskawa, KUKA, UR, FANUC; separate low-cost cobot calibration so programs survive repair or robot swap — [site](https://cognibotics.com/)
- **Business model:** calibration packages, calibration-as-a-service, add-on licences — [MPToolSuite](https://cognibotics.com/en/products/mptoolsuite)
- **Weaknesses (inference):** needs metrology hardware and a calibration event (not continuous tracking); not positioned as AI; company attention split across own robots (HKM1800, SigmaTau) and a programming language.

### 4. Linkwiz (リンクウィズ), Japan
- **How it works:** L-ROBOT scans each workpiece to a 3D point cloud, matches features to a stored reference and rewrites teaching coordinates so the robot corrects itself without stopping the line; L-QUALIFY does in-line 3D inspection; deviation data goes to LINKWIZ FACTORY CLOUD; L-Git manages robot program versions — [site](https://linkwiz.co.jp/); [L-ROBOT](https://linkwiz.co.jp/products/l-robot/)
- **Traction:** case studies at Toshiba Industrial Products, Tachi-S, Koshin; one welding project "halved labour" (claim); Feb 2026 investment from Suzuki Global Ventures and Toyota Tsusho — same sources.
- **Weaknesses (inference):** compensates part variation, not robot wear or kinematic drift; welding-centric; Japan-focused; no health or economics layer.

### 5. IPercept, Sweden
- **How it works:** one patented device on the moving side of the machine tool, no controller integration, ~2 h install, self-configuring; "Motion Pattern Method" yields component-level health trends (bearings, ballscrews, guides, spindle) each with a recommended action; spindle dynamic test; new intelligence shipped as software updates; no historical data needed — [site](https://www.ipercept.io/)
- **Traction:** live on 50+ machine brands and 50+ sites; logos Saab, Toyota, Epiroc, Bosch, Scania, Konecranes; customer-reported 80% less unplanned downtime (unverified) — same.
- **Pricing:** quote in 24 h; 30-day technical evaluation.
- **Weaknesses (inference):** CNC only, hardware per machine; no twin/simulation or economics.

### 6. gemineers, Germany
- **How it works:** Data Connector pulls high-frequency CNC data (spindle load/power, temperature, vibration) plus optional sensors; Technology Core applies physics models of cutting force, tool deflection and wear to build a twin of each process and part; Data Hub delivers deviation detection, anomaly detection, OEE and SPC — [site](https://www.gemineers.com/)
- **Traction:** 30+ customers in aerospace, mould & die, medical; factory-install partners DMG MORI and GROB; research partners Fraunhofer IPT, RWTH — same.
- **Weaknesses (inference):** twin is of the machining process/part quality, not of machine health or asset value; CNC only.

### 7. Wandelbots, Germany
- **How it works:** NOVA is a software layer connecting robots, systems and workflows; links the digital twin with the shop floor; "simulate, deploy, scale"; Schaeffler runs simulation and live production in sync — [site](https://wandelbots.com/)
- **Ecosystem:** partner logos UR, Yaskawa, KUKA, FANUC, ABB, Stäubli, Agibot, NVIDIA, Microsoft, SAP; customers VW, Schaeffler — same.
- **Weaknesses (inference):** focus is programming and orchestration; no health, calibration or economics features described — but it already sits on the controller data, so it is the most natural adjacent entrant.

### 8. SPREAD AI, Germany
- **How it works:** connects PLM, CAD, ERP, simulation, test, requirements, documents and tickets (40+ connectors incl. Teamcenter, Windchill, 3DEXPERIENCE, SAP, Polarion, JIRA) into one engineering ontology "refined over seven years"; AI agents reconcile data, answer plain-language questions and trace a field failure back to the component or requirement — [site](https://www.spread.ai/)
- **Customers:** logos VW, Audi, Mercedes-Benz, BMW, Bosch, Airbus, Rheinmetall; testimonials incl. KUKA — same.
- **Pricing:** by number of connected systems and users; EU-hosted, TISAX — same.
- **Weaknesses (inference):** a twin of the product being engineered, not of a machine in operation; no live condition data or simulation of wear.

### 9. Akselos, Switzerland
- **How it works:** "Structural Performance Management": uses existing drawings, sensor data, inspections and historian records — "no new sensors" — to run a reduced-basis finite-element model that re-solves in seconds (claims within 1% of full FEA, API 579/ASME compliant) — [site](https://akselos.com/)
- **Economics:** claims six years of life extension and 64% annual capital savings (citing a WEF white paper); frames the product around deferring capital and "repair-or-replace" calls — same.
- **Customers:** Shell Bonga FPSO, Adriatic LNG, Braskem — same.
- **Weaknesses (inference):** static structures in energy/process industries; long enterprise sales; not applicable to moving servo machines without a different physics model.

### 10. OnePredict (원프레딕트), South Korea
- **How it works:** pdx groups machines at process/line level and combines equipment data with factory-system data to find root causes; cyclone is a data + MLOps platform; guardione turbo/substation predict failure timing and cause; analysis runs at the site, generating reports and work orders — [mt.co.kr](https://www.mt.co.kr/future/2026/04/07/2026032411170057332); [site](https://onepredict.ai/)
- **Traction:** orders ~₩0.7bn (2024) → ~₩10bn (2025), ~₩9bn from pdx; H1-2026 revenue 1.6x full-year 2025; customers Nongshim (pilot), Motiva (Saudi Aramco subsidiary); ₩51.8bn raised; KOSDAQ tech evaluation passed; part of a ₩736.8bn national physical-AI project — [mt.co.kr](https://www.mt.co.kr/future/2026/04/07/2026032411170057332); [tech42](https://www.tech42.co.kr/?p=121596); [VentureSquare](https://www.venturesquare.net/tag/%ec%98%88%ec%a7%80%eb%b3%b4%ec%a0%84/)
- **Pitch:** "sovereign AI" – factory data never leaves the site; 2–4 weeks deployment.
- **Weaknesses (inference):** rotating/energy assets and line-level analytics, no robot product found; moving up to "factory OS" rather than deep machine twins.

### Shorter notes on six more worth watching
- **Deeply (KR):** sound-based "robot equipment ageing analysis" and sub-second quality checks; Bosch selection 2026 — [site](https://deeplyinc.com/)
- **Neuron Soundware (CZ):** sound/vibration edge units, explicitly lists robots, CNC and welding machines; no PLC integration — [site](https://www.neuronsw.com/)
- **Infinite Uptime (IN):** outcome-style selling; "Plant Fusion" ranks maintenance, spares and replacement — [site](https://www.infinite-uptime.com/)
- **minto.ai (IN):** agent reasons over signals plus manuals and maintenance history, facts human-verified — [site](https://www.minto.ai/)
- **SeADvance (FR):** sensor-free ageing simulation with a 24–72 month horizon, licence model — [Le Journal des Entreprises](https://www.lejournaldesentreprises.com/article/la-deeptech-seadvance-leve-des-fonds-pour-son-outil-de-prediction-de-pannes-2118970)
- **MetAI (TW):** CAD → simulation-ready twin in minutes, NVIDIA-backed — [TechCrunch](https://techcrunch.com/2025/01/14/nvidia-backs-metai-a-taiwanese-startup-that-creates-ai-powered-digital-twins/)

### Gaps (B)
- No verified pricing figures for any of the ten.
- MakinaRocks listing details and SPREAD/Wandelbots/Cognibotics funding totals not verified in this sweep.
- Which robot signals MakinaRocks and IconPro actually read (torque, current, encoder) is not public on the pages fetched.

---

## (C) Regional patterns and what nobody does

### Takeaway
Each region has a recognisable style, and the white space is the same everywhere: a per-machine twin for robot arms that is built from documents, kept alive by controller data, and turned into money decisions.

### Cited findings by region
- **Korea – big-customer co-development and state programmes.** The one large robot-health deployment found anywhere is MakinaRocks with Hyundai (1,400+ robots) — [ddaily](https://www.ddaily.co.kr/page/view/2026042316195995825). Predictive-maintenance firms are re-labelling as "AI native factory / factory OS / physical AI" and pitching data sovereignty — [mt.co.kr](https://www.mt.co.kr/future/2026/04/07/2026032411170057332). Government money is prominent: a ₩736.8bn national physical-AI project, TIPS, regional technoparks — [VentureSquare tag](https://www.venturesquare.net/tag/%ec%98%88%ec%a7%80%eb%b3%b4%ec%a0%84/); [MakinaRocks news](https://makinarocks.ai/news). IPO route via KOSDAQ tech-special listing (OnePredict) — [tech42](https://www.tech42.co.kr/?p=121596).
- **Japan – practical tools for skilled-worker shortage.** My local-language search for robot predictive-maintenance startups returned only robot makers and big vendors (Mitsubishi MELFA, Siemens, Yushin) — [Mitsubishi](https://www.mitsubishielectric.co.jp/fa/products/rbt/robot/pmerit/msp/prediction.html). Startups sit around the robot: self-correcting teaching (Linkwiz), anomaly-detection platforms (Brains), control-loop AI (AISing), maintenance record SaaS (M2X, EML) — [Linkwiz](https://linkwiz.co.jp/); [Brains](https://www.brains-tech.co.jp/impulse/); [AISing](https://aising.jp/); [Kepple](https://kepple.co.jp/articles/0szf7pfhbfh). Investors are corporates (Suzuki, Toyota Tsusho, Tokyo Gas, NTT).
- **China – sensors plus "mechanism models", energy-as-a-service, and a simulation boom for embodied AI.** Predictive-maintenance startups ship their own sensors and stress physics-based fault models (频率探索) — [PEdaily](https://news.pedaily.cn/202308/520211.shtml). Mogulinker sells energy savings with no upfront cost — [site](https://www.mogulinker.com/). 2026 capital is flowing to simulation for robot training (SimWE, Lightwheel) rather than factory maintenance — [Sina Finance](https://cj.sina.com.cn/articles/view/1726276573/66e4e3dd020018zbc). My Chinese-language searches found no funded startup dedicated to robot-arm health or to AI robot calibration (calibration results were academic papers only).
- **Germany/Austria/Switzerland – controller-data and engineering-data depth.** Startups read PLC/CNC controllers directly (ENLYZE, gemineers, plus10, Linexa) and build knowledge graphs from engineering systems (SPREAD, SyncTwin) — [ENLYZE](https://www.enlyze.com/); [gemineers](https://www.gemineers.com/); [SPREAD](https://www.spread.ai/); [SyncTwin](https://www.synctwin.ai/). Maintenance is moving to AI copilots on asset history (remberg €28M total) — [Munich Startup](https://www.munich-startup.de/109860/remberg-series-a/).
- **France – research spin-offs and small rounds.** Inria/Grenoble-style deep tech with €1–2M rounds (DiagRAMS, Astriis, SeADvance) and strong robot-guidance software (Inbolt, Fuzzy Logic) — [ActuIA](https://www.actuia.com/actualite/diagrams-technologies-leve-12-million-deuros-pour-accelerer-le-developpement-de-sa-solution-de-maintenance-predictive-dediee-a-lindustrie/); [JDE](https://www.lejournaldesentreprises.com/breve/la-deeptech-grenobloise-astriis-leve-17-million-deuros-2128740); [Inbolt](https://www.inbolt.com/); [Fuzzy Logic](https://flr.io/).
- **Nordics/Netherlands – "no sensor on the machine" and tiny-footprint methods.** Electrical signature analysis from the cabinet (Samotics), one device per machine tool (IPercept), on-device learning (Ekkono), sensor-agnostic analytics (Viking) — [Samotics](https://www.samotics.com/); [IPercept](https://www.ipercept.io/); [Ekkono](https://www.ekkono.ai/); [Viking](https://vikinganalytics.se/).
- **Israel – add-on sensing with clever physics, now consolidating/rebranding.** 3d Signals is now Quantiix ("Physical AI for manufacturing") — [Quantiix](https://www.quantiix.ai/). Augury reports ~80% brownfield deployments with little robot use [S] — [TechCrunch](https://techcrunch.com/2025/02/19/augury-raises-73m-on-a-1b-valuation-for-ai-to-detect-malfunctions-in-factory-machines).
- **India – heavy process industry, outcome selling, human-in-the-loop.** Infinite Uptime sells "Production Outcomes as a Service" with 24x7 human review; minto.ai and Aerie pair agents with expert verification — [Infinite Uptime](https://www.infinite-uptime.com/); [minto.ai](https://www.minto.ai/); [Aerie](https://aerieindustrial.ai/). Several have moved HQ to the US (Haber, Detect, Peer Robotics).
- **Taiwan/Singapore – NVIDIA-ecosystem twins and robot programming.** MetAI (CAD → SimReady twin) and Augmentus (scan → robot program) — [TechCrunch](https://techcrunch.com/2025/01/14/nvidia-backs-metai-a-taiwanese-startup-that-creates-ai-powered-digital-twins/); [Augmentus](https://www.augmentus.tech/).

### Cross-cutting findings
- **Agent/LLM layer is now standard (2025–26):** WAKU "Intelligent Maintenance Agent", Aerie "agentic reliability platform" with MCP server, UptimeAI agents, minto spiderAI, remberg AI chat, M2X voice agent, NeuCloud Neu.ai, Fuzzy Logic MCP gateway to robots — sources in table A.
- **Status changes found:** 3d Signals → Quantiix; Nanoprecise → Aerie Industrial; Monolith → CoreWeave; Robotec.ai → AMD; Simumatik → Virtualware product; vanti.ai domain is for sale; reliasol.ai now hosts unrelated content; artiminds.com redirects to an unrelated site; AICA's site shows only a "new chapter early 2027" teaser — [Quantiix](https://www.quantiix.ai/); [Aerie](https://aerieindustrial.ai/); [Monolith](https://www.monolithai.com/); [Robotec.ai](https://robotec.ai/); [Simumatik](https://simumatik.com/)
- **Energy:** offered as a module by Sensorfact, Samotics, Elmodis, Quantiix, Sensemore, Tvarit, MIPU, Faclon, Mogulinker — table A. None found doing per-robot energy/heat inefficiency.
- **Repair-vs-replace / asset value:** only Infinite Uptime (replacement prioritisation), Akselos (life extension, capital deferral) and SeADvance (multi-year ageing forecast) come close — table A/B. None for robots.
- **Pricing signals:** Brains (usage vs purchase licence), ENLYZE (monthly pay-as-you-grow), SPREAD (per system and user), WAKU (free 14-day trial), Cognibotics (package/service/add-on), SeADvance (licence), Infinite Uptime (outcomes as a service), Mogulinker (shared-savings custody), IPercept (30-day evaluation) — table A.

### Inferences – what nobody does
- No company found builds a **machine twin of a robot arm from datasheets/technical documents** and keeps it live with controller data. Document-to-twin exists for products (SPREAD), plants (Samp, UptimeAI reading P&IDs), structures (Akselos) and layouts (MetAI, SyncTwin), not for individual production machines.
- No one found offers **continuous calibration tracking**: calibration is a measured event (Cognibotics, INSPHERE/Renishaw) or is bypassed with vision (Linkwiz, Inbolt, Augmentus).
- Robot health in the field is **data-driven anomaly detection on normal behaviour** (MakinaRocks) or add-on sound (Deeply, Neuron); no physics twin predicting a moving maintenance date per joint was found.
- No one links robot condition to **money decisions** (repair vs replace, residual value).
- Virtual testing (Wandelbots, machineering, Simumatik, Fuzzy Logic) and health monitoring are sold by different companies; nobody found joins them.
- Biggest competitive risk (inference): robot OEM tools and platform players already on the controller (Wandelbots, Mujin, MakinaRocks-with-Hyundai, Siemens for automotive robots) adding these features.

### Gaps (C)
- Could not test whether Chinese robot makers' clouds or startups such as 天泽智云 offer robot health; evidence is absence in a thin search, not proof.
- No independent accuracy/ROI evidence for any vendor claim.

---

## (D) Search log, could-not-verify list, not covered

### Takeaway
16 searches ran (8 local-language), 10 more were blocked by the shared search cap; ~150 direct page fetches followed. Treat the list below as open leads, not as evidence of absence.

### Searches executed (all on 11 Dec 2026)
1. vorausschauende Wartung Industrieroboter KI Startup
2. Predictive Maintenance Startup Finanzierungsrunde 2025 2026 Maschinen KI
3. 산업용 로봇 예지보전 AI 스타트업
4. 産業用ロボット 予知保全 AI スタートアップ
5. 工业机器人 预测性维护 创业公司 融资
6. maintenance prédictive robots industriels startup IA levée de fonds
7. industrial robot health monitoring startup controller data predictive maintenance robot arms Europe
8. Israel startup predictive maintenance machine health AI funding 2025 2026
9. 예지보전 스타트업 투자 유치 2025 2026 제조 AI 설비
10. 디지털 트윈 제조 스타트업 투자 시리즈 로봇 시뮬레이션 2026
11. 予知保全 スタートアップ 資金調達 2025 製造業 AI 異常検知
12. デジタルツイン 工場 スタートアップ 資金調達 ロボット シミュレーション 2026
13. 机器人 健康管理 减速器 故障预测 公司 融资 2025
14. 工业数字孪生 仿真 初创公司 融资 2025 2026 机器人仿真
15. 机器人 标定 精度补偿 初创公司 激光跟踪 AI 融资
16. (fetch) ddaily article on MakinaRocks–Hyundai

**Refused by search cap (not run):** iPercept; Cognibotics funding; リンクウィズ funding; Eureka Robotics funding; 원프레딕트 robot/IPO; 로봇 캘리브레이션 스타트업; ロボット キャリブレーション スタートアップ; Roboterkalibrierung Startup KI; aiomatic; WAKU Robotics.

**Pages that failed:** thevc.kr (403), eu-startups.com (403), therobotreport.com (403), startbase.de (403), computerweekly.com (403), crowdfundinsider.com (403), twaice.com (403), zerynth.com (403), innovationisrael.org.il (403), baike.baidu.com (403), 36kr.com (bot check), cyber-insight.com / sucheon.com / k2data.com.cn (title only), getech.cn (expired certificate), diagrams-technologies.com and metai.ai (certificate errors), musashi.ai and nemsolutions.com (timeouts), hmcomm.co.jp and synergies.ai (DNS), eitmanufacturing.eu (DNS).

### Could not verify (leads from the brief or surfaced, not confirmed here)
- **DACH:** Sentinum, Perfact, Konux, Synaos, RobCo, Agile Robots, Neura Robotics, Aivy, Tacto, Celus, ISG, Nispera, Kinexon, Kontext, Assemblean, Kreatize, Up2parts, NavVis, Twaice (site blocked), ArtiMinds (domain redirects to unrelated site), AICA (teaser page only), Lytra (Munich; HTGF-led pre-seed early 2026 per search summary, source page not opened), Linexa and Edmund (search summary only).
- **France:** Cartesiam, Fabriq, Akeoplus, Spare Parts 3D.
- **Nordics/UK/NL/other EU:** Elisa IndustrIQ, Senseye (Siemens), Transition Technologies PSC, AIUT, ReliaSol (domain now unrelated content – possibly defunct), NEM Solutions, Zerynth, Treon funding details, Sensorfact–ABB acquisition [M].
- **Israel:** Precognize, Seebo, Aperio, Vanti (domain for sale – possibly closed), Grobotics/AnyMaint/Tisar details.
- **India:** Altizon, Flutura, Asimov Robotics, funding of Infinite Uptime.
- **China:** 天泽智云 details, 因联科技, 博华科技, 昆仑数据, 硕橙科技, 创新奇智, 全应科技, 天准, 灵猴, 镁伽, 松应科技, 节卡/珞石, 安脉盛 [M], 工奇数智 (36Kr self-published project post per search summary – unverified).
- **Japan:** Preferred Networks, Musashi AI, ABEJA, Arent, MODE, Third Wave, Robit, Hmcomm, Melon (PR TIMES webinar on preventing equipment failure – startup status unverified), SparkPlus.
- **Korea:** AIMS, Suresoft, Ziovision, Moviclab, Wizcore, AIBiz, Vivity AI and MyMeta (TheVC pages blocked), Industrial AI (인더스트리얼AI; Series A target ₩5bn per search summary).
- **Taiwan/Singapore:** Aidentyx, Synergies, MetAI's post-2025 funding and US move.

### Not covered
- Startup databases (IT桔子, TheVC, Start-Up Nation Finder, Dealroom, Crunchbase), trade-fair startup lists (Hannover Messe, Automatica, SPS, iREX, WAIC), EIC Accelerator lists and corporate VC portfolios were not mined – search cap and blocked pages.
- Eastern Europe beyond CZ/SK/PL, Italy beyond two names, Spain beyond three, Turkey beyond two.
- Robot OEM and big-vendor offerings (FANUC ZDT, ABB, KUKA, Siemens Senseye, Mitsubishi MELFA) – out of scope here but they are the main robot-health incumbents surfaced by local-language searches.
- Independent validation of any vendor claim; pricing numbers.
