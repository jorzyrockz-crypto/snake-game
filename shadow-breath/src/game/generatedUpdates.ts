// Auto-generated from git history by scripts/generate-updates.mjs on build.
// Do not edit manually — run `npm run updates:gen` or `npm run build`.
import type { UpdateEntry } from './updates';

export const GENERATED_UPDATES: readonly UpdateEntry[] = [
  {
    "version": "#387680b",
    "date": "Dec 27, 2026",
    "tag": "COMBAT",
    "title": "Dojo duel polish: canvas-end staging, clean…",
    "highlights": [
      "Dojo duel polish: canvas-end staging, clean stage before the pan, winner keeps animating, transparent emblems, duel stats",
      "Dojo duel intro: camera pan player to enemy and back, fighters pinned to screen edges, card closes at count-in",
      "Dojo: summoning a new duel resets the player skill countdowns",
      "Dojo duels end properly: generated YOU WIN / YOU LOSE overlays, fight stops on death"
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
  }
];
