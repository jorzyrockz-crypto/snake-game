# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Action-game players on desktop and mobile landscape looking for fast, satisfying 5–10 minute anime demon-hunter combat sessions.

## Product Purpose
Shadow Breath: Demon Hunter delivers responsive 3-lane side-scrolling combat across a playable 8-hero roster, a unified continent World Map with 6×3 Boss Episodes, an Abyss gauntlet, repeatable offline Missions, and arcade side modes (Survival, Boss Rush, Lantern Defense, Training Dojo). Success means snappy 60fps combat, readable telegraph-driven boss fights, and rewarding progression on both desktop and mobile landscape without requiring a backend or long grind sessions.

## Positioning
Eight distinct anime demon hunters — each with custom spoken voice lines, dedicated SFX, unique combat kits, and companion/synergy mechanics — fighting through 3-lane side-scroll stages backed by 6 dedicated boss-clan minion rosters, 6×3 Boss Episodes on a flat continent World Map, and a zero-server offline Mission & Medal loop.

## Operating Context
- Played in desktop browsers (keyboard + mouse) and mobile landscape browsers / PWA (customizable touch controls).
- Offline-first single-player experience with service-worker caching (`public/sw-manifest.json`) and local `localStorage` persistence (`SAVE_VERSION = 3`).
- Vite + React 19 + TypeScript + HTML5 2D Canvas app located at `E:\snake-game\shadow-breath`.

## Capabilities and Constraints
- **Platform & Save:** Pure client-side web PWA (`localStorage` save, zero backend/server; offline deterministic daily missions keyed by local date).
- **Modes:** Story (`6` Chapters × `3` Episode parts = `18` stages), Abyss (`7`-boss timed gauntlet, `0` EXP, unlocked by `2★` on all 6 chapters per difficulty), Survival, Boss Rush, Lantern Defense, and Training Dojo.
- **Roster:** `8` playable hunters (`yuki`, `ren`, `zeko`, `lumi`, `theo`, `asta`, `hana`, `jorux`).
- **Progression Balance:** Permanent stat allocation is capped at `MAX_STAT_POINTS = 12` (`statUpgrades.ts`) so `Hell` and `Abyss` endgame balance remains intact; Missions grant Demon Essence, collectible Shrine Medals (`medal-shrine-1..8.webp`), Difficulty Crests, and Titles without inflating combat power.
- **Performance Target:** Maintain crisp desktop & mobile sprites and stable 60fps canvas rendering without abrupt mid-fight quality downgrades.
- **Undecided Facts:** Future spend/shop destination for `Demon Essence` and future continent expansion chapters beyond `VIII` (`Beyond the Seals`).

## Brand Commitments
- **Name:** `Shadow Breath: Demon Hunter`
- **Voice & Identity:** Dramatic, concise Japanese dark-fantasy demon-hunter tone — crisp action copy, evocative chapter/episode lore lines, and distinct spoken hero/boss lines.
- **Key Assets:** Full hero sprite/VFX/state sheets, 6 boss-clan minion rosters, flat continent World Map (`public/resources/world-map.webp`), hand-painted ink storm clouds (`world-map-cloud.webp`), 8 reusable Shrine Medal emblems (`ui/medal-shrine-1..8.webp`), Difficulty Crests, and custom MP3 SFX/music overrides under `public/resources/`.

## Evidence on Hand
- Playable local app and production bundle (`shadow-breath/dist/`, `public/sw-manifest.json`).
- Automated Vitest suites covering simulation, hero kits, difficulty, Episodes, World Map, Missions, stat upgrades, and save migrations.
- Existing `DESIGN.md` documenting incumbent UI surfaces and styles.

## Product Principles
1. **Snappy session pacing:** Core stages and Episode parts stay crisp and replayable in 5–10 minute bursts.
2. **Every hunter feels distinct:** Preserve each hero's unique combat rhythm, voice identity, and audio polish.
3. **Fair, bounded progression:** Reward mastery across Easy, Normal, Hell, and Abyss with Medals, Crests, Titles, and Essence without breaking endgame balance.
4. **Desktop & mobile landscape parity:** Support comfortable controls and crisp, readable visuals on both desktop and touch landscape screens.
5. **Expandable data-driven world:** New heroes, chapters, and missions plug in via config entries rather than rewriting core game loops.

## Accessibility & Inclusion
- Respect `prefers-reduced-motion: reduce` across UI transitions, storm cloud drift, and drawer animations.
- Maintain clear keyboard bindings, focus indicators, and touch-friendly target sizes (`44–64dp`) on mobile landscape controls and map pins.
