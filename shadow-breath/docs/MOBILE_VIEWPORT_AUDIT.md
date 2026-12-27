# Mobile Viewport Expansion Audit — does the "map" fill the phone screen?

**Date:** 2026-12-27 · **Scope:** mobile landscape phones (portrait is gated by `LandscapeGate`).
Representative CSS viewports: 932×430, 915×412, 844×390, 740×360 (modern 19.5:9–20:9 phones).

"Map not expanding" has **two different root causes** depending on which screen is meant.
Both are measured below; fix options are listed, none implemented yet (audit-first per request).

---

## Finding 1 — Chapter-select map panel only gets the left ~50% of the screen

**Where:** hero-selection spotlight (`MainMenu`) → Story chapter panel (`StageSelectorPanel`).

**Root cause (by design, desktop layout carried to mobile):**
- `.spotlight-stage` is a two-column grid: dossier/panel column + hero-figure column
  (`hero-spotlight.css:292` base `0.96fr/1.04fr`; phone tier at `:804` `1.1fr/0.9fr`).
- The hero figure (`MainMenu.tsx:743`, `.spotlight-figure`) is rendered **unconditionally** —
  even when the stage panel replaces the dossier (`selectingStage`), the figure keeps its
  ~45% column with aura/pedestal/canvas.
- The panel itself is `width:100%; max-width: clamp(460px, 44vw, 680px)` (`:1072`), so it can
  fill its column but never escape it.

**Measured (phone tier, panel width vs viewport):**

| CSS viewport | Stage content width* | Panel column (55%) | Panel actual | % of viewport | Rail cards visible† |
|---|---|---|---|---|---|
| 932×430 | 874 | 481 | 460 (max-width cap) | 49% | ~3.1 |
| 915×412 | 857 | 471 | 460 (max-width cap) | 50% | ~3.1 |
| 844×390 | 786 | 432 | 432 (column) | 51% | ~2.9 |
| 740×360 | 682 | 375 | 375 (column) | 51% | ~2.5 |

\* viewport − 44px stage padding − 14px gap · † cards `clamp(118px,30vw,142px)` + 8px gap (+2px rail padding)

So the chapter rail is squeezed into the left half while the right ~42% of the screen is the
animated hero figure standing beside a panel it no longer relates to. Vertical expansion is
fine (stage is `flex:1` between header and dock); the constraint is purely horizontal.

**Fix options:**
- **A. Full-width map mode on mobile (recommended, small):** when `selectingStage` on the
  phone tier, collapse `.spotlight-stage` to one column — panel spans the full width
  (max-width ~880px), figure hidden or reduced to a faint background watermark. Rail cards
  can grow (`flex-basis` ~168–190px) and ~4–5 chapters show at once. Desktop unchanged.
- **B. Rebalance columns:** panel `1.35fr` / figure `0.65fr` on phones → panel ~62% width.
  Keeps the hero present but still not full-bleed.
- **C. Overlay sheet:** panel absolutely positioned over the figure, full width with a
  blurred scrim behind — "map opens over the hero" feel. More polish, more motion details.

---

## Finding 2 — Battle world canvas letterboxes to ~80–86% width on phones

**Where:** in-battle touch mode (`hybrid.css`).

**Root cause:** the game world is a fixed 960×540 logical space (16:9;
`config.ts:45-46`, canvas attrs `BattleScreen.tsx:377`, renderer draws in
`GAME_WIDTH`/`GAME_HEIGHT` space with no dynamic view-aspect). Touch-mode CSS centers the
16:9 element and caps it by height:

```css
/* hybrid.css */
.battle-screen.touch-mode #game{
  width:min(100%,177.78dvh); height:auto; max-height:100%; aspect-ratio:16/9;
  transform:translate(-50%,-50%);
}
```

On any screen wider than 16:9 the height cap wins, leaving solid `#07101b` side bars
(the DOM HUD overlays still span the full width, floating over the bars):

| CSS viewport | Aspect | Canvas shown | Side bars (each) | World % of width |
|---|---|---|---|---|
| 932×430 | 2.17 | 764×430 | 84px | 82% |
| 915×412 | 2.22 | 732×412 | 92px | 80% |
| 844×390 | 2.16 | 693×390 | 76px | 82% |
| 740×360 | 2.06 | 640×360 | 50px | 86% |

(Screens taller than 16:9 letterbox top/bottom instead — not phones in landscape.)

**Fix options:**
- **A. Dynamic view aspect (proper fix, medium effort):** size the canvas bitmap to the
  element's aspect × DPR and make the renderer's view width `540 × aspect` logical units
  (at 2.22 aspect ≈ 1198 wide — the wave world is already 1600 logical wide incl.
  `SIDE_SCROLL_PAD`, so wider views mostly reveal existing world; boss phases are exactly
  960 wide and need edge handling). Requires auditing every `GAME_WIDTH`-relative draw
  (HUD anchors, boss bars, spawn markers) and camera clamps. Best result: world truly
  fills the phone, more situational awareness on phones.
- **B. CSS `cover` crop (reject):** filling 2.22 aspect from 16:9 crops ~19% of the
  frame height — the ground line and low enemies (bottom) or flyers/boss heads (top)
  would clip. Gameplay-critical pixels, not acceptable.
- **C. Cosmetic bar fill (cheap interim):** keep 16:9 canvas, but paint the side bars
  with a blurred, darkened copy of the stage backdrop (the victory screen already uses
  this trick) so the letterbox looks intentional instead of empty.
- **D. Slight top-biased zoom (≤6%):** scale a touch past height-fit, cropping only sky.
  Marginal gain, still not full-bleed; probably not worth the risk.

---

## Minor note (desktop-window only, out of mobile scope)

Non-touch landscape windows use a grid: canvas column + 210–250px side HUD column
(`styles.css:79-91`). On very wide/short windows the 16:9 canvas can overflow vertically.
Desktop behavior; listed for completeness, no action proposed.

## Recommendation

1. **Chapter map → Option A** (small, immediate): full-width panel on mobile when selecting
   a chapter; figure yields the space. Directly answers "map doesn't expand".
2. **Battle world → Option A as a dedicated follow-up** (dynamic view aspect), with
   **Option C** as an interim cosmetic fill if desired sooner.

Confirm which surface(s) to fix — chapter map, battle world, or both — and in which order.
