# Zeko B15 Measurement & Boss Stun Fix

Documented from `shadow-breath/src/game/simulation.ts` & `shadow-breath/src/game/config.ts` on `2026-12-26` (following `B15_Zeko_Rebrand_Review.md`).

> Note: `tools/sim_moving_player.py` referenced by B15 is not in this repository, so these numbers were measured directly against the shipped TypeScript simulation via `vite-node` (30 s continuous combat at 60 Hz).

## Changes Applied
- **No Zeko rebrand** — kept his existing Static → Overload → stun + Momentum Tempo + Chain Spark assassin kit.
- **Stormbell Spin unchanged** — left `ZEKO_SKILLS.stormbellSpin.castDuration` at `0.9` s per B15 recommendation.
- **Fixed boss stun gap** — `detonateStatic()` previously stunned bosses for the full `1.5` s with no resistance (unlike Lumi `0.8` s / `2` s, Asta `0.8` s / `2` s, Theo `0.35` s / `0.9` s and `0.6` s / `1.4` s). Added `bossStun: 0.6` (40%) to `TEMPEST_FANG_OVERDRIVE` and gated boss stun in `simulation.ts:932`. Regular demons still take the full `1.5` s stun.
- Added unit test in `shadow-breath/src/game/zeko.test.ts` verifying `bossStun` on bosses.

## Step-by-Step Results (30 s, 60 Hz, shipped `simulation.ts`)

### Single-Target Boss (`50,000` HP, `bossStun: 0.6` s)

| Configuration | Total Dmg | DPS | vs. Flat | Attacks | Overloads | Chain Sparks | Boss Stun % | Max Tempo |
|:--|:--:|:--:|:--:|:--:|:--:|:--:|:--:|:--:|
| Zeko — Flat (B14-like) | 1,598 | 53.3 | — | 32 | 0 | 0 | 0.0% | 1.05× |
| Zeko — + Static & Overload | 2,357 | 78.6 | +47.5% | 32 | 13 | 0 | 27.7% | 1.05× |
| Zeko — + Momentum Tempo | 2,752 | 91.7 | +72.2% | 42 | 14 | 0 | 29.9% | 1.30× |
| Zeko — **Full Shipped** | 2,752 | 91.7 | +72.2% | 42 | 14 | 0 | 29.9% | 1.30× |
| **Ren — Control** | 2,064 | 68.8 | — | 30 | 0 | 0 | 0.0% | 1.00× |

### 3-Enemy Pack (3 × `50,000` HP demons, 95 px spacing, full `1.5` s stun)

| Configuration | Total Dmg | DPS | vs. Flat | Attacks | Overloads | Chain Sparks | Demon Stun % | Max Tempo |
|:--|:--:|:--:|:--:|:--:|:--:|:--:|:--:|:--:|
| Zeko — Flat (B14-like) | 2,596 | 86.5 | — | 31 | 0 | 0 | 0.0% | 1.05× |
| Zeko — + Static & Overload | 4,626 | 154.2 | +78.2% | 30 | 17 | 0 | 75.4% | 1.05× |
| Zeko — + Momentum Tempo | 5,331 | 177.7 | +105.4% | 37 | 21 | 0 | 83.7% | 1.30× |
| Zeko — **Full Shipped** | 5,397 | 179.9 | +107.9% | 37 | 21 | 7 | 83.7% | 1.30× |
| **Ren — Control** | 3,347 | 111.6 | — | 28 | 0 | 0 | 0.0% | 1.00× |

## Key Takeaways
1. **B15 was completely right:** ignoring Static/Overload and Momentum cut Zeko's measured output roughly in half (`53.3` vs `91.7` single-target; `86.5` vs `179.9` pack).
2. **Full shipped Zeko outperforms Ren** by `+33.3%` single-target and `+61.2%` against a 3-enemy pack (note: stationary-target ceiling; real fights trade some uptime for dodging).
3. **Momentum Tempo works as expected:** ramps to `1.30×` attack speed (`32 → 42` attacks in 30 s) and grants an extra Ultimate (`2 → 3`).
4. **Chain Spark fires reliably in packs:** `7` procs in 30 s against 3 enemies (0 in single-target because Chain Spark targets a *different* nearby enemy within 280 px).
5. **Boss stun is now aligned with the rest of the roster:** `29.9%` boss stun uptime at `bossStun: 0.6` s (down from an uncapped `1.5` s per Overload).
