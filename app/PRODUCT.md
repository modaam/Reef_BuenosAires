# Product

Ayna: predictive maintenance for factory robots. Each robot runs next to a physics twin; the gap between what the robot does and what its twin expects is the health signal. Ayna finds the degrading part, says why, and gives the maker's procedure, parts, hours and cost.

## Platform

web

## Stack

React 19, Vite, plain CSS with design tokens (no Tailwind), Motion (`motion/react`) for state-change animation, react-three-fiber + MuJoCo for the 3D twin. Hash router. Light mode only.

## Users

- Plant maintenance engineers: decide what to fix, when, and how; read signals, findings and procedures.
- Line supervisors: need to know at a glance which robot needs attention and whether production is affected.
- Judges and prospects (current context): the MVP is shown in a startup competition; it must read as a professional product within seconds.

## Product Purpose

Tell people which robot needs attention, which part, why, and what to do next, before it fails. Value is efficiency (energy, heat, calibration drift) and repair-vs-replace decisions, not only downtime.

## Positioning

A professional industrial tool, at the craft level of the tools engineers already trust (Linear, Vercel dashboard, Samsara). Not a concept demo.

## Operating Context

Desk or large monitor in a plant office or beside the line, bright indoor light, laptop (1280–1440 px) and desktop widths. Also projected or screen-shared in demos.

## Capabilities and Constraints

Pages: Overview, Fleet, Robot (Summary, 3D twin, Signals, Health, Maintenance, Costs), Test Lab, Maintenance. Fleet of 4 ABB IRB 6700 and 4 UR10e on two lines. 28 demo scenarios inject faults. Data is simulated from makers' specs; no "simulated" labels on screen (owner's choice).

## Brand Commitments

- Name and mark: "ayna" lowercase wordmark with the a-y-n-a block mark. Brand blue #1f78d1.
- Light mode only; no dark mode (owner, 2026-12-12).
- Look like a professional tool, the category standard played straight, not "AI-generated" (owner, 2026-12-12).
- The 3D twin with the flagged part and smooth camera moves is the signature moment.

## Evidence on Hand

Makers' datasheets and manuals for both robots, a 38 s partner concept video, README screenshots.

## Product Principles

1. Problem first: the most urgent robot, part, cause and action lead every screen they appear on.
2. One word, one colour per state, everywhere.
3. Codes always come with their meaning.
4. Motion shows a change of state; nothing loops for decoration.

## Accessibility & Inclusion

WCAG AA contrast for all text; 12 px minimum text, 13 px for data; status never by colour alone (label or icon too); full keyboard use with visible focus; honours reduced motion.
