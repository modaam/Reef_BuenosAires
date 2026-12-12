# Onyx (Onyx Robotics Inc., Boston) — deep dive on the "research agents for hardware simulation and control" startup

Research date: 11 December 2026. Confidence labels used below: CONFIRMED (primary source read directly), REPORTED (aggregator or search-snippet only, page itself blocked), INFERRED (my reasoning).

Headline for the report writer: the company is **Onyx Robotics Inc.** (brand "Onyx"), founder/CEO **Ted Lutkus**, website **onyxresearch.ai** (old domain onyx-robotics.com now redirects there). Important: the product has **changed since the May 2026 pitch**. In May 2026 the product was "Onyx Engine" (cloud tool that trains neural-network physics models of a machine from its sensor data = the "digital twin"). In about August 2026 they archived that product and relaunched as "agent-in-the-loop hardware testing": open-source tooling that lets coding agents (Claude Code / Codex) run large batches of hardware-in-the-loop and software-in-the-loop experiments on their own. It is an R&D / test-engineering tool, not a factory-floor monitoring or maintenance product.

## 1. Identity: exact company name, website, founding date, founders, team size, location

### Takeaway
The right Onyx is Onyx Robotics Inc., a very small (about 5 people) Boston/Cambridge startup led by founder and CEO Ted Lutkus (PhD background), formerly resident at MassRobotics and now listed as resident at The Engine. Identity match with the described pitch is strong on every element except that I found no page that prints the exact slide tagline or confirms the May 2026 summit appearance directly.

### Cited Findings
- The old domain www.onyx-robotics.com returns a 302 redirect to www.onyxresearch.ai; the new site footer reads "© 2026 Onyx Robotics Inc." (CONFIRMED) — [onyxresearch.ai](https://www.onyxresearch.ai/)
- Current site tagline: "Agent-in-the-loop hardware testing." (CONFIRMED) — [onyxresearch.ai](https://www.onyxresearch.ai/)
- LinkedIn company page tagline: "Auto research your hardware with real-world data."; about text says Onyx builds AI agents that research and self-improve physical hardware systems using real-world sensor data. Industry: Robotics Engineering. 1,125 followers, "View all 5 employees". HQ listed as 12 Channel St, Boston, MA 02210. (CONFIRMED) — [LinkedIn company page](https://www.linkedin.com/company/onyx-robotics)
- Employees visible on LinkedIn: Ted Lutkus, Maximiliano Palay, Akshay Jaitly (recent hire, robotics and AI research, joined about mid-2026), Prajwal D. Titles not shown. (CONFIRMED) — [LinkedIn company page](https://www.linkedin.com/company/onyx-robotics)
- Company page says Onyx is "based in Cambridge, Boston" and is a startup resident at The Engine (the MIT-founded tough-tech incubator/VC). Mission: "Our mission is to help humanity build its most ambitious hardware." The careers section lists no open roles and says to message the founder; founder link goes to Ted Lutkus's LinkedIn. (CONFIRMED) — [onyxresearch.ai/company](https://www.onyxresearch.ai/company)
- Directory listing: Ted Lutkus = Founder & CEO; Kyung Keun Park = COO; address 12 Channel Street, Suite 202, Boston 02210; resident startup at MassRobotics; "venture capital-backed"; 1–10 employees; does not manufacture robots. (CONFIRMED that the directory says this; the directory itself is a secondary source) — [RobotsInc listing](https://robotsinc.com/listings/onyx-robotics-ai-powered-tooling-for-robotics-controls-physics-simulation/)
- PitchBook lists Onyx Robotics as founded in 2022, headquartered in Boston, MA. (REPORTED: seen in search snippet; page returned 403 on direct fetch) — [PitchBook](https://pitchbook.com/profiles/company/588899-98)
- Crunchbase profile slug is "onyxengine-inc". (REPORTED: page 403) — [Crunchbase](https://www.crunchbase.com/organization/onyxengine-inc)
- Northeastern University Institute for Experiential Robotics "IER Day 2025" listed Ted Lutkus as founder and CEO of Onyx, "a software platform that trains AI models on hardware physics to improve simulation and control accuracy." (REPORTED: search snippet; page timed out on fetch) — [Northeastern IER Day 2025](https://robotics.northeastern.edu/ier-day-2025/)
- Podcast chapter list shows Lutkus went "PhD to Building A Product", then "The Pivot To Controls, Simulation & Tooling". University and lab are not named on the episode page. (CONFIRMED) — [The Foundry Alley on iHeart](https://www.iheart.com/podcast/1333-the-foundry-alley-335821792/)
- PyPI maintainer account for the product library is "ted-onyx"; first release 5 January 2025. (CONFIRMED) — [PyPI onyxengine](https://pypi.org/project/onyxengine/)

### Inferences
- Identity match reasoning. FOR: Boston; "digital twins and simulation models from real-world hardware sensor data"; "AI controls and simulation"; "agents that research ... physical hardware systems"; Crunchbase names Plug and Play as a funder; the tagline on the slide ("research agents for hardware simulation and control") is an exact blend of their old positioning ("AI controls and simulation") and new positioning ("autoresearch"/agents), and May 2026 sits right between the two. AGAINST: no source prints the exact tagline; no Plug and Play summit page lists them; the differential-gear render was not found on any page. Overall I rate this a high-confidence match (roughly 90%+).
- The company moved from MassRobotics (12 Channel St, still on LinkedIn and directories) to The Engine in Cambridge at some point in 2026; the website is the more recent source. A LinkedIn post from about February 2026 still invited people to visit them at MassRobotics.
- The Crunchbase slug suggests an earlier or alternative entity name "OnyxEngine Inc." Not verified.
- Founded-2022 (PitchBook) versus first public product release in January 2025 fits the podcast story: a PhD-era hardware/product attempt first, then a pivot to controls/simulation tooling.
- A Northeastern connection is plausible (invited to the Northeastern robotics institute's day) but his PhD university is NOT confirmed. Do not state it as fact.

### Gaps
- Ted Lutkus's PhD university, lab, advisor, prior employers: LinkedIn profile blocked (HTTP 999); no thesis or papers found under "Theodore Lutkus" in one scholar-style search.
- Kyung Keun Park (COO) appears only in the RobotsInc directory, not in the LinkedIn employee list I could see. Current status unknown.
- Backgrounds of Maximiliano Palay, Akshay Jaitly, Prajwal D. not retrieved (LinkedIn blocked). A repost mentions a paper by Akshay Jaitly; not located.
- Exact incorporation date and legal history not found.

## 2. Funding: rounds, amounts, investors, accelerators

### Takeaway
Onyx has raised a small, undisclosed seed (dated 1 March 2026 by PitchBook). Named backers across sources are Sancus Ventures, MassRobotics and Plug and Play; no amount is public and there is no press coverage of the round.

### Cited Findings
- PitchBook lists a seed round dated 01-Mar-2026, amount not disclosed, with investors Sancus Ventures and MassRobotics. (REPORTED: search snippet, page 403) — [PitchBook](https://pitchbook.com/profiles/company/588899-98)
- Crunchbase shows a seed round and says Onyx Robotics is funded by Plug and Play. (REPORTED: search snippet, page 403) — [Crunchbase](https://www.crunchbase.com/organization/onyxengine-inc)
- Sancus Ventures' own portfolio page lists "Onyx" linking to onyx-robotics.com. Sancus is a San Francisco fund investing since 2022 in software infrastructure with emphasis on AI, open source and developer tools. (CONFIRMED) — [Sancus portfolio](https://www.sancus.vc/portfolio)
- Gritt.io lists last funding as March 2026. (REPORTED: search snippet, page 403) — [Gritt.io](https://www.gritt.io/company/onyx-robotics/)
- Resident at The Engine (current website) and at MassRobotics (directory + LinkedIn address). (CONFIRMED) — [onyxresearch.ai/company](https://www.onyxresearch.ai/company); [RobotsInc listing](https://robotsinc.com/listings/onyx-robotics-ai-powered-tooling-for-robotics-controls-physics-simulation/)
- The site carries a "SOC 2 Type II compliant" badge with a Vanta trust-center link. (CONFIRMED that the site claims it; I did not open the trust center) — [onyxresearch.ai](https://www.onyxresearch.ai/)

### Inferences
- Plug and Play typically writes small cheques to companies in its programs, so "pitched at the May 2026 Plug and Play Silicon Valley Summit" and "funded by Plug and Play" are consistent with each other. The summit appearance itself is still unconfirmed by any page I could read.
- The investor profile (Sancus = dev tools / open source / AI infra) explains the current open-source, developer-tool shape of the product.
- With about 5 people and no announced round size, this is most likely a pre-seed/seed-scale company with well under a few million dollars raised. This is a guess, not a sourced number.
- "Resident at The Engine" does not by itself mean The Engine's venture fund invested.

### Gaps
- Round size, valuation, lead investor, any angels: not public.
- No YC, Techstars, MIT delta v or Harvard i-lab link found.
- No TechCrunch/Axios/BostInno/VentureBeat coverage found. Most "Onyx raises" news is about the unrelated enterprise-search Onyx (onyx.app, $10M seed, Khosla/First Round) — do not confuse.

## 3. Product: what it does, what "research agents" means, inputs and outputs

### Takeaway
There have been two products. (A) Onyx Engine (January 2025 to about mid-2026): a cloud workflow that takes logged sensor data from a machine and trains a neural-network model of its dynamics, which you then download and run locally as a simulator ("digital twin") for controller design. (B) Onyx Agent + Platform (about August 2026 onward): open-source tooling that lets teams of coding agents propose hypotheses, change code, run the experiment on a real test bench or in simulation, read back a metric, and repeat, with all results stored in a shared knowledge graph. "Research agents" means exactly (B): AI agents that do the engineer's trial-and-error experiment loop on hardware.

### Cited Findings
Product B (current):
- Homepage: Onyx lets coding agents run hardware-in-the-loop (HIL) and software-in-the-loop (SIL) experiments. Three pillars: (1) "Agent-ready HIL and SIL" with guardrails, remote job orchestration and sandboxing; (2) "Scalable knowledge graph" so agents reuse results and avoid redundant experiments; (3) "Self-improvement algorithm" combining AI-driven creativity with mathematical optimization to propose new experiments. Users set goals and let agents run unattended "lights-out" experiments. (CONFIRMED) — [onyxresearch.ai](https://www.onyxresearch.ai/)
- Example projects shown on the site: "UAV Battery Modeling" (goal: UAV battery dynamics model accuracy) and "Learn a motor's dynamics from bench data". (CONFIRMED) — [onyxresearch.ai](https://www.onyxresearch.ai/)
- Two products named on the company page: "Agent: open-source hardware tooling for agents" and "Platform: the workspace for experiments" (app.onyxresearch.ai). (CONFIRMED) — [onyxresearch.ai/company](https://www.onyxresearch.ai/company)
- GitHub description: "Use large-scale AI agent teams to rapidly discover code improvements and 'autoresearch' your hardware systems." The repo documents the `onyx` CLI, the `onyx-site` package and an SDK for "an org-wide research graph where people and AI agents log experiments, data, hardware, ideas, and goals." (CONFIRMED) — [GitHub onyx-agent](https://github.com/onyx-robotics/onyx-agent)
- Inputs for product B: a git repository with the user's code; a `research.json` config that declares metric names and endpoints; a "driver" script (for example `bench.py`) that runs the experiment and prints a `METRICS {...}` line; a goal; and the user's own Claude Code or Codex subscription (each agent turn uses the user's own usage). (CONFIRMED) — [GitHub onyx-agent](https://github.com/onyx-robotics/onyx-agent)
- Outputs for product B: git commits (one per experiment) with metric results, hypotheses, lineage in the knowledge graph, and a best-result so far, all visible in the web app. (CONFIRMED) — [GitHub onyx-agent](https://github.com/onyx-robotics/onyx-agent)
- Company-reported demo (LinkedIn, about August 2026): "120 Onyx agents discover a physics model for a robotic actuator" — 4 autoresearch sessions, 1.5 hours total, 1,200 code experiments each with a git commit and metric result, 36 hypotheses for new physics-model terms; they said the agents would be open-sourced. (CONFIRMED as a company claim; no independent check) — [LinkedIn company page](https://www.linkedin.com/company/onyx-robotics)

Product A (what was pitched as the "digital twin" in May 2026; now archived):
- Onyx Engine: "Production tooling for AI controls and simulation." Python library that uploads datasets to Onyx's cloud, trains models, searches architectures/hyperparameters, and pulls trained models locally to predict hardware dynamics and simulate trajectories. Has an offline mode. (CONFIRMED) — [GitHub onyx-engine](https://github.com/onyx-robotics/onyx-engine)
- Inputs for product A: time-series sensor data (the README example uses position, velocity and a control input at dt = 0.0025 s, i.e. 400 Hz). Outputs: a trained model (the example predicts acceleration) that you call with `model.simulate()` to roll out trajectories from an initial state and a control sequence. (CONFIRMED) — [GitHub onyx-engine](https://github.com/onyx-robotics/onyx-engine)
- Directory description of product A: digital twins that closely match real hardware; "zero-shot transfer" of control algorithms to the physical robot with little real-world tuning; training on customer-provided sensor data; export of models as open-source code for local real-time execution; one workflow for multiple hardware systems. (CONFIRMED that the directory says this) — [RobotsInc listing](https://robotsinc.com/listings/onyx-robotics-ai-powered-tooling-for-robotics-controls-physics-simulation/)
- The onyx-engine repo was archived (read-only) on 2 August 2026; last code update 17 February 2026; last PyPI release 0.1.15 on 26 January 2026; the docs site docs.onyx-robotics.com now has an expired TLS certificate. (CONFIRMED) — [GitHub onyx-engine](https://github.com/onyx-robotics/onyx-engine); [GitHub org](https://github.com/onyx-robotics); [PyPI](https://pypi.org/project/onyxengine/)

### Inferences
- The social-post description of the May 2026 pitch (AI digital twin of machine physics trained on real sensor data, then simulate and control without hand tuning) maps onto product A plus the first version of the agents. By December 2026 the public product is the agent/experiment-orchestration layer; the model-training cloud appears to be retired or folded in. The "digital twin" is now something the agents help you discover (for example physics-model terms for an actuator), not a hosted Onyx model service.
- The CAD-style differential gear on the slide looks like illustration. Nothing in either product ingests CAD geometry or datasheets. Inputs are sensor logs, code and bench scripts.
- Product B is generic: the sample fixture in the repo is "AlgoTune" (a pure-software benchmark), so it is closer to an "autoresearch harness with a hardware job queue" than to a digital-twin product.

### Gaps
- What the hosted Platform does beyond graph + queue + dashboard (for example whether Onyx still hosts model training) could not be seen without an account.
- No public test reports, sample outputs or demo video were retrievable (LinkedIn posts blocked beyond summaries).

## 4. Technology: how the twin is built; real-time or offline; papers, patents, code

### Takeaway
The twin approach was pure data-driven system identification with generic neural networks (MLP, RNN/LSTM/GRU, Transformer) trained on the customer's sensor logs, rolled out step by step as a simulator. The current approach wraps general coding agents around an experiment loop with a search/optimization step. Everything is offline tuning and experimentation; I found no evidence of Onyx running a real-time controller in production, and no papers or patents.

### Cited Findings
- Model types: MLP, RNN (RNN/LSTM/GRU), Transformer; training config in the example uses sequence length 8, 3 hidden layers of 64, ReLU, AdamW lr 3e-4; `optimize_model` runs a search over architectures and hyperparameters (20 trials in the example) with optimizer and cosine-decay scheduler options. (CONFIRMED) — [GitHub onyx-engine](https://github.com/onyx-robotics/onyx-engine)
- Feature relations in the engine: inputs can be declared as derivative/integral relations (velocity as derivative of position, etc.), so the model predicts a derivative (acceleration) and the library integrates forward to simulate. (CONFIRMED) — [GitHub onyx-engine](https://github.com/onyx-robotics/onyx-engine)
- Repo topics: system-identification, sim2real, model-predictive-control, reinforcement-learning, control-systems, physics-simulation, hyperparameter-optimization, autoresearch, tuning. (CONFIRMED) — [GitHub onyx-agent](https://github.com/onyx-robotics/onyx-agent)
- Agent architecture: App (knowledge graph + job queue at app.onyxresearch.ai); Agent (`onyx`): a "base agent" studies the repository, a "var-op" proposes hypotheses, "workers" test them by queuing experiments; Site (`onyx-site`, Python 3.12+): sits on the machine attached to hardware, pulls queued experiments for its units, runs each with a driver, reports metrics; agent and site talk only through the app except for result-file downloads. Supported coding agents: Claude Code (default) and Codex CLI. TypeScript codebase, Apache-2.0, 138 commits, 100 stars, 7 forks, last updated 30 November 2026. (CONFIRMED) — [GitHub onyx-agent](https://github.com/onyx-robotics/onyx-agent); [GitHub org](https://github.com/onyx-robotics)
- Guardrails: site `[policy]` can restrict unit types and repos; out-of-policy experiments end "refused"; undeclared metrics are refused. No dedicated safety section in the README. (CONFIRMED) — [GitHub onyx-agent](https://github.com/onyx-robotics/onyx-agent)
- Source layout: a research supervisor that loads config, keeps run state, syncs with the platform, spawns Claude/Codex sessions, with "gate" and run-limit logic. (CONFIRMED via third-party code summary) — [GitDiagram](https://gitdiagram.com/onyx-robotics/onyx-agent)
- Podcast themes: real-world robotics is hard because of unmodeled forces; system identification; where learning fits in the controls stack; "Physical AI isn't about bigger models"; a segment on foundation models. Episode notes cite the ETH Zurich ANYmal paper (the learned actuator-network approach). (CONFIRMED) — [The Foundry Alley on iHeart](https://www.iheart.com/podcast/1333-the-foundry-alley-335821792/)
- Job-ad skill keywords: neural network dynamics modeling, system identification, reinforcement learning, model predictive control. (REPORTED: aggregator snippets) — [Vaia job listing](https://talents.vaia.com/companies/onyx-robotics/boston/robotics-research-lead-boston-112732857/)

### Inferences
- "var-op" most likely means "variation operator" (evolutionary-search term): an LLM proposes variations, a numerical optimizer/selection step picks what to try next. That matches the homepage line about combining AI creativity with mathematical optimization. The exact algorithm is not documented.
- The twin is a black-box or grey-box learned dynamics model, not a first-principles multiphysics model. The actuator demo ("hypotheses for new physics model terms") suggests they now lean toward agent-discovered, interpretable physics terms plus learned residuals, i.e. hybrid. This is my reading, not a stated claim.
- Their technical lineage is legged-robot sim-to-real (actuator networks), not industrial condition monitoring.
- No use of datasheets, CAD, or manufacturer specs as model inputs anywhere in the public material.

### Gaps
- No papers, arXiv preprints or patents found for the company or founder.
- No published accuracy numbers (model error versus real hardware), no benchmark versus classical system identification.
- Real-time/edge execution: the directory says exported models run locally in real time, but there is no public detail on runtimes, latency or embedded targets.

## 5. Target customers and industries; named customers, pilots, case studies

### Takeaway
The stated user is the controls/simulation/test engineer at a company building complex hardware (robots, drones, vehicles). No named customers, pilots, logos or numeric case studies are public.

### Cited Findings
- Target users per directory: controls and simulation teams working on complex autonomous systems. (CONFIRMED that the directory says this) — [RobotsInc listing](https://robotsinc.com/listings/onyx-robotics-ai-powered-tooling-for-robotics-controls-physics-simulation/)
- Podcast description names cars, drones, collaborative arms and humanoids as systems affected by unmodeled forces. (CONFIRMED) — [The Foundry Alley on iHeart](https://www.iheart.com/podcast/1333-the-foundry-alley-335821792/)
- Website examples: UAV battery modeling, motor dynamics from bench data; "Built for any hardware". (CONFIRMED) — [onyxresearch.ai](https://www.onyxresearch.ai/)
- Public demo: physics model of a robotic actuator. (CONFIRMED as company claim) — [LinkedIn company page](https://www.linkedin.com/company/onyx-robotics)
- Job-ad text: the company wants to push research "by building hardware with legs, wheels, and propellers"; a "Founding Research Engineer" ad says about 50% of the time may be spent engineering with external research teams to learn what Onyx should build. (REPORTED: aggregator snippets) — [Vaia Onyx Robotics page](https://talents.vaia.com/companies/onyx-robotics/)
- No customer logos, testimonials or case studies on the website; founder invites teams with use cases to get in touch. (CONFIRMED) — [onyxresearch.ai](https://www.onyxresearch.ai/); [LinkedIn company page](https://www.linkedin.com/company/onyx-robotics)

### Inferences
- The $10M–$100M per year "tuning, calibration and testing" figure from the pitch is a market-size framing for large hardware makers (automotive, heavy machinery, production lines). The actual public examples are robotics R&D scale: one actuator, one motor, one battery. There is a gap between pitch market and demonstrated use.
- Early users are probably robotics startups and research labs (design partners), given the "external research teams" wording and incubator setting.
- The factory-line and heavy-machinery wording in the social post may be the listener's paraphrase or Plug and Play corporate-partner tailoring. Nothing on Onyx's own pages mentions factories, production lines, or heavy machinery.

### Gaps
- No named customers, partners, pilots, revenue or usage numbers found anywhere.
- Which Plug and Play vertical program (for example mobility, advanced manufacturing) they were in is unknown.

## 6. Business model and pricing

### Takeaway
Open-core developer tool: the agent is free and Apache-2.0, the hosted Platform (knowledge graph, job queue, dashboard, org accounts) is the commercial product, sold via "book a meeting". No prices are published.

### Cited Findings
- The agent CLI/SDK is Apache-2.0 open source; the hosted app at app.onyxresearch.ai requires an Onyx org account; sign-in and API-token flows exist; an org admin approves hardware-site enrolment. (CONFIRMED) — [GitHub onyx-agent](https://github.com/onyx-robotics/onyx-agent)
- LLM cost is carried by the customer: each agent turn is a Claude Code or Codex session on the user's own usage. (CONFIRMED) — [GitHub onyx-agent](https://github.com/onyx-robotics/onyx-agent)
- Website has "Book a meeting" and "Platform sign in", a SOC 2 Type II badge, and no pricing page. (CONFIRMED) — [onyxresearch.ai](https://www.onyxresearch.ai/)
- Earlier product was also cloud SaaS with an API key (`ONYX_API_KEY`) and Onyx-hosted training. (CONFIRMED) — [PyPI onyxengine](https://pypi.org/project/onyxengine/)

### Inferences
- Likely per-seat or per-organization SaaS for the platform, sales-led, aimed at engineering teams; SOC 2 signals they are trying to sell to larger enterprises.
- Because customers pay their own model bills and the agent is free, Onyx's revenue per customer is probably small today; monetization is unproven.

### Gaps
- Pricing, contract sizes, revenue: nothing public.

## 7. Overlap check: predictive maintenance, health monitoring, calibration of production machines, robot arms, energy, repair-vs-replace — or R&D/test focus?

### Takeaway
Onyx is squarely an R&D / controls / test-engineering tool for people designing hardware. I found nothing on predictive maintenance, machine health tracking, calibration tracking over time, energy use, asset finance or repair-vs-replace decisions, and nothing about machines already running in a factory.

### Cited Findings
- All product language is about experiments, HIL/SIL testing, dynamics models, controllers and code improvements. (CONFIRMED) — [onyxresearch.ai](https://www.onyxresearch.ai/); [GitHub onyx-agent](https://github.com/onyx-robotics/onyx-agent)
- Repo topics list controls, sim2real, system identification, MPC, RL, tuning; none mention maintenance, monitoring, anomaly detection, PLC/OPC-UA or manufacturing. (CONFIRMED) — [GitHub onyx-agent](https://github.com/onyx-robotics/onyx-agent)
- Robots: they mention collaborative arms and humanoids as example systems in a podcast and showed a robotic actuator demo, but there is no robot-arm product, no robot-vendor integration and no servo-drive connector. (CONFIRMED) — [The Foundry Alley on iHeart](https://www.iheart.com/podcast/1333-the-foundry-alley-335821792/); [LinkedIn company page](https://www.linkedin.com/company/onyx-robotics)
- The directory states the company does not manufacture robots and positions the twin as a way to reduce physical testing. (CONFIRMED that the directory says this) — [RobotsInc listing](https://robotsinc.com/listings/onyx-robotics-ai-powered-tooling-for-robotics-controls-physics-simulation/)

### Inferences
- Where Onyx overlaps with a "digital twin of factory robots/servo machines" startup: (1) learning a dynamics model of a motor/actuator from live data; (2) virtual testing of control changes before touching hardware; (3) "tune/calibrate without humans" messaging at pitch level.
- Where Onyx does not go (open space): twins of installed machines in operation; building the twin from datasheets; tracking drift/wear over months; calibration history; health scores; repair-vs-replace economics; plant-floor connectivity; buyers in maintenance/operations rather than R&D.
- The "wear" item in the social post (vibration, heat, forces, delay, wear) is the only hint toward degradation modelling. No public product feature backs it.
- Risk to note: a learned dynamics model plus a knowledge graph of experiments could later be pointed at fleet monitoring. Their team size, investor type (dev tools) and current direction (agents for R&D) make a near-term move into maintenance unlikely.

### Gaps
- Absence of evidence only: I cannot see private pilots or the hosted platform's roadmap.

## 8. Hiring pages and job posts

### Takeaway
The careers section is empty today; earlier 2026 aggregator posts show they were hiring founding research roles in Boston focused on learned dynamics, system identification, RL and MPC.

### Cited Findings
- Company careers section lists no open roles; says to message the founder. (CONFIRMED) — [onyxresearch.ai/company](https://www.onyxresearch.ai/company)
- "Robotics Research Lead (Boston)": Onyx described as "a robotics AI controls and simulation company building the tooling and infrastructure to push hardware performance to its limits with learning"; founding hire, on-site in Boston; estimated pay $120k–$180k (aggregator estimate). The direct page now returns 404. (REPORTED: search snippets) — [Vaia listing](https://talents.vaia.com/companies/onyx-robotics/boston/robotics-research-lead-boston-112732857/)
- "Robotics Research Engineer" listing dated about 23 March 2026 exists on career.com. (REPORTED: URL/date from search results only) — [career.com](https://www.career.com/job/onyx-robotics/robotics-research-engineer/j202603231607040092622)
- "Founding Research Engineer – Robotics": about 50% of time with external research teams; research demos on custom-built hardware. (REPORTED: search snippets) — [Vaia listing](https://talents.vaia.com/companies/onyx/boston/founding-research-engineer-robotics-118945177/)
- Tech stack visible from code: Python (PyTorch-style training API) for the engine; TypeScript/Bun/Node 22 for the agent CLI; Python 3.12 + uv for the hardware site runner; Claude Code and Codex as agent runtimes; Vanta for compliance. (CONFIRMED) — [GitHub onyx-agent](https://github.com/onyx-robotics/onyx-agent); [GitHub onyx-engine](https://github.com/onyx-robotics/onyx-engine)

### Inferences
- Hiring followed the March 2026 seed; Akshay Jaitly (joined about mid-2026, "better methods for auto-research on hardware") is likely the research hire from these ads.
- Roadmap signal: research on autoresearch methods, not on industrial integrations or maintenance analytics.

### Gaps
- Full original job descriptions not retrievable (pages removed or thin).

## 9. Press, podcasts, listings; and a log of what was searched

### Takeaway
Public footprint is thin: one two-part podcast (31 May 2026), a university event listing, a robotics directory, LinkedIn posts and GitHub. No news articles, no Plug and Play batch page, and no demo-day video were found.

### Cited Findings
- "Physical AI Isn't About Bigger Models" Parts 1 and 2 with Ted Lutkus, The Foundry Alley (host Sri Kalimani), released 31 May 2026; Part 2 includes "Train With Onyx: Product Walkthrough". (CONFIRMED) — [The Foundry Alley on iHeart](https://www.iheart.com/podcast/1333-the-foundry-alley-335821792/)
- Northeastern IER Day 2025 panel listing for Ted Lutkus. (REPORTED) — [Northeastern IER Day 2025](https://robotics.northeastern.edu/ier-day-2025/)
- LinkedIn post about February 2026 (Lutkus): Onyx is building "the complete tooling/algorithms/infrastructure stack for AI controls and simulation." (CONFIRMED) — [LinkedIn company page](https://www.linkedin.com/company/onyx-robotics)
- Coverage of the Plug and Play Silicon Valley May Summit 2026 that I found (Digitimes, semiconductor track) does not mention Onyx. (CONFIRMED absence in that article per search summary) — [Digitimes](https://www.digitimes.com/news/a20260521VL226/pnp-summit-2026-semiconductor-industry-startup-data-security.html)

Search log (for transparency): exact-phrase search on the slide tagline (no verbatim hit); "Onyx Boston digital twin hardware simulation Plug and Play May 2026"; "Onyx Robotics Ted Lutkus"; "onyxresearch.ai"; funding searches with Sancus / The Engine / Plug and Play; founder thesis search; team-member search; job-post search. Pages fetched: onyxresearch.ai home and /company, both GitHub repos and org page, PyPI, RobotsInc, LinkedIn company page, Sancus portfolio, iHeart podcast page, GitDiagram. Blocked or failed: Crunchbase (403), PitchBook (403), Gritt (403), founder LinkedIn (999), Northeastern page (timeout), docs.onyx-robotics.com (expired certificate), web.archive.org (not reachable from this tool), Tracxn (empty), Vaia job pages (404/empty).

Closest wrong matches, rejected: Onyx (onyx.app, enterprise AI search, ex-Danswer, San Francisco); "Onyx Robot/onyxrobotic" dev.to and Tumblr accounts (generic "AI platform for physical systems" text, no Boston link, looks like unrelated or SEO content); Onyx Industries (defense); Onyx 360; a Rust game engine called Onyx Engine.

### Inferences
- The absence of a Plug and Play listing is normal: summit pitch line-ups are rarely published in searchable form.

### Gaps
- The May 2026 summit pitch deck/video and the exact slide were not found. The summit appearance rests on the social post given in the brief plus Crunchbase naming Plug and Play as a funder.
- Podcast audio was not transcribed; only chapter titles and description were read.

## 10. Stated limits / what they do NOT do

### Takeaway
Onyx does not publish a limits list, but the product boundaries are clear from the docs: it needs your own data, your own test bench, your own driver scripts and your own coding-agent subscription, and it offers no physics library, no CAD/datasheet import, no plant connectivity and no monitoring.

### Cited Findings
- The user must write the driver script and declare metrics; hardware experiments require a "site" machine the customer installs next to the hardware; requires Linux/macOS, git remote, and a signed-in Claude Code or Codex. (CONFIRMED) — [GitHub onyx-agent](https://github.com/onyx-robotics/onyx-agent)
- No dedicated hardware-safety section; guardrails are policy filters on which experiments a site will accept. (CONFIRMED) — [GitHub onyx-agent](https://github.com/onyx-robotics/onyx-agent)
- The earlier model-training product is discontinued in public form (repo archived 2 August 2026). (CONFIRMED) — [GitHub onyx-engine](https://github.com/onyx-robotics/onyx-engine)
- No hardware list or vendor integrations are given; "works with anything your coding agent can use". (CONFIRMED) — [onyxresearch.ai](https://www.onyxresearch.ai/)
- Company does not build robots/hardware for sale. (CONFIRMED that the directory says this) — [RobotsInc listing](https://robotsinc.com/listings/onyx-robotics-ai-powered-tooling-for-robotics-controls-physics-simulation/)

### Inferences
- Weak points a competitor can use: (1) product direction changed within months of the pitch, so the "digital twin" is no longer the core product; (2) needs instrumented test benches and skilled controls engineers, so it does not serve a factory maintenance team; (3) black-box learned models need lots of excitation data per machine and say nothing about remaining life or cost; (4) no machine-vendor knowledge (datasheets, rated limits) built in; (5) tiny team, no public customers.
- Strong points to respect: real technical depth in learned dynamics and sim-to-real; open-source distribution with 100 GitHub stars in about four months; SOC 2; residency at The Engine and MassRobotics gives access to Boston hardware startups; rides the "autoresearch" agent trend.

### Gaps
- No explicit statement from the company on what it will not do, on accuracy limits, or on safety around agents commanding physical hardware.
