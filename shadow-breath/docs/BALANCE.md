# Balance harness

`scripts/balance-sim.ts` drives the real simulation headlessly — same `updateGame`,
same spawns, same seeded RNG — with every hero under the **same scripted pilot**, so
differences are the kits and not the player.

```
npx vite-node scripts/balance-sim.ts                      # all seven, 120s, 7 seeds, tight
npx vite-node scripts/balance-sim.ts zeko 300 5 human      # one hero, 300s, 5 seeds
npx vite-node scripts/balance-sim.ts "" 240 9 human easy   # difficulty is the 6th arg
```

Two policies:

- **tight** — perfect spacing, attack attempted every frame. The ceiling a frame-perfect
  player could reach.
- **human** — ~120 ms reaction cadence, distance jitter, lane changes that land late.
  This is the one that matches a phone.

Columns: `dps` (damage dealt per second while alive), `kpm`, `survive` (seconds until
death or the budget), `hp%` at the end, `taken/kill` (HP lost per kill — low reach and low
HP both surface here).

Do not turn this into a CI test. It measures a moving target and the numbers only mean
anything when two change sets are compared against each other on the same seed count.

## Zeko, before and after Volt Dash 2.8s → 2.0s

300 s survival, 5 seeds, `human` policy:

| | before | after |
| --- | --- | --- |
| DPS | 43.9 (5th) | **47.6 (1st)** |
| kills | 131 | **172** |
| seconds survived | 213.9 | **257.5** |
| HP lost per kill | 3.0 | **2.5** |
| died? | yes, earliest of the roster | yes, still earliest (next is Ren at 277) |

`tight` policy agrees in direction: 239.8 s → 251.9 s, DPS 47.3 → 50.7.

Why the dash and not the stat sheet: Zeko has the roster's shortest reach (102 vs Yuki 108,
Lumi 215), near-lowest HP (105), and **no sustain at all** — no heal, shield, ward or
decoy, unlike Hana, Theo, Lumi and Vexa. His only defensive tool is 0.35 s of i-frames on
Volt Dash, so the cooldown *is* his survivability. Flat stat tests confirmed the point:
+13 HP → 230 s, +16 range → 245 s, both → 251 s, all still worse than trimming the
cooldown alone.

Remaining gap: he still dies first, 20 s before the next hero. Closing it would mean
touching his reach or HP, which is a design call, not a tuning one.

## Zeko's Spark Guard (Momentum buying projectile blocks)

Momentum tops out at **6**. One interception is paid for **out of that pool**, and
the price scales with the projectile's radius:

| Projectile radius | Cost | Blocks on a full orbit |
| --- | --- | --- |
| ≤ 13 (every ranged minion shot in the roster: 11–12) | 1 | **6** |
| 14–26 | 2 | **3** |
| 27–40 | 3 | **2** |
| > 40 | 4 | **1** |

Rules that keep it honest:

- **Paid in full or not at all.** A 2-stack bolt against 1 stack of momentum is not
  half-blocked — it lands. There is no partial absorption.
- **Blocking does not refresh the decay timer.** The aura still expires 2.5 s after
  his last hit, so the guard cannot sustain itself.
- **Zeko only**, keyed off the character rather than the momentum value.
- Refill rate is his hit rate: +1 stack per landed hit (basic or skill), so he can
  never block faster than he attacks.

### Boss bolts

Boss attacks live in a separate pipeline (`bossHazards`). Only the four that are
actually objects in the air can be swatted — `soulWisp`, `stormOrb`, `eclipseBolt`,
`bloodBolt`. Terrain is deliberately excluded: a fire pillar, a shockwave, a geyser
or an obsidian ring has nothing to intercept, and eating those would make him
immune to half a boss kit instead of paying for it.

| Boss projectile | Radius | Cost | Blocks on a full orbit |
| --- | --- | --- | --- |
| storm orb | 38–40 | 3 | 2 |
| homing soul wisp | 40–44 | 3 | 2 |
| blood bolt | 46–48 | 4 | 1 |
| eclipse bolt | 48 | 4 | 1 |

Measured effect (240 s, 9 seeds, human): 235.5 s → **237.6 s** survival, HP left
60 % → 58 %, taken/kill 2.4 → 2.2. Inside seed noise — at the moment a boss bolt
lands he is usually holding fewer than 4 stacks, so the price is what limits it,
not the radius.

### Is a longer Static window worth anything? (measured, not felt)

`scripts/static-window-probe.ts` counts the mark economy directly:

| STATIC_DURATION | marks/run | lapsed | stacks wasted | seconds at cap |
| --- | --- | --- | --- | --- |
| **3 s** | 158 | — | — | run diverges (153 kills vs 148) |
| **9 s (shipped)** | 158 | 8 (5.1 %) | 40 | 130.5 |
| 12 s | 158 | 8 | 40 | 130.5 |
| 20 s | 158 | 8 | 40 | 130.5 |

**9, 12 and 20 seconds are identical to the decimal.** He re-marks every ~1.5 s
(158 marks per 240 s), so the window only matters when a marked demon is abandoned,
and the 8 lapses per run all happen after **more than 20 s** of neglect — no
plausible window rescues them. A longer window would be a change a player cannot
measure. Shortening it, by contrast, does move the numbers.

## Stormbell Spin: the drop

He is the storm's source now, not a circle around his boots, so the cast throws
him **103px** off the lane (jump velocity 430 against 900 gravity) for **0.96s** —
he lands as the 0.9s spin closes. The renderer rolls his sprite through a full turn
and runs six bolts from his body down into a drop ring on the floor.

One rule had to bend: `hurtPlayer` ignores damage while `jump > 65` (the rule that
lets anyone hop a ground attack). At 103px the spin would have collected that as a
bonus — measured health left at 240s jumped **58 % → 93 %**. The cast is now exempt
from jump-immunity, which puts it back to **60 %**, i.e. no buff at all:

| Stormbell hop | survive | hp left | kills | taken/kill |
| --- | --- | --- | --- | --- |
| 300 (apex 50px, before) | 237.3 s | 59 % | 147 | 2.2 |
| **430 (apex 103px, now)** | 236.3 s | 60 % | 149 | 2.2 |

15 seeds each, 240 s, human. The height is presentation, not power. Ground hazards
still miss an airborne hunter below 34px, so the extra 0.29s of air is the only
residual — inside noise at 15 seeds.

## Stormbell Spin: lane-bound

The authored `stormbell-spin` sheet draws a 280px disc, which reads as a floor-wide
circle across all three lanes. The skill reaches 165px. Art promised hits the rule
did not give, so the sheet is benched for this skill and the storm is drawn from
the hit geometry instead:

- **the authored 280px burst is back**, but centred on the pack he is striking (mean
  x of the demons in reach, their lane), squashed to 0.82 vertically (the dial: `STORM_SPLASH_SQUASH`; 0.6 was a puddle, 1.0 is the raw sheet) so it sits in
  the lane band instead of covering three, and drawn *before* the enemies so they
  stand inside the blast rather than being pasted over by it. With no demons in
  reach it waits in his lane.
- the bolts go straight from his body into the demons
  standing in his lane (up to four, nearest first), landing at chest height with a
  bright hit and four spokes where they connect
- each strike brightens on the skill's own 0.22s damage tick, so every bolt you
  see is a hit that actually landed
- nothing in reach: the storm still crackles around him instead of drawing a
  waiting circle on the floor

The rule matches: the pulse test changed from `hypot(dx, laneΔ × 85) < 165` (a
circle that quietly reached ±1.9 lanes) to **same lane, ±165px**. Pinned by test.

| Stormbell hit test | dps | survive | hp left | kills | taken/kill |
| --- | --- | --- | --- | --- | --- |
| 165px circle (before) | 45.7 | 236.3 s | 60 % | 149 | 2.2 |
| **lane band (now)** | 44.2 | 239.1 s | 73 % | 149 | 2.0 |

15 seeds, 240 s, human. The cost is ~3 % damage output from no longer clipping
neighbours in the next lane; survival and kills are unchanged inside noise.

## Crackling Barrage: the push

Each arc shoves what it lands on by **12px** (from 8px, which was the generic
default and read as nothing). A full chain touches four demons, so one cast walks
the pack back about a step without launching anything. Bosses and armored demons
plant their feet: **3px** per hit, a shrug rather than a shove, so a 7s-cooldown
skill can never walk a boss across the arena.

| Crackling Barrage | dps | survive | kills |
| --- | --- | --- | --- |
| 8px (generic default) | 48.4 | 282.1 s | 181 |
| **12px / bosses 3px** | 48.7 | 291.6 s | 191 |

300 s, 9 seeds, human. The gain is spacing, not damage: arcs that leave a demon out
of its own swing reach get to chain onto a fresh target.

## Crackling Barrage: the parry

The arcs are live lightning, so a ranged shot that flies through one is burned out
of the air — ±70px around the arc, ±0.6 lane. Free in Momentum: the 7s cooldown is
the price, which is what makes it the *proactive* answer. The spark guard still
covers contact range and still costs a stack; the two now answer different
questions (spend to absorb vs. spend a cooldown to sweep early).

`scripts/barrage-parry-probe.ts`, 240s, 9 seeds, human:

| | per run |
| --- | --- |
| ranged shots that leave the air | 40 |
| **parried by the arcs** | **13** (exact, from `stats.barrageParries`) |
| everything else (expiry, walls, spark guard) | 27 |

So the barrage eats roughly **a third of all incoming fire**, about one shot every
18 seconds. The balance harness cannot see it: once a parry fires, the particle
bursts consume different RNG and the whole run diverges, so 30-seed means land
inside the usual spread (44.8 vs 44.3 dps, 237.3 vs 239.7s). The mechanic's own
counter is the honest number.

### What the slow actually does

Each barrage hit sets `slow` for **2.5s**, and a slowed demon walks at **42%**
speed (`slowFactor` default). It does not slow their attacks — the cadence is
untouched — and it does not touch bosses at all: their movement reads `enemy.speed`
directly, with no slow multiplier.

## Easy mode, all seven (240s, 9 seeds, human)

| hero | dps | kills | survive | hp% |
| --- | --- | --- | --- | --- |
| **zeko** | **39.5** | **157** | 240.0 | 95 |
| lumi | 37.7 | 126 | 240.0 | 189 |
| vexa | 35.3 | 110 | 240.0 | 168 |
| ren | 33.0 | 123 | 240.0 | 137 |
| hana | 31.0 | 130 | 240.0 | 196 |
| yuki | 28.5 | 100 | 240.0 | 169 |
| theo | 28.1 | 98 | 240.0 | 159 |

Nobody dies on easy, and Zeko kills the most while ending with 95% health — the
lowest margin in the row, which is the expected shape for the 105 HP glass cannon.

## Making the guard visible

The sparks ARE the guard — one shot per stack — but at 1-2 stacks they were 1.6px
dots with no trail, and a block showed as a 14-particle puff. On a phone that is
nothing. Now:

- the orbs are back to their **original form**: plain 1.6-3.0px dots on no visible
  track, two per stack, gold at 6/6. Bigger orbs, comet trails and a drawn orbit all
  added clutter without adding information - the stack count reads from how many
  dots there are and how fast they circle.
- the loud moment is reserved for the block itself: `guardFlash` (0.26s) rings off
  Zeko, the spray at the kill point is 26 particles plus a second burst on him, and
  shake goes 6/9. No hitStop (six blocks in a row froze the game six times, and it
  broke the six-shots-then-the-seventh-lands test).

Balance unmoved: 44.8 dps · 238.2s · 151 kills (15 seeds, 240s, human) against
44.8 · 237.3 · 149 before.

## Momentum decay 2.5s -> 5.0s

Measured before the change, 240s, 20 seeds, human:

| MOMENTUM_TIMEOUT | dps | survive | hp% | kills |
| --- | --- | --- | --- | --- |
| 2.5 | 45.3 | 238.6 s | 74 | 150 |
| 3.0 | 45.0 | 237.7 s | 67 | 149 |
| 3.5 | 44.7 | 236.3 s | 67 | 150 |
| 4.0 | 44.6 | 236.9 s | 69 | 152 |
| **5.0** | **45.0** | **236.6 s** | **76** | **151** |

Flat across every option: the scripted pilot never stops swinging, so it holds the
aura 235/240s regardless. The harness cannot price this lever — it is a feel lever.
`scripts/momentum-probe.ts` shows what actually moves:

| | 2.5s | 3.5s | 5.0s |
| --- | --- | --- | --- |
| aura drops per run | 4 | 2 | 2 |
| seconds holding 1+ | 235.4 | 237.0 | 237.9 |
| seconds at 6/6 | 192.7 | 214.4 | 214.5 |

Chosen by playtest at **5.0s**: the human gap it buys is a dash out, a lane change
and a hit coming back without the orbit dying. Blocking still does **not** refresh
the timer, so the guard cannot feed itself.

## Newer heroes: Jorux, Asta & Gwyn (live config parity)

These three heroes were added after the 7-hero Easy-mode benchmark above.
Exact base values from `src/game/config.ts`:

| Hero | HP | PvP HP (`×2.6`) | Speed | Base DMG | Range | Ult Energy Mult |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Jorux | 77 | 200 | 228 | 14 | 240 | 0.72 |
| Asta | 75 | 195 | 224 | 11 | 340 | 0.78 |
| Gwyn | 75 | 195 | 238 | 13 | 195 | 0.76 |

### Explicit PvE vs PvP Splits

- **Gwyn (`GWYN_DAMAGE` in `config.ts`, `PASSIVE_CONFIG` in `gwynPassive.ts`):**
  - Basic combo: `[8, 10, 14]` PvE → `[7, 8, 12]` PvP
  - S1 `sovereignsAuthority`: `14` → `10`
  - S2 `shadowExchange`: `18` (+20% execute) → `13` (+15% execute)
  - S3 `paleDomain`: `10` flat (+25% ATK) → `0` flat (+15% ATK)
  - S4 `LEGION_OF_ASH` (`s4Hits`): `[12, 15, 22, 12]` (`61`) → `[8, 10, 14, 9]` (`41`)
  - Shadow Soldiers: max `3/4` (60% HP, 40% ATK, 15% Domain lifesteal) PvE → `2/3` (32% HP, 25% ATK, 0% lifesteal) PvP
- **Hana's Petals (`updateHanaPetals` in `simulation.ts`):**
  - Petal Ward shield: `13%` max HP PvE → `8%` PvP
  - Skill CD refund (Hana only): `10%` PvE → `5%` PvP (non-Hana players receive `+4` / `+2` energy)
  - Blossom Sting damage: `50%` base DMG PvE → `35%` PvP
- **Jorux (`JORUX_TUNING`):**
  - S1 `sigilSpread` totals `30` (`11` contact + `19` starburst detonation)
  - S3 `crimsonSwap` totals `51` (`17` per dragon head × 3 lanes)

## 2027-01-02 Slow-Grind Balance & Pacing Pass (Per-Hero Log)

Logged so future agents know exact current numbers and intent (make armor, stats, skill tree & shop upgrades meaningful):

### Global Monster, Stage & XP Tuning
- **Base `ENEMIES` HP** (`config.ts`): `demon 44→85`, `fast 30→58`, `armored 88→170`, `winged 36→70`, `reaper 48→95`, `inferno 76→150`.
- **Flat non-boss HP bonus** (`difficulty.ts` `enemyFlatHpBonus`): Easy **`+50`**, Normal **`+200`**, Hell **`+500`** (applied in `spawnEnemy` after `enemyHpMul`).
- **Hell `enemyHpMul`:** `1.65 → 1.40 → 1.85` (paired with mechanical AI escalation: `enemySpeedMul 1.12`, `windupMul 0.84`, `recoverMul 0.78`, `attackCdMul 0.80`, `projectileSpeedMul 1.18`, `eliteChance 0.22`).
- **Stage 1 pacing:** `episodes.ts` `waveScale` Part 1 `0.55→0.75` (floor `5→8`), Part 2 `0.75→0.90` (floor `6→9`); Ch.1 `storyWaves`: Easy `[10,12,12]` (`34`), Normal `[12,14,14]` (`40`), Hell `[14,15,16,17]` (`62`); `STAGE_1_TUNING.bossHp`: `600→1200`.
- **Persistent Hero XP curve** (`heroLevel.ts`): `heroXpForNextLevel` base **`120 → 280`** (`Lv.1→2 = 280`, `Lv.2→3 = 879`).
- **Generic melee combo scaling** (`simulation.ts` `basicHit`): flat `damage + combo*4` / heavy `1.8×` → proportional **`1.0× / 1.1× / 1.25×`** / heavy **`1.5×`**.

### Per-Hero Stock-Passive Dampeners (~40–50% Trim)
| Hero | Change |
| --- | --- |
| **Yuki** | `critChance 0.18→0.10`, `shatterCritBonus 0.35→0.18`, `shatterBurstDamage 11→6`, `barrierHpPct 0.15→0.08`, `barrierDamageReductionPct 0.20→0.10`, Hit-3 free mini-crescent `100%→25%` of S1 (`5` dmg) |
| **Ren** | Ignite energy refund on burning hits `+6 → +3` (`simulation.ts`) |
| **Zeko** | `TEMPEST_FANG_OVERDRIVE.staticBonus 10 → 5` |
| **Lumi** | `FAERIE_WARD` shield `35→18`, heal `8%→4%`, speed `15%→10%` |
| **Theo** | `EARTH_AEGIS.shield 45 → 22` |
| **Vexa** | `VEXA_HEX.damageTakenMultiplier 1.15→1.08`, `stackDetonationBonusPct 0.30→0.15` |
| **Hana** | `THOUSAND_PETAL_ECLIPSE.healHp 12 → 6` |
| **Jorux** | `JORUX_TUNING` `kiAttackSpeedPerStack 0.05→0.025`, `kiDamagePerStack 0.04→0.02`, `barrierHp 45→22` |
| **Asta** | `CLOVER_MOTE_TUNING` `healPct 0.08→0.04`, `speedBuffSec 2.8→2.0` (`astaPassive.ts`) |
| **Gwyn** | `PASSIVE_CONFIG.pve` `soldierHpRatio 0.60→0.35`, `soldierAtkRatio 0.40→0.24`, `domainAtkBonus 0.35→0.22`, `domainLifestealToGwyn 0.15→0.07` (`gwynPassive.ts`) |
