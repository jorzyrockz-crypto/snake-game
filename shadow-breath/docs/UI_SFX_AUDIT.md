# UI SFX audit — what is still silent, and what it should sound like

_2027-01-02. Audit + suggestions; **batch 1 is implemented** (see "Implemented
in batch 1" below). Two rows from the first pass were wrong and are corrected
here: the stat-allocation sheet does click (through an `onClickSfx` prop), and
there are 9 real sliders, not 10._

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

Existing palette (`cinematicClick`, `audio.ts:1468`): **soft** = sub thump
150→62 Hz + warm ping 660→990 Hz + metallic latch tick 2.6 kHz + air sheen +
1568 Hz tail; **toggle** = same brighter with a second latch; **danger** = two
low thuds; **canvas** = short low sine + blip; **hover** = tiny noise + 760 Hz
blip. Recorded overrides live in `UI_CLICK_FILES` → `sfx/ui/click.mp3`
(default) and `sfx/ui/click-danger.mp3` (**missing from disk — see below**).
Other UI cues that already exist: `playLevelUp`, `playStatTick`,
`playStatDone`, `playStarFly`, `playWaveAdvance`, `playShadowArtReady`,
`selectHunter`, `skillPreview`, `transition.mp3`, `wave-clear.mp3`.

## Verified silent controls

These opt out of the delegated click **and** play nothing of their own.

| Control | Where | Now | Suggested cue |
| --- | --- | --- | --- |
| Touch medallions (utility / attack / skills) | `TouchControls.tsx:753,806,830` → `pressAction` | silent press — battle sounds come from the action, not the button | `press` — 12 ms tactile tick, quiet enough to sit under combat |
| Joystick / direction pad | `TouchControls.tsx:702-725` (`startJoystick` / `updateJoystick` / `finishJoystick`, `data-sfx="none"` on the arrows) | silent — the whole touch surface had zero audio refs | `press` on grab, a soft `detent` when the stick crosses a direction gate |
| Graphics sliders (render scale, screen shake) | `GraphicsSettingsPanel.tsx:128,176` | silent while dragging | `detent` — rate-limited tick whose pitch tracks the value |
| Touch-editor sliders (scale, opacity, deadzone) | `TouchLayoutEditorBar.tsx:195,210,226` | silent while dragging | `detent` |
| Master **mute** toggle in Audio settings | `AudioSettingsPanel.tsx:70` → `update({ muted })` | silent (the title-screen mute *does* click — inconsistent) | `toggle` click on unmute |
| **Retry** on the download indicator | `DownloadIndicator.tsx:72` → `location.reload()` | silent | `retry` — soft double blip |
| **Backdrop tap-to-dismiss** (Armory, Pet Sanctuary, title modal, results pane) | `ArmoryOverlay:314`, `PetSanctuaryOverlay:159`, `TitleScreen:312`, `ResultsScreen:980` | silent close | `dismiss` — soft downward whoosh |

**Not silent (corrected):** the stat-allocation sheet has zero `audio.*` refs of
its own but receives `onClickSfx` from `App.tsx:2304`
(`(variant) => audio.click(variant)`), so ± clicks `toggle`, Reset clicks
`danger` and Commit clicks `soft`. Likewise the four Audio-settings sliders
already preview a click on pointer-up via `onPreviewSfx`; they were missing a
*drag* tick, not sound entirely.

Also structural: `UI_CLICK_FILES.danger` points at `sfx/ui/click-danger.mp3`,
which **does not exist**, so every danger click silently falls back to the
synth thud. Either ship the file or drop the entry.

## Implemented in batch 1

Two synth-only cues, no new files, wired behind the existing opt-out mechanism
so they cannot double-fire with the delegated click.

- **`AudioManager.uiCue(cue, value)`** (`audio.ts`) — `detent` is a woody
  bandpass tick plus a short triangle pip whose pitch rises with the slider
  value (45 ms rate limit); `press` is a 12 ms tick + low sine for touch pads
  (30 ms rate limit). Both ride the UI-click bus, so master mute, the SFX
  switch and "UI Click & Hover Sounds" gate them exactly like `click()`.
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
- Regression: `src/uiCue.test.ts` (6 tests) — pitch follows the value, each cue
  rate-limits on its own window, and all three gates silence them.

## Covered by the generic click, but worth their own cue

These already click (delegated), so they are not broken — they just all sound
the same, and several are moments where a distinct sound carries meaning.

| Moment | Where | Why it deserves its own sound |
| --- | --- | --- |
| Buy / sell / equip in the shop (14 buttons, zero audio refs) | `ShopOverlay.tsx` | money leaving the purse should sound like money; a *denied* purchase should sound different from a successful one |
| Unlock / respec a skill node (6 buttons, zero audio refs) | `SkillTreeOverlay.tsx` | an unlock is a reward moment, not a menu tick |
| Arena mode / entry buttons (10 buttons, zero audio refs) | `ArenaOverlay.tsx` | entering a PvP arena is a mode change, like `cta` |
| Graphics presets & quality tabs | `GraphicsSettingsPanel.tsx` | preset switch = a small "apply" confirmation |
| Keybind capture (armed → key pressed) | `KeybindingsPanel.tsx` | arming and capturing are two different events |
| Map pin select | `WorldMapPanel.tsx:353` (`data-sfx="custom"`) | verify it plays; a stone tap suits a map node |
| Pause / resume from the canvas HUD | `DesktopCanvasHUD.tsx` | pause should feel like a state change, not a menu tick |
| Touch-layout editor actions (13 buttons) | `TouchLayoutEditorBar.tsx` | save / reset / add-button are distinct verbs |

## Proposed palette (all distinct from the existing variants)

Recipes use the codebase's own vocabulary —
`noiseBurst(dur, freq, q, gain, pan, sweepTo, ui, filter, attack)` and
`tone(freq, dur, type, gain, endFreq, delay, ui, …)` — so each one is a few
lines inside `cinematicClick` (or a new `uiCue(name)` switch), with an
optional `sfx/ui/<name>.mp3` override later.

| Cue | Character | Sketch | Use for |
| --- | --- | --- | --- |
| `pip` | dry, tiny, pitched | `tone(880·v, .03, 'square', .012, 1320·v)` + 4 ms noise tick; `v` = 1.0 up / 0.75 down | stat ±, steppers |
| `detent` | woody tick, pitch follows value | `noiseBurst(.012, 1800+900·t, 6, .01)` + `tone(420+260·t, .02, 'triangle', .008)`; rate-limit 45 ms | sliders |
| `tab` | two-note marimba, soft | `tone(523, .05, 'sine', .02)` then `tone(784, .06, 'sine', .016, 784, .035)` | tabs, segmented switches |
| `toggle-on` / `toggle-off` | rising / falling pair | on: `tone(392→587, .07)` + latch; off: `tone(587→392, .07)` | switches, mute |
| `card` | paper + low body | `noiseBurst(.05, 1400, 1.2, .012, 0, 700, ui, 'bandpass', .01)` + `tone(180, .06, 'sine', .02, 120)` | roster / mode / item cards |
| `purchase` | coin shimmer + confirm | two bright sines 1568/2093 Hz, 40 ms apart, + `noiseBurst(.09, 5200, 3, .012, 0, 7000, ui, 'highpass')` | buy, upgrade, claim |
| `deny` | muted double buzz | `tone(140, .07, 'square', .018, 110)` ×2 at 90 ms, lowpassed | insufficient funds, locked |
| `equip` | metal clink + latch | `noiseBurst(.02, 4200, 8, .02)` + `tone(1240, .04, 'triangle', .014, 980)` + latch tick | equip / unequip |
| `salvage` | crunch + coin | `noiseBurst(.07, 900, 1.5, .02, 0, 300)` + coin pair | break down |
| `stamp` | thud + shimmer | `tone(120, .12, 'sine', .05, 55)` + `tone(1568, .16, 'sine', .008, 1568, .03)` | commit build, confirm dialogs |
| `sweep-back` | descending air | `noiseBurst(.12, 2600, 1.4, .012, 0, 500, ui, 'bandpass', .02)` | reset, undo, back |
| `dismiss` | soft downward whoosh | `noiseBurst(.14, 1800, 1.1, .01, 0, 400, ui, 'bandpass', .03)` | backdrop tap, close |
| `press` | 12 ms tactile tick | `noiseBurst(.012, 3000, 3, .008)` + `tone(300, .012, 'sine', .006, 220)` | touch medallions |
| `lift` / `drop` | grab / settle | lift: `tone(300→420, .04)`; drop: `tone(420→260, .05)` + tick | touch edit drag |
| `unlock` | rising arpeggio | 523/659/784/1046 Hz, 45 ms apart, sine, soft | skill node, reward |
| `retry` | soft double blip | `tone(660, .04)` ×2 at 110 ms | download retry |

Design rules that keep them from fighting the game: keep every UI cue under
~150 ms and under the combat bus (`gainFor(true)` already gates them), pitch
vary ±4% like `click` does, and never stack two cues on one gesture — the
delegated handler's 28 ms debounce should extend to the new cues.

## Suggested rollout

1. ~~**Cheap, high value:** `detent` on the sliders, `press` on the touch
   medallions and joystick.~~ **Done in batch 1** — 9 sliders + touch pads +
   the Audio-settings mute toggle. (The stat-sheet cues I first proposed here
   turned out to be unnecessary: that sheet already clicks through a prop.)
2. **Meaningful:** `purchase` / `deny` in Shop, `unlock` in Skill Tree,
   `equip` / `salvage` in Armory (replacing the generic `danger`/`soft` there).
3. **Consistency:** `dismiss` for backdrop taps, `tab` for tab strips,
   `lift` / `drop` for touch edit-mode drags, `retry` for the download button.
4. **Recorded overrides (optional):** ship `sfx/ui/click-danger.mp3` (or drop
   the entry), then add mp3 overrides for `purchase`, `unlock` and `press` if
   the synth versions feel thin on phone speakers.

## Still to verify on a device

Map pin select (`WorldMapPanel.tsx:353`) and the title screen's arena/continue
branches route through callbacks I could not confirm statically — check them
before calling either a gap.