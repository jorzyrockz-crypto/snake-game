# The selection screen becomes Survival's loading screen (plan v2)

*Asked for:* "the loading meter be transferred to the [button] and the decoder
displayed in the description — this is for the entrance only" · then "yes so the
selection screen becomes the loading screen for survival".

v1 of this plan moved the meter and the decoder *inside* the full-screen entrance
screen. That is now the wrong shape: if the selection screen is the loading
screen, there is no second screen to move anything into.

---

## 1. Flow today

```
menu → [ Survival dossier ] → CTA "Choose Arena →"
     → [ arena ladder panel ] → CTA "Enter at Wave 04 →"
     → [ full-screen SurvivalEntryScreen ]   ← title, blurb, hero, camera,
                                               1800ms hold, 650ms auto-enter
     → [ arena ]
```

Two loading surfaces back to back: the panel is where you *choose*, the overlay is
where it *loads*, and the thing that tells you what is loading is the smallest
type on the second screen.

## 2. Flow after

```
menu → [ Survival dossier ] → CTA "Choose Arena →"
     → [ arena ladder panel ]
          · state SELECTING — six arenas, pick one
          · CTA "Enter at Wave 04 →"
          · press it ↓
          · state LOADING — the panel becomes the loading screen
          · CTA is the meter, filling; decoder in the line beneath it
          · gate opens → CTA lights up → auto-enter
     → [ arena ]
```

One screen. The panel keeps its own chrome (kicker row, `← Hunter`, the arena
title and its line) and gains a loading state, so nothing the entrance used to say
is lost — it is said on the screen you are already looking at.

## 3. The panel's two states

### SELECTING (today's panel, unchanged)

- Arena title + blurb of the highlighted arena, six backdrop slivers.
- CTA: `Enter at Wave 04 →`. Description: `Double-click an arena to start · entry
  runs are logged but never set records · rewards ×1.51`.

### LOADING (new)

- Nothing new is mounted behind the panel: no backdrop wash, no second hunter.
  The ladder you just used stays exactly where it is — the loading state changes
  the CTA and the line under it, and nothing else. (First cut mounted a full-bleed
  backdrop and the hunter in battle pose; both were removed on sight.)
- **The CTA is the meter.** Pill styled like `.spotlight-cta`: an accent fill
  grows inside it from the left while `ensureDecoded` runs, label
  `PREPARING THE ARENA`; when the gate opens the fill completes, the pill lights
  up, the label becomes `ENTER THE HUNT →` and the run starts.
- **The description is the decoder.** The line under the pill carries the real
  readout: `Decoding zeko-thunder-spark-v3.webp · 3/7` → `Arena ready · 7/7`.
- `← Hunter` becomes `← Cancel` in this state; `Esc` returns to SELECTING without
  starting.

## 4. What this changes architecturally

The decode gate currently lives in `BattleScreen`: it mounts
`SurvivalEntryScreen` for the pending wave and only calls `onEnter` once the wave's
art has decoded. If the panel loads, **the gate moves up into the menu**:

- `SurvivalSelectorPanel` calls `assets.ensureDecoded(stageDecodeEntries(wave,
  'survival'), onProgress, onFile)` on press, keeps the same "ready + 1800 ms
  hold" rule, then calls `onStartWave(wave)`.
- `MainMenu` owns the LOADING state so the panel can be unmounted cleanly on
  cancel, and passes the decode progress down.
- `BattleScreen` loses the survival branch entirely: it receives a ready wave and
  starts. The battle never mounts behind a still-loading screen, which is the one
  thing the current design guarantees and this one must keep.

Timings carry over untouched: `MIN_DISPLAY_MS` 1800, `AUTO_ENTER_MS` 650, the 30 s
ceiling, and the 96 % cap before ready, so the meter still cannot claim readiness
it does not have.

## 5. What dies

| Thing | Fate |
| --- | --- |
| `SurvivalEntryScreen.tsx` | **deleted** — the panel is the entrance now |
| `src/styles/survival-entry.css` | **deleted** (its letterbox/camera rules have no owner left) |
| `BattleScreen` survival branch + `pendingStage` survival path | **deleted** |
| `survivalDolly`, camera push-in | **deleted** — a panel does not push a camera in |
| `survivalEntry.test.tsx` | **migrated** — gate, decode set, arena/blurb, readout tests move to the panel |

Kept: `stageDecodeEntries`, `survivalArenaNameFor`, `SURVIVAL_ARENA_BLURBS`, the
existing entrance timings, and the hunter's battle pose.

**This is the part I need a yes on.** Two days of work went into the full-screen
cinematic entrance (title, blurb, letterbox, camera push, battle pose) and this
plan deletes it. It is the honest consequence of "the selection screen becomes the
loading screen" — there cannot be two — but it is the user-visible loss, not a
refactor detail.

## 6. Layout

```
┌───────────────────────────────────────────────────────────┐
│ Endless Survival · Best Wave 17            ← Cancel       │
│                                                           │
│   Frozen Abyss                    [ hunter, battle pose ] │
│   The ice keeps what it kills.                            │
│                       (arena backdrop wash)               │
│  ┌──────┐ ┌──────┐ ┌──────┐                               │
│  │ 01   │ │ 02   │ │ 03   │   … slivers stay visible,     │
│  └──────┘ └──────┘ └──────┘     the chosen one is lit     │
│                                                           │
│        ┌──────────────────────────────┐                   │
│        │ ▓▓▓▓▓▓▓░░░ PREPARING THE ARENA│  ← pill = meter  │
│        └──────────────────────────────┘                   │
│        Decoding zeko-atlas-v3.webp · 3/7                  │
└───────────────────────────────────────────────────────────┘
```

Pill: `width: min(420px, 82%)`, `min-height: 46px`; fill driven by `--sv-fill`.
Description: one line, ellipsis, `aria-live="polite"`. Reduced motion: no fill
transition, no shimmer.

## 7. Tests

- Panel in SELECTING renders six arenas, no meter, CTA `Enter at Wave 04`.
- Press → LOADING: pill has `role="progressbar"`, value ≤ 96, description carries
  a real filename from `stageDecodeEntries`.
- Gate open → pill `100`, label `Enter the hunt →`, `onStartWave` fires once.
- `Esc` during LOADING returns to SELECTING and never calls `onStartWave`.
- Cold-cache guarantee: `onStartWave` cannot fire before `ensureDecoded` resolves
  (mock a never-resolving decode, advance timers, assert not called).
- `BattleScreen` no longer branches on survival.

## 8. Scope

Survival only, as asked. Story keeps `StageLoadingScreen`; Boss Rush keeps its
gauntlet rail and its existing story-style loading card. If Survival proves out,
the same pattern ports to Boss Rush cheaply.

## 9. Risk

The menu now performs asset loading, which it has never done — a slow decode keeps
the player on the menu instead of a screen that *looks* like loading. Mitigation:
the panel's own loading state is explicit (lit pill, real filenames), `Esc`
always cancels, and the 30 s ceiling still forces the run to start.
