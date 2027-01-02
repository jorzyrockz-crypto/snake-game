# UI SFX audit — what is still silent, and what it should sound like

_2027-01-02. Audit + suggestions; **batches 1, 2 and 3 are implemented** (see
"Implemented in batch 1/2/3" below)._

**Corrections to the first pass.** Three claims from the original audit were
wrong and are fixed here:

1. **"Zero audio refs" was a census bug.** I grepped `audio\.`, which never
   matches the optional-chained `audio?.` calls most of these components use.
   Shop, Skill Tree, Arena, Armory, Pet Sanctuary, Results, World Map and
   Missions **all** have real audio calls. Only DesktopCanvasHUD,
   KeybindingsPanel, GraphicsSettingsPanel, TouchLayoutEditorBar,
   TouchSafeguardHost, TouchControls, StatsAllocationOverlay, TitleScreen and
   DownloadIndicator genuinely have none of their own.
2. **The stat-allocation sheet is not silent.** It has no `audio.*` refs but
   receives `onClickSfx` from `App.tsx:2352`
   (`(variant) => audio.click(variant ?? 'soft')`), so ± clicks `toggle`, Reset
   clicks `danger` and Commit clicks `soft`.
3. **ResultsScreen has no backdrop tap-to-dismiss.** Its outer div's
   `onClick` (`ResultsScreen.tsx:812`) skips the reveal animation; there is no
   close-on-backdrop anywhere on that screen. Fixed in batch 4 — the skip now
   plays the tactile `press` tick (it is a skip, not a close, so `dismiss` would
   be the wrong sound).

## How UI sound works today

One delegated handler covers almost everything (`App.tsx:574-591`): a
`pointerdown` listener plays `audio.click(variant, panHint)` for any
`button, [role="tab"], [role="button"], a`, skipping disabled controls. A
`data-sfx` attribute steers it:

| `data-sfx` | effect | count |
| --- | --- | ---: |
| *(absent)* | `soft` click | most buttons |
| `toggle` | brighter click + second latch snap | 104 |
| `cta` | `startHunt()` unsheathe impact | 2 |
| `danger` | low double thud | via `click('danger')` calls |
| `custom` | opted out — the control must play its own sound | 28 |
| `none` | opted out — deliberately silent | 9 |

Existing palette (`cinematicClick`, `audio.ts`): **soft** = sub thump 150→62 Hz
+ warm ping 660→990 Hz + metallic latch tick 2.6 kHz + air sheen + 1568 Hz
tail; **toggle** = same brighter with a second latch; **danger** = two low
thuds; **canvas** = short low sine + blip; **hover** = tiny noise + 760 Hz
blip.

`UI_CLICK_FILES` now lists only `sfx/ui/click.mp3`. The old `danger` entry
pointed at `sfx/ui/click-danger.mp3`, which **does not exist on disk**, so every
danger click paid for a 404 and then fell back to the synth thud. The dead
entry is gone and `tryPlayClickFile` now returns `false` for `danger`
explicitly, so the double sub boom is the synth path by design, not by
accident.

Other UI cues that already exist: `playLevelUp`, `playStatTick`, `playStatDone`,
`playStarFly`, `playWaveAdvance`, `playShadowArtReady`, `selectHunter`,
`skillPreview`, `transition.mp3`, `wave-clear.mp3`.

## Verified silent controls (as found)

These opted out of the delegated click **and** played nothing of their own —
the list batches 1 and 2 were built from.

| Control | Where | Status |
| --- | --- | --- |
| Touch medallions (utility / attack / skills) | `TouchControls.tsx:753,806,830` → `pressAction` | **done** — `press` (batch 1) |
| Joystick / direction pad | `TouchControls.tsx:702-725` (`startJoystick` / `updateJoystick` / `finishJoystick`, arrows `data-sfx="none"`) | **done** — `press` on grab (batch 1) |
| Graphics sliders (render scale, screen shake) | `GraphicsSettingsPanel.tsx:128,176` | **done** — `detent` (batch 1) |
| Touch-editor sliders (scale, opacity, deadzone) | `TouchLayoutEditorBar.tsx:195,210,226` | **done** — `detent` (batch 1) |
| Master **mute** toggle in Audio settings | `AudioSettingsPanel.tsx:70` → `update({ muted })` | **done** — click on unmute (batch 1) |
| **Retry** on the download indicator | `DownloadIndicator.tsx:72` → `location.reload()` | **done** — `retry` (batch 2) |
| **Backdrop tap-to-dismiss** — Armory, Pet Sanctuary, title modal | `ArmoryOverlay:314`, `PetSanctuaryOverlay:159`, `TitleScreen:312` | **done** — `dismiss` (batch 2) |
| Touch **edit-mode drag** (pick up / drop a cluster or button) | `TouchControls.tsx` `startClusterDrag` / `startButtonDrag` / `endClusterDrag` | **done** — `lift` / `drop` (batch 2) |
| **Arena mode card** on the title screen | `TitleScreen.tsx` `handleModeCard('arena')` → `setArenaOpen(true)` | **done** — `card` (batch 2) |
| Hero-update callout card | `MainMenu.tsx:1472` (`data-sfx="custom"`, no sound of its own) | **done** — `dismiss` (batch 2) |

**Not silent, confirmed by tracing the callback** — these look opted-out but
play sound further up the chain:

- Stat-allocation sheet — `onClickSfx` prop (see correction 2).
- Title-screen mode cards (story / survival / boss rush / training) — they
  route through `openMenu`, which plays `audio.click('toggle', 0.5)`.
- Title-screen mute — `App.tsx:1004` `toggleMute` clicks on unmute.
- Back-home arrow — `goHome` clicks (`App.tsx:1284`).
- Reset-save confirm — `App.tsx:1248` `reset` clicks `danger`.
- Mode switch — `selectMode` clicks `toggle`; hero select — `selectHunter`.
- Map pin — `WorldMapPanel.handlePinClick` clicks.
- Boss-rush / survival entry pills — silent *on press* by design: the run's
  `startHunt()` unsheathe is the cue when the loader finishes. One gesture,
  one cue.
- World-map enter button — same: `start()` / `enterAbyss()` fire `startHunt()`.

## Implemented in batch 1

Two synth-only cues, no new files, wired behind the existing opt-out mechanism
so they cannot double-fire with the delegated click.

- **`AudioManager.uiCue(cue, value)`** (`audio.ts`) — `detent` is a woody
  bandpass tick plus a short triangle pip whose pitch rises with the slider
  value; `press` is a 12 ms tick + low sine for touch pads. Both ride the
  UI-click bus, so master mute, the SFX switch and "UI Click & Hover Sounds"
  gate them exactly like `click()`.
- **9 sliders** now tick as they move: 4 in `AudioSettingsPanel`, 2 in
  `GraphicsSettingsPanel`, 3 in `TouchLayoutEditorBar`, via
  `detentFromSlider()` / `sliderValue01()` in `game/uiSfx.ts`.
- **Touch pads** tick on press: `pressAction` and `startJoystick` in
  `TouchControls`.
- **Master mute** in Audio settings previews a click when unmuting (muting stays
  silent, matching the title-screen toggle).
- Cue callback threaded as an optional `onUiCue` prop: `App` → `SettingsOverlay`
  → both panels, `App` → `TouchLayoutEditorBar` (×2) and `TouchControls`, and
  `BattleScreen` → `TouchControls`.

## Implemented in batch 2

Four more synth cues, plus the dead click-file entry.

- **`dismiss`** — soft downward whoosh (140 ms bandpass sweep 1800→400 Hz).
  Fired on the Armory, Pet Sanctuary and title-modal backdrops, and on the
  hero-update callout card.
- **`lift` / `drop`** — rising grab blip (300→420 Hz) on pointer-down in touch
  edit mode, falling settle blip (420→260 Hz) plus a tick on release. Fired from
  `startClusterDrag`, `startButtonDrag` and `endClusterDrag`.
- **`retry`** — soft double blip (660 Hz ×2, 110 ms apart) on the download
  pill's Restart. The reload is deferred 120 ms so the blip is not torn down
  with the page.
- **`card`** — paper + low body (noise 1400→700 Hz + 180→120 Hz sine) on the
  title screen's Arena mode card, the one mode card that opens an overlay
  instead of routing through `openMenu`'s click.
- **Per-cue rate limits.** The batch-1 fields (`lastDetentAt`, `lastPressAt`)
  became `UI_CUE_GAP_MS: Record<UiCue, number>` plus one map, so a cue's
  window is data, not a branch. `detent` 45 ms (it fires on every slider step),
  `press` 30, `dismiss` / `card` 90, `lift` / `drop` 60, `retry` 200.
- **`UI_CLICK_FILES.danger` removed** and `tryPlayClickFile` returns `false`
  for `danger` — see above. No behaviour change in what you hear; one fewer
  failed request per session.
- Regression: `src/uiCue.test.ts` — pitch follows the value, each cue
  rate-limits on its own window, every batch fires its expected synth calls,
  and mute / SFX-off / UI-clicks-off silence all thirteen cues (10 tests).

## Implemented in batch 3

Upgrades of sounds that already existed, not gaps — every site either already
played a generic click or a `data-sfx` variant that did not fit the moment.

- **`purchase`** — coin shimmer + confirm (highpass noise 5200→7000 Hz, then
  1568 Hz and 2093 Hz sines 40 ms apart). The 12 money buttons in `ShopOverlay`
  (11 buy/sell + market reroll) now opt out with `data-sfx="custom"` and play
  this instead of the delegated `soft` click, plus the Arena milestone claim.
- **`equip`** — metal clink + latch (4200 Hz noise + 1240→980 Hz triangle +
  latch tick) on the Armory equip/unequip button, replacing `soft` / `toggle`.
- **`salvage`** — crunch + coin (900→300 Hz noise, then the coin pair) on both
  Armory salvage buttons, replacing `danger` — a double sub boom was far too
  heavy for breaking down spare gear.
- **`pip` / `sweep-back` / `stamp`** — the stat sheet. Its `onClickSfx` prop is
  replaced by `onUiCue`: ± is a pitched stepper blip (`pip`, 880·v square, v =
  1.0 up / 0.75 down), Reset is `sweep-back` (descending air — `danger` was a
  harsh double thud for a draft reset), Commit is `stamp` (thud + shimmer).

**`deny` was not built, on purpose.** The palette proposed it for "insufficient
funds, locked", but there is no control that can actually be refused: every
Shop buy button, skill-tree unlock, arena claim and map enter button is
`disabled` when unavailable, and disabled buttons dispatch no pointer events at
all (the delegated handler skips them too). The enabled buttons — arena
challenge, skill-node select, map pins — all perform valid actions. Adding the
cue would mean shipping dead code, or reworking `disabled` into `aria-disabled`
across four components purely to make a sound reachable. If a future screen
grows a non-disabled rejection path, the cue is one `case` away.

## Covered by the generic click, but worth their own cue

These already sound (delegated and/or their own calls), so they are not broken
— they just all sound the same, and several are moments where a distinct sound
carries meaning. **This is where the next batch should go.**

**Done in batch 3:** Shop buy/sell + reroll and the Arena claim → `purchase`;
Armory equip → `equip`; Armory salvage (single + bulk) → `salvage`; stat sheet
± / Reset / Commit → `pip` / `sweep-back` / `stamp`.

**Still generic:**

| Moment | Where | Note |
| --- | --- | --- |
| Arena entry / challenge buttons | `ArenaOverlay.tsx` | generic click; entering PvP is a mode change, but `cta` would fire the full unsheathe |
| Graphics presets & quality tabs | `GraphicsSettingsPanel.tsx` | already `data-sfx="toggle"` |
| Keybind capture (armed → key pressed) | `KeybindingsPanel.tsx` | generic click |
| Pause / resume from the canvas HUD | `DesktopCanvasHUD.tsx` | generic click |
| Touch-layout editor actions (13 buttons) | `TouchLayoutEditorBar.tsx` | generic click — save / reset / add-button are distinct verbs |
| Skill-node unlock / respec | `SkillTreeOverlay.tsx:372,385` | already `playLevelUp()` — a recorded reward sound, better than a synth cue |

**Tab strips are not a gap.** Six of the seven `role="tab"` strips already
carry `data-sfx="toggle"` (a distinct latch); only the Shop tab plays a generic
`soft` click, and its explicit `audio?.click('soft')` is debounced against the
delegated one. `tab` stays on the palette as an option, not a fix.

## Proposed palette (all distinct from the existing variants)

Recipes use the codebase's own vocabulary —
`noiseBurst(dur, freq, q, gain, pan, sweepTo, ui, filter, attack)` and
`tone(freq, dur, type, gain, endFreq, delay, ui, …)` — so each one is a few
lines inside the `uiCue` switch, with an optional `sfx/ui/<name>.mp3` override
later. ✅ = shipped.

| Cue | Character | Sketch | Use for |
| --- | --- | --- | --- |
| ✅ `pip` | dry, tiny, pitched | `tone(880·v, .03, 'square', .012, 1320·v)` + 4 ms noise tick; `v` = 1.0 up / 0.75 down | stat ±, steppers |
| ✅ `detent` | woody tick, pitch follows value | `noiseBurst(.012, 1800+900·t, 6, .01)` + `tone(420+260·t, .02, 'triangle', .008)` | sliders |
| `tab` | two-note marimba, soft | `tone(523, .05, 'sine', .02)` then `tone(784, .06, 'sine', .016, 784, .035)` | tabs, segmented switches |
| `toggle-on` / `toggle-off` | rising / falling pair | on: `tone(392→587, .07)` + latch; off: `tone(587→392, .07)` | switches, mute |
| ✅ `card` | paper + low body | `noiseBurst(.05, 1400, 1.2, .012, 0, 700, ui, 'bandpass', .01)` + `tone(180, .06, 'sine', .02, 120)` | roster / mode / item cards |
| ✅ `purchase` | coin shimmer + confirm | two bright sines 1568/2093 Hz, 40 ms apart, + `noiseBurst(.09, 5200, 3, .012, 0, 7000, ui, 'highpass')` | buy, upgrade, claim |
| `deny` ⚠️ | muted double buzz | `tone(140, .07, 'square', .018, 110)` ×2 at 90 ms, lowpassed | **not built — no reachable moment**, see batch 3 |
| ✅ `equip` | metal clink + latch | `noiseBurst(.02, 4200, 8, .02)` + `tone(1240, .04, 'triangle', .014, 980)` + latch tick | equip / unequip |
| ✅ `salvage` | crunch + coin | `noiseBurst(.07, 900, 1.5, .02, 0, 300)` + coin pair | break down |
| ✅ `stamp` | thud + shimmer | `tone(120, .12, 'sine', .05, 55)` + `tone(1568, .16, 'sine', .008, 1568, .03)` | commit build, confirm dialogs |
| ✅ `sweep-back` | descending air | `noiseBurst(.12, 2600, 1.4, .012, 0, 500, ui, 'bandpass', .02)` | reset, undo, back |
| ✅ `dismiss` | soft downward whoosh | `noiseBurst(.14, 1800, 1.1, .01, 0, 400, ui, 'bandpass', .03)` | backdrop tap, close |
| ✅ `press` | 12 ms tactile tick | `noiseBurst(.012, 3000, 3, .008)` + `tone(300, .012, 'sine', .006, 220)` | touch medallions |
| ✅ `lift` / `drop` | grab / settle | lift: `tone(300→420, .04)`; drop: `tone(420→260, .05)` + tick | touch edit drag |
| `unlock` ⚠️ | rising arpeggio | 523/659/784/1046 Hz, 45 ms apart, sine, soft | **not built — skill nodes already play the recorded `level-up.mp3`** |
| ✅ `retry` | soft double blip | `tone(660, .04)` ×2 at 110 ms | download retry |

Design rules that keep them from fighting the game: keep every UI cue under
~150 ms and under the combat bus (`gainFor(true)` already gates them), pitch
vary ±3–4% like `click` does, and never stack two cues on one gesture — which
is why every batch-2 site is either a non-button element the delegated handler
never matches, or a `data-sfx="custom"` opt-out.

## Suggested rollout

1. ~~**Cheap, high value:** `detent` on the sliders, `press` on the touch
   medallions and joystick.~~ **Done in batch 1.**
2. ~~**Meaningful:** `purchase` in Shop, `equip` / `salvage` in Armory,
   `stamp` / `sweep-back` / `pip` in the stat sheet.~~ **Done in batch 3.**
   `deny`, `unlock` and `tab` were examined and deliberately not built — see the
   batch-3 note and the palette table.
3. ~~**Consistency:** `dismiss` for backdrop taps, `lift` / `drop` for touch
   edit-mode drags, `retry` for the download button.~~ **Done in batch 2.**
4. ~~**Remaining, optional:** the four backdrops that closed on click but played
   nothing — Settings, the stat-allocation sheet, the world-map canvas and the
   title feedback modal.~~ **Done in batch 4.** They are `role="presentation"`
   divs, which the delegated `pointerdown` handler never matches, so each now
   plays `dismiss` itself. `src/components/backdropCue.test.ts` scans every
   close-on-click handler in `src/components` and fails on any non-button one
   that does not play a cue, so a fifth cannot appear quietly.
   Arena entry, keybind capture, canvas-HUD pause and the touch-editor verbs are
   still generic clicks. These are taste, not gaps.
5. **Recorded overrides (optional):** add `sfx/ui/<name>.mp3` overrides for
   `purchase` and `press` if the synth versions feel thin on phone speakers.
   The `danger` entry is gone rather than waiting for a file.

## Still to verify on a device

Nothing from this audit is left untraced. The one item worth a real-device
look is the `retry` blip on the download pill: the 120 ms deferral is long
enough to hear the blip but short enough that the reload should still feel
instant — if it drags on a slow phone, drop the deferral and accept the
blip being cut.