# Shadow Breath — Mobile/Tablet Android Performance Assessment & Recommendations

**Scope:** Shadow Breath only — Snake is explicitly excluded from this development
(user direction) and no Snake files are touched. Pass-1 changes are gated to
coarse-touch (phone/tablet) devices; the desktop path is intentionally unchanged
(see §4). Pass-2 items (§8) are either mobile-gated or behaviour-preserving
refactors (code-splitting, allocation reuse) verified desktop-identical by tests.
**Method:** static code audit of the runtime, renderer, asset loader, menu/title
loops and CSS, plus bundle measurement. No physical Android device was available
in the build environment, so frame-time/thermal numbers below are **calculated
from pixel and draw budgets**, not measured on hardware. §6 lists what to verify
on a real device.

---

## 1. Assessment (before this pass)

| Area | Finding | Why it hurts on Android |
|---|---|---|
| Device detection | `detectRecommendedGraphicsPreset()` looked only at `hardwareConcurrency` + `deviceMemory`. | An 8-core phone with a weak Mali-G52 GPU was classified "capable" → `mobile` preset. `deviceMemory` is Chrome-Android-only; Firefox Android reports `undefined` → assumed mid-tier. |
| Form factor | Phones and tablets were lumped together for art, but tablets got the **desktop canvas ceiling** (2560×1600 ≈ 4.1 Mpx). | 246 Mpx/s of fill at 60fps is the #1 heat source on Mali/Adreno tablets. |
| Adaptive governor | Degraded 1 level per 90 slow frames (≈1.5 s), recovered per 600. Never dropped the frame cap. | A thermally throttling phone sat in a slideshow for up to ~6 s before reaching the resolution floor. |
| Menu/title idle loops | 7 hero portrait canvases + dossier figure + ambient particles + title particles all ran `requestAnimationFrame` at **display rate** (90/120 Hz on modern phones), DPR up to 2. | The menu — where players idle for minutes — could cost more battery than the fight at 30fps. |
| Renderer | 58 gradient constructions, 27 additive (`lighter`/`screen`) passes, 95 `shadowBlur` sites (already neutred when glow is off). Banner scrim/rule and backdrop-cover shade gradients were re-created **every frame**. | Per-frame allocation churn + extra blend passes force CPU raster/GC pressure on low-end devices. |
| Assets | Phones already used ½-size atlases + ⅔-size backdrops. Tablets used full-size backdrops (~16 MB decoded RGBA each). No `fetchpriority`, so background waves competed with boot art. | Tablet tab-memory ceiling; background preload could starve the stage actually loading. |
| Bundle/CSS | Single JS chunk (862 KB, ~250 KB gzip) + 223 KB CSS; all screens eagerly imported. ~50 `backdrop-filter` rules. | Slower first paint on 4G; backdrop blur is a known mobile compositing cost (not changed this pass — see §5). |
| Already good | Mobile preset (glow off, DPR 1.5), 60/30 fps frame gate, paused/game-over single-paint freeze, HUD 20 Hz throttle, backdrop pre-scaling cache, `-mobile.webp` variants, service-worker persistent cache. | Kept as-is; this pass builds on it. |

## 2. What was implemented (mobile/tablet-only)

### 2.1 Real device profiling — `src/game/mobilePerf.ts` (new)
- **GPU tier** from `WEBGL_debug_renderer_info` (Mali-G31/G52/G57/G71, Adreno ≤640 → `low`; Mali-G57/G68, Adreno 640–740 → `medium`; Adreno 7xx/8xx, Immortalis, Mali-G7xx → `high`). Unknown → `medium`, never optimistic `high`.
- **Form factor:** phone (short side < 500 CSS px) vs tablet (≥ 500) vs desktop (fine pointer).
- **Canvas pixel budget** per tier — phone low 960×540 (0.52 Mpx) · phone medium 1280×720 (0.92 Mpx) · phone high 1600×900 (1.44 Mpx) · tablet low 1600×1000 (1.6 Mpx) · tablet medium 2200×1240 (2.7 Mpx) · tablet high 2560×1440 (3.7 Mpx). Desktop ceiling unchanged (4.1 Mpx).
- Save-Data / 2G–3G / `prefers-reduced-motion` count as constrained → `low` preset.
- Fully unit-tested (`mobilePerf.test.ts`, 15 tests) with injected environments.

### 2.2 Runtime — `src/game/runtime.ts`, `graphicsSettings.ts`
- `syncCanvasResolution()` now clamps the backing store to the pixel budget (aspect-preserving) and to 1920×1080 on touch devices. Desktop clamp (2560×1600) untouched.
- Governor reacts **2× faster on mobile** (45 frames to degrade, 300 to recover) and, at degrade level ≥ 3, drops the loop to **30fps** (`effectiveFrameCap`) — halving fill-rate heat when thermally bound. Desktop keeps 90/600 and never auto-drops the cap.
- **Screen Wake Lock** requested while a mobile run is active (released on pause-background/destroy), so Android no longer dims the screen mid-battle. Best-effort; unsupported browsers unaffected.

### 2.3 Renderer — `src/game/renderer.ts`
- Additive-blend helpers (`additiveOp()`/`screenOp()`) return the original `lighter`/`screen` when glow is on (desktop) and fall back to `source-over` when glow is off (mobile/low presets). Applied to the hottest per-frame draws: atlas placements, minion VFX bursts, Hana skill effects, preview VFX. One-shot intro/death scenes keep additive passes.
- Backdrop-cover shade and wave-banner scrim/rule gradients now use the existing `cachedGradient` cache instead of being rebuilt every frame.

### 2.4 Assets — `src/game/assets.ts`
- **Tablets now use the ⅔-size mobile backdrops** (invisible under the dark shade; halves decoded RGBA per stage). Full-size atlases retained on medium/high tablets; low-GPU tablets also get mobile atlases via the profile.
- `fetchpriority`: boot/foreground art `high`, background preload waves `low`, so later stages never starve the fight that is loading.

### 2.5 Menu/title idle cost — `MainMenu.tsx`, `TitleBackdropParticles.tsx`
- Title particles: 30fps + DPR 1.5 cap on touch (was display-rate, DPR 2).
- Hero portrait slots (7 canvases): ~20fps, staggered per hero so they don't repaint in the same tick.
- Dossier hero figure + skill previews: 30fps on touch (cast timing unchanged — elapsed derives from the rAF timestamp).
- Menu ambient particles: 42 → 24 dots, DPR 1.5, 30fps on touch.
- Desktop keeps the original every-frame loops (240fps gate = display rate).

## 3. Expected impact (calculated, worst-plausible cases)

| Metric | Before | After (mobile) | Δ |
|---|---|---|---|
| Canvas ceiling, low-GPU phone | 4.10 Mpx | 0.52 Mpx | −87% fill pixels |
| Canvas ceiling, mid phone (Pixel-class) | 4.10 Mpx | 0.92 Mpx | −78% |
| Canvas ceiling, mid tablet | 4.10 Mpx | 2.73 Mpx | −33% |
| Menu portrait repaints @120Hz display | 120/s × 7 canvases | ~20/s × 7 | −83% |
| Title particle repaints @120Hz | 120/s | 30/s | −75% |
| Time to reach governor floor (4 levels) | ~6 s of <38fps | ~3 s, then 30fps cap | playable sooner, less heat |
| Per-frame gradient allocations (banner/cover) | 3/frame | 0 (cached) | less GC |

Typical phones were already below the old ceiling thanks to DPR 1.5, so real-world
gains concentrate on **tablets, DPR-3 phones, and low-GPU devices in long sessions**
— exactly where thermal throttling bites. The menu/title throttles help every
Android device immediately.

## 4. Desktop separation guarantee
- Fine-pointer devices get the desktop profile verbatim: `high` preset, 4.1 Mpx
  budget, DPR cap 1.5, governor 90/600, HUD every frame.
- Additive helpers return `lighter`/`screen` whenever glow is enabled (the desktop
  presets), so desktop frames are pixel-identical.
- Menu/title throttles only engage for coarse-touch devices.
- Verified by `graphicsSettings.test.ts` + full suite (680 tests, 58 files, all passing).

## 5. Recommendations status

1. **Measure on real hardware** (see §6) — still outstanding: Mali-G52/G57 entry
   phones and a Galaxy Tab A-series. Confirm the pixel budgets feel sharp enough;
   tune §2.1 numbers. (Needs physical devices; cannot be done in CI.)
2. **Code-split the screens** — done in pass 2 (§8.1).
3. **Audit `backdrop-filter`** — done in pass 2 (§8.2).
4. **Simulation allocations** — done in pass 2 (§8.3).
5. **Atlas eviction on low-memory devices** — done in pass 2 (§8.4). (Decode-at-
   display-size already existed via phone `-mobile.webp` variants + backdrop
   pre-scaling; low-GPU tablets now also take mobile atlases via §2.1.)
6. **Audio HEAD probing** — done in pass 2 (§8.5).
7. **Snake** — excluded from this development by user direction; not addressed.

## 6. On-device verification checklist
- [ ] Chrome Android (Pixel-class + one Mali entry phone): Settings → Graphics shows
      the expected preset; enable "Show FPS" for a 2-minute Boss 5 fight.
- [ ] Galaxy Tab: chapter map → stage 3 backdrop sharpness acceptable at ⅔ size.
- [ ] 10-minute continuous play: no progressive slowdown (thermal governor engages
      and recovers), screen does not dim (wake lock), device stays warm-not-hot.
- [ ] Airplane-mode relaunch: service worker serves the new split bundle (entry
      `index-DWj9tg6I.js` + `vendor-*.js` + lazy screen chunks under `assets/`, all
      cache-first); no stale-cache black screen. Open menu + start a battle offline
      to exercise the lazy chunks.
- [ ] Desktop Chrome/Firefox regression: visuals identical, FPS counter unchanged.

## 7. Verification performed here
- `npm run typecheck` — pass.
- `npm test` — 716/716 pass (59 files; count after merging #88's Kitsune/sprite-audit tests), incl. 17 `mobilePerf` tests, pass-2 atlas
  eviction tests, pass-2 music-manifest tests, emergency-governor tests, the
  Chapter-5 Kitsune FX-budget tests (particle scale + sheet-size scaling), the
  black-matte additive-blending regression tests and the hero-crisp test.
- `eslint` on touched files — 0 errors (repo-wide warnings are pre-existing).
- `npm run build` — pass; `dist/` regenerated (split chunks, see §8.1) and is
  committed for GitHub Pages.

## 8. Pass 2 — implemented follow-ups (Shadow Breath only; Snake untouched)

### 8.1 Code-split screens + stable vendor chunk
- `App.tsx`: MainMenu, BattleScreen, SettingsOverlay and the touch-layout editor
  are `React.lazy` chunks behind `Suspense`; Title stays eager (first paint).
  `isRecordEligible` moved to `src/game/recordEligibility.ts` (re-exported from
  simulation.ts) so the entry chunk no longer statically pulls in the simulation.
- After boot lifts, the lazy chunks are warmed on `requestIdleCallback` during
  title idle time, so menu/battle entry shows no fallback flash.
- `vite.config.ts`: `manualChunks` puts React/ReactDOM/scheduler in a stable
  `vendor` chunk that survives app deploys in the SW shell cache.
- Measured: first-load JS 890 KB / 254 KB gzip (single chunk) → entry 176.7 KB +
  vendor 223.1 KB = 399.9 KB / 123.7 KB gzip (**−51%**), CSS 230.9 KB / 42.1 KB gzip.
  Deferred: MainMenu 37.5 KB, BattleScreen 106.1 KB, shared simulation 160.5 KB,
  StageLoadingScreen/renderer 159.0 KB, Settings 16.0 KB, TouchControls 13.3 KB
  (gzip 1.1–43.9 KB each). The >500 KB chunk warning is gone.

### 8.2 `backdrop-filter` audit (~50 rules)
- Coarse pointers: blur dropped entirely over the live canvas (pause overlay,
  mobile/desktop HUD cards, touch pads/medallion, FPS badge) and over full-screen
  veils/large menu cards (backgrounds are 0.86+ alpha, so nothing visually
  changes); title buttons get a slightly deeper background to compensate.
  Small menu chips are capped at `blur(4px)` (was 8–16px).
- Keyed off `data-gfx-preset` too: `low` drops the same blurs on any pointer;
  `mobile`/`medium` drop canvas overlays. High/ultra desktop glass is untouched.
  Rules live at the end of `touch-safeguards.css` (last import) + the touch-controls
  coarse block now sets `none` instead of `blur(4px)`.

### 8.3 Simulation allocation reuse (`simulation.ts`)
- `retainInPlace()` replaces per-tick `arr = arr.filter(...)` sweeps: expired
  effects, expired boss hazards, dead-enemy sweeps, Hana projectile clear,
  crackling-barrage shot burn, seismic-counter effect drops, decoy removal —
  zero array allocation per tick, order and side effects preserved.
- `nearestBy()` replaces `filter().sort(cmp).slice(0,n)` target selection
  (previously hypot() was recomputed O(n log n) times per call in comparators):
  spirit-lattice primary/pack (called by the renderer every frame), chain-spark
  candidates, crackling-barrage arcs, blossom-snare lock, aegis attacker,
  Grimm assist targeting, and the per-enemy-per-tick decoy-taunt scan (which
  allocated two arrays per enemy per tick even with zero decoys).
- Farthest-target scan (Spirit Bloom) and the living-echo/living-mob and barrage
  tick-frame counters are now single-pass loops with no allocations.
- Emergency FPS floor (mobile only): if the smoothed frame time stays ≥44ms
  (the runtime clamps samples at 50ms, so a loop collapsed to ~9fps saturates
  the EMA just under 50) for 13+ frames, the governor jumps straight to
  MAX_DEGRADE_LEVEL instead of taking ~15–20s of slideshow to walk there;
  level 4 on mobile also halves effect particles and drops damage numbers.
  The normal degrade threshold is now budget+9.4ms, which stays reachable at
  a 30fps cap under the 50ms clamp (the old ×1.56 form needed 52ms there —
  unreachable, so low-preset phones never degraded). This bounds the
  *duration* of a collapse; it cannot guarantee a frame rate (see §9).
- Real-device retune (Camon 20 Pro 4G report): a Tecno Camon 20 Pro 4G
  (Helio G99 / Mali-G57 MC2) reported sustained ~9fps at the medium
  profile. Mali-G57 now classifies as **low** (low preset, 960×540 phone
  budget, 30fps cap), a governor **level 5** hard floor was added
  (still-collapsed at level 4 → 0.5× scale, 480×270 min canvas on mobile),
  and migration **wave 3** moves existing auto-mobile/medium saves on
  reclassified-low devices to Low once (marker-gated; deliberate
  High/Ultra untouched, manual re-pick sticks). Affected profile is
  unit-tested with the Camon 20 Pro 4G environment. Pending on-device
  retest of the new build.

### 8.4 Low-memory hero-atlas eviction (`assets.ts`, `BattleScreen.tsx`, `renderer.ts`)
- `releaseInactiveHeroAtlases(active)` drops every other hero's main, state and
  VFX atlases (clearing `src` so decoded RGBA is collectible) on low-memory
  devices at battle start — a 2048² atlas is ~16.8 MB decoded, six inactive
  heroes ≈ 100 MB. Desktop (non-low-memory) is a no-op.
- Safety: `drawCharacterPreview` now self-heals via `requestAtlasArt` (the same
  pattern boss draws already used), and `requestAtlasArt` forgets keys whose
  load succeeded so an evicted atlas (menu portraits after a battle, Dojo clone
  heroes) can be re-requested from the SW cache. Failed keys stay remembered,
  so a missing file still cannot storm per-frame requests.

### 8.5 Audio probing via shipped manifest (`dungeonMusic.ts`)
- The build-generated `sw-manifest.json` already lists every shipped music file.
  One cached fetch of it now decides m4a-vs-mp3 per scene with **zero HEAD
  requests** (was up to 10 on first visit). If the manifest is unreadable
  (dev server, offline first visit), the previous HEAD-probe chain runs as
  fallback. Covered by 4 new unit tests; existing probe tests updated for the
  manifest-first order.

## 9. Can this guarantee FPS never drops to 9?
No — and no web game can honestly promise that on arbitrary Android hardware.
What the current build does is make a *sustained* 9fps collapse on a
supported device very unlikely and short-lived: per-device pixel budgets
(up to −87% fill pixels on low-GPU phones), glow/additive-blur/CSS-blur
passes off, 30fps cap + resolution floor on thermal throttle, HUD at 20Hz,
atlas eviction against memory-pressure kills, and now the emergency floor
above (max degrade within ~1–2s of a collapse, gradual recovery).
Update: a sustained-~9fps report did arrive from a Tecno Camon 20 Pro 4G
(Mali-G57 MC2), prompting the retune in §8.3 (G57→low, level-5 floor,
wave-3 save migration). That retune is test-verified but **not yet
device-verified** — it needs a retest on the Camon with the new build
(preview branch, not GitHub Pages main). Residual ways to still see
~9fps even after the retune: (a) hardware below the assumed floor
(e.g. a heavily throttled 2019 Mali-G31 device in a battery-saver mode,
where even the minimum simulation+raster work per frame exceeds the
budget at the lowest settings); (b) transient stalls — atlas decode, GC,
spawn bursts — which can spike a single frame to hundreds of ms and dip
any 1-second FPS window without the gameplay loop sustaining that rate;
(c) the user manually selecting Ultra/High on a weak phone (the governor
and pixel budget still engage, but from a higher starting point);
(d) OS/browser behaviour outside the page's control (background CPU
limits, thermal clock caps, tab pressure). If sustained 9fps is observed
on a specific device, reproduce it with Settings → Show FPS on, note the
device/GPU tier and preset shown, and the remaining dials are: lower the
pixel budgets in `mobilePerf.ts`, or add a level-5 floor (0.5× scale,
particles off entirely).


**Chapter 5 follow-up (real-device report: “in chapter 5 it dropped to 3 fps”,
same Camon 20 Pro 4G / Mali-G57).** Chapter 5 is the Kitsune boss — the heaviest
draw load in the game — and the static audit found the remaining per-frame costs
concentrated there, all now gated to the glow-off (mobile/low) path so desktop
rendering is unchanged:

- **Skill sheets**: Kitsune's six VFX sheets blit at 480–980px every frame of an
  attack. With rich effects off they now render at 72% size (55% at the
  emergency floor) — they are decorative overlays on the procedural hazards
  that carry the hitboxes, so gameplay readability is unchanged.
- **Hazard/projectile gradients**: fox-fire pillars, phantom thrusts, soul
  wisps (30+ live during the Requiem surge) and caster projectiles built fresh
  `CanvasGradient`s per hazard per frame. Glow-off they are solid fills now.
- **Boss intro/death cinematics**: full-screen vignette/beam/scorch gradients
  were allocated per frame and blended additively even with glow off. They are
  cached per boss/size (envelope via `globalAlpha`) and use the same
  source-over fallback as the fight path.
- **Smoothing**: battle-path sprite blits forced `imageSmoothingQuality =
  'high'`; glow-off they use `'low'` (the boss-atlas path already did).
- **Governor reaction time**: the frame EMA clamps samples at 50ms, so a true
  333ms (3fps) frame looked like ~18fps to the emergency floor and took
  seconds of slideshow (at 3fps, ~15 rendered frames ≈ 5s) to bottom out. A
  severe-frame streak (≥100ms drawn frames; 3 → level 4, 6 → level 5, reset by
  any healthy frame or tab pause) now reaches the floor within ~1–2s of
  wall-clock collapse. Low-tier phones also get a hard floor dial set
  (30fps cap, low combat VFX, ambient off, DPR 1.0, renderScale ≤ 0.8)
  regardless of the picked preset, and `burst()` particle spawns scale down
  at degrade ≥4.
Test-verified (692/692) but, again, **not device-verified** — retest Chapter 5
on the Camon with Show FPS on. If it still collapses, the badge's
`draw Xms · sim Yms` split is the next diagnostic: draw-bound points at the
sheet/hazard raster above; sim-bound would point at particle/enemy counts.

**Black-background demon sprites (follow-up report).** On glow-off devices the
mobile additive fallback (`additiveOp()`/`screenOp()` → `source-over`) was also
routed to sheets that are *opaque pure-black art with no alpha channel* — all
18 minion VFX sheets (attack bursts and the row-3 defeat bursts, hence demons
dying inside a black square), the Arachnid and Kurokage boss sheets, and the
Kurokage projectile sheets. Pixel inspection confirmed those 31 sheet families
(62 files with mobile variants) are the only alpha-less sprites besides the
backdrops; every body/hero/Kitsune sheet already carries real alpha. Those
draw sites now composite with `'lighter'`/`'screen'` unconditionally — for
black-matte art the blend is correctness, not a glow effect — while
transparent sprites and procedural glow keep the cheap source-over fallback.
Regression tests pin the composite op used for a minion defeat burst and an
Arachnid boss sheet on the Low preset.

**Stage 6 (Arachnid) 7fps follow-up + hero crispness on Low.** Stage 6's boss
sheets are the other opaque black-matte family: 680–920px screen-blended
cataclysm/attack mattes every frame of an attack. They now shrink with the
same mobile FX scale as the Kitsune sheets (72% glow-off, 55% at the emergency
floor) inside `drawBossAtlasFrame`, and minion bursts draw at most the 12 most
recent at the same scale — the procedural hazard shapes still carry hitbox
readability at full size. Separately, the hero sprite itself was being
downscaled with the glow-off `'low'` image-smoothing filter; both hero
branches now force `'high'` smoothing even on Low (one blit per frame is
negligible next to the boss sheets). Honest limit: smoothing quality fixes
the atlas downscale step, not the backing-store resolution — on Low the whole
scene still renders at the governor's pixel budget, so the hero is crisper at
the edges but the frame is not 1080p. Raising the Low render scale instead
would spend the Stage-6 frame budget that is already exhausted.

**Hero Sprite Quality dial (follow-up).** “Crisp hero” is now its own setting
(Settings → Graphics → Hero Sprites), independent of the scene preset and the
adaptive governor: `crisp` (default on every preset — high-quality smoothing
**plus** the full-resolution hero/state atlases on phones, so the hero art is
not the half-res mobile variant), `balanced` (high smoothing, standard
half-res phone art), and `performance` (cheap `'low'` smoothing, standard art,
for a struggling device). Switching presets preserves the dial; Reset restores
`crisp`. Old saves without the field default to `crisp`, continuing the
always-crisp behaviour above. First device test showed the flaw in that split: on a low-tier phone the
DPR cap (forced 1.0) + renderScale cap (≤0.8) + 960×540 pixel budget shrank
the backing store so far that the browser's upscale to the physical screen
blurred the crisp hero art away — Crisp looked identical to Balanced.
So Crisp now also lifts the *effective* resolution caps: DPR cap raised to
3× (the device's native DPR), renderScale floored at 1.0, and the pixel
budget ceiling raised to the sizer's mobile max (1920×1080) — applied to
the runtime's effective copy only, never to the saved settings. The
emergency governor still wins, but only at the hard floor: at degrade
level ≥ 5 Crisp yields and the old resolution floor applies completely.
Levels 2–4 keep the DPR lift and scale the lifted renderScale down
(×0.8 / ×0.65) — yielding already at level 4 made Crisp vanish within
seconds of any borderline fight (level 4 engages after just three
≥100ms frames), i.e. the settings barely benefited during gameplay
itself, only in menus/light scenes. Balanced/Performance keep respecting every cap. The cost
is honest: Crisp is a whole-frame fill-rate increase (up to ~3× the pixels
of the low-tier budget) plus the full-res atlas memory (twins evicted with
the hero/state atlases) — that is the opt-in the dial now actually offers.

**Loading → home layout pass (mobile only).** The boot/title loading screen's
narrow and short-landscape padding queries were overriding the base
safe-area-aware padding with fixed values, so notch/gesture-bar insets were
lost on phones; they now add `env(safe-area-inset-*)` again (zero on
desktop). On coarse-pointer short landscape the loading stack (file
checklist + art-download rows) could exceed the visible title area and clip
under `overflow:hidden`; the content column now scrolls internally (still
centered when it fits), the description hides while loading, and the
checklist viewport shrinks. On the home screen the dossier gained the same
internal-scroll safety net the stage panel already had, so the CTA can no
longer slide under the dock on very short screens, and coarse-pointer
header/panel tap targets rose 40px → 44px. Desktop layout untouched.

**Pre-battle loading, stage intro, and HUD customization (mobile only).**
The battle LoadingScreen's edge strips had no safe-area padding at all —
coarse pointers now add `env(safe-area-inset-*)` on the sides/bottom so the
tip/bar/status clear the gesture bar and notch. The stage-intro column
(`space-between` under `overflow:hidden`) gained an internal-scroll safety
net on coarse-pointer short landscape so the progress tip cannot clip away
on very short sideways screens. In the touch-layout editor, the
short-landscape slim strip was secretly overridden by the later
coarse-pointer 48px tap-target block (later rule wins), wrapping the bar
tall over the buttons being dragged; the landscape rules now use higher
specificity at a 36px compromise, sliders widen, and the bar width is capped
inside the left/right safe areas.

**Title/home art balance.** From a device screenshot at 744×408: the left
scrim was so heavy that the left two hunters were buried under it, the
splash art's baked-in bottom title collided with the bottomline links, and
the top-right topline text sat on bright flames. The side gradient now
relaxes earlier (`.74` at 34% → `.28` at 64%), the bottom gradient darkens
the baked-title zone (`.92` at the very bottom) behind the links, topline/
bottomline text gains a soft shadow, and the short-landscape action column
narrows slightly (44vw) to clear the centre figures. Coarse-pointer
bottomline buttons get 44px tap targets.

**Results / stage-intro / layout-editor compacting (device screenshots).**
At 736×337 the victory screen's no-scroll landscape tier still overflowed
internally: the NEW RECORD badge wrapped onto the next stat row, subtexts
wrapped into neighbours, reward name/tag/amount squeezed, and the app gear
button sat on the Spoils header. Values/badges now stay on one line
(`flex: 0 0 auto`, `white-space: nowrap`), labels/subtexts/reward names
truncate gracefully, section heads clear the gear, stat hairline tracks
hide at ≤380px tall to reclaim row space, and the scroll column top-aligns
so tall content scrolls instead of clipping. The stage-intro bottom stack
(cancel + status) overflowed at 376px — figures shrink slightly, the pill
slims, and the column scrolls internally. The touch-layout editor bar cap
rose 560px → 720px in short landscape so its controls pack into two rows
(~100px) instead of wrapping three rows over the playfield (~185px).

**Title actions row (short landscape).** On mobile landscape the three
title actions (New Game / Continue / Endless Survival) stacked into a tall
column (~150px with gaps) that sat on the art. In short landscape they now
form one short row (40px tall, compact type/arrows to fit "Endless
Survival"), freeing ~110px of vertical space so the title block breathes
and the splash art shows around it. The loading panel keeps its column;
tall/portrait layouts keep the stacked column with large tap targets.

**Touch layout editor: collapsible panel + Dash to Utility.** Device shots
showed the editor panel covering the combat cluster (ULT hidden behind the
panel edge) so the group could not be grabbed. The panel now collapses —
via a header toggle, and automatically while any cluster/button is being
dragged (restoring its prior state on release) — leaving a slim pill
(title/toggle/Done). Dash also moves from the combat radial arc to the
Utility cluster (Jump/Heavy/Dash) on touch; its descriptor group stays
`radial` for the shared desktop HUD, radial arc slots are now keyed by
button so skills/ult keep their positions, cooldown tracking follows it
into the utility set, and saved per-button offsets carry over by slot id.

**Title row spacing tune.** The first cut of the one-row title actions felt
cramped in device shots: 10px gaps, equal thirds, and "Endless Survival" +
its arrow squeezed edge-to-edge. Short-landscape gaps are now 18px, buttons
46px tall with roomier padding/type, and widths are proportional
(0.85 / 1 / 1.35) so the long label gets the room it needs while the row
stays on one line; the description also gains bottom margin above the row.

**Why touch scrolling/swiping felt heavy.** Three compounding causes: (1)
the touch safeguard's `touchmove` listener is non-passive on `window`
(required for its edge/overscroll guards), so Android Chrome cannot scroll
on the compositor thread and routes every move through JS — and that
handler ran three `closest()` DOM walks per move plus `getComputedStyle`
walks per ancestor on touchstart. Target classification is now cached once
per gesture and the scrollable check is dimensionally gated. (2) Animated
blurred backdrops behind scrollers (`vres-backdrop-art` breathing over
`blur(18px)`, the stage-intro ken-burns) repainted every frame during
scroll — frozen on coarse pointers. (3) Horizontal rails (boss-rush rail,
stage grid, update-stack wrap) lacked `touch-action: pan-x`, so the browser
waited to disambiguate gestures; they now declare it (the real stage-intro
scroller `.sload-inner`, `.spotlight-dossier` and `.vres-lords-list` also
joined the vertical pan list). Finally, the Hero Updates stack's scroll
handler read `offsetWidth` and set state per scroll event — now
rAF-throttled. The non-passive listener itself stays (it powers the
edge-back and pull-to-refresh guards); making it passive + CSS-only
overscroll would be a bigger behavior change, held in reserve if this
still feels heavy on device.

**Title buttons above the description (short landscape).** In device shots
the one-row actions sat below the description, pinning the text block
against the bottom row. In the ready state the row now moves above the
description (buttons just under the subtitle, description last in the
column, via flex `order` — the loading panel and portrait/desktop layouts
are untouched), and the short-landscape size caps that were compensating
for the old stacking are lifted a notch (title `11vh`/54px, description
12.5px; ≤420px: `10.5vh`/46px, 11.5px) so the title and description can
grow naturally now that they are no longer sandwiched around the row.

**Results screen mobile redesign (landscape phones).** Device shots showed
the desktop 3-column victory layout crushed into phone width: the centre
column was ~300px, so the score gauge overlapped the combat-profile header,
stat labels truncated into neighbouring columns, the "New Record" badge
collided with rows below, and the spoils/EXP block ran under the settings
gear. The landscape-phone tiers now use a two-row arrangement instead of the
no-scroll squeeze: hunter spotlight (portrait, rank seal, identity) shares
row 1 with Stats, which gets the full remaining width — gauge and combat
profile side by side, the seven stat rows as a two-column grid — and
Spoils + Hunter Progression take a full-width row below (spoil rows in two
columns, XP block beside them). The page scrolls cleanly on the overlay
with the action bar still pinned fixed at the bottom; every label/value
truncates or wraps inside its own cell, so overlaps are structurally
impossible. Portrait, tablet, and desktop layouts are unchanged.

**Title screen element removal + order (all devices).** Per device-shot
feedback using a numbered element map: the seal icon (影 mark) and the
"THE NIGHT IS NOT YOURS" eyebrow line are removed from the title screen on
every viewport — the big title is now the first element in the column. The
short-landscape buttons-above-description swap from the previous change is
reverted: top-to-bottom order is big title → subtitle → description just
below it → button row, with the row sitting above the bottom tagline
("SIX HUNTERS. ONE FRONTIER."). Removing the seal/eyebrow also frees ~45px
in short landscape, so the taller title/description caps keep breathing
room.

**Taller results hero (landscape phones).** The results MVP portrait was a
280×280 canvas displayed at 92px (64px on the shortest phones), so the
figure inside it read tiny next to the rank seal — unlike hero selection,
which draws on a 512×512 canvas at up to ~470px tall. The results portrait
now uses the same 512 buffer and the stage grows to 180px (≤440px: 156px;
≤380px: 124px) with a wider hunter column (208px / 192px), so the hero
stands at selection-like presence while the stats column keeps the full
remaining width. Rank seal scaled up slightly to match (44px).

**Title buttons semantics: ENTER / CONTINUE / ENDLESS SURVIVAL.** The old
"NEW GAME" button (which never actually reset anything) is now **ENTER**:
it opens Story mode with the first hunter (Yuki, head of the roster order)
preselected. **CONTINUE** keeps its previous meaning made explicit — last
played hero + mode (`save.char` / `save.mode`, already the menu defaults).
**ENDLESS SURVIVAL** now carries a one-shot entry intent
(`startSelectingStage`) so the menu opens with the arena/wave selector
already visible instead of the hunter dossier; MainMenu consumes and
clears the intent on mount, so returning from battle later still lands on
the dossier as before.

**Yuki skill sounds + voice lines (first hero pass).** Her combat audio was
rebuilt around a single tunable spec block (`YUKI_SFX` in `audio.ts` — edit
values there to retune; other heroes keep their existing recipes). Katana
Slash now climbs in pitch per combo step (`playBasic` takes the combo step
from the runtime); Frost Crescent gained a travel shimmer + chill crackle
ticks; Glacial Spire fires five staggered eruptions synced to the spires;
Blizzard Tempest runs a real sustained 3s storm bed (looped noise through a
wandering bandpass, auto-stops with the skill, torn down on battle exit /
mute); Glacial Nova has a charge riser into a sub-boom + ice-shatter
cascade, and a crystal chime now marks Shadow Art reaching full. Voice:
10 generated lines (`public/resources/voice/yuki/`, ~13–24KB each) —
select (×2), battle start, each skill cast (×2 variants), and the Nova
line synced to the boom — played through a dedicated channel with a 1.5s
global cooldown, random variants, lazy preload on first use, and the
master mute / SFX switch respected. Basic attacks stay unvoiced.

Device feedback after the first pass: the skill SFX sat too quiet under
voice/music on phone speakers, and the calm cast deliveries read flat.
Skill-layer volumes in `YUKI_SFX` roughly doubled (slash ping 0.02→0.05,
spire rumble 0.05→0.11, Tempest storm bed 0.05→0.11, Nova sub 0.075→0.14),
skill voice lines got their own lower channel (`voice.skillVolume` 0.38 vs
0.7 for select/battle-start), and the seven cast lines were re-recorded
with fierce delivery ("Frost Crescent — tear through them!", "Glacial
Spire — rise and impale them!", "Freeze to death! Glacial Nova!"). Select
and battle-start lines keep the calm identity delivery. All still retunable
from the one spec block.

**Voice volume control.** Settings → Audio gained a dedicated **Voice
Lines** slider (`AudioSettings.voiceVolume`, default 100%, persisted in the
save and clamped by `sanitizeAudioSettings`). Playback scales each line's
spec volume by `effectiveVoiceMultiplier` (master × voice slider, gated by
mute/SFX-enable like other voice playback), and releasing the slider
previews Yuki's select line at the new level. SFX slider changes alone no
longer affect voice loudness beyond the on/off gate.

**Asian voice pass.** The user rejected the original British-sounding Yuki
voice and selected an Asian (Indian English) voice instead; all 10 lines
were re-recorded with it (same texts/delivery guide), including the pending
`spire-1.mp3` replacement ("Glacial Spire! Rise from the ground!"). Filipino
(`en-PH`) and Singaporean (`en-SG`) accents were not available in the voice
pool; Indian English (`en-IN`) was the supported Asian option. New files
total ~133 KB. Catalog in `docs/YUKI_VOICE_LINES.md`.

**Hurt & death lines.** Five more lines in the same selected voice: three
hurt barks cut back (per feedback) to pure interjections
("Ugh!", "Gah!", "Hngh...") and two death lines ("The cold... takes me...", "My blade... rests
here now."). Hurt fires from the runtime's existing HP-drop check
(`runtime.ts` tick, alongside the hurt SFX) but is heavily gated in
`playVoice` — a dedicated 4.5 s hurt cooldown over the global 1.5 s one, at
`hurtVolume` 0.34, and never on the killing blow. Death fires once at the
result-sent hook, only on defeat by damage (`!victory && hp <= 0` — lantern
failures and training respawns excluded), delayed 0.4 s, at `deathVolume`
0.55, and bypasses the cooldown gates so the final line always lands.
Voice set was 15 files (~188 KB); two low-HP lines followed ("I'm... still
standing...", "This body... still moves...") firing once when HP crosses
to ≤30% (re-arm at ≥40% hysteresis, priority over the hurt bark on the
crossing tick, bypasses the global cooldown, `lowHpVolume` 0.42) — 19 files; two victory lines followed ("The cold... prevails.", "Done.
Sheathe the blade.") firing once on any won run at the result-sent hook
(0.5 s delay as results arrive, bypasses cooldowns, `victoryVolume` 0.6) —
~224 KB total.
Voice files now carry `?v=asian1` cache-bust tokens in `assets.ts`
(previously untokenized: a re-recorded take at the same filename could be
masked by browser/element caches — why the Nova line seemed unchanged
after the Asian voice pass while other lines updated).

**Yuki SFX v2 (de-funnying).** User feedback: the synthesized skill sounds
read cartoonish ("funny") on device — ascending sine glissandi (slash ping,
Crescent's whistle gliss/echo/travel tones, Spire's shimmer-note arpeggio,
Tempest's crystal arpeggio, Nova's sine riser + upward boom sweep) sound
like lasers and harps. Recipes rebuilt noise-first: bandpass/lowpass noise
whooshes, cracks and pitch-dropping body thumps; ice sparkle is now short
randomized tick clusters instead of arpeggios; Nova's riser is a filtered
noise swell into a lowpass thump + crack snap + inharmonic glass cluster +
highpass sizzle; the Shadow Art chime is shorter with a noise tick on each
note. `noiseBurst` gained optional `filterType`/`attackSec` params
(defaults preserve existing callers). All knobs remain in `YUKI_SFX`;
non-Yuki SFX untouched.

Nova v3 tweak: on device the v2 swell/glass pings still squeaked
("squick") — the swell is now lowpass noise (no bandpass whistle) and the
glass cluster is pure noise ticks (no sine pings); crack shortened/
softened, sizzle quieter. Nova is now sub + filtered noise only.

Nova v4 (scale): the impact still read short for a huge explosion, so the
tails were lengthened — sub/thump ~1s, a lowpass settling-rubble aftermath
(~1.7s), cold mist linger, a secondary shockwave-roll sine, and glass ticks
spread over ~1s; swell slightly longer. Boom moment and voice timing
unchanged (0.45s).

**Event stings — FIGHT / VICTORY / DEFEAT (SFX phase 1).** Dedicated
moment stingers synthesized from the `EVENT_STING_SFX` spec in
`audio.ts` (UI-gain routed, like the results star chimes): `playFightStart`
at battle enter in `StageLoadingScreen` (stage-enter unsheathe → war-drum
sub + lowpass thump → gong stack [196/294/587] → tension riser + bell ping),
`playVictorySting` at the run-won result hook (sub thump → rising D-major
arp → chord bloom + highpass sparkle; the results-screen star fly/stamp/
chord sequence still follows on its own cues), and `playDefeatSting` on
every run loss (sub drop → descending notes [392/311/262/196] → lowpass
wash → 65 Hz toll). Defeat now sounds even for lantern-escort failure,
where previously only damage deaths got the hero death line. Hero battle-start/victory/death lines kept their slots; the announcer
phase below staggers them behind the callouts.

**Announcer voice (phase 2).** `voice-39` (user-selected, battle 39) recorded "Fight!" / "Victory!" /
"Defeat." ×2 takes each; after user feedback that the voice felt weak,
the stronger `voice-40` (user-selected, battle 40) re-recorded all six
(`voice/announcer/<moment>-[12].mp3`, tokens `ann2`, 35,406 B;
durations fight 1.44s/1.20s, victory 1.49s/1.63s, defeat
1.44s/1.44s), played via `playAnnouncer` (random take, Voice Lines
slider aware, preloaded at battle enter). Sequencing: FIGHT announcer
at +0.15s with the hero battle-start line staggered to 1.0s; VICTORY
announcer at +0.1s, hero victory line at 1.2s; DEFEAT announcer at
+0.1s on every loss, hero death line (damage deaths only) at 1.1s.
The event stings sit underneath each callout. Loudness pass after
user feedback ("the voice feel weak"): announcer gain raised from
`voice.volume` (0.7) to the dedicated `announcerVolume` 1.0 so the
callout cuts through the sting.

**Ren voice lines (batch 1).** The user supplied a full Ren (Fire Demon
Hunter) voice direction guide; skill names were mapped to the game's actual
skills (Flame Slash→Blazing Lunge, Ember Rush→Flame Wheel, Blazing
Pillar→Dragon's Breath, Crimson Inferno→Solar Inferno). The voice system
was generalized to multi-hero (`HERO_VOICE_FILES`/`HERO_CAST_VOICE`,
`playVoice(line, delay, hero)`, `preloadHeroVoice`), with all existing
triggers (select, battle start, casts, hurt/low-HP, death/victory)
hero-aware and the ult hall-reverb routing shared by Glacial Nova and
Solar Inferno (`renUlt` spec: 0.12s delay, wet 0.12). Recorded with a
user-selected Asian (Indian English) male voice: select ×2, battle start,
each skill ×2, Solar Inferno — `?v=ren1` tokens. Reactive batch (idle ×2,
hurt ×3, low-HP ×2, victory ×2, death ×2) pending next generation pass.
Catalog in `docs/REN_VOICE_LINES.md`.

**Ren voice redo (core, handsome warrior).** At the user's request Ren
was re-auditioned as a 20-year-old handsome warrior — a young adult
male, warm/confident and heroic (`voice-31`, user-selected in battle
31). The core 10 (select ×2, battle-start, each skill ×2, Solar
Inferno) were re-recorded (`?v=ren2` tokens, 197,661 B); the reactive batch (hurt ×3, low-HP ×2, victory ×2, death ×2) and
`idle-1` were then re-recorded with `voice-31` (`?v=ren2`); `idle-2`
followed, completing Ren's full handsome-warrior re-record (21/21,
427,732 B). Lines, SFX, and recipes unchanged.

**Ren SFX v1 (layered spec).** The user's Ren sound-design sheet (layer
timelines per skill) was implemented as `REN_SFX` in `audio.ts`: Blazing
Lunge draw ticks → ignition fwoosh → whoosh → ember tail (~1s, no sub
content); Flame Wheel jet pop → left-to-right panning rush → skid thud +
sparks (~1.2s, new optional `pan` on `tone`/`noiseBurst`); Dragon's Breath
sub rumble/charge → lowpass furnace roar (keeps the 1–3 kHz voice band
clear — spectral ducking) → ember/ash tail (~1.8s); Solar Inferno hum/
charge → detonation → roar + spark bursts → firestorm wash → cinders
(~2.8s). One adaptation: the ult's silent build-up was compressed to the
cast instant because the Solar Inferno visual bursts immediately (a 0.55s
gap would boom after the on-screen explosion); voice delay stays 0.12s.
Ren's basic Ember Slash was also rebuilt noise-first. Non-Ren SFX
unchanged.

**Ren reactive voice batch.** Hurt ×3, low-HP ×2, victory ×2, death ×2
recorded in the selected voice and wired via the hero-aware runtime
triggers (hurt 4.5s dedicated + 1.5s global cooldown, never on killing
blow; low-HP once per ≤30% crossing re-arming at ≥40%; death/victory
bypass cooldowns at the result hook) — Ren set now 19 files (~241 KB,
`?v=ren1`). Idle ×2 followed, wired via a MainMenu linger timer (first bark 12s after
Ren becomes the selected hero, repeating every 45s, plus a 20s
`idleCooldownMs` gate in `playVoice`) — Ren voice set complete at 21
files (~268 KB).

**Zeko SFX v1 (layered spec).** The user's Zeko sheet was implemented as
`ZEKO_SFX` in `audio.ts` with names mapped to the game's skills (Thunder
Fang→Stormbell Spin, Chain Lightning→Crackling Barrage, Heaven's
Thunderclap→Tempest Fang Overdrive): Volt Dash snap → plasma zip +
crackle → ozone fizzle (~0.8s); Stormbell Spin coil whine → thunderbolt
crack at 0.2s → static discharge + low rumble (~1.1s); Crackling Barrage
tesla ignition → 4 bouncing zap arcs panning L/R/L/R → hum/sizzle tail
(~1.6s); Tempest Fang Overdrive charge/wind swell → detonation (sub +
crack + lowpass thump, kept at cast for visual sync instead of the
sheet's 0.55s silence) → rolling thunder → storm wash + ground arcs
(~2.8s). Basic spark jab rebuilt noise-first. The voice system gained
`zeko` as a third hero (`VoiceHeroId`/`HERO_VOICE_FILES.zeko` empty
pending generation; all triggers hero-aware, silent until files land).

**Zeko voice core (Russian voice).** Indian-English audition candidates
were tried first and rejected by the user in favor of a Russian voice;
the user selected `voice-11` (Russian-accented male). The core batch
(select ×2, battle-start, Volt Dash ×2, Stormbell Spin ×2, Crackling
Barrage variant 2, Tempest Fang Overdrive — 9 files, 167,967 B,
`zeko1` cache tokens) is wired through the hero-aware voice system.
`crackling-barrage-1` ("fry 'em all") was blocked by content moderation
and reworded to "Crackling Barrage! Every last spark!"; it lands with
the reactive (hurt/low-HP/victory/death) + idle batch, completing the
21-line set.

**Zeko reactive voice batch.** The reworded `crackling-barrage-1`
("Crackling Barrage! Every last spark!") plus hurt ×3, low-HP ×2,
victory ×2, death ×2 were recorded with `voice-11` (19 files,
336,370 B, `zeko1` tokens) and wired through the shared hero-aware
runtime gates. The MainMenu idle-linger effect now covers Ren and
Zeko (12s first bark, 45s repeat, 20s `idleCooldownMs` gate) with
Zeko's `idle` map/tokens pre-wired; the 2 idle takes land with the
next generation batch to complete the 21-line set.
Both idle takes (3.27s each) were then recorded with `voice-11`,
completing Zeko's **21/21** voice set (388,650 B) alongside Yuki
(19/19) and Ren (21/21) on the shared multi-hero voice system.

**SFX dropout fix (AudioContext lifecycle).** The user reported SFX
"sometimes wont work". Causes found in `AudioManager`: (1) resume was
only attempted in the exact `'suspended'` state — iOS puts the context
in `'interrupted'` after calls/notifications/screen-lock, and sounds
scheduled there never play; (2) a `'closed'` context was returned
forever (oscillator errors swallowed by the scheduling try/catch), so
one closed context meant permanent silence until reload; (3) the App
gesture unlock was once-only, so a mid-session suspension was never
recovered. Fix: discard closed contexts together with their bound
buffers/routed voice elements and recreate; resume any non-running
state in `ensureContext`/`unlockAudio`; persistent (every-gesture)
unlock in `App.tsx`; `visibilitychange` resume inside `AudioManager`.

**Continuous basic combo SFX (all 7 heroes).** Implemented the user's
basic-attack sheet as the `BASIC_COMBO_SFX` spec in `audio.ts`: each
hero gets distinct hit1/hit2/hit3 tiers plus a heavy finisher tier
(durations per sheet — Zeko snappiest 0.18–0.42s, Theo heaviest
0.30–0.58s with 70–150Hz sub weight, Hana hit3/heavy brightest for the
combo bonus). `playBasic(char, comboStep, isHeavy)` selects the tier
from the sim's existing 1→2→3 combo cycle; player heavies now play the
per-hero finisher (the generic `heavy()` remains for the boss samurai).
Every hit gets ±5.5% micro-pitch jitter, and overlapping basic groups
per hero are capped at 3 with a 40ms fade-out on voice steal
(`basicVoices` registry fed by a group sink in `tone()`/`noiseBurst()`).
Mix hierarchy: basics run at unity into the compressor bus while
skills/ults carry `SKILL_SFX_GAIN`, keeping basics under skills.
Basics stay unvoiced per the standing voice rules.

**Generated basic SFX slots (file-first playback).** The user supplied
text-to-SFX generation prompts for all 28 basic tiers (0.5–1.0s,
silence-trimmed; cataloged verbatim in `docs/BASIC_SFX_PROMPTS.md`
with target paths `sfx/basic/<hero>/{hit-1,hit-2,hit-3,heavy}.mp3`).
The agent's audio tooling only synthesizes speech, so rendering the
files is an external generation step — but `playBasic` now tries the
generated file first (`BASIC_SFX_FILES` map) with a 3-element
round-robin pool per tier (polyphony cap), `playbackRate` micro-pitch
(±5.5%), `BASIC_FILE_VOLUME` 0.65 under the SFX slider, preloaded at
battle enter. Missing/errored files fall back per-tier to the
synthesized `BASIC_COMBO_SFX` recipes, so each generated MP3 goes live
independently the moment it is dropped in (add `sfx/basic/*` cache
tokens when files land).

**Basic combo recipes v2 (exact synth layers).** The user supplied
exact Web Audio recipes per hero (transient + elemental body +
combo scaling) and the implementation tips to share one pre-generated
1-second noise buffer and keep the master compressor. Applied:
`getNoiseBuffer` now builds a shared 1s buffer once; synthesized
basics already route through the `getSfxBus` DynamicsCompressor.
Recipe upgrades in `BASIC_COMBO_SFX`: Yuki first went slash-forward (edge tick + down-sweep air cut, chime
as tail), then switched to Ren's basic tiers **verbatim** at the
user's request ("use rens basic attack sfx on Yuki") — all four tiers
share Ren's 3-point lowpass whoosh + sine punch + crackle values; Ren 3-point lowpass whoosh (300→1400/2200→200Hz, via a
new optional mid-point sweep in `noiseBurst`) + sine punch + crackle
with randomized spike timing; Zeko saw pitch-drop zips (hit2 fires a
second micro-zip 45ms later), dense highpass ticks simulating the
45–60Hz gated static, 2200→90Hz crack transient on hit3/heavy; Lumi
triangle pluck + true FM bell pair stepping C6→D6→G6 (heavy C6+G6
fifth); Theo sub thud pitch-drop (95→28Hz hit3) + 600→950Hz Pebble
chirp; Asta Q4 cloth swish + detuned 220/226Hz swell drone (slow
attack), hit3 up-down screech pair, heavy 330Hz FM metallic bell;
Hana Q8 wood tap + 3200Hz bead clink, wind + lunar bells, hit3 rising
1320→1760Hz chime, heavy 1046Hz bell + 4200Hz ting. New primitives:
`fmTone` (index-decaying FM), `swellTone` (slow-attack drone),
second gliss, 3-point noise sweeps.

**Dash whoosh (candidate for user audition).** The old `dash()` was a
0.11s blip at vol 0.016 — inaudible under the bus. Rebuilt from the
`DASH_SFX` spec: cloth snap (bandpass 900Hz, 0.03s) → bandpass air-rush
swell (500→2800Hz, Q1.6, 0.22s, slow-attack swell matched to the 0.18s
dash) → highpass hiss tail + soft rising motion tone, ±5% pitch jitter,
panned ±0.35 toward travel direction (runtime passes facing). Live in
preview on PR #103 pending the user's listen — not merged until approved.

**Lane-swap hop (candidate for user audition).** Moving up/down a lane
previously snapped the sprite 52px instantly in idle/run pose, while the
jump row only played on the dedicated Jump key (rarely pressed — in a
side-scroller "up" reads as a hop). Lane changes now switch the gameplay
lane instantly (hit detection unchanged) while a cosmetic `laneY` float
glides from→lane over `LANE_HOP_DURATION` (0.22s, smoothstep) with a
`LANE_HOP_HEIGHT` (24px) arc, and `pickHeroState` borrows the jump (air)
row frames push-off→rise→apex→fall during the hop. Priorities kept:
attack telegraphs, hurt flinch, Theo's brace and death still outrank it;
the real Jump physics is untouched. Live in preview on PR #103 pending
the user's verdict — tune duration/height in `config.ts` or revert.

**Jump stomp + post-dash speed boost (candidates for user audition).**
Jumping previously played no sound. `jumpStomp()` now fires on a
successful take-off (runtime jump dispatch): sine thud 130→48Hz + lowpass
scuff + toe tick (`JUMP_STOMP_SFX` in `audio.ts`); `landStomp()` fires
when jump height returns to 0 (runtime landing detection): deeper thud
105→36Hz + lowpass impact + delayed crunch. Dash now also grants a
temporary speed boost: `startDash` refreshes `player.dashBoost` to
`DASH_BOOST_DURATION` (5s), decaying in `updatePlayer` and applied as a
linear `1 + DASH_BOOST_PEAK × remaining/duration` multiplier (+45% peak)
inside `movementMultiplier` — stacks multiplicatively with storm/ward/
hex/momentum below the dash burst itself. Live in preview on PR #103
pending the user's verdict — knobs: `JUMP_STOMP_SFX` volumes in
`audio.ts`, `DASH_BOOST_PEAK`/`DASH_BOOST_DURATION` in `config.ts`.

**Boss/Lord/Kurokage procedural cues + shared SFX infra (candidates for
user audition).** New shared helpers in `audio.ts`: tanh soft-clip
(`softClipCurve`, k=2.5 boss / k=3 lord & phase 3, cached waveshapers via
trailing `clipK` on `tone`/`noiseBurst`), a shared 1.8s filtered-noise
convolver send (`getSfxReverb`, trailing `reverbSend` on
`tone`/`noiseBurst`/`fmTone`; subs stay dry), square-LFO gated noise
(`gatedNoiseBurst` — Zeko's basics now use true 48–60Hz gating instead of
tick approximation, plus lord/phase charge-ups), tremolo and filter-sweep
tone helpers. `AudioManager.duckBgm(target, hold, recover)` forwards to
`DungeonMusicEngine.duck()` (App-wired hook; factor folded into
`targetGain`/`targetCustomVolume` so scene swaps mid-duck stay ducked).
Cues wired into `syncBossAudio`: boss entrance (2.1s) / lord entrance
(3.2s, Kurokage) replace the old pitched intro cue at `bossIntro` start;
boss dying (2.0s) / lord dying (3.8s) replace the defeat cue at
`bossDeath` start; Kurokage Phase 2 (1.4s, matching his `bossTransition`)
and Phase 3 Six-Seal Shatter (2.8s) fire on his HP-threshold transitions;
blink-step micro SFX fires from a sim blink counter (warp step + Iaido
P3 blink). Basics aligned to the §2 sheet: Ren heavy is now a soft-clipped
sine punch (120→40Hz, k=2.5), micro-pitch ±5%. **Note:** §2's Yuki ice-katana
tiers were briefly implemented as written, then reverted at the user's
correction ("return the corrected basic attack sound of yuki which is
from ren") — Yuki again plays Ren's tiers verbatim, locked by a
deep-equality test (`basicCombo.test.ts`); generated
`sfx/basic/yuki/*` files still override either way. Live in preview on PR #103 pending the user's audition. At the user's request ("make the entrance of boss more dramatic and its death") all four cues were then amplified: timpani rolls tightening into the silence beats, double-beat sub-drops (taiko + echo at +80ms), metallic crash + brass shriek on the boss hit, second cathedral-bell strike + dissonant screech pair + root/fifth drone on the lord entrance, collapse detonation + debris ticks + final echo boom on boss death, and tower-groan + echo drop + louder detonation/gong + reverbed resolving fifth + final 55Hz toll on lord death. The boss roar
was then rebuilt to match ("make a terrifying boss roar"): chest-inhale
rumble -> 13Hz-tremolo-chopped guttural growl (110->36Hz, k3 clip) +
detuned 55/58.3/82.4/110Hz stack darkening through a falling lowpass ->
breathy 300->900->250Hz bandpass body + detuned screech partials -> sub
tail boom (72->26Hz), ~1.1s (`BOSS_ROAR_SFX`), then given a true sub bed
(55->29Hz continuous fundamental + 95Hz lowpass rumble, stack/tail up) so
the bass carries on full-range playback while the louder 82/110Hz stack
keeps it audible on phone speakers; triggers unchanged. Enemy combat
audio followed: `playEnemyProjectile(family, pan)` launch sounds (fire
firebolt crackle/buzz, frost shing+tink, venom wet squelch, shadow
reverse-swell + FM soul ping, crescent slice, bolt zap) fired by the
runtime when new enemy projectile ids appear (style/color-mapped,
50ms throttle, panned by offset), `enemySlash(pan, heavy, volScale)`
airy cuts on generic melee windup entries (distance-attenuated) and
heavier clipped boss swings on non-samurai boss attack starts. Lumi got a
proper arrow shot: her basic tiers retuned to bowstring snap + sharper
pluck + accelerating launch whoosh (spirit FM bell kept lighter, heavy =
draw-rise then delayed bigger release; generated `sfx/basic/lumi/*` files
still override), plus `arrowShot()` fired when a non-hostile Spirit Arrow
effect spawns (release snap + string creak -> launch whoosh -> 0.32s
flight whistle, panned by arrow offset, heavy arrows bigger). Her ult's
arrow-rain finale got `lumiUltRain()` synced to Celestial Soul Weaver's
frames: four descending whistle volleys on rain frames 4-7 (0.33-0.58s,
panning across the field) with landing patter, then the frame-8 sunburst
EXPLOSION (soft-clipped 135→28Hz sub boom + 4200→110Hz blast sweep + air
whoosh + rolling rumble + panning debris crackle, soul bells ringing
through the tail) — fired when a non-hostile weaver
effect spawns. UI clicks were replaced with a cinematic recipe (sub thump + metallic latch tick + air-edge sheen + hall shimmer) in `cinematicClick()`, used by every `click()` variant and the settings preview; danger stays a deep double-boom, canvas a quiet tap, CTA keeps the `startHunt` unsheathe. Clicks also accept optional MP3
overrides (`resources/sfx/ui/click.mp3` for soft/toggle/canvas,
`click-danger.mp3` for danger) via a warmed 3-voice pool with synth
fallback, volume following UI/SFX gain.
(samurai phase-2 transition, Corrupted Charge).

**Skill SFX loudness pass.** The user reported skill SFX still reading
low, so a global `SKILL_SFX_GAIN` (1.6 originally, raised to 2.5 in the bombastic pass below) now multiplies every layer
scheduled by `playSkill`/`playUltimate` (all heroes, including the
hero-select cast previews) inside `tone()`/`noiseBurst()`. Basic
attacks, UI clicks and voice lines are unaffected. Per-recipe volumes
in `YUKI_SFX`/`REN_SFX`/`ZEKO_SFX` remain the fine-tuning surface;
the constant is the single global level knob. Bombastic pass: at the
user's request ("boombastic skill sounds, it too low") the constant was
raised 1.6 → 2.5 (≈+56% skill/ult level across all seven heroes,
including hero-select cast previews); basics, UI, and voice lines are
unaffected. Trim the constant if peaks clip on small speakers. Second bombastic
pass: the user still perceived SFX at ~20% loudness — recipe layer
volumes are 0.02–0.09 amplitudes against voice lines at 0.7–1.0 — so
`SKILL_SFX_GAIN` went 2.5 → 4.0 and all synthesized SFX (tone/noise,
incl. basics, UI, stings, boss cues) now route through a shared
DynamicsCompressor bus (`getSfxBus`: threshold −14 dB, ratio 10,
attack 2 ms, release 0.24 s, +1.7 makeup into the destination). The
compressor tames summed peaks, so perceived level rises across the
board without hard clipping; HTMLAudio voice lines bypass the bus
unchanged. `discardContext` resets the bus with the context.

**Lumi SFX v1 (layered spec).** The user's Lumi sheet was implemented
as `LUMI_SFX` in `audio.ts` with names mapped to the game's skills
(Starlight Arrow→Spirit Bloom Barrage, Spirit Volley→Spirit Lattice,
Radiant Sanctuary→Faerie Ward, Celestial Luminescence→Celestial Soul
Weaver): harp draw → panning arrow zips → bloom chime detonation
(~0.9s); thread-weave glissando → snare shimmer → bind chime → shatter
sparkles (~1.3s); choir-pad swell + bell → warm harmonic bloom →
flutter chimes → aura tail with no harsh transients (~1.8s); ult
choir rise → 0.6s hush → radiant eruption (roar, panning lance zips,
cathedral chimes, sunburst sub at 0.78s) → stardust wash (~2.9s). Her
ult visual unfolds over 1.33s, so the sheet's build-up shape survives
unlike the instant-burst ults; the voice line lands on the eruption at
0.62s and routes through the shared light ult reverb. The voice system
gained `lumi` as a fourth hero (core voice batch recorded with the selected youthful British
`voice-13` (10 files wired; reactive/idle pending)).
The reactive batch (hurt ×3, low-HP ×2, victory ×2, death ×2) plus
`idle-1` were then recorded with `voice-13` (20/21 files, 282,852 B,
`lumi1` tokens) and wired through the shared hero-aware runtime
gates; `idle-2` (3.79s) was then recorded with `voice-13`,
completing Lumi's **21/21** voice set (298,161 B) — four heroes now
voiced on the shared multi-hero system (Yuki 19/19, Ren 21/21,
Zeko 21/21, Lumi 21/21).

**Theo SFX v1 (layered spec).** The user's Theo sheet was implemented
as `THEO_SFX` in `audio.ts` with names mapped by concept to the game's
skills (Stone Slam→Spirit Fist Barrage finisher, Quake Breaker→Seismic
Counter, Earthen Bastion→Earth-Spirit Aegis, Mountain's Wrath→Colossal
Golem Awakening): Pebble stone-chirp ticks + rock-drag whoosh →
flurry thuds → finisher sub slam + granite crack → pebble rattle/dust
(~1.0s); tectonic groan → slab-lock clacks → seismic hum → mineral
tail (~1.4s); rising slab locks → warm hum-chord bloom → dome shimmer
(~1.6s); ult subterranean rumble rise + Pebble echo-chirp → hush →
landslide detonation on the quake frame (0.5s, voice at 0.48s through
the shared ult reverb) → panning boulders, canyon rumble, gravel tail
(~2.6s). The voice system gained `theo` as a fifth hero (core voice batch recorded with the selected warm British
`voice-15` (10 files wired; reactive/idle pending)).
The reactive batch (hurt ×3, low-HP ×2, victory ×2, death ×2) plus
`idle-1` were then recorded with `voice-15` (20/21 files, 297,828 B,
`theo1` tokens) and wired through the shared hero-aware runtime
gates; `idle-2` (4.44s) was then recorded with `voice-15`, completing
Theo's **21/21** voice set (315,729 B) — five heroes now voiced on the
shared multi-hero system (Yuki 19/19, Ren/Zeko/Lumi/Theo 21/21).

**Zeko voice swap (core).** The user asked to revisit Zeko after
remarking that a skipped Theo-audition voice suited him; the pair was
re-played and the user selected `voice-16` (British masculine). Zeko's
10 core lines were re-recorded with it (tokens `zeko1`→`zeko2`),
replacing the Russian `voice-11` takes; the reactive batch (hurt ×3,
low-HP ×2, victory ×2, death ×2) and `idle-1` were then re-recorded
with `voice-16` (tokens `zeko2`); `idle-2` (4.56s) followed,
completing Zeko's full-set British re-record (21/21, 283,377 B).
SFX/recipes unchanged.

**Asta SFX v1 + voice core (layered spec).** The user's Asta sheet was
implemented as `ASTA_SFX` in `audio.ts` with names mapped to the game's
skills (Hex Lash→Shadow Blink, Phantom Grasp→Crescent Sweep, Soul
Siphon→Hall of Mirrors, Abyssal Requiem→Phantom Eclipse): whisper
whoosh + crackle + Grim chitter → vacuum warp snap → decoy chime →
smoky hiss (~0.9s); void groan → crescent slash → panning spectral
claw ticks → snare lock + hex chime → whisper tail (~1.3s); suction
swell → splitting mirror chimes panning L→R → spectral hum → mirror
echoes → decoy lock chimes → shimmer tail (~1.6s); ult Grim
echo-shriek + gravity swell → void detonation (sub + crack + tolling
dark bell + rift roar at 0.15s, compressed from the sheet's 0.65s
build-up because the eclipse bursts at cast; voice rides it through
the shared ult reverb) → sub drone + panning ghost whispers (~2.8s).
The voice system gained `asta` as a sixth hero; two Slavic-inflected
audition pairs were skipped by the user in favor of a velvet Gothic
British read — user selected `voice-19`; core batch (10 files,
155,970 B, `asta1` tokens) wired; reactive/idle pending. The reactive
batch (hurt ×3, low-HP ×2, victory ×2, death ×2) plus `idle-1` were
then recorded with `voice-19` (20/21 files, 313,284 B, `asta1` tokens)
and wired through the shared hero-aware runtime gates; `idle-2`
(5.83s) was then recorded with `voice-19`, completing Asta's **21/21**
voice set (336,753 B) — six heroes now voiced on the shared
multi-hero system (Yuki 19/19, Ren/Zeko/Lumi/Theo/Asta 21/21).

**Hana SFX v1 (layered spec).** The user's Hana sheet (already locked
to canon names/timings — verified against `config.ts`) was implemented
as `HANA_SFX` in `audio.ts`; her skill cases didn't exist in
`playSkill` before (silent), so they were added: staff flick + bead
clink + petal zing basic (~0.45s); staff butt-tap at 0.0s → bloom
chime → floral snare snap locked to the 0.14s hit frame + petal wraps
+ harp chord → tether fade (~1.05s); moon shimmer → ribbon slice at
0.12s layered with cascading glassy star bells (4–9 kHz) → stardust +
bead tinkle (~1.15s); instant chime blink → plush petal burst at the
0.08s hit frame + lunar ping → dreamy echo tail (~0.85s); ult lunar
bell + lotus swell → sakura cyclone peak locked inside the 0.2–1.05s
active window (harp arpeggio + heal-lantern chime + sub bloom, voice
at 0.2s through the shared ult reverb) → night-breeze/temple-chime
tail (~2.0s). The voice system gained `hana` as a seventh hero (files
pending voice selection). After many skipped pairs (user direction
refined to younger/thinner/playful/anime), the user selected
`voice-30` (young high-pitch anime-style Japanese character voice);
core batch wired (10 files, 707,572 B, `hana1` tokens) — note this
model speaks extremely slowly (skill lines 6–18s by waveform analysis,
67–85% voiced), shipped as-picked pending the user's in-game verdict;
the core was re-recorded in English mode (`language='en'`, tokens
`hana2`) restoring normal pace (skills 2.5–3.1s; one drawn outlier
re-take queued); reactive/idle follow. The reactive batch (hurt ×3,
low-HP ×2, victory ×2, death ×2) was then recorded in English mode —
including the `dreamstep-bloom-2` re-take (10.2s→2.35s, token `hana3`)
— wired through the shared hero-aware runtime gates (19/21 files,
494,361 B); idle takes remain. Both idle takes (4.23s/3.68s) were then
recorded in English mode, completing Hana's **21/21** voice set
(557,717 B) and the full roster — all seven heroes voiced on the shared
multi-hero system (Yuki 19/19; Ren/Zeko/Lumi/Theo/Asta/Hana 21/21).
