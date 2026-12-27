// Auto-generated from git history by scripts/generate-updates.mjs on build.
// Do not edit manually — run `npm run updates:gen` or `npm run build`.
import type { UpdateEntry } from './updates';

export const GENERATED_UPDATES: readonly UpdateEntry[] = [
  {
    "version": "#7c3e8ab",
    "date": "Dec 27, 2026",
    "tag": "NEW",
    "title": "Re-encode oversized lossy WebPs at q90…",
    "highlights": [
      "Re-encode oversized lossy WebPs at q90 (18.2MB -> 6.7MB on 6 files)",
      "Re-encode lossless WebPs lossy q90 (111MB -> 40MB) + optimize script & guard",
      "Phone backdrop variants: 2/3-size WebPs cut decode RAM and load cost",
      "Smoothness pass: capped sprite particles, cached text/bg gradients, allocation-free passes"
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
