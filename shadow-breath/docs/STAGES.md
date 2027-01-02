# Stages — the single stage reference

This is the one file that describes the game's stages. It mirrors the runtime
source of truth, `STAGE_DEFINITIONS` in `src/game/config.ts` (names, bosses,
threat lines, tips), plus the tuning constants that live nearby in the same
file. Historical notes in `PATCH_NOTES.md` and the various `*_PLAN.md` docs are
records of past work, not stage descriptions — when they disagree with this
file, this file (and the code it cites) wins.

## How stages map to modes

Stage numbers come from `stageFor(mode, chapter, wave)`:

- **Story:** 6 chapters × 3 episode parts. Chapter = stage (1–6). Each chapter
  is a waves phase followed by its boss (boss trigger at 60% of the cumulative
  kill goal; Stage 1 is special-cased to 24 of 30 kills).
- **Abyss:** a 7-wave timed gauntlet; wave *n* fights the Stage *n* boss.
- **Boss Rush:** 7 fights in stage order, ending at the Throne (Stage 7) on a
  compressed HP curve.
- **Survival / Endless:** wave = stage, cycling the 7 stage definitions.
  Boss HP scales +25% per loop (`survivalBossScale` in `spawnEnemy`).

## Stage table

Minion HP scales with stage: `hp × (1 + (stage − 1) × 0.17)`; minion damage
gets `+ floor(stage / 2)`. Difficulty multipliers apply on top of everything
(boss HP: Easy ×0.85 / Normal ×1.0 / Hell ×1.3; enemy HP: Easy ×0.85 /
Normal ×1.0 / Hell ×1.65 — see `DIFFICULTY_CONFIG` in `src/game/difficulty.ts`).

| # | Stage | Boss | Story boss HP | Minion HP × | Demon pool (Story) |
|---|---|---|---|---|---|
| 1 | Cherry Blossom Shrine | Corrupted Shrine Guardian (Samurai) | 600 | 1.00 | demon, fast |
| 2 | Inferno Fortress | Asura, Six-Armed Warlord | 650 | 1.17 | + armored |
| 3 | Moonlit Dragon-Peak Temple | Dragon-Oni, Warlord of the Cursed Storm | 650 | 1.34 | + armored |
| 4 | Blood Eclipse Citadel | Demon God, Sovereign of the Eclipse | 600 | 1.51 | + winged |
| 5 | Moonlit Kitsune Shrine | Kitsune, the Nine-Tailed Mirage | 700 | 1.68 | + reaper |
| 6 | Subterranean Webbed Cavern | Arachnid, Queen of the Webbed Abyss | 900 | 1.85 | + inferno |
| 7 | The Throne of the Six Seals | Sovereign Kurokage, Six-Seal Demon Lord | 2200 (campaign) | 2.02 | — (finale) |

Base minion stats (`ENEMIES` in `config.ts`): demon 85 HP / 10 dmg,
fast 58 / 6, armored 170 / 16, winged 70 / 10, reaper 95 / 14, inferno 150 / 18
*(plus flat `enemyFlatHpBonus`: Easy +50, Normal +200, Hell +500; see `BALANCE.md`)*.

> **Continent II (Chapters VIII–X):** Planned expansion east of the Throne of Six Seals — see [WISTERIA_FRONTIER_STORYLINE.md](./WISTERIA_FRONTIER_STORYLINE.md).

## Kurokage HP pools by mode (Stage 7)

Kurokage is the only boss with per-mode pools (`spawnEnemy` in
`src/game/simulation.ts`):

| Mode | Pool | Constant |
|---|---|---|
| Story (campaign finale) | 2200 | `KUROKAGE_CAMPAIGN_HP` |
| Abyss / Survival / other | 3200 (Survival ×1.25 per loop) | `KUROKAGE_STORY_HP` |
| Boss Rush (fight VII) | 900 | `KUROKAGE_RUSH_HP` |

His three seals are HP-gated phases: Phase 1 (Iaido + Counter Barrier),
Phase 2 (Dual-Boss Echoes + Judgment), Phase 3 (Blink-Step + Calamity
Convergence; the Decree reflects damage, ending in a 2.5s Exhausted Kneel
punish window).

## Story waves per chapter (kills per wave)

From `DIFFICULTY_CONFIG.storyWaves` in `src/game/difficulty.ts`:

| Chapter | Easy | Normal | Hell |
|---|---|---|---|
| 1 | 6, 8 (14) | 8, 8, 8 (24) | 8, 9, 9, 10 (36) |
| 2 | 8, 8 (16) | 8, 10, 10 (28) | 9, 10, 11, 12 (42) |
| 3 | 7, 8, 9 (24) | 8, 9, 10, 10 (37) | 9, 10, 11, 12, 12 (54) |
| 4 | 8, 9, 10 (27) | 10, 10, 12, 12 (44) | 10, 11, 12, 13, 14 (60) |
| 5 | 9, 10, 11 (30) | 9, 10, 10, 11, 12 (52) | 10, 11, 12, 12, 13, 14 (72) |
| 6 | 10, 11, 12 (33) | 10, 11, 12, 12, 13 (58) | 11, 12, 13, 13, 14, 15 (78) |

Stage 1 has extra tuning in `STAGE_1_TUNING` (`config.ts`): 30-kill quota,
boss at 24 kills, spawn interval 1.0s, adds throttled to 2 alive / 2.0s while
the boss lives.

## Per-stage notes (from `STAGE_DEFINITIONS`)

- **1 · Samurai** — "Parry the charge. Respect the slam." Heavy-strike the
  charge to parry; stand in safe zones when the shrine shatters.
- **2 · Asura** — "Jump the chains. Punish the smash." Jump the waist-high
  chain snare; parry the flurry (L), dash behind the smash; Phase 2 adds
  fissures and lava puddles.
- **3 · Dragon-Oni** — "Jump the maw surge. Dodge the dive." Maw surge and
  Storm-Glaive Dive are single-lane; parry the Shadow-Glaive Crescent lunge;
  Eclipse finale: stand between lightning markers, jump the center shockwave.
- **4 · Demon God** — "Leap the crescent. Outrun the eclipse." Parry the
  Eclipse Glide sweep, jump the delayed afterimage; dodge outside the
  Judgment Plunge bloom; Cataclysm: sprint to the edges, jump the crystal
  shockwave.
- **5 · Kitsune** — "Mind the mist. Punish the plunge." Dash opposite the
  Spirit-Mist glide or parry the pass-through; jump the Phantom Thrust fan;
  in Mirage Ambush the real Kitsune strikes last (crimson tail tips).
- **6 · Arachnid** — "Break the webs. Leap the crystals." Parry the Scythe
  Rush uppercut or jump the charge; cut glowing Shadow-Silk webs or jump
  them; Brood Cataclysm safe zone is the glowing center, then dash/i-frame
  the X-cleave. She submerges (untargetable) for stretches.
- **7 · Kurokage** — "The six seals break. Face the sovereign." Three phases
  (above); Phase 2 echoes must be defeated to clear pressure; Phase 3 Decree
  reflects damage as a Counter Lance — don't throw projectiles into the
  barrier; punish the 2.5s Exhausted Kneel after Calamity Convergence.

## Where things live in code

- Stage names/bosses/tips/backdrops: `STAGE_DEFINITIONS`, `config.ts`
- Boss HP constants: `STAGE_1_TUNING`, `ASURA_STORY_HP`, `DRAGON_ONI_STORY_HP`,
  `DEMON_GOD_STORY_HP`, `KITSUNE_STORY_HP`, `ARACHNID_STORY_HP`,
  `KUROKAGE_{STORY,CAMPAIGN,RUSH}_HP` — all in `config.ts`
- Boss skills/patterns: per-boss `*_BOSS_SKILLS` constants in `config.ts`,
  executed in `src/game/simulation.ts`
- Minion roster & scaling: `ENEMIES`, `demonPoolForStage`, `spawnEnemy`
- Waves/difficulty: `DIFFICULTY_CONFIG` in `src/game/difficulty.ts`
- World-map episode structure: `src/game/worldMap.ts`
