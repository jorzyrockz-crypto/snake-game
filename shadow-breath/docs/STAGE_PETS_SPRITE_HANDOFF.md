# Stage Pets — 4×4 Sprite Sheet Generation & Wiring Handoff

Handoff spec for generating and wiring **4×4 animated combat sprite atlases** (`idle / follow / assist / sync`) for the **7 Stage-Exclusive Companion Pets** in *Shadow Breath: Demon Hunter*.

All **7 master portraits** (`1024×1024` transparent RGBA WebPs + `512×512` `-mobile.webp` twins) are **already shipped** in `shadow-breath/public/resources/` and wired into `src/game/pets.ts` (`grid: { cols: 1, rows: 1 }`).

Related docs:
- [ATLAS_AND_ART_STYLE_GUIDE.md](./ATLAS_AND_ART_STYLE_GUIDE.md) — house art style lock & alpha rules
- [PET_COMPANIONS_PLAN.md](./PET_COMPANIONS_PLAN.md) — baby-schema chibi rules & existing 8 hero pets
- [BUILD_AND_DEPLOY.md](./BUILD_AND_DEPLOY.md) — mandatory `npm run build` + `dist/` commit rules

---

## 1. Roster, Existing Portraits & Target Atlas Paths

| Stage | Pet ID | Name & Title | Element | Creature Type (NO dogs!) | Reference Portrait (Already Shipped) | Target 4×4 Atlas Path (`public/resources/`) | Asset Key |
| :---: | --- | --- | :---: | --- | --- | --- | --- |
| **1** | `mochi` | **Mochi** — Shrine Tanuki | `earth` | Tanuki cub (folded right ear, torii bib, sakura leaf) | `stage-1-mochi-pet-portrait.webp` | `stage-1-mochi-pet-atlas.webp` | `mochiPet` |
| **2** | `kurobo` | **Kurobō** — Coal Daruma | `fire` | Charcoal daruma doll (winking ember eye, lava cracks) | `stage-2-kurobo-pet-portrait.webp` | `stage-2-kurobo-pet-atlas.webp` | `kuroboPet` |
| **3** | `raijin-ko` | **Raijin-ko** — Cloud Carp | `lightning` | Baby koi-dragon on storm cloud (stubby left horn, taiko ring) | `stage-3-raijin-ko-pet-portrait.webp` | `stage-3-raijin-ko-pet-atlas.webp` | `raijinKoPet` |
| **4** | `vesper` | **Vesper** — Eclipse Bat | `shadow` | Plum-black fruit bat (notched right ear + gold hoop, fang) | `stage-4-vesper-pet-portrait.webp` | `stage-4-vesper-pet-atlas.webp` | `vesperPet` |
| **5** | `kori-bi` | **Kōri-bi** — Teacup Spirit | `spirit` | Spirit-flame yokai in cracked torii teacup (crimson flame tip) | `stage-5-kori-bi-pet-portrait.webp` | `stage-5-kori-bi-pet-atlas.webp` | `koriBiPet` |
| **6** | `silkie` | **Silkie** — Velvet Jumper | `shadow` | Fuzzy jumping spider (dewdrop leaf cap, pink ribbon bow) | `stage-6-silkie-pet-portrait.webp` | `stage-6-silkie-pet-atlas.webp` | `silkiePet` |
| **7** | `chibi-kage` | **Chibi-Kage** — Seal Pup | `shadow` | Obsidian armor-pup (tilted demon mask, toy katana, seal) | `stage-7-chibi-kage-pet-portrait.webp` | `stage-7-chibi-kage-pet-atlas.webp` | `chibiKagePet` |

*(Each target atlas must also ship a half-res `-mobile.webp` sibling.)*

---

## 2. Technical Atlas Contract

| Property | Spec |
| --- | --- |
| Format | **WebP**, true **transparent RGBA** (zero RGB under transparent texels) |
| Desktop size | **`1024×1024`** *(or `2048×2048` if higher detail desired; match `assets.ts`)* |
| Mobile twin | **`512×512`** (`*-mobile.webp`) |
| Grid | **4 columns × 4 rows**, equal square cells, row-major |
| Facing | **3/4 right (`+X`)** — renderer mirrors for left-facing |
| Margins | Keep entire pet + flame/cloud/ears/tail inside each cell (~16px margin), **no baked floor shadows**, **no grid lines/borders/text** |
| Baseline | Consistent feet / hover center across all 4 frames per row |

### Row Map (Standard `PetAnimState`)
- **Row 0 (`idle`):** 4-frame gentle breathing / bob / blink / quirk loop
- **Row 1 (`follow`):** 4-frame energetic glide / hop / float / swim cycle
- **Row 2 (`assist`):** 4-frame wind-up → cast/attack strike → impact flare → recovery
- **Row 3 (`sync`):** 4-frame glowing element aura / power-up burst → peak pose → fade (triggered by player S3/Ultimate)

---

## 3. Copy-Paste Generation Prompt Template

Use the corresponding **Reference Portrait** (`stage-N-<id>-pet-portrait.webp`) as the visual reference input:

> 2D anime dark-fantasy cel-shaded inked game sprite sheet for **{NAME}** (*{TITLE}*), matching the exact character design, proportions, markings, asymmetry, and colors of the reference image. **Exact 4×4 grid** (16 equal square cells, no grid lines, no borders, no labels, no text, no baked floor shadows) on a **SOLID PURE `#000000` BLACK BACKGROUND** (for clean alpha keying) facing **3/4 right (`+X`)**. Keep consistent scale and baseline across all 16 cells with comfortable margins inside each cell.  
> **Rows:**  
> - Row 1 (`idle`): gentle breathing/bobbing loop with subtle blink (4 frames)  
> - Row 2 (`follow`): happy energetic floating/hopping follow cycle (4 frames)  
> - Row 3 (`assist`): {ASSIST NAME} attack wind-up, strike/launch, flare, recovery (4 frames)  
> - Row 4 (`sync`): glowing {ELEMENT} aura power-up burst, peak cute heroic pose, shimmer, settle (4 frames)

---

## 4. Background Keying & WebP Export Script

If the generator outputs on pure `#000000` black, convert to transparent RGBA WebP + mobile sibling with Python/PIL:

```python
from PIL import Image
from collections import deque

def key_black_to_rgba(src, out_desktop, out_mobile, desktop_size=1024):
    im = Image.open(src).convert('RGBA')
    px = im.load()
    w, h = im.size
    visited = [[False]*w for _ in range(h)]
    q = deque([(x, 0) for x in range(w)] + [(x, h-1) for x in range(w)]
            + [(0, y) for y in range(h)] + [(w-1, y) for y in range(h)])
    while q:
        x, y = q.popleft()
        if x < 0 or y < 0 or x >= w or y >= h or visited[y][x]:
            continue
        r, g, b, a = px[x, y]
        lum = max(r, g, b)
        if lum <= 18:
            visited[y][x] = True
            px[x, y] = (0, 0, 0, 0)
            q.extend([(x+1,y),(x-1,y),(x,y+1),(x,y-1)])
        elif lum <= 36:
            visited[y][x] = True
            px[x, y] = (r, g, b, min(a, int((lum - 18) / 18 * 255)))
    if im.size != (desktop_size, desktop_size):
        im = im.resize((desktop_size, desktop_size), Image.LANCZOS)
    im.save(out_desktop, 'WEBP', quality=90)
    im.resize((desktop_size // 2, desktop_size // 2), Image.LANCZOS).save(out_mobile, 'WEBP', quality=88)
```

---

## 5. Exact Code Wiring Steps

1. **Update `src/game/pets.ts`** for each upgraded pet:
   ```ts
   atlas: {
     asset: 'mochiPet',
     path: 'stage-1-mochi-pet-atlas.webp', // was *-portrait.webp
     grid: { cols: 4, rows: 4 },           // was { cols: 1, rows: 1 }
     rows: { idle: 0, follow: 1, assist: 2, sync: 3 },
   },
   anim: { idleFps: 3, followFps: 10, syncFps: 6, syncFrames: [2, 3], syncAnimSec: 0.9 },
   ```
2. **`src/game/assets.ts`** already auto-registers every unique `cfg.atlas.asset` inside `PET_CONFIGS` (lines ~578–584) — setting `grid.cols = 4` automatically registers it as a full atlas (`2048` expected dim if using `2048²`, or update `dim` check if using `1024²`).
3. **`src/components/PetSanctuaryOverlay.tsx`** already handles both `grid.cols === 1` and `grid.cols === 4` — switching to `4×4` immediately enables animated **Idle / Follow / Assist / Sync** previews in the Sanctuary!
4. **Optional:** Remove the old `stage-N-<id>-pet-portrait*.webp` files once replaced (or keep them for UI cards/busts).
5. **If overwriting an existing filename in place**, add a fresh token to `ASSET_CACHE_BUST` in `src/game/assets.ts`.

---

## 6. Verification & Deploy Checklist

1. Run unit tests:
   ```bash
   npx vitest run src/game/__tests__/petSystem.test.ts
   ```
2. Build **always** with `npm run build` inside `shadow-breath/` (never bare `vite build`) so `public/sw-manifest.json` and `src/game/generatedUpdates.ts` regenerate cleanly.
3. Pull/merge latest `origin/main` before building & pushing, then commit `public/resources/`, `src/`, `public/sw-manifest.json`, `src/game/generatedUpdates.ts`, and `dist/` together.
4. Manually verify in **Sanctuary** (`Stage` tab): each pet animates cleanly across **Idle / Follow / Assist / Sync** with zero drifting, clipping, or black-matte fringes.
5. Verify in **Battle**: S3/Ultimate triggers the pet's **Row 3 Sync** pose (`syncTimer` fix is already live!).

---

## 7. Projectile & Assist VFX Sprites

The existing 6 hero-pet projectiles live in one shared sheet:
- **`src/game/config.ts`:** `PET_PROJECTILES_ATLAS` (`public/resources/pet-projectiles-atlas.webp`, `2048×2048`, **4 columns × 6 rows**, `cellSize: 512`, plus `pet-projectiles-atlas-mobile.webp` half-res sibling).
- **Row mapping (`PET_PROJECTILE_ROW`):** `frost-wisp` (0), `ember-pup` (1), `spark-kit` (2), `lotus-moth` (3), `petal-crane` (4), `ruby-owl` (5).

### Recommended Option for the 7 Stage Pets
Create a **separate** shared sheet so we don't bloat or invalidate the existing hero-pet atlas:
- **Target file:** `public/resources/stage-pet-projectiles-atlas.webp` (`2048×2048`, **4 columns × 7 rows**, true transparent RGBA WebP, zero RGB under transparent pixels) + half-res `stage-pet-projectiles-atlas-mobile.webp`.
- **4 Columns per Row (facing `+X`, left → right):**
  - **Col 0:** Launch / muzzle spark
  - **Col 1:** Mid-flight frame A (stretched trail)
  - **Col 2:** Mid-flight frame B (secondary wobble / pulse)
  - **Col 3:** Impact burst / shatter / fade
- **7 Rows (`STAGE_PET_PROJECTILE_ROW`):**

| Row | Pet ID | Element | Projectile / Assist VFX Motif |
| :---: | --- | :---: | --- |
| **0** | `mochi` | `earth` | Spinning sakura-leaf & golden shrine talisman pebble |
| **1** | `kurobo` | `fire` | Glowing charcoal ember orb with cracked-lava spark trail |
| **2** | `raijin-ko` | `lightning` | Crackling azure-gold taiko storm-bolt dart |
| **3** | `vesper` | `shadow` | Crescent plum-violet eclipse sonic wave / wing shard |
| **4** | `kori-bi` | `spirit` | Floating crimson-cyan fox-flame orb trailing steam wisps |
| **5** | `silkie` | `shadow` | Silk-ribbon web-star bolt with pale pink dewdrop shimmer |
| **6** | `chibi-kage` | `shadow` | Miniature dark-ink katana crescent slash wave |

### Projectile Wiring Steps
1. Register `STAGE_PET_PROJECTILES_ATLAS` (`asset: 'stagePetProjectiles'`, `file: 'stage-pet-projectiles-atlas.webp'`, `columns: 4, rows: 7`) and `STAGE_PET_PROJECTILE_ROW` in `src/game/config.ts`.
2. Add `'stagePetProjectiles'` to the asset preload registry in `src/game/assets.ts` (and add a cache-bust token to `ASSET_CACHE_BUST` whenever overwriting an existing sheet in place).
3. Update the pet projectile draw path in `src/game/renderer.ts` (and `src/game/pixiRenderer.ts` during PixiJS Wave B) to select `STAGE_PET_PROJECTILES_ATLAS` when the pet ID is in `STAGE_PET_PROJECTILE_ROW`.
4. **Prompt tip:** Use the same **SOLID `#000000` BLACK BACKGROUND**, no text/borders/grid lines, generous cell padding, and key out the background using the exact script in Section 4 above.
