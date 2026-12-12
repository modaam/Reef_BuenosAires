---
version: 1
slug: "src-ui-pages-overview-overviewpage-tsx"
primary_target: "src/ui/pages/overview/OverviewPage.tsx"
related_targets: ["src/ui/shell/AppShell.tsx","src/ui/pages/fleet/FleetPage.tsx","src/ui/pages/robot/RobotPage.tsx","src/ui/pages/maintenance/MaintenancePage.tsx"]
---

Scope: the whole Ayna app shell and its Operate surfaces (Overview, Fleet, Robot, Maintenance). Test Lab takes the new style only, no structural or UX change. Mode: Operate. Light mode only.

Audience and job: maintenance engineers and supervisors; know which robot needs attention, which part, why, and what to do. Constraint: competition demo, must read as a professional product in seconds.

## Direction contract

THESIS: A calm instrument that leads with the problem. Refuses the category default of a wall of same-size cards, decorative 3D everywhere and blinking alerts; the urgent robot, part and action come first, everything healthy recedes.

OWN-WORLD: Neutral cool-grey shell (#f3f4f6) with one white content panel inset 8 px, 12 px radius, hairline borders, no card shadows. Ink #171b22. Brand blue #1f78d1 only for actions, links and selection, plus the twin as graphics (3D ghost, dashed chart line); twin values as text are never blue. A real status scale: green ok, amber watch, orange degrading, red stop/critical, each with ink, tint and line. Geist for all UI text, Geist Mono only for codes and IDs, tabular figures for numbers. Pill badges for status only; 8 px controls.

STORY: The visitor sees whether the plant is fine; if not, which robot and part, the cause in one sentence, and the next action; one click opens the 3D twin flying to the flagged part.

FIRST VIEWPORT: Overview, one screen, no scroll (owner, 2026-12-12: "we have the 8 cards and then the data next to it, and maybe 2 smaller cards bellow it to fit inside a page with no scroll"). Left-aligned status headline with the plant subline; the eight robot cards (4 x 2, live 3D picture each, flagged part ringed, problem robots framed in their status colour); beside them Diagnose (most urgent robot: part, cause, action, code, Open diagnosis as the primary button; or the plant data sheet) over Predict (gearbox life, rows that fit); below, two smaller cards: Plant (four figures) and Plant power.

FORM: category standard played straight; seed: none (pinned) "make it like what other professional tools and apps are looking", "keep the light mode on, no dark mode needed"; first surface pinned by the confirmed answers "neutral white/grey shell (not light blue)", "big 3D render only for robots with a problem on Overview", "demo controls in one Demo menu".

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
