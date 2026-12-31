# Art assets — sheets, icons & the asset registry

Canonical art reference. Runtime sources: atlas definitions in
`src/game/config.ts` (`ATLASES`, `STATE_ATLASES`, `SKILL_ATLASES`, boss
atlases), the registry/loader in `src/game/assets.ts`, and drawing code in
`src/game/renderer.ts`. Files ship from `public/resources/` (copied to
`dist/resources/` at build).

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
- **Bosses:** each lord has a body atlas (idle/run/attack/special contract),
  a death atlas, and per-attack VFX sheets (`*_BOSS_SKILLS` +
  `*_BOSS_ATLASES`). Kurokage's ten effect sheets follow the exact contract
  in `LORD1_VFX_SPEC.md`; the others follow the same 4×4 pattern.
- **Ground/backgrounds:** per-stage backdrops via `BACKGROUNDS` keys
  (`shrine`, `infernoFortress`, `bloodCitadel`, `kitsuneShrine`,
  `webbedCavern`, `throneOfTheSixSeals`, …) plus procedural backdrop
  particles (`BossBackdropParticles`).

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
