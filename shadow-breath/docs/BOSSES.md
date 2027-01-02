# Bosses — roster, pools & kits

Canonical boss reference. Runtime sources: `*_BOSS_SKILLS` in
`src/game/config.ts`, boss spawn/phase logic in `src/game/simulation.ts`
(`spawnEnemy`, `start*BossAttack`), and VFX contracts in
[ART_ASSETS.md](./ART_ASSETS.md). Stage order and HP scaling are in
[STAGES.md](./STAGES.md); player-facing tells are the per-stage tips there.

## Roster

Story HP below is the Normal-difficulty pool before the difficulty
multiplier (Easy ×0.85 / Hell ×1.3). Boss Rush fights most lords on its own
compressed curve instead (see MODES.md).

| Stage | Boss | Story HP | Identity |
|---|---|---|---|
| 1 | Corrupted Shrine Guardian (Samurai) | 600 | Teacher boss: parryable charge, ground slams, shrine-shatter cataclysm |
| 2 | Asura, Six-Armed Warlord | 650 | Chain snares, flurry strings, front guard during Titan's Shatter |
| 3 | Dragon-Oni, Warlord of the Cursed Storm | 650 | Single-lane lunges/dives, eclipse storm finale |
| 4 | Demon God, Sovereign of the Eclipse | 600 | Glide sweeps + afterimages, judgment plunges, blood-eclipse cataclysm |
| 5 | Kitsune, the Nine-Tailed Mirage | 700 | Spirit-mist glides, phantom clones (real one strikes last), requiem |
| 6 | Arachnid, Queen of the Webbed Abyss | 900 | Web snares, ambush rings, submerges untargetable for stretches |
| 7 | Sovereign Kurokage, Six-Seal Demon Lord | 2200 Story / 3200 Abyss+Survival / 900 Rush | Three-phase finale (below) |

## Signature move kits

Each boss has a 6-move kit (7 for Kurokage), defined in `*_BOSS_SKILLS` and
executed by dedicated `start*BossAttack` functions. Names (id: display):

- **Samurai:** Kanabō Cleave, Corrupted Charge, Shrine Slammer, Hell-Flame
  Ground Pound, Demonic Cyclone, Cataclysmic Shrine Shatter.
- **Asura:** Twin-Blade Six-Fold Flurry, Molten Chain Snare, Brazier Leap &
  Magma Spear Volley, Volcanic Wheel: Ash Tempest, Titan's Shatter & Magma
  Surge, Asura's Thousand-Arm Cataclysm (sub-25% HP).
- **Dragon-Oni:** Shadow-Glaive Crescent, Draconic Maw Projection,
  Storm-Glaive Dive, Twin Abyssal Vortex, Obsidian Fang Eruption,
  Crescent Eclipse: Dragon-Storm Cataclysm.
- **Demon God:** Abyssal Eclipse Glide, Blood-Moon Crescent, Judgment
  Plunge, Crimson Lightning Barrage, Abyssal Rift & Crystal Snare,
  Cataclysm of the Blood Eclipse. Ascends at 50% HP, Cataclysm at 25%.
- **Kitsune:** Spirit-Mist Dash, Five-Fold Phantom Thrust, Fox-Fire Spire,
  Mirage Clone Ambush (real Kitsune strikes last — crimson tail tips),
  Soul-Wisp Spiral Barrage, Moonlit Kitsune Requiem.
- **Arachnid:** Skittering Scythe Rush, Crimson-Violet Cross Cleave,
  Venom-Crystal Stomp, Shadow-Silk Snare (cut webs or jump them),
  Subterranean Ambush (rings), Abyssal Brood Cataclysm.
- **Kurokage:** Severing Iaido, Twin-Flame Edict, Tempest Eclipse, Mirage
  Silk Snare, Sovereign's Decree, Judgment of the Six Seals, Calamity
  Convergence (7 moves; phase-gated).

## Kurokage phase structure

- **Phase 1 — Sealed:** Iaido draws and the Counter Barrier; plain defense
  (blocks without reflecting) until the seal breaks.
- **Phase 2 — Echoes:** Judgment casts plus mini-boss Calamity echoes
  (max 2 active, `KUROKAGE_MINI_BOSSES`); defeating echoes clears pressure.
- **Phase 3 — Awakened:** Blink-Step repositioning (1.7s cadence), faster
  stalk (+speed multiplier, takes reduced damage — `KUROKAGE_PHASE_THREE_*`),
  and Sovereign's Decree: in Phase 3 only, the barrier **reflects** landed
  damage as a Counter Lance projectile. Calamity Convergence ends in a 1.2s
  Exhausted Kneel (`KUROKAGE_EXHAUST_DURATION`) — the main punish window.

## Enhanced Hell Mode Escalation

On **Hell** (`DIFFICULTY_CONFIG.hell`), enemies and bosses scale mechanically—not just via HP:
- **Global Hell tuning:** `enemyHpMul: 1.85` (over raised `ENEMIES` base HP `58–170`), `enemyDmgMul: 1.30`, `bossHpMul: 1.30`, `enemySpeedMul: 1.12`, `windupMul: 0.84`, `recoverMul: 0.78`, `attackCdMul: 0.80`, `projectileSpeedMul: 1.18`, `spawnInterval ×0.88`.
- **Boss phase acceleration:** Standard lords enter Phase 2 at **60% HP** (vs `50%` Normal) and Ult at **33% HP**; Kurokage enters P2/P3 at **70% / 35% HP** with `KUROKAGE_ECHO_CAP` raised `2 → 3`.
- **Elite Minion Affixes** (`22%` on Hell, `5%` on Normal, `0%` on Easy; procedural aura + micro-tag):
  - **FRENZIED** (amber): `+22%` speed, `0.78×` attack CD, `-10%` HP.
  - **BULWARK** (emerald): `+35%` HP, `+15%` DMG, `60%` knockback resistance.
  - **VOLLEY** (violet, ranged casters): `+15%` DMG, fires a 2-shot lane spread (`±0.25`).
  - **VENOM** (lime): `+12%` HP, hits apply `3.0s` non-lethal poison DoT (`3` dmg/s; cleansed by Asta's *Vine Ward*).
  - **HEXED** (magenta): `+15%` HP, hits apply `3.5s` Weaken (`-15%` player outgoing DMG; cleansed by *Vine Ward*).
  - **SIPHON** (crimson): `+10%` DMG, restores `12% maxHp` on landed player hits.

Phases are HP-gated, which is why every mode gives him an authored pool
instead of the generic boss curve (see STAGES.md).

## Shared boss systems

- **Entrance/death cinematics:** bosses arrive through a staged intro
  (`bossIntro`) and die through a dedicated death sequence (`bossDeath`,
  per-boss sprites in `BOSS_DEATH_SPRITES`); regular enemies are hidden
  during the intro's opening beats.
- **Adds during boss fights:** spawn throttling per stage (Stage 1 tuned to
  2 alive / 2.0s; later stages use their own caps/intervals).
- **Parry:** heavy strikes parry designated charges/lunges and break the
  assault — the intended punish opener for most lords.
- **Survival loops:** boss HP scales +25% per 6-stage loop
  (`survivalBossScale`), so endless mode eventually out-scales any build.
- **Boss Rush curve:** lords fight at `ENEMIES.boss.hp` scaled by fight
  index (≈180–333 HP); only Kurokage's finale pool is authored (900).
