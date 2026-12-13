---
name: Ayna
description: "Predictive maintenance for factory robots: a calm, light, professional instrument that leads with the problem."
colors:
  shell: "#f3f4f6"
  page: "#ffffff"
  panel: "#ffffff"
  paper: "#f7f8fa"
  paper-2: "#eff1f4"
  paper-3: "#e5e8ec"
  rule: "#e3e6ea"
  rule-soft: "#eceef1"
  rule-strong: "#d0d5dc"
  grey: "#b8bfc9"
  bar: "#9aa3b0"
  ink: "#171b22"
  ink-2: "#4b5361"
  ink-3: "#667080"
  ink-inv: "#ffffff"
  brand-blue: "#1f78d1"
  accent: "#1b6ec2"
  accent-hover: "#175fa8"
  blue-ink: "#1a66b5"
  blue-pale: "#e8f1fb"
  blue-line: "rgba(31, 120, 209, 0.32)"
  ok: "#1e9e57"
  ok-ink: "#13723f"
  ok-fill: "#e9f6ee"
  ok-line: "#bfe3cc"
  watch: "#e09a1a"
  watch-ink: "#8a5a06"
  watch-fill: "#fdf4e1"
  watch-line: "#f2d9a6"
  alert: "#e5600f"
  alert-ink: "#b03d0a"
  alert-fill: "#fdede3"
  alert-line: "#f6c9ae"
  stop: "#d92d2d"
  stop-ink: "#b42323"
  stop-fill: "#fdecec"
  stop-line: "#f4c4c4"
typography:
  headline:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "22px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.015em"
  section:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  card-title:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.005em"
  body:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "0em"
    fontFeature: "'tnum' 1"
  control:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "0em"
  data:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "0em"
    fontFeature: "'tnum' 1"
  button:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "0em"
  label:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "0em"
  caption:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.35
    letterSpacing: "0em"
  figure:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "22px"
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: "-0.02em"
    fontFeature: "'tnum' 1"
  figure-large:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "28px"
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: "-0.02em"
    fontFeature: "'tnum' 1"
  code:
    fontFamily: "Geist Mono Variable, ui-monospace, SF Mono, Menlo, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0em"
    fontFeature: "normal"
rounded:
  r1: "6px"
  r2: "8px"
  r3: "12px"
  pill: "999px"
spacing:
  s1: "4px"
  s2: "8px"
  s3: "12px"
  s4: "16px"
  s5: "20px"
  s6: "24px"
  s8: "32px"
  s10: "40px"
  s12: "48px"
  shell-gap: "8px"
  gap: "16px"
  pad-x: "20px"
  page-pad: "32px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.ink-inv}"
    typography: "{typography.button}"
    rounded: "{rounded.r2}"
    padding: "0 14px"
    height: "32px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
  button-secondary:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.r2}"
    padding: "0 14px"
    height: "32px"
  button-secondary-hover:
    backgroundColor: "{colors.paper}"
  button-ghost:
    textColor: "{colors.ink-2}"
    typography: "{typography.button}"
    rounded: "{rounded.r2}"
    padding: "0 14px"
    height: "32px"
  button-ghost-hover:
    backgroundColor: "{colors.paper-2}"
    textColor: "{colors.ink}"
  button-danger:
    backgroundColor: "{colors.stop}"
    textColor: "{colors.ink-inv}"
    typography: "{typography.button}"
    rounded: "{rounded.r2}"
    padding: "0 14px"
    height: "32px"
  button-danger-hover:
    backgroundColor: "{colors.stop-ink}"
  button-small:
    typography: "{typography.label}"
    rounded: "{rounded.r2}"
    padding: "0 10px"
    height: "28px"
  icon-button:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.r2}"
    size: "32px"
  link:
    textColor: "{colors.blue-ink}"
    typography: "{typography.button}"
  status-badge-ok:
    backgroundColor: "{colors.ok-fill}"
    textColor: "{colors.ok-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 8px"
    height: "22px"
  status-badge-watch:
    backgroundColor: "{colors.watch-fill}"
    textColor: "{colors.watch-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 8px"
    height: "22px"
  status-badge-alert:
    backgroundColor: "{colors.alert-fill}"
    textColor: "{colors.alert-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 8px"
    height: "22px"
  status-badge-stop:
    backgroundColor: "{colors.stop-fill}"
    textColor: "{colors.stop-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 8px"
    height: "22px"
  status-badge-service:
    backgroundColor: "{colors.blue-pale}"
    textColor: "{colors.blue-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 8px"
    height: "22px"
  status-badge-off:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-2}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 8px"
    height: "22px"
  severity-tag-failed:
    backgroundColor: "{colors.stop}"
    textColor: "{colors.ink-inv}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 8px"
    height: "22px"
  count-pill:
    backgroundColor: "{colors.page}"
    textColor: "{colors.ink-2}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 6px"
    height: "18px"
  code-id:
    backgroundColor: "{colors.paper-2}"
    textColor: "{colors.ink}"
    typography: "{typography.code}"
    rounded: "{rounded.r1}"
    padding: "0 6px"
    height: "22px"
  card:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.r3}"
    padding: "16px 20px 20px"
  table-head:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-2}"
    typography: "{typography.label}"
    height: "36px"
  table-row:
    textColor: "{colors.ink}"
    typography: "{typography.data}"
    height: "40px"
  table-row-selected:
    backgroundColor: "{colors.blue-pale}"
  segmented-track:
    backgroundColor: "{colors.paper-2}"
    rounded: "{rounded.r2}"
    padding: "2px"
  segmented-option:
    textColor: "{colors.ink-2}"
    typography: "{typography.button}"
    rounded: "{rounded.r1}"
    padding: "0 10px"
    height: "26px"
  segmented-option-on:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
  nav-item:
    textColor: "{colors.ink-2}"
    typography: "{typography.control}"
    rounded: "{rounded.r2}"
    padding: "0 8px"
    height: "32px"
  nav-item-active:
    backgroundColor: "{colors.paper-3}"
    textColor: "{colors.ink}"
  tab:
    textColor: "{colors.ink-2}"
    typography: "{typography.control}"
    height: "40px"
  tab-active:
    textColor: "{colors.ink}"
  select:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    typography: "{typography.data}"
    rounded: "{rounded.r2}"
    padding: "0 28px 0 10px"
    height: "32px"
  popover:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.r2}"
    padding: "6px"
  popover-item:
    textColor: "{colors.ink}"
    typography: "{typography.data}"
    rounded: "{rounded.r1}"
    padding: "0 8px"
    height: "32px"
  drawer:
    backgroundColor: "{colors.panel}"
    width: "400px"
  toast:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.r3}"
    padding: "10px 8px 10px 12px"
    width: "360px"
  tooltip:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ink-inv}"
    typography: "{typography.label}"
    rounded: "{rounded.r1}"
    padding: "0 8px"
    height: "28px"
---

# Design System: Ayna

## Overview

**Creative North Star: "The Calm Instrument"**

Ayna is a light, neutral professional tool in the register of the dashboards engineers already trust. It plays the category standard straight: a cool grey shell, one white content panel, hairline borders, Geist throughout, and one brand blue that only ever means "act here". Nothing on screen competes for attention until something is wrong; when it is, the urgent robot, the part, the cause and the next action come first, and everything healthy recedes into plain ink.

Density is that of a working instrument, not a marketing page: 13 px data rows, 14 px body, 22 px page titles, 4 px spacing grid, compact tiles. Colour is reserved for state. A real four-step status scale (ok, watch, alert, stop) gives every state one word and one hue, each with its own ink, fill and line so that tinted surfaces stay legible. Light mode only, by the owner's decision; there is no dark theme and none should be added.

Motion is functional: it shows that something changed (a drawer opened, a list re-sorted, a tile turned bad, the camera flew to a flagged part) and then stops. The 3D twin with its ringed part and smooth camera moves is the one place where the product is allowed to be cinematic.

**Key Characteristics:**
- Grey shell, one white panel inset 8 px with a 12 px radius and a hairline border.
- Brand blue for actions, links, selection, focus and the twin's graphics only; never for status, and never for twin values set as text.
- Four-step status scale with ink, fill and line per step; status always carries a word.
- Geist for all UI text with tabular figures; Geist Mono only for real codes and IDs.
- Fixed type scale with a 12 px floor; hierarchy at the small end from weight and ink.
- Cards flat with a border; only floating layers cast shadows.
- Motion marks change of state; no decorative loops; keyboard-triggered changes are instant.

## Colors

A cool neutral grey ramp carries the whole interface; one restrained blue marks interaction, and a four-hue status scale is spent only on what is out of band.

### Primary
- **Action Blue** (#1b6ec2, `accent`): fill of the primary button, the switch when on, the range track, the active tab underline, the Ask send button. The deeper tone of the brand blue so white text passes AA (5.2:1). Hover deepens to **Pressed Blue** (#175fa8, `accent-hover`, 6.5:1).
- **Brand Blue** (#1f78d1, `brand-blue`): the focus ring, the twin series in charts (always a dashed line, 4 px dash and 3 px gap, with a dashed legend swatch to match), the 3D twin ghost and its legend swatch, the loading bar, info dots. A mark colour; it is not used for running text (4.5:1 on white is the edge).
- **Link Blue** (#1a66b5, `blue-ink`): links, link buttons, selected text, Ask suggestions (5.8:1 on white, 5.1:1 on its pale fill). Twin and baseline values printed as text (the second number beside a measured one in tables, chart end labels, live readouts, threshold keys) are never blue: they take Ink 3, or Ink 2 where they sit on a tint, so a number never reads as a link.
- **Selection Wash** (#e8f1fb, `blue-pale`) with **Selection Line** (`blue-line`, brand blue at 32%): selected table rows, toggled toolbar options, the input focus halo, the In maintenance badge.

### Status scale
Each step has four roles. The **solid** is for marks only (dots, health bars, rings in the 3D view, tile borders on hover, joint cells). The **ink** is for text and passes AA on white and on its own fill. The **fill** tints badges and robot headers. The **line** is the border of a badge or of a card in trouble.

- **Running Green** (`ok` #1e9e57 / `ok-ink` #13723f / `ok-fill` / `ok-line`): healthy, running, done. Ink 6.0:1 on white, 5.4:1 on its fill.
- **Watch Amber** (`watch` #e09a1a / `watch-ink` #8a5a06 / `watch-fill` / `watch-line`): early sign, reduced speed, health 60 to 85 %. Ink 5.9:1 on white, 5.4:1 on fill.
- **Degrading Orange** (`alert` #e5600f / `alert-ink` #b03d0a / `alert-fill` / `alert-line`): degrading finding, the flagged part, health 25 to 60 %, a running scenario's level. Ink 6.0:1 on white, 5.2:1 on fill.
- **Stop Red** (`stop` #d92d2d / `stop-ink` #b42323 / `stop-fill` / `stop-line`): stopped or faulted robot, critical or failed part, health under 25 %, the danger button. Ink 6.6:1 on white, 5.7:1 on fill; white on the solid is 4.8:1, which is why the solid can carry the Failed tag and the danger button.

The solids of ok (3.5:1), watch (2.4:1) and alert (3.5:1) are below text contrast on white: they never set text, and every mark they colour sits beside a word.

### Neutral
- **Shell Grey** (#f3f4f6, `shell`): the sidebar and the 8 px frame around the content panel. The direction contract named #f5f6f8; the build settled one step deeper and the build is canonical.
- **Panel White** (#ffffff, `page` and `panel`): the content panel, cards, menus, drawers, toasts. Also `ink-inv` for text on accent, danger and solid-red fills.
- **Paper** (#f7f8fa, `paper`): table header rows, hovered rows, wells, the 3D picture well, start-up error block.
- **Paper 2** (#eff1f4, `paper-2`): hover on ghost and quiet controls, the segmented track, the code ID cell, count pills in tabs.
- **Paper 3** (#e5e8ec, `paper-3`): the active sidebar item, empty part of range and loading tracks.
- **Hairline** (#e3e6ea, `rule`): every card, panel and table border. **Soft hairline** (#eceef1, `rule-soft`) divides rows inside a card. **Strong hairline** (#d0d5dc, `rule-strong`) outlines secondary buttons, icon buttons, inputs, selects and keycaps, and is the scrollbar thumb.
- **Mark Grey** (#b8bfc9, `grey`): neutral bars, disabled and Off marks, breadcrumb separators, hovered control borders.
- **Bar Grey** (#9aa3b0, `bar`): the fill of a healthy health bar and of healthy joint-strip cells. Healthy is neutral, so only an out-of-band bar takes a status colour.
- **Ink** (#171b22, `ink`): primary text, titles, values (17.3:1).
- **Ink 2** (#4b5361, `ink-2`): secondary text, labels, table headers, inactive nav and tabs (7.8:1 on white, 6.9:1 on paper-2).
- **Ink 3** (#667080, `ink-3`): tertiary text only: IDs beside names, units, meta and timestamps (5.0:1 on white, 4.7:1 on paper, 4.55:1 on shell).

### Named Rules
**The Blue Means Act Rule.** Blue is interaction only: primary actions, links, selection, focus, and the twin. It never marks a status; a robot in service reads blue because service is the team acting on it, not a health state. The twin is blue only as a graphic (the 3D ghost, a dashed chart line); its values as text stay in ink 3, because blue text means "click me".

**The One Word, One Colour Rule.** Each state has one word and one hue everywhere it appears: green ok, amber watch, orange alert, red stop. Status is never shown by colour alone; a word or icon always sits beside the hue.

**The Healthy Recedes Rule.** Healthy values render in plain ink and zero counts stay grey; colour is spent only on what is out of band. Ink 3 never sits on paper-2 or darker, and never on a status tint (use ink 2 there).

## Typography

**Body Font:** Geist Variable (with ui-sans-serif, system-ui, -apple-system, Segoe UI)
**Code Font:** Geist Mono Variable (with ui-monospace, SF Mono, Menlo)

**Character:** One neutral grotesque does every job, from 22 px titles to 12 px labels, set with tabular figures so live numbers do not jitter. The mono face is a signal, not a style: when it appears, the reader is looking at a code from the robot's controller.

### Hierarchy
- **Headline** (600, 22 px, 1.2, -0.02em): page titles and the Overview status headline ("2 robots need attention"), robot and finding detail titles.
- **Title** (600, 18 px, 1.3, -0.015em): the lead panel's part name, the Demo clock.
- **Section** (600, 16 px, 1.3, -0.01em): section titles inside a page, drawer titles.
- **Card title** (600, 14 px, -0.005em): the title in a card header, robot tile names, scenario group titles.
- **Body** (400, 14 px, 1.45): running text, page sublines, fact values, Ask answers.
- **Control** (500, 14 px, 1): sidebar items, breadcrumbs, underline tabs.
- **Data and button** (13 px; 400 for data, 500 for buttons): table rows, secondary lines, popover items, toasts, buttons, selects.
- **Label** (500, 12 px, 1.2): field labels, table headers, badges, count pills, tooltips. Sentence case, secondary ink, no tracking.
- **Caption** (400, 12 px, 1.35): figure subtitles, meta, timestamps, units in tertiary ink.
- **Figure** (500, 22 px, 1.1, -0.02em; large 28 px; small 16 px): key numbers, with the unit after it in 13 px regular tertiary ink.
- **Code** (Geist Mono 400, 12 px): controller codes and error text only.

The scale is fixed: 12, 13, 14, 16, 18, 22, 28 px. Headings use `text-wrap: balance`, paragraphs `pretty`.

### Named Rules
**The Twelve Pixel Floor Rule.** Nothing is set below 12 px and data is 13 px. Label-sized and extra-small text are the same size on purpose; at the small end, hierarchy comes from weight (400/500/600) and ink (ink, ink 2, ink 3), never from a smaller size.

**The Codes Speak Mono Rule.** Geist Mono appears only on real codes and IDs from the machine. Numbers, units and robot IDs like "A1" stay in Geist with tabular figures.

**The Sentence Case Label Rule.** Labels are sentence case, medium weight, secondary ink, untracked. Never uppercase, never letter-spaced, never a small label floating above a heading as a kicker.

## Layout

The app fills the viewport and never scrolls as a whole. A 232 px sidebar (collapsible to a 56 px icon rail with tooltips) sits on the grey shell; to its right one white panel is inset 8 px from the top, right and bottom edges. Inside the panel a 52 px top bar carries the breadcrumb trail on the left and the findings bell, Ask AI and Demo controls on the right; the page scrolls beneath it.

Pages pad 32 px horizontally (24 px at 1360 px and below), 28 px at the top and 48 px at the bottom. The page header is the title with one line of context beneath, actions bottom-aligned on the right, and 24 px before the content. Sections are 32 px apart with their title 12 px above their content; cards in a stack or grid sit 16 px apart (robot tiles 12 px). Card padding is 16 px top, 20 px sides and bottom; table cells pad 12 to 16 px at the outer edge. Everything lands on a 4 px grid.

Grids respond by column count, not by scaling. The Overview fits one screen (owner, 2026-12-12): the headline, then the eight robot cards (4 x 2, plant order, each with its live 3D picture) with Diagnose and Predict beside them, then two smaller cards (Plant, Plant power); rows take their content's height so nothing can overlap; the robot pictures are sized from the window height (clamp(88px, 50dvh - 266px, 230px)) so the page fits laptop and desktop screens from 1280 x 720 up, and anything shorter or narrower scrolls; Predict shows only the rows that fit. The layout follows the page's own width (container queries, so the sidebar's state counts): under 940 px of page width Diagnose and Predict move under the robots, side by side; under 620 px the robots run two per row and every card is full width. Fleet cards run three across, four from 1400 px. The primary target is a 1280 to 1440 px laptop or a desktop monitor.

### Named Rules
**The One Panel Rule.** The app is a grey shell holding one white panel. Pages never add a second frame, a page background colour or a hero band; structure inside the panel comes from hairlines, spacing and cards.

**The Worst First Rule.** Wherever robots or findings are listed, the worst sort first and the healthy follow; a re-sort slides items into place rather than jumping.

## Elevation & Depth

The system is flat at rest. Cards, tiles, tables and wells sit on the panel with a 1 px hairline and no shadow; depth inside the page is tonal (paper fills, tinted headers). Shadows exist only for layers that float above the page, plus a 1 px contact shadow that makes buttons and the selected segmented key read as pressable. Chrome that floats over the 3D canvas (trail, toolbar, caption) sits on solid white with a hairline instead of a shadow, for contrast against the render.

### Shadow Vocabulary
- **Contact** (`box-shadow: 0 1px 2px rgba(16, 24, 40, 0.12)` on primary, `0 1px 2px rgba(16, 24, 40, 0.05)` on secondary): buttons only.
- **Raised key** (`box-shadow: 0 0 0 1px rgba(16, 24, 40, 0.06), 0 1px 2px rgba(16, 24, 40, 0.1)`): the selected option of a segmented control.
- **Pop** (`box-shadow: 0 0 0 1px rgba(16, 24, 40, 0.06), 0 4px 8px -2px rgba(16, 24, 40, 0.08), 0 16px 32px -8px rgba(16, 24, 40, 0.14)`): popovers (menus, findings, Demo, shortcuts) and toasts.
- **Drawer** (`box-shadow: 0 0 0 1px rgba(16, 24, 40, 0.06), 0 24px 48px -12px rgba(16, 24, 40, 0.2)`): side drawers (Scenarios, Ask AI).
- **Focus ring** (`box-shadow: 0 0 0 2px #ffffff, 0 0 0 4px #1f78d1`): every keyboard-focused element; it follows the element's own corners. Table rows use a 2 px inset blue outline instead.

### Named Rules
**The Flat At Rest Rule.** Anything that lives in the page is flat: border only, no shadow. Only what floats above the page (popovers, toasts, drawers) casts a shadow.

**The Border Carries Severity Rule.** A card or tile in trouble takes its status line colour on the whole border, and a robot header takes its status fill; severity is never a coloured stripe down one side.

## Shapes

Corners follow one rule by role. Pills (999 px) are for status and counts: status badges, severity tags, nav and tab count pills, the neutral step-kind tag, the switch track. Small controls inside other controls take 6 px: segmented options, the code chip, popover items, breadcrumbs, keycaps, tooltips. Buttons, inputs, selects, popovers, wells and the sidebar items take 8 px. Cards, panels, the shell panel and toasts take 12 px. Micro marks (joint cells, legend swatches, bar ends) use 1 to 3 px, and dots are circles (7 px, 6 px inside a badge).

Borders are always 1 px hairlines in the neutral or status line colours. Bars are 3 to 4 px tall, fully rounded, and fill by `scaleX` from the left.

### Named Rules
**The Pill Means Status Rule.** A pill is a status or a count. Buttons and inputs are never pills, and a status is never shown in a square-cornered box.

## Components

### Buttons
- **Shape:** gently rounded (8 px), 32 px tall (small 28 px, large 36 px), 14 px side padding, 13 px medium label, optional 16 px line icon at 6 px gap.
- **Primary:** Action Blue fill, white label, contact shadow. One primary per region: on the Overview only Diagnose's "Open diagnosis" (for the most urgent robot) is primary; the next robots are quiet rows.
- **Secondary:** white with a strong hairline, ink label; hover fills paper and darkens the border to mark grey.
- **Ghost / Quiet:** no fill, ink 2 label; ghost hovers to paper-2 and ink, quiet only darkens its text.
- **Danger:** Stop Red fill with white; hover deepens to stop ink.
- **Icon button:** 32 px square with a strong hairline (small: 28 px, borderless).
- **Link button:** Link Blue text, underline appears on hover only.
- **States:** hover changes colour in 120 ms and only on devices with a fine pointer; press scales to 0.97 in 160 ms; disabled drops to 45 % opacity; focus shows the ring.

### Badges and status vocabulary
- **Status badge (ModeBadge):** the robot's machine state. A 22 px pill with a 6 px dot, the status fill, line and ink: Running (ok), Reduced (watch), Stopped (stop, a protective stop), Fault (stop), Service (blue, in maintenance), Off and Idle (neutral grey with a hollow dot).
- **Severity tag (StageBadge):** a finding's severity. The same 22 px pill without a dot: Watch (amber), Degrading (orange), Critical (red tint), Failed (solid red with white text, the only solid badge in use).
- The two vocabularies never mix: the dot means "this is the machine", no dot means "this is a finding about a part". A robot can be Running with a Degrading finding; in a robot's header both badges sit side by side, but a list row (the Overview's Diagnose card) carries one pill, the severity, and names the machine state in words.
- **Match with the twin:** shown beside a finding as a percentage until the part fails; a Failed finding shows no match anywhere (lead panel, finding rows, inspector, maintenance detail, evidence), because a failed part's match means nothing. Finding rows never repeat the badge's word on the right.
- **Health:** 85 % and above is ok ("Healthy", "As new" from 97 %), 60 to 85 % watch ("Wearing"), 25 to 60 % alert ("Worn"), below 25 % stop ("Failing").
- **Work order:** Scheduled and In progress in blue, Done in green, Cancelled in grey.
- **Count pill:** 18 px pill, white with a strong hairline and ink 2; toned by the worst state it counts.

### Maker code (Code)
- A 22 px, 6 px-cornered chip in two cells: the code in Geist Mono on paper-2, then its meaning in ink 2 on white. A code is never shown without its meaning beside it (or, where space forbids, in its tooltip).

### Cards / Containers
- **Corner Style:** 12 px.
- **Background:** white on the white panel, separated by a hairline.
- **Shadow Strategy:** none (see Elevation).
- **Border:** hairline; a card in trouble takes its status line colour (and hovers to the status solid on tiles).
- **Internal Padding:** 16 px top, 20 px sides and bottom; flush cards (tables, lists) pad only the header.
- **Header:** card title (14 px semibold) on the left, quiet meta (12 px ink 3) or a link on the right, 12 px above the content.
- **Robot tile:** header with name, ID, mode badge, model and line; a problem robot's header takes its status fill. Body rows of 12 px label, 4 px bar and 13 px medium value.
- **Diagnose card (Overview):** the most urgent robot as a fact list (Robot, Part, Cause, Action, Code) in 64 px label / value columns, its severity pill and the primary "Open diagnosis" in the header, the card border and header tint in its status colour; the next two robots below as quiet rows (name, part, pill, chevron). With a finding, the severity tag is the pill and the machine state is a plain word after the robot's name (in the status ink when stopped, faulted or reduced); with no finding (a stop with no damaged part), the machine-state badge is the pill. With nothing open: a data sheet (robots matching their twin, open findings, readings over a limit).
- **Overview robot card:** live 3D picture (the flagged part ringed), then name, state badge, line and program, and a slim health bar; a problem robot gets a status frame and a tinted name block, and its ring pulses twice once when it first turns bad.

### Tables
- 13 px rows, 40 px tall (Fleet 44 px), soft hairline dividers, numbers right-aligned in tabular figures.
- Header row: 32 to 36 px, 12 px medium ink 2 on paper, hairline below; Fleet's header is sticky and sortable (the sort arrow appears on hover, stays on the sorted column).
- Hover and keyboard focus within a row fill paper; a selected row fills Selection Wash. Whole rows are the click target.
- Outer cells pad 16 px; inner cells 8 to 12 px.

### Segmented control
- A paper-2 track with 2 px padding and 8 px corners; options 26 px (small 22 px), 13 px medium ink 2. The selected option is a raised white key in ink. Counts sit inside the option in regular ink 2, or alert ink when they count problems. Used for filters, Cards / Table, and the 3D view modes.

### Count strip as filter (Maintenance)
- A strip of count cells (one per severity: Watch, Degrading, Critical, Failed) is also the list's filter, so the counts are shown once. Each cell is a button with `aria-pressed`; a cell with no findings is disabled. The picked cell takes the Selection Wash with its label in Link Blue (its hint steps up to ink 2); picking it again shows all, and a small "Show all" link button sits at the right under the strip while a filter is on. No second segmented severity control repeats the counts.
- Empty cells in a table say what is missing in ink 3 ("Not planned" for a finding with no work order), never a blank.

### Inputs / Fields
- **Select:** 32 px, 8 px corners, strong hairline, a drawn chevron; hover darkens the border to mark grey.
- **Ask input:** 40 px, 8 px corners, strong hairline; focus turns the border brand blue with a 3 px Selection Wash halo; a 30 px Action Blue send button inside.
- **Switch:** 30 by 18 px pill, strong hairline grey off, Action Blue on; the thumb slides 12 px in 180 ms.
- **Range:** 4 px track filled in Action Blue to the value, 16 px white thumb with a hairline.

### Navigation
- **Sidebar:** brand lockup (a-y-n-a block mark plus lowercase "ayna" in Geist semibold) at the top; 32 px items with a 16 px line icon and a 14 px medium label in ink 2. Hover takes a 5 % ink wash; the active page fills paper-3 in ink. Count pills sit at the right edge, toned by severity. Shortcuts and Collapse sit at the foot.
- **Rail:** collapsed to 56 px, labels hide, count pills move to the icon's corner, and an ink tooltip with the page name and its keys appears after 300 ms of hover or at once on keyboard focus.
- **Breadcrumbs:** in the top bar, plant first; 14 px medium, links in ink 2 with a paper-2 hover, the current item in ink, grey slashes between.
- **Underline tabs:** 40 px, 14 px medium, ink 2 to ink when active; a 2 px Action Blue underline slides between tabs; count pills toned by severity.

### Popovers, drawers, toasts
- **Popover:** white, 8 px corners, 6 px padding, Pop shadow; 32 px items with 6 px corners that fill paper-2 on hover or focus. Grows from its trigger's corner. Escape or a click outside closes it; arrow keys move between items.
- **Drawer:** 400 px over the right side of the panel, under the top bar; white with a left hairline and the Drawer shadow; header with a 16 px title, a 13 px subline and a small close button.
- **Toast:** 360 px, 12 px corners, Pop shadow; severity tag and title on the first line, a 12 px detail and an "Open" link on the second. Stacks in a page corner with no page buttons under it (bottom right by default), never over a drawer; its timer pauses while hovered or while the tab is hidden.

### 3D twin (signature)
- The robot renders in neutral studio white on a pale floor; the flagged part is ringed in its status solid with a small label tag, and the base takes a matching floor ring. Chrome over the canvas (trail, view-mode segmented control, labels toggle, caption) sits on solid white with hairlines.
- Opened on a finding, the camera starts wide on the whole robot, settles for 0.4 s, then flies 0.9 s on the ease-in-out curve to the part (the first time per robot per session; later opens fly at once). Joint and part selections glide in 0.7 to 1.1 s on a slight arc. Any pointer input cancels a glide; a key completes it at once.

### Motion
- **Curves:** ease-out `cubic-bezier(0.23, 1, 0.32, 1)` for things entering and for state changes; ease-in-out `cubic-bezier(0.77, 0, 0.175, 1)` for things moving on screen (tab underline, re-sorting lists, the camera); the drawer curve `cubic-bezier(0.32, 0.72, 0, 1)` for sheets.
- **Durations:** 120 ms for colour and hover, 160 ms for press, 180 ms for small state changes, 240 ms for bars and toasts, 320 ms for the drawer in (200 ms out). Exits are faster than entrances.
- **What animates:** page and tab changes cross-fade on opacity only (140/120 ms, 160/120 ms); popovers scale from 0.97 with a fade (160 ms in, 120 ms out); drawers slide; toasts slide in from their side (240 ms) and out (180 ms); lists that re-sort slide items into place (200 to 280 ms); health and level bars grow by `scaleX` (240 ms); a robot tile that first turns bad pulses its ring twice (620 ms each) and then holds a steady border, once per robot per session.
- **What never animates:** live data (numbers change, the live dot stays still), width, height or layout properties, anything opened by a keyboard shortcut, and anything for decoration. The only loops are the start-up loading bar and the spinner on a step in progress, both shown only while work is happening.
- **Reduced motion:** CSS clamps every animation and transition to 1 ms; Motion components drop scale and slide and only fade; drawers fade instead of sliding; re-sorts jump; every camera move becomes a cut.

### Named Rules
**The Motion Means Change Rule.** Motion shows a change of state and then stops. Nothing loops for decoration; a loop is only allowed while something is genuinely loading or in progress.

**The Keyboard Is Instant Rule.** Anything opened or navigated with the keyboard appears at once: popovers, drawers, tab changes, page switches and the camera skip their animation.

## Do's and Don'ts

### Do:
- **Do** keep the grey shell with one white panel inset 8 px, 12 px corners and a hairline; put everything else inside it.
- **Do** use Action Blue (#1b6ec2) only for the one primary action in a region, and Link Blue (#1a66b5) for links and selection.
- **Do** show every status with its word and the matching hue from the ok, watch, alert, stop scale, using the ink for text, the fill for tints and the line for borders.
- **Do** keep healthy values in plain ink and zero counts in grey, so colour only appears where something is wrong.
- **Do** set numbers in Geist with tabular figures, right-aligned in tables, units in 13 px tertiary ink after the value.
- **Do** show a controller code in the Code chip with its meaning beside it.
- **Do** use the machine-state badge (with dot) for the robot and the severity tag (no dot) for the finding, side by side when both apply.
- **Do** give floating layers (popovers, toasts, drawers) the Pop or Drawer shadow and keep everything in the page border-only.
- **Do** animate only on a change of state, with the ease-out or ease-in-out curves at 120 to 320 ms, and honour reduced motion.

### Don't:
- **Don't** add a dark mode or dark surfaces; the system is light mode only.
- **Don't** use blue, or any status hue, as decoration or as a section accent.
- **Don't** put eyebrows or kickers (small uppercase or tracked labels) above titles; labels are sentence case, 12 px, untracked.
- **Don't** mark severity with a coloured side stripe; use the full border in the status line colour or a tinted header.
- **Don't** give cards, tiles or tables a shadow.
- **Don't** set any text below 12 px, or use the ok, watch or alert solids as text colours.
- **Don't** use Geist Mono for anything but real machine codes and error text.
- **Don't** loop, blink or pulse anything for decoration, and don't animate what the keyboard opened.
- **Don't** use em dashes in interface copy; use a middle dot (·) between facts and a colon or full stop elsewhere.
- **Don't** use pills for buttons or inputs, or square boxes for status.
