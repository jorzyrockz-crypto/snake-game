# Survival Entrance on the Hero-Spotlight design — plan (no code yet)

> **Superseded.** Survival's entrance is no longer a separate screen: the arena
> ladder in the menu is the loading screen (`docs/ENTRANCE_METER_PLAN.md`), and
> `SurvivalEntryScreen` / `survival-entry.css` were deleted. Kept for history.

Goal: the Survival entrance should read as **the same screen family as the per-hero
selection**, not a separate cinematic. Same stage language, same dossier rhythm, same
accent behaviour — with the arena swapped in for the mode chrome we already built.

## 1. What actually makes the hero screen look like the hero screen

Five signatures, all in `styles/hero-spotlight.css`, all reusable:

1. **Accent-tinted scrim** — `--accent` = the hero's colour drives
   `radial-gradient(circle at 72% 52%, accent 28%, transparent 46%)` over two linear
   veils (`.spotlight-scrim`, `:64`).
2. **Backdrop layer with parallax** — `.spotlight-backdrop-layer` (`:32`) holds one
   image per state and crossfades; `--px/--py` translate it.
3. **Two-column stage** — `.spotlight-stage` (`:320`): `minmax(0,0.96fr) minmax(0,1.04fr)`,
   dossier left, figure right, `align-items:center`.
4. **The figure**: `.spotlight-aura` (radial, `spotlightAuraPulse` 3.6s),
   `.spotlight-pedestal` (ellipse + two rings at 0.28/0.34 scaleY), portrait canvas.
5. **The dossier rhythm** — kicker → name + class → description → four stat bars →
   skill chip row → detail line (`.spotlight-dossier` `:332`).
   Plus `.spotlight-flash` (`:86`): a one-shot diagonal accent slash on change.

## 2. Mapping: hero screen → Survival entrance

| Hero screen element | Survival entrance | Notes |
| --- | --- | --- |
| `.spotlight-backdrop` crossfade (7 hero backdrops) | **one** layer: the wave's arena art (`.sv-bg` today) | keeps the cinematic backdrop you asked for |
| `.spotlight-scrim` | **identical**, `--accent` = **hero colour** | the arena tints to the hunter — this is what glues the two screens together |
| `AmbientParticles color={hero.color}` | same component, hero colour | already respects the `ambientParticles` setting |
| `.spotlight-flash` | fire **once** on mount, then on decode-ready | the ready beat gets the slash |
| `.spotlight-kicker` (`HUNTER_KICKERS`) | `SURVIVAL · <difficulty>` | difficulty keeps `DIFFICULTY_CONFIG` colour |
| `.spotlight-name` | hero name | unchanged |
| `.spotlight-class` | `className` + an **arena ribbon** beside it: `Frozen Abyss · Wave 07` | arena goes here, not as a second headline |
| `.spotlight-desc` | hero description | unchanged |
| `.spotlight-stats` (HP/ATK/SPD/RCH bars) | **same four bars, same percentages** | extract the pct math so the two can't drift |
| `.spotlight-skill-row` (4 chips, keycap, hover/click) | **same chips, read-only**: no `data-sfx`, no click-to-cast, no keycap | a loading screen must not swallow the "I already pressed the key" |
| `.spotlight-skill-detail` (badge + name + description + meta) | **decode line**: `Preparing the arena · 64%` + progress bar | the wait lives where the detail panel is |
| `.spotlight-figure`, aura, pedestal, canvas | **verbatim** | this is the shot the whole design exists for |
| — | letterbox bars (keep) + `Wave` ghost numeral (drop) | the ribbon replaces the numeral; bars stay for the cinematic beat |

## 3. Three pieces get extracted, everything else is composed

1. **`HeroSpotlightFigure`** — `.spotlight-figure` + aura + pedestal + `HunterCanvas`.
   Props: `char`, `assets`. Used by **both** `MainMenu` and `SurvivalEntryScreen`.
   This is the only edit to `MainMenu`: replace its inline figure block with the
   component (markup identical, so the change is verifiable by snapshot).
2. **`heroStatRows(charId)`** — the four rows and their `/130`, `/24`, `/280`, `/225`
   percentages, moved out of `MainMenu.tsx` (`:503-508`) into `config.ts`.
3. **`HUNTER_KICKERS`** — moved from `MainMenu.tsx:36` to `config.ts` so both screens
   read the same kicker table.

The dossier markup itself is **not** shared: the menu's version is interactive (chips
cast skills, update callouts, best badge) and the entrance's is not. Shared CSS classes,
separate markup — that's the trade that keeps `MainMenu` safe.

## 4. Beat sheet (2.5s, skippable)

| Beat | Time | Content |
| --- | --- | --- |
| **Stage** | 0.0–0.5s | arena backdrop lands from 1.16× · letterbox snaps · scrim fades in with hero accent |
| **Dossier** | 0.5–1.1s | kicker, name, class + arena ribbon, description, four stat bars rise in sequence (`spotlightFadeUp`) |
| **Figure** | 1.1–1.7s | aura blooms, pedestal rings sweep, portrait steps in; the four skill chips light one by one, 90ms apart |
| **Ready** | on decode | `spotlight-flash` slash once, progress line snaps to 100%, auto-enter at 720ms |

Gate unchanged: `stageDecodeEntries(wave,'survival')`, `MIN_DISPLAY_MS 1500`,
`AUTO_ENTER_MS 720`, 30s ceiling, Enter skips, Esc cancels, click enters.

## 5. Files

| File | Change |
| --- | --- |
| `components/HeroSpotlightFigure.tsx` | **new** (~50 lines) — figure, aura, pedestal, canvas |
| `components/SurvivalEntryScreen.tsx` | **rewrite** of the render (~150 lines) into stage/dossier/figure; decode gate kept as-is |
| `components/MainMenu.tsx` | figure block → `<HeroSpotlightFigure>`; stat rows + kickers imported |
| `config.ts` | `HUNTER_KICKERS`, `heroStatRows` |
| `styles/survival-entry.css` | rewritten around `.spotlight-*` classes; keeps `prefers-reduced-motion` kill-switch and the landscape-tier rules |
| `docs/SURVIVAL_ENTRY_PLAN.md` | superseded note pointing here |

## 6. Layout and reach

- The game is **landscape-gated** (`LandscapeGate`), so the entrance only needs the
  landscape tiers the menu already has, including `@media (max-height: 520px)` (`:1125`)
  and the phone tier at `:1150` (`1.1fr / 0.9fr`, tighter gaps).
- Entrance is a `position: fixed` overlay at `z-index: 60` with `100dvh` + safe-area
  padding, matching `#menuScreen.spotlight-fullscreen` so the transition menu → entrance
  has no layout jump.

## 7. Cost

- No new images. Skill chips use `skills/<hero>-<slot>.webp`, already fetched by the
  menu one screen earlier.
- One extra portrait canvas is not added — the entrance already runs `HunterCanvas`
  today; the extracted figure is the same single canvas.
- Aura pulse is one CSS animation, running only while the overlay is mounted (≤3s).

## 8. Tests

- SSR: the entrance shows the run's hero name, class, kicker, arena ribbon with the
  wave, four stat labels, and four chips whose `src` is `<hero>-<slot>.webp`.
- SSR parity: `HeroSpotlightFigure` renders identical markup in menu and entrance
  (same component invocation, asserted by substring).
- Gate: `survivalEntryCanEnter` still refuses before ready / before the 1500ms hold.
- `MainMenu` still renders its chips as buttons with `data-sfx` (guards against the
  extraction accidentally making the menu read-only).

## 9. Risks

- **`MainMenu` regression** is the real one — it's the screen every session starts on.
  Mitigation: the extraction is markup-identical; assert with the existing SSR tests
  plus a new parity check.
- **Phone landscape density**: dossier + figure + progress in one 2.5s screen can read
  as cramped at 360×640. Mitigation: on `max-height: 520px` drop the description
  paragraph and the detail line, keep kicker / name / arena ribbon / 4 bars / chips.
- **Two accents at once** — hero colour on the scrim vs difficulty colour on the
  kicker. Mitigation: difficulty colour is text-only, never a glow.

## 10. Open questions

1. **Skill chips: read-only (my recommendation) or tappable to preview the cast**, like
   the menu? Tapping mid-load is exactly how you fire a skill into the fight by mistake.
2. **Arena ribbon placement** — beside the class line (my recommendation, keeps the
   hero as the subject) or as the big headline with the hero name demoted?
3. **Description paragraph**: hero bio (matches the menu exactly) or a one-line arena
   hook (`The ice does not forgive a missed step`)? The bio is truer to "the hero
   selection design"; the hook is truer to Survival.
