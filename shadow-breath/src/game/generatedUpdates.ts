// Auto-generated from git history by scripts/generate-updates.mjs on build.
// Do not edit manually — run `npm run updates:gen` or `npm run build`.
import type { UpdateEntry } from './updates';

export const GENERATED_UPDATES: readonly UpdateEntry[] = [
  {
    "version": "#0d8bfce",
    "date": "Dec 27, 2026",
    "tag": "COMBAT",
    "title": "Dojo: hide survival/wave objective pill +…",
    "highlights": [
      "Dojo: hide survival/wave objective pill + mobile stage readout in training (not needed there)",
      "Hard reaction 0.15s -> 0.19s (human-range; aim-lead/punish/whiff carry Hard)",
      "Dojo sparring tiers as behaviour: true-hero numbers, reaction/aim/kite/punish/ult/whiff knobs",
      "PvP prep v4: clones mark the player (Ren Ignite, Zeko Static, Lumi Threads, Theo Earth Mark) + Ward purifies all"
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
