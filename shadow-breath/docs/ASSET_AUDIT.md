# Asset audit & prune — `public/`

_2027-01-01. Audit complete, prune applied and verified._

## What was audited

All 827 files under `shadow-breath/public/` (277.8 MB) were checked against a
reference corpus built from `src/`, `scripts/`, `index.html`, `vite.config.ts`,
`package.json`, `public/sw.js` and `public/manifest.webmanifest`. A file counted
as referenced if any of these matched:

1. its literal `resources/...` path appears in the corpus;
2. a template expands to it — `skills/{hero}-{basic,skill1,skill2,skill3,ult}.webp`
   (10 heroes × 5 slots), `ui/medal-shrine-{1..8}.webp`,
   `music/{menu,story,survival,boss,bossPhase2}.{mp3,m4a}`;
3. its basename appears in the corpus (catches `HUNTER_VFX_KEYS`-style lists);
4. it is the `-mobile.webp` twin of a referenced `.webp` (or vice versa);
5. for voice, the per-hero take lists parsed out of `HERO_VOICE_FILES` in
   `src/audio.ts`.

Every candidate was then checked by hand against the code that would have to
reference it, so the list below is not regex noise.

**797 of 827 files (270.6 MB) were referenced. 30 were not** — 28 assets plus
2 READMEs.

## What was deleted — 23 files, 6.85 MB

| group | files | bytes | why it was dead |
| --- | ---: | ---: | --- |
| Theo v1 atlases | 8 | 6,431,394 | `config.ts` registers the `-v2` sheets (lines 1994, 1999, 2004, 2014) and the v2 desktop + `-mobile` pairs are on disk; nothing names the v1 files |
| `ui/map-shrine-{1..8}.webp` | 8 | 245,868 | the world map uses the separate `ui/medal-shrine-N.webp` set (`MissionsOverlay.tsx`, `WorldMapPanel.tsx`, `missions.ts`) |
| `ui/victory-emblem.webp` | 1 | 42,158 | the results screen uses `ui/star-lit.webp` / `ui/star-dim.webp` |
| `ui/pets/*.webp` | 6 | 133,176 | Pet Sanctuary draws pets from `<hero>-<pet>-pet-atlas.webp` sprite sheets (`PET_CONFIGS[...].atlas.asset`, `PetSanctuaryOverlay.tsx:75-95`), not icons |

Theo v1 alone is 94% of the prune by bytes and was the least ambiguous part.

## What was kept, and why

- **`ui/asta-bust.webp`, `ui/asta-portrait.webp`, `ui/gwyn-bust.webp`,
  `ui/gwyn-portrait.webp`, `jorux-bust.webp` — 5 files, 405,566 B.** Kept on
  purpose: wanted for future dossier/portrait work. They are unwired today
  (dossiers paint the bust on a canvas via `drawCharacterPreview`), so they
  still ship in `dist/` and stay in `sw-manifest.json` until something uses
  them. If they should sit in the repo but out of the shipped bundle, they need
  to move out of `public/` — say so and I'll relocate them.
- **`resources/music/README.md`** — provenance for the `DungeonMusicEngine`
  tracks (Google Flow Music / Lyria); keep for licence reasons.
- **`resources/SOUNDS-README.md`** — the "drop your own file here, exact
  filename, synth fallback if missing" override guide.

Neither README is shipped: `scripts/generate-sw-manifest.mjs` only hashes
`.webp/.png/.jpg/.gif/.svg/.mp3/.ogg/.wav/.m4a`.

## Verification after the prune

- `sw-manifest.json`: **821 → 798 entries** (exactly −23).
- No deleted filename remains anywhere in `src/`, `public/` or `dist/`.
- The 23 are gone from `dist/resources/`; the 5 kept busts are still shipped.
- `npm run lint` — 0 errors, 112 warnings (unchanged).
- `tsc --noEmit` — clean (ran as part of `npm run build`).
- `npx vitest run` — **21 failed / 912 passed**, and the failing test *titles*
  are identical to the pre-prune baseline (compared with `comm`): no
  regressions, nothing newly fixed. These 21 are the long-standing pre-existing
  failures on `main`.
- Bundle: `dist/assets/index-BaDVykGe.js` (rebuilt again after merging `main`;
  `index-DWRNSNqP.js` was the pre-merge build).

### Re-checked after merging `main`

Eight commits landed on `main` between the audit and this prune (mobile title
and world-map work from another branch). Re-verified on the merged tree:

- none of the 23 deleted filenames is referenced by the new code, and `main`
  added no files under `public/` (827 → 804 files, exactly the 23 removed);
- `sw-manifest.json` matches disk exactly — 798 entries, 798 asset files, no
  stale and no unlisted entries;
- the only merge conflicts were the generated paths (`dist/assets/*` hashed
  chunks, `dist/index.html`, `generatedUpdates.ts`), resolved by rebuilding
  from a clean `dist/`.

The full suite is timing-sensitive: three consecutive runs on the merged tree
gave 21 / 22 / 22 failures, and the one extra failure differed each time
(`bossFightLog`, then a `simulation` Cataclysm test) — both pass when their file
is run alone, and a clean `origin/main` worktree gives the baseline 21. Treat a
22nd failure as flake, not as a regression from this prune.

Because every dead file was also in the committed `dist/` and hashed into
`sw-manifest.json`, the service worker had been pre-caching all 23 for every
visitor — the prune removes shipped bytes, not just repo weight.

### Note on `src/game/generatedUpdates.ts`

The build regenerated it. That is a one-time catch-up, not churn from this
prune: `scripts/generate-updates.mjs` walks `git log --no-merges -n 200` and
groups by date, and the committed copy had been generated *before* the `main`
merge landed, so the 200-commit window shifted once the merge was in history.
The next build on any branch will produce the same file.

## Still open (not part of this prune)

- **Jorux idle voice is declared but missing.** `HERO_VOICE_FILES.jorux.idle` in
  `audio.ts` lists `idle-1.mp3` / `idle-2.mp3`; `public/resources/voice/jorux/`
  has 14 files and neither take. `audioBootCheck.ts:70` deliberately skips
  `jorux` + `idle` so the boot check stays green, and a missing take only 404s
  an `<audio>` element (silent, no crash). Record the two lines or drop the two
  entries.
- **Duplicate SFX bytes: 1.13 MB.** For 7 heroes (hana, lumi, ren, theo, vexa,
  yuki, zeko) `heavy.mp3` is byte-identical to `hit-1/2/3.mp3` — four copies of
  one sound each. All four names are referenced from different playback paths,
  so this is dedupe-by-pointer, not deletion.
- **`docs/` is 15 MB across 59 files**, almost all QC PNGs (largest
  `boss-5-kitsune-atlas-qc.png`, 2.4 MB). Not shipped, but it is repo weight.
- Everything else is wired: all 20 registered atlases are drawn (16 from
  `renderer.ts`, 4 from elsewhere: `astaAction`, `astaStates`, `gwynAction`,
  `gwynStates`), and all 222 voice, 35 SFX and 11 music files resolve to a
  reference.
---

## Boss-fight appearance audit — every boss-fight visual resolves to a sprite

_2027-01-01. Follow-up to the enemy audit: the question was whether any boss
fight draws procedural fallback art instead of its sprite sheets._

**Method.** A temporary instrumented Vitest harness rendered real fights with a
fake `AssetLibrary` that resolves every declared key to a usable image of the
right dimensions, recording which asset key each `drawImage` actually consumed.
It covered: every boss × every attack kind (swept across the full attack
duration, in every phase — attacks are phase-gated, so a single sampled instant
reports false "fallbacks"), the death cinematic, the intro cinematic, the
Calamity Echo summons, and a 5-mode × 7-boss sweep (story / survival / bossRush
/ abyss / lanternDefense). The harness was deleted afterwards; this is a record
of the run, not a committed test.

### Result: no boss-fight visual falls back

| Layer | Coverage | Result |
| --- | --- | --- |
| Body sheet (`BOSS_ATLASES`) | 7 lords (+ Kurokage's Awakened phase-3 twin) | **7/7 SPRITE** in all 5 modes |
| Attack VFX (`*_BOSS_ATLASES`) | 6+6+6+6+6+6+7 = **43 attacks** | **43/43 SPRITE** |
| Death sprite (`BOSS_DEATH_SPRITES`) | 7 | **7/7 SPRITE** |
| Intro body (`drawBossIntroScene`) | 7 | **7/7 SPRITE** |
| Kurokage projectiles (`KUROKAGE_PROJECTILE_ATLASES`) | crescent / magatama / counterLance | **3/3 SPRITE** |
| Calamity Echo bodies | reuse their source lord's body sheet | SPRITE (source atlas, by design) |
| Stage-loading preview (`drawBossPreview`) | 7 | SPRITE, with `ensureLoaded` self-heal |

Supporting checks: all 59 boss-fight files exist on disk with `-mobile` twins at
the sizes `usableImage()` accepts; every file is 2048² (death sprites 512²); zero
duplicate-content sheets (no boss is wearing another boss's art); zero duplicate
asset keys and zero colliding attack-kind keys across the seven registries (which
would silently resolve to the wrong boss's sheet, since `drawBossAtlasFrame`
searches the registries in order); and no spawn path can produce a boss with an
undefined `bossId` — the `overlord` fallback in `BOSS_ATLASES` is therefore
unreachable in normal play (it exists only as a defensive default, and its files
are present anyway).

### What *is* procedural, on purpose

- **Hazard telegraphs** (`drawBossHazard`, ~900 lines, zero atlas references).
  This is deliberate and load-bearing: `kurokageVfxFallback.test.ts` pins that a
  telegraph must never depend on art, because a dodge cue that vanishes on a cold
  cache is an unfair hit. The atlas VFX layers *on top* of these.
  Where the painted skill sheet has decoded, the wind-up cue is drawn at 0.42
  rather than skipped — it carries the hitbox truth and the painted layers are
  decorative overlays. `bossHazardRender.test.ts` now pins the same invariant for
  the whole surface:
  every one of the 32 hazard kinds paints a telegraph before it turns lethal and
  paints through its active window, every attack of every one of the 7 bosses
  paints a wind-up cue, and none of it calls `drawImage`.
- **Kitsune's wind-up** was the one breach of that invariant — see
  "Hazard telegraphs" above. Her six skill sheets were her *only* telegraph
  (`drawKitsuneAttackAtlasEffects` has no procedural fallback), so with the sheets
  undecoded her wind-up painted nothing while the hazards still landed. Fixed by
  `drawKitsuneTelegraph`, which paints the same ground geometry the simulation
  uses for each of her six skills; the sheets still draw over it.
  QC: `docs/kitsune-telegraphs-qc.png`.
- **Ranged-minion projectiles** — this *was* the one real gap (minions, not
  bosses), and it is now closed: all 6 casters have a projectile sheet in
  `MINION_PROJECTILE_ATLASES`, so no caster draws a procedural projectile any
  more. See `ART_ASSETS.md`.
- **Procedural spec colours vs. art.** A ranged minion's `RANGED_MINION_SPECS`
  colour drives the procedural fallback (halo, trail, core) that shows on a cold
  cache, so it has to sit in the same hue family as the minion's own sheets or the
  shot visibly changes colour the moment the atlas decodes. Five of six casters
  already agreed; the Storm Wyrmling's spec said lightning-sky `#7dd3fc` while its
  body, cast-burst and projectile art were all Dragon-Oni violet. Spec moved to the
  clan accent `#a78bfa`; `minions.test.ts` now fails if any caster's spec drifts
  more than 40° from its minion accent.
- **Near-empty atlas cells** in 14 attack sheets are the fade-out tail frames
  (row 3), which fade to black by design — not missing art.
