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
  },
  {
    "version": "#f0ef5eb",
    "date": "Dec 29, 2026",
    "tag": "COMBAT",
    "title": "Optimize Shadow Breath for mobile/tablet…",
    "highlights": [
      "Optimize Shadow Breath for mobile/tablet Android",
      "self-heal missing boss skill/body atlas art at draw sites",
      "Show the Abyss record on Chapter VII",
      "One gate for the Abyss: Story VII, no mode tile",
      "simplify Stage 2 Asura hazard rendering on mobile (richEffectsEnabled off)",
      "simplify Stage 3 DragonOni hazard rendering on mobile (richEffectsEnabled off)",
      "cache Stage 6 Arachnid hazard gradients and gate shadowBlur/strokes on richEffectsEnabled",
      "cache Stage 5 Kitsune hazard gradients and gate shadowBlur on richEffectsEnabled",
      "Close Boss Rush on the sovereign: seven fights, VII on the throne",
      "cache Stage 4 Demon God hazard gradients and gate shadowBlur/strokes on richEffectsEnabled",
      "boss death sprite dissolve strips use image dimensions on mobile",
      "scale PORTRAIT_BUST_CROPS coords on mobile for roster images",
      "Key the Abyss crest off its black plate",
      "state atlas cell sizing on mobile — death/jump frames showed all 4 at once",
      "cache Stage 3 hazard gradients and gate expensive hazard rendering on richEffectsEnabled",
      "Keep Chapter VII inside the panel on short screens"
    ]
  },
  {
    "version": "#283f782",
    "date": "Dec 28, 2026",
    "tag": "COMBAT",
    "title": "Regenerate the in-game changelog for the…",
    "highlights": [
      "Regenerate the in-game changelog for the VFX fallback pass",
      "Kurokage's procedural VFX only paint when the supplied sheet is missing",
      "Write down Lord 1's VFX sheet contract, and prove the ten sheets already exist",
      "Skills and projectiles measure to the drawn body, not the centre",
      "Big bosses get a silhouette hurt box, bosses stop being knocked out of reach, and the Awakened Form blink-steps",
      "Kurokage: stop being a statue — he closes, keeps moving, and takes 3x the bar to kill",
      "Abyss follows Hell: the Story's last step opens on Hell clears, and the overlay says so",
      "Kurokage: make the sovereign the hardest fight in the game, and ramp the Abyss into him",
      "Kurokage: decode the Awakened Form with the fight, and never draw him bodiless",
      "Abyss Mode is open by default on this branch; ?unlock=none still shows the real lock",
      "Dev unlock: ?unlock=abyss opens Abyss Mode for testing, ?unlock=none closes it",
      "SW manifest: register Kurokage's projection and skill atlases from the merge",
      "Drop the unused Survival copy alias",
      "Boss Rush enters like Survival: the rail is its loading screen, one shared entry loader",
      "Boss Rush selection: the hunter steps out of the column the boss takes, and comes back animating",
      "Boss figure: content-sized box so the pedestal lands on its feet, and match the hunter's scale"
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
      "Theo state sheet: fourth hero, brace still wins",
      "Vexa state sheet: third hero through the same two-minute path",
      "Hana state sheet: added through the normalizer, one config entry",
      "Make the state system hero-agnostic: lazy loading, normalizer, pose priority",
      "Stop flinching at boss intros: hurt pose gets its own clock",
      "Boss hits now shove the hero, and Lumi's knockback row lands",
      "Lumi states: correct the rows to the authored meanings",
      "Lumi state sheet: hurt, low HP and death from a second atlas",
      "Lumi state sheet: intake QC, game-scale preview, integration plan",
      "Cap the canvas loop: 60fps default, 30fps battery mode, idle results screen",
      "Unified settings: one gear + one dialog on every screen",
      "Add promo art set: key art, banner, itch cover, seven hero cards",
      "Cut per-frame render cost and add draw/sim timing to the FPS badge"
    ]
  },
  {
    "version": "#5317427",
    "date": "Dec 26, 2026",
    "tag": "AUDIO",
    "title": "Fix softlock after defeating a story boss…",
    "highlights": [
      "Fix softlock after defeating a story boss (stage-clear HUD race)",
      "Add mobile UI/UX audit with prioritized adjustment recommendations",
      "Add Hero #7 Hana (Sakura Arcanist) with transparent 4x4 VFX, skill icons, and tests",
      "Update Lumi sprite to supplied v2 fairy-archer sheet",
      "Add Boss Rush, Training Dojo & Lantern Defense modes, custom assets, side-scrolling & polish",
      "Fix crash on mobile/Android: TitleBackdropParticles pool mismatch in low mode",
      "Fix Android tablet loading: low-memory preload, timeouts, stage eviction & error boundary",
      "Editorial Stage Loading screen, Stage 1 boss preload & custom MP3 music support",
      "Editorial UI overhaul, Stage Selector, flying Victory stars, Pause & Graphics settings",
      "Add Back to Home link, fluid Home/Loading scaling, 2-tier loader, custom keybinds, audio mixer, louder BGM, auto-generated Updates card & 30 unique skill SFX",
      "Full-screen spotlight hero select, interactive skill preview, minions & dynamic 5-scene BGM",
      "Add title screen and ambient music",
      "Add 36 boss-clan minion & skill VFX sprite atlases (Sets 1-3)",
      "Fix boss skill timing windows, charge double-hit guard, and wall wave cleanup",
      "Start each Story chapter fresh with paused transition and cleared battlefield",
      "Spawn enemies from both left and right edges in Story and Survival"
    ]
  },
  {
    "version": "#dd15c1e",
    "date": "Dec 25, 2026",
    "tag": "COMBAT",
    "title": "Wire Theo's skills to keyboard, touch, and HUD",
    "highlights": [
      "Wire Theo's skills to keyboard, touch, and HUD",
      "Cache-bust fixed atlases: rename to -v2 filenames",
      "Add hybrid mobile battle HUD",
      "Fix grey matte boxes on Dragon-Oni, Theo, and Pebble atlases",
      "Lock in Pebble's automatic spec: Mossy Bulwark, 4.5s toss, Resonance",
      "Generate Theo skill VFX atlases (Barrage, Counter, Aegis, Awakening)",
      "Add hero 5: Theo, Spirit-Fist Prodigy, with pet Pebble",
      "Apply SB_B04 calibration: Demon God Story HP 600",
      "Add Boss 4: Demon God, Sovereign of the Eclipse (Stage 4)",
      "Apply SB_B03 calibration: Dragon-Oni Story HP 520; verify jump answers",
      "Add Dragon-Oni S1-S6 VFX atlases and wire per-skill effects",
      "Rebuild Shadow Breath production bundle",
      "Add Boss 3: Dragon-Oni, Warlord of the Cursed Storm (Stage 3)",
      "Add Victory stage-clear results screen with live run stats",
      "Apply SB_B02 calibration: Asura HP 480, spear gaps, flurry step-in",
      "Generate and wire Asura sprite sheet and S1-S6 VFX atlases"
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
