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
