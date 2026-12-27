# Shadow Breath — Mobile UI/UX Audit

**Date:** 2026-12-26 · **Refined:** 2026-12-27 (see follow-up sections above §1)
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

## Second refinement — 2026-12-27 (verification pass)

Closes out every item the first refinement left as "unchanged", "re-scoped",
or measured-only: `LandscapeGate` read in full, editor drag/clamps and entry
points traced, the three-generation touch cascade mapped rule-by-rule, and
the menu screens the first audit under-covered inspected at ~390px-tall
landscape. **Where this section conflicts with the table above, this section
wins.** Verified line refs are to the current build.

### N8 · P0 — Three different battle boxes on wide phones (new headline)

Since the dynamic-view change (`829e693`), a >16:9 phone has **three**
different coordinate boxes for what the player sees, touches, and edits:

| Box | Size at 915×412 | Source |
|---|---|---|
| Canvas (game render) | full viewport 915×412, widened logical view ≤1440 | `hybrid.css:6-8`, `runtime.ts:469-471` |
| Battle touch frame | centered fixed 16:9, 732×412 (91px inset per side) | `touch-controls.css:25-37` |
| Editor preview stage | full viewport 915×412 | `touch-controls.css:624-632` |

Consequences, all verified by the defaults in `controls.ts:101-103`:

- **The layout editor is not WYSIWYG on wide phones.** A cluster placed at
  x=12% in the preview (110px from the left edge) renders in battle at
  91px (frame inset) + 12% of 732px (88px) = **179px** — a ~69px drift;
  the combat cluster drifts ~66px the other way. Players tune a layout
  they never actually play with.
- **Default clusters float away from the corners** thumbs rest in:
  move centre 179px from the left edge, combat 194px from the right edge
  (vs 88px/85px from the frame edges on an exact-16:9 phone).
- **P0-2 is reframed, not resolved.** On >16:9 phones the frame inset
  incidentally keeps defaults out of the notch/punch-hole zones. On
  exact-16:9 phones (568×320, 640×360) the frame *is* the viewport and the
  original clipping math holds verbatim (move pad spans −2…138px at 568).
  And the editor can still drag clusters off-frame: `sanitizeClusterLayout`
  clamps centres to x 6–94% / y 14–94% (`controls.ts:179-180`) and button
  offsets to ±320px with **no radius or safe-area awareness** — at scale
  1.4 the 140px pad has a 98px radius, so x=6% on a 568px frame (34px)
  puts 64px of pad off-screen.

**Recommendation:** unify the boxes — battle touch frame becomes `inset:0`
of the canvas shell (the editor preview already is full-viewport, so parity
is restored for free), with `env(safe-area-inset-*)` padding on the frame
and radius-aware clamps in `sanitizeClusterLayout` + editor drag. Migration
note: saved %-layouts shift outward on wide phones (12% of 915 vs today's
effective 19.6% of viewport) — toward the corners, which is the intent; run
it through the `sanitizeTouchLayout` migration pattern (§4) and re-check
exact-16:9 defaults. **Effort: M. Do this before any editor-size work
(P2-2), since editor parity depends on it.**

### N9 · P1 — Hero-select Controls popover clips off short screens (verified)

`.spotlight-controls-pop` (`hero-spotlight.css:265-283`) is absolutely
positioned at `top:64px; right:28px; max-width:440px` with **no max-height,
no overflow, and no rule in the ≤520px phone tier**. Its content is the full
`KeybindingsPanel` (13 bindings in 3 groups, `keybindings.ts:24-38`, plus
Touch-Overlay tabs and the Keys toggle). At 390px viewport height only
~326px remains below `top:64px`; the panel's content (overlay bar + three
group blocks) measures roughly 330–380px before popover padding — the
bottom rows (System/Pause binding, Reset) are pushed off-screen with **no
way to scroll to them**. Inside, the targets are also micro-sized:
keybind buttons ~19px tall (`min-width:44px; padding:2px 8px`, 10.5px font,
`editorial-settings.css:508-521`), overlay tabs/links ~16–17px
(`padding:3px 0`, `:422-453`), Reset ~14px (`:350-358`).

Contrast: the title Settings modal handles short screens correctly —
`.title-modal-editorial` caps at `max-height:90dvh` with `overflow-y:auto`
(`editorial-settings.css:29-31`) — but its rows are small too: graphics
preset tabs ~21px tall (`padding:4px 0 6px`, 11px, `:1088-1093`) and
audio slider thumbs are 12px visuals (`:275-280`).

**Recommendation:** in the phone tier give the popover
`max-height:calc(100dvh - 76px - env(safe-area-inset-top))` + `overflow-y:auto`,
and floor popover/settings hit heights at 36–40px (key-btn, overlay tabs/links,
reset, preset tabs; slider input height ≥30px). **Effort: S. Highest-value
item in Batch A.** (The same panel inside pause→Controls is width-capped at
`min(94vw,680px)`, `editorial-settings.css:618-621`; apply the same floors.)

### Verified verdicts on remaining original findings

- **P0-3/P2-6 (gate) — downgrade P0→P1, scope narrowed.** Gate condition is
  exactly `innerHeight > innerWidth && innerWidth < 1024`
  (`LandscapeGate.tsx:40-44`), mounted globally (`App.tsx:494`) as a fixed
  z-9999 overlay (`hero-spotlight.css:962-973`, padding 28px, no `env()`).
  The phone behaviour is by product decision (2026-12-27) and stands. What
  remains: (a) **no escape exists** — single CTA, no dismiss — so narrow
  desktop windows (500×900) and iPad portrait (820×1180) are hard-blocked
  even though they could scale; (b) the CTA silently no-ops where
  fullscreen/orientation-lock are unsupported — `requestLandscapeFullscreen`
  swallows both errors (`:16-31`) with no feature-detect to hide/relabel it;
  (c) **no grace** — resize/orientationchange/matchMedia all apply instantly
  (`:52-66`), so rotating mid-battle instantly covers the live run.
  Fix: exempt primary-fine-pointer devices (`(pointer:fine)` + hover),
  feature-detect the CTA ("Rotate your device" where unsupported), ~600ms
  debounce before covering battle. **Effort: S–M.**
- **P2-2 (editor) — confirmed, sizes now measured.** Entry requires opening
  Controls/settings first (hero popover `KeybindingsPanel.tsx:129-137`,
  title settings `TitleScreen.tsx:327`, pause `BattleScreen.tsx:586-589`);
  there is **no first-battle hint** (no first-run flag in `TouchControls`/
  `BattleScreen`). Editor bar (`touch-controls.css:634-649`) is top-centre,
  `top:12px` with no safe-area offset. Measured targets: group pills ~18px
  (`padding:4px 10px`, `:705-716`), action minis ~16–17px (`:750-760`),
  Done ~25px (`:676-686`), resize handle 26×26px (`:584-597`), sliders are
  bare native inputs (90px wide, `accent-color` only, no custom thumb,
  `:736-741`). The guidance hint text is *hidden* ≤640px wide (`:776-779`)
  — exactly on the phones that need it. No per-action undo (presets/Flip/
  Reset + per-button Center only, `TouchLayoutEditorBar.tsx`). Drag clamps
  verified radius-blind (see N8). Fix order: N8 parity first, then ≥36px hit
  heights, one-time hint chip in first battle pause, thumb CSS. **Effort: S–M.**
- **P2-1/N5 (CSS generations) — deletion checklist now exact.** Import order
  (`main.tsx:4-12`): `styles.css` → `hybrid.css` → `desktop-hud.css` →
  `touch-controls.css` → spotlight/settings/results/stage-loading/safeguards.
  Dead, by cascade or by gate: (a) `styles.css:7` legacy touch grid entirely
  (cluster "Neutralize legacy corner positioning" reset,
  `touch-controls.css:101-114`); (b) `hybrid.css:43-67` env() corner pads —
  the safe-area code P0-2 wants, currently defeated by import order;
  (c) `hybrid.css` portrait block `:93-109` — unreachable, portrait battle
  is gated (its `.mobile-*` HUD rules are equally unreachable in battle);
  (d) ≤360px (`:116-141`) and ≤300px (`:142-149`) touch-pad/medallion rules —
  same-specificity selectors lose to the later `touch-controls.css` import
  even inside the media query (e.g. 36px direction buttons there never beat
  the cluster system's 38px); (e) ≤500px-height pad transforms (`:84-92`)
  crushed by the neutralize `transform:none`. **Keep** when consolidating:
  the `.mobile-*` HUD small-height rules in those same blocks (hero/stage/
  score HUD shrink, stage-HUD `top:88px` ≤620px at `:110-112`, pause
  position) — different elements, no `touch-controls.css` counterpart, live.
  `desktop-hud.css` 7–9px label rules affect only `DesktopCanvasHUD` and do
  not conflict. **Effort: M (after N8).**
- **P1-1/P1-3 (targets & type) — inventory verified.** Still sub-44px in
  battle: direction buttons **38px** (`touch-controls.css:153-156`), pause
  **36px** min-height (`hybrid.css:36`). Fine as-is: attack 64px, skills
  58px, dash 50px, utility 66×44px (`touch-controls.css:275-313,459-465`).
  Battle micro-type confirmed: medallion label 7.5px (`:376`), attack label
  9px (`:390`), utility custom-icon label 7.5px (`:493`), utility text 8.5px
  (`:523`), key hints 7.5px medallion / 6.5px direction (`:422,442`), HUD bar
  labels 9px → 7px at ≤360px (`hybrid.css:25,121`), score HUD 9px (`:33`),
  combo caption 10px (`:41`). Floors: labels ≥10px, hints ≥8px (or off per
  P1-2), direction buttons 44px, pause 44px height.
- **P1-5 (HUD loops) — confirmed and extended.** `MobileHUD`'s rAF loop
  (`MobileHUD.tsx:115-117`) receives `paused` but never uses it in the loop
  (only the Pause/Resume label, `:186`); every frame it writes ~6
  `textContent`s, 7 class toggles, 4 CSS vars, 3 `aria-valuenow`s and redraws
  the 128×128 portrait canvas with no change-detection. `TouchControls`'
  cooldown loop (`TouchControls.tsx:401-435`) gates only on
  `active` (=`showTouchOverlay`, `BattleScreen.tsx:409`) and `editing`, so it
  also keeps writing identical `--cd-pct`/text values while paused.
  `DesktopCanvasHUD.tsx:348` is the same pattern on desktop. Fix: idle both
  loops when paused, skip unchanged writes, throttle portrait redraw to
  pose-frame changes. **Effort: S–M.**
- **P1-6 (hybrid flip) — confirmed.** `hasTouchInput()` ORs
  `navigator.maxTouchPoints > 0` (`BattleScreen.tsx:56-61`), true on every
  touchscreen laptop; it seeds `useState` (`:106`) and re-runs on **any**
  `touchstart` (`:137`) — one exploratory tap swaps desktop HUD for mobile
  HUD + overlay for the session, and also flips the canvas to full-bleed
  (`hybrid.css:6-8`). Fix: key the *initial* mode on primary pointer
  `(pointer: coarse)`; switch only on sustained touch input, switch back on
  mouse input. **Effort: M.**
- **P2-4 (blur) — confirmed, scoped to battle.** Always-on over moving
  canvas: move pad `blur(8px)` (`touch-controls.css:131`), utility medallion
  `blur(8px)` (`:465`), mobile HUD cards `blur(8px)` (`hybrid.css:15,26`),
  editor bar `blur(12px)` (`touch-controls.css:648`). Menu/settings blurs
  (hero-spotlight 9 rules, settings backdrop blur14/modal blur18) composite
  over static art — leave them. Fix: under `(pointer:coarse)` drop battle
  chrome to blur(4px) or solid `rgba` backgrounds. **Effort: S.**
- **P2-3 (utility placement) — confirmed default-only nit.** All presets put
  utility at x=50%, y=88–91% (`controls.ts:103,113,119`) — bottom-centre dead
  zone in two-hand grip. Movable, so last in queue; if changed, A/B on device
  (right-thumb adjacency risks colliding with the combat arc on short
  frames). **Effort: S.**
- **P2-5/N4 (zoom lock + safe-area sweep) — list completed.** Zoom lock
  unchanged (`index.html:5`). Screens still missing `env()` padding:
  `.title-screen`, `.sload-inner` (short-tier padding `8px 20px 10px`,
  `editorial-stage-loading.css:433-437`), settings backdrop
  (`padding:clamp(18px,3vw,40px)`, `editorial-settings.css:7`), landscape
  gate (28px, `hero-spotlight.css:968`), editor bar top (`:636`). All five
  are one-line `env()` additions inside existing clamp/padding — fold into
  Batch A.

### Updated fix order (supersedes the refined table above)

| Batch | Contents | Effort |
|---|---|---|
| A — menus/overlays (CSS-first) | N9 popover max-height+scroll and 36–40px floors (key-btns, overlay tabs/links, reset, preset tabs, slider inputs); N1 list; N6 pill buttons; N2 two-line clamp; N3 label bump; env() sweep (title, stage-loading, settings backdrop, gate, editor bar) | S |
| B — battle boxes | N8 unify touch frame to canvas box + frame safe-area padding + radius-aware sanitize/drag clamps (+migration); P0-1 joystick pad-only surface in the same files | M |
| C — input correctness | P1-7 reduced-motion block; P1-4 haptics; P1-2 key-hints capability default; P1-6 primary-pointer detection; P1-5 loop idling/write-skipping | S–M |
| D — polish/cleanup | P2-1 consolidation per checklist above (delete dead generations, keep live `.mobile-*` short rules); P2-4 battle blur reduction; P0-3 gate honesty/exemption/grace (now P1); P2-2 editor hint + target sizes; P2-3 utility default A/B | S–M |

Device-matrix additions: editor parity at 915×412 (place cluster at a corner
in preview, compare in battle); Controls popover at 740×360 and 568×320
(bottom rows reachable, Done visible); narrow desktop window 500×900 and
iPad portrait 820×1180 gate behaviour; rotate mid-battle (gate grace);
hybrid laptop single-tap (no mode flip).

## Implementation — 2026-12-27 (all audit batches)

All batches A–D implemented in one change set (279/279 tests, `tsc` clean,
production build rebuilt). Status per finding:

| ID | Status | What shipped |
|---|---|---|
| P0-1 | **Fixed** | Direction buttons are visual-only (`pointer-events:none`); the pad owns every joystick gesture incl. slides starting on a button |
| P0-2 / N8 | **Fixed** | Touch frame unified to the full canvas shell with `env()` safe-area insets (battle == editor preview); `TOUCH_CLUSTER_BOUNDS` radius-aware clamps in sanitizer, editor drag, and save-load migration |
| P0-3 / P2-6 | **Fixed** (P1 scope) | Gate exempts fine-primary-pointer devices, CTA feature-detected ("Rotate your device" where unsupported), 600ms grace before covering, safe-area padding |
| P1-1 / N1 / N6 | **Fixed** | 40–44px floors: direction buttons, pause, editor pills/minis/Done/handle, keybind buttons/tabs/links, preset tabs, download pill, hero header controls, skill chips, mode button, CTA |
| P1-2 | **Fixed** | Key hints default off for coarse-primary devices (`defaultShowTouchKeyHints`), stored preference always respected |
| P1-3 / N3 | **Fixed** | Battle labels floored at 10px (hints 8px, smallest-tier HUD 9px) |
| P1-4 | **Fixed** | `navigator.vibrate` ticks on skill/ult press and ult-ready transition (guarded; no-op on iOS) |
| P1-5 | **Fixed** | MobileHUD + TouchControls loops idle while paused, unchanged text writes skipped, portrait redraw throttled to ~10fps (desktop HUD same idle/throttle) |
| P1-6 | **Fixed** | Initial mode from primary pointer; touch switch needs sustained input (2 taps <1.5s), mouse switches back |
| P1-7 | **Fixed** | `prefers-reduced-motion` block: ult pulse off (static ready glow remains), transitions shortened |
| P2-1 / N5 | **Fixed** | Deleted dead generations: `styles.css` legacy touch grid + remnants, hybrid corner pads, portrait block, ≤300px block, ≤500px-width utility rule, ≤360px pad rules — live `.mobile-*` HUD rules kept |
| P2-2 | **Fixed** (sizes/hint) | One-time first-pause hint chip → Controls; editor hint stays visible on small phones; ≥36px editor targets + slider thumbs. Per-action undo deferred (outside refined fix list) |
| P2-3 | **Deferred — device A/B** | Utility default stays bottom-centre: moving it right collides with the combat arc on 568px frames at large scale (verified from radial geometry); needs on-device feel check before changing a shipped default |
| P2-4 | **Fixed** | Coarse-pointer battle chrome blur 8px → 4px (move pad, utility medallion, HUD cards) |
| P2-5 / N4 | **Fixed** | Viewport zoom lock now applies only in battle (menus allow pinch-zoom); `env()` padding added to title, stage-loading, settings backdrop, gate, editor bar |
| N2 | **Fixed** | Skill detail clamps to 2 lines on phones |
| N7 | **Device check pending** | Wide-view top-band HUD overlap — validate on the §5 matrix |

**Post-merge correction:** the first N8 build broke cluster placement on
phones — a high-specificity `desktop-hud.css` rule docked the touch frame as
an auto-height strip at the bottom, previously masked by the deleted 16:9
frame rule. Fixed same day by converting that rule to the full-shell
safe-area frame. Lesson recorded: grep *all* stylesheets for the frame
selector before deleting an overriding rule (P2-1 cascade hazard).

Migration notes: saved %-layouts shift outward on >16:9 phones (frame is now
the full viewport — the N8 intent) and radius clamps pull in any cluster that
would extend off-frame on load. Default layouts are unaffected on 16:9-class
frames except 1–2px sanitizer nudges on the smallest screens.

---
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
