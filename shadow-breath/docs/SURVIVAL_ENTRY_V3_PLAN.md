# Survival Entrance v3 — title, blurb, live decode, camera push-in, battle pose

> **Superseded.** Survival's entrance is no longer a separate screen: the arena
> ladder in the menu is the loading screen (`docs/ENTRANCE_METER_PLAN.md`), and
> `SurvivalEntryScreen` / `survival-entry.css` were deleted. Kept for history.

## Plan only — no code yet

Your note names five things the current screen does not do. Restated as a spec:

1. **Title and description are missing.** The screen says `Frozen Abyss / WAVE 01` and
   nothing else. A loading screen should tell you where you are going.
2. **The decode animation is gone.** The story card shows files being read; mine shows
   a static `PREPARING THE ARENA · 92%`. The decode is still real, it is just invisible.
3. **No camera movement.** The frame is static while you wait.
4. **The figure is in the selection pose**, the same idle sway you saw in the menu.
5. Everything above has to happen **while the assets are checked** — the readout and the
   push-in are two views of the same gate, not decoration on top of it.

## 1. Layout

```
┌──────────────────────────────────────────────┐
│  SURVIVAL · NORMAL                           │  kicker
│  Frozen Abyss                                │  title (arena)
│  The ice keeps what it kills.                │  NEW: arena blurb
│                                              │
│              [ hero figure ]                 │  portrait, battle pose
│              Hana                            │
│              Sakura Arcanist                 │
│                                              │
│  ▸ reading survival-5-frozen-abyss.webp  3/7 │  NEW: live decode line
│  ▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░                    │  progress track
└──────────────────────────────────────────────┘
```

The readout and track are **pinned to the bottom edge, outside the camera transform**, so
they stay legible at any zoom. Title, blurb and figure live *inside* it and move.

## 2. Arena blurbs (new, six lines)

The story definitions have subtitles (`'Petals fall. The guardian wakes.'`) but they
belong to chapters, not arenas — Frozen Abyss is not Cherry Blossom Shrine. Add
`SURVIVAL_ARENA_BLURBS` beside `SURVIVAL_ARENA_NAMES` in `config.ts`, indexed the same
way (wave N → index `(N-1) % 6`):

| Arena | Blurb |
| --- | --- |
| Frozen Abyss | The ice keeps what it kills. |
| Tempest Bridge | Cross it before the storm crosses you. |
| Ashen Colosseum | The crowd is quiet. The sand is not. |
| Obsidian Bonefield | Something under the floor is counting your steps. |
| Shattered Void Rift | The ground here is a suggestion. |
| Eclipse Crucible | Last light. First blood. |

Pure table, testable, one line each — no wrapping at 360px landscape.

## 3. Live decode readout

`assets.ensureDecoded(entries, onProgress, onFile)` already hands us exactly this; the
current screen throws the `onFile` callback away. Restore it:

- line: `Reading <file> · <shown>/<total>` — file names revealed one at a time at 140ms,
  same pacing as the story card, so a warm cache still shows motion
- a check `✓` replaces the spinner as each file settles
- track: thin bar with a moving shimmer, filling with real decode progress
- phase text swaps to `Arena ready — entering` at the gate, then auto-enters at 720ms

This is not fake progress: every number comes from the decode callbacks that gate entry.

## 4. Camera push-in, driven by the gate

One custom property does the whole move:

```
--sv-dolly: 0 → 1     (dolly = max(decodedProgress, easedHold(elapsed)))
```

`easedHold` climbs across the 1500ms minimum hold, so a **fully cached** load still
dollies instead of snapping — the camera is paced by the hold when the cache is warm and
by real decode when it is cold. Whichever finishes last is the one that lands it.

| Layer | Transform | Reads as |
| --- | --- | --- |
| `.sv-scene` (figure + title) | `scale(1 + 0.20·dolly)`, origin `50% 86%` | pushing in on the hero's feet |
| `.sv-bg` (arena) | `scale(1.14 − 0.14·dolly)` | the arena settles behind while the hero grows → depth |
| title + blurb | opacity `1 − 0.9·dolly`, `translateY(-6px·dolly)` | the words get out of the way as you arrive |
| readout + track | **no transform** | stays readable the whole time |

Transform and opacity only — no layout, no canvas re-render. Under
`prefers-reduced-motion: reduce` the dolly is disabled and the fade is shortened.

## 5. Battle pose

`drawCharacterPreview()` (`renderer.ts:6479`) currently draws `atlas.rowMap.idle` with a
210ms frame loop — that is the menu's selection sway. Add a `pose` argument:

```ts
drawCharacterPreview(ctx, char, assets, timestamp, 'full', undefined, 'battle')
```

- `'spotlight'` (default, unchanged) — what the menu and boss cards get today
- `'battle'` — faster idle loop (160ms) with a small breathing offset, plus a **combat
  flourish every 1.9s**: a 0.45s sweep through `atlas.rowMap.attack`, 10px lunge at the
  peak, and a short arc in the hero colour on the beat

The entrance uses `'battle'` from the moment the dolly passes **0.75** (or decode clears,
whichever is first) and fires the one-shot `.spotlight-flash` slash on the switch, so the
hero *draws* into stance as the camera arrives. Before that it stays `'spotlight'`, so
you see the calm portrait first and the change reads as a beat.

The default argument keeps `MainMenu` and every other caller on today's behaviour, and a
test asserts the default is still the idle row.

## 6. Files

| File | Change |
| --- | --- |
| `config.ts` | `SURVIVAL_ARENA_BLURBS` + `survivalArenaBlurbFor(wave)` |
| `renderer.ts` | `pose` argument on `drawCharacterPreview`; extract `battlePoseFrame(t)` pure helper |
| `components/StageLoadingScreen.tsx` | `HunterCanvas` takes `pose` and passes it through |
| `components/SurvivalEntryScreen.tsx` | blurb line, live decode readout, `--sv-dolly` plumbing, pose switch at 0.75 |
| `styles/survival-entry.css` | scene/bg dolly, title fade, pinned readout, reduced-motion kill-switch |
| `components/survivalEntry.test.tsx` | new assertions (below) |

Roughly 150 lines of component change, 60 of CSS, 40 of renderer.

## 7. Tests

- `survivalArenaBlurbFor(wave)` — six lines, cycles, never empty, and wave 7 matches wave 1
- `survivalDolly(decoded, elapsed)` — 0 at mount, 1 when decoded and the hold is spent,
  monotonic in both arguments, never > 1
- `battlePoseFrame(timestamp)` — returns the attack row inside the flourish window and
  the idle row outside it; default `pose` still renders idle (guards the menu)
- SSR: title, blurb, `Reading …`/`Preparing …` line and the progress `role="progressbar"`
  are all present; the hunter and arena still resolve per wave

## 8. Risks

- **Text inside a scaling container** gets blurry on some Android GPUs. Mitigation: the
  title fades out as it scales (it is never read at full zoom) and the readout sits
  outside the transform entirely.
- **Motion sickness / battery**: the dolly is one transform on two layers for ≤3s, and is
  switched off under reduced-motion. No per-frame JS.
- **Renderer signature change** touches every preview caller. Mitigation: optional
  argument with today's behaviour as the default, plus the default assertion test.
- **File names on screen**: you asked for the decode animation, so they come back. If the
  names read as noise, swapping them for `Checking arena art · 3/7` is a one-line change.

## 9. Open questions

1. **Blurb voice** — the terse one-liners above (my pick), or should each line name the
   threat the way story chapters do (`Parry the charge. Respect the slam.`)?
2. **Do the words leave?** Title and blurb fade as the camera pushes in (my pick — the
   hero is the destination) or stay pinned for the whole entrance?
3. **Battle pose**: looping combat idle with a flourish every 1.9s (my pick), or a single
   ready stance that lands exactly when the arena is ready, then holds?

## v3.1 — the corrections after the first real-screen look

The v3 build was judged "bad" on the real screen. Two defects were in the CSS,
not in the direction:

1. **Letterbox bands were not treated as safe area.** The top bar (6.5% of the
   viewport) sat *over* the arena name and the pinned readout sat *inside* the
   bottom bar (`bottom: 4.2vh` against a `6.5%` band), so the decode line was
   half-swallowed by black. Bars are now a single `--sv-bar` variable and both
   the plate padding and the foot offset are computed from it.
2. **The whole screen was scaled.** `transform: scale(1 + 0.2·dolly)` on
   `.sv-scene` moved the *type* through 20% of travel — soft glyphs and a
   Ken Burns zoom rather than a camera. The camera now moves layers only:
   backdrop `1 → 1.06`, hero canvas `1 → 1.14` from a bottom origin, and every
   word stays at 1:1.

Two arguments were also reversed:

- **The head no longer fades.** v3 dissolved the title and blurb to 8% opacity
  as the camera arrived, which re-created the "you hide everything" complaint.
  They now hold full opacity and only lift 6px.
- **The hero is in battle pose from the first frame.** The 0.75 pose switch
  popped the idle row into the attack row mid-push-in. No pop now; the flourish
  simply runs on its own cadence.

Cadence and hold were retuned with the pose: flourish every **2.8 s** for
**0.42 s** (was 1.9 s / 0.45 s), lunge 8px (was 10px), 200 ms idle loop (was
160 ms), hold **1800 ms** (was 1500 ms) and auto-enter **650 ms** (was 720 ms) —
the extra 300 ms is reading time for a title plus a one-line blurb that no
longer disappears.

## v3.2 — dossier poses per mode

The battle pose is now one of four, and `previewPoseForMode(mode)` is the only
place that decides which:

| Mode | Pose | What it draws |
| --- | --- | --- |
| Story | `spotlight` | the selection sway (unchanged default) |
| Survival | `battle` | idle loop + attack-row flourish every 2.8s |
| Boss Rush | `running` | run row (row 1), 110 ms steps, 5px bounce per two steps |
| Lantern | `celebrate` | special row (row 3), frames ping-pong at 220 ms, 6px hop every 1.1s |
| Dojo | `air` | jump from the **second state sheet** (row 0), 150 ms steps + a drawn lift |

`air` is the one pose that does not come from the action atlas: no action row
carries a jump arc, so it reads `STATE_ATLASES[char].rowMap.air` (push-off, rise,
apex, fall — 4 cells) at the same 512px cell and ground baseline, and falls back
to the normal idle if that sheet has not decoded.

**The arc is not in the art.** Measured across row 0, the feet stay on the same
baseline in every frame (spread 1–15px per hero) because the state cells are
ground-normalised. The first cut of this pose therefore crouched and stood up
without ever leaving the floor — the user's verdict was "it never jumped". The
renderer now draws the height itself: `AIR_LIFT_BY_FRAME = [0, 0.55, 1, 0.55]`
× `AIR_LIFT_PX = 20`, so the push-off is grounded, the rise is half up, the apex
is fully up, and the fall comes down. The ground shadow is not lifted with it,
which is what sells the height.

Scope: **the big dossier figure only.** The seven roster slots always draw the
`bust` portrait, the same in every mode — `PortraitSlot` has no `pose` prop at
all, because the bust branch is a static crop authored against the idle cells
and cannot follow a pose anyway.

### Why the Dojo jump showed no jump at all

Not the renderer: the pose was wired and the arc was drawn, but the figure never
left the floor in the menu because **state sheets are never preloaded**
(`assets.ts` keeps all seven out of every preload wave — a 2048² atlas decodes to
~16.8 MB, so the sheet is fetched only for the hero in the current battle). In
the menu nothing asked for it, so `usableImage` returned undefined and the pose
fell back to the idle row.

`MainMenu` now requests the sheet while the selected mode needs it
(`ensureHeroStateAtlas`) and releases it as soon as it does not
(`releaseHeroStateAtlas`), so Dojo pays for exactly one sheet, and only while the
menu is pointing at it. The renderer keeps the idle fallback on purpose — a
missing sheet gives an idle hero, never a blank — and there is a test for it.
