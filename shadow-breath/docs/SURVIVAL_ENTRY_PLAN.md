# Survival entrance — shipped in `4d736c8`

> **Superseded.** Survival's entrance is no longer a separate screen: the arena
> ladder in the menu is the loading screen (`docs/ENTRANCE_METER_PLAN.md`), and
> `SurvivalEntryScreen` / `survival-entry.css` were deleted. Kept for history.

## 1. What happens today (verified in source)

| Fact | Where |
| --- | --- |
| Survival's entrance is the **story** loading screen | `BattleScreen.tsx:1157` renders `StageLoadingScreen` whenever `pendingStage !== null`, passing `mode` through |
| It only ever appears **once per run**, at the start | waves themselves do not pause: "Endless Survival/Lantern waves transition seamlessly in-arena" (`BattleScreen.tsx:372-374`) |
| The label says Survival, but the content is a story chapter | `chapterLabel` becomes `Wave N · Survival`, while `definition.name`, `subtitle`, `boss`, `bossTitle`, `bossThreat` and `tips` all come from `stageContentFor(stage)` — the story chapter cycled by wave (`config.ts:2327`) |
| It decodes weight-split art behind the scenes | `stageDecodeEntries(stage,'survival')`: backdrop 34 %, boss atlas 28 %, boss death sprite 8 %, demon pool + clan minions 30 % |
| Timing contract | `MIN_DISPLAY_MS 1500`, `AUTO_ENTER_MS 720`, `MAX_DISPLAY_MS 30 000`, Enter skips once ready, Esc cancels, click anywhere enters |

So the mode's first impression is: a story chapter name, a single boss portrait,
"Demons Ahead" chips and chapter tips — for a mode with **no chapter, no single
boss, and a different arena every six waves**. It also burns the one moment where
the game could tell you something Survival actually cares about: your record.

## 2. What Survival already owns that the screen ignores

- `survivalArenaNameFor(wave)` → `Frozen Abyss`, `Tempest Bridge`, `Ashen Colosseum`,
  `Obsidian Bonefield`, `Shattered Void Rift`, `Eclipse Crucible` (cycles every 6)
- `SURVIVAL_BACKGROUNDS` — six arena backdrops already decoded for this exact wave
- `survivalBestWave` / `survivalBestScore` — already passed into `BattleScreen`
- `rankFor(..., wavesSurvived)` — S/A/B/C/D pace ladder, already driving the HUD

None of it is on the entrance. That is the whole redesign in one sentence: **sell the
arena and the record, not a boss you will meet in ninety seconds.**

## 3. Beat sheet — 2.6 s, skippable from frame one

| Beat | Time | What happens |
| --- | --- | --- |
| **Drop** | 0.0–0.6 s | Arena backdrop lands from 1.18× scale. Letterbox bars snap in from top and bottom. `SURVIVAL` stamps in, wide letter-spacing, no chapter numeral. One low hit + the existing `playStageEnter()` stinger. |
| **Arena** | 0.6–1.4 s | Arena name in display type, with the wave number as a huge ghost numeral behind it (`Wave 07` → `07` at 12 % opacity). This is what replaces "Chapter I · <boss name>". |
| **Record** | 1.4–2.2 s | `BEST · Wave 12 · 48,320` counting up from zero in 400 ms. No record yet → `FIRST DESCENT`. Difficulty chip on the right, same colour as `DIFFICULTY_CONFIG`. |
| **Hunter** | 2.2–2.6 s | Hero canvas (reuse `HunterCanvas`) slides in from the left; three rank rungs (D · C · B) tick past beneath it as a chase tease. Auto-enter fires. |

Then the arena takes over — no second screen, no extra tap.

**Deliberately dropped for Survival:** boss portrait, boss threat line, "Demons Ahead"
chips, chapter tips, the per-file decode readout. The readout stays for Story and
Boss Rush, where the wait is real and the files are worth naming.

**Deliberately kept (already shipped and tested):**

- real decode gating with the same entries, `MIN_DISPLAY_MS`, `AUTO_ENTER_MS`, 30 s ceiling
- Enter skips once ready · Esc / Android back cancels · click anywhere enters
- `TitleBackdropParticles` (still respects the `ambientParticles` setting)
- **no new art assets** — six backdrops already exist, hero preview already exists

## 4. Build plan

1. **`src/components/SurvivalEntryScreen.tsx`** (new, ~200 lines)
   Props: `wave, difficulty, char, assets, audio, keybindings, touchMode,
   ambientParticles, bestWave, bestScore, onEnter, onCancel`.
   Owns decode gating by calling `assets.ensureDecoded(stageDecodeEntries(wave,'survival'), …)`
   with the same callback contract `StageLoadingScreen` uses today.
2. **`src/styles/survival-entry.css`** (new) — the four beats as transform/opacity
   keyframes only. All motion wrapped in `@media (prefers-reduced-motion: reduce)`
   falling back to plain fades.
3. **`BattleScreen.tsx`** — one branch at the existing call site:
   `mode === 'survival' ? <SurvivalEntryScreen …/> : <StageLoadingScreen …/>`,
   passing the two best-record props it already receives.
4. **Extract `useStageDecode(assets, entries, timing)`** from `StageLoadingScreen` so
   both screens share one implementation of the gate. This is the only risky step —
   mechanical, and the existing UI tests must stay green.
5. **Tests** (`src/components/survivalEntry.test.tsx`):
   - arena name cycles with the wave (1 → Frozen Abyss, 7 → Frozen Abyss again)
   - record line shows the saved best; `FIRST DESCENT` when there is none
   - `onEnter` does **not** fire before decode resolves + `MIN_DISPLAY_MS`
   - Enter / click enter once ready; Esc calls `onCancel`
6. **Docs** — this file, plus a line in `docs/PERF_NOTES.md` on the frame cost.

## 5. Cost and risk

- **Frame time:** DOM + CSS transforms on a screen that already paints a full-bleed
  backdrop today. Zero extra canvas work beyond the hero preview that the story
  screen already draws. Target: no measurable entry cost on the low-end path.
- **No new network weight** — six backdrops and the hero preview are already in the
  decode set.
- **Risk:** the `useStageDecode` extraction is the one place a regression could hide
  (double-entering, or entering early on a cold cache). Mitigation: keep the gate's
  booleans identical, and assert "never enter before ready" in a test with fake timers.

## 6. Decisions taken (built to these)

1. **Decode readout: filenames dropped, gating kept.** The screen shows a thin
   progress line and `Preparing the arena · 64%`, then `Ready — entering the arena`.
   The gate itself is untouched: same weighted entries, 1500ms hold, 720ms
   auto-enter, 30s ceiling.
2. **Record line: not on the card.** The brief asked for a cinematic with the hero
   portrait; personal best is a one-line addition later if wanted.
3. **Option A shipped** — DOM screen, not an in-arena cinematic. No canvas cost on
   entry beyond the hero preview the story card already drew.

## 7. Original open questions (for the record)

1. **Hide the decode readout in Survival?** My recommendation: yes — a cinematic
   entrance should not show filenames. It stays for Story/Boss Rush.
2. **Record line content** — best wave + best score, or wave only? Two numbers can
   read as clutter at phone width.
3. **Option B, in-arena cinematic** (renderer letterbox + boss-intro-style omen
   before wave 1) — richer, shares code with `drawBossIntroScene`, but it costs
   canvas frames on entry, which is the budget we spent this whole pass defending.
   My recommendation is **A: DOM screen**, and keep the arena's own wave banner for
   in-fight beats.
