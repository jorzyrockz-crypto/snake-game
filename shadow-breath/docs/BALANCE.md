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
