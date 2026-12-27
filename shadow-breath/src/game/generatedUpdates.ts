// Auto-generated from git history by scripts/generate-updates.mjs on build.
// Do not edit manually — run `npm run updates:gen` or `npm run build`.
import type { UpdateEntry } from './updates';

export const GENERATED_UPDATES: readonly UpdateEntry[] = [
  {
    "version": "#be9f180",
    "date": "Dec 27, 2026",
    "tag": "COMBAT",
    "title": "Spirit Lattice: freeze closest demons to…",
    "highlights": [
      "Spirit Lattice: freeze closest demons to LUMI on both sides (was: within radius of primary only)",
      "Spirit Lattice area indicator: markers show exactly which demons will be frozen (gold = 50% primary)",
      "Spirit Lattice rework: targets closest demons (any direction), freezes up to 5, split damage (closest 50%)",
      "Lumi Spirit Arrow: reach ~742px → ~902px, damage 14 → 11 as compensation"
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
