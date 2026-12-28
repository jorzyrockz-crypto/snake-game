// Auto-generated from git history by scripts/generate-updates.mjs on build.
// Do not edit manually — run `npm run updates:gen` or `npm run build`.
import type { UpdateEntry } from './updates';

export const GENERATED_UPDATES: readonly UpdateEntry[] = [
  {
    "version": "#665b3ca",
    "date": "Dec 28, 2026",
    "tag": "COMBAT",
    "title": "Survival arena ladder + Boss Rush gauntlet…",
    "highlights": [
      "Survival arena ladder + Boss Rush gauntlet rail: per-mode entry selectors wired to the start point",
      "Boss Rush follows its chapter (six lords, not six Samurai); entry runs: real start waves, reward curve, record gating, run log, one-shot record wipe",
      "Plan: mode-specific stage selectors (survival arena ladder, boss rush gauntlet rail)",
      "Dojo jump: request the hero state sheet in the menu (never preloaded), release it when the pose stops needing it"
    ]
  },
  {
    "version": "#200dfc3",
    "date": "Dec 27, 2026",
    "tag": "COMBAT",
    "title": "Yuki state sheet: the roster is complete,…",
    "highlights": [
      "Yuki state sheet: the roster is complete, all seven heroes",
      "Ren state sheet: sixth hero, one left",
      "Zeko state sheet: fifth hero, and the critical-idle row earns its keep",
      "Theo state sheet: fourth hero, brace still wins"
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
  }
];
