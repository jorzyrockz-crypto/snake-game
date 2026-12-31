// Auto-generated from git history by scripts/generate-updates.mjs on build.
// Do not edit manually — run `npm run updates:gen` or `npm run build`.
import type { UpdateEntry } from './updates';

export const GENERATED_UPDATES: readonly UpdateEntry[] = [
  {
    "version": "#03630ab",
    "date": "Dec 31, 2026",
    "tag": "COMBAT",
    "title": "Add Shadow Arena PvP, VS & Pause redesigns,…",
    "highlights": [
      "Add Shadow Arena PvP, VS & Pause redesigns, Armory, Pets, Missions, and balance updates",
      "Cache-bust Yuki's redrawn skill icons (yukiicon2)",
      "Refresh Yuki's skill icons to match her updated kit",
      "Fix Yuki shrinking during Glacial Nova",
      "Adjust Yuki to the Frostblade spec: Frostbite & Shatter kit",
      "Integrate Yuki Glacial Nova ult sheet as dedicated 16-frame atlas",
      "Integrate Yuki combined projectile sheet v4, retire v3 effect atlases",
      "Integrate new Yuki skills sprite sheet (frostblade v3, 6 rows)",
      "Seed touch layout per device: Large on desktop, Compact on mobile",
      "Fix default touch layout properly: diagonal chain as default offsets",
      "Remove dark fringe border from Yuki v3 skill sheets",
      "Make diagonal combat-cluster chain the default touch layout",
      "Yuki skill art redraw: painterly icy-blue v3 sheets for Frost Crescent, Glacial Spire, Blizzard Tempest and Glacial Nova (2048 desktop + 1024 mobile, frame layout/anchors preserved)",
      "Add Impeccable PRODUCT.md, refreshed DESIGN.md, and design.json sidecar",
      "Desktop perf: stop mid-game sprite downgrade — 180-frame governor + full recovery, desktop scale floor/Crisp preserve, always-on shadowBlur budget, medium battle smoothing, no backdrop blur over canvas, fine-pointer low-memory exemption, optimized Jorux sheets (true 1024 mobile variants)",
      "Rebuild production dist bundle and sw-manifest for World Map, Episodes, Missions & Jorux"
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
  }
];
