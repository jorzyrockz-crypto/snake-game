# Hero state sheets

Optional **second atlases** carrying reaction states, so the base hero sheet keeps its
idle/run/attack/special contract untouched. Shipped so far:

| Hero | Atlas | Source | Baseline used |
| --- | --- | --- | --- |
| Lumi | `lumi-states.webp` (810 KB q90) | `Gemini_Generated_Image_d44878a09692ea85.png` | 18–21px gap (base-sheet median 20) |
| Hana | `hana-states.webp` (860 KB q90) | `Gemini_Generated_Image_8a4621e4a1396e1a hero 7 sheet 2.png` | 14px gap (base-sheet median 14) |
| Asta | `asta-states.webp` (556 KB q90) | `Gemini_Generated_Image_e0b457f24c90e825 asta sheet 2.png` | 27px gap (base-sheet median 27, its widest spread) |
| Theo | `theo-states.webp` (601 KB q90) | `Gemini_Generated_Image_8605d80eb62e389b theo sheet 2.png` | 12px gap (base-sheet median 12, the roster's tightest) |
| Zeko | `zeko-states.webp` (799 KB q90) | `Gemini_Generated_Image_5f0583111c4f1611 zeko.png` | 16px gap (base-sheet median 16) |
| Ren | `ren-states.webp` (592 KB q90) | `Gemini_Generated_Image_84cb9e8cecb790ad ren.png` | 18px gap (base-sheet median 18) |
| Yuki | `yuki-states.webp` (631 KB q90) | `Gemini_Generated_Image_8917f743e0cab8d5 yuri.png` | 19px gap (base-sheet median 19) |

Artifacts: `lumi-states-qc.png` (cells with baselines), `lumi-states-preview.gif` (rows
animating at game scale), `lumi-states-ingame.png` and `hana-states-ingame.png` (shipped
atlases on the lane line at game scale — `lumi-states-ingame.png`, `hana-states-ingame.png`,
`asta-states-ingame.png`, `theo-states-ingame.png`, `zeko-states-ingame.png`, `ren-states-ingame.png`, `yuki-states-ingame.png`).

## Rows, as authored

| Row | State | Plays when | Frames |
| --- | --- | --- | --- |
| 0 | **jump** | `player.jump > 18`, an arc from push-off to fall | push-off (`jumpVy > 180`) → rise (`> 40`) → apex (`> -40`) → fall |
| 1 | **knockback** (knocked down) | `hurtT`, a 0.45s clock only real damage sets | 0 → 3 across the clock |
| 2 | **low HP / critical idle** | below 30% health and standing still | 1 ↔ 2 slow breathing loop |
| 3 | **death** | run over and not a victory | one frame per 0.25s over a 1s hold, then the report |

All seven shipped sheets were authored in that row order — Lumi's is a hover/flail/critical/collapse
row set and Hana's is standing/hit-and-thrown/kneeling/collapse. For Hana, Asta, Theo, Zeko, Ren and Yuki row 0 is a standing
pose rather than a real takeoff, so their jump reads as the standing pose lifted; a
purpose-drawn jump row would fix that (the row map is per hero, so re-ordering costs nothing).
Theo's Seismic Counter brace outranks every row through `heroPoseOverride`.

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

## Adding the same states to another hero

Nothing in the renderer, the picker or the sim is Lumi-specific — the system is
`Partial<Record<CharacterId, …>>` on purpose. Per hero it is three steps and one line:

1. **Draw the sheet** — 2048², 4×4 of 512px cells. Any row order: `rowMap` maps
   `air / knock / lowHp / death` to whatever row you drew.
2. **Normalize it onto that hero's baseline** — every base sheet sits on its own gap
   (theo 12 · hana 14 · zeko 16 · ren 18 · lumi 18–21 · yuki 19 · asta 27):

   ```
   python3 scripts/normalize-state-sheet.py sheet.png \
       --base yuki-frostblade-spritesheet-v2.webp --out yuki-states.webp
   ```

   The script measures the base sheet you point it at, re-anchors every cell to that
   baseline, centres it, keys out an opaque background if the art came that way, zeroes
   RGB under transparent texels, and reports any cell that is more than 25 % taller than
   the base art so a scale mistake cannot slip through.
3. **`npm run optimize:assets`**, then add the config entry:

   ```ts
   STATE_ATLASES.yuki = {
     asset: 'yukiStates', file: 'yuki-states.webp',
     width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
     rowMap: { air: 0, knock: 1, lowHp: 2, death: 3 },
   };
   ```

That is all: the shove, the hurt clock, the death hold and the priority chain are
sim/renderer level and already apply to every hero. The sheet is **loaded on demand**
when that hero's battle starts (`ensureHeroStateAtlas`), never in the boot block and
never for heroes you did not pick — a 2048² atlas is ~16.8MB decoded, so seven of them
up front would cost more RAM than the entire boot load.

Heroes with a signature pose go in `heroPoseOverride` (Theo's Seismic Counter brace is
there today) so a state sheet can never quietly delete an ability's tell.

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
