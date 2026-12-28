# Mode-specific stage selection — plan

*Asked for:* "when you press select chapter … survival, boss rush will show their
chapters too? just different design appropriate?"

Below: what exists, what the code actually does (two surprises), the three
selectors, the plumbing, and the three decisions I need from you before writing
anything.

---

## 1. What exists today

| | Story | Survival | Boss Rush |
| --- | --- | --- | --- |
| CTA | `Select Chapter →` opens a panel | `Enter the hunt →` starts immediately | `Enter Boss Rush →` starts immediately |
| Selector | `StageSelectorPanel`: 2×3 boss-art tiles, stars, difficulty tabs, lock gates | none | none |
| Starts at | chosen chapter | wave 1, always | chapter 1, always |
| Record | `best` score, per-chapter stars | `survivalBestWave`, `survivalBestScore` | `bossRushBestTime` |

The plumbing already half-exists: `MainMenu` → `onStart(stage)` →
`BattleScreen initialChapter` → `pendingStage` → **both the entrance screen and
`createGameState`**. Survival's entrance is already parameterised by wave (`Wave 09`,
arena name, blurb all derive from it). So the UI has a slot for this; the run
just refuses to use it:

```ts
// simulation.ts:157 — every non-story mode is forced back to 1
const startChapter = mode === 'story' ? clamp(initialChapter) : 1;
```

## 2. Two things the code does that the menu says it doesn't

**(a) Boss Rush has only ever fought one boss.** The boss is picked by
`bossForStage(stageForState(state))`, and `stageFor` is:

```ts
return mode === 'story' ? chapter : wave;   // config.ts:2409
```

In Boss Rush only `chapter` advances (`simulation.ts:7132`); `wave` stays `1`
forever. Probed a live run: first fight `samurai`, then after the clear the
banner reads `Boss Rush · 2 / 6` **and the next boss is `samurai` again** — six
samurai with a 1/6 … 6/6 counter. Every per-fight scaling keyed off `stage`
therefore also never ramps.

**(b) The "+45% HP between bosses" copy is mislabelled.** Nothing in the code
raises boss HP between fights. What *is* `45%` is the heal: on advance,
`healAmt = maxHp * 0.45` (`simulation.ts:7143`). So the line describes a heal,
not enemy scaling.

Both matter here, because a Boss Rush "chapter selector" is meaningless while the
chapter doesn't select the boss.

## 3. The three selectors

Same dossier shell for all three (kicker row, `← Hunter` back link, editorial
title), **different content** — that part is not negotiable, the modes are not
the same shape of thing.

### Story — unchanged
2×3 boss-art tiles, stars per difficulty, lock gates, difficulty tabs. Nothing
to touch.

### Survival — the arena ladder
Survival's "chapters" are its six arenas, and they already cycle on the wave
number: arena `(wave − 1) % 6`. So arena *i* **is** wave *i* — no new content,
no invented tiers.

- Six wide 16:9 **backdrop slivers** (not boss portraits — arenas aren't bosses)
  in a horizontal rail, each with a big zero-padded wave numeral and the arena
  name over its own art: `01 Frozen Abyss … 06 Eclipse Crucible`.
- No stars, no difficulty tabs (difficulty lives in the header). Instead: your
  **best wave** printed on the rail, and the arena you died in marked.
- A terminal tile reading `∞` — the run continues past 06 back to 01.
- Selected tile states exactly what it means: `Starts at Wave 03 · demons
  ×1.34 HP`.
- CTA: `Enter at Wave 03 →`.

### Boss Rush — the gauntlet rail
Boss Rush *is* bosses, so portraits are right here (the `BossPortrait` canvas
already exists in `StageSelectorPanel`).

- Six boss tiles in order with connector arrows between them — the chain is the
  design, because the mode is a chain.
- Each connector carries the real number: `+45% HP healed`.
- Picking Lord IV dims I–III and marks them **Skipped**, and the tail reads
  `3 fights · Lord IV → Lord VI`.
- No stars, no locks (see D3). Fastest clear printed beside the full-run entry.
- CTA: `Begin at Lord IV →`.

## 4. What has to change in the game, not just the menu

1. **`stageFor` must use `chapter` for Boss Rush.** One line, and it fixes the
   bug in 2(a): bosses then follow the chapter, per-fight scaling ramps, and
   `stageContentFor`/`stageDecodeEntries` line up with what's spawning. Survival
   keeps `wave` — that is correct for that mode.
2. **`createGameState` honours a start point per mode.** Survival: `wave =
   start`, banner + arena name from it. Boss Rush: `chapter = wave = start`.
   Story: unchanged.
3. **Records policy** (D2) — `App.tsx` compares `survivalBestWave` /
   `bossRushBestTime` on run end.
4. **Entrance screens.** Survival's is already wave-parameterised: a start at
   wave 3 shows *Ashen Colosseum* + its blurb + `Wave 03` with no changes.
   Boss Rush uses the story card, so its stage must be the entry boss — plus its
   decode set (`stageDecodeEntries(start, 'bossRush')`) must be that boss's
   atlas, or the entrance decodes the wrong art.
5. **Menu state.** `selectingStage` becomes per-mode; Esc returns to the hunter
   panel, ← → cycles tiles, Enter starts (matches Story's keys already).
6. **Copy fix.** `+45% HP between bosses` → what it actually is.

## 5. Decisions — ANSWERED

D1 = (a) real wave stats, **plus rewards scale** (implemented as
`stageRewardScale`, survival only). D2 = (a) no records from entry runs, **and the
entry stage is stored** (`save.runLog`). D3 = (a) everything open, **and the entry
point doubles as a research instrument** (any entry wave accepted, so organic-12
vs entry-12 can be compared from the log).

`bossRushBestTime` is wiped once on upgrade (it was six Samurai); see
`docs/PATCH_NOTES.md`.

## 5b. Decisions (original ask)

**D1 — Does starting at Wave 03 fight wave-3 demons?**
`(a) Yes, real wave` — enemy HP ×1.34, and that is the point of picking a later
arena: it's a harder entry, and the rail prints the multiplier. *(my pick)*
`(b) Arena only` — you start in Ashen Colosseum but with wave-1 stats. Cosmetically
nicer for a first-time player, and dishonest: the rail would be lying about what
the tile does.

**D2 — Can an entry run post a record?**
`(a) No` — `survivalBestWave`, `survivalBestScore` and `bossRushBestTime` only
update when the run started at 1 / Lord I. Entry runs still show their result
screen, just flagged `Entry run · not a record`. *(my pick — otherwise
`bossRushBestTime` becomes "start at Lord VI" and survival best-wave is a
one-tap 5.)*
`(b) Yes, unranked modes aren't worth the code` — simpler, and the records stop
meaning anything.
`(c) Separate entry records` — a second column per mode. Most data, most UI.

**D3 — Are the six arenas and six lords open from the start?**
`(a) All open` *(my pick — both modes are optional side content; gating them
adds save fields and a lock UI for no real progression story)*
`(b) Gated` — arena *i* needs best wave ≥ *i*; lord *i* needs the previous lord
cleared in Boss Rush. Coherent, needs two new save fields and unlock rules.

I won't change balance or records on my own read of it, so D1 and D2 need your
call. D3 I'd default to (a) unless you say otherwise.

## 6. Build order and size

| Step | Files | Size |
| --- | --- | --- |
| 1. Boss-select fix + start-point plumbing + tests | `config.ts`, `simulation.ts`, `BattleScreen.tsx` | ~80 lines, 8 tests |
| 2. Survival arena ladder | new `SurvivalSelectorPanel.tsx`, `stage-selector.css` | ~140 lines + CSS |
| 3. Boss Rush gauntlet rail | new `BossRushSelectorPanel.tsx`, reuses `BossPortrait` | ~130 lines + CSS |
| 4. Menu wiring, CTA labels, keys | `MainMenu.tsx` | ~60 lines |
| 5. Entrance/decode correctness + records policy | `BattleScreen.tsx`, `App.tsx` | ~40 lines, 4 tests |

Tests that must exist before this ships: a live Boss Rush run visits six
*different* bosses; survival started at wave 3 spawns wave-3 enemies and shows
Ashen Colosseum in the entrance; entry runs don't post records; both panels
render their tiles from the existing config (no hardcoded arena/boss names);
Story's panel is byte-for-byte unchanged.

## 7. Risks

- **The boss fix changes difficulty of an existing mode.** Six samurai → six
  different lords with rising HP is not a small change; it will feel much harder
  than today. If `bossRushBestTime` is already recorded by players, the fix
  invalidates it. Worth a one-line note in the mode's card.
- **Survival entry at wave 6+** hits `survivalBossScale` (×1.25 every 6 waves)
  immediately on the first boss. That's the honest consequence of D1(a).
- The three panels share a lot of structure; if two of them drift, the dossier
  shell should be extracted — but not before the design settles.
