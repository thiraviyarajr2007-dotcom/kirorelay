---
name: "KiroRelay Slate"
description: "Crisp, instrument-grade light-mode developer operations design system with Inter, JetBrains Mono, hairline grids, and a single vivid indigo-violet accent."
---

## Overview

KiroRelay Slate is a calm, precise, instrument-panel design system built for software developers, DevOps engineers, and AI-assisted teams working inside Kiro IDE or a standalone browser workspace. Inspired by the clarity of modern developer tools, it prioritizes rapid technical inspection, unambiguous status hierarchy, and zero decorative noise.

The aesthetic pairs cool alabaster and crisp white surfaces with 1px hairline borders, tabular numerals, and a single vivid indigo accent (`#5A5CE3`) reserved for active navigation, primary actions, and correlated identifiers. Semantic status colors communicate deployment health, incident severity, and verification outcomes alongside explicit text and Material Symbols Outlined icons.

## Colors

The palette uses Slate light-mode tokens anchored by a vivid indigo primary (`#5A5CE3`) for focus and primary actions, deep charcoal ink (`#1E2229`) for high-legibility code and metadata, and restrained neutral surfaces (`#FAFBFD`, `#FFFFFF`, `#F4F5F8`) separated by crisp 1px hairlines (`#DEE1E6`).

- **Primary (`#5A5CE3`):** Active navigation states, primary recovery actions, selected commit/row indicators, and links.
- **Surfaces (`#FAFBFD` / `#FFFFFF` / `#F4F5F8`):** Subtle tonal separation between the application canvas, elevated cards, and inset code/log panels.
- **Semantic Statuses:** Success (`#217B44`), Warning (`#AB6C00`), and Danger (`#BE423F`) are used strictly for operational state—never decoratively—and always paired with text labels and icons.

```yaml
colors:
  primary: "#5A5CE3"
  on-primary: "#FFFFFF"
  primary-soft: "#EFF1FF"
  on-primary-soft: "#1303A7"
  secondary: "#2D3137"
  on-secondary: "#FFFFFF"
  tertiary: "#C2773B"
  on-tertiary: "#222222"
  background: "#FAFBFD"
  on-background: "#1E2229"
  surface: "#FFFFFF"
  on-surface: "#1E2229"
  surface-2: "#F4F5F8"
  on-surface-2: "#1E2229"
  ink: "#1E2229"
  ink-2: "#62666D"
  line: "#DEE1E6"
  inverse: "#22262D"
  on-inverse: "#FFFFFF"
  success: "#217B44"
  on-success: "#FFFFFF"
  success-soft: "#ECF7F0"
  on-success-soft: "#14532D"
  warning: "#AB6C00"
  on-warning: "#0D0D0D"
  warning-soft: "#FEF6E6"
  on-warning-soft: "#714500"
  danger: "#BE423F"
  on-danger: "#FFFFFF"
  danger-soft: "#FDF0F0"
  on-danger-soft: "#7F1D1D"
```

## Typography

KiroRelay uses **Inter** for UI structure, headings, and prose, paired with **JetBrains Mono** for Git SHAs, branch names, deployment IDs, build logs, commands, timestamps, and code diffs. All numeric metrics, timestamps, and table columns use `tabular-nums` for vertical alignment.

```yaml
typography:
  display-lg:
    fontFamily: "Inter"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 44px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.4px
  headline-md:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.2px
  headline-sm:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "JetBrains Mono"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

The application uses a desktop-first workspace shell with a persistent 64px icon-only left rail (`Sidebar Nav`) and a 56px top `App Bar`, framing a fluid main content canvas (`max-w-[1360px]`) on a strict 4px/8px spacing grid. Wide screens use asymmetric 2-column grids (e.g., 2fr/1fr for Incident Recovery evidence and actions, or split master-detail for GitHub Hub) that collapse cleanly to a single column on narrower IDE panels.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 24px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy is established through surface value stepping and crisp 1px hairline borders (`#DEE1E6`) rather than heavy drop shadows. The page canvas sits on `background` (`#FAFBFD`), primary cards sit on `surface` (`#FFFFFF`) with a 1px `line` border, and inset panels (code diffs, logs, property lists, stat wells) sit on `surface-2` (`#F4F5F8`). Translucent backdrops are avoided on nested cards to maintain sharp technical legibility.

## Shapes

Corners are crisp and restrained—structured like precision hardware rather than consumer soft cards. Buttons, inputs, and inner tiles use `6px` (`DEFAULT`) or `4px` (`sm`), cards and panels use `8px` (`md`), and status pills use `9999px` (`full`).

```yaml
rounded:
  sm: 4px
  DEFAULT: 6px
  md: 8px
  lg: 12px
  full: 9999px
```

## Motion & Micro-interaction

Interactions prioritize immediate developer feedback. Button presses and tab switches respond within `100ms` with subtle color or opacity transitions. Continuous decorative motion, pulsing dots without live state meaning, and layout-shifting hover scales are strictly avoided. All transitions honor `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 120ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Copy is calm, direct, and technical—written for engineers in the middle of debugging or shipping.

- **Tone:** Precise, factual, and free of marketing hype or spooky Halloween clichés.
- **Capitalisation:** Title Case for navigation items, card headers, and primary action buttons (`Investigate Incident`, `Run Authorized npm test`); sentence case for descriptions, hypotheses, and log summaries.
- **Terminology:** Distinguish *Hypothesis* from *Verified Fact*; distinguish *Demo* provenance from *Live* provenance; never fabricate autonomous actions.
- **Numbers & Dates:** Use `tabular-nums` for all timestamps (`Dec 5, 14:32 UTC`), durations (`42s`, `1m 15s`), commit SHAs (`7a9f2c1`), and deployment IDs (`dpl_01J_PROD_FAIL`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Banner** → `@components/banner.html` — `banner-info`, `banner-with-action`, `banner-dismissible`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
