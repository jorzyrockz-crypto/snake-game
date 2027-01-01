# Shadow Breath — Docs Mastery Brief

A working map of everything the Shadow Breath documentation says, what the code
actually does, and where the two have drifted. Written by reading the whole
`shadow-breath/` doc set (root `README.md`, `DESIGN.md`, `PRODUCT.md`,
`.impeccable/design-full.md`, and all 30+ files in `docs/`) and spot-checking
the claims against `src/game/*.ts` and `src/components/*.tsx`.

**Rule of precedence (from `docs/README.md`, repeated in every canonical doc):**
code wins, doc gets fixed. When this brief and a canonical doc disagree, the
canonical doc wins; when the doc and the code disagree, the code wins.

---

## 1. The product in one paragraph

**Shadow Breath: Demon Hunter** — an offline-first, zero-backend web PWA (React 19
+ TypeScript + Vite, Canvas 2D at 960×540 logical, `requestAnimationFrame`,
`localStorage` save). A 3-lane side-scrolling anime demon-hunter action game:
10 hunters (code) with distinct kits, spoken voice lines, dedicated SFX and
bonded pets; 6 Story chapters × 3 episode parts plus the Abyss finale; 7 bosses
with 6–7-move telegraphed kits; Endless Survival, Boss Rush, Lantern Defense,
Training Dojo and a Shadow Arena duel mode; a flat continent World Map; gear
(Armory), pets (Sanctuary), missions/medals/crests/titles; and a committed
`dist/` served by GitHub Pages from `main` (see §4).

Design intent: "Frameless dark-fantasy editorial dossier" — hairline veils over
translucent atmospheric panels (`rgba(3,6,12,0.84–0.92)`, 1px white hairlines
8–12%), earned glow only for active/ready/claimable things, Georgia display +
Inter body, frost-cyan `#8de7ff` / burnished-gold `#f6d58a` / amber `#fbbf24` /
antique-gold `#d97706` on obsidian `#070a12` + midnight-slate `#0b101d`.
Full rules: `DESIGN.md` + `.impeccable/design-full.md` (North Star, Do/Don't,
elevation, components, reference files).

---

## 2. The doc map — which file answers which question

### Canonical (one source per system — trust these, they cite their runtime code)

| System | Doc | Runtime source of truth |
|---|---|---|
| Stages, waves, stage scaling | `docs/STAGES.md` | `STAGE_DEFINITIONS`, `STAGE_1_TUNING`, `*_STORY_HP` (`config.ts`), `DIFFICULTY_CONFIG` (`difficulty.ts`) |
| Heroes, kits, passives, pets | `docs/HEROES.md` | `CHARACTERS`, `*_SKILLS` / `SKILL_DEFINITIONS`, ult constants (`config.ts`); `basicHit`/`skillHit`/`ultimateHit` (`simulation.ts`) |
| Core combat & statuses | `docs/COMBAT.md` | `simulation.ts` (`damageEnemy`, `hurtPlayer`, `updateGame`) + `config.ts` |
| Modes & difficulty | `docs/MODES.md` | `GameMode` (`types.ts`), `createGameState` (`simulation.ts`), `DIFFICULTY_CONFIG` |
| Bosses & kits | `docs/BOSSES.md` | `*_BOSS_SKILLS`, `spawnEnemy`, `start*BossAttack` |
| Save, gear, pets, missions | `docs/PROGRESSION.md` | `src/save.ts`, `src/game/{equipment,pets,missions,statUpgrades}.ts` |
| Audio recipes & voice | `docs/AUDIO.md` | `src/audio.ts` (`AudioManager`, spec objects at top of file) |
| Art sheets, atlases, icons | `docs/ART_ASSETS.md` | `ATLASES`/`STATE_ATLASES`/`SKILL_ATLASES` (`config.ts`), `assets.ts`, `renderer.ts` |

### Deep-dives and historical records (valuable, **not** source of truth)

- **Delivery:** `docs/BUILD_AND_DEPLOY.md` — the single most operationally
  important file in the repo (golden rules, symptom→cause table, verify-a-ship
  steps). Read before any build/commit.
- **Performance:** `docs/PERF_NOTES.md` (renderer static review: fixed /
  rejected / measured ceiling / "what source cannot tell us"),
  `docs/MOBILE_ANDROID_PERF.md` (953 lines: device profiling tiers, pixel
  budgets, governor levels 0–5, Camon 20 Pro 4G retune, code-split numbers,
  atlas eviction, audio manifest probe), `docs/MOBILE_VIEWPORT_AUDIT.md`
  (chapter map half-width + battle letterbox findings, with fix options A–D).
- **Mobile UX:** `docs/MOBILE_UI_UX_AUDIT.md` (641 lines; refined audit 2026-12-27,
  second refinement with N8 "three battle boxes" P0, then the implementation
  table showing every batch A–D shipped, plus the post-merge N8 correction
  lesson: grep *all* stylesheets before deleting an overriding rule).
- **Balance:** `docs/BALANCE.md` — `scripts/balance-sim.ts` headless harness
  (`tight` vs `human` pilot, `vite-node scripts/balance-sim.ts <hero> <sec>
  <seeds> <policy> <difficulty>`), plus measured Zeko/Static/Momentum/Slow
  studies. **Never turn it into a CI test** (moving target, only meaningful as
  A/B on the same seed count).
- **Design plans (as written):** `MODE_STAGE_SELECT_PLAN.md` (Survival arena
  ladder + Boss Rush gauntlet rail; decisions D1/D2/D3 answered),
  `STAGE_LOADING_SCREEN_PLAN.md` (implemented phases 1–2), `ENTRANCE_METER_PLAN.md`
  (v2: the selector panel *is* the loading screen — `entryLoader.ts` now holds
  the shared contract for Survival + Boss Rush), `SURVIVAL_ENTRY_PLAN.md`
  (shipped `4d736c8`), `SURVIVAL_ENTRY_SPOTLIGHT_PLAN.md` / `SURVIVAL_ENTRY_V3_PLAN.md`
  (superseded full-screen entrance plans; v3.1/v3.2 corrections), `PET_COMPANIONS_PLAN.md`
  (phases 1–3 shipped: 8-pet roster, fragments/summon economy), `ENTRANCE_METER_PLAN.md`.
- **Specs behind canonical docs:** `EQUIPMENT_GEAR_SPEC.md` (rarity budget,
  drop odds, 22 listed `EquipSpecialId`s, icon pipeline, submission checklist),
  `STATE_SHEETS.md` (row map air/knock/lowHp/death, baselines per hero, death
  1s hold, `normalize-state-sheet.py`, still-open items), `LORD1_VFX_SPEC.md`
  (the 10 Kurokage sheets: 2048² 4×4 opaque black matte, `screen`/`lighter`
  compositing, telegraph 0–3 / active 4–15, placement table, `verify-vfx-sheets.py`).
- **Measurement/handoff notes:** `SB_B10_Arena_vs_Stats.md` (verdict: keep the
  narrow 960 arena, fix Hana range 340→200, Vexa dmg 15→21, Lumi dmg 16→20;
  shipped impl section), `B15_ZEKO_MEASUREMENT.md` (Zeko Static/Momentum worth
  +72% single-target, boss stun capped at 0.6s), `BASIC_SFX_PROMPTS.md`
  (text-to-SFX prompts per hero for `sfx/basic/<hero>/hit-{1,2,3,heavy}.mp3`),
  `ASTA_HERO_DESIGN.md` (Asta sprite-consistency lock + kit targets).
- **Voice scripts:** `docs/{YUKI,REN,ZEKO,LUMI,THEO,VEXA,HANA}_VOICE_LINES.md`
  (exact lines, triggers, delivery, file slots). No script doc yet for Jorux,
  Asta or Gwyn.
- **History:** `docs/PATCH_NOTES.md` (861 lines, newest-first narrative:
  Abyss→Chapter VII, Boss Rush 7 fights ending on Kurokage at 900 HP, Kurokage
  VFX/phase rework, entry runs, mode-specific stage selection, boot checklist,
  VFX double-draw fixes, silhouette hurtbox, records wiped once).
- **QC art:** `docs/*.png|gif` (state sheets in-game, boss VFX QC, Kitsune atlas
  QC, Zeko mark options).

---

## 3. Code map — where truth actually lives

```
shadow-breath/
  src/App.tsx                 screen shell, save/settings, lazy screens
  src/main.tsx                CSS import order (styles → hybrid → desktop-hud → touch-controls → spotlight/…)
  src/save.ts                 localStorage save, sanitize*, SAVE_VERSION
  src/audio.ts                AudioManager; every tuning constant lives at the top of this file
  src/dungeonMusic.ts         scene music, manifest-first probing
  src/swRegister.ts           update flow ("update available" pill, manifest diff)
  src/game/config.ts          CHARACTERS, ENEMIES, STAGE_DEFINITIONS, *_BOSS_SKILLS, atlases, ult constants
  src/game/difficulty.ts      DIFFICULTY_CONFIG (waves, multipliers, unlock hints), sanitizeDifficulty
  src/game/simulation.ts      deterministic combat model: basicHit/skillHit/ultimateHit/damageEnemy/hurtPlayer/updateGame/createGameState/resultForState
  src/game/runtime.ts         input, rAF loop, frameGate, governor, HUD snapshots, wake lock
  src/game/renderer.ts        Canvas 2D drawing, atlases, pickHeroState, procedural fallbacks
  src/game/assets.ts          AssetLibrary, assetUrl + ASSET_CACHE_BUST, mobile variants, eviction
  src/game/{equipment,pets,missions,statUpgrades,worldMap,episodes,arena,shop,skillTree,titles,mobilePerf,graphicsSettings,frameGate,bootGate,audioBootCheck,generatedUpdates}.ts
  src/components/             MainMenu, TitleScreen, StageLoadingScreen, StageSelectorPanel, SurvivalSelectorPanel,
                              BossRushSelectorPanel, WorldMapPanel, BattleScreen, MobileHUD, DesktopCanvasHUD,
                              TouchControls, TouchLayoutEditorBar, Armory/PetSanctuary/Missions/Shop/SkillTree/Stats overlays,
                              ResultsScreen, SettingsOverlay, LandscapeGate, entryLoader.ts, …
  src/game/__tests__/ + *.test.ts(x)   Vitest suites (hero kits, modes, VFX, mobile, save, gear, arena…)
  scripts/                    balance-sim.ts, probes, generate-updates.mjs, generate-sw-manifest.mjs,
                              optimize-assets.py, verify-vfx-sheets.py, normalize-state-sheet.py, key-crest-sprite.py
  public/resources/           atlases (+ -mobile.webp siblings), ui/, skills/, sfx/, voice/, music/, world-map.webp
  dist/                       COMMITTED build output served by GitHub Pages from main
```

---

## 4. Non-negotiable rules (violating these breaks players, not tests)

**Delivery (`BUILD_AND_DEPLOY.md`)**
1. Live = **committed `shadow-breath/dist/` on `main`**. Nothing ships until
   `dist/` changes on `main`. CI green ≠ shipped.
2. Always `npm run build` (never bare `vite build`): `prebuild` regenerates
   `src/game/generatedUpdates.ts` and `public/sw-manifest.json` (content hashes).
   Skipping it = old art forever for returning players.
3. After any src change + build, `git status` **must** show `dist/` changes.
4. Pull/rebase `main` → fresh build → commit source + generated files + `dist/`
   together. Never hand-edit `dist/`, never copy another agent's `dist/`
   (chunk-hash cascades; builds are not bit-reproducible).
5. Re-fetch right before merging. Support script: hard-refresh → clear site data.

**Assets (`ART_ASSETS.md`, `LORD1_VFX_SPEC.md`, `STATE_SHEETS.md`)**
6. Replace a file at an existing filename → bump its token in `ASSET_CACHE_BUST`
   (`assets.ts`) or browsers/SW keep the old copy.
7. Atlases are 2048², 4×4, 512px cells, row-major, `usableImage()` rejects wrong
   sizes (a wrong size silently renders nothing). Ship `-mobile.webp` siblings.
8. Kurokage VFX sheets: **opaque `#000000` matte, no alpha**, drawn with
   `screen` (skills) / `lighter` (projectiles). Author row 0 = telegraph
   (dim 0.45–0.55), rows 1–3 = active+dissipation (0.9–0.96). Run
   `python3 scripts/verify-vfx-sheets.py` before committing.
9. State sheets are per-hero second atlases, loaded on demand
   (`ensureHeroStateAtlas`, ~16.8 MB decoded each), re-anchored with
   `scripts/normalize-state-sheet.py` to that hero's baseline. State priority:
   death → attack → knockback → jump → critical idle; attack always wins;
   `hurtT` (not `inv`) drives flinch.

**Docs & process**
10. Code wins; fix the doc. Canonical docs cite their runtime source at the top.
11. Balance harness is a measurement tool, not a gate; compare on equal seeds.
12. Docs call out "what source cannot tell us" (real GPU compositing, real frame
    time, device feel) — don't claim device-verified results from static reading.

---

## 5. Canonical facts cheat-sheet

### Modes (`GameMode` in `types.ts`: story, survival, bossRush, training, lanternDefense, abyss, arena)
- **Story** — 6 chapters × 3 parts (18 stages), the only mode that moves the
  world map/chapter stars. Boss at 60% of the kill goal (Stage 1: 24 of 30).
- **Chapter VII · The Abyss** — the Story's seventh step, **not** a mode tile
  (mode row = Story · Survival · Boss Rush · Lantern · Dojo). 7-boss timed
  gauntlet, wave n = Stage n boss at story pools (Kurokage 3200), 0 EXP. Gate is
  per difficulty: clear Chapter VI on that tier (`isAbyssPlayable`); dev override
  `?unlock=abyss`. Leaving hands the dossier back to Story.
- **Survival** — wave ladder, arena wave = stage cycling 7 defs, bosses +25% HP
  per loop (`survivalBossScale`), waves per stage Easy 2 / Normal 3 / Hell 4.
  Entry runs start at a chosen arena (`SurvivalSelectorPanel` + `entryLoader`
  meter); entry runs don't post records (`save.runLog` stores the entry stage).
- **Boss Rush** — 7 fights, lords at `ENEMIES.boss.hp` × fight index (≈180→333),
  finale Kurokage at `KUROKAGE_RUSH_HP = 900`; `bossRushBestTime` wiped once when
  it became 7 fights.
- **Lantern Defense** — defend the Spirit Lantern, boss every 3rd wave,
  `hurtLantern` tracks lantern HP.
- **Training Dojo** — sandbox: infinite-HP/energy/cooldown toggles, dummy/clone
  spawners, hero swap, `DOJO_HERO_DIFFICULTY` clone tiers (clone HP ×2.5). No progression.
- **Shadow Arena** — hero duels vs AI/local clones (`arena.ts`, `arenaDecode.ts`,
  `ArenaOverlay`, `ArenaVsLoadingScreen`); not in the menu mode row.

### Difficulty (`DIFFICULTY_CONFIG`)
| | Enemy HP | Enemy dmg | Boss HP | Unlock |
|---|---|---|---|---|
| Easy | ×0.85 | ×0.75 | ×0.85 | always |
| Normal | ×1.0 | ×1.0 | ×1.0 | clear all 6 chapters on Easy |
| Hell | ×1.65 | ×1.3 | ×1.3 | ★★★ all 6 chapters on Easy & Normal |

Story wave tables per chapter/difficulty in `STAGES.md`; `sanitizeDifficulty`
only defaults a tier once its prerequisite is met.

### Stages & bosses (`STAGES.md`, `BOSSES.md`)
Minion HP ×(1 + (stage−1)×0.17), minion dmg +⌊stage/2⌋. Base demons: demon 44/10,
fast 30/6, armored 88/16, winged 36/10, reaper 48/14, inferno 76/18.
Story boss HP: 1 Samurai 600 · 2 Asura 650 · 3 Dragon-Oni 650 · 4 Demon God 600 ·
5 Kitsune 700 · 6 Arachnid 900 · 7 Kurokage 2200 (campaign) / 3200 (Abyss+Survival) / 900 (Rush).
Stage 1 tuning: goal 30, boss at 24, spawn 1.0s, adds capped 2 alive / 2.0s while boss lives.
Kurokage: 3 HP-gated phases (Iaido+Counter Barrier → Echoes+Judgment →
Blink-Step+Decree that reflects damage in P3 only → 2.5s Exhausted Kneel punish).
Boss Rush counts lords (`bossForBossRush`), Survival cycles at 6 (`bossForStage`).

### Heroes (`HEROES.md`, `CHARACTERS`)
All share: 3-hit light combo, heavy (~1.8×, parries boss charges), dash (i-frames),
jump (above 65px = ground attacks miss), skills 1–3 (U/I/O or 1/2/3, buffered
mid-swing), ultimate at 100 energy (E/K, i-frame cast).

| Hero | Class | HP | Spd | Dmg | Range | Signature |
|---|---|---|---|---|---|---|
| Yuki | Frostblade | 100 | 220 | 18 | 108 | Frostbite → Chilled 5 → Frozen 1.5s + Shatter; crit 18% ×1.5 (+0.35 vs Frozen); Ice Barrier 15% HP + 20% ward 4s |
| Ren | Flame Striker | 115 | 240 | 22 | 114 | Ignite stacks, Dragon's Breath detonates; Solar Inferno ult |
| Zeko | Thunder-Spark Assassin | 105 | 270 | 17 | 102 | Static cap 5, Momentum (6, +5% atk spd / +4% move per stack, 5.0s decay, Spark Guard blocks projectiles paid in Momentum), Tempest Fang Overdrive detonates (boss stun 0.6s) |
| Lumi | Spirit Weaver | 82 | 235 | 20 | 215 | Spirit Threads max 4 (−5% move each), Lattice/Weaver detonate; Ethereal Flight hover; arrows 14 dmg, +4 energy/hit |
| Theo | Spirit-Fist Prodigy | 125 | 232 | 19 | 148 | Spirit Echo every 3rd light; Seismic Counter brace 1.15s → counter-slam 30; Earth-Spirit Aegis 45 shield; Golem Awakening ult (frame-7 hit, frame-11 quake, 430px) |
| Vexa | Mirage Trickster | 98 | 252 | 21 | 205 | Hex (+15% dmg taken, max 3 stacks), Mirage Step decoys, Shadow Blink taunt+blind (bosses immune), Hall of Mirrors 3 clones, Phantom Eclipse 26 +30%/Hex stack |
| Hana | Sakura Arcanist | 102 | 236 | 16 | 200 | Blossom Snare, Starfall Ribbon, Dreamstep Bloom (blink+heal), Thousand-Petal Eclipse 94 + heals |
| Jorux | The Azure Dragon Fist | 96 | 228 | 18 | 240 | Dragon Ki to 5 → Azure Overdrive barrier; Sky Dragon Descent 4-phase summon/dive/slam |
| Asta | The Verdant Mender | 94 | 224 | 14 | 340 | Four-Leaf Grace (every ~4th cast heals), Vital Bolt, Herb Tonic Toss, Vine Ward, Clover Breeze, Sanctuary of the First Bloom |
| Gwyn | The Pale Monarch | 98 | 248 | 19 | 195 | Ossuary Lantern-Scythe; Authority / Exchange / Domain / Arise (Legion of Ash) |

(First 8 rows are from `HEROES.md`; Asta/Gwyn rows read from `CHARACTERS` +
`ASTA_HERO_DESIGN.md` — `HEROES.md` has not been updated for them.)

**Visual-only body scale:** `CharacterConfig.renderScale` (default `1`) scales a
hero's in-battle body sprite about its feet — Theo ships `0.85` so his silhouette
reads as the 14-year-old he is. Atlas files, hurtbox, 148 reach, S3 Aegis shield,
Earth Mark VFX and Pebble all stay at `1.0`; helpers `heroBodyScale` /
`heroBodyBox` / `heroHeadLift` in `renderer.ts`, pinned by
`src/game/theoRenderScale.test.ts`.

### Combat (`COMBAT.md`)
`damageEnemy` order: stat allocation → attacker buffs/marks → crit rolls → boss
guards (Asura front guard, Kurokage Decree reflection) → HP. `hurtPlayer`:
guard/brace negations → barrier pools (Jorux barrier, Theo aegis, Yuki frost
barrier + 20% ward) → HP; i-frames, jump immunity (>65px), pause/over guards
short-circuit. Statuses: Chilled/Frozen, Ignite, Static, Spirit Threads, Hex,
Earth Mark (+12% next hit, 3s), slow (×0.42), root/snare (Arachnid webs), stun/
freeze/launch (bosses resist), Shatter bursts. Freeze/stun pause boss wind-ups.

### Progression (`PROGRESSION.md`, `EQUIPMENT_GEAR_SPEC.md`)
- Save: JSON in localStorage, `sanitize*` on load, `SAVE_VERSION = 3` (PRODUCT.md).
- Stat allocation: 5 stats (HP/Speed/Attack/Crit/Energy) via `statBonusPct`,
  capped `MAX_STAT_POINTS = 12` (PRODUCT.md).
- Gear: 28 items, 4 slots (weapon/garment/charm/relic), 4 rarities
  (common/rare/epic/sovereign with accent `#cbd5e1/#7dd3fc/#c084fc/#f6d58a`),
  `EQUIP_MAX_LEVEL = 10` (+14%/level), upgrade + salvage currency = Demon Essence,
  shared inventory across heroes, `chapterDrop 1..6`, drop odds in the spec
  (skirmish 45/55/65%, boss 100%; rarity score formula), mid-run monster drops
  (cap 5/run, no Dojo/Arena), 22 listed `EquipSpecialId`s, icons 256² webp in
  `ui/equip/`.
- Pets: `PET_CONFIGS` (8 `PetId`s: pebble, grimm, frost-wisp, ember-pup,
  spark-kit, lotus-moth, petal-crane, ruby-owl); starters pebble (Theo) +
  grimm (Vexa); unlock by 100 fragments (`PET_UNLOCK_FRAGMENTS`), rank cap 5,
  costs `[0,300,600,1000,1600]`, potency +12%/rank, overflow → coins/essence.
- Missions: `missions.ts` — daily + story + per-hero + feats tabs
  (`MissionTab`), lifetime counters, rewards essence/gear/medals
  (`ui/medal-shrine-*.webp`), `MissionsState`. `HEROES.md` says two bonded pets
  ship; the pet economy has since grown to 8 ids with fragments/summon.

### Audio (`AUDIO.md`)
`AudioManager` (Web Audio synth SFX + HTMLAudio for voice/file SFX).
Per-hero spec objects at the top of `src/audio.ts` (`YUKI_SFX`, `REN_SFX`, …
`EVENT_STING_SFX`, `BOSS_ROAR_SFX`, `BASIC_COMBO_SFX`) — **edit numbers there,
not in callers**. `runtime.ts` watches sim sequences for cues. Boot audio check
(`audioBootCheck.ts`) verifies every shipped file via `sw-manifest.json` before
Home lifts (15s safety ceiling). Voice MP3s `voice/{hero}/*.mp3`, registered in
`HERO_VOICE_FILES`, per-hero volume/cooldown in `*_SFX.voice`. File SFX resolve
via `BASIC_SFX_FILES` with synth fallback. Re-takes keep filenames → bump
`ASSET_CACHE_BUST`.

### Art (`ART_ASSETS.md`)
Pose sheets 2048² 4×4 512px (idle/run/attack/special); Yuki v3 is 2048×3072
with rows 4/5 cast poses; state sheets row 0 air / 1 knock / 2 lowHP / 3 death
(10 heroes now have one in code); skill atlases 4 per kit (Yuki consolidates
into one projectile atlas + dedicated Nova); boss body + death + per-attack VFX
sheets; backdrops per stage; skill icons `skills/{hero}-{basic,skill1,skill2,skill3,ult}.webp`
128²; action icons `ui/icon-{dash,heavy,jump}.webp`; crest/medal/star art;
`world-map.webp`; `splash-screen.webp`.

### Performance & mobile (`PERF_NOTES.md`, `MOBILE_ANDROID_PERF.md`, `MOBILE_UI_UX_AUDIT.md`, `MOBILE_VIEWPORT_AUDIT.md`)
- Frame cap setting (60 default, 30 on Low); `frameGate.ts` resyncs after stalls;
  governor levels 0→5 (settings → glow off → renderScale ×0.8 → ambient off →
  ×0.65 → hard floor 0.5×/480×270 min on mobile), mobile reacts 2× faster,
  emergency floor jumps to max degrade after 13+ frames ≥44ms; recovers after
  ~10s (300 frames mobile / 600 desktop).
- Mobile profiling `mobilePerf.ts`: GPU tier from `WEBGL_debug_renderer_info`
  (Mali-G31/G52/G57/G71, Adreno ≤640 → low …), phone/tablet/desktop form factor,
  per-tier canvas pixel budgets (phone low 960×540 → tablet high 2560×1440;
  desktop ceiling 2560×1600), Save-Data/2G/reduced-motion → low.
- Code-split screens (entry 176.7 KB + vendor 223.1 KB = 399.9 KB / 123.7 KB
  gzip, −51%), lazy MainMenu/BattleScreen/Settings/TouchEditor warmed on idle;
  `backdrop-filter` audit (coarse pointer drops blur over canvas, caps chips at
  4px, keyed off `data-gfx-preset`); `retainInPlace()`/`nearestBy()` allocation
  removal; low-memory atlas eviction `releaseInactiveHeroAtlases`; manifest-first
  audio probing (0 HEAD requests).
- Memory ceiling: boot ≈13 MB compressed / ~100 MB decoded; full manifest ~197 MB
  compressed / 1+ GB decoded; one 2048² atlas = 16.8 MB.
- Mobile UX: audit batches A–D shipped (P0 joystick pad-only surface, P0/N8
  touch frame unified to full canvas shell with `env(safe-area-inset-*)` +
  radius-aware clamps, gate honesty/grace, 40–44px targets, key hints off by
  default on coarse pointers, haptics, paused-loop idling, reduced-motion,
  dead CSS generations deleted). Open: P2-3 utility default placement (device
  A/B), N7 wide-view top-band HUD overlap (device check), on-device perf
  re-verification of the Camon 20 Pro retune.
- Viewport audits: chapter map was ~50% width (fixed: full-width map on mobile,
  hero figure yields); battle canvas letterboxed on >16:9 (fixed: dynamic view,
  logical width up to 1440 around the sim camera).

---

## 6. Drift register — where docs and code disagree today

| # | Doc says | Code does | Evidence |
|---|---|---|---|
| 1 | `HEROES.md` / `PRODUCT.md`: 8 hunters | **10**: + Asta, Gwyn | `CHARACTERS` keys, `HUNTER_ORDER` in `MainMenu.tsx` |
| 2 | `HEROES.md` / `PROGRESSION.md`: 2 pets ship | 8 `PetId`s, fragments/summon economy, `PET_IDS`, `STARTER_PET_IDS` | `pets.ts` |
| 3 | `MODES.md`: Abyss is a mode (`abyss`), unlocked by 2★ on all 6 chapters; `PROGRESSION.md` repeats it | Abyss is **Chapter VII in the Story grid**, no mode tile, gate = clear Ch VI on that tier; mode row has 5 ids | `PATCH_NOTES.md` top entry, `MainMenu.tsx` `MODE_OPTIONS`, `isAbyssPlayable`, `abyssStoryGate.test.tsx` |
| 4 | `STATE_SHEETS.md`: seven state sheets shipped | 10 heroes have `STATE_ATLASES` entries (incl. jorux, asta, gwyn) | `config.ts` `STATE_ATLASES` |
| 5 | Root `README.md`: 6 hunters, Yuki 3.5/6.5/9s cooldowns, boss HP ramp 450→480→520→600, "six-stage", old Lumi/Vexa numbers | `HEROES.md`/code: 10 hunters, Yuki 6.5/9/12s, bosses 600/650/650/600/700/900 | `config.ts` `*_STORY_HP`, `STAGE_1_TUNING.bossHp = 600` |
| 6 | `AUDIO.md`: Jorux has takes but no script doc | Still no `JORUX_VOICE_LINES.md`; Asta & Gwyn also have none | `docs/` listing |
| 7 | `docs/README.md` calls `BALANCE.md`, plans, audits "not canonical" | Plans like `ENTRANCE_METER_PLAN.md` describe shipped behaviour (`entryLoader.ts`), `SURVIVAL_ENTRY_SPOTLIGHT/V3` describe a deleted full-screen entrance | `entryLoader.ts` header, `SURVIVAL_ENTRY_PLAN.md` §5 "What dies" |
| 8 | `MOBILE_VIEWPORT_AUDIT.md` presents fix options A–D as unimplemented | Both findings were later fixed (dynamic view `829e693`; full-width map `a327566`/`d76c1ab`/`163e13c`) | `MOBILE_UI_UX_AUDIT.md` "Fixed since the original audit" |
| 9 | `HEROES.md` pet section: "Two pets ship today" | see #2 | |

**Reading rule that follows:** treat root `README.md` as a legacy narrative
(useful for asset provenance and history), `docs/README.md`'s canonical table as
the live map, and `PATCH_NOTES.md` (newest first) as the changelog that explains
why the canonical docs lag.

---

## 7. Open questions the docs themselves flag

- **Product (`PRODUCT.md`):** future spend/shop destination for Demon Essence;
  continent expansion beyond chapter VIII ("Beyond the Seals").
- **Balance (`BALANCE.md`, `SB_B10`):** Zeko still dies first (~20s before the
  next hero) — closing it is a design call, not tuning; Momentum decay 2.5→5.0s
  is a feel lever the harness can't price; Lumi plateaus in the model (structural
  answer still open); Stormbell "lane-bound" change cost ~3% DPS.
- **State sheets (`STATE_SHEETS.md`):** no landing/dust frame; the second
  uploaded sheet (v3 base candidate) is not wired.
- **Mobile perf:** Camon 20 Pro 4G (Mali-G57) retune is test-verified but **not
  device-verified**; no physical-device pass for the UX audit matrix; real GPU
  compositing and real frame time unknown from source.
- **Mobile UX:** P2-3 utility default placement deferred to device A/B; N7
  wide-view HUD overlap pending device check; per-action undo in the layout
  editor deferred.
- **Pets (`PET_COMPANIONS_PLAN.md`):** two roster notes flagged for a decision.
- **Voice/audio:** Jorux/Asta/Gwyn script docs missing; SFX prompt docs cover
  7 heroes (pre-Asta/Gwyn).
- **Arena (`SB_B10`):** narrow-arena verdict shipped; boss damage dial unchanged.

---

## 8. Task → read list

| If you're about to… | Read first |
|---|---|
| Build, commit, ship, debug "nothing changed live" | `BUILD_AND_DEPLOY.md`, then `swRegister.ts` |
| Touch a hero's numbers or kit | `HEROES.md`, `COMBAT.md`, then `*_SKILLS` in `config.ts` + `simulation.ts` |
| Touch a boss or stage | `BOSSES.md`, `STAGES.md`, `PATCH_NOTES.md` (Kurokage entries), `LORD1_VFX_SPEC.md` for VFX |
| Add/replace art | `ART_ASSETS.md`, `STATE_SHEETS.md` or `LORD1_VFX_SPEC.md`, `ASSET_CACHE_BUST` rule |
| Add gear | `EQUIPMENT_GEAR_SPEC.md` (budget, drops, passives, checklist) |
| Touch audio | `AUDIO.md` (spec objects live at the top of `audio.ts`), `BASIC_SFX_PROMPTS.md`, per-hero `*_VOICE_LINES.md` |
| Work on mobile/perf | `MOBILE_ANDROID_PERF.md`, `PERF_NOTES.md`, `MOBILE_UI_UX_AUDIT.md`, `MOBILE_VIEWPORT_AUDIT.md` |
| Change balance | `BALANCE.md` (harness usage + "don't make it CI") |
| Touch menus/entry flows | `MODE_STAGE_SELECT_PLAN.md`, `STAGE_LOADING_SCREEN_PLAN.md`, `ENTRANCE_METER_PLAN.md`, `entryLoader.ts`, `DESIGN.md` |
| Add a pet / mission / progression | `PROGRESSION.md`, `PET_COMPANIONS_PLAN.md`, `pets.ts`, `missions.ts` |
| Add a hero | `ASTA_HERO_DESIGN.md` (sprite lock), `HEROES.md` (kit contract), `STATE_SHEETS.md` (adding states), voice/sfx docs |