# Decision: narrow arena, or calibrate boss stats instead?

Tested both. Answer: **keep the arena narrow.** Then fix the two heroes directly.
Document ID `SB_B10_Arena` · v1.0 · 2026-12-26

---

## 1. What the wide arena actually does

Boss fight measured at 960 px (shipped) and 1600 px (mob-wave width). Boss 4 included as a control — it isn't part of the proposal, so it shows what the arena does on its own.

**Boss 4 — Demon God (control), 600 HP**

| Hero | 960 | 1600 |
|:--|--:|--:|
| Hana | 100% | 100% |
| Ren | 100% | 100% |
| Theo | 95% | 100% |
| Zeko | 95% | 100% |
| Yuki | 75% | **100%** |
| Vexa | 25% | **100%** |
| Lumi | 5% | **100%** |
| **Average** | **71%** | **100%** |

**Boss 5 — Kitsune, 700 HP**

| Hero | 960 | 1600 |
|:--|--:|--:|
| Hana | 100% | 100% |
| Ren | 100% | 100% |
| Theo | 100% | 100% |
| Zeko | 100% | 100% |
| Yuki | 100% | 100% |
| Vexa | 90% | 100% |
| Lumi | 100% | 100% |
| **Average** | **99%** | **100%** |

**Boss 6 — Arachnid, 900 HP**

| Hero | 960 | 1600 |
|:--|--:|--:|
| Hana | 100% | 100% |
| Ren | 90% | 100% |
| Theo | 85% | 80% |
| Zeko | 70% | **100%** |
| Yuki | 75% | **100%** |
| Vexa | 10% | **60%** |
| Lumi | 20% | **100%** |
| **Average** | **64%** | **91%** |

---

## 2. Verdict: the narrow arena is right

**Kitsune survives the wide arena** — but only because she was never a boss. She's 99% narrow and 100% wide. Widening costs nothing there because there was nothing to lose.

**Arachnid does not survive it.** 64% → 91%, and Lumi alone goes 20% → 100%.

**And the control settles it.** Demon God wasn't part of the proposal, and he also goes 71% → 100%. So it isn't about Kitsune or Arachnid's kits — **the wide arena makes every boss easier, uniformly.**

The mechanism is simple: heroes get room to retreat, the boss spends the fight walking, and every telegraph becomes avoidable. Fights stretch out — Theo's Arachnid fight goes from 32 s to 46 s, Vexa's from 36 s to 59 s — but nobody dies.

**So the other agent was right to keep boss fights narrow.** My earlier framing — that widening would fix Lumi and Vexa "for free" — was wrong. It isn't free. It costs you all six bosses, and it buys time rather than difficulty.

Worth stating plainly: **a hero who needs the wide arena to function is a hero whose numbers don't suit the fight they're actually in.** The fix belongs on the hero.

---

## 3. Boss damage and boss range, as levers

Since the arena stays narrow, the question is whether boss stats can compensate.

| Setting | Hana | Ren | Theo | Zeko | Yuki | Vexa | Lumi |
|:--|--:|--:|--:|--:|--:|--:|--:|
| **Shipped** | 100 | 98 | 96 | 90 | 81 | 58 | 45 |
| Boss reach ×0.85 | 100 | 98 | 96 | 90 | 81 | 56 | 45 |
| Boss reach ×0.70 | 100 | 99 | 96 | 91 | 81 | 57 | 62 |
| Boss reach ×1.15 | 100 | 98 | 96 | 90 | 81 | 58 | 45 |
| Boss damage ×0.85 | 100 | **100** | **100** | **100** | **94** | **75** | 45 |
| Boss damage ×1.15 | 100 | 93 | 89 | 78 | 66 | 43 | 45 |

**Boss range is a near-dead lever.** Stripping 30% off every boss hitbox moved one hero by seventeen points and nobody else at all. In a narrow box the boss closes to you whatever its reach is.

**Boss damage is a global dial.** Cut it 15% and four heroes hit 100% while Lumi stays at 45%. It moves the whole roster together, which makes it the right tool for Easy/Average/Hell and the wrong tool for hero parity.

---

## 4. So fix the two heroes directly

Both measured in the narrow arena, all six bosses, 20 seeds.

**Vexa** (98 HP / 15 dmg / 205 range)

| Change | b2 | b3 | b4 | b6 | **Avg** |
|:--|--:|--:|--:|--:|--:|
| As shipped | 65 | 55 | 25 | 10 | **58%** |
| HP +20 | 90 | 70 | 35 | 30 | 71% |
| HP +35 | 95 | 75 | 50 | 35 | 76% |
| Damage +4 | 90 | 85 | 60 | 50 | 81% |
| **Damage +6** | 85 | 90 | 70 | 65 | **85%** |
| **HP +20 and damage +4** | **100** | **90** | **70** | **60** | **87%** |

Vexa behaves like a normal hero: both survivability and damage work. **Damage +6 lands her at 85%** on its own and is the single cleanest change.

**Lumi** (82 HP / 16 dmg / 215 range)

| Change | b2 | b3 | b4 | b6 | **Avg** |
|:--|--:|--:|--:|--:|--:|
| As shipped | 40 | 5 | 5 | 20 | **45%** |
| HP +20 | 40 | 5 | 5 | 20 | **45%** |
| HP +35 | 40 | 5 | 5 | 20 | **45%** |
| Damage +4 | 100 | 30 | 50 | 45 | 71% |
| Damage +6 | 100 | 30 | 55 | 50 | 72% |
| Skills +50% | 50 | 55 | 100 | 25 | 72% |
| HP +20 and skills +50% | 50 | 55 | 100 | 25 | 72% |

**Thirty-five extra HP changes nothing at all.** Damage helps, but she plateaus at **72%** and stays stuck on bosses 3 and 6 however much you give her.

Lumi doesn't die to attrition — she loses the damage race. Extra health doesn't buy a fragile hero time if she can't finish the boss with it.

---

## 5. The pattern behind all of it

This is now the third and fourth time HP has failed as a lever, and the reason is consistent:

> **HP only helps a hero who dies to chip damage. It does nothing for a hero who loses the damage race.**

- **Zeko:** 90 → 105 HP worked, because she was dying to attrition.
- **Vexa:** +20 HP works, same reason.
- **Yuki:** +20 HP did nothing — she loses by swinging too slowly.
- **Lumi:** +35 HP did nothing — she loses by not killing fast enough.

Before reaching for HP again, ask *how* the hero loses. If the loss report says the boss was still at half health, health isn't the answer.

---

## 6. Recommendations

| # | Change | From → To | Confidence |
| --: | :--- | :--- | :--- |
| 1 | **Keep the boss arena at 960** | — | High — widening makes all six trivial |
| 2 | **Hana range** | 340 → **200** | High — she's 100% either width |
| 3 | **Vexa damage** | 15 → **21** | High — 58% → 85% |
| 4 | **Lumi damage** | 16 → **20** | Medium — 45% → 71%, still short |
| 5 | **Lumi needs a structural answer, not a stat** | — | Medium — plateaus at 72% |
| 6 | **Boss damage is the difficulty dial**, not a balance fix | — | High — moves the roster together |

---

## 7. Caveats

| Caveat | Effect |
|:--|:--|
| Boss kits partly approximated | Bosses 2–4 are the least reliable rows |
| Lumi's persistent zone modelled as instant damage | Her real numbers are likely better than shown |
| Vexa's decoys and Hex detonations unmodelled | Her real numbers are likely better than shown |
| Hana's snare described as pulling | Unmodelled; could make her stronger |
| 20 seeds | ±7 points per cell |

---

**Files**

- `docs/B09_Hana_Broken.md` — the range finding
- `docs/B08b_Hero_Corrections.md` — the Lumi zone correction
- `vendor/simulation_new.ts` — `worldBoundsX()` at line 4778, the narrow/wide switch
- `vendor/config_new.ts` — `SIDE_SCROLL_PAD = 320`

---

## Shipped implementation (this repo)

Applied to the shipped game (`src/game/config.ts`, `simulation.ts`, `renderer.ts`):

- **Arena (rec. 1):** already shipped — `worldBoundsX()` in `simulation.ts`
  tightens boss fights to [0, GAME_WIDTH] (960); mob waves keep the ±320 pad.
- **Hana range (rec. 2):** `CHARACTERS.hana.range` 340 → 200. Her basic reach
  was hard-coded 420/470 and ignored the stat, so reach now derives from it
  (`range + 80` light / `range + 130` heavy — identical at the old value,
  280/330 at range 200); the petal-bolt visual travel follows the same formula.
- **Vexa damage (rec. 3):** `CHARACTERS.vexa.damage` 15 → 21, and her shipped
  bolt damage scaled ×1.4 with it (light 10+combo×2 → 14+combo×3, heavy twin
  23 → 32 per bolt). Hex-detonation and Grimm-pounce scaling read the stat directly.
- **Lumi damage (rec. 4):** `CHARACTERS.lumi.damage` 16 → 20, and her shipped
  Spirit Arrow damage 11 → 14 (+25%; heavy keeps its ×1.5). Skill-sheet numbers
  (Bloom/Lattice/Ward/Weaver) are unchanged.
- **Lumi structural answer (rec. 5):** still open — she plateaus in the model;
  no skill-kit change shipped here.
- **Boss damage dial (rec. 6):** unchanged; difficulty multipliers remain the
  global lever.

Note: the offline model's `damage`/`range` scalars map onto several shipped
constants; the conversions above keep each hero's *relative* change as modeled
(+40% Vexa basics, +25% Lumi arrows, Hana reach via her range stat). The
`vendor/` and `B08b`/`B09` references above are from the offline balance sim and
do not exist in this repo.
