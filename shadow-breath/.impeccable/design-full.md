---
name: "Shadow Breath: Demon Hunter"
description: "Frameless dark-fantasy editorial dossier and ink-and-gold continent atlas for 3-lane anime demon-hunter combat."
colors:
  obsidian-void: "#070a12"
  midnight-slate: "#0b101d"
  frost-cyan: "#8de7ff"
  burnished-gold: "#f6d58a"
  amber-glow: "#fbbf24"
  antique-gold: "#d97706"
  ink-primary: "#f8fafc"
  ink-secondary: "#cbd5e1"
  ink-muted: "#94a3b8"
  normal-amber: "#fbbf24"
  hell-crimson: "#fb7185"
typography:
  display:
    fontFamily: "Georgia, serif"
    fontSize: "2.25rem"
    fontWeight: 500
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Georgia, serif"
    fontSize: "1.5rem"
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.625rem"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "0.18em"
rounded:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "18px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.antique-gold}"
    textColor: "{colors.ink-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "12px 20px"
  button-util:
    backgroundColor: "{colors.midnight-slate}"
    textColor: "{colors.ink-secondary}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "6px 13px"
  chip-difficulty:
    backgroundColor: "{colors.midnight-slate}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "5px 12px"
  panel-drawer:
    backgroundColor: "{colors.obsidian-void}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.lg}"
    padding: "14px 16px"
    width: "370px"
  card-mission:
    backgroundColor: "{colors.midnight-slate}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.md}"
    padding: "11px 14px"
---

# Design System: Shadow Breath: Demon Hunter

## Overview

**Creative North Star: "The Frameless Editorial Dossier"**

Screens and overlays float directly on a deep atmospheric veil rather than sitting inside heavy boxed panels or nested borders. Hairline dividers (`rgba(255, 255, 255, 0.08–0.12)`) and generous open negative space organize information across Hero Select, World Map, Missions, Settings, Results, and Pause — pairing moody Japanese dark-fantasy art with razor-sharp editorial typography.

Every surface balances restraint with tactile ceremony: monochrome 1.4px SVG glyphs replace cartoon emojis, slender `3px` silhouette tracks carry stats and progression consistently, and strong luminous glows are reserved strictly for active selections, ready ultimates, claimable rewards, and key accents.

**Key Characteristics:**
- Frameless obsidian atmospheric veils with hairline rules instead of heavy nested cards.
- Classical serif headings paired with small uppercase tracked sans kickers and metadata.
- Unified burnished-gold and ice-cyan accent grammar with hero-specific `--accent` overrides.
- Calm ambient depth at rest; crisp glow and gold highlights strictly on active/ready states.
- Full-bleed illustrated continent cartography (`public/resources/world-map.webp`) with opposite-side frosted overlay drawers.

## Colors

Dark obsidian-and-midnight canvas grounded by burnished antique gold, cool frost cyan, and semantic difficulty hues.

### Primary
- **Frost Cyan** (`#8de7ff`): Primary UI accent for kickers, active underlines, sliders, and focus rings (overridden by hero `--accent` in Hero Select).
- **Burnished Gold** (`#f6d58a`): Stars, ready Ultimates, collectible Shrine Medals, claimable Mission highlights, and dotted World Map trails.
- **Amber Glow** (`#fbbf24`): Normal difficulty accent, active counters, and warning/lock callouts.
- **Antique Gold** (`#d97706`): Primary gold CTA gradient anchor and mission progress fill start.

### Secondary
- **Easy Sky** (`#7dd3fc`): Easy difficulty tier (`src/game/difficulty.ts`), Essence icon accents, and calm unlock tracks.
- **Hell Crimson** (`#fb7185`): Hell difficulty tier, boss finale badges, and Jorux crimson accents.

### Neutral
- **Obsidian Void** (`#070a12`): Full-screen World Map backdrop, modal base, and deep drawer ground.
- **Midnight Slate** (`#0b101d`): Subtle elevated surfaces for utility buttons, mission cards, and banner fallbacks.
- **Ink Primary** (`#f8fafc`): Headings, active labels, and primary CTA text.
- **Ink Secondary** (`#cbd5e1`): Descriptions, secondary links, and body text.
- **Ink Muted** (`#94a3b8`): Inactive tabs, metadata, and subtle footer notes.

### Named Rules
**The Hairline Veil Rule.** Float panels on translucent atmospheric veils (`rgba(3, 6, 12, 0.84–0.92)`) divided by `1px` hairlines (`rgba(255, 255, 255, 0.08–0.12)`) rather than stacking opaque bordered boxes.
**The Earned Glow Rule.** Reserve bright colored glow and `drop-shadow` exclusively for active selections, ready Ultimates, unlocked medals, and claimable Mission cards.

## Typography

**Display & Headline Font:** `Georgia, serif` — classical, poised, slightly tight negative tracking (`-0.015em` to `-0.02em`), paired with italic subtitles for lore and chapter mood.
**Body & Label Font:** `Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` — clean legibility at compact HUD sizes with strong uppercase tracking (`0.12em–0.22em`) on kickers, tabs, and badges.

### Hierarchy
- **Display** (`500`, `2.25rem`, `1.05`, `-0.02em`): Hunter spotlight name, Victory/Defeat header, major overlay titles.
- **Headline** (`500`, `1.5rem`, `1.15`, `-0.015em`): Chapter titles, drawer headings, and Missions/Settings modal titles.
- **Body** (`400`, `0.8125rem`, `1.5`): Descriptions, lore captions, update notes, and tooltips.
- **Label** (`800`, `0.625rem`, `1.1`, `0.18em`): Uppercase kickers, tab labels, difficulty chips, stat labels, and keycaps.

## Layout

- **Full-bleed canvas architecture:** Hero Spotlight and World Map fill `100vw × 100vh` with zero page scroll on desktop `16:9` and ultrawide viewports.
- **Smart opposite-side overlay drawer:** On the World Map, clicking a west/left badge (`x < 50%`) slides the `370px` frosted drawer in on the **right**; clicking an east/right badge (`x >= 50%`) slides it in on the **left** so the clicked medal is never obscured.
- **Landscape-phone compaction (`max-height: 520px` and `orientation: landscape`):** Tightens padding, shrinks portraits/badges proportionally, and enables horizontal scroll on the map canvas while keeping `44–64dp` touch targets.
- **Consistent spacing rhythm:** `4px` / `8px` / `12px` / `16px` / `24px`.

## Elevation & Depth

Layered translucent veils with selective ambient shadows rather than heavy drop-card stacks.

- **Overlay Drawer / Modal:** `box-shadow: 0 22px 58px rgba(0, 0, 0, 0.78)` paired with `backdrop-filter: blur(14px)` (used only on menu/map overlays — **never** over the live 60fps battle `<canvas>`).
- **Selected Medal Glow:** `filter: drop-shadow(0 10px 18px rgba(0, 0, 0, 0.9)) drop-shadow(0 0 18px color-mix(in srgb, var(--pin-accent) 75%, transparent))`.
- **Progress Fill & Tracks:** Flat `3px–5px` recessed translucent tracks (`rgba(255, 255, 255, 0.12–0.16)`) with subtle linear-gradient fills.

## Shapes

- **Pills (`999px`):** Mode tabs, utility buttons, difficulty pills, Episode stage pills (`1-1`, `1-2`, `1-3`), and progress tracks.
- **Soft Panels (`12px–18px`):** Drawers (`16px`), Mission cards (`12px`), and main modals (`18px`).
- **Compact Keycaps (`4px`):** Slim monospace keyboard binding badges with hairline borders.
- **Circular Medallions:** Collectible Shrine Medal emblems (`public/resources/ui/medal-shrine-1.webp` through `public/resources/ui/medal-shrine-8.webp`) used identically on the World Map and Missions Medal Shelf.

## Components

### Hairline-Led Kicker
Small uppercase tracked sans label introduced by a fading `28px` left hairline rule.

### Buttons (`button-primary`, `button-util`)
- **Primary CTA (`button-primary`):** Gold-tinted gradient border (`rgba(246, 213, 138, 0.68)`), `12px` radius, `12px 20px` padding, uppercase `800` weight; hover brightens (`filter: brightness(1.16)`) with `-1px` lift; disabled dims to slate.
- **Utility Pill (`button-util`):** Translucent midnight slate, `999px` radius, `1px` subtle white hairline, hover shifts border/ink to Burnished Gold.

### Difficulty & Episode Chips (`chip-difficulty`)
- Compact `999px` pills displaying tier (`EASY`, `NORMAL`, `HELL`) or Episode stage (`1-1`, `1-2`, `1-3 ♛`); active state uses tinted translucent gold/crimson fill with matching hairline border.

### Opposite-Side Chapter Drawer (`panel-drawer`)
- `370px` frosted obsidian drawer with `132px` backdrop banner, circular Shrine Medal, Boss Portrait, Episode pills, inline Chapter Mission card, and pinned primary CTA. Closes via `✕`, `Esc`, or clicking open map terrain.

### Mission Card (`card-mission`)
- Horizontal hairline row card (`12px` radius) with optional icon/medal, title, Essence/Medal/Title reward chip, `5px` progress bar, numeric fraction (`progress/target`), and tactile `Claim` button (flips to emerald `✓ Claimed` stamp).

## Do's and Don'ts

### Do:
- **Do** float screens on translucent dark atmospheric veils (`rgba(3, 6, 12, 0.84–0.92)`) with `1px` hairline dividers.
- **Do** pair `Georgia, serif` headings with small uppercase tracked sans kickers and metadata.
- **Do** keep `44–64dp` minimum touch targets and respect `prefers-reduced-motion: reduce` on all animations.
- **Do** reference shipped UI images under `public/resources/ui/` (e.g., `public/resources/ui/victory-emblem.webp`, `public/resources/ui/star-lit.webp`, `public/resources/ui/star-dim.webp`, `public/resources/ui/crest-normal.webp`, `public/resources/ui/crest-hell.webp`, `public/resources/ui/medal-shrine-1.webp`).
- **Do** keep active overlays over the live battle `<canvas>` free of `backdrop-filter: blur(...)` to preserve 60fps desktop performance.

### Don't:
- **Don't** wrap lists in heavy nested `#101b2a` card-inside-card boxes.
- **Don't** use cartoon emojis (e.g., locked orange icons) where crisp monochrome `1.4px` stroke SVG glyphs belong.
- **Don't** cover a clicked World Map medal badge with the drawer — always open on the opposite side.
- **Don't** trigger abrupt full-screen `renderScale` drops on desktop during brief combat VFX bursts.

## Reference Implementation Files

| Screen / System | Component | Stylesheet |
| --- | --- | --- |
| Hero Dossier & Spotlight | `src/components/MainMenu.tsx` | `src/styles/hero-spotlight.css` |
| Full-Screen Continent World Map | `src/components/WorldMapPanel.tsx` | `src/styles/editorial-world-map.css` |
| Boss-Art Stage Selector (Grid Fallback) | `src/components/StageSelectorPanel.tsx` | `src/styles/hero-spotlight.css` |
| Missions & Medals Overlay | `src/components/MissionsOverlay.tsx` | `src/styles/editorial-missions.css` |
| Settings, Audio, Controls & Pause | `src/components/TitleScreen.tsx`, `SettingsOverlay.tsx` | `src/styles/editorial-settings.css` |
| Results / Victory Screen | `src/components/ResultsScreen.tsx` | `src/styles/editorial-results.css` |
| Difficulty Unlock Celebration | `src/components/DifficultyUnlockOverlay.tsx` | `src/styles/editorial-unlock.css` |
| Difficulty Tiers & Palette | `src/game/difficulty.ts` | — |
| Touch Controls & Layout Editor | `src/components/TouchControls.tsx`, `TouchLayoutEditorBar.tsx` | `src/touch-controls.css` |
