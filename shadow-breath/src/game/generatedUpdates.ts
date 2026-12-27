// Auto-generated from git history by scripts/generate-updates.mjs on build.
// Do not edit manually — run `npm run updates:gen` or `npm run build`.
import type { UpdateEntry } from './updates';

export const GENERATED_UPDATES: readonly UpdateEntry[] = [
  {
    "version": "#d36466c",
    "date": "Dec 27, 2026",
    "tag": "COMBAT",
    "title": "Expose layout editor modal midgame: re-pin…",
    "highlights": [
      "Expose layout editor modal midgame: re-pin modal above battle-full layer + direct pause Move/Resize link",
      "Boot checklist: load everything Home paints (skill icons, hunter backdrops, splash, chapter previews) before Home",
      "Guarantee hero atlases in boot load: retry failed downloads + decode before title lifts",
      "Pulsating NEW GAME button on title screen (glow + subtle scale, reduced-motion safe)"
    ]
  },
  {
    "version": "#5317427",
    "date": "Dec 26, 2026",
    "tag": "COMBAT",
    "title": "Fix softlock after defeating a story boss…",
    "highlights": [
      "Fix softlock after defeating a story boss (stage-clear HUD race)",
      "Add mobile UI/UX audit with prioritized adjustment recommendations",
      "Add Hero #7 Hana (Sakura Arcanist) with transparent 4x4 VFX, skill icons, and tests",
      "Update Lumi sprite to supplied v2 fairy-archer sheet"
    ]
  },
  {
    "version": "#dd15c1e",
    "date": "Dec 25, 2026",
    "tag": "UI",
    "title": "Wire Theo's skills to keyboard, touch, and HUD",
    "highlights": [
      "Wire Theo's skills to keyboard, touch, and HUD",
      "Cache-bust fixed atlases: rename to -v2 filenames",
      "Add hybrid mobile battle HUD",
      "Fix grey matte boxes on Dragon-Oni, Theo, and Pebble atlases"
    ]
  },
  {
    "version": "#be41e0c",
    "date": "Dec 24, 2026",
    "tag": "NEW",
    "title": "Add remaining game data parts",
    "highlights": [
      "Add remaining game data parts",
      "Add Snake game: daily challenge, combos, share button, offline play",
      "Initial commit"
    ]
  }
];
