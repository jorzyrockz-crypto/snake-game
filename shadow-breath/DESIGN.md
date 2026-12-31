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

<!-- impeccable:design-map -->
Name: Shadow Breath: Demon Hunter
Colors: primary: frost-cyan #8de7ff; secondary: easy-sky #7dd3fc; neutral: obsidian-void #070a12; primary: burnished-gold #f6d58a; primary: amber-glow #fbbf24; primary: antique-gold #d97706 (+6 more in the sidecar)
Fonts: Georgia (display, headline); Inter (body, label)
Type sizes: display 2.25rem, headline 1.5rem, body 0.8125rem, label 0.625rem
Spacing: xs 4px, sm 8px, md 12px, lg 16px, xl 24px
Radius: xs 4px, sm 8px, md 12px, lg 16px, xl 18px, pill 999px
North Star: "The Frameless Editorial Dossier"
Rules:
- The Hairline Veil Rule. Float panels on translucent atmospheric veils (`rgba(3, 6, 12, 0.84–0.92)`) divided by `1px` hairlines (`rgba(255, 255, 255, 0.08–0.12)`) rather than stacking opaque bordered boxes.
- The Earned Glow Rule. Reserve bright colored glow and `drop-shadow` exclusively for active selections, ready Ultimates, unlocked medals, and claimable Mission cards.
Elevation:
- Frost Cyan: #8de7ff
- Burnished Gold: #f6d58a
- Amber Glow: #fbbf24
- Antique Gold: #d97706
- Easy Sky: #7dd3fc
- Hell Crimson: #fb7185
- Obsidian Void: #070a12
- Midnight Slate: #0b101d
- Ink Primary: #f8fafc
- Ink Secondary: #cbd5e1
- Ink Muted: #94a3b8
- Display: 500
- Headline: 500
- Body: 400
- Label: 800
- Full-bleed canvas architecture: Hero Spotlight and World Map fill 100vw × 100vh with zero page scroll on desktop 16:9 and ultrawide viewports.
- Consistent spacing rhythm: 4px
- Overlay Drawer / Modal: 0 22px 58px rgba(0, 0, 0, 0.78)
- Selected Medal Glow: filter: drop-shadow(0 10px 18px rgba(0, 0, 0, 0.9)) drop-shadow(0 0 18px color-mix(in srgb, var(--pin-accent) 75%, transparent))
- (+9 more)
Don't:
- Don't wrap lists in heavy nested `#101b2a` card-inside-card boxes.
- Don't use cartoon emojis (e.g., locked orange icons) where crisp monochrome `1.4px` stroke SVG glyphs belong.
- Don't cover a clicked World Map medal badge with the drawer — always open on the opposite side.
- Don't trigger abrupt full-screen `renderScale` drops on desktop during brief combat VFX bursts.
Components (8): Hairline-Led Kicker, Buttons (`button-primary`, `button-util`), Mission Card (`card-mission`), Primary Gold CTA, Utility Pill Button, Difficulty Chip, Mission Card, Opposite-Side Chapter Drawer
Map: public/resources/world-map.webp
Map: src/game/difficulty.ts
Map: public/resources/ui/medal-shrine-1.webp
Map: public/resources/ui/medal-shrine-8.webp
Map: public/resources/ui/
Map: public/resources/ui/victory-emblem.webp
Map: public/resources/ui/star-lit.webp
Map: public/resources/ui/star-dim.webp
Full: .impeccable/design-full.md (read a section when you need its detail)
