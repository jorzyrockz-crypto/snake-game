# Lumi state sheet — intake QC and integration plan

Source: `Gemini_Generated_Image_d44878a09692ea85.png` (2048×2048, RGBA, 4×4 grid of 512px
cells, supplied 2026-12-27). Artifacts from this pass:

- `lumi-states-qc.png` — every cell with its alpha bbox, art bottom (red) and cell bottom (green).
- `lumi-states-preview.gif` — the four rows animating in place at game scale, anchored to a ground line.

## What the sheet actually contains

| Row | Frames (C0→C3) | Reads as |
| --- | --- | --- |
| 0 | knees-up hover · upright float · arms-out float · stand with dust burst at the feet | hover/idle bob, landing on C3 |
| 1 | bow drawn, strained · drawing, legs crossed · drawing, mid-air · crouched with speed lines | bow attack; C3 is a skid/drift pose |
| 2 | flinch with spark at the head · hugging the bow, eyes shut · teary · slumped with a KO swirl | hurt → low HP → stunned |
| 3 | bow planted, head down · falling backwards · on her back, halo slipping · on her back, spirit leaving | death, full sequence |

The caption on the request was "jumping, knockback, low HP, death". Against the art:

- **Jump** has no dedicated row — row 0 is a hover plus a landing accent, and Lumi's whole
  design is airborne, so a takeoff/land row would need to be generated separately.
- **Knockback** exists only as R1C3, which currently sits at the end of the attack row.
- **Low HP** and **death** are clean, four-frame sequences.

## Why this cannot replace the current sheet

The hero contract in `src/game/config.ts` is one 4×4 sheet per hero with
`rowMap: { idle: 0, run: 1, attack: 2, special: 3 }`, and `drawPlayer` in
`src/game/renderer.ts` picks rows from that map only. This sheet's rows are *states*, not
locomotion — and it has no run row and no special (ultimate) row. It has to be a **second
atlas** (`lumi-states.webp`) with its own row map, layered over the existing sheet:

| Trigger | Where it comes from today | Row |
| --- | --- | --- |
| Hurt | `player.inv > 0` (0.72s i-frame window set on every hit) | 2, frames 0–1 |
| Low HP idle | `player.hp / maxHp < 0.3` while idle | 2, frames 1–3 |
| Death | `finishRun()` sets `state.over` immediately | 3, frames 0–3 |
| Knockback | no sim field — damage does not displace the hero | 1, frame 3 (needs a new timer) |

## Anchoring

Cell bottom is the game's feet anchor. Bottom gaps per cell (512 − art bottom):

| Row | Gaps | Note |
| --- | --- | --- |
| 0 | 12–60 | C2 floats 60px high — fine for a hover, wrong if used as a stand |
| 1 | 27–64 | C2 (64) is airborne by design |
| 2 | 17 (all four) | already even — drop-in safe |
| 3 | 28–55 | C3 (55) is the body on the floor; needs the lying frames aligned to each other, not to the standing baseline |

Row 1's and row 3's frames need per-row re-anchoring before they go in; rows 0 and 2 are
usable as supplied. Art height at 512 is 364–489px against the current sheet's 377–473, so
`size` does not need changing.

## Status: shipped

Implemented as an optional **second atlas** (`lumi-states.webp`, 810 KB q90) so the base sheet
and its idle/run/attack/special contract are untouched:

| Piece | Where |
| --- | --- |
| Atlas + row map (`hurt`/`lowHp`/`death`/`air`) | `config.ts › STATE_ATLASES`, `types.ts › StateAtlasDefinition` |
| Loading (wave A, never blocks boot) | `assets.ts` |
| State selection | `renderer.ts › pickHeroState` (pure, unit-tested) |
| Death playback clock + idle after | `runtime.ts` over branch, `DEATH_ANIM_MS` |
| Results hand-off delay (defeat only) | `BattleScreen.tsx` |

Every frame was re-anchored to the base sheet's baseline (art bottom 18–21px above the cell
edge, art centred horizontally) — see `lumi-states-ingame.png` for the shipped atlas at game
scale on the lane line.

## Code changes still open

1. `assets.ts` / `config.ts`: register `lumiStates` as an optional second sheet per hero,
   loaded after the base sheet so it never delays the block.
2. `renderer.ts › drawPlayer`: state resolution ahead of the idle/run/attack branch —
   death row while `state.over`, hurt row while `inv` is in its first ~0.4s, low-HP row as
   the idle substitute. Everything else falls through to the existing map.
3. `simulation.ts`: a `dying` hold (~0.9s) before `finishRun` so the death row can play
   out; today the results screen cuts in on the same frame.
4. Optional: a `knockback` timer in `PlayerState`, set where `player.inv` is set, that
   displaces the hero a few pixels and plays R1C3.

Steps 1–2 are additive and reversible; step 3 changes run-end timing and needs a playtest.
