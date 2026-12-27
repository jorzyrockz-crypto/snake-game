# Lumi state sheet — shipped

Source: `Gemini_Generated_Image_d44878a09692ea85.png` (2048×2048, RGBA, 4×4 grid of 512px
cells). Shipped as `public/resources/lumi-states.webp` (810 KB, q90), a **second atlas** —
the base hero sheet keeps its idle/run/attack/special contract untouched.

Artifacts: `lumi-states-qc.png` (cells with baselines), `lumi-states-preview.gif` (rows
animating at game scale), `lumi-states-ingame.png` (shipped atlas on the lane line).

## Rows, as authored

| Row | State | Plays when | Frames |
| --- | --- | --- | --- |
| 0 | **jump** | `player.jump > 18`, an arc from push-off to fall | push-off (`jumpVy > 180`) → rise (`> 40`) → apex (`> -40`) → fall |
| 1 | **knockback** (knocked down) | `hurtT`, a 0.45s clock only real damage sets | 0 → 3 across the clock |
| 2 | **low HP / critical idle** | below 30% health and standing still | 1 ↔ 2 slow breathing loop |
| 3 | **death** | run over and not a victory | one frame per 0.25s over a 1s hold, then the report |

`pickHeroState` (`renderer.ts`, pure and unit-tested) resolves them in this priority:
**death → attack → knockback → jump → critical idle**.

- **Attack always wins.** A flinch or a jump never interrupts a swing — the telegraph is
  gameplay information, so the base atlas keeps the row.
- **Knockback outranks jump** — being hit mid-air is the hit, not the hop.
- **Hurt is its own clock.** It used to read `player.inv`, which the sim also hands out for
  dashes, ultimates, boss intros and boss deaths — she flinched every time a boss arrived or
  died. `hurtT` is stamped only in the damage path of `hurtPlayer`.
- **Critical idle requires standing still** so a low-HP hero still runs on the base run row.

## Anchoring

Every frame was re-anchored to the base sheet's ground baseline (art bottom 18–21px above
the cell edge, art centred) before encoding. As supplied, the cells drifted up to 64px
vertically and ±29px horizontally, which would have made her hop on every state change.
Art height at 512 stays within the base sheet's range (402–489 vs 375–484), so
`HERO_RENDER_SIZE` did not change.

## Death gets a beat

Defeat used to cut to the results report on the same frame the hero died, so the death row
could never be seen. The runtime keeps painting for `DEATH_ANIM_MS` (1s) and then idles as
before; `BattleScreen` holds the report back for the same window and stands the pause gear
down while it plays. **Victory is untouched** — a cleared stage goes straight to its report.

## Still open

1. ~~**Knockback does not move her.**~~ **Done:** `applyBossKnockback` gives every boss hit a
   ~19px decaying impulse away from the nearest live enemy (or nearest damaging hazard), with
   Lumi's hover collapsed to the lane while it runs. Suppressed while dashing, while a pull
   field owns her (cyclone / vortex / rift) and after the Chain Snare, which is its own
   displacement; scaled by the pet `staggerResist` passive. Minion chip damage never shoves.
2. **No landing frame.** Row 0 frame 3 is the fall; there is no ground-contact/dust frame to
   play on touchdown.
3. **The other uploaded sheet** (hover / leap-with-streaks / bow shot / cast) is not wired.
   It matches the base contract's four slots and would be a v3 base sheet, not a state sheet.
