# Progression — save, unlocks, gear, pets & missions

Canonical progression reference. Runtime sources: `src/save.ts`
(localStorage under `SAVE_KEY` from `config.ts`, sanitized on load),
`src/game/equipment.ts`, `src/game/pets.ts`, `src/game/missions.ts`, and the
allocation/unlock helpers in `config.ts` / `difficulty.ts`.

## Save & unlocks

- The save persists chapter stars, difficulty unlocks, currency, settings
  (audio/graphics/keybindings/touch layout), equipment ownership, pet/bond
  state, and mission lifetime stats. It is JSON in localStorage, sanitized
  field-by-field on load (`sanitize*` helpers in `save.ts`) so older saves
  heal forward instead of breaking.
- **Chapter stars:** 0–3★ per Story chapter per difficulty
  (`emptyChapterStars`). Stars gate: Normal difficulty (clear all 6 chapters
  on Easy), Hell (★★★ all chapters on Easy & Normal), and Abyss (2★ on all
  6 chapters per difficulty). See [MODES.md](./MODES.md) and
  [STAGES.md](./STAGES.md).
- **Stat allocation:** before a run, points can be spread across five stats
  — HP, Speed, Attack, Crit, Energy — applied via `statBonusPct` in
  `createGameState`/`damageEnemy` (`statAllocation` on the run state).

## Equipment (Armory)

`EQUIP_CATALOG` in `equipment.ts` holds the 28-item gear catalog (7 per
slot: weapons, armor, charms, relics) with rarities, unique passives on
every non-common piece, and chapter-drop tags (`chapterDrop`) forming a
themed set per chapter (Shrine, Inferno Fortress, Dragon-Peak, Blood
Eclipse, Kitsune, and the Sovereign set). Items drop from chapter clears
and are managed/equipped in the Armory overlay (`ArmoryOverlay.tsx`).
Icons live in `public/resources/ui/equip/*.webp`. Authoring rules for new
gear (stats, passives, icon style) are in `EQUIPMENT_GEAR_SPEC.md` — the
deep-dive behind this summary.

## Pets & bonds

Two bonded pets ship (`PET_CONFIGS` in `pets.ts`); each belongs to a
signature hero (Pebble → Theo, Grimm → Asta), follows automatically, assists
in combat, and has a sync action. Potency scales with Bond Rank (+12% per
rank — `petPotencyScale`). Managed in the Pet Sanctuary
(`PetSanctuaryOverlay.tsx`). Kit/passive details: [HEROES.md](./HEROES.md).

## Missions & medals

`missions.ts` defines 94 built missions (story + per-hero) plus rotating
daily missions, organized in four tabs — Daily, Story, Heroes, Feats
(`MissionTab`). Run events feed lifetime counters; completions grant rewards
(currency/gear/medals — medal art in `public/resources/ui/medal-shrine-*.webp`)
tracked in `MissionsState`. UI: `MissionsOverlay.tsx`.

## Run rewards flow

`resultForState` (simulation) produces kills/time/combo/damage/ultimates;
the results screen converts that into stars, XP, gear drops, and mission
progress, all written back through `save.ts`. Training Dojo runs grant no
progression.
