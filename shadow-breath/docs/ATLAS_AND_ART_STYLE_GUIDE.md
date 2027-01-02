# Atlas, Sprite Sheet & Art Style Guide

Unified production spec for **heroes**, **demons / boss minions**, **bosses**, **projectiles**, and **VFX sheets** in *Shadow Breath: Demon Hunter*. Follow this guide whenever generating or replacing art so new sheets match existing characters, animations, and lighting on the lane.

Related docs:
- [ART_ASSETS.md](./ART_ASSETS.md) — asset registry, loading tiers, and cache-busting
- [STATE_SHEETS.md](./STATE_SHEETS.md) — hero reaction state sheets and baseline normalization
- [LORD1_VFX_SPEC.md](./LORD1_VFX_SPEC.md) — exact Kurokage boss VFX placement & verifier spec

---

## 1. Art Style Lock (Uniformity Rules)

Every image generated for *Shadow Breath* should stay locked to this visual direction so characters from different sessions look like one cohesive roster:

- **Core Aesthetic:** Stylized 2D **anime action-RPG / dark-fantasy** illustration (clean cel-shaded coloring with soft painterly gradients, crisp dark-ink lineart, zero photorealism, zero 3D-render plastic sheen).
- **Proportions & Silhouette:**
  - **Heroes:** ~5.5–6.5 head-height expressive anime proportions, bold weapon silhouettes, flowing hair/coat/ribbons for motion readability at game scale (~120–160 px tall on screen).
  - **Regular Demons & Minions:** Exaggerated horned/masked/armored silhouettes, clear role read (`scout` lean/low, `striker` heavy weapon, `elite` tall mantle/banner/horns). Scaled to **45%–55%** of their stage boss's render height.
  - **Bosses / Lords:** Towering, ornate dark-fantasy silhouettes with high-contrast focal motifs (seals, glowing eyes, floating rings, cursed weapons).
- **Viewpoint & Facing:**
  - Consistent **3/4 side-view** standing slightly angled toward the camera.
  - **Always author characters, weapons, and directional projectiles facing RIGHT (`+X`).** The renderer mirrors with `ctx.scale(-1, 1)` when facing left.
- **Lineart & Shading:**
  - Crisp, slightly tapered dark charcoal/ink outlines (never pure harsh `#000000` neon-thick vector lines).
  - Single consistent upper-front key light with subtle **rim light** tinted by the character's element color (e.g., frost cyan, ember orange, emerald-gold, spectral cyan-black).
  - No baked ground cast shadows inside the sprite cell (the engine draws grounded elliptical shadows dynamically).
- **Color Hierarchy & Readability:**
  - **UI / World Backdrop:** Dark obsidian & midnight slate (`#070a12` / `#0b101d`), warm antique gold (`#f6d58a` / `#fbbf24`), muted atmospheric tones.
  - **Heroes:** High-value, clean focal colors + one signature element accent so they pop clearly against dark lanes:
    - Yuki (Frost): Ice white / frost cyan `#8de7ff` / navy
    - Ren (Flame): Crimson / amber / charcoal
    - Zeko (Thunder): Electric sky / storm indigo / gold
    - Theo (Spirit Fist): Warm bronze / jade / gold
    - Lumi (Spirit Weaver): Pastel sakura / teal / cream
    - Vexa (Mirage): Violet / magenta / obsidian
    - Hana (Sakura Arcanist): Rose pink / jade / cream
    - Jorux (Azure Dragon): Azure / royal gold / dark navy
    - Asta (Verdant Mender): Lime-emerald / cream / olive / pale gold
    - Gwyn (Shadow Monarch): Bone-white coat / obsidian / spectral cyan / amber eyes
  - **Demons & Minions:** Darker, desaturated bodies (charcoal, plum, ash, iron, crimson-brown) with **bright emissive eyes/runes/weapons** matching their boss's theme (Samurai: orange-crimson; Asura: molten magma; Dragon-Oni: storm indigo; Demon God: blood eclipse; Kitsune: fox-fire cyan/crimson; Arachnid: venom violet).
- **Cell Hygiene (Strict):**
  - **Uniform 4×4 grid** with **no visible grid lines, borders, labels, numbers, watermarks, or captions**.
  - Full body + weapon + flowing hair/FX comfortably **inside each 512×512 cell** with ~16–24 px breathing margin (exception: intentionally full-bleed arena boss VFX).
  - **Consistent ground baseline** across all 16 frames (feet rest on the exact same vertical line unless the frame is explicitly a jump/levitation beat).

---

## 2. Technical Sheet Matrix

| Asset Type | Dimensions | Grid & Cell | Background Mode | Blend Mode | Where Registered |
| --- | --- | --- | --- | --- | --- |
| **Hero Base / Action Sheet** | `2048×2048` *(Yuki v3: `2048×3072`, 6 rows)* | 4×4 (`512×512`) | **Transparent RGBA** | Normal | `ATLASES` (`config.ts`) |
| **Hero State Sheet** | `2048×2048` | 4×4 (`512×512`) | **Transparent RGBA** | Normal | `STATE_ATLASES` (`config.ts`) |
| **Hero Skill-Cast Sheet** | `2048×2048` | 4×4 (`512×512`) | **Transparent RGBA** | Normal | `assets.ts` (`registerAtlas`) |
| **Hero 16-Frame Ult Cast (Hero)** | `2048×2048` | 4×4 (`512×512`) | **Transparent RGBA** | Normal | `assets.ts` (`*UltCast`) |
| **Hero 16-Frame Ult VFX** | `2048×2048` | 4×4 (`512×512`) | Transparent RGBA *(or black matte if additive)* | Normal / Screen | `assets.ts` (`*UltVfx`) |
| **Hero Passive / Summon Sheet** | `2048×2048` | 4×4 (`512×512`) | **Transparent RGBA** | Normal | `assets.ts` (`*Passive`) |
| **Hero Projectiles / Skill VFX** | `2048×2048` | 4×4 (`512×512`) | Transparent RGBA or solid `#000000` (match skill draw path) | Normal / `screen` | `SKILL_ATLASES` (`config.ts`) |
| **Demon / Minion Body Atlas** | `2048×2048` | 4×4 (`512×512`) | **Transparent RGBA** | Normal | `DEMON_ATLASES` / `MINION_ATLASES` |
| **Minion VFX Atlas** | `2048×2048` | 4×4 (`512×512`) | **Solid `#000000` matte (no alpha)** | `screen` / `lighter` | `MINION_VFX_ATLASES` |
| **Boss Body & Death Atlases** | `2048×2048` | 4×4 (`512×512`) | **Transparent RGBA** | Normal | `*_BOSS_ATLASES` / `BOSS_DEATH_SPRITES` |
| **Boss VFX / Projectile Sheets** | `2048×2048` | 4×4 (`512×512`) | **Solid `#000000` matte (no alpha)** | `screen` / `lighter` | `*_BOSS_ATLASES` |
| **Skill / Mode Icons** | `128×128` *(square)* | 1×1 | Opaque painted square | Normal | `public/resources/skills/` or `ui/` |

> **Golden rule for additive VFX:** Boss and minion VFX sheets are composited with `globalCompositeOperation = 'screen'` or `'lighter'`. Paint them on **pure `#000000` black** — black becomes invisible, mid-tones glow, white saturates. Cutting alpha on additive sheets causes dark banding.

---

## 3. Hero Sheets (Standard Contracts)

### A. Core Action Sheet (Base `ATLASES`)
Row-major 4×4 (`512×512` cells, feet anchored to hero baseline):
- **Row 0 (`0–3`):** Idle breathing loop
- **Row 1 (`4–7`):** Run / dash stride cycle (contact → passing → drive → airborne)
- **Row 2 (`8–11`):** Basic attack combo (wind-up → slash/cast → follow-through → recovery)
- **Row 3 (`12–15`):** Special / Ult cast (for heroes without a dedicated 16-frame Ult sheet)

### B. Reaction State Sheet (`STATE_ATLASES`)
Second `2048×2048` 4×4 sheet normalized onto the base sheet's exact foot baseline (see [STATE_SHEETS.md](./STATE_SHEETS.md)):
- **Row 0:** Jump / Air *(or Celebrate on newer heroes like Asta/Gwyn — when `row 0` is Celebrate, configure `useActionJumpRow` in `renderer.ts` so jump pulls Row 2 of the Action sheet instead)*
- **Row 1:** Knockback / Hit stagger
- **Row 2:** Low HP / Critical idle
- **Row 3:** Death / Collapse

### C. Skill-Cast Sheet (Optional, e.g. Asta / Gwyn)
When a hero gets dedicated animations for every kit button:
- **Row 0 (`0–3`):** S1 cast
- **Row 1 (`4–7`):** S2 cast
- **Row 2 (`8–11`):** S3 cast
- **Row 3 (`12–15`):** S4 / quick Ult cast

### D. 16-Frame Ultimate Pair (Hero Cast + Detached VFX)
Used by Yuki, Asta, and Gwyn for cinematic Ultimates. Both `2048×2048` 4×4 sheets are locked **1-to-1** (`F0`–`F15`) to the same Ult timer:
- **Row 0 (`F0–F3`):** Gather / Channel / Summon beat
- **Row 1 (`F4–F7`):** Ascent / Peak anticipation (`F6`–`F7` brief hang) / Plunge wind-up
- **Row 2 (`F8–F11`):** Impact / Hitstop (`50–80 ms`) / Detonation / Peak bloom
- **Row 3 (`F12–F15`):** Follow-through / Dissipation / Return to neutral Idle pose

**Keep hero scale locked** across all 16 frames — scale growth, shockwaves, and diagonal plunges belong strictly on the detached VFX sheet.

### E. Passive Summon / Mote Sheet (Optional, e.g. Gwyn / Asta / Hana)
- **Row 0 (`0–3`):** Spawn / Drop / Extraction / Materialize
- **Row 1 (`4–7`):** Hover / Chase / Orbit loop
- **Row 2 (`8–11`):** Trigger / Attack / Lock-on telegraph
- **Row 3 (`12–15`):** Pop / Shatter / Dissipation

---

## 4. Demon & Boss Minion Atlases

All regular enemies (`DEMON_ATLASES`) and boss-linked adds (`MINION_ATLASES`) use the exact same `2048×2048` 4×4 transparent RGBA contract:

- **Row 0 (`0–3`):** Idle stance (subtle breathing, floating bob, or swaying weapon)
- **Row 1 (`4–7`):** Move / Advance stride (run, hover, or skitter loop)
- **Row 2 (`8–11`):** Attack telegraph → strike → follow-through → recovery
- **Row 3 (`12–15`):** Special / Hit-stagger / Defeat collapse (matching enemy type)

### Pairing Minion VFX (`MINION_VFX_ATLASES`)
Each of the 18 boss minions pairs with a **solid `#000000` matte** 4×4 additive VFX sheet:
- **Rows 0–2 (`attackVfxRow`):** Projectile, slash, talisman, chain, or ground slam (`config.ts` picks the row per minion)
- **Row 3 (`defeatVfxRow`):** Defeat burst / smoke / soul dissipation

### Scale Targets (`MINION_CONFIGS`)
Keep in-game visual size proportional to the stage boss:
- **Scout (`minion-1-*`):** ~45%–47% of boss render height
- **Striker (`minion2-*`):** ~48%–50% of boss render height
- **Elite (`minion3-*`):** ~53%–55% of boss render height

---

## 5. Projectiles & VFX Sheets

### Layout Conventions
- **Single-skill / multi-phase sheet (4×4):**
  - `Row 0 (0–3)`: Telegraph / condensation / spawn *(keep dim/readable so players react before damage)*
  - `Row 1 (4–7)`: Travel / charge / peak energy
  - `Row 2 (8–11)`: Impact / detonation / shockwave
  - `Row 3 (12–15)`: Embers / smoke / fade to zero
- **Multi-skill hero projectile sheet (4×4):**
  - `Row 0`: Basic projectile / spark
  - `Row 1`: S1 projectile / area ring
  - `Row 2`: S2 dash streak / cleave
  - `Row 3`: S3 wave / burst
- **Boss projectile sheet (4×4, solid `#000000` matte):**
  - `Frames 0–7`: Flight loop (8–12 fps)
  - `Frames 8–15`: Impact burst (last 25% of projectile lifetime)

### Hazard telegraphs are *not* art
Ground telegraphs (`drawBossHazard`, `drawBossGroundTelegraphs`) and every boss's
wind-up cue are drawn procedurally and deliberately carry no atlas reference.
A dodge cue must never depend on an image that may not have decoded — a missing
sheet would otherwise turn a telegraphed hit into an invisible one. When adding
a boss attack, give it a procedural wind-up in `drawBossGroundTelegraphs` and an
optional atlas overlay in `drawBossAttackAtlasEffects`. `bossHazardRender.test.ts` fails if a hazard kind
or an attack has no cue, or if the cue starts calling `drawImage`.

One deliberate exception, and it only runs one way: once the attack's painted skill
sheet has **decoded**, the procedural wind-up cue is drawn at
`PAINTED_TELEGRAPH_CUE_SCALE` (0.42) instead of full strength
(`drawBossGroundTelegraphs(ctx, state, assets)`), because the overlay is already
telegraphing the wind-up and the geometry only competes with it. It is quietened,
not skipped — the geometry carries the hitbox truth and the painted layers are
decorative overlays, so the cue has to survive; it just stops shouting over the
art. If the sheet is missing — or the caller passes no asset library, as the
preview canvases and the tests do — the geometry draws at full strength. Ground
*hazards* (`drawBossHazard`) are never scaled: they are the hitboxes, and the
painted layers draw on top of them.

### Placement & Mirroring
- Draw **facing right (`+X`)**; directional streaks dive **down-and-right** so `ctx.scale(-1, 1)` mirrors cleanly when facing left.
- Center-pivot projectiles and aerial bursts; anchor ground pools/rings on the lane baseline (`groundY`).

---

## 6. Prompt Templates (For Consistent Generation)

### Hero Sprite Sheet (Base / States / Skills / Ult)
> 2D anime dark-fantasy action-RPG sprite sheet for **{HERO NAME}** (*{TITLE}*), matching a crisp cel-shaded inked style with soft painterly gradients. Exact **2048×2048 transparent PNG** arranged in a **4×4 grid** (16 equal 512×512 cells, no grid lines, no borders, no labels, no text). Keep **consistent character proportions, outfit, weapon, hair, and foot baseline** across all 16 cells, facing **3/4 right**. Subtle **{ELEMENT COLOR}** rim light, no baked ground shadows.  
> **Locked design:** {HAIR, EYES, OUTFIT, WEAPON, ACCENT COLOR}.  
> **Rows:**  
> - Row 1: {4 frames description}  
> - Row 2: {4 frames description}  
> - Row 3: {4 frames description}  
> - Row 4: {4 frames description}

### Demon / Minion Sprite Sheet
> 2D anime dark-fantasy game enemy sprite sheet for **{DEMON/MINION NAME}** ({SCOUT / STRIKER / ELITE}), matching the inked cel-shaded style of *Shadow Breath: Demon Hunter*. Exact **2048×2048 transparent PNG**, **4×4 grid** (512×512 cells, no grid lines, no labels, no shadows on floor). Desaturated **{BASE DARK PALETTE}** armor/body with glowing **{BOSS THEME ACCENT}** eyes and weapon details, facing **3/4 right**, consistent foot baseline.  
> - Row 1: Idle breathing loop (4 frames)  
> - Row 2: Move / advance cycle (4 frames)  
> - Row 3: Attack wind-up, strike, follow-through, recovery (4 frames)  
> - Row 4: Hit stagger / special / collapse (4 frames)

### VFX / Projectile Sheet (Additive)
> 2D anime dark-fantasy combat VFX sprite sheet for **{SKILL / PROJECTILE NAME}**. Exact **2048×2048 RGB PNG** on a **SOLID PURE `#000000` BLACK BACKGROUND** (no transparency, no checkerboard, no grid lines, no text). **4×4 grid** (16 equal 512×512 cells, effects kept inside each cell with margin). Crisp inked-energy anime style using **{PRIMARY GLOW}** core, **{SECONDARY ACCENT}** streaks, and bright white hot highlights. Directional motion travels **right (`+X`) / down-and-right**.  
> - Row 1 (F0–F3): Telegraph / condensation / spawn  
> - Row 2 (F4–F7): Flight loop / rising energy / wind-up  
> - Row 3 (F8–F11): Impact / slash / starburst detonation  
> - Row 4 (F12–F15): Dispersing sparks, smoke, and fade to pure black

---

## 7. Integration & Verification Checklist

1. **Remove/fix backgrounds:**
   - Characters/heroes/demons/minions must be **true transparent RGBA** (floodfill/re-key if a generator outputs white/black matte; zero RGB under transparent texels).
   - Additive boss/minion VFX must be **opaque `#000000` RGB** (no alpha).
2. **Normalize hero state sheets:**
   ```bash
   python3 scripts/normalize-state-sheet.py <raw.png> \
     --base <hero-base-atlas.webp> --out public/resources/<hero>-states-atlas.webp
   ```
3. **Optimize & generate `-mobile.webp` siblings:**
   ```bash
   npm run optimize:assets
   ```
4. **Verify boss VFX contracts:**
   ```bash
   npm run verify:vfx
   ```
5. **Register in code:**
   - Add or update entries in `src/game/config.ts` (`ATLASES`, `STATE_ATLASES`, `SKILL_ATLASES`, `DEMON_ATLASES`, `MINION_ATLASES`, `MINION_VFX_ATLASES`) and `src/game/assets.ts` (`registerAtlas`).
   - **If replacing an existing filename in place**, bump its token in `ASSET_CACHE_BUST` (`src/game/assets.ts`).
6. **Build & commit properly (per `AGENTS.md`):**
   - Run `npm run build` inside `shadow-breath/` (never bare `vite build`).
   - Commit `public/resources/`, `src/`, `public/sw-manifest.json`, `src/game/generatedUpdates.ts`, and `dist/` together.
