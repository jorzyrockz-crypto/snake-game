# Art assets — sheets, icons & the asset registry

Canonical art reference. Runtime sources: atlas definitions in
`src/game/config.ts` (`ATLASES`, `STATE_ATLASES`, `SKILL_ATLASES`, boss
atlases), the registry/loader in `src/game/assets.ts`, and drawing code in
`src/game/renderer.ts`. Files ship from `public/resources/` (copied to
`dist/resources/` at build).

For **art style lock, hero/demon/minion/projectile grid contracts, and
generation prompt templates**, see
[ATLAS_AND_ART_STYLE_GUIDE.md](./ATLAS_AND_ART_STYLE_GUIDE.md).

## Registry & loading (`assets.ts`)

- `AssetLibrary` registers every image with expected dimensions
  (`register(key, file, w, h)`), preloads the home/menu set at boot
  (`addHomeKey`, including all skill icons), and self-heals missing art via
  `requestAtlasArt` at draw sites.
- `assetUrl(file)` prefixes `resources/` and appends `?v=<token>` for files
  in `ASSET_CACHE_BUST`. **Rule:** any asset replaced in place (same
  filename) must get a fresh token there, or browsers keep serving the old
  cached copy (this bit Yuki's icons and her Nova voice take).
- Phone-class devices load the half-resolution `*-mobile.webp` siblings;
  the renderer derives cell size from the actual image (`cellOf`), so the
  same draw code serves both.
- `scripts/generate-sw-manifest.mjs` (prebuild) emits `sw-manifest.json`
  for the service worker cache list.

## Hero sheets

- **Pose sheets (`ATLASES`):** standard contract 2048², 4×4, 512px cells —
  row 0 idle, row 1 run, row 2 attack, row 3 special. Yuki's v3 sheet is
  2048×3072 (6 rows): rows 4/5 are her Glacial Spire / Blizzard Tempest cast
  poses (`YUKI_SKILL_POSE_ROWS` in renderer.ts); Glacial Nova uses row 3.
- **State sheets (`STATE_ATLASES`):** optional second atlas for reaction
  states — row 0 air/jump, 1 knockback, 2 low-HP, 3 death — picked by
  `pickHeroState` in renderer.ts (attacking always overrides). All 8 heroes
  ship one. Build notes: `STATE_SHEETS.md`.
- **Skill-pose sheets:** Jorux casts from `JORUX_SKILLS_ATLAS` (per-skill
  rows + basic-pose cells + the Sky Dragon Descent sequence cells);
  Yuki's extra cast rows live inside her pose sheet (above).

## Effect/VFX sheets

- **Hero skills (`SKILL_ATLASES`):** 4 sheets per hero kit (4×4, 512px
  cells on desktop), played by `AtlasSkillEffectKind`. Yuki consolidates:
  one combined projectile atlas (rows 0–2 = Frost Crescent / Glacial Spire /
  Blizzard Tempest via `YUKI_PROJECTILE_ROW`) plus a dedicated 16-frame
  Glacial Nova atlas played across the full ult duration.
- **Passive marks (`YUKI_FROSTBITE_MARK_ATLAS` → `yuki-frostbite-mark-atlas.webp`):**
  Yuki's Frostbite readout drawn over chilled demons — 2048², 4×4, 512px
  cells, transparent WebP with a `-mobile.webp` sibling, registered under
  `HERO_VFX_KEYS.yuki`. Frame contract lives in `YUKI_FROSTBITE_MARK`
  (`config.ts`) and is mapped by the pure helpers `frostbiteMarkFrame` /
  `frostbiteShatterFrame` (`renderer.ts`):
  - **R1** F01–F02 Chill 1, F03–F04 Chill 2 — two-frame loop per stack,
    120 ms then 130 ms;
  - **R2** F05–F06 Chill 3, F07–F08 Chill 4 — same pair/hold pattern;
  - **R3** F09–F12 Freeze lock — four frames at 90 ms each, looping while
    `enemy.freeze > 0` (the 5-stack freeze);
  - **R4** F13–F16 Ice Shatter burst — one-shot at 90/110/120/140 ms
    (460 ms total), played where a frozen demon detonated
    (`state.frostShatterBursts`, visual-only) before the mark clears.
  The cell bottom sits on the demon's lane line at `markScale` × its render
  size; the burst is `burstDiameterScale` × the 95 px AoE diameter. Purely a
  readout — Chill/Freeze/Shatter numbers stay in `YUKI_FROSTBITE`, and if the
  sheet is missing the renderer falls back to the old Chilled tint + pip row.
  Tests: `src/game/yukiFrostbiteMark.test.ts`.
- **Passive marks (`REN_IGNITE_MARK_ATLAS` → `ren-ignite-mark-atlas.webp`):**
  Ren's Ignite brand drawn over burning demons — same 2048² / 4×4 / 512px
  contract, transparent WebP + `-mobile.webp` sibling, registered under
  `HERO_VFX_KEYS.ren`. Frame contract in `REN_IGNITE_MARK` (`config.ts`),
  mapped by `igniteMarkFrame` / `igniteFinisherFrame` (`renderer.ts`):
  - **R1** F01–F04 Ignite 1 — four frames at 120 ms each, looping at 1 stack;
  - **R2** F05–F06 Ignite 2 (120/130 ms) and F07–F08 Ignite 3 (120/130 ms) —
    two-frame pairs, the max tier staying clamped here on normal hits;
  - **R3** F09–F12 Finisher Lock — one-shot convergence at 80/75/70/70 ms
    (295 ms) when a dragon-fire finisher (Dragon's Breath / Solar Inferno)
    lands on a demon already at 3 stacks;
  - **R4** F13–F16 Inferno Pop — one-shot detonation burst at 90/110/120/140
    ms (460 ms), chained straight after the lock, then the brand clears.
  Both one-shots are recorded visual-only in `state.ignitePopBursts`
  (`{x, lane, at, lock, size}`); the brand loop is `markScale` × the demon's
  render size and the pop `popScale` × it (no AoE to match — single target).
  Tests: `src/game/renIgniteMark.test.ts`.
- **Mark tone-down (`MARK_TONE` in `config.ts`, consumed by `renderer.ts`):**
  cosmetic knobs so a brand reads without covering the fight — no gameplay
  number lives there.
  - stack rows (sheet F01–F08 and the procedural brands) draw at `stackAlpha`
    (0.72) with **normal** blending; additive `lighter` is reserved for the
    lock / burst rows (F09–F16);
  - a stack mark is `stackScale` (0.66) × the target's body width — a lord's
    hurtbox where one exists, otherwise the drawn body — not a full cell;
  - 1–2 stacks hold the first frame of their tier with a `breatheHz` (0.5 Hz)
    alpha breathe; the loop only animates at the top tier and during bursts;
  - at most `maxBursts` (5) one-shot bursts draw per frame (newest first) and
    their last frame drops to `burstTailAlpha` (0.55); a mark on a demon that
    is already dying drops to `dyingMarkAlpha` (0.3);
  - procedural brands (Vexa's Hex, Theo's Earth Mark, Lumi's Spirit Threads)
    shrink and slow to `brandSpin` / `brandBob`; PvP clone marks breathe slowly
    and shallowly at ≤ `pvpCalmStacks` (2) via `cloneMarkPulse`;
  - pet ambient motes (`spawnQuirkParticles`) stay a ±4 px bob around the pet
    until an assist fires.
  Note: `applyShadowPatch` in `drawGame` disables `shadowBlur` on the context
  game-wide (`get: () => 0, set: () => {}`), so glow has to come from alpha and
  blend mode — editing a `shadowBlur` number changes nothing at runtime.
  Tests: `src/game/markTone.test.ts` plus the tone-down blocks in the two mark
  suites.
- **Slicing rule (both mark sheets):** every frame of every sheet size is cut
  with `col = frame % 4`, `row = Math.floor(frame / 4)` — `atlasCellRect` in
  `renderer.ts` (Yuki's `frostbiteMarkCell` delegates to it). The cell is
  derived from the image, so a 1024² phone sibling slices at 256px cells
  exactly like the 2048² original at 512px through one draw path.
- **Dossier preview wiring (`drawPreviewSkillVfx` in `renderer.ts`):** the
  hero-select spotlight replays each skill's real VFX. Heroes whose sheets
  live in `SKILL_ATLASES` go through `PREVIEW_SKILL_ATLAS[hero][slot]`;
  **Jorux, Asta and Gwyn keep their skill/ult art on hero-specific sheets**
  (`joruxVfx`/`joruxUlt`, `astaProjectiles`/`astaSanctuaryVfx`,
  `gwynProjectiles`/`gwynUltVfx`/`gwynPassive`) and so get dedicated preview
  branches instead — their `PREVIEW_SKILL_ATLAS` entries are deliberately
  empty. Asta and Gwyn also swap the *figure* to their cast sheets
  (`astaSkills`/`astaUltCast`, `gwynSkills`/`gwynUltCast`) for skills and ult,
  because their action atlas only carries idle/run/jump/basic.
  Regression: `src/game/previewSkillWiring.test.ts`.
- **Bosses:** each lord has a body atlas (idle/run/attack/special contract),
  a death atlas, and per-attack VFX sheets (`*_BOSS_SKILLS` +
  `*_BOSS_ATLASES`). Kurokage's ten effect sheets follow the exact contract
  in `LORD1_VFX_SPEC.md`; the others follow the same 4×4 pattern.
- **Ranged-minion projectiles (`MINION_PROJECTILE_ATLASES` in `config.ts`):**
  the travelling projectile each ranged caster fires, as its own solid
  `#000000` matte 4×4 additive sheet (the minion's `MINION_VFX_ATLASES` entry
  is the *cast burst* at the caster, not the shot). Same single-skill row
  layout as `ATLAS_AND_ART_STYLE_GUIDE.md` §5 — R0 telegraph/condense,
  R1 flight loop, R2 impact, R3 fade — mapped in `drawMinionProjectileAtlas`
  (`renderer.ts`) from projectile life: spawn < 12%, flight loop at 10 fps,
  impact 75–92%, fade 92–100%. Drawn at 9× the collision radius (matching the
  Kurokage projectile sheets) under `lighter`, mirrored by `ctx.scale(dir, 1)`.
  The helper is shared by every `EnemyProjectileStyle`; a caster with no entry
  (or a missing file) keeps its procedural projectile, so art never gates the
  shot. All six casters now have a sheet:

  | Caster | Boss | style | file |
  | --- | --- | --- | --- |
  | Cursed Shrine Acolyte | Samurai | `talisman` | `minion-1-acolyte-talisman-projectile-atlas.webp` |
  | Cinder Bell Caster | Asura | `orb` | `minion2-2-cinder-bell-projectile-atlas.webp` |
  | Storm Wyrmling | Dragon-Oni | `bolt` | `minion-3-wyrmling-bolt-projectile-atlas.webp` |
  | Eclipse Herald | Demon God | `bolt` | `minion-4-herald-bolt-projectile-atlas.webp` |
  | Shrine Lantern Kitsune | Kitsune | `wisp` | `minion2-5-lantern-wisp-projectile-atlas.webp` |
  | Web-Spinner Weaver | Arachnid | `venom` | `minion2-6-weaver-venom-projectile-atlas.webp` |

  Each ships as lossy VP8 2048² + a 1024² `-mobile.webp` twin, registered in
  the per-stage minion preload wave (`assets.ts`). Verified by
  `npm run verify:vfx` (16 sheets). Regression: `src/game/minions.test.ts` →
  "ranged-minion projectile sheets". QC: `docs/minion-projectiles-qc.png`.

- **Ground/backgrounds:** per-stage backdrops via `BACKGROUNDS` keys plus
  procedural backdrop particles (`BossBackdropParticles`). Every stage has its
  own file — audited 2027-01-01, when Stage 3 was still borrowing Stage 1's
  shrine art through `artFallback`:

  | Stage | Boss | `BACKGROUNDS` key | file |
  | --- | --- | --- | --- |
  | 1 Cherry Blossom Shrine | Samurai | `shrine` | `boss-1-shrine-backdrop.webp` |
  | 2 Inferno Fortress | Asura | `infernoFortress` | `boss-2-inferno-backdrop.webp` |
  | 3 Moonlit Dragon-Peak Temple | Dragon-Oni | `dragonPeak` | `boss-3-dragon-peak-backdrop.webp` |
  | 4 Blood Eclipse Citadel | Demon God | `bloodCitadel` | `boss-4-blood-citadel-backdrop.webp` |
  | 5 Moonlit Kitsune Shrine | Kitsune | `kitsuneShrine` | `boss-5-kitsune-shrine-backdrop.webp` |
  | 6 Subterranean Webbed Cavern | Arachnid | `webbedCavern` | `boss-6-webbed-cavern-backdrop.webp` |
  | 7 The Throne of the Six Seals | Kurokage | `throneOfSixSeals` | `lord-1-throne-six-seals-backdrop.webp` |

  Each ships a `-mobile.webp` phone/tablet twin at 2/3 (`registerBackdrop`);
  Stage 3's is 1920×1080 + 1280×720, lossy VP8 (q90 / q82), shaded in game by
  the renderer's `cover-shade` gradient. Survival's six arenas and the
  Abyss/Lantern modes have their own sets (`SURVIVAL_BACKGROUNDS`,
  `LANTERN_SHRINE_BACKGROUND`); hunter dossiers deliberately reuse arena art
  (`HUNTER_BACKDROPS`), except Jorux's own `jorux-sky-dragon-backdrop.webp`.
  Regression: `src/game/dragononiBackdrop.test.ts` (no two stages share a file)
  and `src/game/bossRushTheme.test.ts` (seven distinct rail backdrops).
  QC: `docs/dragon-peak-backdrop-qc.png`.

## UI art

- **Skill icons:** `public/resources/skills/{hero}-{basic,skill1,skill2,skill3,ult}.webp`,
  128×128. Wired in three places: desktop HUD (`AVAILABLE_SKILL_ICONS` in
  `DesktopCanvasHUD.tsx`), touch controls (`iconSlot` in `controls.ts`),
  menu spotlight (`MainMenu.tsx`), and preloaded via the registry.
- **Action icons:** `ui/icon-{dash,heavy,jump}.webp` (touch),
  `ui/spirit-lantern.webp`, crests (`ui/crest-*.webp`), chapter medals
  (`ui/medal-shrine-*.webp`), stars (`ui/star-{dim,lit}.webp`).
- **Equipment icons:** `ui/equip/*.webp` (28 items; see PROGRESSION.md).
- **Portraits/busts:** roster bust art (e.g. `jorux-bust.webp`) for cards
  and dossier screens; `splash-screen.webp` (title) and `world-map.webp`.
- **Audio files:** voice MP3s under `voice/` and SFX one-shots under `sfx/`
  (see AUDIO.md).

## Adding or replacing art

1. Match the contract above (dimensions, rows, cell size, ground baseline);
   boss VFX replacements must satisfy their spec doc first.
2. Ship desktop + `-mobile.webp` siblings.
3. If replacing in place: bump the `ASSET_CACHE_BUST` token.
4. Verify with the assets tests (`src/game/assets.test.ts` checks registry
   keys/dimensions) and a preview pass on desktop + mobile.
