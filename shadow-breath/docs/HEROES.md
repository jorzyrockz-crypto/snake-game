# Heroes — roster, kits & passives

Canonical roster reference. Runtime sources: `CHARACTERS`, `*_SKILLS` /
`SKILL_DEFINITIONS`, and the ultimate constants in `src/game/config.ts`;
kit behavior in `src/game/simulation.ts` (`basicHit`, `skillHit`,
`ultimateHit`); bonded-pet passives applied in `createGameState` and
`damageEnemy`. Core mechanics shared by everyone live in [COMBAT.md](./COMBAT.md).

All heroes share the same input skeleton: 3-hit light combo, heavy strike,
dash, jump, Skill 1/2/3 (U · I · O / 1 · 2 · 3), ultimate at 100 energy (E / K).

**Visual scale (rendering only).** `CharacterConfig.renderScale` scales a hero's
in-battle body sprite about its feet (default `1` = the shipped atlas size). Theo
ships `renderScale: 0.85` so his silhouette reads as the 14-year-old he is: the 2K
atlas files stay untouched, his feet stay on the lane line, and his hurtbox, 148
melee reach, S3 Aegis shield, Earth Mark VFX and Pebble all keep `1.0`. Applied in
`renderer.ts` (`heroBodyScale` / `heroBodyBox` / `heroHeadLift`) and pinned by
`src/game/theoRenderScale.test.ts`.

## Roster at a glance

Base stats from `CHARACTERS` (before allocation/pet bonuses):

| Hero | Class | HP | Speed | Damage | Range | Element / role |
|---|---|---|---|---|---|---|
| Yuki | Frostblade | 80 | 220 | 14 | 108 | Frost — mid-range crowd control |
| Ren | Flame Striker | 92 | 240 | 18 | 114 | Fire — melee burst |
| Zeko | Thunder-Spark Assassin | 84 | 270 | 14 | 102 | Lightning — fastest, tempo |
| Lumi | Spirit Weaver | 66 | 235 | 16 | 215 | Spirit — ranged support |
| Theo | Spirit-Fist Prodigy | 100 | 232 | 15 | 148 | Earth — tanky counter |
| Vexa | Mirage Trickster | 78 | 252 | 17 | 205 | Shadow — ranged crit/hex |
| Hana | Sakura Arcanist | 82 | 236 | 13 | 200 | Sakura — ranged control/heal |
| Jorux | The Azure Dragon Fist | 77 | 228 | 14 | 240 | Azure dragon — ranged rush |
| Asta | The Verdant Mender | 75 | 224 | 11 | 340 | Nature — ranged healer / support |
| Gwyn | The Pale Monarch | 75 | 238 | 13 | 195 | Shadow — summoner / executioner |

## Kits

Skill damage/cooldown from `SKILL_DEFINITIONS` (base values; several skills
add a small per-level term in `skillHit`). Ultimates are energy-gated
(100 energy), not cooldown timers.

| Hero | Skill 1 | Skill 2 | Skill 3 | Ultimate (Shadow Burst) |
|---|---|---|---|---|
| Yuki | Frost Crescent — 21 dmg, 6.5s | Glacial Spire — 16 dmg, 9s | Blizzard Tempest — 16/tick, 12s | Glacial Nova — 54, radius 1200, freeze 2.5s |
| Ren | Blazing Lunge — 24 dmg, 3s | Flame Wheel — 19 dmg, 6s | Dragon's Breath — 10 dmg, 8.5s | Solar Inferno — 66, radius 1400, burn |
| Zeko | Volt Dash — 19 dmg, 2s | Stormbell Spin — 8/tick, 5.5s | Crackling Barrage — 14 dmg, 7s | Tempest Fang Overdrive — 51, stun 1.5s |
| Lumi | Spirit Bloom Barrage — 7/hit, 5.5s | Spirit Lattice — 10 dmg, 8.5s | Faerie Ward — 13 dmg, 11s | Celestial Soul Weaver — rain 10 + burst 34, radius 1400 |
| Theo | Spirit Fist Barrage — 5/hit, 5s | Seismic Counter — 24 dmg, 7s | Earth-Spirit Aegis — shield, 10s | Colossal Golem Awakening — 38 + quakes, radius 430 |
| Vexa | Shadow Blink — 6 dmg, 6s | Crescent Sweep — 13 dmg, 4.5s | Hall of Mirrors — decoys, 11s | Phantom Eclipse — 21, radius 1600, hex detonation |
| Hana | Blossom Snare — 19 dmg, 5.5s | Starfall Ribbon — 22 dmg, 6s | Dreamstep Bloom — 16 dmg, 7.5s | Thousand-Petal Eclipse — 75, radius 1600, heals |
| Jorux | Azure Dragon Sphere — 30 total (11+19), 6.5s | Coiling Dragon Rush — 21 dmg, 7s | Tri-Dragon Barrage — 51 total (17×3), 8.5s | Sky Dragon Descent — 70 total, 1.85s sequence |
| Asta | Herb Tonic Toss — 13 dmg, 6s | Vine Ward — 11 dmg, 10s | Clover Breeze — 14 dmg, 12s | Sanctuary of the First Bloom — 43, radius 340, heals 25% HP |
| Gwyn | Sovereign's Authority — 14/10 dmg, 6s | Shadow Exchange — 18/13 dmg, 8s | Pale Domain — 10/0 dmg, 13s | Command: Arise — Legion of Ash — 61/41 total, radius 360 |

## Signature resources & passives

Each hero builds a hero-specific resource on the enemy (or self) that their
skills spend or detonate. Constants live beside the kit in `config.ts` /
`simulation.ts` (e.g. `YUKI_FROSTBITE`, `SPIRIT_THREAD`, `VEXA_HEX`,
`STATIC_CAP`).

- **Yuki — Frostbite.** Basics/frost skills apply Chilled (max 5, 6s; −8%
  move/attack speed per stack). At 5 the demon freezes 1.5s. Yuki crits at
  18% (×1.5, +0.35 multiplier vs Frozen); hits on Frozen trigger a Shatter
  ice burst. Blizzard Tempest raises a Hexagonal Ice Barrier (15% max HP
  pool + 20% ward, 4s). *(See COMBAT.md for the shared status rules.)*
  The Chill/Freeze/Shatter state is drawn from the Frostbite mark sheet
  (`YUKI_FROSTBITE_MARK_ATLAS`, contract in `YUKI_FROSTBITE_MARK`; see
  ART_ASSETS.md) — a readout only, no gameplay numbers moved.
- **Ren — Ignite.** Basics/skills apply burning Ignite stacks over time
  (cap 3); Dragon's Breath detonates them for +10 a stack. A dragon-fire
  finisher (Dragon's Breath or Solar Inferno) landing on a demon already at
  3 stacks locks the brand and consumes it — Solar Inferno detonates a maxed
  brand instead of refreshing it, and primes anything below the cap to 3.
  *(Constants: `applyIgnite` / `igniteStacksOf` in simulation.)* The
  Chill-style readout is the Ignite mark sheet (`REN_IGNITE_MARK_ATLAS`,
  contract in `REN_IGNITE_MARK`; see ART_ASSETS.md) — a readout only, no
  damage numbers moved.
- **Zeko — Static & Momentum.** Skills apply Static (cap 5) which detonates
  via Tempest Fang Overdrive; landing skills builds Momentum (speed/tempo).
- **Lumi — Spirit Threads.** Basics weave Threads (max 4, −5% move speed
  each); Spirit Lattice and Celestial Soul Weaver detonate them.
- **Theo — Earth Mark (via Pebble).** Pebble's assist marks a demon
  (+12% damage taken, 3s); Seismic Counter braces/parries and answers.
  Earth-Spirit Aegis is a shield pool (Pebble's Mossy Bulwark also grants
  +8% max HP and +15% stagger resist).
- **Vexa — Hex & crit.** Hex brands a demon (+15% damage taken) and feeds
  her crit; Grimm's Nightstalker's Guile adds +6% speed and crit chance.
  Phantom Eclipse detonates Hex and empowers decoys (Eclipse Howl).
- **Hana — Sakura.** Petal spells pull waves, clear enemy projectiles, and
  heal the Spirit Lantern; Dreamstep Bloom is a blink + heal.
- **Jorux — Dragon Ki.** Ki stacks to 5; at full stacks Azure Overdrive
  grants a barrier and empowers the next skill. Sky Dragon Descent is a
  4-phase summon/dive/slam sequence (see `joruxUltPose` in renderer.ts).
- **Asta — Four-Leaf Grace.** Every 4th cast spawns a magnetizing Clover Mote
  (`asta-passive-atlas.webp`) that heals the lowest-HP ally/player (+8% max HP)
  and grants a haste ward (`astaWardTimer`). Her kit blends healing, knockback,
  web-snare cleanse, and a 4s Sanctuary Ult field.
- **Gwyn — Soul Extraction ("Awaken").** Defeated enemies awaken into loyal
  Shadow Soldiers (cap 3 PvE / 4 in Domain; 2 / 3 PvP) via `gwyn-passive-atlas.webp`.
  Gwyn uses an explicit PvE/PvP damage split (`GWYN_DAMAGE` and `PASSIVE_CONFIG`
  in `gwynPassive.ts`), with a 4-hit Ult sequence (`Command: Arise — Legion of Ash`).

## Bonded pets

Eight pets ship today (`src/game/pets.ts`, `PET_CONFIGS`); Bond Rank scales
passive stats, stagger resist, assist damage, and sync shield potency (`+12%`
per rank). Signature bonds apply when paired with their matching hero:

- **Pebble** (`theo`) — Earth-Sprite Guardian (*Mountain's Vow*).
- **Grimm** (`vexa`) — Shadow-Cat Familiar (*Eclipse Howl*).
- **Frost Wisp** (`yuki`) — Rime Spirit (Chill / Glacial Halo).
- **Ember Pup** (`ren`) — Cinder Hound (Ignite / Ember Guard).
- **Spark Kit** (`zeko`) — Storm Fox (Shock / Stormroll).
- **Lotus Moth** (`lumi`) — Dawn Wing (Pollen vuln / Lattice Bloom).
- **Petal Crane** (`hana`) — Sakura Herald (Gust / Sakura Veil).
- **Ruby Owl** (`jorux`) — Astral Familiar (Vuln / Dragon's Gaze).
- *Planned:* Dedicated signature pets for **Asta** and **Gwyn**.
