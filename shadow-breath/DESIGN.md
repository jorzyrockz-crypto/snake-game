# Shadow Breath — Editorial Design System

A concise design guide capturing the cohesive **frameless editorial dossier** aesthetic shared across Hero Select, Stage Selector, Settings, Controls, and Pause — use this as the reference for every future redesign (Updates, Credits, Stage Loading, Results, and new features).

---

## Core Visual Philosophy

1. **Frameless over boxed**
   - Screens and panels should float directly on a deep atmospheric veil rather than sitting inside heavy `#101b2a` card boxes or nested borders.
   - Use **hairline dividers** (`rgba(255, 255, 255, 0.08–0.12)`) and open whitespace instead of rounded card wrappers.
2. **Editorial serif + crisp tracked sans**
   - Headings & subtitles use **`Georgia, serif`** (large, weight `500`, slight negative tracking `-0.02em` to `-0.03em`, italic subtitles).
   - Metadata, kickers, tabs, and actions use **small uppercase tracked sans** (`9–11px`, weight `800`, letter-spacing `0.12em–0.22em`).
3. **Calm glow, zero cartoon emojis**
   - Replace emoji icons (such as `🔒`) with thin monochrome **1.4px stroke SVG glyphs**.
   - Reserve strong color glows strictly for **active selections, ready ultimates, and key accents**.

---

## Color & Accent Tokens

| Role | Value | Usage |
| --- | --- | --- |
| Primary atmospheric veil | `rgba(3, 6, 12, 0.84–0.88)` + radial tints | Modal / pause / overlay backdrops |
| Soft radial cyan tint | `rgba(141, 231, 255, 0.06–0.08)` | Top-left atmospheric depth |
| Soft radial gold tint | `rgba(212, 168, 87, 0.07)` | Bottom-right warmth |
| Primary ink | `#f8fafc` / `#f1f5f9` | Headings, active labels |
| Secondary ink | `#cbd5e1` / `rgba(203, 213, 225, 0.78)` | Descriptions, inactive links |
| Muted ink | `rgba(148, 163, 184, 0.72–0.78)` | Inactive tabs, footer notes |
| Primary accent (cyan) | `#8de7ff` (or hero `--accent`) | Kickers, active underlines, sliders, focus rings |
| Secondary accent (gold) | `#fde68a` / `#fbbf24` / `#d4a857` | Stars, Done/CTA links, ready states, group labels |
| Hairline divider | `rgba(255, 255, 255, 0.08–0.12)` | Row separators, tab baselines |
| Easy / Normal / Hell | `#7dd3fc` / `#fbbf24` / `#fb7185` | Difficulty accents & unlock tracks |

---

## Signature UI Patterns

### 1. Hairline-Led Kicker
Always introduce sections with a fading left hairline rule:
```css
.kicker {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--accent, #8de7ff);
}
.kicker::before {
  content: "";
  width: 28px;
  height: 1.5px;
  background: linear-gradient(90deg, transparent, var(--accent, #8de7ff));
}
```

### 2. Underline Tabs (never boxed pill strips)
Use for section switches (`AUDIO · CONTROLS`), difficulty (`EASY · NORMAL · HELL`), and compact mode toggles (`AUTO · ON · OFF`):
- Transparent background, `border-bottom: 1px solid rgba(255, 255, 255, 0.12)` container baseline.
- Active tab gets a `2px` bottom bar (`scaleX(0 → 1)`) glowing with `--tab-accent`.
- Locked tabs use `opacity: 0.45` + thin SVG `LockGlyph` (never orange emojis).

### 3. `3px` Silhouette Tracks & Sliders
Use the same slender `3px` track everywhere (Hero stats, Stage unlock progress, Audio volume sliders):
- Track: `height: 3px`, `border-radius: 999px`, `background: rgba(255, 255, 255, 0.14–0.16)`.
- Fill: subtle gradient from muted accent to full accent.
- Slider thumb: `12px` dark circle with `1.5px` `#8de7ff` border and soft glow.

### 4. Text-Link Actions (avoid chunky pills for secondary controls)
Use crisp underlined links for `Done`, `← Hunter`, `Reset`, `Keys: Shown/Hidden`, and `✦ Move / Resize`:
- Uppercase, tracked, transparent background, subtle `1px–1.5px` bottom border brightening on hover.
- Reserve filled/gradient buttons solely for the **primary CTA** (e.g., `Enter the hunt →`, `Start Chapter X →`, `Resume`).

### 5. Hairline Rows (avoid card-inside-card lists)
For keybinds, settings rows, changelogs, and credits:
- `padding: 6px 0` with `border-bottom: 1px solid rgba(255, 255, 255, 0.07–0.08)` and transparent background.
- Keep badges/keycaps slim and understated (`4px` radius, hairline border, monospace for keys).

### 6. Imagery & Tiles (Stage Selector pattern)
- Let artwork breathe with a dark top/bottom scrim (`rgba(5, 8, 15, 0.52 → 0.08 → 0.88)`).
- Keep tile copy ultra-short (Roman numeral `I–VI`, floating `★★★`, short location name). Show full title, boss name, and wave count in the **Georgia serif header** above so nothing ever truncates with `...`.

### 7. Entrance Motion
- Reuse `spotlightFadeUp` (`translateY(10px) → none`, `0.2–0.3s ease-out`) when swapping panels, tabs, or selected chapters.

---

## Reference Implementation Files

| Screen / System | Component | Stylesheet |
| --- | --- | --- |
| Hero Dossier & Spotlight | `src/components/MainMenu.tsx` | `src/styles/hero-spotlight.css` |
| Boss-Art Stage Selector | `src/components/StageSelectorPanel.tsx` | `src/styles/hero-spotlight.css` |
| Settings, Audio, Controls & Pause | `src/components/TitleScreen.tsx`, `AudioSettingsPanel.tsx`, `KeybindingsPanel.tsx` | `src/styles/editorial-settings.css` |
| Touch Controls & Layout Editor | `src/components/TouchControls.tsx`, `TouchLayoutEditorBar.tsx` | `src/touch-controls.css` |
| Difficulty & Wave Map HUD | `src/components/DesktopCanvasHUD.tsx`, `MobileHUD.tsx` | `src/desktop-hud.css` |

---

## Next Redesign Checklist

When updating the next screens, apply these patterns directly:

- [x] **Updates / Changelog modal (`TitleScreen.tsx`):** Frameless veil + hairline kicker + Georgia serif `Updates & Changelog` + hairline-divided release rows + `Done` underline link.
- [x] **Credits screen (`App.tsx`):** Centered hairline kicker + large Georgia serif title + calm italic subtitle + hairline-separated credit rows + `← Back to Title` underline link + ambient `TitleBackdropParticles`.
- [x] **Stage Loading screen (`StageLoadingScreen.tsx` + `editorial-stage-loading.css`):** Frameless chapter backdrop veil + ambient particles, hairline-flanked kicker, Georgia serif chapter title & italic subtitle, monochrome SVG threat glyph, `3px` silhouette progress track with travelling spark tip, subtle `playStageEnter()` audio cue, and Stage 1 boss arena/atlas/death preloaded in Tier 1 boot.
- [x] **Results / Victory screen (`ResultsScreen.tsx` + `editorial-results.css`):** Frameless chapter-backdrop veil + ambient particles, custom generated `ui/victory-emblem.webp`, `ui/star-lit.webp` & `ui/star-dim.webp` stars with spring slam/halo animations, animated SVG performance gauge & normalized 5-axis combat profile chart, quartic count-ups with landing pulse, `3px` silhouette tracks with travelling spark tips, and editorial footer links/CTA.
- [x] **Difficulty Unlock Celebration Overlay (`DifficultyUnlockOverlay.tsx` + `editorial-unlock.css`):** Frameless amber-gold (`ui/crest-normal.webp`) and crimson-iron (`ui/crest-hell.webp`) celebration overlay triggered once when unlocking Normal (all 6 Easy chapters cleared) or Hell (★★★ on all 6 chapters in both Easy & Normal), featuring live `DIFFICULTY_CONFIG` scaling tracks, `playDifficultyUnlock()` SFX cue, zero-scroll landscape phone layout, `prefers-reduced-motion` support, and one-tap transition into Stage Select on the newly unlocked tier.
- [ ] **Touch Controls polish:** Verify custom painted medallions and keycap pills feel balanced against the editorial HUD at both desktop and short landscape phone sizes.
- [x] **Static tip copy (`StageLoadingScreen.tsx`):** Replaced hardcoded keybind tip strings with live `keybindings` monospace keycaps and touch-friendly copy on touch devices.
