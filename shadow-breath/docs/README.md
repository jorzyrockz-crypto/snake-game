# Documentation — one source per system

Every major system in Shadow Breath has **one canonical reference file** here.
Each one mirrors the runtime source of truth in code (cited at the top of the
file); when a doc and the code disagree, the code wins and the doc gets fixed.

| System | Canonical doc | Runtime source of truth |
|---|---|---|
| Stages, waves, stage scaling | [STAGES.md](./STAGES.md) | `STAGE_DEFINITIONS`, `STAGE_1_TUNING`, `DIFFICULTY_CONFIG` |
| Heroes, kits, ultimates, passives | [HEROES.md](./HEROES.md) | `CHARACTERS`, `SKILL_DEFINITIONS`, `*_SKILLS`, ult constants |
| Core combat & status effects | [COMBAT.md](./COMBAT.md) | `simulation.ts` (`damageEnemy`, `basicHit`, status helpers) |
| Game modes & difficulty | [MODES.md](./MODES.md) | `GameMode`, `createGameState`, `DIFFICULTY_CONFIG` |
| Bosses & boss kits | [BOSSES.md](./BOSSES.md) | `*_BOSS_SKILLS`, boss HP constants (see STAGES.md) |
| Progression: save, gear, pets, missions | [PROGRESSION.md](./PROGRESSION.md) | `save.ts`, `equipment.ts`, `pets.ts`, `missions.ts` |
| Audio: SFX recipes & voice lines | [AUDIO.md](./AUDIO.md) | `src/audio.ts`, `public/resources/voice/` |
| Art assets & atlas contracts | [ART_ASSETS.md](./ART_ASSETS.md) | `ATLASES`, `SKILL_ATLASES`, `STATE_ATLASES`, `assets.ts` |

## Deep-dive and historical docs (not canonical)

These remain valuable records, but they are **not** the source of truth — the
files above are. Where they overlap, prefer the canonical doc.

- `PATCH_NOTES.md` — dated patch history.
- `PERF_NOTES.md`, `MOBILE_ANDROID_PERF.md`, `MOBILE_UI_UX_AUDIT.md`,
  `MOBILE_VIEWPORT_AUDIT.md` — performance investigations (findings may be stale).
- `MODE_STAGE_SELECT_PLAN.md`, `STAGE_LOADING_SCREEN_PLAN.md`,
  `SURVIVAL_ENTRY_PLAN.md`, `SURVIVAL_ENTRY_SPOTLIGHT_PLAN.md`,
  `SURVIVAL_ENTRY_V3_PLAN.md`, `ENTRANCE_METER_PLAN.md` — design plans as written.
- `BALANCE.md` — the headless balance harness (`scripts/balance-sim.ts`).
- `BASIC_SFX_PROMPTS.md`, `B15_ZEKO_MEASUREMENT.md`, `SB_B10_Arena_vs_Stats.md`
  — measurement/handoff notes.
- `EQUIPMENT_GEAR_SPEC.md` — gear authoring rules (feeds PROGRESSION.md).
- `STATE_SHEETS.md` — hero state-sheet build notes (feeds ART_ASSETS.md).
- `LORD1_VFX_SPEC.md` — Kurokage VFX sheet contract (feeds ART_ASSETS.md/BOSSES.md).
- `*_VOICE_LINES.md` — per-hero voice scripts (indexed by AUDIO.md).
- QC screenshots/gifs (`*.png`, `*.gif` in this folder) — visual check artifacts.

Top-level docs: `../PRODUCT.md` (product definition) and `../DESIGN.md`
(design system) describe intent; the files above describe what shipped.
