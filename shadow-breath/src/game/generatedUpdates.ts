// Auto-generated from git history by scripts/generate-updates.mjs on build.
// Do not edit manually — run `npm run updates:gen` or `npm run build`.
import type { UpdateEntry } from './updates';

export const GENERATED_UPDATES: readonly UpdateEntry[] = [
  {
    "version": "#e381854",
    "date": "Dec 27, 2026",
    "tag": "COMBAT",
    "title": "Dojo duels end properly: generated YOU WIN…",
    "highlights": [
      "Dojo duels end properly: generated YOU WIN / YOU LOSE overlays, fight stops on death",
      "Dojo duel staging at the actual screen edges (as far apart as the view allows)",
      "Dojo card expands to 4 columns (348px): fills rows, pickers go 4-across",
      "Dojo HUD: pin score box to column 3; park Dojo card below measured hero plate"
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
