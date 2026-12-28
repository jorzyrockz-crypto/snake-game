# Balance harness

`scripts/balance-sim.ts` drives the real simulation headlessly — same `updateGame`,
same spawns, same seeded RNG — with every hero under the **same scripted pilot**, so
differences are the kits and not the player.

```
npx vite-node scripts/balance-sim.ts                      # all seven, 120s, 7 seeds, tight
npx vite-node scripts/balance-sim.ts zeko 300 5 human      # one hero, 300s, 5 seeds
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

Today the tiers above 1 are dormant: every ranged minion fires radius 11–12. Boss
attacks are `bossHazards` (telegraphs and bolts, radius ~48), a separate pipeline
this guard does **not** touch — extending it to boss bolts at 3 stacks each is the
obvious next step if boss pressure is where he still folds.
