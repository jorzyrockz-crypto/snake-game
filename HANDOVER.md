# Shadow Breath — Agent Handover

Last updated: 2026-12-25 (Cebu). Branch: `arena/6cb02f10-snake-game` (PR open, base `36e4d37` on `main`).
Latest code commit: `1014c71`. Tests: **167/167 passing**. Build: clean (`index-Dd8KGHfk.js`). Live preview: `vite preview` on port 4173 (restart it if down — see §7).

## 1. Where things stand

- **6 playable heroes:** Yuki, Ren, Zeko, Lumi, Theo (+Pebble pet), **Vexa (+Grimm pet, newest)**.
- **5 bosses** across Story stages; Boss Story HP is the SB_B05 recalibrated flat band **600 / 650 / 650 / 600 / 700** (verified multi-tick skill damage made the old 450→600 ramp too soft; kits, not health, separate bosses). Don't change this without the user asking. Stage 6 remains the Overlord placeholder final.
- PRs #4–#11 already merged to `main`. All recent work sits on this branch, pushed to origin.
- Recent commits (newest first): `1014c71` SB_B05 recalibration (HP band, homing wisps, punish dash, Lumi widen) · `d064b6a` Kitsune B05 mechanics · `1ead07b` Victory animations · `0b0201e` hero-card check marks (PR #13 merged) · `3ee419b` Vexa+Grimm · `2f38f77` Theo S4 phase mechanics · `69858d5` Theo S3 Aegis · `96c35e5` Theo S1 chart timing · `46d7c89` Theo S2 Block→Counter-Slam · `4f48746` Theo S1 stream.

## 2. How to run things

All game code lives in `shadow-breath/`. `node_modules` is already installed.

```bash
cd shadow-breath
npx vitest run          # full suite (167 tests, ~2s)
npm run build           # tsc + vite → dist/
npx tsc --noEmit --skipLibCheck   # typecheck only
```

- `dist/` is **tracked in git** — build churn (new hashed bundle, deleted old one) gets committed with feature commits. That's expected, don't fight it.
- Preview: use the `start_process` tool: `npm run preview -- --host 0.0.0.0 --port 4173 --strictPort`. If the port is taken by an orphaned Vite, find the pid with `ss -ltnp | grep 4173`, kill it, restart. The preview URL is shown to the user automatically.

## 3. ⏳ Pending work (in priority order)

### A. Vexa + Grimm art swap (waiting on user re-upload)
The user's Vexa sheet and Grimm sheet **never landed in the workspace** (attachment storage-limit failure — verified absent from `/tmp/arena-coding-uploads/` and the whole filesystem). Mechanics shipped fully procedural. When the user re-uploads smaller (ask for **≤2048px, <~3MB WebP/PNG**):
- Build hero atlas → `shadow-breath/public/resources/vexa-mirage-trickster-spritesheet.webp` (2048², 4×4 grid, cell 512; rows: idle/run/attack/special). Code already expects this path (`ATLASES.vexa` in `config.ts`) — just drop the file in.
- Build pet atlas → `shadow-breath/public/resources/vexa-grimm-pet-atlas.webp` (2048², 4×4; rows: idle/follow/assist/sync). Already wired via `PET_CONFIGS.grimm.atlas`.
- Atlas-building rules (§6) are mandatory: real alpha + premultiplied resize, never RGB-flatten/brightness-key.

### B. Theo S4 atlas v2 swap (also waiting on re-upload)
S4 **mechanics** are done (`2f38f77`) but still render on the old blue-lightning `theo-golem-awakening-atlas.webp`. The new golem sheet also failed to land. Two decoy files exist in `/tmp/arena-coding-uploads/` (`...87eed89742225b94 skill 4.png` 12MB RGBA and `...skill 4-2.png` 1.7MB RGB) — those are the **old different sheet, do not build from them**. When the real sheet arrives:
- Build `theo-golem-awakening-atlas-v2.webp`, point `SKILL_ATLASES.golemAwakening.file` at it (in `config.ts`).
- Feather the baked floor strips on Row 3 (frames 8/9/11) and clip Row 2 top-left speed trails (frames 4–6) — same vertical-fade technique used for S2 frames 8–15 (`46d7c89`).
- S4 timing spec (already implemented, don't regress): 15fps over 1.067s; effect spawns on press anchored 60px ahead of Theo (clamped 60..GAME_WIDTH−60, facing locked); frames 0–3 manifest = invulnerable; 4–6 descent no contact; frame 7 heavy hit (48 dmg, stun); frame 8 cataclysm (Pebble sync, resonance, shake 22); frame 11 quake tick (8 dmg); 12–15 hitbox-off tail.

### C. Boss 5 Kitsune art swap (no assets generated yet — procedural fallback live)
Kitsune's sprite sheet (`boss 5.webp`, black-background sheet — needs flood-fill matte removal from the corners, NOT brightness keying; see §6) and shrine backdrop (`boss 5 backdrop.jpeg`) both failed to land (storage limit). Mechanics shipped fully procedural, and **no replacement Boss 5 art has been generated yet**. The two expected files are currently ABSENT from `shadow-breath/public/resources/` (Bosses 1–4 assets are present): `boss-5-kitsune-atlas.webp` and `boss-5-kitsune-shrine-backdrop.webp`. When the user re-uploads smaller (≤2048px, <~3MB) OR asks for generated replacements:
- **Atlas:** side-facing nine-tailed Kitsune, consistent character/costume/tails across a 4×4 sheet on a pure black background (no text/labels). Build → `public/resources/boss-5-kitsune-atlas.webp` (2048², cell 512; rows idle/glide-dash/thrust/cast — already wired in `BOSS_ATLASES.kitsune`). Remove the black matte with connected flood-fill from the corners/edges only (never brightness-keying), feather the silhouette edges, keep real alpha + premultiplied resize, and QC sample frames over magenta/green before shipping.
- **Backdrop:** Moonlit Kitsune Shrine, 1920×1080 wide side view; dark blue/teal night palette, full moon, torii/shrine silhouettes, paper lanterns, drifting spirit wisps; keep the center play lane readable/empty — no characters, text, or UI. Save → `public/resources/boss-5-kitsune-shrine-backdrop.webp` (already wired in `BACKGROUNDS.kitsuneShrine`).
- After either file lands: verify it exists with `ls`/`file` + exact dimensions (the preview returns 200/index.html for missing resources, so the loader's dimension check is the real guard), then run tests + build, restart the preview, curl-verify the new bundle, and commit (including tracked `dist/` churn if the build changes).
- Kitsune kit summary (SB_B05 recalibrated): fastest boss (speed 88, evasive flank-blink when crowded, **punish dash** whenever the player is caught mid-attack, 700 HP). Soul wisps are REAL homing hazards (hover 0.5s, then steer with turn-rate limit — `speed`/`turn`/`vx`/`vlane` on BossHazard, updated in `updateBossHazards`); Requiem edge spirits stay static chains. Clones converge at `KITSUNE_CLONE_OFFSET`=135. P1: Spirit-Mist Dash (glide-through + far-flank reappear), Five-Fold Phantom Thrust (crescent + 5-blade fan, jumpable), Fox-Fire Spire (2 staggered jumpable pillars). P2 (<50%, banner 'Nine-Tailed Mirage'): Mirage Clone Ambush (2 clone slashes, real strikes last w/ crimson burst), Soul-Wisp Barrage (6 wisps, 3 staggered pairs, curving chains), Ult Moonlit Kitsune Requiem at ≤25% HP once (edge spirit surges + center pillar + ring). Constants: `KITSUNE_BOSS_SKILLS` in config.ts; logic mirrors DemonGod patterns in simulation.ts; tests in `kitsune.test.ts`.

### D. Nothing else is half-done.
Theo S1/S2/S3 are fully redesigned and shipped with `-v2` atlases. If the user asks for the next hero/skill, follow the Vexa pattern in §5–6.

## 4. The game at a glance

Side-scrolling lane brawler (canvas, 960×540). Heroes: `J` basic, `U/1` S1, `I/2` S2, `O/3` S3, `E/K` ultimate (100 Energy), `Shift` dash, `Space` jump. Pets are **100% automatic, zero extra buttons** — that's a standing user decision.

### Theo + Pebble (earth pet)
- Base: HP 125 (**135 bonded** with Mossy Bulwark +8%), speed 232, damage 19, range 148.
- **S1 Spirit Fist Barrage** (CD 5s): phase-timed front cone @17fps, POOL ticks frames 3/5/7 (6 dmg) + finisher frame 10 (18 dmg), locked-facing anchor. Constants: `SPIRIT_FIST_BARRAGE` in `config.ts`.
- **S2 Seismic Counter** (CD 7s, 30 dmg): brace loops atlas Row 1 frames 0–3 while guard waits; a blocked hit jumps to frame 4 parry flash → 0.3s wind-up dive → spikes erupt frame 8. Constants: `SEISMIC_COUNTER`.
- **S3 Earth-Spirit Aegis** (CD 10s): four-phase shield orb (45 shield, 6s). Activation 0–3 @15fps (shield granted frame 3), orbit loop 4–7 @11fps, resonance flash = Pebble sync, deflect frame mirrors on absorb, break 12–15 once. Phase codes ride on the effect's `damage` field (0 active / 1 deflect / 2 break / 3 resonance), phase start in `pulse`. Constants: `EARTH_AEGIS`.
- **S4 Colossal Golem Awakening**: see §3B. Constants: `GOLEM_AWAKENING`.
- **Pebble**: follow offset `{x:-46,y:-38}`, scale 0.42. Jade Stone Toss every 4.5s ≤340px (7 dmg, Earth Mark +12% next-hit consumption 3.0s). Resonance on S3/Ultimate, 10s ICD, shield 10% MaxHP + 8 Energy.

### Vexa + Grimm (shadow pet) — newest, `3ee419b`
- Base: HP 98, speed 252 (**267 bonded** with Grimm's +6%), damage 15, range 205. Element violet/hex.
- **Hex** (core): `enemy.hexTimer`, 4s brand, **+15% damage taken** while burning (applied in `damageEnemy`).
- **Basic — Crescent Hex Bolt**: true travelling piercing bolts (`hexBolt` effect, speed 760); light 10+combo*2, heavy = twin pair 23. First landed hit +6 Energy. Applies Hex per enemy touched.
- **Passive Mirage Step**: `startDash` leaves a 1.0s decoy (10 dmg, r105, 1.0s slow).
- **S1 Shadow Blink** (CD 5s): teleports +230px facing; pass-through 8 dmg + Hex; decoy at start spot (1.4s, 16 dmg, r118, 1.5s slow), invuln 0.35s.
- **S2 Crescent Sweep** (CD 6s, 16 dmg): twin crescents launch lane-offset ±0.5 and curve home; cleave + Hex + **disrupts wind-ups to recover** + stagger (0.28/0.12 boss).
- **S3 Hall of Mirrors** (CD 10s): 3 decoys fan out (offsets −150/lane−1, +30/lane0, +170/lane+1), durations 2.4/2.85/3.3s staggered, 17 dmg, r132, 2.5s slow.
- **Ultimate Phantom Eclipse**: 1.1s cast, hitAt 0.55s. Empowers+detonates all decoys, then screen-wide: every enemy takes 26 + **18 if it was hexed** (Hex consumed), survivors stunned (1.2s/0.6s boss) + slowed 2s, shake 22.
- **Decoys** (`DecoyState` in `types.ts`, `state.decoys`): regular demons within 320px **taunt-chase the decoy** (bosses ignore); a demon's strike detonates it in its face; expiry detonates in place. Detonation = damage + Hex refresh + slow in radius.
- **Grimm**: Guile passive (+6% speed baked at `createGameState`, **+8% crit ×1.5 in `damageEnemy`** — the game's only crit system). **Shadow Pounce** every 4.0s: picks nearest *hexed* enemy in 340px else nearest; damage = 0.5×hero damage, 1.2s slow, Hex refreshed to 4.0s, pet blinks to victim. **Eclipse Howl** sync on S3/Ultimate (same `triggerResonance` path as Pebble, 10s ICD): +8 Energy, empowers live decoys ×1.3 damage (flag on decoy).
- Tuning constants: `VEXA_HEX`, `HEX_BOLT`, `VEXA_DECOYS`, `CRESCENT_SWEEP`, `PHANTOM_ECLIPSE`, `VEXA_SKILLS` in `config.ts`; pet numbers in `PET_CONFIGS.grimm` (`pets.ts`). Spec gave no balance numbers — these were chosen to fit the roster; adjust freely if the user plays it and asks.

## 5. Code map (where to touch what)

- `src/game/types.ts` — `CharacterId`, per-hero skill unions + `SkillId`, `SkillEffectKind`, `PlayerState` (per-skill `*Cd` fields — **add new ones here for a new hero**), `EnemyStateData` (`hexTimer`, `earthMark`, `threadTimer`...), `DecoyState`, `PetState`.
- `src/game/config.ts` — registries: `CHARACTERS`, `ATLASES`, `SKILL_DEFINITIONS`, `HERO_SKILL_IDS`, `BASIC_ATTACK_NAMES`, `SKILL_ATLASES`, `is*Skill` guards (there's one per hero incl. `isVexaSkill`), all tuning constants blocks.
- `src/game/pets.ts` — `PetId`, `PET_CONFIGS` (`pebble`, `grimm`). `assist.behavior: 'toss'|'pounce'`, `debuffTag: 'earth_mark'|'hex'`, passive may carry `bonusSpeedPct`/`critChance`.
- `src/game/simulation.ts` (~3700 lines, the engine):
  - `createGameState` — bonded-pet passives (HP%/speed%) and pet spawn.
  - `startSkill` is **generic** (sets `player.attack`, cooldown, returns). Per-skill specials fire **at `hitAt`** in the attack-resolution path (next to the `seismicCounter` branch) — that's where Blink/Sweep/Mirrors live. Don't put cast logic in `startSkill`.
  - `startDash` (Mirage Step hook), `basicHit` (per-hero dispatch at top), `damageEnemy` (Hex ×1.15, crit roll, Earth Mark ×1.12 consume — order matters), `hurtPlayer` (shield pool is generic: `aegisShield > 0` for any hero), `triggerResonance` (pet sync; Pebble branch vs Grimm branch), `updateSkills` (effect behaviours: `hexBolt`, `crescentSweep`, golem beats...), `updateDecoys`, `updateEnemies` (decoy taunt target selection), `updatePet` (toss vs pounce behaviours), `hudForState` (**explicit `skillCooldowns` list — must add new hero's skills**, ~line 215).
  - Every new `*Cd` field on PlayerState also needs decrementing in `updatePlayer` and entries in `skillCooldown(state, skill)` / `setSkillCooldown`.
- `src/game/renderer.ts` — draw order in `drawGame`: `drawSkillEffects → drawDecoys → drawPlayer → drawPet → drawEarthMarks → drawHexMarks`. `drawPet` is generic via `cfg.atlas.asset` + per-pet procedural fallback (Pebble stone / `drawGrimmFallback` cat). `drawVexaFallback` is Vexa's procedural portrait (also used for decoys and the select-screen preview). `drawCharacterPreview` needs a per-hero gradient/ellipse/fallback branch for new heroes. Effect sizes live in one long ternary chain in `drawSkillEffects`; procedural shapes in `drawSkillFallback`.
- `src/game/assets.ts` — loader sums `Object.values(ATLASES)` + `Object.values(PET_CONFIGS)`; new atlas records auto-load. Missing files settle silently → `usableImage` dimension check (must be exactly atlas size) falls back to procedural. Note: `vite preview` returns index.html (200) for missing resource paths, so 200 ≠ present; the dimension check is the real guard.
- `src/game/runtime.ts` — `GameAction = ... | SkillId` auto-includes new skills; keyboard dispatch is generic via `HERO_SKILL_IDS[char][slot]`. Ultimate-charging toast is a per-hero ternary — add a branch.
- `src/components/HUD.tsx` — per-hero ternaries: `ultimateFor`, `energyLabel`, `ultimateEffect`, `basicHint`, energy tooltip. Skill icons/cooldowns map generically via `HERO_SKILL_IDS`.
- `src/components/TouchControls.tsx` — per-hero action lists (`theoActions`, `vexaActions`, ...) + `visibleActions` ternary. **A missing branch here silently gives the new hero another hero's buttons.**
- `src/components/CharacterCard.tsx` — kicker text ternary. `MainMenu.tsx` and `MobileHUD.tsx` are generic over `CHARACTERS` — nothing needed.
- Tests: `src/game/{simulation,lumi,zeko,theo,vexa,kitsune}.test.ts` (`kitsune.test.ts` pins the Stage-5 filenames, 700 HP, homing wisps, punish dash, clone offset, and jumpable fan/spire hazards). `simulation.test.ts` pins `Object.keys(SKILL_ATLASES)` length to **22** (18 hero + 4 Theo VFX) — update if you add atlas-backed effects. Roster-list assertions in `lumi.test.ts`/`zeko.test.ts` enumerate hero ids — update when adding a hero. Follow `vexa.test.ts`/`theo.test.ts` helper patterns (`setup()`, `addEnemy()`, `step()`); pin `Math.random` when crits/jitter could flake a test.

## 6. Hard-won lessons (read before touching art or input)

1. **Attachments can silently fail.** Large user uploads have repeatedly exceeded workspace storage limits and *never landed*, while the chat claimed a path. Always `ls`/`find` to verify a claimed file exists before building on it. Ask for ≤2048px, <~3MB WebP/PNG re-uploads.
2. **Atlas building:** build from the sheet's **real alpha** with premultiplied resize (PIL: unpremultiply → resize → save WebP). Never RGB-flatten or brightness-key — that was the grey-matte bug (hidden grey background became opaque grey boxes). Zero alpha <8 and 3px cell borders; zero hidden RGB in fully transparent areas. QC by compositing sample frames over a loud backdrop (magenta/green) and viewing. Ship as `-v2` filenames to defeat cache. Feather baked floor strips (vertical fade + side taper) rather than cropping.
3. **Input wiring bug pattern (bit us on Theo):** sim-level tests passed while keyboard/touch/HUD defaulted the new hero to an old hero's skills. For any new hero/skill, test the mapping (runtime dispatch, `visibleActions`, HUD ternaries), not just `startSkill`.
4. **`startSkill` ≠ skill logic.** Specials resolve at `hitAt` (see §5). Tests must `step()` past `hitAt` before asserting effects.
5. **Preview restarts** can hit EADDRINUSE from orphaned Vite — kill by pid from `ss -ltnp`, restart with `--host 0.0.0.0 --port 4173 --strictPort`, then curl-verify the served bundle hash matches the fresh `dist`.
6. **Dirty `dist/` blocks merges.** Commit build output with the change; keep the tree clean before any PR merge (`gh pr merge <n> --merge` must be the last command in its chain).

## 7. Git / PR state

- Branch `arena/6cb02f10-snake-game`, PR open against `main`, latest code commit `1014c71`, pushed.
- Session rule: work **only** on this branch; commit + `git push origin arena/6cb02f10-snake-game`. Never switch/create branches.
- Standing user decisions: pets 100% automatic (no pet buttons ever); Boss HP = SB_B05 flat band **600/650/650/600/700** (don't change without asking); generated/supplied art atlases from real alpha only; Boss 5 art files do not exist yet (§3C).

## 8. Suggested first moves for the next agent

1. If the user asks about Boss 5 art → §3C: no `boss-5-*` files exist yet. Generate or receive the 4×4 Kitsune atlas + 1920×1080 shrine backdrop to the specs there, verify dimensions, then tests + build + preview verify + commit.
2. If the user re-uploaded Vexa/Theo art → do §3A/§3B (verify files exist first!), run tests + build, restart preview, commit.
3. If the user just wants to playtest Vexa → preview is the deliverable; ask about balance feel (numbers in §4 are all first guesses).
4. If a new hero/skill (or Boss 6 Arachnid) is requested → clone the relevant pattern end-to-end (types → config → pets if bonded → simulation → renderer → HUD/TouchControls/runtime ternaries → `vexa.test.ts`/`kitsune.test.ts`-style tests incl. input mapping), then full suite + build + preview verify.
