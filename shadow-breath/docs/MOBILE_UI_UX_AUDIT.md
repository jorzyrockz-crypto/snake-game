# Shadow Breath — Mobile UI/UX Audit

**Date:** 2026-12-26 · **Refined:** 2026-12-27 (see follow-up section above §1)
**Scope:** Touch battle controls, mobile HUD, layout editor, landscape gate,
touch safeguards, and responsive behaviour of menus/loading/results on phones.
**Method:** Static code audit of the shipped source (`TouchControls.tsx`,
`touch-controls.css`, `hybrid.css`, `MobileHUD.tsx`, `BattleScreen.tsx`,
`LandscapeGate.tsx`, `TouchSafeguardHost.tsx`, `styles.css` media queries,
`controls.ts` layout model). Sizes quoted are the *effective* CSS values after
cascade order. No physical-device pass yet — §5 lists the matrix to validate on.

---

## Refined audit — 2026-12-27 (follow-up)

Re-measured against the current build after the 2026-12-27 mobile passes
(chapter-map rail + full-width, mode-pill → dropdown, no-scroll victory,
dynamic battle view, title-button sizing, download/update indicators).
Sizes below are effective CSS values at phone landscape (915×412 / 740×360).

### Fixed since the original audit (verified in code)

- **Title menu buttons** crowded 34px/6px gaps → 44px touch targets, 10px gaps,
  bottom utility links 32px (`576e5cf`).
- **Chapter-select overlap** (panel spilling onto roster dock) → one-row
  scrollable rail, then full-width map on mobile with the hero figure yielding
  (`a327566`, `d76c1ab`, `163e13c`).
- **Mode pill** (wrapped to 3 rows / scrolled) → customized dropdown on mobile,
  pill retained on desktop (`c55bafa`).
- **Victory screen scroll** → no-scroll landscape layout: horizontal header,
  3-column body, pinned action bar; ≤380px tier for shortest phones
  (`7aaa492`, `05932f5`).
- **Battle letterboxing** (16:9 canvas with ~90px side bars on 20:9 phones) →
  canvas fills the shell; runtime height-fits and widens the logical view
  (≤1440) around the sim camera (`829e693`). Portrait layout CSS in results
  was removed as unreachable — `LandscapeGate` covers portrait <1024px.
- **Viewport meta** already includes `viewport-fit=cover`
  (`index.html:5`); spotlight root, battle HUD, and results action bar all
  apply `env(safe-area-inset-*)`.

### Status of original findings

| ID | Finding | Status (2026-12-27) |
|---|---|---|
| P0-1 | Joystick slide breaks when touch starts on a direction button | **OPEN** — unchanged: `pressDirection` captures the pointer on the button (`TouchControls.tsx:234-238`), buttons have no `onPointerMove`, `startJoystick` bails on button targets (`:214-217`), buttons are not `pointer-events:none` |
| P0-2 | Touch clusters ignore safe-area insets | **OPEN** — `touch-controls.css` contains **0** `safe-area` rules; hybrid's env-based pad positioning remains overridden by import order |
| P0-3 | Landscape-gate dead-ends | **RE-SCOPED** — product decision (2026-12-27): landscape-only is by design on phones. Remaining nits: narrow desktop windows (<1024px portrait aspect) and iPad portrait hit a gate with no escape; gate CTA still silently no-ops where fullscreen/orientation-lock unsupported |
| P1-1 | Sub-44px touch targets | **PARTIAL** — title buttons fixed (44px). Still under: direction buttons **38px** (`touch-controls.css:153-156`), pause **36px** (`hybrid.css` `.mobile-pause`), plus new menu findings N1 below |
| P1-2 | Key hints ON by default for touch | **OPEN** — `showTouchKeyHints: true` (`save.ts:31`) |
| P1-3 | 7.5–9px battle micro-type | **PARTIAL** — results/menu labels improved in passes; battle medallion/HUD micro-type unchanged |
| P1-4 | No haptics | **OPEN** — zero `vibrate` calls in `src/` |
| P1-5 | MobileHUD 60fps loop incl. paused | **OPEN** — rAF loop (`MobileHUD.tsx:115`) does not gate on `paused` |
| P1-6 | Hybrid laptops flip to touch on first tap | **OPEN** — `hasTouchInput()` still `maxTouchPoints > 0 \|\| any-pointer: coarse` (`BattleScreen.tsx:56-60`) |
| P1-7 | No reduced-motion handling in touch layer | **OPEN** — 0 `prefers-reduced-motion` rules in `touch-controls.css` |
| P2-1 | Three generations of touch CSS | **OPEN, worse** — see N5 |
| P2-2 | Editor discoverability/ergonomics | OPEN (unchanged) |
| P2-5 | `user-scalable=no` lockout | OPEN (`index.html:5`); acceptable in battle, still applies to menus |

### New findings (menus, measured this pass)

#### N1 · P1 — Hero-select header/panel micro touch targets (all < 44px)

Effective heights in the phone tier (`max-height:520px` landscape):

| Control | Height | Rule |
|---|---|---|
| Stage panel back-link ("← Hunter") | ~17px | `.stage-back-link` padding 2px, 11px font |
| Difficulty tabs (Easy/Normal/Hell) | ~18px | `.stage-diff-tab` padding 3px/4px, 9.5px |
| Top-bar utility buttons (Controls/Reset/sound) | ~22–24px | `.spotlight-util-btn` padding 4px 8px, 10px |
| Brand button (logo → title) | ~28px | `.spotlight-brand .brand-mark` 28px in tier |
| Home button | ~29px | `.spotlight-home-btn` padding 6px 13px (no tier override) |
| Mode dropdown button | 36px | `.spotlight-mode-select-btn` min-height 36px |
| Start/CTA button | ~37px | `.spotlight-cta` padding 10px 20px, 11px |
| Skill chips (ult) | 38px (42px) | `.spotlight-skill-chip` 38px in tier |
| Pause button (battle, carried from P1-1) | 36px | `.mobile-pause` |

The full-width chapter rail freed vertical space, so these can grow to 40–44px
min-height (with inline-flex centering; visuals/padding can stay) without
re-crowding the header or panel. **Effort: S (CSS-only batch).**

#### N2 · P2 — Dossier skill text truncates on phones

`.spotlight-skill-detail` is `white-space:nowrap; overflow:hidden;
text-overflow:ellipsis` in the phone tier. Long skill descriptions clip to one
line at ~430px column width. Prefer a 2-line clamp (`-webkit-line-clamp: 2`)
— the tier now has vertical slack after the rail/full-width passes.

#### N3 · P2 — Roster slot labels at 8px

`.spotlight-slot-name` is 8px in the phone tier (58px-wide skewed slots).
Bump to 9–10px; names are ≤5 chars and fit.

#### N4 · P2 — Title & stage-loading screens lack safe-area padding

`#menuScreen.spotlight-screen`, battle HUD, and the results action bar apply
`env(safe-area-inset-*)`, but `.title-screen` (padding `clamp(14px,3.2vh,48px)
clamp(20px,5.5vw,108px)`) and `.stage-loading-inner` do not. In fullscreen
landscape the bottomline/edge chips can sit under the home-indicator/notch
zones on Face-ID devices. Add `env()` to the existing clamp padding.

#### N5 · P2 — Dead hybrid portrait CSS is now provably unreachable

With `LandscapeGate` confirmed as landscape-only-by-design, the portrait
blocks in `hybrid.css` (`@media(orientation:portrait)` move-pad/action-pad
grids, ~48 lines) can never render — portrait battle is gated before play.
Delete them in the P2-1 consolidation; keep the ≤500px-height landscape
scale rules, which are live, and note the ≤360/≤300px blocks partially
survive only via transform on the legacy pad classes (cluster system wins
positioning).

#### N6 · P2 — Download/update pill buttons at 32px

`.dl-pill-action` / `.dl-pill-dismiss` are 32px min-height — below the 44px
floor; fold into the N1 batch (they're the only way to dismiss/restart, so
they must be easy targets).

#### N7 · Info — wide-view HUD overlap to validate on device

With the dynamic battle view, DOM HUD (`.mobile-stage-hud` top-center,
≤620px landscape drops to `top:88px`) and in-canvas boss nameplate/announcements
now share the top band on narrow phones (740px). Not confirmed as a defect from
code alone — add to the device matrix below rather than changing blind.

### Recommended fix order (refined)

| Batch | Contents | Effort |
|---|---|---|
| A — menu micro-targets (CSS-only) | N1 + N6 min-heights 40–44px, N2 two-line clamp, N3 label bump, N4 env() padding on title/stage-loading | S |
| B — input correctness | P0-1 pad-only joystick surface, P1-7 reduced-motion block, P1-4 haptics, P1-2 key-hints default by capability | S–M |
| C — layout safety | P0-2 safe-area cluster frame + radius-aware clamps, P1-6 primary-pointer detection, P1-5 MobileHUD throttle/pause-idle | M |
| D — cleanup | N5 delete dead hybrid portrait blocks; P0-3 gate honesty for narrow desktop windows (feature-detect CTA) | S |

Device matrix additions: 915×412 + 932×430 dynamic-view battle (bars gone,
HUD corners), chapter rail full-width sweep, mode dropdown one-thumb reach,
victory at 740×360 (no scroll), N7 top-band overlap check.

---
## 1. What already works well

- **Real multitouch, low-latency input:** Pointer Events with `setPointerCapture`,
  actions fire on `pointerdown` (no 300 ms tap delay), and movement + skills can
  be held simultaneously (`TouchControls.tsx`).
- **Legible cooldown feedback:** conic cooldown sweep + numeric seconds on every
  medallion, energy % on the ultimate, and a pulsing "ready" state
  (`touch-controls.css` `.btn-skill::after`, `.is-ult.ready`).
- **A genuinely customizable layout:** three draggable clusters *and* per-button
  offsets, cluster/button scaling, opacity slider, `default/compact/large`
  presets, persisted in the save (`controls.ts`, `TouchLayoutEditorBar.tsx`).
  Gameplay is force-paused before the editor opens (`BattleScreen.tsx`).
- **Native-app safeguards:** overscroll/pull-to-refresh suppression, long-press
  context-menu and text-selection blocking, Android edge-swipe interception with
  an in-app swipe-back pill, and a history sentinel for the hardware Back button
  (`TouchSafeguardHost.tsx`, `styles/touch-safeguards.css`).
- **Safe-area awareness in the HUD layer** (`hybrid.css` uses
  `env(safe-area-inset-*)` on the hero/stage/score HUDs) and `dvh` fallbacks for
  mobile browser chrome resizing.
- **Adaptive graphics:** an automatic quality step-down for touch/low-end
  devices (`graphicsSettings.ts`), plus an Auto/On/Off touch-overlay setting
  (`resolveTouchOverlay` in `controls.ts`).
- **Short-landscape media queries** throughout menus/title/results
  (`max-height: 520px` rules) shrink type instead of clipping it.

---

## 2. Priority findings

### P0 — fix first

#### P0-1 · Joystick slide breaks when the touch starts on a direction button
Thumb naturally lands on the ▲▼◀▶ buttons at the pad's edge. But
`pressDirection` calls `setPointerCapture` on that button, which retargets all
subsequent `pointermove` events to the button — and the buttons have **no move
handler**. The pad's `onPointerMove` (`updateJoystick`) never fires, and
`startJoystick` explicitly bails when the target is a button. Result: starting
a drag on a button locks that one direction until lift-off; sliding to change
direction (the primary joystick gesture) does nothing. `TouchControls.tsx`
(`startJoystick`, `pressDirection`), `touch-controls.css` (38 px buttons).

**Recommendation:** Make the pad the single gesture surface — render direction
buttons `pointer-events: none` (purely visual) and let `updateJoystick` drive
everything, *or* wire `onPointerMove` on the buttons through to
`updateJoystick`. Keep the dead-zone but consider easing it from 12 px to
~16–18 px to reduce centre jitter. **Effort: S.**

#### P0-2 · Touch clusters ignore safe-area insets; defaults clip on small landscape phones
The live cluster system positions clusters by centre percentages inside a fixed
16:9 frame (`touch-controls.css`); **no `env(safe-area-inset-*)` is applied to
that frame or the clusters**. The safe-area rules in `hybrid.css` (pad at
`max(14px, env(safe-area-inset-left))` etc.) are currently **overridden** —
`touch-controls.css` is imported after `hybrid.css` in `main.tsx` and resets
the pads to `position: relative; left: auto`, so the hybrid positioning is dead.

Consequences on a 568×320 landscape phone (iPhone SE class):
- Move cluster centre at 12 % = 68 px; the 140 px pad spans **−2 px … 138 px** —
  the left edge (and the ◀ button centre, ~24 px in) sits under the screen edge,
  punch-hole camera, or Dynamic Island safe area on notched devices.
- Pad bottom lands flush with the frame bottom (78 % centre + 70 px half-height),
  i.e. under the thumb-grip/home-indicator zone.
Sanitizer ranges (`controls.ts`: x 6–94 %, y 14–94 %) don't account for cluster
radius, so users can also drag clusters half off-screen in the editor.

**Recommendation:** (a) Add `env()` safe-area padding to the battle-full touch
frame in `touch-controls.css` (the frame already exists for exact % mapping);
(b) make defaults radius-aware on short frames — e.g. clamp cluster centres so
`centre ± radius·scale` stays inside the frame minus insets, in both
`sanitizeClusterLayout` and the editor drag; (c) delete or revive the dead
hybrid pad rules so there's one source of truth. **Effort: M.**

#### P0-3 · Landscape gate dead-ends and over-promises
`LandscapeGate` is mounted globally (`App.tsx`) and blocks **every** screen —
including menus — whenever the viewport is portrait and < 1024 px wide:
- A desktop browser window dragged narrow/tall hits the gate with no possible
  rotation and **no escape**. Same for iPad portrait (820 px) — menus would be
  perfectly usable portrait.
- The button "Lock Landscape & Fullscreen" silently no-ops on iPhone Safari,
  which supports neither element fullscreen on iPhone nor
  `screen.orientation.lock` (`LandscapeGate.tsx` catches and swallows both).
  The primary CTA doing nothing visible undermines trust.
- Rotating to portrait mid-battle instantly covers live gameplay. There is no
  grace path; the run underneath keeps its state but the player can't see why
  or what's happening.

**Recommendation:** Gate only coarse-pointer devices (let mouse-primary windows
scale normally); during battle show the gate *over* a letterboxed, still-visible
canvas instead of a full takeover; keep menus reachable in portrait with a
non-blocking banner ("best in landscape") rather than a hard wall; feature-detect
fullscreen/orientation-lock and hide or relabel the button where unsupported
("Rotate your device"). **Effort: M.**

### P1 — next round

#### P1-1 · Several touch targets are below the 44 px platform minimum
Effective sizes after cascade: direction buttons **38 px**
(`touch-controls.css`, overriding hybrid's 42 px), dash medallion 50 px,
**pause button min-height 36 px** (`hybrid.css` `.mobile-pause`), editor pills
~24 px tall (4 px padding), editor resize handle **26 px**, title buttons
**34 px** in short landscape, range-slider thumb native-size. Apple HIG /
WCAG 2.5.5 (AAA) / Material all land on 44–48 px. During fast play, 38 px
direction buttons plus 50 px dash are the most-missed targets.

**Recommendation:** Floor gameplay targets at 44 px (direction buttons 44 px fits
the 140 px pad: centred edge buttons don't collide), pause at 44 px height,
editor pills/handles ≥ 36 px hit area (visual can stay smaller than hit area).
**Effort: S.**

#### P1-2 · Keyboard keycap hints are ON by default for pure-touch players
`showTouchKeyHints` defaults to `true` (`save.ts`), so phone players see
7.5 px keyboard letters (J/U/I/O…) pinned on medallions and 6.5 px hints inside
the joystick buttons — meaningless on a touchscreen, and they compete with the
skill labels for the same pixels. There is a toggle (Pause → Controls), but
it's buried and defaults wrong for the audience that needs it.

**Recommendation:** Default key hints from device capability at first run
(primary pointer coarse / no fine pointer → off), keep the manual toggle for
hybrid users. **Effort: S.**

#### P1-3 · Micro-type: 7.5–9 px labels in battle
Medallion labels 7.5 px (9 px primary), utility text 8.5 px, HUD bar labels
9 px (7 px at ≤360 px landscape), combo caption 10 px. At arm's-length phone
distance in landscape these are at/below comfortable reading size, and the
medallion label truncates with ellipsis on 58 px buttons. Icons carry the
meaning; the tiny text mostly adds noise, except cooldown numbers (12 px, fine).

**Recommendation:** Floor battle labels at ~10 px, HUD numeric labels at 11 px;
drop the ellipsis-truncated medallion text in favour of shortLabel only where it
fits, or remove text from skill medallions entirely (icons + pause-menu legend
already teach them). **Effort: S.**

#### P1-4 · No haptic feedback anywhere
`navigator.vibrate` is never called. On Android Chrome this is free, expected
confirmation for skill presses, ultimate-ready, and hits; its absence makes
touch input feel unresponsive even when the press registered (the `scale(0.92)`
press animation partly compensates visually).

**Recommendation:** Add tiny guarded vibration (10–15 ms) on skill/ult press and
ult-ready transitions, behind the existing audio/settings umbrella if desired.
No-op on iOS (unsupported) — fine. **Effort: S.**

#### P1-5 · MobileHUD redraws a canvas at 60 fps even when paused
`MobileHUD`'s rAF loop calls `drawCharacterPreview` every frame (128×128 canvas,
4.8 fps frame cadence in the source) and writes `textContent` unconditionally,
and it keeps running while the pause menu is open. Same pattern (minus canvas)
in `TouchControls`' cooldown loop — necessary there, but the portrait redraw is
pure waste on battery-constrained devices, which is exactly the audience being
auto-stepped to lower graphics quality elsewhere.

**Recommendation:** Throttle the portrait redraw to ~12 fps (or only when the
displayed frame index changes), skip unchanged DOM text writes, and idle the
loop while paused/hidden. **Effort: S–M.**

#### P1-6 · Hybrid devices flip permanently to touch mode on first tap
`BattleScreen` listens for `touchstart` and re-derives `touchMode` from
`navigator.maxTouchPoints > 0`. On touchscreen laptops / 2-in-1s (maxTouchPoints
> 0, primary pointer = mouse), a single exploratory tap mid-battle permanently
swaps the desktop canvas HUD for the mobile HUD + touch overlay for the session.
The detection also uses *any* coarse pointer, not the primary pointer.

**Recommendation:** Prefer `'(pointer: coarse)'` (primary) for the initial mode,
and switch modes on sustained input of the other type rather than a single
touch. **Effort: M.**

#### P1-7 · No `prefers-reduced-motion` handling in the touch layer
The ultimate's infinite pulse animation and medallion press transitions ignore
reduced-motion settings (several menu/result screens do honour it). The ult
pulse is also the *only* "ready" signal at a glance, which matters for players
who can't rely on its animation.

**Recommendation:** Add a reduced-motion block to `touch-controls.css`: disable
the pulse (keep the static bright border/glow as the ready signal) and shorten
transitions. **Effort: S.**

### P2 — polish & maintainability

#### P2-1 · Three generations of touch CSS overlap; the cascade is the real spec
`styles.css` (legacy `.touch-controls` grid rules), `hybrid.css` (absolute
corner pads, portrait/short-screen overrides), and `touch-controls.css`
(cluster system) all target the same elements; `main.tsx` import order decides
the winners, and several hybrid rules (notably the portrait and ≤360 px blocks)
are unreachable or overridden. Sizes you read in `hybrid.css` (42 px buttons,
52 px portrait skills) are **not** what ships today (38 px / 58 px). This makes
future tuning error-prone and caused P0-2's dead safe-area code.

**Recommendation:** Consolidate to one touch stylesheet: port the still-wanted
hybrid behaviours (safe-area offsets, small-height scaling) into
`touch-controls.css`, then delete the dead rules with a visual-regression pass
on the device matrix in §5. **Effort: M–L** (do after P0-2).

#### P2-2 · Layout-editor discoverability and ergonomics
Entry points exist (pause → Controls → "✦ Move / Resize"; main-menu settings)
but nothing prompts a first-time phone player that layouts are movable; the
editor toolbar occupies the top-centre of the preview stage; no per-cluster
undo (only presets + full reset); the opacity range input has a native-size
thumb. The editor also can't warn when a cluster is dragged outside the safe
frame (see P0-2).

**Recommendation:** One-time hint chip during the first battle pause ("Layout
awkward? ✦ Move / Resize"), ≥36 px handles, thumb-size CSS for the range input,
and clamp-to-safe-frame while dragging. **Effort: S–M.**

#### P2-3 · Utility cluster sits bottom-centre, between the thumbs
Jump/Heavy (utility) default to `yPct 89` centre-screen — equidistant from both
thumbs in two-handed landscape grip, which is the game's posture. It's fully
movable, so this is a default-placement nit, not a defect.

**Recommendation:** Consider defaulting utility adjacent to the combat arc
(right-thumb zone) since jump/heavy are high-frequency; A/B by feel. **Effort: S.**

#### P2-4 · `backdrop-filter` blur everywhere on battle HUD
Blur on hero/stage HUD cards, move pad, utility pills, and editor bar costs GPU
on low-end Android — the same devices the graphics governor already protects.

**Recommendation:** Under `(pointer: coarse)`, reduce blur radius/opacity of DOM
chrome (or drop blur under the lowest auto-quality tier). **Effort: S.**

#### P2-5 · Viewport locks out pinch-zoom system-wide
`maximum-scale=1.0, user-scalable=no` (`index.html`) is defensible in battle
(fixed 16:9 frame), but it also applies to menus/settings where low-vision users
may want to zoom text. Modern iOS mostly ignores `user-scalable=no`, so the
lock buys little there and costs a11y elsewhere.

**Recommendation:** Keep the lock during battle if needed (touch-action already
prevents gesture disruption there); relax it on menu screens. **Effort: S.**

#### P2-6 · Gate interruption mid-battle has no grace state
Rotating mid-fight (common when adjusting grip) hard-covers gameplay (see P0-3).
Even with a continue-anyway button, a short delay/debounce before covering —
and auto-dismiss on rotate-back — would read better. Covered by the P0-3 fix;
listed here so it isn't lost if P0-3 is descoped. **Effort: S.**

---

## 3. Recommended implementation order

| # | Change | Priority | Effort |
|---|--------|----------|--------|
| 1 | Joystick: pad-only gesture surface (P0-1) | P0 | S |
| 2 | Safe-area frame padding + radius-aware cluster clamping (P0-2) | P0 | M |
| 3 | Landscape gate: capability-honest CTA, desktop-window escape, visible-canvas battle state (P0-3) | P0 | M |
| 4 | 44 px floors: direction/pause/editor targets (P1-1) | P1 | S |
| 5 | Key hints off by default on coarse-primary devices (P1-2) | P1 | S |
| 6 | Label size floors ~10–11 px (P1-3) | P1 | S |
| 7 | Haptic ticks on skill/ult (P1-4) | P1 | S |
| 8 | MobileHUD portrait throttle + write-skipping (P1-5) | P1 | S–M |
| 9 | Primary-pointer touch detection (P1-6) | P1 | M |
| 10 | Reduced-motion block for touch CSS (P1-7) | P1 | S |
| 11 | Editor discoverability/ergonomics (P2-2) | P2 | S–M |
| 12 | Touch CSS consolidation (P2-1), then blur/zoom polish (P2-4/5) | P2 | M–L |

Items 1, 4, 5, 6, 7, 10 are small, independent, and safe to ship as one batch.

## 4. Explicit non-goals / watch-outs

- The fixed 16:9 battle frame and %-based layout model are sound; the fixes
  above work *within* them (safe-area padding inside the frame, radius-aware
  clamps) rather than replacing them.
- Don't "fix" the dead portrait blocks in `hybrid.css` in isolation — remove
  them as part of P2-1 after confirming the gate behaviour from P0-3.
- Any default-layout change must go through `sanitizeTouchLayout` migration so
  existing saves keep working (pattern already used by presets/mirroring in
  `controls.ts`).

## 5. Device validation matrix (recommended before/after)

- iPhone SE (568×320 landscape CSS px) — smallest supported landscape; P0-2 clip check.
- iPhone 14/15 (844×390, Dynamic Island) — safe-area left/right in landscape.
- Pixel 7-class Android (915×412) — punch-hole camera left, gesture-bar bottom.
- Galaxy Z Flip cover screen (~small square landscape) — gate + ≤360 px rules.
- iPad portrait (820×1180) — P0-3 gate behaviour.
- Touchscreen laptop (mouse primary) — P1-6 mode switching.
- Narrow desktop window (500×900) — P0-3 dead-end check.
