// Auto-generated from git history by scripts/generate-updates.mjs on build.
// Do not edit manually — run `npm run updates:gen` or `npm run build`.
import type { UpdateEntry } from './updates';

export const GENERATED_UPDATES: readonly UpdateEntry[] = [
  {
    "version": "#9b18b58",
    "date": "Jan 2, 2027",
    "tag": "UI",
    "title": "Hub header: brand mark now uses the app icon",
    "highlights": [
      "Hub header: brand mark now uses the app icon",
      "Stage 3 gets its own Dragon-Oni backdrop — no more shared shrine art",
      "Pad UI polish (MLBB-inspired): cooldown desaturation, bigger CD numerals, ring joystick finish",
      "Touch customization v2 (MLBB-inspired): per-button opacity, deadzone, floating stick, profiles, live battle editing"
    ]
  },
  {
    "version": "#7fc3805",
    "date": "Jan 1, 2027",
    "tag": "AUDIO",
    "title": "Touch audit fixes: bigger battle targets,…",
    "highlights": [
      "Touch audit fixes: bigger battle targets, slider thumbs, pinch guards",
      "Mobile title: two-column mode deck so cards never clip",
      "Mobile map minimized: one-row topbar, smaller pins, narrower drawer",
      "Mobile audit: Spirit Points sheet — pinned header/footer, rows scroll, 44px Close",
      "Give Jorux his own dossier backdrop instead of Vexa's",
      "Redraw Gwyn's S1, S3 and Ult skill icons to match the painterly basic + S2 set",
      "Gwyn SFX v2: full spec pass — basics, projectile, remnant/extract, clone slash/shatter/dissolve",
      "Fix Asta & Gwyn skill previews in the hero menu",
      "Gwyn SFX: synth recipes for skills, ult, and Soul Extraction cues",
      "Gwyn: full voice set (29 lines) + Soul Extraction voice hooks",
      "Asta SFX: synth recipes for skills, ult, and Clover Mote cues",
      "Asta: full finalized voice set (28 lines) + dash/clover/basic hooks",
      "Give Asta the established voice set (shared common-line takes)",
      "Mobile drawer mission card: real Claim button size + legible rewards",
      "Passive mark VFX atlases, tone-down pass, and menu fixes",
      "Mobile chapter drawer: near-full-height sheet + pinned Play on short landscape"
    ]
  },
  {
    "version": "#dac7ed8",
    "date": "Dec 31, 2026",
    "tag": "COMBAT",
    "title": "Swap in authored sprite sheets for Frost…",
    "highlights": [
      "Swap in authored sprite sheets for Frost Wisp and Ember Pup",
      "Phase 3: ambient quirk motes, proper Crane/Owl syncs, Owl spirit element",
      "Remove scratch pet pose generations",
      "Phase 2: six companions become real combat pets",
      "Remove scratch pet style-reference crops",
      "Phase 1: pet portraits and Sanctuary teaser cards",
      "Add pet companions plan: creative cute roster design",
      "Add unlock sounds and floating stat gains to the Skill Tree",
      "Give the Skill Tree real medallion visuals in hero colors",
      "Add mid-run monster gear drops with banked loot",
      "Consolidate figure actions into the right-hand column",
      "Port Skill Tree + unified notifications; float Skills/Stats buttons",
      "Move Armory and Pets to floating hero actions",
      "Use each fighter's dossier backdrop on their VS screen side",
      "Announcer callouts for arena duel win/lose",
      "Hide wave pill in arena duels; extend PvP versus loading screen"
    ]
  },
  {
    "version": "#b221ad9",
    "date": "Dec 30, 2026",
    "tag": "AUDIO",
    "title": "Jorux S1: use row-2 orb sprite for Azure…",
    "highlights": [
      "Jorux S1: use row-2 orb sprite for Azure Dragon Sphere in battle and preview (replace triple-head cell)",
      "Jorux ult: remove meteor shower layer, sequence-only dive/slam beats, governor grace during Sky Dragon Descent",
      "Jorux ult animated sequence: synced summon/dive/slam hero poses + arc, phase-anchored 16-frame VFX, P1-P3 i-frames, 250ms pull pulse, blue vignette + camera pan, finisher retimed to dive landing (0.8s)",
      "Jorux ult: anchor Sky Dragon Descent close to caster (220px ahead, caster lane) instead of enemy centroid",
      "Jorux new ult sheet: install 16-frame sequence atlas (vortex->dragon->dive->impact->embers) played piecewise across Sky Dragon Descent in battle + dossier preview",
      "Jorux ult angle: comets scream in diagonally (drift + tilt + vertical stretch + blue-fire streak trails), dragon pitches nose-down on the dive; dossier preview mirrored",
      "Jorux ult meteor shower: 14 blue-fire comets over wide spread, sky-dragon sweep-in + dive into the finisher slam, azure impact flashes, synced 14-tick comet audio",
      "Jorux S2 rush sync: serpent bolt now rides at dash speed (1550px/s, 0.3s) so the strike lands on pass-through instead of lagging behind the dash",
      "Jorux ult animation: starfall comets + centerpiece meteor now plunge from the sky with ease-in fall; portal tears open, crater erupts on impact",
      "Jorux dossier preview: play his real dragonfire VFX cells per slot (palm-dragon basic, orb->starburst, rush streak, triple heads, comet descent) instead of the shared generic ring",
      "Jorux full kit rebuild: Azure Dragon Sphere piercing orb + starburst, Coiling Dragon Rush dash w/ DR + wake pillars, Tri-Dragon Barrage lane heads, Sky Dragon Descent slam surge, Dragon Ki stacks + Azure Overdrive barrier/empowerment passive",
      "Jorux Azure re-skin: The Azure Dragon Fist dossier — Azure Dragon Sphere / Coiling Dragon Rush / Tri-Dragon Barrage / Sky Dragon Descent, Dragon-Fang Martial Arts basic, azure secondary + skill float-text palette, Dragon Ki HUD tooltips",
      "Jorux SFX recreated like other heroes: JORUX_SFX tuning spec + inline playSkill/playUltimate recipes, explode/ignition as standard public one-shots",
      "Jorux skill SFX: suction-launch cast, starburst detonation (now audible), dragon rush, tri-roar, comet hits + ult surge synths with sfx/jorux drop-in hooks",
      "Jorux voice set pt2: knockback/low-HP/death/victory lines recorded; kb cue wired to knockTimer rising edge; SOUNDS-README jorux row",
      "Jorux voice set pt1: Crimson Dragon Fist lines in new Zeko-style voice (select/intro/basic kiai/skills/ult/hurt) + basic-combo voice wiring, runtime cast-voice gate includes jorux"
    ]
  }
];
