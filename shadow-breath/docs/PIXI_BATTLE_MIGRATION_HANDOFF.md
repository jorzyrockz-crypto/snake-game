# PixiJS Battle Migration — Next Agent Handoff

## Current State (as of commit `1cc6033` on `main`)

**Phases 1 & 2 are shipped and live on `origin/main`:**
- **Settings Toggle:** `battleRenderer: 'auto' | 'pixi' | 'canvas'` added as an independent dial in `src/game/graphicsSettings.ts` and exposed in `src/components/GraphicsSettingsPanel.tsx` (**Settings → Graphics → Battle Renderer**). Defaults to `'auto'` (Canvas 2D).
- **Crisp Hero Override on Low:** `src/game/runtime.ts` (`lowPhoneCap`) no longer forces `heroSpriteQuality` down to `'balanced'` when the player explicitly selects **Crisp**.
- **Canvas 2D Low-VFX Gate:** `src/game/renderer.ts` (`drawEnemy`) skips per-enemy elite `fillText` micro-tags when `richEffectsEnabled` is `false` while keeping the ground aura ring.
- **Shared Renderer Module:** `src/game/pixiRenderer.ts` (`PixiBattleRenderer`, lazy chunk `pixiRenderer-*.js`, **4.52 kB gzipped**).
  - Fixed depth-ordered pooled layers: `backdropLayer → groundG → shadowG → actorLayer (Y-sorted) → vfxLayer (bursts + fxG) → textLayer (64 pooled Text nodes)`.
  - Dynamic lazy atlas loading + per-cell `Rectangle` sub-texture caching.
  - Supports all 10 heroes (`ATLASES`), enemies/minions/bosses (incl. Kurokage Phase 3), Story Companion ally (`state.ally`), pets (`PET_CONFIGS`), boss ground hazards, minion VFX bursts, particles, HP bars, and pooled damage numbers.
  - Automatic GPU texture eviction on stage transition (`checkStageTransition`).
  - Automatic WebGL context-lost fallback back to Canvas 2D (`onContextLost`).
- **Benchmark Baseline (Ren, Stage 1, `preset=low`, `foes=16`, `960×540`):**
  - **PixiJS:** `fps=60 avgMs=16.68 p95Ms=17.40 p99Ms=17.90 long25=0 long50=0` (`122.0s`, 107 particles)
  - **Canvas 2D:** `fps=59 avgMs=16.91 p95Ms=17.00 p99Ms=17.40 long25=5 long50=3` (`35.3s`, 57 particles)

---

## Remaining Work (Phase 3 & Phase 4)

Work inside `E:\snake-game\shadow-breath`. **Do NOT remove Canvas 2D fallback.**

### Wave A — Heroes, Cast Sheets & Passives
1. **Skill-cast / state / 16f Ultimate sheets:**
   - Currently `PixiBattleRenderer` only renders each hero's base `ATLASES[state.char]` sheet (`idle / run / attack / special`).
   - Add support in `src/game/pixiRenderer.ts` for `STATE_ATLASES` (jump/hurt/death), dedicated cast sheets (`astaUltCast`, `gwynUltCast`, `yukiSkillPoses`, etc.), and 16-frame Ult sequences. Reference `drawPlayer` in `src/game/renderer.ts`.
2. **Hero passive world visuals:**
   - Gwyn's **Shadow Soldiers** (`state.gwynSoldiers` / `gwynPassive.ts`)
   - Asta's **Clover Motes** (`astaPassive.ts`)
   - Hana's **Blossom Ward Petals** (`hanaPassive.ts`)
   - Enemy status marks/auras (Frostbite, Ignite, Hex, Static, Poison/Weaken).
3. **Single-portrait Stage Pets (`1×1`):**
   - In `pixiRenderer.ts`, handle `cfg.atlas.grid.cols === 1 && cfg.atlas.grid.rows === 1` (`1024×1024` / `512×512` mobile) so all 7 stage pets render cleanly (matching the fix already applied to `drawPet` in `src/game/renderer.ts`).

### Wave B — Bosses, Minions & Real VFX Sheets
1. **Boss attack-atlas flourishes & intros:**
   - Port per-boss attack VFX & telegraph sheets from `drawBossAttackAtlasEffects`, `drawBossGroundTelegraphs`, and `drawKurokageAttackEffects` in `src/game/renderer.ts`.
2. **Real skill VFX & projectile sheets:**
   - Replace the simplified `fxG.circle(...)` effect shapes in `pixiRenderer.ts` with pooled `Sprite` instances using each hero's actual VFX atlas (`blendMode: 'add'` / `'screen'`).
3. **Particle pooling:**
   - Replace `fxG.circle(...)` particle loop with a small pre-allocated `Sprite` pool using a single soft-circle `Texture` to eliminate `Graphics` geometry rebuilds in heavy waves.

### Wave C — Juice & Visual Polish
- Hitstop / white hit-flash tint, camera shake (`state.shake`), subtle zoom on Ult/boss kill, parallax backdrop offset, and elite micro-tags (`combatVfx !== 'low'`).
- Check `paused` & `over` (death animation) states in `src/game/runtime.ts` so Pixi renders them seamlessly too (currently only the active loop calls `this.pixiRenderer.render`).

### Phase 4 — Mobile QA & Default Switchover
1. Verify on a real phone (**Show FPS** on, **Battle Renderer → PixiJS**, **Hero Sprite Quality → Crisp**):
   - Stage 1 (Ren/Yuki) + Chapter 5 (Kitsune) + Kurokage Phase 3.
   - Target: **`long25 = 0`, `long50 = 0`**, crisp hero outlines, zero flicker, bounded memory across stage transitions.
2. Once visual parity passes, flip `battleRenderer: 'auto'` in `src/game/runtime.ts` to prefer PixiJS on capable devices (keeping `Canvas 2D` as manual option + automatic WebGL fallback).
3. Remove duplicate rendering code in `src/components/PixiBattlePrototype.tsx` (or point it directly at `PixiBattleRenderer`).

---

## Key Rules (MANDATORY — from `AGENTS.md`)
1. Always work inside `shadow-breath/`.
2. Pull/fetch latest `origin/main` **before** building/pushing.
3. Always build with **`npm.cmd run build`** (never bare `vite build`) so `prebuild` regenerates `public/sw-manifest.json` + `src/game/generatedUpdates.ts`.
4. Commit `dist/` together with `src/`, `public/sw-manifest.json`, and `src/game/generatedUpdates.ts`.
5. Run relevant tests before pushing: `npx.cmd vitest run src/game/graphicsSettings.test.ts src/game/__tests__/petSystem.test.ts`.
6. **Git path on this machine:** `C:\Users\ASITSD\AppData\Local\GitHubDesktop\app-4.0.1\resources\app\git\cmd\git.exe`.
7. Leave `.gemini/` and `shadow-breath/.agents/` untracked.

---

## Phase 3 Status — 2027-01-02 (arena session, PR pending)

**Wave A — done.** `PixiBattleRenderer` now mirrors `drawPlayer` precedence:
state sheets via the shared `pickHeroState`/`heroPoseOverride` (jump/knock/low-HP/
death, incl. `overT` death row), Gwyn/Asta action-jump row, body scale, Lumi hover +
lane-hop arc, inv-flicker, Zeko Stormbell tumble; cast sheets — Asta `astaUltCast`
(16f + lift) & `astaSkills`, Gwyn `gwynUltCast` (16f + lift) & `gwynSkills`, Yuki
`yukiSkillPoses` (+ legacy base rows 4/5, ult 1.35× fallback), Jorux skill-pose sheet
(basic poses, cast rows, Sky Dragon ult arc via `joruxUltPose`). Passives: Shadow
Soldiers + pale-domain ring, Hana petals, Asta clover motes, Spirit Flower + Hex
bursts. Enemy Frostbite/Ignite marks (shared frame mappers). 1×1 portrait pets fixed;
**all actor cell scaling now derives from the actual frame texture**, so 1024² mobile
siblings scale correctly. Ally gained state-sheet poses, ring, and nameplate.

**Wave B — done (with approximations).** Boss attack-atlas flourishes: Samurai
placements ported 1:1; other families use a generic strike placement (see below).
Skill VFX: pooled sprites (28) — Gwyn/Asta/pet-shot branches ported 1:1, generic
`SKILL_ATLASES` path with the Canvas size/anchor table, Grimm/Pebble/Lumi-arrow
prefix sheets, Stormbell pack splash. Particles: 256 pre-allocated soft-circle
sprites (Graphics circles only on overflow).

**Wave C — done.** Camera shake (`state.shake × shakeIntensity`), backdrop parallax
(0.35×, overscaled cover), elite micro-tags (glow-gated, like Canvas), Yuki frost
ward / Zeko momentum / Theo brace / melee swoosh. `runtime.ts`: Pixi now also paints
the **paused** and **run-over** frames (with `overT` for the death row), and a
renderer switch mid-pause/mid-death forces a repaint.

**Remaining approximations (next parity round):**
- Boss families beyond Samurai (Asura, Dragon-Oni, Demon God, Kitsune, Arachnid,
  Kurokage bespoke placements + `drawKurokageAttackEffects`) use the generic
  strike placement; per-kind choreography/telegraph shapes are not ported yet.
- Jorux bespoke skill-effect kinds (`drawJoruxSkillEffect`) fall back to glow discs.
- Hana/Theo sheets use generic full-sheet progress (Canvas phase windows unported).
- Minion/Kurokage projectile sheets still draw as orbs; Frost-shatter/Ignite-finisher
  one-shot bursts, Vexa decoys, boss intro/death cinematics not in Pixi yet.
- `PixiBattlePrototype` still carries its own duplicate draws (Phase 4.3 deferred
  until after device parity QA — its foes/preset harness needs rework to share).

**Phase 4 — NOT done (needs real devices).** `battleRenderer: 'auto'` still means
Canvas. Before flipping: Pad 1 + Camon 20 Pro, Show FPS on, Pixi + Crisp hero —
Stage 1 (Ren/Yuki), Ch.5 Kitsune, Kurokage P3; target `long25 = 0, long50 = 0`,
bounded VRAM across stage transitions, no governor flicker, pause/death screens
correct. Note the baseline above (60 fps both) is desktop-class hardware; the
corrected tablet A/B (Pad 1, Low, 16 foes overload) is: Canvas 21–28 fps vs
**Pixi WebGL 36 fps, p95 64.8 ms, long50 74**. Lazy `pixiRenderer` chunk is now
~12 kB gz (Phase 3 parity code). Handoff test pair passes; 19 pre-existing balance
spec failures on `main` are unchanged by this work (verified by stash comparison).

**Postscript — Pixi backing-resolution fix (2027-01-02):** Phase 1–2 sized the Pixi
backing as a fixed 960×540 × scale, so on shells wider than 960 CSS px (desktop,
tablet, fullscreen phone) the browser upscaled a small backing → visibly chunky/
pixelated vs Canvas. `runtime.ts:pixiTargetResolution()` now derives Pixi
resolution from the same backing math as `syncCanvasResolution` (CSS width ×
DPR cap × renderScale, clamped by maxW/maxH, min backing, and the profile pixel
budget / crisp-hero budget) at create time and in the active/paused/over paints.

**Postscript 2 — skill seam lines + living background (2027-01-02):** (1) Sliced
sub-textures are now inset by ~1–2 texels in `requestFrames` — GPU linear filtering
sampled neighbouring cells across frame edges, drawing 1px seam lines around some
skill sprites. (2) Generic skill path now plays the Canvas window/phase mapping
(`genericEffectFrame`: Grimm/Pebble/Lumi-arrow/Vexa-bolt windows, Earth Aegis phases,
Seismic Counter, Faerie Ward phases, 16f fps sheets) instead of full-sheet progress.
(3) Background: cover math now mirrors Canvas (parallax-width minimum + shake bleed —
the flat 1.08× cover could tear at camera extremes), crop anchored at 0.86, bg shade
gradient added, and ambient backdrop particles render in Pixi (pooled soft-circle
sprites fed from `BossBackdropParticles.poolForRender`, passed via
`render(..., backdropParticles)`; per-kind shapes are approximated by tinted circles,
stage tint overlays are not reproduced). Also re-applied the Wave C paused-frame Pixi
paint in `runtime.ts` (lost to a parallel-edit race in the first Phase 3 commit;
the over-frame paint had survived).

### Postscript 3 — Canvas/Pixi parity audit (2027-01-02)

Full `drawGame` audit pass against `pixiRenderer.ts` (1931 -> ~3434 lines). Implemented:

- **Enemy poses ported 1:1** from Canvas `drawEnemy`: base run/idle cycle (freeze frame 0), windup
  progress frames, minion hit-stagger row, recover rows, and the bespoke per-lord attack-row
  choreography (Asura, Dragon-Oni, Demon God, Kitsune, Arachnid, Kurokage incl. transition flicker,
  exhaust kneel, closing-run vs idle-in-reach). Plus `bossAttack.facing`, regal hovers (Demon God /
  Kurokage / Kitsune glide), Yuki spire-launch arc, Kitsune 0.955 seat, cyclone/ash-tempest spin,
  slow/freeze/flash alpha rules, chill tint wash, Calamity Echo aura, windup ring + `!`, Arachnid
  submerged hide, and boss-body hide until the intro fight cue.
- **Plates**: always-on crimson HP bars (halo, backing, sheen, border) with boss tag
  `NAME · clock · Px/y` from the live fight log, Samurai `PHASE 2` tag; hero-clone plates with
  cropped bust portrait (sub-texture of the idle cell), name, HP numbers, ULT charge bar.
- **Overhead marks**: earth diamonds, hex brands (vexaPassive sheet), spirit-thread flowers,
  Zeko static bolt pips (gold at 5/5, fade-out tail), Zeko STUN ring + label.
- **Drops & ghosts**: Sakura Mon coins (spawn/spin/magnet/collect rows + lane shadow), Kurokage
  blink ghosts (gold tint approximates the sepia filter).
- **Bursts**: Frostbite shatter + Ignite finisher lock/pop rows (MARK_TONE caps/tail alpha).
- **Actors/extras**: Vexa decoys (aura pool, taunt ring), Spirit Lattice target indicators
  (trap ring, strands, diamonds, gold primary), Lantern Defense lantern (sprite loads lazily,
  aura, chamber glow, HP bar + label), level-up back/front (pillar, rings, petals, stars,
  16-frame crest + LV pill).
- **Player status**: web-snare strands + WEBBED, Jorux ki pips + barrier bubble, clone-mark pip
  rows (earth/ignite/thread/static offsets) + HEXED brand + OVERLOADED! stun label.
- **Screen overlays** (new unshaken screen layer): offscreen enemy pills, ult cinema (radial
  vignette sprite tinted per hero, additive flash, letterbox bars), dojo count-in, wave banner,
  boss attack name + counter hints.
- **Enemy projectiles**: minion caster sheets + Kurokage crescent/magatama/counter-lance additive
  atlas cores, ground shadows, trail tails, layered halos, ranged cast rings; procedural
  talisman/bolt fallbacks.
- **Skill effects**: Hana bespoke placements (petalBolt travel rows, snare/ribbon/bloom/eclipse);
  Jorux fixed-cell VFX map with meteor fall arcs and the piecewise Sky Dragon ult sheet.

Still approximated / not ported (accepted gaps):

- Boss intro & death cinematics (`drawBossIntroScene` / `drawBossDeathScene`): Pixi hides the lord
  until the fight cue, then normal combat — no title-card acts.
- Boss ground telegraph shapes remain generic ellipses (Canvas per-kind shapes + dashed SAFE zones).
- Phase-2 boss procedural auras (demonic flames, storm arcs, venom aura) not ported; Kitsune
  per-attack FX simplified to generic flourishes (Phase 3 placement note stands).
- Freeze crystal block simplified to chill wash + frozen mark frames.
- Projectile cold-cache fallbacks simplified (crescent/magatama glyphs omitted); Jorux meteor
  streak is a solid rect, not a gradient. Spirit-thread procedural fallback omitted (sheet only).
- Backdrop stage tint overlays still absent (Postscript 2 note stands).

Checks: `npx tsc --noEmit` clean, eslint clean on `pixiRenderer.ts`, targeted tests 33/33
(graphicsSettings 22 + petSystem 6 + BossBackdropParticles 5), `npm run build` success
(pixi chunk 75.18 kB / 26.15 kB gz). Auto still defaults to Canvas; Phase 4 device QA pending.

### Postscript 4 — Stray lines across the screen during attacks (fixed)

Root cause (confirmed in installed Pixi v8 source): `GraphicsContext._initNextPathLocation()`
seeds the next path with `moveTo(lastPoint)` after every fill/stroke, and `buildArc` emits
`L` (lineto) instead of `M` when `hasCurrent` is true. So `.arc().stroke()` (the melee swoosh
and Theo's brace arcs in `pixiRenderer.ts`) drew a long connector line from the previous
shape's last point (typically the last enemy's HP-bar rect) to the arc start — the sweeping
cyan lines across the screen during attacks. Fix: `moveTo(arcStart)` before every `.arc()`
call. Web-snare quadratics and lattice strands already moveTo first. Shape ops
(rect/circle/ellipse/poly) always start a fresh subpath and are unaffected.

### Postscript 5 — Governor cascade fix (2027-01-02, device perf log)

A real perf log (720 samples, Android 10, Low/30fps, light fight `foes<=3`)
showed the degrade governor cascading itself into frame death:
`L0 -> t99.1 L1 -> t99.3 L4 -> t99.5 L5 -> t110.4 L0 -> L4 -> L5 -> L4` with
worst frames 101->201->386ms clustered exactly at the backing resizes
(`draw` 38.3ms on the step, 43.0/31.2/25.7ms decaying after). Normal samples
were sim ~0.2-0.6ms / draw ~0.5-1.7ms, so the fight itself was never the cost:
Android backing reallocations hinge the frame, the hitch crosses the >=100ms
severe-streak / EMA thresholds, and the governor steps again — a feedback
loop (also: a `resetDegrade` from L5 slammed straight back to L0/full
backing, then collapsed again).

Fix in `runtime.ts`:
- 60-frame post-adjustment grace window: after any degrade change the level
  is held, the EMA decays toward the cap target, and the severe streak is
  zeroed — resize hitches no longer count as collapse (same idea as the
  existing Jorux-ult grace).
- `resetDegrade()` lands at L2 (same 0.8x backing as L3) when the device had
  collapsed to L4/L5, instead of slamming to L0; normal recovery walks to 0.

Note: p95 still worsened over the session (median 42 -> 84 -> 92ms) even at
the L4/L5 floor with cheap frames — residual suspicion is thermal/governor
drift or profiler overhead on that device, not render cost; watch next log.
