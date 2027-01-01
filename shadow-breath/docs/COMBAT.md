# Combat — core mechanics & status effects

Canonical combat reference. Runtime source: `src/game/simulation.ts`
(`basicHit`, `damageEnemy`, `hurtPlayer`, `updateGame`) with tuning constants
in `src/game/config.ts`. Hero-specific kits are in [HEROES.md](./HEROES.md);
stage/boss scaling is in [STAGES.md](./STAGES.md).

## Arena & movement

- Fights play out on **3 lanes** across a side-scrolling world
  (`groundY(lane)`); heroes move left/right and swap lanes (with a small hop
  arc). Enemies enter from both sides in Story/Survival; bosses enter from
  the side opposite the player.
- **Jump** (Space): rising above 65px makes ground attacks miss
  (`hurtPlayer` jump-immunity rule) — jump waist-high sweeps, chains, waves.
- **Dash** has its own cooldown and brief defensive utility; several skills
  grant i-frames during their cast (e.g. lunges, ultimate casts).

## Attacks

- **Light combo:** a 3-hit chain (rising slash → turning sweep → lunge
  finisher). Damage per hit ≈ hero `damage + combo index × 4`; all heroes'
  basic hits feed combo/energy and their signature resource (see HEROES.md).
- **Heavy strike:** slower, ~1.8× damage, with a cooldown. Heavy-striking an
  incoming boss charge **parries** it and breaks the assault (the standard
  answer to Samurai/Dragon-Oni/Kitsune charges and Theo's brace guards).
- **Skills 1–3:** per-hero cooldowns (see HEROES.md). Pressing a skill
  mid-swing **buffers** it to fire when the current attack ends; the
  ultimate buffers the same way at full energy.
- **Ultimate (Shadow Burst):** costs 100 energy, gained by landing hits,
  kills, and level-ups. Ultimates are long cast sequences with i-frames;
  damage timing is authored per hero (e.g. Yuki's Nova detonates at the
  frame-8 touchdown, Jorux's Descent splits dive + finisher damage).
- **Combo chain:** consecutive hits inside a short window build the combo
  counter shown in results; it also feeds energy.

## Damage pipeline (`damageEnemy`)

Applied in order: stat allocation bonuses → attacker buffs/marks → critical
rolls → boss-specific guards (e.g. Asura's front guard during Titan's
Shatter, Kurokage's Decree reflection) → HP. Landed hits also apply
knockback, hitstop on some heroes' skills, particles, floating text, and
the attacker's signature status.

**Critical strikes:** base crit comes from allocation (Precision —
`statBonusPct('crit')`, ×1.5 for everyone) plus hero traits: Vexa
(`VEXA_HEX.critChance`, higher multiplier, Eclipse Howl bonus) and Yuki
(`YUKI_FROSTBITE.critChance` 18% ×1.5, +0.35 multiplier vs Frozen).

## Player damage pipeline (`hurtPlayer`)

Incoming damage is soaked in layers before HP: hero guard/brace negations →
barrier pools (`joruxBarrier`, Theo's `aegisShield`, Yuki's `frostBarrier`
with its 20% ward trim) → HP. I-frames (`inv`), jump immunity, and
pause/over guards short-circuit the hit entirely. Boss attacks telegraph with
red ground warnings / flash tells before landing.

## Status effects catalog

Stacking debuffs are the heart of each kit. Generic fields on every enemy:
`slow` (+ `slowFactor`), `freeze`, `burn`, `stun`, `launchT` (knock-up arc).

| Status | Source hero | Rule |
|---|---|---|
| Chilled → Frozen | Yuki | Max 5 stacks, 6s; −8% move/attack speed per stack; at 5, Frozen 1.5s. Hits on Frozen trigger Shatter burst (14 dmg / 95px). `applyChill` |
| Ignite | Ren | Burning stacks over time (cap 3); Dragon's Breath detonates for +10 a stack, and any dragon-fire finisher on a maxed brand consumes it. `applyIgnite` / `igniteStacksOf` |
| Static | Zeko | Max 5 stacks (`STATIC_CAP`); detonates via ult; splash to neighbors. `applyStatic` / `detonateStatic` |
| Spirit Threads | Lumi | Max 4 stacks (`SPIRIT_THREAD`), −5% move speed each; Lattice/Weaver detonate. `applySpiritThread` |
| Hex | Vexa | Branded demon takes amplified damage; Eclipse detonates every Hex. `applyHex` / `VEXA_HEX` |
| Earth Mark | Theo (+Pebble) | Marked demon takes +12% damage from the next hit (3s). Pebble assist |
| Slow / Root / Snare | many | Flat slows (`slowFactor` ≈ 0.42 when slowed), web snares (Arachnid), clone roots in Dojo |
| Stun / Freeze / Launch | skills & ults | Hard crowd control; bosses resist (shorter stuns, no launch) |
| Shatter bursts | Yuki / Lumi / Zeko | Frozen/Threaded/Static targets detonated by follow-up hits splash to nearby demons |

Freeze/stun pause an enemy's wind-up timers (a frozen mid-attack boss resumes
where it stopped), which is why crowd control doubles as defense.

## Shields & barriers (player side)

- **Theo — Earth-Spirit Aegis:** shield pool that absorbs before HP; breaks
  into a venting state at depletion.
- **Jorux — Dragon Barrier:** granted by Azure Overdrive at full Dragon Ki.
- **Yuki — Hexagonal Ice Barrier:** 15% max-HP pool + 20% damage ward for 4s
  from Blizzard Tempest; ward trims first, pool absorbs the rest.
- **Lumi — Faerie Ward:** ward dome over the hero (and its break feeds the
  lattice/sunburst economy).

## Progression inside a run

Kills grant XP → level-ups (small damage/skill scaling and an energy grant),
and energy → ultimates. Stat allocation (HP / Speed / Attack / Crit /
Energy — `statBonusPct`) is chosen in the loadout screen and applies for the
run; see [PROGRESSION.md](./PROGRESSION.md).
