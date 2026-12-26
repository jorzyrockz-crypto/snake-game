# Shadow Breath — Agent Handover

Last updated: 2026-12-26 (Cebu). Branch: `arena/824f7e09-snake-game`, with `main` merged in (`ceb4371` = PR #14, `bf22802` = PR #15 Boss 5). Latest code commits: `1014c71`/`d064b6a` (Boss 5 + SB_B05) and `028c630` (Lumi skill anchors).
Tests: **187/187 passing** (simulation 101, vexa 32, theo 18, lumi 13, kitsune 13, zeko 10). Build: clean (`dist/assets/index-CrmR6ES0.js`). Live preview: `npm run dev` (Vite, port 5173) or `npm run preview -- --port 4173` (see §2, §7).

## 1. Where things stand

- **6 playable heroes:** Yuki, Ren, Zeko, Lumi, Theo (+Pebble pet), **Vexa (+Grimm pet, newest)** — Vexa now has her witch sheet, Grimm's familiar sheet and all four skill atlases in place.
- **5 bosses** across Story stages; Boss Story HP is the SB_B05 recalibrated flat band **600 / 650 / 650 / 600 / 700** (Stage-1 boss / Asura B02 / Dragon-Oni B03 / Demon God B04 / Kitsune B05). Don't change this without the user asking. Stage 6 remains the Overlord placeholder final.
- PRs #4–#15 are merged to `main`. **#14** (`ceb4371`, 11 commits / 62 files) = generated hero/pet VFX art, Lumi's kit rebuild, witch-clone decoys and the Lumi skill-anchor fix; **#15** (`bf22802`) = Boss 5 Kitsune mechanics + SB_B05 recalibration. All five boss sheets **and** backdrops are now in the repo — Boss 5 Kitsune's atlas + shrine backdrop landed 2026-12-26 (§3C2).
- `node_modules` is *not* installed in a fresh sandbox — run `npm install` in `shadow-breath/` first.
- Recent commits (newest first): `1014c71` SB_B05 recalibration · `d064b6a` Boss 5 Kitsune mechanics · `ceb4371` PR #14 merge · `028c630` Lumi skill anchors · `b6e996f` merge of `main` + dist rebuild · `3447d25` witch-clone decoys · `de97f6b` Lumi kit rebuild · `e94b72e` Theo golem v2 · `6e7982c` Crescent Hex Bolt · `39a9be1` Grimm pet VFX · `2fa13c9` Vexa S1–S4 spec · `ab3e57e` Vexa + Grimm atlases · `1ead07b` Victory animations · `0b0201e` hero-card check marks (PR #13).

## 2. How to run things

All game code lives in `shadow-breath/`. A fresh sandbox has no `node_modules` — run `npm install` in `shadow-breath/` first.

```bash
cd shadow-breath
npx vitest run          # full suite (186 tests, ~2s: simulation 101, vexa 32, theo 18, lumi 13, kitsune 12, zeko 10)
npm run build           # tsc + vite → dist/
npx tsc --noEmit --skipLibCheck   # typecheck only
```

- `dist/` is **tracked in git** — build churn (new hashed bundle, deleted old one) gets committed with feature commits. That's expected, don't fight it.
- Preview: use the `start_process` tool with `npm run dev` (port 5173, hot reload) — or `npm run preview -- --host 0.0.0.0 --port 4173 --strictPort` to serve the built `dist/`. Both bind `0.0.0.0` and set `allowedHosts: true` in `vite.config.ts`, so the sandbox preview host works. If a port is taken by an orphaned Vite, find the pid with `ss -ltnp | grep 5173`, kill it, restart — **never** `pkill -f vite` (it kills the wrapping shell and you lose the command's output). The preview URL is shown to the user automatically.

## 3. ⏳ Pending work (in priority order)

### A. ✅ Vexa + Grimm art swap — DONE (2026-12-26)
Both sheets finally landed (`/tmp/arena-coding-uploads/`, 2048² 8-bit RGBA, real alpha 0–255). Built with the §6 rules (no resize needed — the sources are already 2048²/cell 512; hidden RGB zeroed under alpha < 8, 3px cell seams cleaned, lossless WebP with `exact=True`, QC'd over magenta/green):
- `shadow-breath/public/resources/vexa-mirage-trickster-spritesheet.webp` — 2.30 MB, 2048², 4×4, rows idle/run/attack/special. Idle content height 448–450px vs the roster's 454–480 and baseline gap 18px vs 13–20, so she lands on the ground line with the others and needs no offset.
- `shadow-breath/public/resources/vexa-grimm-pet-atlas.webp` — 2.08 MB, 2048², 4×4, rows idle/follow/assist/sync.
- Per-row playback moved into `PET_CONFIGS[id].anim` (`pets.ts`, all optional, Pebble untouched): `idleFps/followFps/syncFps/syncFrames/syncAnimSec/assistStartFrame`. Grimm = idle 9fps, follow 11fps, Eclipse Howl plays gather→flare→ring once over the 0.9s sync window and holds the ring, pounce starts on the lunge frame so the slash reads as the impact. `drawPet` honours it.
- **Still procedural:** Vexa's skill/decoy VFX (no skill atlases supplied) and `drawVexaFallback`/`drawGrimmFallback` (load-failure paths, kept).
- `vexa.test.ts` now pins the shipped filenames/dimensions/row maps and Grimm's `anim` block.

### A2. ✅ Vexa skill atlases + spec pass — DONE (2026-12-26)
The user supplied four 2048² 4×4 skill sheets plus a full S1–S4 design spec. Both are in:
- Atlases built with the §6 pipeline → `vexa-shadow-blink-atlas.webp` (2.58 MB), `vexa-crescent-sweep-atlas.webp` (2.32 MB), `vexa-hall-of-mirrors-atlas.webp` (3.34 MB), `vexa-phantom-eclipse-atlas.webp` (3.76 MB). Registered as `VEXA_SKILL_ATLASES` (kinds: `shadowBlink`, `crescentSweep`, `hallOfMirrors`, `phantomEclipse`), spread into `SKILL_ATLASES` — the count is now **26**, and `AtlasSkillEffectKind` gained `VexaAtlasEffectKind`. Effects play the full 16-frame sheet in reading order over 0.8s / 0.85s / 1.0s / 1.2s respectively.
- Spec mechanics implemented: cooldowns **6 / 4.5 / 11**; **Hex stacks** (1–3, `hexStacks`, refresh on every application, zeroed when the brand lapses); **blind** (`blindTimer`, S1 decoy burst only, 40% miss for 2.5s, bosses immune); **S2 per-blade energy** (+2 each, `CRESCENT_SWEEP.energyPerBlade`); **S3 mirrors** taunt 2.5s and cascade at 0.22s steps; **Eclipse Howl** split by trigger — S3 detonates Hex inside its 150px ring and grants +20% crit damage for 5s (`player.critBonusTimer`), the ultimate grants +15% movement for 5s (`player.hexSpeedTimer`); **Phantom Eclipse** = 26 × (1 + 0.3 × stacks consumed), 2.0s stun (0.8 boss), the brand is cleared before the hit so stacks are the only multiplier.
- Balance note: the spec gave no numbers beyond cooldowns, so mirrors went 17→20 damage, blink decoy 1.4→1.5s, and the ult's flat +18 hex detonation was replaced by the per-stack formula. Tune freely if the user plays it.
- **Still procedural:** Crescent Hex Bolt, decoy hex mist, Howl ring, Grimm's pounce.
- `vexa.test.ts` grew to 23 tests (stacks cap/lapse, blind + boss immunity, per-blade energy, Howl detonation/crit surge, per-stack ult burst, speed surge).

### A3. ✅ Grimm pet-VFX sheet — DONE (2026-12-26)
The user supplied `grimm-skill-vfx-atlas` (2048², 4×4, real alpha) carrying four **four-frame sequences**, not a linear 16-frame animation, plus a row table. Built with the §6 pipeline (2.41 MB lossless) and wired as a **single shared asset** so it is downloaded once:
- `GRIMM_VFX_ATLAS` (`asset: 'grimmVfx'`, `pets`-style registration in `assets.ts`, loader total +1) + `GRIMM_VFX_FRAMES` windows: pounce `0–3` @15fps (claw hits frame 2), hex burst `4–7` @14fps, Eclipse Howl `8–11` @14fps, empowerment `12–15` @11fps.
- Renderer: `drawSkillEffects` resolves these kinds to the shared atlas via `isGrimmVfxKind` and plays `first + floor(local × fps)` clamped to `last` (holding the final frame) — the generic 16-frame linear path would have been wrong for this sheet.
- Simulation: Shadow Pounce spawns the pounce row on the victim plus a delayed `grimmHexBurst` (0.12s) for the starburst/runic mark; Eclipse Howl rings on Vexa and overlays `grimmEmpower` on every buffed decoy (or on Vexa when no decoys are up).
- Timing note: the spec's "+8 Energy/crit buff on howl frame 9" still resolves instantly at the sync trigger rather than 0.14s later — delaying it would desync the buff from the S3 cast window.
- `vexa.test.ts` is now 26 tests (window registration, pounce+mark anchoring, howl ring + overlay count).

### A4. ✅ Crescent Hex Bolt sheet + projectile retune — DONE (2026-12-26)
Supplied basic-attack sheet (2048², 4×4, real alpha) with a row table, built with the §6 pipeline → `vexa-crescent-hex-bolt-atlas.webp` (1.67 MB, the smallest sheet so far because most cells are thin VFX). Wired like Grimm's sheet: one shared asset (`VEXA_BOLT_ATLAS`, loader count +1), windowed per effect through `VEXA_BOLT_FRAMES`:
- `hexBoltCast` 0-3 @17fps at the staff tip on release; `hexBolt` 4-7 **progress-driven** (the crescent opens as the bolt travels, holding frame 7 as the tail); `hexBoltHit` 8-11 @14fps anchored on the struck demon; `hexBoltFade` 12-15 @14fps when the bolt expires untouched.
- `VfxWindow` gained an optional `progress` flag, shared by both sheet windows.
- Projectile retuned to the supplied numbers: **speed 760 → 560**, **range 350px** (`duration = range/speed = 0.625`), **pierce 2** (was unbounded — `effect.hits.length >= HEX_BOLT.pierce` stops collecting), **+4 Energy per landed hit** (was a flat +6 on the first hit only).
- Balance guard requested by the user is now a test: `VEXA_HEX.maxStacks === 3` → S4 ceiling **1.9×**, and a second eclipse immediately after the first finds no stacks (base 26 only), so a burst can never be double-dipped.
- Mirrors stay at **20 per pane (60 total)** — the user's fallback if elites start deleting themselves is 18 (54); decoy taunt stays 1.5s. Both are one-line edits in `VEXA_DECOYS`.
- Note: the two `.md` files the user's helper script looks for (`shadow-breath-demon-hunter-technical-handoff.md`, `shadow_breath_heroes_roster.md`) are **not in this repo** — balance numbers live in `config.ts` + this file instead.

### B. ✅ Theo S4 atlas v2 swap — DONE (2026-12-26)
The real v2 golem sheet finally landed (`Gemini_Generated_Image_0b7506370e44513a skill 4.webp`, 2048² RGBA). Built → `public/resources/theo-golem-awakening-atlas-v2.webp` (3.51 MB) and `SKILL_ATLASES.golemAwakening.file` now points at it; v1 stays on disk unreferenced, matching the other Theo v1/v2 pairs.
- Pipeline difference from the other sheets: this art deliberately overruns its cells (beams, dust and lightning all cross cell borders), so beyond the usual hidden-RGB zeroing and 3px seams, every cell got a **36px smoothstep edge feather**. That is the §6 "feather baked floor strips" technique applied per cell — it kills the hard rectangles in frames 8/9/11/12 without cropping the impact art.
- Measured baseline: rock bases sit at ~96% of the cell, and the effect draws 75px above the lane, so the atlas anchor went **0.76 → 0.835** (`renderer.ts`, golemAwakening) to drop the caldera onto the ground instead of ~45px under it. Re-measure if the art is ever replaced.
- Timing untouched (15fps, 16 frames, invuln 0–3, frame-7 hit, frame-8 cataclysm, frame-11 quake tick, 12–15 tail) — the new sheet's rows line up with it exactly.
- `theo.test.ts` now pins the v2 filename + atlas shape.

### B2. ✅ Pebble pet-VFX sheet — DONE (2026-12-26)
The supplied Pebble sheet (`Gemini_Generated_Image_2072e9f37ab0c8e2 pebble pet skill.webp`, 2048² RGBA, 67% transparent) is built to `public/resources/pebble-skill-vfx-atlas.webp` (**2.84 MB**, hiddenRGB 0, 16px per-cell feather, 3px seams) and wired as one shared asset `PEBBLE_VFX_ATLAS` (`asset: 'pebbleVfx'`, loader total +3).
- Like Grimm's and the crescent bolt's, it is a **windowed multi-sequence** sheet, so `VFX_FRAMES`-style windows drive it: cast `0–1` @15fps, stone `2–3` @16fps **looped** (new optional `VfxWindow.loop`), earthMark `4–7` @14fps, resonance `8–11` @14fps, shield `12–15` @11fps.
- Simulation emits `pebbleStoneCast` at Pebble on the toss, `pebbleStone` (now atlas-drawn, no longer the Theo path) in flight, `pebbleEarthMark` over the struck demon on connect, and `pebbleResonance` + `pebbleShield` on Theo when the S3/ultimate sync fires. Sizes 130/110/150/260/175; jade `drawSkillFallback` covers a failed atlas load.
- Values, cooldowns and the Earth Mark / micro-shield numbers are **unchanged** — this was an art pass only.
- `theo.test.ts` gained 3 checks (atlas filename/shape + windows, cast→mark on the toss, resonance + shield on sync); suite is **174/174**.

### D. ✅ Lumi's complete kit + five supplied VFX sheets — DONE (2026-12-26)
The user delivered Lumi's calibrated kit table plus five 2048² 4×4 sheets (Spirit Arrow, Spirit Bloom Barrage, Spirit Lattice, Faerie Ward, Celestial Soul Weaver). All five are built and wired; the whole kit was retuned to the spec's numbers.
- **Astral Pierce is gone.** Lumi's three actives are now **Spirit Bloom Barrage** (`U`/1, 5.5s), **Spirit Lattice** (`I`/2, 8.5s) and **Faerie Ward** (`O`/3, 11s); `spiritLatticeCd`/`wardTimer` replaced `astralPierceCd`/`starlightTimer`, and the old `astral-pierce`, `trident-shot`, `spirit-arrow`(v1) and `-v2` Bloom/Ward/Weaver sheets were deleted from `public/resources` **and** `dist/resources`.
- **Spirit Thread is now a 4-stack debuff**: 5s (refreshed per stack), each stack -5% movement (max 20%), and no damage amplification at all (`SPIRIT_THREAD.damageTakenMultiplier` was removed — do not re-add it without re-tuning). Damage now lives in the detonations: Lattice shatter +6/stack, Weaver sunburst +25%/stack capped at four (2.0×).
- **Frame beats (all driven from `config.ts`):** Bloom ticks on frames 2/4/5 for 9, blooms (25% slow 2s, +2 threads) on 6, detonates on 8 for 18 → 45 single-target; Lattice binds on 3 (12 + 1.6s root + 1 thread), shatters on 9 (22 + 6/stack) → 58 at four; Ward shields/heals on 2, bursts on 9 (16 + 140px knockback) and tracks Lumi while it holds; Weaver rains 12 × 4 on frames 4–7, sunbursts on 8 (42 × multiplier) and stuns 2.0s (0.8 bosses) with i-frames through frame 9.
- **Renderer:** the Spirit Arrow sheet is a shared atlas with four windows (`LUMI_ARROW_VFX_FRAMES`: cast 0–3 @16, flight 4–7 @14 looped, impact 8–11, fade 12–15; `LUMI_ARROW_VFX_ATLAS`, loader total +4). The four skill sheets ride `LUMI_SKILL_ATLASES` and play 16 frames at their own fps (14/12/12/12), except Faerie Ward which is phase-driven so the dome can hold for 3.5s (rune → form → loop 4–7 @10 → crack/burst 8–10 → fade 11–15). Sizes 190/150/180/140/330/300/340/620; anchors 0.705/0.705/0.72/0.857 (see §3F — the original 0.88–0.90 left the art floating).
- Sheet build note: these source sheets bake a 2–20% halo across whole cells, which would read as a translucent rectangle behind each effect. The pipeline now lifts that floor (`alpha = (alpha - 0.06) / 0.94`) before the usual hidden-RGB zeroing, 24px per-cell feather and 3px seams — reuse it for the next glowing sheet.
- `lumi.test.ts` was rewritten for the new kit (13 checks) and `simulation.test.ts` pins `SKILL_ATLASES` at 24 entries. Suite **174/174**.

### E. ✅ Vexa decoys render as witch clones — DONE (2026-12-26)
The user reported skill 1 (Shadow Blink) and skill 3 (Hall of Mirrors) "issues" with screenshots of the purple procedural stand-in: `drawDecoys` was calling `drawVexaFallback`, so every decoy showed the placeholder wizard instead of Vexa.
- `drawDecoys(ctx, state, assets)` now draws the **idle row of `ATLASES.vexa`** at `HERO_RENDER_SIZE`, mirrored by `decoy.facing`, with a per-decoy frame offset, a slow bob, a violet radial aura behind the body and a `shadowBlur` glow (brighter when Grimm's Eclipse Howl empowers it). The ground pool + taunt ring stayed. `drawVexaFallback` is now the load-failure path only.
- Pass `assets` through if you add more call sites — the clone needs the sheet.
- Lumi needed **no change**: the build already ships the updated kit sheets (`lumi-spirit-arrow-atlas-v2`, `-bloom-barrage-atlas-v3`, `lumi-spirit-lattice-atlas`, `-faerie-ward-atlas-v3`, `-celestial-soul-weaver-atlas-v3`); the older `4f1a0e…` set is not referenced anywhere in `dist`.

### F. ✅ Lumi's skill art sits on the ground — DONE (2026-12-26)
The user asked whether Lumi's skills sit too high. They did: her four sheets bake 6–10% empty padding under their ground rune/dome/ring, and the renderer anchored them by the *cell* bottom (`-size*0.88`/`0.9`, with the shared 75px lift), so the visible art landed **55–75px above the lane line** — the ward's floor rune sat at her chest and the lattice hung in the air. The roster's grounded skills sit at about −15px (frost crescent −13, crescent sweep −13, golem caldera −16), measured as *alpha bottom vs `groundY`*.
- Re-anchored to `spiritBloomBarrage -0.705`, `spiritLattice -0.705`, `faerieWard -0.72`, `celestialSoulWeaver -0.857`, which puts each sheet's median alpha bottom at −15px (ranges −50..+1 across the 16 frames, i.e. the same per-frame wobble the other heroes have).
- QC board (PIL composite of the real cells at their true draw rects, lane line + hero sprite): `shadow-breath/docs/lumi-skill-anchor-check.png`.
- Method to reuse for the next sheet: per-frame alpha bottom (`alpha > 12`) ÷ 512, take the median, then solve `atlasY = 60 - frac*size` (= −15px target with the renderer's 75px lift). Never trust the cell bottom for generated VFX sheets.
- Suite still **174/174**; `tsc` and `npm run build` clean.

### C2. ✅ Boss 5 Kitsune art + shrine backdrop — DONE (2026-12-26)
The two files that kept failing to upload finally landed (`/tmp/arena-coding-uploads/`, both verified with `ls`/PIL before building):
- **`boss-5-kitsune-atlas.webp`** — 3.68 MB, 2048², 4×4, cell 512, **real alpha** (49.8% fully transparent, 28.5% opaque), rows idle / glide-dash / thrust / cast. The feared "black-background sheet needing flood-fill" turned out **not** to apply: the supplied WebP already carried genuine alpha, so no matte removal was needed — only the §6 cleanup (zero hidden RGB under alpha < 8 → 2,455,205 px fixed, 3px cell seams → 24,657 px of neighbour bleed removed) and a haze check (1 low-alpha pixel in all 16 cell corners, i.e. clean). Saved lossless WebP `exact=True`.
- **`boss-5-kitsune-shrine-backdrop.webp`** — 477 KB, 1920×1080 (matches `BACKGROUNDS.kitsuneShrine`), Lanczos downscale of the supplied 2688×1512 (same 1.778 aspect, nothing cropped).
- **Render seat:** the sheet keeps ~6% empty padding under her feet (alpha bottom 0.930–0.950 of the cell vs 0.963–0.975 for bosses 1–4), so the generic `-size` seat left her hovering ~17px. `drawEnemy` now uses `-size * 0.955` for `bossId === 'kitsune'`. `KITSUNE_BOSS_SIZE` went **345 → 380** (her art fills 430/512 of a cell, so 380 renders ~319px tall — the samurai's 320 — instead of 290). Render size only; hitboxes come from the enemy config. `kitsune.test.ts` pins 380.
- QC board (all 16 frames over magenta **and** green): `shadow-breath/docs/boss-5-kitsune-atlas-qc.png`. No rectangles, no grey/black matte, tail flames and fox-fire kept their soft edges.
- Suite still **186/186**; `tsc` + `npm run build` clean (`index-VlJteFMw.js`); preview (`:4173`) serves the fresh bundle plus both sheets at the right byte sizes.
- Kitsune kit summary (SB_B05 recalibrated): fastest boss (speed 88, evasive flank-blink when crowded, **punish dash** whenever the player is caught mid-attack, 700 HP). Soul wisps are REAL homing hazards (hover 0.5s, then steer with turn-rate limit — `speed`/`turn`/`vx`/`vlane` on BossHazard, updated in `updateBossHazards`); Requiem edge spirits stay static chains. Clones converge at `KITSUNE_CLONE_OFFSET`=135. P1: Spirit-Mist Dash (glide-through + far-flank reappear), Five-Fold Phantom Thrust (crescent + 5-blade fan, jumpable), Fox-Fire Spire (2 staggered jumpable pillars). P2 (<50%, banner 'Nine-Tailed Mirage'): Mirage Clone Ambush (2 clone slashes, real strikes last w/ crimson burst), Soul-Wisp Barrage (6 wisps, 3 staggered pairs, homing), Ult Moonlit Kitsune Requiem at ≤25% HP once (edge spirit surges + center pillar + ring). Constants: `KITSUNE_BOSS_SKILLS` in config.ts; logic mirrors DemonGod patterns in simulation.ts; tests in `kitsune.test.ts`.
- **Skill VFX pass (2026-12-26, on top of the sprite/backdrop):** the spec's six sheets were generated from its prompts and wired to the attacks. `KITSUNE_BOSS_ATLASES` (config.ts) keys them by `KitsuneBossAttackKind`: `boss-5-kitsune-spirit-mist-atlas` (1.30 MB), `-phantom-thrust-` (1.37), `-fox-fire-spire-` (1.25), `-mirage-clone-` (1.74), `-soul-wisp-` (1.02), `-requiem-` (2.61). The generator bled them onto pure black, so the build converts **luminance → alpha** (floor 6, gamma 0.85, colours straightened = additive look without `globalCompositeOperation`) and resizes premultiplied; lossy WebP **q88 with alpha_quality 100** (lossless was 2.7–6.7 MB per sheet, 24 MB total — q88 lands them at 1.0–2.6 MB, in line with bosses 1–4, MAE 1.8–4.9).
- **Frame mapping:** each sheet is authored 1–3 telegraph / 4–12 active / 13–16 dissipation, so `drawKitsuneAttackAtlasEffects` maps the wind-up onto frames 0–2 and the active window onto 3–15 (robust to each skill's different windup). Anchors come from measured alpha bottom/centre per sheet: mist 0.82 @520, thrust 0.80 @540, spire **0.962** @560 (ground-anchored), mirage 0.66 @560 (chest-height X), wisp 0.80 @480, requiem **0.984** @980 screen-centre.
- Retired the procedural bits the sheets now cover (mist ellipse wake, orbiting wisp orbs); the two ambush clone silhouettes stay procedural because they are her sprite, not a VFX sheet. `kitsune.test.ts` pins the six atlas contracts (13 tests). QC board: `shadow-breath/docs/boss-5-kitsune-vfx-qc.png` (every sheet's 16 frames over alternating magenta/green).
- Lumi merge note: PR #14's phased Spirit Bloom (14fps frames 2/4/5 ticks, frame 6 bloom, frame 8 detonation) is retained, with the SB_B05 lane-pressure widening applied to every phase (`hypot(dx, laneDiff*62) < 175`, renderer size 350).

### C3. Nothing else is half-done (Vexa hero, pet and skill art are all in; §3A/§3A2 closed).
Theo S1/S2/S3 are fully redesigned and shipped with `-v2` atlases. Boss 5 mechanics are shipped; only its art (§3C2) is pending. If the user asks for the next hero/skill, follow the Vexa pattern in §5–6.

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
- `src/game/renderer.ts` — Kitsune's skill VFX ride `drawKitsuneAttackAtlasEffects` (six sheets, per-skill size/anchor); boss sprites seat on the lane with `-size` except Kitsune (`-size * 0.955`, her sheet pads under the feet — see §3C2). Draw order in `drawGame`: `drawSkillEffects → drawDecoys → drawPlayer → drawPet → drawEarthMarks → drawHexMarks`. `drawPet` is generic via `cfg.atlas.asset` + per-pet procedural fallback (Pebble stone / `drawGrimmFallback` cat). `drawVexaFallback` is Vexa's procedural portrait (also used for decoys and the select-screen preview). `drawCharacterPreview` needs a per-hero gradient/ellipse/fallback branch for new heroes. Effect sizes live in one long ternary chain in `drawSkillEffects`; procedural shapes in `drawSkillFallback`.
- `src/game/assets.ts` — loader sums `Object.values(ATLASES)` + `Object.values(PET_CONFIGS)`; new atlas records auto-load. Missing files settle silently → `usableImage` dimension check (must be exactly atlas size) falls back to procedural. Note: `vite preview` returns index.html (200) for missing resource paths, so 200 ≠ present; the dimension check is the real guard.
- `src/game/runtime.ts` — `GameAction = ... | SkillId` auto-includes new skills; keyboard dispatch is generic via `HERO_SKILL_IDS[char][slot]`. Ultimate-charging toast is a per-hero ternary — add a branch.
- `src/components/HUD.tsx` — per-hero ternaries: `ultimateFor`, `energyLabel`, `ultimateEffect`, `basicHint`, energy tooltip. Skill icons/cooldowns map generically via `HERO_SKILL_IDS`.
- `src/components/TouchControls.tsx` — per-hero action lists (`theoActions`, `vexaActions`, ...) + `visibleActions` ternary. **A missing branch here silently gives the new hero another hero's buttons.**
- `src/components/CharacterCard.tsx` — kicker text ternary. `MainMenu.tsx` and `MobileHUD.tsx` are generic over `CHARACTERS` — nothing needed.
- Tests: `src/game/{simulation,lumi,zeko,theo,vexa,kitsune}.test.ts` (`kitsune.test.ts` pins the Stage-5 filenames, 700 HP, homing wisps, punish dash, clone offset, and jumpable fan/spire hazards). `simulation.test.ts` pins `Object.keys(SKILL_ATLASES)` length to **24** — update if you add atlas-backed effects. Roster-list assertions in `lumi.test.ts`/`zeko.test.ts` enumerate hero ids — update when adding a hero. Follow `vexa.test.ts`/`theo.test.ts`/`kitsune.test.ts` helper patterns (`setup()`, `addEnemy()`, `step()`); pin `Math.random` when crits/jitter could flake a test.

## 6. Hard-won lessons (read before touching art or input)

1. **Attachments can silently fail.** Large user uploads have repeatedly exceeded workspace storage limits and *never landed*, while the chat claimed a path. Always `ls`/`find` to verify a claimed file exists before building on it. Ask for ≤2048px, <~3MB WebP/PNG re-uploads.
2. **Atlas building:** build from the sheet's **real alpha** with premultiplied resize (PIL: unpremultiply → resize → save WebP). Never RGB-flatten or brightness-key — that was the grey-matte bug (hidden grey background became opaque grey boxes). Zero alpha <8 and 3px cell borders; zero hidden RGB in fully transparent areas. QC by compositing sample frames over a loud backdrop (magenta/green) and viewing. Ship as `-v2` filenames to defeat cache. Feather baked floor strips (vertical fade + side taper) rather than cropping.
3. **Input wiring bug pattern (bit us on Theo):** sim-level tests passed while keyboard/touch/HUD defaulted the new hero to an old hero's skills. For any new hero/skill, test the mapping (runtime dispatch, `visibleActions`, HUD ternaries), not just `startSkill`.
4. **`startSkill` ≠ skill logic.** Specials resolve at `hitAt` (see §5). Tests must `step()` past `hitAt` before asserting effects.
5. **Preview restarts** can hit EADDRINUSE from orphaned Vite — kill by pid from `ss -ltnp`, restart with `--host 0.0.0.0 --port 4173 --strictPort`, then curl-verify the served bundle hash matches the fresh `dist`.
6. **Dirty `dist/` blocks merges.** Commit build output with the change; keep the tree clean before any PR merge (`gh pr merge <n> --merge` must be the last command in its chain).

## 7. Git / PR state

- **PRs #14 and #15 are merged.** This branch's 11 commits went into `main` as `ceb4371` (PR #14); `main` then took PR #15 (`bf22802`, Boss 5 Kitsune + SB_B05) while this branch only carried a handover refresh. Merge `main` into the branch before pushing anything new (done here, in the merge that resolved this section).
- Committed `dist/` guarantees a conflict whenever `main` moves: resolve by taking `main`'s `dist/index.html`, `git add`, then re-run `npm run build` so the bundle carries both sides, and commit the merge with `git add -A` (see `b6e996f`, `f883478`).
- Session rule: work **only** on the current branch; never switch/create branches. PRs #4–#15 are merged and can be ignored.
- Standing user decisions: pets 100% automatic (no pet buttons ever); Boss HP = SB_B05 flat band **600/650/650/600/700** (don't change without asking); generated/supplied art atlases from real alpha only; all five boss sheets + backdrops are in the repo (Boss 5 added 2026-12-26, §3C2); **never retune balance numbers unless the user supplies a new table** (Lumi's kit was checked against her sheet and is mid/low-pack — see §3D/§3F).

## 8. Suggested first moves for the next agent

1. Boss 5 art is **done** (§3C2) — Stage 5 is fully dressed. Nothing art-side is pending; the next likely ask is playing Stage 5 (Kitsune kit tuning) or Boss 6 / the remaining Stage 6 forest art.
2. If the user just wants to playtest Vexa → preview is the deliverable; ask about balance feel (spec numbers in §3A2 are tuned, not gospel).
3. If a new hero/skill (or Boss 6 Arachnid) is requested → clone the relevant pattern end-to-end (types → config → pets if bonded → simulation → renderer → HUD/TouchControls/runtime ternaries → `vexa.test.ts`/`kitsune.test.ts`-style tests incl. input mapping), then full suite + build + preview verify.
