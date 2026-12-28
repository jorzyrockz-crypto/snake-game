# Lord 1 — Kurokage VFX / projectile sheet contract

The exact spec the renderer expects for Sovereign Kurokage's ten effect sheets, so
any replacement art drops into the repo without re-exporting. Everything below is
read off the shipping code (`src/game/config.ts`, `src/game/renderer.ts`,
`src/game/assets.ts`), not from the original handoff notes — where the two
disagree, the code is the contract.

## Read this first: the ten sheets already exist

All ten files are in the repo, were added with the Kurokage feature itself
(`f26248f`), pass the contract check below, and are wired to the boss:

| File | Skill | State |
|---|---|---|
| `lord1_s1_iaido.webp` | S1 Severing Iaido | shipped, 16 real frames |
| `lord1_s2_twinflame.webp` | S2 Twin-Flame Edict | shipped |
| `lord1_s3_tempest.webp` | S3 Tempest Eclipse | shipped (full-bleed, intentional) |
| `lord1_s4_miragesilk.webp` | S4 Mirage Silk Snare | shipped |
| `lord1_s5_decree.webp` | S5 Sovereign's Decree | shipped |
| `lord1_s6_judgment.webp` | S6 Judgment of the Six Seals | shipped (full-bleed, intentional) |
| `lord1_s7_convergence.webp` | S7 Calamity Convergence | shipped |
| `lord1_proj_crescent.webp` | P1 Crimson-Gold Crescent Wave | shipped |
| `lord1_proj_magatama.webp` | P2 Six-Seal Magatama Orb | shipped |
| `lord1_proj_lance.webp` | P3 Sovereign's Counter Lance | shipped |

So generating these is a **replacement/restyle**, not filling a gap — and a
replacement has one extra requirement (cache-busting, below) that a fresh file
does not. Run `python3 scripts/verify-vfx-sheets.py` before committing new art:
it checks every rule in this document and exits non-zero on a violation.

## Where the files go

```
shadow-breath/public/resources/<file>.webp     ← authoring location, commit here
shadow-breath/dist/resources/<file>.webp       ← build output, never hand-edited
```

`npm run build` copies `public/` verbatim, and `scripts/generate-sw-manifest.mjs`
walks `public/resources` to build the service-worker list — so a **new filename**
is picked up automatically, but a **replaced file at an existing name** must also
get a cache-bust token in `ASSET_CACHE_BUST` (`src/game/assets.ts`) or browsers and
the SW will keep serving the old sheet. That token is the only code change a
replacement needs.

## Format

| | |
|---|---|
| Format | WebP (lossy is fine; `scripts/optimize-assets.py` re-encodes at q90) |
| Canvas | exactly **2048 × 2048** |
| Grid | **4 columns × 4 rows**, cell **512 × 512**, row-major |
| Frame index | `frame 0–3` = row 0, `4–7` = row 1, `8–11` = row 2, `12–15` = row 3 |
| Colour | RGB, **opaque `#000000` matte — no alpha** |
| Extent | art stays inside its 512 cell (full-bleed only for the arena-wide S3/S6) |

`usableImage()` rejects any sheet whose `naturalWidth/Height` is not 2048×2048, so a
wrongly sized sheet does not look "a bit off" — it silently does not render.

### Background mode: black matte + additive, not transparent RGBA

The boss body sheets (`lord1-base-atlas.webp`, `lord1-phase3-atlas.webp`) are
transparent RGBA and are drawn normally — **the VFX sheets are not**. Every effect
sheet is composited with:

- skills → `ctx.globalCompositeOperation = 'screen'`
- projectiles → `ctx.globalCompositeOperation = 'lighter'`

So paint on solid black: black becomes nothing, mid-greys become glow, and white
saturates. Do **not** cut alpha — a transparent sheet is tolerated by the loader but
is the wrong workflow for `screen`/`lighter` and will band badly.

## Frame timing

Skills (`drawKurokageAttackAtlasEffects`), all of them:

| Frames | Row | Phase |
|---|---|---|
| 0–3 | 0 | **Telegraph / windup** — plays across `windup` (0.5–1.3 s). Dim: opacity 0.45–0.55 |
| 4–15 | 1–3 | **Active + dissipation** — 12 frames spread across the whole post-windup window (2.0–3.2 s) at opacity 0.9–0.96 |

Author row 0 as the "readable threat" (it is the only part the player sees before
damage), rows 1–2 as impact, row 3 as the fade. The shipped sheets follow exactly
this energy curve, which is what the verifier enforces.

Projectiles:

| Frames | Use |
|---|---|
| 0–7 | **Flight loop**, cycled at 10 fps (crescent) / 8 fps (magatama) / 12 fps (lance) |
| 8–15 | **Impact burst**, played once over the last 25 % of the projectile's life — crescent only; magatama and lance loop 0–7 for their whole flight |

## Placement (skills)

Destinations are **on-screen px**, not source px: the 512 cell is scaled to `size`.
`anchor` is the fraction of the destination height that sits above the ground line.
`flip` means the cell is mirrored by `ctx.scale(facing, 1)`, so author that art
**facing right**.

| Skill | Origin | `size` | `anchor` | `heightScale` | flip | Opacity (telegraph → active) |
|---|---|---|---|---|---|---|
| S1 Severing Iaido | `enemy.x + facing·50`, 60 px above ground | 480 | 0.72 | 1 | **yes** | 0.50 → 0.92 |
| S2 Twin-Flame Edict | `enemy.x + facing·40`, ground | 520 | 0.85 | 1 | **yes** | 0.50 → 0.92 |
| S3 Tempest Eclipse | `enemy.x`, ground | 720 | 0.92 | 1 | no | 0.45 → 0.90 |
| S4 Mirage Silk Snare | target-lane drop point, ground | 560 | 0.80 | 1 | no | 0.50 → 0.92 |
| S5 Sovereign's Decree | `enemy.x`, 60 px above ground | 460 | 0.70 | 1 | no | 0.55 → 0.95 |
| S6 Judgment of the Six Seals | arena centre (`x = 480`), target lane | 820 | 0.95 | **0.7** | no | 0.50 → 0.95 |
| S7 Calamity Convergence | target-lane convergence point | 760 | 0.90 | 1 | no | 0.50 → 0.96 |

Notes for the artist:

- **S1/S2 are mirrored**, so keep them asymmetric and pointing right.
- **S3/S6 are full-bleed on purpose** — the seal ring and the beam column are
  authored to the cell edge. Drawn at 720/820 px they cover most of the arena, but
  a full-bleed cell also means a square cut edge is visible where the sprite ends;
  keep the outermost ring inside ~500 of the 512 px if you want it clean.
- **S6 is squashed**: `heightScale 0.7` squeezes a square cell into 820×574, so
  vertical detail loses ~30 %. Keep the beam narrow and the kanji large.
- **S5 anchors above ground** — the barrier surrounds his torso, not his feet.

## Placement (projectiles)

| Style | File | Destination box | Loop |
|---|---|---|---|
| `crescent` | `lord1_proj_crescent.webp` | 144 × 144, centred on the projectile | 10 fps, flight 0–7 / impact 8–15 |
| `magatama` | `lord1_proj_magatama.webp` | 112 × 112, centred | 8 fps, 0–7 only |
| `counterLance` | `lord1_proj_lance.webp` | 180 × 60, centred, **flipped by travel direction** | 12 fps, 0–7 only |

The lance cell is squashed from 512² into 180×60, so paint it inside the middle
horizontal third of the cell and point it **right**. The crescent is drawn only
~144 px wide, so its silhouette (thick leading edge, tapering tails) has to read at
that size — fine ribbon detail will be lost.

## Verification before committing

```bash
python3 scripts/verify-vfx-sheets.py          # full report, per-sheet brightness curves
python3 scripts/verify-vfx-sheets.py --quiet  # pass/fail only
```

It checks size, grid, opaque matte, frames-differ, and the telegraph→active→fade
energy curve, and warns (without failing) on full-bleed cells. Then:

1. Add a cache-bust token if you replaced an existing filename.
2. `npx vitest run` — `modes.test.ts` asserts the ten filenames and their 2048²/4×4
   geometry, so a rename or a different grid fails there rather than in the browser.
3. `npm run build` — the SW manifest picks the files up from `public/resources`.
