# Modes & difficulty

Canonical mode reference. Runtime sources: `GameMode` in
`src/game/types.ts`, `createGameState` in `src/game/simulation.ts`,
`DIFFICULTY_CONFIG` in `src/game/difficulty.ts`, and the mode overlays in
`src/components/`. Stage/wave structure lives in [STAGES.md](./STAGES.md).

## Game modes

| Mode | Id | What it is |
|---|---|---|
| Story Campaign | `story` | 6 chapters × 3 episode parts. Waves of demons, then the chapter boss. The only mode that progresses the world map and chapter stars. |
| Endless Survival | `survival` | Wave ladder (arena wave = stage). Bosses cycle the 7 stage bosses with +25% HP per loop. Waves per stage by difficulty (Easy 2 / Normal 3 / Hell 4). |
| Boss Rush | `bossRush` | 7 chained boss fights on a compressed HP curve (lords ≈180–333 HP; Kurokage finale 900). A speedrun gauntlet, not a campaign. |
| Abyss | `abyss` | 7-boss timed gauntlet, wave *n* = Stage *n* boss at full story pools (Kurokage 3200), 0 EXP. Unlocked by earning 2★ on all 6 Story chapters (per difficulty). |
| Shadow Arena (PvP) | `arena` | VS hero duels (local/AI clones) with vs-loading flow. Code in `src/game/arena.ts` / `arenaDecode.ts`, UI in `ArenaOverlay` / `ArenaVsLoadingScreen`. |
| Lantern Defense | `lanternDefense` | Defend the Spirit Lantern through waves; a boss arrives every 3rd wave. Lantern HP is tracked separately (`hurtLantern`). |
| Training Dojo | `training` | Sandbox: infinite-HP toggle, energy/cooldown toggles, dummy/clone spawners (`dojoSpawnDummy`), hero-swap mid-session. No progression. |

Mode entry, rewards, and unlock gating are enforced in `createGameState`
and the selectors (`BossRushSelectorPanel`, `SurvivalSelectorPanel`,
`AbyssUnlockOverlay`, `WorldMapPanel`).

## Difficulty

Three difficulties (`DIFFICULTY_CONFIG`), each scaling enemy HP/damage,
boss HP, story wave sizes, and survival waves per stage:

| Difficulty | Enemy HP | Enemy dmg | Boss HP | Unlock |
|---|---|---|---|---|
| Easy | ×0.85 | ×0.75 | ×0.85 | Always unlocked |
| Normal | ×1.0 | ×1.0 | ×1.0 | Clear all 6 Story chapters on Easy |
| Hell | ×1.65 | ×1.3 | ×1.3 | Earn ★★★ on all 6 Story chapters on Easy & Normal |

Story wave tables per chapter/difficulty are in [STAGES.md](./STAGES.md).
Defaulting rules: a difficulty is only defaulted once its prerequisite is
met (`sanitizeDifficulty` in `difficulty.ts`).

## Run lifecycle (all modes)

`createGameState(char, mode, difficulty, …)` → spawn-in/entrance → waves
and boss trigger (60% of the kill goal; Stage 1 tuned separately) → boss
fight (adds throttled while the boss lives) → stage clear / boss-death
cinematic → results (`resultForState`: kills, time, max combo, damage,
ultimates cast) → rewards (stars, XP, gear drops, missions) into the save.
See [PROGRESSION.md](./PROGRESSION.md) for what persists between runs.

## Dojo hero-duel difficulty (separate knob)

The Training Dojo's clone duels use `DOJO_HERO_DIFFICULTY`
(Easy/Normal/Hard in `config.ts`): clone HP ×2.5 at all tiers, with reaction
time, aim lead, kite discipline, punish commitment, and ultimate discipline
scaling between tiers. This is independent from the run difficulty above.
