# Equipment & Gear Authoring Spec

Read this guide before adding, editing, or generating new gear, armor, weapons, charms, relics, icons, or special passives for **Shadow Breath: Demon Hunter**.

Source of truth:
- Catalog & helpers: `src/game/equipment.ts`
- Save schema & sanitization: `src/game/types.ts`, `src/save.ts`
- Combat hooks: `src/game/simulation.ts`, `src/game/runtime.ts`, `src/components/BattleScreen.tsx`, `src/App.tsx`
- UI surfaces: `src/components/ArmoryOverlay.tsx`, `src/styles/editorial-armory.css`, `src/components/WorldMapPanel.tsx`, `src/components/ResultsScreen.tsx`
- Icon assets: `public/resources/ui/equip/{id}.webp`
- Tests: `src/game/equipment.test.ts`

---

## 1. Core System Design

- **4 Fixed Slots (`EquipSlot`):** `weapon` · `garment` · `charm` · `relic`
- **4 Rarity Tiers (`EquipRarity`):**
  | Rarity | Label | Accent Hex | Upgrade Cost Mult | Stat Scale Mult | Base Salvage Essence | Stat Lines | Special Passive |
  | --- | --- | --- | --- | --- | --- | --- | --- |
  | `common` | Common | `#cbd5e1` | `1.0×` | `1.0×` | `40` | 1 | None (clean starter/salvage) |
  | `rare` | Rare | `#7dd3fc` | `1.35×` | `1.35×` | `90` | 2 | 1 subtle perk |
  | `epic` | Epic | `#c084fc` | `1.8×` | `1.75×` | `190` | 2–3 | 1 combat proc / mitigation |
  | `sovereign` | Sovereign | `#f6d58a` | `2.4×` | `2.25×` | `380` | 3–4 | 1 build-defining passive |
- **Leveling (`EQUIP_MAX_LEVEL = 10`):**
  - Each level above `1` adds **`+14%`** to every base stat (`1 + (level - 1) * 0.14`).
  - Upgrade currency is **Demon Essence** (`save.missions.essence`) — never introduce a separate gear currency.
- **Shared Armory:** Items live in one shared `save.equipment.inventory` and can be equipped onto any of the 8 heroes (`equippedByHero[heroId][slot] = uid`).
- **Zero-Waste Salvage:** Spare items salvage directly into **Demon Essence** (`equipSalvageValue`).

---

## 2. Balance Budget (`baseStats` at Lv. 1)

Keep new items within these bands so the slow-grind combat curve stays healthy:

| Stat Key | Common | Rare | Epic | Sovereign |
| --- | --- | --- | --- | --- |
| `atkPct` | `0.03–0.05` | `0.06–0.08` | `0.09–0.12` | `0.14–0.18` |
| `hpPct` | `0.04–0.06` | `0.06–0.10` | `0.08–0.15` | `0.14–0.22` |
| `speedPct` | — | `0.02–0.03` | `0.03–0.05` | `0.05` |
| `critChance` | — | `0.02–0.03` | `0.04–0.05` | `0.05–0.07` |
| `energyPct` | `0.06` | `0.09` | `0.10–0.14` | `0.10–0.20` |

> Never exceed `+22%` single-stat `baseStats` at Lv. 1; at Lv. 10 that already scales ×`2.26`.

---

## 3. Drop Odds (`rollStageDrop`)

- **Skirmishes (`X-1`, `X-2`):** `45%` Easy · `55%` Normal · `65%` Hell chance to drop 1 item (`null` otherwise; Essence + EXP still drop).
- **Boss Finales (`X-3`), Boss Rush, Abyss:** `100%` guaranteed 1 drop.
- **Rarity Formula:**
  ```ts
  score = rng + diffBonus (0 / 0.06 / 0.14) + bossBonus (0.10) + min(0.10, (chapter - 1) * 0.02)
  // < 0.58 common | < 0.88 rare | < 1.19 epic | >= 1.19 sovereign
  ```
- Tag chapter-linked items with `chapterDrop: 1..6` so they automatically appear in the **World Map drawer** (`Stage Drops` strip via `stageDropsForChapter(chapter)`).

### Mid-Run Monster Drops (`rollKillGearDrop`)

Individual monsters can also drop gear mid-run, banked automatically on kill (no pickup step) and added to the Armory when the run ends — win or lose. Stage bosses never roll here (the guaranteed stage-clear roll covers them), and the Training Dojo / Arena duel never roll.

| Monster class | Easy base rate | Rarity bonus |
| --- | --- | --- |
| Regular demon / swift / winged | 0.4% | — |
| Armored brute | 1.2% | — |
| Reaper / Inferno brute | 2.5% | +0.05 score |
| Boss-clan minion | 1% | +0.05 score |
| Calamity Echo (mini-boss) | 30% | +0.15 score |

- **Difficulty multiplier:** Normal ×1.25, Hell ×1.6 on the drop chance.
- **Rarity score:** same formula as the stage-clear roll, with the class bonus replacing the boss bonus.
- **Cap:** at most `MAX_KILL_GEAR_DROPS_PER_RUN = 5` banked drops per run.

---

## 4. Special Passive Status (`EquipSpecialId`)

Every `rare`, `epic`, and `sovereign` item should carry a unique `special: { id, name, description }`.

### Already Wired in Combat / Economy
- `frostbite` (`simulation.ts`): `+12%` damage vs. slowed or stunned enemies
- `executioner` (`simulation.ts`): `+20%` damage below `35%` HP
- `sovereign-tithe` (`simulation.ts`, `App.tsx`): `+10%` boss damage & `+22%` Demon Essence
- `bounty-hunter` (`App.tsx`): `+12%` Demon Essence earned on clear
- `star-tuned` (`simulation.ts`): start stage with `25` Energy
- `second-dawn` (`simulation.ts`): survive a lethal blow once per run at `20%` Max HP (`1.2s` invulnerability)
- `crimson-crescendo` (`simulation.ts`): `+16%` damage during the `3s` window after casting an Ultimate (`ultBonusTimer`)
- `windstep` (`simulation.ts`): dash cooldown reduced by `15%` (`dashCd` × `0.85` in `startDash`)
- `iron-resolve` (`simulation.ts`): take `10%` less damage from boss-sourced hits (`hurtPlayer(..., fromBoss)`)
- `clarity` (`simulation.ts`): skill cooldowns recover `8%` faster (`skillDt = dt * 1.08` in `updatePlayer`)
- `siphon-bell` (`simulation.ts`): critical hits restore `2%` Max HP (`2s` shared internal CD, `critHealCd`)
- `aegis-gale` (`simulation.ts`): dashing grants `6%` Max HP shield (`8s` internal CD, `aegisRelicCd`)
- `cinder-brand` (`simulation.ts`): `+12%` damage to bosses
- `gale-edge` (`simulation.ts`): `+12%` damage for `2s` after dashing (`dashSurgeTimer`)
- `phantom-fang` (`simulation.ts`): `+15%` damage to enemies above `50%` HP
- `tempest-heart` (`simulation.ts`): `+15%` damage while the hunter is above `50%` HP
- `abyssal-heart` (`simulation.ts`): `+20%` damage during the `3s` window after casting an Ultimate (`ultBonusTimer`)
- `still-water` (`simulation.ts`): `+15%` Shadow Art energy gained from hits (`addEnergy` × `1.15`)
- `blood-moon` (`simulation.ts`): critical hits restore `1%` Max HP (`2s` internal CD shared with `siphon-bell`)
- `eclipse-shroud` (`simulation.ts`): take `15%` less damage while below `35%` HP
- `mirage-weave` (`simulation.ts`): `+12%` move speed for `2s` after dashing (`mirageTimer`)
- `foxfire-core` (`simulation.ts`): casting an Ultimate refunds `25` Energy

Passive behavior is covered by `src/game/equipment.test.ts` (catalog shape) and
`src/game/equipmentPassives.test.ts` (runtime hooks).

> When adding a **new** special passive, always:
> 1. Add its literal ID to `EquipSpecialId` in `src/game/equipment.ts`.
> 2. Hook its runtime logic in `src/game/simulation.ts` (or `src/App.tsx` for economy perks).
> 3. Cap repeatable procs with an internal cooldown or once-per-run flag.
> 4. Add a unit test in `src/game/equipment.test.ts`.

---

## 5. Icon Art & Slicing Pipeline

- **Format:** `256×256` transparent `.webp` (`quality=90, method=6`), saved at:
  `shadow-breath/public/resources/ui/equip/{template-id}.webp`
- **Style:** Hand-painted Japanese dark-fantasy anime RPG illustration, crisp dark-ink outlines, subtle rarity-colored rim glow (`#cbd5e1` / `#7dd3fc` / `#c084fc` / `#f6d58a`), zero text/numbers/borders/frames.
- **Batch generation rule:** Always generate new sets as a **cohesive grid sheet (e.g., 4×4 or 2×2) on a pure flat `#000000` background** with generous empty margins between items, then slice with Pillow using luminance-to-alpha feathering (`lum <= 14 -> transparent`, `14..46 -> feathered glow`) and recenter into a `256×256` canvas (`thumbnail(232, 232)`).
- **Manifest:** Run `npm.cmd run build` after adding any icon so `scripts/generate-sw-manifest.mjs` automatically registers it in `public/sw-manifest.json`.

---

## 6. Checklist Before Submitting New Gear

1. Unique `id` (kebab-case) matching `public/resources/ui/equip/{id}.webp`.
2. Valid `slot`, `rarity`, `baseStats` within Section 2 budget, and `chapterDrop` (`1..6`) if stage-specific.
3. No em-dashes in short UI tooltips; keep `description` to 1 crisp sentence.
4. Update `EQUIP_CATALOG` length assertions in `src/game/equipment.test.ts` if adding items.
5. Verify with:
   ```powershell
   Set-Location E:\snake-game\shadow-breath
   npm.cmd run typecheck
   npx.cmd vitest run src/game/equipment.test.ts src/game/simulation.test.ts
   npm.cmd run build
   ```
