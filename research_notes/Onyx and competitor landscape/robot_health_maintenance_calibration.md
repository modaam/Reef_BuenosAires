# Robot / servo-machine health, efficiency, calibration and predictive maintenance: competitor map (state as of December 2026)

Reading notes for the report writer:
- "Snippet-level" means the fact came from a search-result summary of the cited page and I could not open the page itself (403, timeout or encrypted PDF). Treat as likely but not page-verified.
- Almost every number from a vendor page is a vendor claim, not independently verified. I say so where it matters.
- Prices are almost never public in this market. Where I give a figure, the source and its weakness are stated.

---

## 1. Robot makers' own tools (FANUC, ABB, KUKA, Yaskawa, UR, Kawasaki, Mitsubishi, Stäubli, Nachi, Epson, Denso)

### Takeaway
Every big robot maker now has its own health tool that reads controller data (torque/current, alarms, usage counters) with no extra sensors, focused on reducer/gearbox wear and usage-based maintenance reminders. All are locked to their own brand, none publishes a price, and none covers calibration drift or a money-based repair-vs-replace decision; energy is covered only by ABB (as a service) and KUKA (paid module).

### Cited Findings

**FANUC ZDT (Zero Down Time)**
- ZDT has four health areas: mechanical (diagnoses reducer deterioration on each axis), process (servo-gun abnormalities, arc/spot weld and iRVision data), system (battery charge, controller memory) and maintenance (status of recommended maintenance items, best replacement time for consumables, inspection periods), plus e-mail notifications and alarm/operation-log analysis — [FANUC Europe ZDT page](https://fanuc.eu/bg/en/iot-solutions/zdt)
- FANUC America describes ZDT as a predictive analytics application that "continuously monitors robot condition and performance data", flags abnormalities in reducers and servo motors, and shows results in a web portal; listed controllers are R-50iA and R-30iB Plus; a "ZDT Data Collector" receives the robot data and "Secure ZDT" sends it encrypted over HTTPS — [FANUC America ZDT product page](https://www.fanucamerica.com/products/robots/zdt-zero-down-time)
- Adoption: over 35,000 robots connected worldwide and more than 2,000 cases of unplanned downtime prevented as of December 2025 (snippet-level; older FANUC material gave 35,000 robots / 1,700 cases in July 2023, so the robot count has barely moved in public material) — [FANUC America ZDT overview](https://www.fanucamerica.com/zdt), [FANUC ZDT brochure](https://www.fanucamerica.com/docs/default-source/robotics-files/fanuc-zero-down-time-brochure.pdf)
- Deployment: the data collector runs as a container on a customer-maintained server, one per location, on the same LAN as the robots; cloud access uses an outbound-only connection to the ZDT Cloud (snippet-level) — [FANUC America ZDT overview](https://www.fanucamerica.com/zdt), [FANUC Europe ZDT accessory page](https://www.fanuc.eu/at-en/pim/accessory/78)
- A notification is sent when reducer degradation passes a threshold (snippet-level; the PDF is encrypted and could not be read directly) — [FANUC ZDT catalog (E)-05](https://www.fanuc.co.jp/en/product/catalog/pdf/robot/ZDT(E)-05.pdf)
- Brand-locked: the service is offered to manufacturers who buy FANUC robots — [FANUC America press release](https://www.fanucamerica.com/press-releases/fanuc-americas-robot-linki-zero-down-time-zdt-available-on-all-fanuc-robots), [Modern Machine Shop](https://mmsonline.com/products/predictive-maintenance-service-reduces-robot-breakdowns)
- Price: not published; "request a quote" only. FANUC's service plans are subscription-based and sold through local representatives — [FANUC Europe ZDT page](https://fanuc.eu/bg/en/iot-solutions/zdt), [FANUC Plans](https://www.fanuc.eu/at-en/node/3512)
- Savings claim is inconsistent across sources: one FANUC release says ZDT saved customers over 1,300 hours of unexpected interruptions worth "more than $40M"; a later summary of the same figure says "more than $4 million" — [FANUC America press release](https://www.fanucamerica.com/press-releases/fanuc-americas-robot-linki-zero-down-time-zdt-available-on-all-fanuc-robots)

**ABB Robotics (Connected Services, Condition-Based Maintenance, OptiFact, Energy Efficiency Service)**
- Connected Services is five services: Condition Monitoring & Diagnostics (trend analytics on mechanical units and controller measurements, alarms by e-mail/SMS), Backup Management, Remote Access, Fleet Assessment and Asset Optimization — [ABB Connected Services](https://www.abb.com/global/en/areas/robotics/services/data-driven-services/connected-services)
- Condition-Based Maintenance (CBM) uses robot operating data on duty, speed, acceleration and gearbox wear, ranks the most "stressed" robots, and delivers a written report (robot overview, summary table, data analysis, individual maintenance recommendations, system rating). It is an assessment service with a report, for a fleet or a single robot — [ABB CBM launch release](https://new.abb.com/news/detail/73275/prsrl-abb-launches-condition-based-maintenance-service-for-fleet-and-individual-robot-assessments), [ABB CBM page](https://www.abb.com/global/en/areas/robotics/services/data-driven-services/condition-based-maintenance)
- ABB claims CBM can avoid up to six unplanned stops per robot, about 5.5 hours of downtime each; one automotive testimonial says no gearbox failures since using it (vendor claims) — [ABB CBM page](https://www.abb.com/global/en/areas/robotics/services/data-driven-services/condition-based-maintenance)
- OptiFact is an on-premise, modular platform collecting data from robots, PLCs and sensors. Its Robot Diagnosis dashboard takes motor and gearbox motion data and computes a health score from 0 to 10 with an alarm when it drops; included in the existing OptiFact licence — [ABB OptiFact](https://www.abb.com/global/en/areas/robotics/products/software/optifact), [ABB Robot Diagnosis dashboard news](https://new.abb.com/news/detail/133525/wbstr-understanding-your-robots-condition-introducing-the-robot-diagnosis-dashboard-in-optifact)
- Energy Efficiency Service: a three-step consulting flow (identify, recommend, optimize) with three tools — Standby Energy Optimization, Program Optimization (analyses robot backup data for speed/path changes) and Energy Monitoring & Benchmarking (compares a robot with robots in similar applications). ABB claims up to 30% savings; an external measurement box can measure robot and controller energy — [ABB Energy Efficiency Service](https://www.abb.com/global/en/areas/robotics/services/data-driven-services/energy-efficient-service), [ABB launch release](https://new.abb.com/news/detail/119894/prsrl-abb-robotics-launches-energy-efficiency-service-to-help-customers-save-costs-and-enhance-sustainability), [The Robot Report](https://www.therobotreport.com/abb-robotics-launches-energy-efficiency-service-for-manufacturers/)
- Separate claim: the OmniCore controller saves about 20% energy through regeneration and brake energy recovery; ABB offers an online calculator that takes electricity price and operating pattern — [ABB OmniCore calculator](https://new.abb.com/products/robotics/controllers/omnicore/omnicore-calculator)
- Corporate change: SoftBank agreed in October 2025 to buy ABB's robotics unit for about $5.4bn, closing expected mid-to-late 2026 subject to regulators — [TechCrunch](https://techcrunch.com/2025/10/08/softbank-bulks-up-its-robotics-portfolio-with-abb-groups-robotics-unit), [Engineering.com](https://www.engineering.com/abb-sells-robotics-division-to-softbank-group-for-5-3b/)

**KUKA iiQoT**
- iiQoT.Basic is free with no time limit and unlimited KUKA robots, no extra sensors: Asset Manager, Changelog, Notifications, Robot IT-Security, Maintenance Manager, Condition Monitoring (mechanical and controller data), Messages, Fault Diagnosis — [KUKA iiQoT](https://www.kuka.com/iiqot)
- iiQoT.Advanced is paid (price not published) and adds Anomaly Detection, Cycle Time Analysis, Energy Consumption Analysis (per program, process and component), KUKA.Load Analysis and Backup Management — [KUKA iiQoT](https://www.kuka.com/iiqot)
- Requirements: KSS 8.3 or later with KUKA.DeviceConnector; an edge gateway (virtual, free, or a physical KUKA Connectivity Box) with outbound-only connection; data sits in the KUKA Cloud on Microsoft Azure in a customer-owned tenant and KUKA pays hosting — [KUKA iiQoT](https://www.kuka.com/iiqot)
- The page only refers to KUKA robots — [KUKA iiQoT](https://www.kuka.com/iiqot)
- Launched 2021 — [KUKA press release 2021](https://www.kuka.com/en-de/company/press/news/2021/07/iiqot)

**Yaskawa (Yaskawa Cockpit / i3-Mechatronics)**
- Yaskawa states that gear wear in each robot joint's reducer is predicted from operation data and the failure time of each reducer is estimated so it can be replaced before failure. For servo motors it monitors vibration, disturbance, positioning, communication quality and temperature. No accuracy figures, horizon or method are given — [Yaskawa failure prediction page](https://www.yaskawa-global.com/product/i3-mechatronics/failure_prediction)
- Yaskawa Motoman's own blog still recommends manual jog tests for noise/vibration and dial-indicator backlash tests to judge reducer condition — [Yaskawa Motoman blog](https://www.motoman.com/en-us/about/blog/steps-for-proactive-robot-reliability-and-safety)

**Universal Robots (UR Connect)**
- UR Connect is an annual subscription, sold standalone or inside UR Care: dashboard monitoring, remote PolyScope access, log download, software updates, cloud backups; needs PolyScope 5.17+; ships with a 4G/WiFi router and global SIM — [UR Connect](https://universal-robots.com/services/ur-connect), [UR marketplace listing](https://www.universal-robots.com/marketplace/products/01tP4000009ExhNIAS)
- It was offered free for the rest of 2024 as a trial — [UR forum](https://forum.universal-robots.com/t/free-software-trial-ur-connect-free-for-the-rest-of-2024/37050)
- UR service plans use UR Connect for cloud performance monitoring — [The Robot Report](https://www.therobotreport.com/universal-robots-updates-ur-care-field-care-services-cobot-applications/)

**Mitsubishi Electric (MELFA Smart Plus)**
- Preventive maintenance function calculates wear of reduction gears, grease, timing belts, bearings, ball screws from operating data such as current and load, based on the robot's actual moves and posture; shows time remaining to inspection/overhaul per axis; can also estimate intervals from a simulated program in RT ToolBox3 — [Mitsubishi MELFA Smart Plus preventive maintenance](https://www.mitsubishielectric.com/fa/products/rbt/robot/pmerit/msp/prevention.html)
- Mitsubishi's own disclaimer: wear ratios are reference values for scheduling and do not guarantee actual remaining life; some joints/models are not covered — [Mitsubishi MELFA Smart Plus preventive maintenance](https://www.mitsubishielectric.com/fa/products/rbt/robot/pmerit/msp/prevention.html)

**Kawasaki (TREND Manager)**
- TREND Manager logs motor current commands, watches motor and reduction unit condition, gives a predicted failure date and e-mails alerts; sold as licence + installation + regular analysis inside lifecycle service packages (snippet-level, page returned 403) — [Kawasaki TREND Manager](https://kawasakirobotics.com/?p=5841), [Kawasaki Robot Lifecycle Support](https://kawasakirobotics.com/eu-africa/customer-experience/robot-lifecycle-support/)

### Inferences
- The common method across OEMs is the same: compare each axis's torque/current on a repeated motion with its own past and with a model of expected load, then trend it and alarm on a threshold. Nobody publishes detection rates.
- OEM tools are strongest at usage-based maintenance counters (grease, belts, batteries) and reducer trend alarms; they are service-department tools (reports, e-mails), not plant finance tools.
- FANUC's public connected-robot count (about 35,000) is small against a global operating stock above 5 million robots (see section 9), which suggests low attach rates even for the best-known OEM tool.
- ABB's change of owner in 2026 may slow or reshape its digital-service roadmap; this is speculation.

### Gaps
- No published prices for ZDT, ABB Connected Services/CBM, iiQoT.Advanced, TREND Manager or UR Connect. Whether ZDT is free for an initial period is widely said in the trade but I found no citable source.
- Stäubli, Nachi, Epson and Denso: two searches returned nothing specific on predictive maintenance products. I cannot say what they offer.
- FANUC FIELD system and FANUC "AI Servo Monitor": no current information found; status unknown.
- UR joint-level health prediction: nothing found beyond dashboards and logs.
- Adoption numbers for ABB, KUKA, Yaskawa tools: not found.

---

## 2. Servo drive / motion makers' built-in diagnostics

### Takeaway
Drive makers increasingly turn the drive itself into the sensor (friction, vibration, torque anomaly), but the functions are per-axis, brand-locked, and often only work in a special test move, not during normal production. None links to money or calibration.

### Cited Findings
- Mitsubishi MR-J5 servo amplifiers (branded Maisart AI) estimate friction and vibration of ball screws and linear guides, predict belt tension deterioration, and offer gear failure prediction and backlash estimation; the gear diagnosis "does not work during normal operation" — [Mitsubishi MR-J5 maintenance](https://us.mitsubishielectric.com/fa/en/products/drv/servo/pmerit/mr-j5/amp/maintenance), [Mitsubishi friction/vibration diagnosis](https://us.mitsubishielectric.com/fa/en/products/hmi/human-machine-interface/got2000/servo-solutions/friction-vibration-diagnosis/), [Mitsubishi failure prediction on GOT](https://us.mitsubishielectric.com/fa/en/products/hmi/human-machine-interface/got2000/servo-solutions/failure-prediction/)
- Siemens Drivetrain Analyzer Edge needs no extra sensors: it reads high-speed SINAMICS drive data (up to 8 kHz) through Drive Connector SINAMICS and runs a Mechanical Anomaly Detector and custom AI models; cloud and on-site versions exist; energy monitoring covers second-generation G-type drives — [Siemens Drivetrain Analyzer Edge](https://www.siemens.com/en-us/products/digital-drivetrain/analyzer-edge/), [Siemens Drivetrain Analyzer Onsite](https://www.siemens.com/global/en/products/drives/digital-drivetrain/optimize/drivetrain-analyzer-onsite.html)
- Siemens Senseye has a robot use case: it detects abnormal torque trends and points technicians to likely causes such as a grease leak on one axis that would lead to reducer failure; the reference customer is an automotive maker monitoring more than 10,000 machines of 100 types using existing sensor data. Robot brands and robot count are not stated — [Siemens industrial robots predictive maintenance](https://www.siemens.com/en-us/industries/automotive/industrial-robots-predictive-maintenance)
- Siemens added a generative-AI "Maintenance Copilot Senseye" in March 2025 with Entry and Scale packages on Azure; Siemens cites pilots with about 25% less reactive maintenance time (vendor claim) — [Siemens press release](https://press.siemens.com/global/en/node/7126), [Engineering.com](https://www.engineering.com/siemens-adds-ai-powered-maintenance-to-industrial-copilot/)
- Senseye works with existing data from legacy machines, historians, IoT platforms or new sensors; listings show a "$7.50" starting price without a unit, otherwise custom — [Capterra Senseye](https://www.capterra.com/p/193501/Senseye-PdM/)
- Rockwell FactoryTalk Analytics GuardianAI uses PowerFlex 755-family and 6000T drives as sensors for motor current signature analysis and targets pumps, fans and blowers — not servo axes — [Rockwell GuardianAI help](https://www.rockwellautomation.com/en-us/docs/factorytalk-analytics-guardianai/current/online-help-ditamap/overview.html)
- Rockwell Kinetix 5700 firmware offers a "virtual torque sensor" for anomaly detection at drive level; a separate FactoryTalk Optix dashboard for Kinetix 5500/5700 is monitoring-only — [Rockwell Kinetix 5700](https://rockwellautomation.com/en-in/products/hardware/allen-bradley/motion-control/servo-drives/multi-axis-control/kinetix-5700.html), [Rockwell Kinetix dashboard](https://www.rockwellautomation.com/en-au/support/product/product-downloads/innovation-center/kinetix-5500-5700-servo-drive-monitoring-dashboard.html)
- Beckhoff Smart System Diagnosis (B/SSD) puts vibration (to ±50 g, RMS/peak/kurtosis), temperature (-40 to 125 °C) and humidity sensing inside AM8000 servomotors over the existing one-cable link, evaluated in TwinCAT Analytics; aimed at bearing and gearbox damage, imbalance, misalignment — [Beckhoff press Feb 2026](https://www.beckhoff.com/en-us/company/press/easily-monitor-system-and-motor-status-in-real-time-without-extra-sensors-or-cables-2026-02.html), [Beckhoff B/SSD](https://beckhoff.com/b-ssd)
- KEBA offers drive-based condition monitoring from vibration frequencies and temperature in its KeDrive D3 servo controller without external sensors — [KEBA condition monitoring](https://www.keba.com/en/industrial-automation/lp/condition-monitoring)
- Danfoss describes the general approach: the drive uses motor current and voltage signatures, with a baseline set manually, by a commissioning run, or by a speed sweep — [Danfoss condition monitoring with intelligent drives](https://www.danfoss.com/en/about-danfoss/our-businesses/drives/drives-expert-hub/condition-monitoring-with-intelligent-drives/)

### Inferences
- Drive-level diagnostics see one axis at a time. They do not know the machine's task, the load on the tool, or what the wear costs. A cross-brand layer that reads these drive signals and adds context is not offered by the drive makers themselves.
- Rockwell's flagship AI maintenance product explicitly stays with steady-speed pumps/fans; that is a signal of how hard non-steady servo motion is for standard current-signature methods.

### Gaps
- Bosch Rexroth ctrlX, B&R ACOPOS, Omron 1S, Schneider Lexium: searches returned nothing specific; not covered.
- Auto-tuning: I found no source describing any vendor using re-tuning results as a wear signal or re-tuning automatically in production. Not verified either way.
- No prices found for any drive-level analytics option.

---

## 3. Independent predictive-maintenance companies

### Takeaway
The large independents (Augury, Tractian, AssetWatch, Waites, KCF and similar) are built on add-on wireless vibration/temperature sensors for steady rotating machines; I found no evidence any of them has a robot- or servo-axis-specific product. Senseye (Siemens) is the only one with a documented robot use case, and it works from existing controller data.

### Cited Findings
- Tractian sensors are wireless, machine-mounted devices combining vibration, ultrasound, magnetic field and temperature; battery 3–5 years; sampling up to 64 kHz — [Tractian sensor page](https://tractian.com/en/vibration-monitoring-sensor)
- Tractian has a blog titled around robotic arm monitoring (reducer, bearing, motor wear; category label "Robot Calibration Monitoring"), but the page body could not be retrieved and no robot-specific product or customer case is shown — [Tractian robotic arm monitoring blog](https://tractian.com/en/blog/robotic-arm-monitoring-for-automated-manufacturing-cells)
- Augury: no public pricing; described as per-machine annual pricing via sales; Tractian (a competitor) says Augury diagnostics are reviewed by human analysts and can take 1–2 weeks — [G2 Augury pricing](https://www.g2.com/products/augury/pricing), [Tractian vs Augury](https://tractian.com/en/competitors/tractian-vs-augury)
- Augury is the best-funded company in the category at about $369M — [Tracxn](https://tracxn.com/d/trending-business-models/startups-in-predictive-machine-maintenance/__mOEkOUWlYKGWawVprqnExOnzy-NIXfVV9paCBreu918/companies)
- AssetWatch: custom quotes only; a competitor notes a $199 trial then no public price — [Tractian on AssetWatch](https://tractian.com/en/blog/assetwatch-alternatives)
- Samotics SAM4 (sold by Siemens and ABB) measures three-phase current and voltage inside the motor control cabinet and claims about 90% accuracy (vendor figure) — [Siemens SAM4 Health](https://www.siemens.com/en-gb/products/samotics-sam4-health/)
- Motor-current signature methods work well at steady state but poorly under varying load, and lose effectiveness on variable-speed-drive motors because the signal is non-stationary — [arXiv: Intelligent algorithms for signature diagnostics of three-phase motors](https://arxiv.org/pdf/2411.08582)
- Guidewheel clips current sensors around a machine's power cable, needs no PLC work, connects by ethernet/WiFi/LTE; pricing is by quote and depends on machines, sites, term and hardware. A price tracker says a former "$15,000/year including first 10 machines" starting price was removed in 2026 in favour of custom quotes (third-party, unverified) — [Guidewheel pricing](https://www.guidewheel.com/pricing), [PricingSaaS](https://pricingsaas.com/companies/guidewheel)
- Guidewheel raised a $31M Series B in August 2024 — [StartupIntros](https://startupintros.com/news/guidewheel-series-b-2024-08)
- MachineMetrics is quote-based SaaS; it has a connector for Universal Robots controllers; a marketplace listing shows a $29,000 figure without scope — [MachineMetrics pricing](https://machinemetrics.com/pricing), [UR marketplace MachineMetrics connector](https://www.universal-robots.com/marketplace/products/01tP40000071NVJIA2), [AWS Marketplace](https://aws.amazon.com/marketplace/pp/prodview-nnc6qc5mcufmy)
- Funding climate: one tracker reports a 92% drop in 2026 funding for predictive maintenance in manufacturing versus 2025 (partial-year data) — [Tracxn](https://tracxn.com/d/trending-business-models/startups-in-predictive-maintenance-in-manufacturing/__NwYSeBjK8oTIDxvqKMCOwGoqRwDWSSZUoy5NB_Nlz6Y)

### Inferences
- Add-on vibration sensors are a poor fit for a six-axis arm: the joints move, speeds and loads change every second, cabling/battery sensors on moving links are awkward, and standard analysis assumes steady rotation. The independents' silence on robots is consistent with this.
- Guidewheel's power-clamp approach gives whole-machine electricity use and run/stop state cheaply, but one clamp on a robot cabinet cannot separate axes or tell wear from a changed program.

### Gaps
- Uptake, Avathon (SparkCognition), Falkonry/IFS, Nanoprecise, Waites, KCF, Sight Machine, AspenTech Mtell, C3 AI, Petasense: not individually researched for robot coverage; no robot-specific evidence surfaced in general searches.
- No independent test of any vendor on robot or servo axes was found.
- Real price points per sensor/asset for Augury, Tractian, AssetWatch are not public.

---

## 4. Robot-specific third-party monitoring / fleet tools and reducer makers

### Takeaway
Third-party robot tools today are about remote access, video and error recovery (Olis) or mobile-robot fleet data (Formant), not wear prediction. The most relevant new move is from the gearbox maker Nabtesco, which is offering robot makers a "digital gear twin" that estimates gearbox condition and remaining life from speed and torque signals without extra hardware. I found no funded startup focused on robot reducer failure prediction from motor current.

### Cited Findings
- Olis Connect for UR cobots is a plug-and-play box (PC, three USB cameras, pre-configured VPN, URCap) for remote monitoring and error recovery with video e-mail alerts; monthly or annual subscription; no predictive maintenance mentioned — [UR+ Olis Connect](https://universal-robots.com/plus/products/olis-robotics/olis-connect)
- Olis needs one unit and monthly plan per robot; native support named for FANUC, ABB (monitor only) and UR; an aggregator lists pricing "from $499/year" (unverified) (snippet-level) — [UR marketplace Olis Connect introduction PDF](https://www.universal-robots.com/marketplace/products/01tP40000071NWvIAM/SR-120462/files/Olis%20Connect%20Product%20Introduction.pdf)
- Olis added PLC tag capability and an Android app supporting Allen-Bradley, FANUC, Kawasaki and UR controllers; partnered with Kawasaki; raised $4M in 2023 — [The Robot Report](https://www.therobotreport.com/olis-robotics-unveils-plc-capabilities-for-industrial-robot-cells/), [Control.com](https://control.com/news/olis-app-turns-android-devices-into-remote-diagnostic-tool-for-robotics/), [The Robot Report (Kawasaki)](https://www.therobotreport.com/olis-robotics-and-kawasaki-partner-to-offer-remote-troubleshooting/), [Robotics 24/7](https://www.robotics247.com/article/olis_robotics_raises_funding_enables_remote_robot_troubleshooting/vecna_robotics)
- Formant is a cloud robot-fleet data platform with analytics; its arm link is a 2022 Kinova partnership — [The Robot Report](https://www.therobotreport.com/formant-launches-analytics-feature-optimize-fleet-performance/)
- Nabtesco says it is "the first gearbox manufacturer in robotics to open the black box gearbox": an add-on for robot control gives robot manufacturers gearbox-specific data for its cycloidal gears (a digital gear twin). Its virtual-sensing variant uses existing speed and torque curves plus Nabtesco's models and test data to infer condition and remaining life with no extra hardware; a hardware variant has torque, temperature and vibration sensors in the housing. No release date or price given — [Nabtesco digitalization FAQ](https://www.nabtesco.de/en/service/faq/technologies/digitalization)
- Nabtesco's Ovalo unit is developing a digital strain-wave gearbox with embedded condition monitoring — [Industry EMEA](https://industryemea.com/news/111053-sensorized-drive-systems-for-physical-ai-manufacturing)
- A search of 2025–2026 funding news found no startup matching "robot reducer wear from motor current"; funding lists are dominated by sensor/analytics generalists — [Dealroom predictive maintenance list](https://dealroom.co/lists/predictive-maintenance-startups/)

### Inferences
- Nabtesco's twin is sold to robot makers, not factories, and covers only Nabtesco gears. It validates the "model + controller signals, no sensors" approach the startup plans, and shows where the deepest gearbox physics data sits (with the gear maker).
- Olis and similar tools already have a paid box next to thousands of robot controllers; adding health analytics would be a natural extension for them. This is a competitive risk, not an observed product.

### Gaps
- InOrbit, Viam, Ready Robotics, Flexxbotics, Sojo, Robco, Acubed, igus smart plastics, Harmonic Drive and Sumitomo monitoring: not found or not researched in depth. Harmonic Drive: only catalogue life ratings found (see section 8).
- Olis's "20% of installed base compatible" claim surfaced only in a search summary; not page-verified.
- Absence of a startup in searches is not proof none exists (stealth companies, China/Korea/Japan-language coverage not searched).

---

## 5. Robot calibration and accuracy drift

### Takeaway
Calibration is still mostly an event: done at the factory, after a crash or a part swap, with a laser tracker or similar external device. The one commercial in-line exception found is Dynalog AutoCal, which uses a measurement routine between cycles. Continuous drift tracking from controller data alone is not offered as a product by anyone I could find.

### Cited Findings
- ABB manuals: after any service that affects the mechanical structure of an Absolute Accuracy robot, a new calibration is required to restore full accuracy; no calendar interval is given — recalibration is event-driven — [ABB IRB 1200 manual, "When to calibrate"](https://www.manualslib.com/manual/2532790/Abb-Irb-1200.html?page=809)
- Dynalog AutoCal: an in-line system where the robot runs a "Quick Check" measurement between production cycles; it detects drift or sudden changes to the robot structure or TCP and corrects automatically through a "Recovery Calibration" without an operator. The sensing hardware is not described in what I could access (snippet-level) — [Dynalog AutoCal on Automate.org](https://www.automate.org/products/dynalog-inc/autocal)
- Cognibotics Cobot Calibration is described as sensorless: the flange is locked in several fixed positions, joints are actuated and the robot's internal sensor logs are used; recommended after replacing joints, tubes or base. Its CogniCal product was selected by Standard Bots — [UR+ Cognibotics](https://universal-robots.com/plus/products/cognibotics-ab/cognibotics-cobot-calibration), [Cognibotics news](https://www.mynewsdesk.com/cognibotics-ab/tag/automation)
- RoboDK calibration needs an external measurement system (Leica, API or Faro laser tracker, or Creaform optical CMM); claims 2–10x accuracy gain, to about 0.05 mm on small and 0.15 mm on medium robots; cannot calibrate 5- or 7-axis arms (vendor figures) — [RoboDK laser tracker calibration](https://robodk.com/doc/en/Robot-Calibration-LaserTracker.html), [RoboDK ISO 9283 testing](https://robodk.com/doc/en/Robot-Validation-ISO9283.html)
- API Metrology sells on-site calibration for FANUC, KUKA, ABB, Yaskawa and Kawasaki and reviews service records for crash history or recent gearbox replacement — [API Metrology](https://apimetrology.com/industrial-robot-calibration-services/)
- Wiest LaserLAB (five laser sensors) and Teconsult ROSY (two cameras) are tracker alternatives named in the literature — [Sensors paper, PMC6210369](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6210369/)
- NIST (Qiao, Weiss) built a "quick health assessment" for robot tool-centre accuracy degradation using a purpose-built 7-D measurement instrument and smart target, and published a UR5 dataset linking measured TCP position with controller joint data — it still needs an external measuring device — [NIST degradation measurement of robot arm position accuracy](https://www.nist.gov/el/intelligent-systems-division-73500/degradation-measurement-robot-arm-position-accuracy)
- A patent describes periodic calibration during normal production, naming thermal effects, encoder offsets and gear backlash as error sources — [Canadian patent 2888603](https://brevets-patents.ic.gc.ca/opic-cipo/cpd/eng/patent/2888603/summary.html)
- A maintenance checklist states that when measured axis backlash passes the OEM wear limit, position accuracy is compromised and reducer replacement is near — [Oxmaint robot maintenance checklist](https://oxmaint.com/industries/manufacturing-plant/industrial-robot-maintenance-checklist-complete)

### Inferences
- There is a clear link nobody productizes: gearbox wear raises backlash, backlash degrades accuracy. Wear monitoring (OEM tools) and accuracy checking (metrology firms) are sold by different companies to different buyers.
- Fully sensor-less absolute accuracy measurement is physically limited: controller data sees the motor side, not where the tool really is. A realistic product is "drift risk indicator from controller data + a cheap periodic touch/vision check", which is what AutoCal and Cognibotics each do half of.
- Mitsubishi's servo backlash estimation (section 2) shows backlash can be estimated from drive data, but only in a dedicated test move.

### Gaps
- FANUC iRCalibration, KUKA absolute-accuracy services, Hexagon, Nikon/NRK, Creaform, Leica, Flexiv: no usable detail retrieved (Hexagon's page on "lifelong absolute accuracy" returned 403).
- Prices for calibration services and tracker hardware not found.
- Whether any automotive plant runs continuous controller-data-based drift detection in production: no evidence found.

---

## 6. Energy monitoring per robot / machine

### Takeaway
Per-robot energy visibility exists but is thin: ABB sells it as a consulting service with an optional measurement box, KUKA as a paid cloud module, Siemens for some drive families, and Guidewheel via a power clamp. Nobody links rising energy use on a fixed task to wear or poor tuning.

### Cited Findings
- ABB Energy Efficiency Service: standby optimization, program optimization from backups, monitoring and benchmarking against similar robots; claimed up to 30% savings — [ABB Energy Efficiency Service](https://www.abb.com/global/en/areas/robotics/services/data-driven-services/energy-efficient-service)
- KUKA iiQoT.Advanced Energy Consumption Analysis shows energy per program, process and component (paid tier) — [KUKA iiQoT](https://www.kuka.com/iiqot)
- Siemens Drivetrain Analyzer energy monitoring covers second-generation G-type SINAMICS drives — [Siemens Drivetrain Analyzer Edge](https://www.siemens.com/en-us/products/digital-drivetrain/analyzer-edge/)
- Guidewheel reads the machine's power draw with a clip-on current sensor — [Guidewheel pricing](https://www.guidewheel.com/pricing)
- Standby mode can save up to 95% of a robot system's energy; there is no universal standard for measuring robot energy consumption; datasheets often give only an "average power" (e.g. 5 kW for a FANUC M-900iB/700) — [A3 / Automate.org on robot energy](https://www.automate.org/industry-insights/how-to-effectively-manage-robot-energy-consumption/anc), [RoboDK blog](https://robodk.com/blog/saving-money-on-robot-energy-costs/)

### Inferences
- Because there is no standard and datasheets give one rough number, "expected energy for this exact program on a healthy robot" has to come from a model — this is a natural job for a datasheet-plus-live-data twin.
- A single robot draws a few kW, so energy savings per robot are small in money terms (order of hundreds of dollars a year); energy is more useful as a health and efficiency signal than as the headline saving. This is my estimate, not a sourced figure.

### Gaps
- No source found on FANUC or Yaskawa per-robot energy reporting.
- No independent measurement of ABB's 30% claim.

---

## 7. Repair-vs-replace / asset investment planning

### Takeaway
Asset investment planning tools (IBM Maximo AIP, IFS Copperleaf, Siemens asset management) answer "where and when to spend capital" for large asset portfolios, mostly utilities and infrastructure. They do not ingest robot controller data, and I found no example of them working at single-robot level in a factory.

### Cited Findings
- IBM Maximo Asset Investment Planning helps asset-intensive organizations decide where and when to invest, supports replacement and intermediate interventions, compares scenarios, and prioritizes by criticality and lifecycle cost; it depends on Maximo Optimizer; IBM lists utilities/energy, manufacturing, transport, government infrastructure among industries — [IBM Maximo AIP](https://www.ibm.com/products/maximo/asset-investment-planning), [IBM docs](https://www.ibm.com/docs/SSLPL8_cd/com.ibm.mam.doc/mods_apps/c_ctr_aip.html)
- Copperleaf (now part of IFS) serves asset-intensive organizations with ageing infrastructure for capital planning; it has a manufacturing page about comparing reliability investments with other spending; reference material centres on utilities such as Hydro One — [IFS Copperleaf](https://www.ifs.com/copperleaf), [SAP partner listing](https://www.sap.com/mena-ar/products/scm/partners/copperleaf-technologies-inc-copperleaf-portfolio-for-sap-solutions.html)
- Siemens positions asset investment planning as using CMMS data to guide long-term capital decisions — [Siemens asset investment planning](https://www.assetmanagement.siemens.com/solutions/asset-investment-planning)
- Common factory practice is rule-of-thumb: compare repair cost with current asset value, or rank by criticality, condition and cost — [Facilio](https://facilio.com/blog/asset-management-repair-or-replace/), [Tractian blog](https://tractian.com/en/blog/5-ways-to-prioritize-assets-for-capital-investment)
- KUKA offers a savings calculator and ABB an OmniCore upgrade calculator — the nearest OEM equivalents to a money view, both simple input forms — [KUKA iiQoT](https://www.kuka.com/iiqot), [ABB OmniCore calculator](https://new.abb.com/products/robotics/controllers/omnicore/omnicore-calculator)

### Inferences
- A per-machine "repair or replace, and when, in money" answer fed by live condition data is an open space in discrete manufacturing. The planning tools lack the machine data; the monitoring tools lack the money model.
- OEMs have a conflict of interest in giving replace-vs-repair advice (they sell both the robot and the service), which leaves room for an independent adviser.

### Gaps
- Bentley AssetWise, Hitachi Lumada APM, GE Vernova APM, SAP APM, DNV Cascade: not researched individually.
- No evidence either way on whether any automotive OEM has built this internally.

---

## 8. Academic / industry evidence, failure modes and intervals

### Takeaway
Research shows gearbox wear in robots can be detected from motor current/torque alone, roughly as early as with vibration sensors, when the robot repeats a known motion — but most results come from lab rigs and accelerated wear tests, and false alarms under changing programs are the known weak point. Accuracy drift from controller data alone has weak evidence.

### Cited Findings
- Rohan, Raouf and Kim (Sensors, 2020) diagnosed RV reducer faults on a Hyundai YS080 robot from embedded motor current using wavelet features and machine learning, reporting 96.7% classification accuracy, and argue this avoids extra vibration/acoustic sensors — [PMC7730984](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7730984/)
- A follow-up notes a fault in one axis can affect current on other axes through mechanical linkage — [arXiv 2210.09837](https://arxiv.org/pdf/2210.09837)
- Nentwich and Daub (Procedia CIRP, 2022) compared current and vibration data from accelerated robot gear wear tests: both data sources flag faults at about the same time; frequency range affects data quality — [TUM publication record](https://portal.fis.tum.de/en/publications/comparison-of-data-sources-for-robot-gear-condition-monitoring/)
- Nentwich's TUM dissertation presents a reference architecture for automated condition monitoring of industrial robot gears validated on accelerated wear datasets — [TUM dissertation](https://mediatum.ub.tum.de/doc/1687076/document.pdf)
- Bittencourt et al. estimated joint torque from current (no torque sensor) and detected changes in torque repeatability with kernel density estimates and Kullback-Leibler distance, using accelerated wear tests and simulation (as summarised in a later paper) — [Applied Sciences 2020, 10(21), 7883](https://mdpi.com/2076-3417/10/21/7883)
- An automotive study (SAE 2019) combined two machine-learning methods for robot reducer failure prediction and cut alerts from nine per week to fewer than four per week — false alarms are an explicit design target — [SAE 2019-01-0508](https://saemobilus.sae.org/papers/failure-prediction-robot-reducers-combining-two-machine-learning-methods-2019-01-0508)
- A Sensors paper reports cutting false alarms by 90.25% on average versus a stand-alone outlier detector for robot monitoring — [Sensors 22(1), 226](https://www.mdpi.com/1424-8220/22/1/226)
- Patents from robot makers describe wear estimation needing "only a torque curve" of the axis, and monitoring the gap between reference torque and feed-forward torque — [US 7,643,946](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/7643946), [US 8,090,475](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/8090475)
- A study on a Nabtesco RV-42N gearbox showed vibration analysis can be resampled using the robot's cycle motion, removing the need for a tachometer — [Politecnico di Torino paper](https://iris.polito.it/bitstream/11583/2977504/1/pxxx09%20journal%20paper%20condition%20monitoring%20skf%20pubblished.pdf)
- A June 2026 paper proposes a physics-informed digital twin with an edge layer for real-time predictive maintenance of collaborative robot arms (academic, not a product) — [Springer](https://link.springer.com/article/10.1007/s44291-026-00241-8)
- A changed robot path (e.g. 0.5 s faster) changes acceleration and torque, which a monitoring system may misread as a fault (vendor blog, plausible) — [F7i blog](https://f7i.ai/blog/robotics-predictive-maintenance-how-to-break-data-silos-and-prevent-joint-failure)
- Maintenance intervals (secondary sources): FANUC grease replacement about every 3,850 hours or 12 months; ABB 5,000–10,000 hours; KUKA yearly or about 10,000 hours; Yaskawa 3,000–5,000 hours; overall 3,850–11,000 hours — [Robots.com](https://www.robots.com/articles/grease-change-intervals-manufacturer-guidelines-vs-real-world-experience), [FANUC World](https://content.fanucworld.com/?p=1471)
- Over-greasing can push out seals; under-greasing causes premature reducer wear; metal content in removed grease helps predict gear end of life — [Lubes'n'Greases](https://www.lubesngreases.com/magazine/26_6/robots-need-lubes-too/)
- The traditional reducer check is sampling lubricant and measuring iron powder concentration — [US 9,329,119](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/9329119)
- Harmonic Drive rated life: L10 of 7,000 hours at 2,000 rpm input for older series, raised to 10,000 hours for CSG — [Harmonic Drive CSG-GH brochure](https://www.slideshare.net/Electromate/harmonic-drive-csg-gh-brochure)
- Typical named robot failure modes: gearbox wear, motor bearing fatigue, cable cracking — [Robotics & Automation News, May 2026](https://roboticsandautomationnews.com/2026/05/04/how-can-ai-make-predictive-maintenance-work-for-automotive-robots/101193/)

### Inferences
- Detection from controller data is credible for reducers when the motion repeats; the hard, valuable engineering problem is separating "program or payload changed" from "machine changed" — exactly what a physics model of expected torque (a twin) is for.
- Evidence for remaining-life prediction in days or weeks is much weaker than evidence for detection. Even Mitsubishi disclaims its own wear percentages.

### Gaps
- Nabtesco RV rated-life hours: catalogue section exists but the figure was not retrieved.
- A vendor blog's "3–8 weeks warning" for torque-based alerts could not be traced to a primary source.
- No paper found showing accuracy drift detected from controller data alone in production.
- No field (non-lab) statistics on detection and false-alarm rates for any OEM tool.

---

## 9. Market signals: size, pricing, ROI claims, complaints

### Takeaway
The installed base is large and growing (over 5 million robots), downtime in automotive is extremely expensive, and buyers' repeated complaints are false alarms, pilots that do not scale, single-brand tools and data stuck in controllers. Public pricing is nearly absent across the whole market.

### Cited Findings
- Global operational stock reached 5,079,078 industrial robots in 2025 (+9%), 603,307 installed in 2025, market value US$18.6bn; about 7% yearly stock growth forecast for 2026–2029 — [IFR press release](https://ifr.org/ifr-press-releases/news/five-million-robots-now-operate-in-factories-globally/27154), [IFR World Robotics 2026 executive summary](https://ifr.org/img/worldrobotics/Executive_Summary_WR_2026_-_Industrial_Robots.pdf)
- Unplanned downtime in automotive costs about $2.3 million per hour, roughly double 2019, based on a survey of 181 professionals (applies to large plants) — [Siemens True Cost of Downtime 2024](https://assets.new.siemens.com/siemens/assets/api/uuid:1b43afb5-2d07-47f7-9eb7-893fe7d0bc59/TCOD-2024_original.pdf)
- McKinsey: early predictive maintenance models often produce many false alarms, which erodes operators' trust; only 2% of COOs in its 2025 survey said AI was fully embedded in operations — [McKinsey, Prediction at scale](https://www.mckinsey.com/capabilities/operations/our-insights/prediction-at-scale-how-industry-can-get-more-value-out-of-maintenance)
- Pilots fail to scale because thresholds tuned on one asset flood another site with false alarms; baselines differ by make, model, age and operating conditions — [Programming Insider](https://programminginsider.com/why-most-maintenance-pilots-never-make-it-past-the-first-plant/)
- A Siemens paper cites a survey where under 30% of pilots were scaling and 84% of companies were stuck in pilot mode for over a year (original survey not traced) — [Siemens, Why is PdM so hard](https://assets.new.siemens.com/siemens/assets/api/uuid:64228ff7-2414-4e30-aee5-756d5c06a71c/dics-b10154-00-7600whyispdmsohard-144.pdf)
- A vendor guide argues OEM robot platforms only cover their own brand and are optimized for the OEM's service business rather than the plant's workflow, and that controller data stays trapped in the controller or OEM dashboard (interested party) — [F7i blog](https://f7i.ai/blog/robotics-predictive-maintenance-how-to-break-data-silos-and-prevent-joint-failure)
- Most plants do not use the force/speed/position data their robot controllers already record each cycle — [Robotics & Automation News, May 2026](https://roboticsandautomationnews.com/2026/05/04/how-can-ai-make-predictive-maintenance-work-for-automotive-robots/101193/)
- ROI claims: Siemens cites studies with an average 250% ROI for predictive maintenance generally; Senseye listings say customers halved unplanned downtime (vendor claims) — [Siemens ROI report](https://assets.new.siemens.com/siemens/assets/api/uuid:854533af-0f63-46d2-8534-324cf0bbb161/ROI-Report_original.pdf), [Capterra Senseye](https://www.capterra.com/p/193501/Senseye-PdM/)
- Annual maintenance of a FANUC cobot is typically several thousand dollars depending on use and environment (third-party estimate) — [Standard Bots](https://standardbots.com/blog/fanuc-robot-price)

### Inferences
- Mixed-brand plants are the natural entry: OEM tools stop at the brand boundary, and the independents do not do robots.
- Trust is the product. A tool that explains each alert in physical terms ("axis 2 needs 8% more torque for the same move at the same payload") should fare better against the false-alarm complaint than a black-box anomaly score.
- Because prices are hidden everywhere, transparent per-machine pricing is itself a differentiator.

### Gaps
- IFR installed base by brand is only in the paid report (EUR 1,550); no citable brand shares found.
- No forum threads (r/PLC, Robot-Forum) with first-hand complaints about ZDT, iiQoT or Connected Services surfaced; complaint evidence here is from consultants and vendors, not end users.
- Cost of a reducer replacement on a large robot (parts + hours) not found in a citable source.

---

## 10. Comparison table

### Takeaway
Nobody scores "high" on all four of health, energy, calibration and money decision. The closest in method are the OEM tools and Nabtesco's gear twin; the closest in positioning (cross-brand, existing data) is Siemens Senseye.

### Cited Findings
(Sources for each row are in the sections above. "Closeness" is my judgement.)

| Company / product | What it does in one plain sentence | Data source | Works across brands? | Health / Energy / Calibration / Money decision | Price if known | Closeness to the startup's idea |
|---|---|---|---|---|---|---|
| FANUC ZDT | Watches each FANUC robot's reducers, weld process, battery/memory and maintenance counters and e-mails warnings | Controller data via on-site data collector; cloud portal | No (FANUC only) | Yes / No / No / No | Not public (quote) | Medium — same data and reducer focus, but single brand, no energy, calibration or money view |
| ABB Connected Services + CBM + OptiFact | Remote monitoring plus a gearbox stress assessment report and a 0–10 robot health score | Controller data; on-prem OptiFact | No (ABB only) | Yes / Partly (separate service) / No (Absolute Accuracy is a separate, event-driven option) / No | Not public | Medium — broadest OEM set, but split into separate services and reports |
| ABB Energy Efficiency Service | Consultants find energy savings from standby, program changes and benchmarking | Robot backups, optional measurement box | No | No / Yes / No / Partly (savings calculator) | Not public | Low-medium — energy only, service not product |
| KUKA iiQoT (Basic free, Advanced paid) | Cloud dashboard for KUKA fleets with condition monitoring, and paid anomaly detection and energy per program | Controller data via edge gateway to Azure | No (KUKA only) | Yes / Yes (paid) / No / No | Basic free; Advanced not public | Medium — health + energy in one place, single brand |
| Yaskawa Cockpit / i3-Mechatronics | Estimates reducer failure time from joint operation data | Controller and drive data | No | Yes / No / No / No | Not public | Low-medium — little public detail |
| Mitsubishi MELFA Smart Plus / MR-J5 | Calculates wear of reducers, grease, belts from actual moves; servo amps diagnose friction, belts, gears | Controller / servo amplifier | No | Yes / No / Partly (backlash estimate in test mode) / No | Not public | Medium — closest to "maintenance date moves with real load", own brand only, disclaimed accuracy |
| Kawasaki TREND Manager | Logs motor current and gives a predicted failure date for motor and reducer | Controller motor current | No | Yes / No / No / No | In service package | Low-medium |
| Universal Robots UR Connect | Remote dashboard, access, logs and backups for UR cobots | Controller via supplied 4G router | No | Light / No / No / No | Annual subscription, price not public | Low |
| Siemens Senseye (+ Maintenance Copilot) | Cloud AI that spots abnormal trends (incl. robot torque) in data the plant already has and explains them in plain language | Existing controller/historian/sensor data | Yes | Yes / No / No / No | Not public ("$7.50" listing unit unclear) | Medium-high — cross-brand, existing data, robot use case; no physics twin, energy, calibration or money |
| Siemens Drivetrain Analyzer | Uses SINAMICS drive signals to detect mechanical anomalies and energy use | Drive data up to 8 kHz | No (SINAMICS) | Yes / Partly / No / No | Not public | Medium for servo machines |
| Rockwell GuardianAI / Kinetix | Uses PowerFlex drives as sensors for pumps, fans, blowers; Kinetix has a virtual torque sensor | Drive current | No | Yes (not servo robots) / No / No / No | Not public | Low |
| Beckhoff B/SSD | Sensors inside the servomotor report vibration, temperature, humidity over the motor cable | In-motor sensors | No | Yes / No / No / No | Not public | Low-medium |
| Augury, Tractian, AssetWatch, Waites, KCF | Stick-on wireless sensors that predict failures of steady rotating machines | Add-on vibration/temperature sensors | Yes | Yes (pumps, motors, fans) / No / No / No | Not public; per machine or sensor | Low — wrong machines, extra hardware |
| Samotics SAM4 | Reads motor current and voltage in the cabinet to find faults | Add-on current/voltage sensors | Yes | Yes (steady AC motors) / Partly / No / No | Not public | Low |
| Guidewheel | Clip-on power clamp shows run/stop and power for any machine | Current clamp | Yes | Light / Yes (whole machine) / No / No | Quote; formerly ~$15k/yr for 10 machines (unverified) | Low-medium — simple, cross-brand, energy-based, no robot detail |
| MachineMetrics | Machine data platform for utilization and analytics | Controller connectors | Yes | Light / No / No / No | Quote | Low |
| Olis Robotics | Remote video, alerts and error recovery for robot cells | Controller + cameras, per-robot box | Partly (FANUC, UR, ABB monitor, Kawasaki) | Light / No / No / No | Per-robot subscription; "$499/yr" unverified | Low today; risk if it adds analytics |
| Formant | Cloud data and fleet operations for robot fleets (mostly mobile) | Robot software agents | Yes | Light / No / No / No | Not public | Low |
| Nabtesco digital gear twin | Gearbox maker's model estimates gearbox condition and remaining life from speed and torque | Controller signals + Nabtesco models; optional built-in sensors | Nabtesco gears only; sold to robot makers | Yes / No / No / No | Not public; availability unclear | Medium-high in method; different customer |
| Dynalog AutoCal | Robot checks its own accuracy between cycles and corrects drift automatically | Measurement device in the cell | Yes | No / No / Yes (in-line) / No | Not public | Medium for the calibration part only |
| Cognibotics | Calibrates cobots using the robot's own sensors with the flange clamped | Internal sensors + clamp fixture | Partly | No / No / Yes (event-based) / No | Not public | Medium for calibration part |
| RoboDK, API, Hexagon, Leica, Creaform | Periodic calibration with laser tracker or optical CMM | External metrology | Yes | No / No / Yes (periodic) / No | Not public | Low — service event, not tracking |
| IBM Maximo AIP, IFS Copperleaf | Plans capital spending and replacement across large asset portfolios | CMMS / asset registers | Yes | No / No / No / Yes (portfolio level) | Enterprise licence | Low — right question, wrong scale and no machine data |

### Inferences
- The startup's idea is a combination that no single product delivers; each piece exists somewhere in weaker or single-brand form.

### Gaps
- Table rows for companies not individually researched (see earlier Gaps) are omitted rather than guessed.

---

## 11. Clear gaps nobody covers well

### Takeaway
The open space is a cross-brand, sensor-free layer that turns controller and drive data into physical explanations and money decisions, and ties wear to accuracy and energy.

### Cited Findings
- OEM tools are single-brand (sections 1–2) — e.g. [KUKA iiQoT](https://www.kuka.com/iiqot), [FANUC press release](https://www.fanucamerica.com/press-releases/fanuc-americas-robot-linki-zero-down-time-zdt-available-on-all-fanuc-robots)
- Independents target steady machines with add-on sensors; Rockwell's AI product names pumps, fans, blowers — [Rockwell GuardianAI help](https://www.rockwellautomation.com/en-us/docs/factorytalk-analytics-guardianai/current/online-help-ditamap/overview.html)
- Calibration is event-driven — [ABB manual](https://www.manualslib.com/manual/2532790/Abb-Irb-1200.html?page=809)
- Investment planning tools work at portfolio level — [IBM Maximo AIP](https://www.ibm.com/products/maximo/asset-investment-planning)
- False alarms and non-scaling pilots are the top buyer complaint — [McKinsey](https://www.mckinsey.com/capabilities/operations/our-insights/prediction-at-scale-how-industry-can-get-more-value-out-of-maintenance)

### Inferences
1. **One view across robot brands and servo machines** using data already in the controller. Only Senseye comes close, and it has no machine physics model.
2. **Telling "the program changed" from "the machine changed".** A model of expected torque/energy for the exact motion and payload is the missing piece behind most false alarms.
3. **Inefficiency, not only failure.** No product flags a robot that still works but draws more power, runs hotter or is badly tuned compared with its own datasheet and healthy twin.
4. **Wear-to-accuracy link.** Wear tools and calibration tools are separate; nobody tracks drift risk continuously and triggers a targeted re-check or re-calibration.
5. **Maintenance date that truly moves with conditions, across brands.** Mitsubishi does this for its own robots with a disclaimer; others use counters and thresholds.
6. **Repair vs replace in money per machine.** OEMs offer only simple calculators and have a conflict of interest; planning suites lack machine data.
7. **Transparent pricing and independent proof.** No public prices, no independent detection/false-alarm statistics anywhere in this market.

### Gaps
- Real-world barriers the startup would face are not quantified in sources: getting high-rate torque data out of each brand's controller (licences, OPC UA options, IT/OT approval), and OEM warranty/service-contract terms. These need primary interviews.
