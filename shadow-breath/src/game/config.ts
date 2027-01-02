import type {
  AtlasDefinition,
  AtlasSkillEffectKind,
  BackdropId,
  BackgroundDefinition,
  BossId,
  CharacterConfig,
  CharacterId,
  DojoHeroDifficulty,
  DemonAsset,
  EffectAtlasDefinition,
  EnemyKind,
  GameMode,
  HanaAtlasEffectKind,
  HanaBoltVfxKind,
  HanaSkill,
  JoruxSkill,
  MinionId,
  MinionTier,
  RenEffectKind,
  RenSkill,
  SkillDefinition,
  SkillId,
  StageDefinition,
  StateAtlasDefinition,
  AsuraBossAttackKind,
  DemonGodBossAttackKind,
  KitsuneBossAttackKind,
  ArachnidBossAttackKind,
  DragonOniBossAttackKind,
  SamuraiBossAttackKind,
  KurokageBossAttackKind,
  MiniBossId,
  YukiEffectKind,
  YukiSkill,
  LumiArrowVfxKind,
  LumiAtlasEffectKind,
  LumiSkill,
  TheoSkill,
  GrimmVfxKind,
  PebbleVfxKind,
  TheoAtlasEffectKind,
  VexaAtlasEffectKind,
  VexaBoltVfxKind,
  VexaSkill,
  ZekoAtlasEffectKind,
  ZekoSkill,
} from './types';

export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;
/** Extra horizontal side-scrolling wing added on each side during mob waves & Survival (total 1600 px). */
export const SIDE_SCROLL_PAD = 320;
export const GROUND_BASE = 365;
export const LANE_GAP = 52;
/** Lane-swap hop (cosmetic): duration (s) the sprite glides to the new lane
 *  and peak lift (px). Gameplay lane/hit-detection switch instantly — only
 *  the drawn Y and pose lag, borrowing the jump row (side-scrollers read
 *  'up a lane' as a hop; the dedicated jump is rarely pressed). */
export const LANE_HOP_DURATION = 0.22;
export const LANE_HOP_HEIGHT = 24;
/** Post-dash speed boost: peak bonus fraction (0.45 = +45% speed) decaying
 *  linearly to 0 over DASH_BOOST_DURATION seconds; refreshed by each dash. */
export const DASH_BOOST_DURATION = 5;
export const DASH_BOOST_PEAK = 0.45;
export const STORY_CHAPTERS = 6;
export const SAVE_KEY = 'shadow-breath-save-v1';

export const CHARACTERS: Record<CharacterId, CharacterConfig> = {
  yuki: {
    id: 'yuki',
    name: 'Yuki',
    petId: 'frost-wisp',
    className: 'Frostblade',
    age: 25,
    asset: 'yuki',
    cellSize: 512,
    atlasSize: 2048,
    hp: 80,
    speed: 220,
    damage: 14,
    range: 108,
    color: '#8de7ff',
    secondary: '#e0f8ff',
    ultimate: 'Glacial Nova (Shadow Burst)',
    description: 'Chain katana slashes, chill demons, and unleash glacial shadow arts.',
    skillDescription: 'Crescent · Spire · Tempest · Nova',
  },
  ren: {
    id: 'ren',
    name: 'Ren',
    petId: 'ember-pup',
    className: 'Flame Striker',
    age: 23,
    asset: 'ren',
    cellSize: 512,
    atlasSize: 2048,
    hp: 92,
    speed: 240,
    damage: 18,
    range: 114,
    color: '#ffad66',
    secondary: '#ffe0a3',
    ultimate: 'Solar Inferno (Shadow Burst)',
    description: 'Chain Ember Slashes, stack Ignite, and detonate it with dragon fire.',
    skillDescription: 'Lunge · Wheel · Dragon · Inferno',
  },
  zeko: {
    id: 'zeko',
    name: 'Zeko',
    petId: 'spark-kit',
    className: 'Thunder-Spark Assassin',
    age: 19,
    asset: 'zeko',
    cellSize: 512,
    atlasSize: 2048,
    // Balanced prototype values: fragile, fast, and built around tempo.
    // SB_Stage1 §5: 105 HP (was 90) so Zeko clears alongside the roster.
    hp: 84,
    speed: 270,
    damage: 14,
    range: 102,
    color: '#67e8f9',
    secondary: '#f6d58a',
    ultimate: 'Tempest Fang Overdrive (Shadow Burst)',
    description: 'A storm-kin imp with dual lightning daggers, chain reactions, and blinding speed — every hit he lands, blade or skill, feeds his Momentum and makes him faster.',
    skillDescription: 'Volt Dash · Stormbell · Barrage · Overdrive',
  },
  lumi: {
    id: 'lumi',
    name: 'Lumi',
    petId: 'lotus-moth',
    className: 'Spirit Weaver',
    age: 140,
    asset: 'lumi',
    cellSize: 512,
    atlasSize: 2048,
    // Fragile long-range marksman: trades HP and close-up power for reach and utility.
    hp: 66,
    speed: 235,
    // Visual-only, like Theo: she draws at 0.85 so the tiny guardian-spirit
    // read survives her Ethereal Flight hover. Hers scales about her hovering
    // centre instead of pinning to the lane (see drawPlayer) — she flies, so
    // there is no ground line to keep. Hurtbox/reach/VFX/pet stay 1.0.
    renderScale: 0.85,
    // SB_B10: 16 -> 20. Extra HP changed nothing for Lumi (she loses the
    // damage race, not attrition); +25% basic damage is the lever.
    damage: 16,
    range: 215,
    color: '#8be9e2',
    secondary: '#f9c5d5',
    ultimate: 'Celestial Soul Weaver (Shadow Burst)',
    description: 'A guardian spirit archer: her arrows plant Spirit Flowers on demons, the Lattice freezes the closest pack and shatters, and the Phoenix rains lances from the sky.',
    skillDescription: 'Bloom Barrage · Spirit Lattice · Faerie Ward',
  },
  theo: {
    id: 'theo',
    name: 'Theo',
    className: 'Spirit-Fist Prodigy',
    age: 14,
    asset: 'theo',
    cellSize: 512,
    atlasSize: 2048,
    // Visual-only: the 2K atlas ships untouched at full resolution, but his
    // body sprite is drawn at 0.85 (feet anchored on the lane line) so the
    // silhouette reads as the 14-year-old he is. Collision, his 148 melee
    // reach, the S3 Aegis shield, the Earth Mark VFX and Pebble all keep 1.0.
    renderScale: 0.85,
    // Frontline companion brawler: the roster's tankiest hunter, mid-reach
    // spirit-fists, lower burst speed than Zeko. Ships with Pebble the pet.
    hp: 100,
    speed: 232,
    damage: 15,
    range: 148,
    color: '#34d399',
    secondary: '#a7f3d0',
    ultimate: 'Colossal Golem Awakening (Shadow Burst)',
    description: 'A mountain-shrine prodigy whose floating Spirit-Fists and guardian Pebble guard the line.',
    skillDescription: 'Barrage · Counter · Aegis · Awakening',
    petId: 'pebble',
  },
  vexa: {
    id: 'vexa',
    name: 'Vexa',
    className: 'Mirage Trickster',
    age: 28,
    asset: 'vexa',
    cellSize: 512,
    atlasSize: 2048,
    // High-mobility skirmisher: fragile-ish, fast (plus Grimm's +6% bonded
    // speed), mid-range hex bolts. Ships with Grimm the shadow-cat pet.
    hp: 78,
    speed: 252,
    // SB_B10: 15 -> 21 (+6). Cleanest single change: 58% -> 85% in the
    // narrow arena; Vexa behaves like a normal hero (damage works).
    damage: 17,
    range: 205,
    color: '#a855f7',
    secondary: '#e9d5ff',
    ultimate: 'Phantom Eclipse (Shadow Burst)',
    description: 'A sly shadow-hex illusionist whose crescent staff, mirage decoys, and Grimm the shadow-cat misdirect the hunt.',
    skillDescription: 'Blink · Sweep · Mirrors · Eclipse',
    petId: 'grimm',
  },
  hana: {
    id: 'hana',
    name: 'Hana',
    petId: 'petal-crane',
    className: 'Sakura Arcanist',
    age: 110,
    asset: 'hana',
    cellSize: 512,
    atlasSize: 2048,
    hp: 82,
    speed: 236,
    damage: 13,
    // SB_B10: 340 -> 200. At 340 she was 100% at either arena width; the
    // cut forces her to fight at mid-range like the rest of the roster.
    range: 200,
    color: '#f472b6',
    secondary: '#fde68a',
    ultimate: 'Thousand-Petal Eclipse (Shadow Burst)',
    description: 'A radiant sakura mage whose crystal staff weaves pulling petal snares, sweeping starlight ribbons, and an origami crane.',
    skillDescription: 'Snare · Ribbon · Bloom · Eclipse',
  },
  jorux: {
    id: 'jorux',
    name: 'Jorux',
    petId: 'ruby-owl',
    className: 'The Azure Dragon Fist',
    age: 25,
    asset: 'jorux',
    cellSize: 512,
    atlasSize: 2048,
    hp: 77,
    speed: 228,
    damage: 14,
    range: 240,
    color: '#dc2626',
    secondary: '#38bdf8',
    ultimate: 'Sky Dragon Descent (Shadow Burst)',
    description: 'Jorux wears the crimson sash of a borderland demon hunter, but the power burning inside him is pure azure lightning-flame — the unbound spirit of an ancient sky-dragon he tamed bare-handed. Refusing blades or staves, he channels the dragon’s ki directly through his fists and kicks, sending glowing blue spirit-dragons tearing across the battlefield.',
    skillDescription: 'Sphere · Rush · Barrage · Descent',
  },
  asta: {
    id: 'asta',
    name: 'Asta',
    className: 'The Verdant Mender',
    age: 21,
    asset: 'astaAction',
    cellSize: 512,
    atlasSize: 2048,
    hp: 75,
    speed: 224,
    damage: 11,
    range: 340,
    color: '#4ade80',
    secondary: '#f6d58a',
    ultimate: 'Sanctuary of the First Bloom',
    description: 'A gentle woodland apothecary and elf herbalist who followed the spreading corruption out of the ancient groves to keep warriors alive. Tending wounds with bottled emerald elixirs, living ivy, and clover-blessed wind magic, she stays warm even in dense demon waves.',
    skillDescription: 'Tonic · Vine Ward · Breeze · Sanctuary',
  },
  gwyn: {
    id: 'gwyn',
    name: 'Gwyn',
    className: 'The Pale Monarch',
    age: 22,
    asset: 'gwynAction',
    cellSize: 512,
    atlasSize: 2048,
    hp: 75,
    speed: 238,
    damage: 13,
    range: 195,
    color: '#22d3ee',
    secondary: '#fbbf24',
    ultimate: 'Command: Arise — Legion of Ash',
    description: 'Fall once to the demons, and you are gone. Fall before Gwyn, and your war just begins. Wielding the Ossuary Lantern-Scythe, he crushes waves with telekinetic authority, blinks through ink-black pools, expands a pale domain, and commands a rising legion of Shadow Soldiers.',
    skillDescription: 'Authority · Exchange · Domain · Arise',
  },
};

/**
 * Second-sheet state atlases. Frames are 512px cells in a 4×4 grid, normalized
 * to the base sheet's ground baseline (art bottom 18–21px above the cell edge,
 * art centred) so a state swap never makes the hero hop.
 *
 * Consequence for row 0 (`air`): the cells are poses only, not travel. The jump
 * is authored as crouch, rise, apex, fall, but every frame is ground-locked —
 * measured foot positions across row 0 vary by 1–15px — so anyone drawing it as
 * a jump has to supply the vertical arc themselves.
 *
 * Lumi's rows, as authored: 0 jump (push-off → rise → apex → fall) · 1 knockback
 * (she is knocked down) · 2 low HP / critical idle · 3 death, where she fades
 * out and the spirit leaves.
 */
export const STATE_ATLASES: Partial<Record<CharacterId, StateAtlasDefinition>> = {
  lumi: {
    asset: 'lumiStates',
    file: 'lumi-states.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    rowMap: { air: 0, knock: 1, lowHp: 2, death: 3 },
  },
  hana: {
    asset: 'hanaStates',
    file: 'hana-states.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    // Same authored order as Lumi: standing/air, hit and thrown back, kneeling
    // critical idle, then the collapse and the petals leaving.
    rowMap: { air: 0, knock: 1, lowHp: 2, death: 3 },
  },
  vexa: {
    asset: 'vexaStates',
    file: 'vexa-states.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    // Authored order: standing, hit and thrown, critical idle, then the fall —
    // hat knocked off, face down, and the mirage dissipating.
    rowMap: { air: 0, knock: 1, lowHp: 2, death: 3 },
  },
  theo: {
    asset: 'theoStates',
    file: 'theo-states.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    // Authored order: gauntlet guard, hit and thrown, winded critical idle
    // (clutching the arm, then kneeling), then the knockout. His Seismic
    // Counter brace still outranks all of it through heroPoseOverride.
    rowMap: { air: 0, knock: 1, lowHp: 2, death: 3 },
  },
  zeko: {
    asset: 'zekoStates',
    file: 'zeko-states.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    // Authored order: crackling stance, hit and thrown, winded critical idle
    // (clutching the chest, then kneeling in his own smoke), then the fall —
    // sword dropped, and the storm going out of him.
    rowMap: { air: 0, knock: 1, lowHp: 2, death: 3 },
  },
  ren: {
    asset: 'renStates',
    file: 'ren-states.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    // Authored order: blade stance, hit and driven back, breathing hard
    // critical idle (then down on one knee with the sword planted), and the
    // fall — the blade leaving his hand as the cape settles over him.
    rowMap: { air: 0, knock: 1, lowHp: 2, death: 3 },
  },
  yuki: {
    asset: 'yukiStates',
    file: 'yuki-states.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    // Authored order: kiting stance, hit and thrown, winded critical idle
    // (then kneeling), and the fall — the katana coming to rest beside her.
    rowMap: { air: 0, knock: 1, lowHp: 2, death: 3 },
  },
  jorux: {
    asset: 'joruxStates',
    file: 'jorux-states.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    // Authored order: hurt recoil in the air, hit and thrown to the ground,
    // kneeling critical idle, then the collapse.
    rowMap: { air: 0, knock: 1, lowHp: 2, death: 3 },
  },
  asta: {
    asset: 'astaStates',
    file: 'asta-states-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    // Authored order: R1 Celebrate, R2 Knock Back, R3 Low HP, R4 Death.
    rowMap: { air: 1, knock: 1, lowHp: 2, death: 3 },
  },
  gwyn: {
    asset: 'gwynStates',
    file: 'gwyn-states-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    // Authored order: R1 Celebrate, R2 Knock Back, R3 Low HP, R4 Death.
    rowMap: { air: 0, knock: 1, lowHp: 2, death: 3 },
  },
};

export const ATLASES: Record<CharacterId, AtlasDefinition> = {
  yuki: {
    asset: 'yuki',
    file: 'yuki-frostblade-spritesheet-v3.webp',
    width: 2048,
    height: 3072,
    columns: 4,
    rows: 6,
    cellSize: 512,
    // Rows 0-1 (idle/run) carried over from v2; row 2 basics + Frost
    // Crescent casts, row 3 Glacial Nova ult, row 4 Glacial Spire casts,
    // row 5 Blizzard Tempest casts (skill rows picked in renderer).
    rowMap: { idle: 0, run: 1, attack: 2, special: 3 },
  },
  ren: {
    asset: 'ren',
    file: 'ren-flame-striker-spritesheet-v3.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    rowMap: { idle: 0, run: 1, attack: 2, special: 3 },
  },
  zeko: {
    asset: 'zeko',
    file: 'zeko-thunder-spark-spritesheet-v3.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    rowMap: { idle: 0, run: 1, attack: 2, special: 3 },
  },
  theo: {
    asset: 'theo',
    file: 'theo-spirit-fist-spritesheet-v2.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    rowMap: { idle: 0, run: 1, attack: 2, special: 3 },
  },
  lumi: {
    asset: 'lumi',
    // Supplied v2 fairy-archer sheet: genuine alpha, rows normalized to a
    // common ~96% cell baseline (idle hover / flying run / bow aim / casting).
    file: 'lumi-spirit-weaver-spritesheet-v2.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    rowMap: { idle: 0, run: 1, attack: 2, special: 3 },
  },
  vexa: {
    asset: 'vexa',
    // Supplied 2048² witch sheet, built from its real alpha (4×4, cell 512).
    // Rows: idle 0-3 / run 4-7 / attack-orb & crescent 8-11 / special mirage
    // crystals, afterimages and mirror doubles 12-15. drawVexaFallback stays as
    // the load-failure path.
    file: 'vexa-mirage-trickster-spritesheet.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    rowMap: { idle: 0, run: 1, attack: 2, special: 3 },
  },
  hana: {
    asset: 'hana',
    file: 'hana-sakura-arcanist-spritesheet-v2.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    rowMap: { idle: 0, run: 1, attack: 2, special: 3 },
  },
  jorux: {
    asset: 'jorux',
    file: 'jorux_spritesheet.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    rowMap: { idle: 0, run: 1, attack: 2, special: 3 },
  },
  asta: {
    asset: 'astaAction',
    file: 'asta-action-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    // Authored order: R1 Idle, R2 Run, R3 Jump & Air, R4 Vital Bolt basic attack.
    rowMap: { idle: 0, run: 1, attack: 3, special: 3 },
  },
  gwyn: {
    asset: 'gwynAction',
    file: 'gwyn-action-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    // Authored order: R1 Idle, R2 Run, R3 Jump, R4 Basic Attack (Phantom Reap).
    rowMap: { idle: 0, run: 1, attack: 3, special: 3 },
  },
};

export const BACKGROUNDS: Record<BackdropId, BackgroundDefinition> = {
  // Keep the original key for the forest so existing asset diagnostics remain useful.
  forest: { asset: 'background', file: 'forest-stage.webp', width: 2688, height: 1512 },
  shrine: { asset: 'shrineBackground', file: 'boss-1-shrine-backdrop.webp', width: 2688, height: 1512 },
  // Stage 3 used to fall back to the Stage 1 shrine art, so the Dragon-Oni's
  // arena looked like the Samurai's. His own backdrop now: a storm-lit peak
  // temple coiled by a stone dragon, crescent moon and violet lightning —
  // the palette of his accent (#a78bfa) and of his rain/mist backdrop particles.
  dragonPeak: { asset: 'dragonPeakBackground', file: 'boss-3-dragon-peak-backdrop.webp', width: 1920, height: 1080 },
  infernoFortress: { asset: 'infernoBackground', file: 'boss-2-inferno-backdrop.webp', width: 2688, height: 1512 },
  bloodCitadel: { asset: 'bloodCitadelBackground', file: 'boss-4-blood-citadel-backdrop.webp', width: 1920, height: 1080 },
  // NOTE: the supplied backdrop jpeg failed to load into the workspace (attachment
  // storage limit) — drop the converted webp at this path to swap it in.
  kitsuneShrine: { asset: 'kitsuneShrineBackground', file: 'boss-5-kitsune-shrine-backdrop.webp', width: 1920, height: 1080 },
  webbedCavern: { asset: 'webbedCavernBackground', file: 'boss-6-webbed-cavern-backdrop.webp', width: 2688, height: 1512 },
  throneOfSixSeals: { asset: 'throneSixSealsBackground', file: 'lord-1-throne-six-seals-backdrop.webp', width: 2688, height: 1512 },
};

/**
 * Dedicated Endless Survival arenas (1920x1080 WebP) cycling every 6 waves,
 * ordered for high figure-ground color contrast against each wave's boss.
 */
export const LANTERN_SHRINE_BACKGROUND: BackgroundDefinition = {
  asset: 'lanternShrineBackground',
  file: 'lantern-shrine-bg.webp',
  width: 1600,
  height: 900,
};

/** Per-hunter menu backdrop art (MainMenu crossfade layer; also declared in the boot checklist). */
export const HUNTER_BACKDROPS: Record<CharacterId, string> = {
  yuki: 'survival-5-frozen-abyss.webp',
  ren: 'boss-2-inferno-backdrop.webp',
  zeko: 'survival-2-tempest-bridge.webp',
  lumi: 'boss-5-kitsune-shrine-backdrop.webp',
  theo: 'survival-1-ash-colosseum.webp',
  vexa: 'boss-4-blood-citadel-backdrop.webp',
  hana: 'lantern-shrine-bg.webp',
  // Jorux gets his own backdrop: he used to share Vexa's blood citadel, so the
  // two dossiers looked like the same place. A mountain sky-terrace above a
  // sea of clouds, an azure spirit-dragon and crimson banners — his own
  // palette, and a composition no other hunter's backdrop uses.
  jorux: 'jorux-sky-dragon-backdrop.webp',
  asta: 'forest-stage.webp',
  gwyn: 'survival-3-bone-graveyard.webp',
};

export const SURVIVAL_BACKGROUNDS: readonly BackgroundDefinition[] = [
  { asset: 'survivalFrozenAbyss', file: 'survival-5-frozen-abyss.webp', width: 1920, height: 1080 }, // W1 Samurai (crimson on cyan-blue ice)
  { asset: 'survivalTempestBridge', file: 'survival-2-tempest-bridge.webp', width: 1920, height: 1080 }, // W2 Asura (orange flame on teal storm)
  { asset: 'survivalAshColosseum', file: 'survival-1-ash-colosseum.webp', width: 1920, height: 1080 }, // W3 Dragon Oni (purple/magenta on warm copper)
  { asset: 'survivalBoneGraveyard', file: 'survival-3-bone-graveyard.webp', width: 1920, height: 1080 }, // W4 Demon God (crimson eclipse on cool silver moon)
  { asset: 'survivalVoidRift', file: 'survival-4-void-rift.webp', width: 1920, height: 1080 }, // W5 Kitsune (bright white/coral glow on dark void)
  { asset: 'survivalEclipseCrucible', file: 'survival-6-eclipse-crucible.webp', width: 1920, height: 1080 }, // W6 Arachnid (violet runes on warm gold corona)
];

export const SURVIVAL_ARENA_NAMES: readonly string[] = [
  'Frozen Abyss',
  'Tempest Bridge',
  'Ashen Colosseum',
  'Obsidian Bonefield',
  'Shattered Void Rift',
  'Eclipse Crucible',
];

export function survivalArenaNameFor(wave: number): string {
  const normalized = Math.max(1, Math.floor(wave));
  return SURVIVAL_ARENA_NAMES[(normalized - 1) % SURVIVAL_ARENA_NAMES.length];
}

/**
 * One line per arena, indexed the same way as the names. The story definitions'
 * subtitles belong to chapters (Cherry Blossom Shrine), not to arenas, so the
 * Survival entrance needs its own copy. Keep each line short enough to sit on one
 * row at 360px landscape.
 */
export const SURVIVAL_ARENA_BLURBS: readonly string[] = [
  'The ice keeps what it kills.',
  'Cross it before the storm crosses you.',
  'The crowd is quiet. The sand is not.',
  'Something under the floor is counting your steps.',
  'The ground here is a suggestion.',
  'Last light. First blood.',
];

export function survivalArenaBlurbFor(wave: number): string {
  const normalized = Math.max(1, Math.floor(wave));
  return SURVIVAL_ARENA_BLURBS[(normalized - 1) % SURVIVAL_ARENA_BLURBS.length];
}

export const YUKI_SKILLS: Record<YukiSkill, SkillDefinition> = {
  frostCrescent: {
    name: 'Frost Crescent',
    description: 'A piercing crescent of ice that races down the lane, chilling every demon it touches and shoving lesser demons back.',
    key: 'U / 1',
    cooldown: 6.5,
    castDuration: 0.42,
    hitAt: 0.07,
    damage: 21,
  },
  glacialSpire: {
    name: 'Glacial Spire',
    description: 'Five ice spires erupt in a line ahead of Yuki, launching demons skyward under 2 stacks of Chilled.',
    key: 'I / 2',
    cooldown: 9,
    castDuration: 0.72,
    hitAt: 0.1,
    damage: 16,
  },
  blizzardTempest: {
    name: 'Blizzard Tempest',
    description: 'A three-second blizzard swirls around Yuki, shredding nearby demons while she gains a Hexagonal Ice Barrier.',
    key: 'O / 3',
    cooldown: 12,
    castDuration: 0.32,
    hitAt: 0.06,
    // -20% skill damage pass (was 20).
    damage: 16,
  },
};

/**
 * Yuki's Frostbite identity: her hits stack Chilled (max 5, 6s). Each stack
 * slows movement and attack speed by 8%; at 5 stacks the demon freezes
 * solid. Striking a frozen demon shatters the ice around it and her crits
 * bite 35% deeper into frozen targets. Blizzard Tempest raises a Hexagonal
 * Ice Barrier (15% max HP, -20% damage taken) for 4s.
 */
export const YUKI_FROSTBITE = {
  maxStacks: 5,
  chillDuration: 6,
  slowPerStack: 0.08,
  freezeDuration: 1.5,
  critChance: 0.1,
  critMultiplier: 1.5,
  shatterCritBonus: 0.18,
  shatterBurstDamage: 6,
  shatterBurstRadius: 95,
  spireLaunchDuration: 0.45,
  spireLaunchHeight: 44,
  spireStun: 0.55,
  spireBossStun: 0.25,
  barrierDuration: 4,
  barrierHpPct: 0.08,
  barrierDamageReductionPct: 0.1,
  novaTouchdownAt: 0.88,
  novaDuration: 1.76,
} as const;

export const REN_SKILLS: Record<RenSkill, SkillDefinition> = {
  blazingLunge: {
    name: 'Blazing Lunge',
    description: 'Ren lunges forward in a burning rush, igniting every demon he crashes through.',
    key: 'U / 1',
    cooldown: 3,
    castDuration: 0.5,
    hitAt: 0.06,
    damage: 24,
  },
  flameWheel: {
    name: 'Flame Wheel',
    description: 'A spinning wheel of flame surrounds Ren, burning anything that closes in.',
    key: 'I / 2',
    cooldown: 6,
    castDuration: 0.72,
    hitAt: 0.1,
    damage: 19,
  },
  dragonsBreath: {
    name: 'Dragon’s Breath',
    description: 'Ren breathes a cone of dragon fire that sets clusters of demons ablaze.',
    key: 'O / 3',
    cooldown: 8.5,
    castDuration: 0.65,
    hitAt: 0.08,
    damage: 10,
  },
};

export const ZEKO_SKILLS: Record<ZekoSkill, SkillDefinition> = {
  voltDash: {
    name: 'Volt Dash',
    description: 'Dashes through demons with 0.35s of invulnerability, cutting 24 down the line and slamming 2 Static on what it passes. Feeds Momentum; clipping a demon that is already marked refunds 30% of the dash.',
    key: 'U / 1',
    // 2.8 -> 2.0: the dash is his only defensive tool (0.35s of i-frames over a
    // 0.3s body), so at 2.8s he was inside every enemy's reach with nothing to
    // spend. Shortest reach in the roster + no sustain is why he was the only
    // hunter who died in the balance harness; the answer was more uptime on the
    // one tool that gets him out, not more HP.
    cooldown: 2.0,
    castDuration: 0.48,
    hitAt: 0.06,
    damage: 19,
  },
  stormbellSpin: {
    name: 'Stormbell Spin',
    description: 'He leaves the floor and flips, dropping the storm into his own lane: 8 a pulse for 0.9s and +1 Static a hit, invulnerable throughout. Nothing under him is safe — nothing in the next lane is touched.',
    key: 'I / 2',
    cooldown: 5.5,
    castDuration: 0.9,
    hitAt: 0.1,
    damage: 8,
  },
  cracklingBarrage: {
    name: 'Crackling Barrage',
    description: 'Four arcs lance out both ways and chain up to 4 demons each for 14. They burn enemy shots out of the air, shove demons back 12px, and slow them for 2.5s.',
    key: 'O / 3',
    cooldown: 7,
    castDuration: 0.62,
    hitAt: 0.08,
    damage: 14,
  },
};

export const LUMI_SKILLS: Record<LumiSkill, SkillDefinition> = {
  spiritBloomBarrage: {
    name: 'Spirit Bloom Barrage',
    description: 'A volley of spirit arrows blooms outward, peppering demons at range — its detonation harvests their Spirit Flowers for bonus damage.',
    key: 'U / 1',
    cooldown: 5.5,
    castDuration: 0.32,
    hitAt: 0.08,
    // Per-arrow tick; the frame-8 lotus detonation adds SPIRIT_BLOOM_BARRAGE.detonateDamage.
    damage: 7,
  },
  spiritLattice: {
    name: 'Spirit Lattice',
    description: 'Lumi weaves a lattice that snares the closest demons — freezing up to five at once — splitting its damage between them, the closest taking half; the shatter cashes the primary’s flowers for bonus damage.',
    key: 'I / 2',
    cooldown: 8.5,
    castDuration: 0.28,
    hitAt: 0.06,
    // Frame-3 bind; the frame-9 shatter adds SPIRIT_THREAD.latticeShatterPerStack per stack.
    damage: 10,
  },
  faerieWard: {
    name: 'Faerie Ward',
    description: 'A faerie dome shields Lumi and mends her wounds — and instantly blasts nearby demons back to bow range.',
    key: 'O / 3',
    cooldown: 11,
    castDuration: 0.16,
    hitAt: 0.05,
    damage: 13,
  },
};

export const THEO_SKILLS: Record<TheoSkill, SkillDefinition> = {
  spiritFistBarrage: {
    name: 'Spirit Fist Barrage',
    description: 'Theo’s spirit fists pound everything in front of him in a relentless flurry.',
    key: 'U / 1',
    cooldown: 5,
    castDuration: 0.45,
    hitAt: 0.08,
    // Per-tick flurry damage; the frame-10 finisher uses SPIRIT_FIST_BARRAGE.finisherDamage.
    damage: 5,
  },
  seismicCounter: {
    name: 'Seismic Counter',
    description: 'Brace: the next hit Theo blocks is negated and answered with a counter-slam.',
    key: 'I / 2',
    cooldown: 7,
    castDuration: 0.3,
    hitAt: 0.05,
    damage: 24,
  },
  earthAegis: {
    name: 'Earth-Spirit Aegis',
    description: 'Theo raises an earthen aegis shield that drinks damage before it reaches him.',
    key: 'O / 3',
    cooldown: 10,
    castDuration: 0.4,
    hitAt: 0.1,
    damage: 0,
  },
};

export const VEXA_SKILLS: Record<VexaSkill, SkillDefinition> = {
  shadowBlink: {
    name: 'Shadow Blink',
    description: 'Vexa blinks through shadow to a new spot, dealing pass-through damage as she goes.',
    key: 'U / 1',
    cooldown: 6,
    castDuration: 0.35,
    hitAt: 0.05,
    damage: 6, // pass-through damage; the decoy detonation carries the rest
  },
  crescentSweep: {
    name: 'Crescent Sweep',
    description: 'Vexa sweeps a hexed crescent through demons ahead, marking them with Eclipse Hex.',
    key: 'I / 2',
    cooldown: 4.5,
    castDuration: 0.4,
    hitAt: 0.1,
    damage: 13,
  },
  hallOfMirrors: {
    name: 'Hall of Mirrors',
    description: 'Vexa splits into mirror decoys that draw demon attacks away from her.',
    key: 'O / 3',
    cooldown: 11,
    castDuration: 0.5,
    hitAt: 0.15,
    damage: 0, // the three decoys carry the damage (see VEXA_DECOYS)
  },
};

/**
 * Vexa's Hex brand: hexed demons take +15% damage. Every application adds a
 * stack (max 3) and refreshes the 4s brand; Phantom Eclipse spends the stacks
 * for bonus damage. Shadow Blink's decoy detonation also blinds.
 */
export const VEXA_HEX = {
  duration: 4,
  damageTakenMultiplier: 1.08,
  maxStacks: 3,
  /** S1 decoy burst: blinded demons miss this often, for this long. */
  blindDuration: 2.5,
  blindMissChance: 0.4,
  /** Phantom Eclipse: bonus damage per Hex stack consumed (fraction of its hit). */
  stackDetonationBonusPct: 0.15,
  /** Grimm's Guile crit applied to Vexa's landed damage (see pets.ts). */
  critChance: 0.08,
  critMultiplier: 1.5,
} as const;

/**
 * Crescent Hex Bolt travelling basics, tuned to the supplied spec: 560 px/s
 * over a 350px lane reach (~0.625s of flight), piercing up to two demons and
 * feeding +4 Energy on every landed hit while refreshing the Hex brand.
 */
export const HEX_BOLT = {
  speed: 560,
  range: 350,
  duration: 350 / 560,
  pierce: 2,
  energyPerHit: 4,
  spawnOffset: 34,
  contactAhead: 64,
  contactBehind: 52,
} as const;

/** Mirage decoy tuning: dash step, Shadow Blink trap, and the S3 mirror swarm. */
export const VEXA_DECOYS = {
  tauntRange: 320,
  /** Mirage Step decoy left by a plain dash (no blind). */
  dash: { duration: 1.0, damage: 8, radius: 105, slowDuration: 1.0 },
  /** Shadow Blink decoy: taunts for 1.5s, then bursts into blinding hex mist. */
  blink: { duration: 1.5, damage: 13, radius: 118, slowDuration: 1.5 },
  /**
   * Hall of Mirrors: the three clones taunt for 2.5s, then shatter in a rapid
   * left -> centre -> right cascade (`step` between detonations).
   */
  mirrors: { duration: 2.5, step: 0.22, damage: 16, radius: 132, slowDuration: 2.5 },
  /** Grimm's Eclipse Howl empowers live decoys (detonation damage ×1.3). */
  empoweredMultiplier: 1.3,
} as const;

/**
 * Twin curving phantom crescents (S2): they launch lane-offset and curve home,
 * Hexing (+1 stack) and disrupting whatever they clip. Every blade that
 * connects feeds Grimm's Auto-Sync gauge (+2 Energy), so a clean double-blade
 * sweep is worth +4.
 */
export const CRESCENT_SWEEP = {
  speed: 520, duration: 0.85, laneOffset: 0.5, curveSpeed: 1.4, energyPerBlade: 2,
} as const;

/** Phantom Eclipse (ultimate): screen-wide ambush that detonates every active Hex. */
export const PHANTOM_ECLIPSE = {
  name: 'Phantom Eclipse (Shadow Burst)', key: 'E / K',
  radius: 1600, damage: 21, bossStun: 0.8, stun: 2, slowDuration: 2,
  /** Grimm's Eclipse energy surge: +15% movement for 5s after the ultimate. */
  speedBuffPct: 0.15, speedBuffDuration: 5,
} as const;

/**
 * Grimm's Eclipse Howl (auto-sync on Hall of Mirrors or the ultimate): the
 * lunar ring detonates every live Hex within `radius` for a slice of Vexa's
 * damage per stack, and its caster-side crit surge lasts `critBuffDuration`.
 */
export const ECLIPSE_HOWL = {
  radius: 150, critDamageBonusPct: 0.2, critBuffDuration: 5, hexDetonationPct: 0.3,
} as const;

/**
 * Theo's S3 shield pool and lifetime (damage absorbed before HP), phased to
 * the 4x4 sheet: activation frames 0-3 at 15fps (shield goes live on frame 3,
 * activationDelay), the frames 4-7 orbit loop at 11fps while it holds, the
 * frame-8 Pebble-resonance / frames 9-10 deflect flashes on sync or absorb,
 * and frames 12-15 once when it breaks or expires. On the effect, `damage`
 * is the phase code (0 active, 1 deflect, 2 expiry/break, 3 resonance) and
 * `pulse` is the effect-local time that phase started.
 */
export const EARTH_AEGIS = {
  shield: 22,
  duration: 6,
  activationFps: 15,
  activationDelay: 0.2,
  activationDuration: 0.267,
  loopFps: 11,
  resonanceDuration: 0.267,
  deflectDuration: 0.2,
  expiryDuration: 0.267,
} as const;

/** Theo's S2 brace window: block a hit inside it to trigger the counter-slam.
 * Two-part move matching the sheet: the crossed-fist brace loops (frames 0-3)
 * for guardWindow, a blocked hit jumps to the parry flash (frame 4), the fists
 * dive for slamDelay, then stone spikes erupt (frame 8) forward of Theo.
 * Reach is measured from the slam origin (player.x + facing*slamOriginOffset):
 * enemies from backReach behind it to forwardReach ahead of it, inside
 * laneTolerance of Theo's lane, take the hit. */
export const SEISMIC_COUNTER = {
  guardWindow: 1.15, slamDelay: 0.3, slamDuration: 0.95, slamOriginOffset: 120,
  backReach: 190, forwardReach: 160, laneTolerance: 0.72, bossStun: 0.35, stun: 0.9,
} as const;

/**
 * Theo's ultimate, phased to the 4x4 sheet at 15fps (16 frames, ~1.067s):
 * frames 0-3 manifest (invulnerable), 4-6 meteor descent, frame 7 initial
 * heavy hit, frames 8-10 cataclysm (shake + stun window), frame 11 lingering
 * quake tick, frames 12-15 recovery with the hitbox off. The effect anchors
 * anchorOffset ahead of Theo at cast, facing locked (art flips with facing).
 */
export const GOLEM_AWAKENING = {
  name: 'Colossal Golem Awakening (Shadow Burst)', key: 'E / K',
  radius: 430, damage: 38, bossStun: 0.6, stun: 1.4,
  fps: 15, duration: 1.067, invulnDuration: 0.267, anchorOffset: 60,
  firstHitFrame: 7, quakeFrame: 8, quakeTickFrame: 11, quakeTickDamage: 6,
} as const;

/** Pebble the pet: dedicated 4x4 sheet (idle · follow · assist · sync rows). */
export const PEBBLE_PET = {
  asset: 'pebblePet',
  file: 'theo-pebble-pet-atlas-v2.webp',
  width: 2048,
  height: 2048,
  columns: 4,
  rows: 4,
  cellSize: 512,
};

/** Grimm the shadow-cat pet sheet (pending re-upload of the supplied art; procedural fallback meanwhile). */
export const GRIMM_PET = {
  asset: 'grimmPet',
  file: 'vexa-grimm-pet-atlas.webp',
  width: 2048,
  height: 2048,
  columns: 4,
  rows: 4,
  cellSize: 512,
};

export const HANA_SKILLS: Record<HanaSkill, SkillDefinition> = {
  blossomSnare: {
    name: 'Blossom Snare',
    description: 'Hana’s sakura petals snare demons in place, leaving them open.',
    key: 'U / 1',
    cooldown: 5.5,
    castDuration: 0.42,
    hitAt: 0.14,
    damage: 19,
  },
  starfallRibbon: {
    name: 'Starfall Ribbon',
    description: 'Ribbons of starlight rain down, riddling demon ranks from above.',
    key: 'I / 2',
    cooldown: 6,
    castDuration: 0.45,
    hitAt: 0.12,
    damage: 22,
  },
  dreamstepBloom: {
    name: 'Dreamstep Bloom',
    description: 'Hana steps through a dream bloom, bursting petals around her as she moves.',
    key: 'O / 3',
    cooldown: 7.5,
    castDuration: 0.36,
    hitAt: 0.08,
    damage: 16,
  },
};

export const THOUSAND_PETAL_ECLIPSE = {
  name: 'Thousand-Petal Eclipse (Shadow Burst)',
  key: 'E / K',
  damage: 75,
  radius: 1600,
  healHp: 6, // stock passive dampener pass (was 12)
  lanternHeal: 10,
  duration: 1.05,
} as const;

export const JORUX_TUNING = {
  sigilDamage: 30, // S1 listed total (11 contact + 19 starburst detonation below)
  sigilLifetimeSec: 7.0,
  sigilRadius: 72,
  maxActiveSigils: 4,
  swapDamage: 51, // S3 listed total (17/head × 3 lanes below)
  swapKnockback: 26,
  swapFallbackBlink: 160,
  swapSynergyHitStop: 0.045,
  swapSynergyDelaySec: 0.03,
  lanceDamage: 21,
  starfallFinisherDamage: 45, // slam damage (Phase 3, all enemies)
  starfallDiveDamage: 26, // dragon dive touchdown damage (Phase 2 landing, near target)
  starfallDiveWindowPx: 260, // dive strike window around the target (x distance, any lane)
  starfallAnchorAheadPx: 220, // ult anchor/dive target sits this far in front of Jorux
  starfallDiveAtSec: 0.41, // dive touchdown delay after the barrage starts (cast ~0.76s)
  starfallFinisherAtSec: 0.45, // finisher slam delay after the barrage starts (cast ~0.8s, on dive landing)
  // Azure Dragon Fist kit (Dragon Spirit Resonance passive)
  kiMaxStacks: 5,
  kiDurationSec: 6.0,
  kiAttackSpeedPerStack: 0.025, // +2.5% attack speed per Dragon Ki stack (was 5%)
  kiDamagePerStack: 0.02, // +2% dragonfire damage per Dragon Ki stack (was 4%)
  barrierHp: 22, // Dragon Barrier pool granted at Azure Overdrive (was 45)
  empoweredDamageMult: 1.3,
  empoweredRadiusMult: 1.25,
  orbDamage: 11, // Azure Dragon Sphere contact (pierce) damage
  orbExplodeDamage: 19, // Azure Dragon Sphere starburst detonation damage
  orbSpeed: 720,
  orbDurationSec: 1.15,
  orbExplodeRadius: 120,
  orbDragSlowSec: 0.8, // light demons dragged in the orb tail are slowed
  rushPillarDamage: 6, // Coiling Dragon Rush wake flame pillars
  rushPillarRadius: 85,
  dragonHeadDamage: 17, // Tri-Dragon Barrage per-head damage
  dragonHeadSpeed: 800,
  dragonHeadDurationSec: 0.9,
  dragonHeadKnockback: 42,
  pillarDamage: 11, // Azure Overdrive empowered flame pillars
  pillarDelaySec: 0.25,
} as const;

export const JORUX_SKILLS: Record<JoruxSkill, SkillDefinition> = {
  sigilSpread: {
    name: 'Azure Dragon Sphere',
    description: 'Gathers swirling blue ki between both palms and fires a compressed Dragon Sphere straight across the lane — it drags light enemies along its swirling tail before detonating in a crisp azure starburst explosion on heavy impact.',
    key: 'U / 1',
    cooldown: 6.5,
    castDuration: 0.44,
    hitAt: 0.16,
    damage: JORUX_TUNING.sigilDamage,
  },
  rubyLance: {
    name: 'Coiling Dragon Rush',
    description: 'Surges forward in a high-speed Dragon Sprint wrapped in a coiled blue serpent-dragon, finishing with a flying spinning dragon kick that knocks enemies back — brief damage reduction mid-dash, sizzling blue ground flames left in his wake.',
    key: 'I / 2',
    cooldown: 7.0,
    castDuration: 0.42,
    hitAt: 0.12,
    damage: JORUX_TUNING.lanceDamage,
  },
  crimsonSwap: {
    name: 'Tri-Dragon Barrage',
    description: 'Plants his stance and drives a triple-dragon punch forward, unleashing three roaring azure dragon heads fanning across the upper, center, and lower lanes — tearing through clustered demon waves with heavy knockback.',
    key: 'O / 3',
    cooldown: 8.5,
    castDuration: 0.38,
    hitAt: 0.08,
    damage: JORUX_TUNING.swapDamage,
  },
};

export const SANCTUARY_OF_FIRST_BLOOM = {
  name: 'Sanctuary of the First Bloom',
  key: 'E / K',
  damage: 43,
  radius: 340,
  // Exact 16-frame choreography durations (ms) matching Asta's hero Ult sheet & VFX sheet 1:1.
  frameDurationsMs: [
    120, 120, 110, 110, // Row 1 (F01–F04): Activation, gather, lift, overhead apex
    110, 160, 100, 90,  // Row 2 (F05–F08): Levitation, clover circle hang, wind-up, plunge
    80, 120, 140, 160,  // Row 3 (F09–F12): Impact shockwave, roots, first bloom, peak sanctuary
    130, 130, 140, 150, // Row 4 (F13–F16): Dissipation, staff twirl, breath, ready reset
  ] as readonly number[],
  duration: 1.97,
  impactTime: 0.92, // Start of F09 (R3C1) impact shockwave
} as const;

export function sanctuaryFrameAt(elapsedSec: number): number {
  const ms = Math.max(0, elapsedSec * 1000);
  let acc = 0;
  const durations = SANCTUARY_OF_FIRST_BLOOM.frameDurationsMs;
  for (let i = 0; i < durations.length; i += 1) {
    acc += durations[i];
    if (ms < acc) return i;
  }
  return 15;
}

export const ASTA_SKILLS: Record<'herbTonicToss' | 'vineWard' | 'cloverBreeze', SkillDefinition> = {
  herbTonicToss: {
    name: 'Herb Tonic Toss',
    description: 'Hurls a glowing emerald potion vial forward that shatters into a mist pool — damaging & slowing demons while restoring HP over time.',
    key: 'U / 1',
    cooldown: 6,
    castDuration: 0.45,
    hitAt: 0.14,
    damage: 13,
  },
  vineWard: {
    name: 'Vine Ward',
    description: 'Stamps the lotus staff to weave emerald vines around Asta — knocking back nearby demons and granting a regenerating barrier.',
    key: 'I / 2',
    cooldown: 10,
    castDuration: 0.5,
    hitAt: 0.12,
    damage: 11,
  },
  cloverBreeze: {
    name: 'Clover Breeze',
    description: 'Twirls the staff to sweep wind and clover leaves across the lane — pushing demons back, healing 20% max HP, and restoring energy.',
    key: 'O / 3',
    cooldown: 12,
    castDuration: 0.62,
    hitAt: 0.16,
    damage: 14,
  },
};

export const SCARLET_STARFALL = {
  name: 'Sky Dragon Descent (Shadow Burst)',
  key: 'E / K',
  damage: 70,
  radius: 1600,
  duration: 1.85,
} as const;

export const GWYN_SKILLS: Record<'sovereignsAuthority' | 'shadowExchange' | 'paleDomain', SkillDefinition> = {
  sovereignsAuthority: {
    name: 'Sovereign’s Authority',
    description: 'Extends his gloved left hand, violently yanking demons inward and slamming them into the stone path with heavy pressure and stun.',
    key: 'U / 1',
    cooldown: 6,
    castDuration: 0.48,
    hitAt: 0.16,
    damage: 14, // synced to GWYN_DAMAGE.pve.s1Authority (10 PvP)
  },
  shadowExchange: {
    name: 'Shadow Exchange',
    description: 'Dissolves into an ink-black shadow pool and blinks behind the nearest target, unleashing a spinning scythe execution cleave with bonus crit vs stunned or low-HP foes.',
    key: 'I / 2',
    cooldown: 8,
    castDuration: 0.44,
    hitAt: 0.14,
    damage: 18, // synced to GWYN_DAMAGE.pve.s2Exchange (13 PvP)
  },
  paleDomain: {
    name: 'Domain of the Pale Monarch',
    description: 'Plunges the Lantern-Scythe into the lane, flooding a churning black-and-cyan territory for 6s that slows and burns foes while empowering Gwyn & Shadow Soldiers (+25% ATK PvE / +15% PvP).',
    key: 'O / 3',
    cooldown: 13,
    castDuration: 0.58,
    hitAt: 0.2,
    damage: 10, // synced to GWYN_DAMAGE.pve.s3DomainFlat (0 PvP)
  },
};

export interface GwynDamageConfig {
  baseHp: number;
  baseDmg: number;
  basicCombo: [number, number, number];
  s1Authority: number;
  s2Exchange: number;
  s2ExecuteBonus: number;
  s3DomainFlat: number;
  s3DomainSoldierAtkBonus: number;
  s4Hits: [number, number, number, number];
  soldierAtkRatio: number;
}

export const GWYN_DAMAGE: Record<'pve' | 'pvp', GwynDamageConfig> = {
  pve: {
    baseHp: 75,
    baseDmg: 13,
    basicCombo: [8, 10, 14],
    s1Authority: 14,
    s2Exchange: 18,
    s2ExecuteBonus: 0.20,
    s3DomainFlat: 10,
    s3DomainSoldierAtkBonus: 0.25,
    s4Hits: [12, 15, 22, 12],
    soldierAtkRatio: 0.40,
  },
  pvp: {
    baseHp: 75,
    baseDmg: 13,
    basicCombo: [7, 8, 12],
    s1Authority: 10,
    s2Exchange: 13,
    s2ExecuteBonus: 0.15,
    s3DomainFlat: 0,
    s3DomainSoldierAtkBonus: 0.15,
    s4Hits: [8, 10, 14, 9],
    soldierAtkRatio: 0.25,
  },
};

export const LEGION_OF_ASH = {
  name: 'Command: Arise — Legion of Ash',
  key: 'E / K',
  damage: 61, // synced to GWYN_DAMAGE.pve.s4Hits sum (12+15+22+12; 41 PvP)
  radius: 360,
  frameDurationsMs: [
    110, 110, 110, 150, // Row 1 (F01–F04): Awakening, Beacon, Ascent, Apex Hold
    80, 90, 140, 150,   // Row 2 (F05–F08): Plunge, Impact (Hit 1), Arise, Emergence (Hit 2)
    130, 90, 130, 140,  // Row 3 (F09–F12): Marshal Manifest, Cleave (Hit 3), Climax (Hit 4), Vanguard
    120, 120, 130, 130, // Row 4 (F13–F16): Dissipation, Smoke Drift, Calm Breath, Ready Reset
  ] as readonly number[],
  duration: 1.93,
  impactTime: 0.56, // F06 Ground Impact (20% DMG + 50ms hitstop)
  vanguardDuration: 8.0,
} as const;

export function legionFrameAt(elapsedSec: number): number {
  const ms = Math.max(0, elapsedSec * 1000);
  let acc = 0;
  const durations = LEGION_OF_ASH.frameDurationsMs;
  for (let i = 0; i < durations.length; i += 1) {
    acc += durations[i];
    if (ms < acc) return i;
  }
  return 15;
}

export const SKILL_DEFINITIONS: Record<SkillId, SkillDefinition> = {
  ...YUKI_SKILLS,
  ...REN_SKILLS,
  ...ZEKO_SKILLS,
  ...LUMI_SKILLS,
  ...THEO_SKILLS,
  ...VEXA_SKILLS,
  ...HANA_SKILLS,
  ...JORUX_SKILLS,
  ...ASTA_SKILLS,
  ...GWYN_SKILLS,
};

export const HERO_SKILL_IDS: Record<CharacterId, SkillId[]> = {
  yuki: ['frostCrescent', 'glacialSpire', 'blizzardTempest'],
  ren: ['blazingLunge', 'flameWheel', 'dragonsBreath'],
  zeko: ['voltDash', 'stormbellSpin', 'cracklingBarrage'],
  lumi: ['spiritBloomBarrage', 'spiritLattice', 'faerieWard'],
  theo: ['spiritFistBarrage', 'seismicCounter', 'earthAegis'],
  vexa: ['shadowBlink', 'crescentSweep', 'hallOfMirrors'],
  hana: ['blossomSnare', 'starfallRibbon', 'dreamstepBloom'],
  jorux: ['sigilSpread', 'rubyLance', 'crimsonSwap'],
  asta: ['herbTonicToss', 'vineWard', 'cloverBreeze'],
  gwyn: ['sovereignsAuthority', 'shadowExchange', 'paleDomain'],
};

export const BASIC_ATTACK_NAMES: Record<CharacterId, string> = {
  yuki: 'Katana Slash',
  ren: 'Ember Slash',
  zeko: 'Dagger Slash',
  lumi: 'Spirit Arrow',
  theo: 'Spirit-Fist Combo',
  vexa: 'Crescent Hex Bolt',
  hana: 'Petal Bolt',
  jorux: 'Dragon-Fang Martial Arts',
  asta: 'Vital Bolt',
  gwyn: 'Phantom Reap',
};

/** One-liner shown for each hero's basic attack in the dossier. */
export const BASIC_ATTACK_DESCRIPTIONS: Record<CharacterId, string> = {
  yuki: 'Swift katana slashes that chain into a rising combo and charge Shadow Art on every hit.',
  ren: 'Ember slashes that stack Ignite on demons, setting up his dragon-fire finishers.',
  zeko: 'Rapid dagger strikes — the fastest hands in the roster. Hits build Static and Momentum, speeding Zeko up (his crackling aura shows the build); it holds 5s without a hit, and at full Momentum his orbiting sparks burn incoming shots for a stack each.',
  lumi: 'Long-range spirit arrows loosed on a steady rhythm — the farthest reach in the roster. Each hit plants a Spirit Flower (max 4); her skills harvest flowers for bonus damage. Presses buffer so no shot is ever dropped.',
  theo: 'Spirit-fist combos that pound demons up close and keep his guard rhythm flowing.',
  vexa: 'Hex bolts that spread Eclipse Hex, priming demons to detonate.',
  hana: 'Petal bolts from range whose sting lingers on their targets.',
  jorux: 'Rising dragon uppercut, sweeping roundhouse kick, and a forward dragon-palm thrust that fires a roaring azure dragon head down the lane — combo finishers build Dragon Ki stacks (max 5).',
  asta: 'Emerald-gold energy orbs fired from her palm and staff. Every 4th cast triggers Four-Leaf Grace — healing a small burst of HP and granting brief movement speed.',
  gwyn: 'Fast 3-hit Lantern-Scythe combo with shadowy afterimages. The 3rd hit fires a piercing ink-and-cyan crescent wave; kills Awaken up to 4 Shadow Soldiers.',
};

export interface HeroUpdateEntry {
  /** Short label on the roster badge, e.g. 'Reworked'. */
  tag: string;
  /** Player-facing change notes (old → new wherever a number moved). */
  changes: string[];
}

/**
 * Heroes changed since players last played them. Any PR that modifies a
 * hero's stats, skills, or art adds/amends that hero's entry here so the
 * hero-select screen can show what changed. Empty/absent = no badge.
 */
export const HERO_UPDATES: Partial<Record<CharacterId, HeroUpdateEntry>> = {
  yuki: {
    tag: 'Reworked',
    changes: [
      'New Frostbite passive: basics and frost skills stack Chilled (max 5) — each stack slows a demon 8%, and at 5 stacks it freezes solid for 1.5s',
      'Yuki now crits for 18% chance (×1.5 damage), rising to ×1.85 against Frozen demons — and striking a Frozen demon shatters its ice shell for bonus splash damage',
      'Frost Crescent cooldown 3.5s → 6.5s; now pierces with a stronger shove on light demons and applies Chilled',
      'Glacial Spire cooldown 6.5s → 9s; now a single eruption ahead of Yuki that launches demons skyward with 2 Chilled stacks (was a 5-spire cascade with an instant freeze)',
      'Blizzard Tempest cooldown 9s → 12s; casting now raises a Hexagonal Ice Barrier absorbing 15% of max HP and cutting incoming damage 20% for 4s, and each storm pulse applies Chilled',
      'Glacial Nova plays its full 16-frame sequence over 1.76s with i-frames, detonating at the frame-8 touchdown: 68 damage and a 2.5s freeze on every demon on screen (was an instant close-range burst)',
      'Basic combo finisher (hit 3) now looses a small ice projectile down the lane; her pose no longer shrinks during the ultimate',
      'Complete art refresh: redrawn sprite sheets, dedicated Glacial Nova sequence art, and a fresh icy skill-icon set',
    ],
  },
  lumi: {
    tag: 'Reworked',
    changes: [
      'Flowers simplified: only Spirit Arrows plant Spirit Flowers now (max 4) — Barrage detonations and Ward bursts harvest them for +5 damage each, on top of Lattice shatter and her ult paying out stacks',
      'Faerie Ward burst now fires immediately on cast — demons are blasted back to bow range right away so Lumi can heal in peace (was: at the end of the hold)',
      'Spirit Lattice retargeted — now snares up to 5 of the closest demons (any direction) and freezes them all; its damage splits between them, the closest taking 50%',
      'Spirit Arrow reach extended — ~509px → ~902px (faster shaft, longer flight), the farthest reach in the roster; arrow damage 14 → 11 to compensate',
      'Spirit Arrow rhythm reworked — steady fire, and buffered presses no longer drop shots',
      'Faerie Ward dome refined around the new rhythm',
    ],
  },
  zeko: {
    tag: 'Adjusted',
    changes: [
      'Volt Dash cooldown 2.8s → 2.0s — more uptime on his only way out of a pack',
      'Stormbell Spin reworked: he leaps 103px off the lane and flips, dropping the storm into his own lane (165px) instead of spinning a circle around his boots',
      'Crackling Barrage now parries — its arcs burn enemy shots out of the air, about a third of all incoming fire — and shoves demons back 12px (bosses 3px)',
      'Static marks last 9s and hold 5 stacks; a heavy on a full mark detonates for 12 a stack and stuns',
      'Momentum grace extended — the aura (and the guard with it) now survives 5s without a hit, so dashing out and repositioning no longer drops your sparks',
      'At full Momentum his orbiting sparks burn one projectile per stack — six shots per full charge, and blocking never refreshes the decay',
      'Skill hits feed Momentum, so his speed holds up between basic attacks',
      'Momentum shows as a crackling aura around Zeko — arcs and sparks build with stacks, gold at full',
    ],
  },
  jorux: {
    tag: 'Redesigned',
    changes: [
      'New look: crimson-and-black hunter gear with red sash and tattoos — a bare-handed brawler who refuses blades and staves',
      'Complete art redraw: battle sprite sheets, hurt & death states, skill cast poses, and azure dragonfire effects all remade to match',
      'Skills rebuilt around the martial kit: Azure Dragon Sphere · Coiling Dragon Rush · Tri-Dragon Barrage · Sky Dragon Descent',
      'Dragon Ki builds to 5 stacks; at full stacks Azure Overdrive flares — Dragon Barrier protection plus empowered blue flame pillars under his next skill’s impacts',
      'Fresh roster bust portrait and skill icons in the new dragonfire style',
    ],
  },
};

export const SOLAR_INFERNO = {
  name: 'Solar Inferno (Shadow Burst)',
  key: 'E / K',
  damage: 66,
  radius: 1400,
  burn: 6,
  knockback: 42,
} as const;

export function isYukiSkill(skill: SkillId): skill is YukiSkill {
  return skill === 'frostCrescent' || skill === 'glacialSpire' || skill === 'blizzardTempest';
}

export function isRenSkill(skill: SkillId): skill is RenSkill {
  return skill === 'blazingLunge' || skill === 'flameWheel' || skill === 'dragonsBreath';
}

export function isZekoSkill(skill: SkillId): skill is ZekoSkill {
  return skill === 'voltDash' || skill === 'stormbellSpin' || skill === 'cracklingBarrage';
}

export function isLumiSkill(skill: SkillId): skill is LumiSkill {
  return skill === 'spiritBloomBarrage' || skill === 'spiritLattice' || skill === 'faerieWard';
}

export function isTheoSkill(skill: SkillId): skill is TheoSkill {
  return skill === 'spiritFistBarrage' || skill === 'seismicCounter' || skill === 'earthAegis';
}

export function isVexaSkill(skill: SkillId): skill is VexaSkill {
  return skill === 'shadowBlink' || skill === 'crescentSweep' || skill === 'hallOfMirrors';
}

export function isHanaSkill(skill: SkillId): skill is HanaSkill {
  return skill === 'blossomSnare' || skill === 'starfallRibbon' || skill === 'dreamstepBloom';
}

export function isJoruxSkill(skill: SkillId): skill is JoruxSkill {
  return skill === 'sigilSpread' || skill === 'rubyLance' || skill === 'crimsonSwap';
}

/** Lumi's Spirit Thread: threaded demons move slower and take amplified damage. */
/**
 * Dojo sparring-clone difficulty (PvP prep tuning): how summoned heroes scale.
 * Normal = the true hero (PvP preview defaults); Easy/Hard let the player tune
 * how punishing the sparring partner is when test-driving balance changes.
 */
/**
 * Dojo sparring tiers are BEHAVIOUR, not stat inflation: every tier clones the
 * hero at true numbers (same HP pool, speed, damage and cooldowns), and only
 * how the clone perceives and reacts to the player changes.
 * - `reactionTime`: seconds of stale player data the clone acts on.
 * - `aimLead`: 0 aims where the player was; 1 leads the target by flight time.
 * - `kiteDiscipline`: ranged clones hold their skill range (0 drifts into melee).
 * - `punishCommit`: attack instantly when the player is mid-swing/cast.
 * - `ultDiscipline`: 0 fires the ultimate on charge; 1 holds it for a window.
 * - `whiffResponse`: how hard the clone punishes a whiffed player attack.
 */
export const DOJO_HERO_DIFFICULTY: Record<DojoHeroDifficulty, {
  hpMult: number;
  /** Share of the hero's own speed (ranged clones run at 92% of this). */
  speedMult: number;
  dmgMult: number;
  basicCdMult: number;
  skillCdMult: number;
  reactionTime: number;
  aimLead: number;
  kiteDiscipline: number;
  punishCommit: boolean;
  ultDiscipline: number;
  whiffResponse: number;
}> = {
  easy: {
    hpMult: 2.5, speedMult: 0.78, dmgMult: 1, basicCdMult: 1, skillCdMult: 1,
    reactionTime: 0.5, aimLead: 0, kiteDiscipline: 0.2, punishCommit: false, ultDiscipline: 0, whiffResponse: 0,
  },
  normal: {
    hpMult: 2.5, speedMult: 0.78, dmgMult: 1, basicCdMult: 1, skillCdMult: 1,
    reactionTime: 0.3, aimLead: 0.4, kiteDiscipline: 0.6, punishCommit: true, ultDiscipline: 0.5, whiffResponse: 0.5,
  },
  hard: {
    hpMult: 2.5, speedMult: 0.78, dmgMult: 1, basicCdMult: 1, skillCdMult: 1,
    reactionTime: 0.19, aimLead: 1, kiteDiscipline: 1, punishCommit: true, ultDiscipline: 1, whiffResponse: 1,
  },
};

/**
 * Dojo hero-duel intro (Street Fighter style): summoning a hero opponent
 * stages both fighters at opposite ends of the roamable world; the camera
 * pans from the player to the summoned hero and back home, then both stay
 * frozen through ROUND 1 → 3 → 2 → 1, and FIGHT! flashes as control returns.
 */
export const DOJO_COUNTDOWN_TIME = 2.8;
export const DOJO_FIGHT_FLASH_TIME = 0.6;
/** Seconds per leg of the duel-intro camera pan (player → enemy → player). */
export const DOJO_INTRO_PAN_TIME = 0.8;
/** Duel staging inset from the ends of the roamable world bounds:
 *  fighters stage at the arena extremes (bounds.min/max ∓ inset) — as far
 *  apart as the world allows, whatever the device screen aspect, keeping
 *  sprites and the enemy hero plate inside the world. */
export const DOJO_DUEL_EDGE_INSET = 80;
/** Ult economy bands: per-hero Shadow Art gain multipliers so charge times
 *  band by ult worth instead of one flat rate — narrow ults (Yuki, Zeko)
 *  charge in ~18s, wide ults (Ren, Hana) in ~36s; mid ults (Lumi, Vexa)
 *  and the reference point Theo keep the standard rate (×1). Multipliers
 *  derive from measured flat-rate charge times (Zeko 22.1s, Hana 26.5s).
 *  Dojo clones keep their own flat CLONE_ULT_CD below. */
export const ULT_ENERGY_GAIN_MULT: Partial<Record<CharacterId, number>> = {
  yuki: 0.85,
  zeko: 0.82,
  ren: 0.61,
  hana: 0.68,
  jorux: 0.72,
  asta: 0.78,
  gwyn: 0.76,
};

/** Seconds for a Dojo hero clone to charge its ultimate — every tier
 *  (scaled by skillCdMult, which is 1 at all tiers). Shared by the clone
 *  AI (simulation) and the enemy hero plate's ULT bar (renderer). */
export const CLONE_ULT_CD = 22;

/** Count-in phase for a remaining countdown: label + 0→1 progress through it
 *  (the renderer uses progress for the settle-in punch scale). */
export function dojoCountdownPhase(remaining: number): { label: 'ROUND 1' | '3' | '2' | '1'; progress: number } {
  const elapsed = DOJO_COUNTDOWN_TIME - Math.max(0, remaining);
  if (elapsed < 0.85) return { label: 'ROUND 1', progress: Math.max(0, elapsed / 0.85) };
  if (elapsed < 1.5) return { label: '3', progress: (elapsed - 0.85) / 0.65 };
  if (elapsed < 2.15) return { label: '2', progress: (elapsed - 1.5) / 0.65 };
  return { label: '1', progress: Math.min(1, Math.max(0, (elapsed - 2.15) / 0.65)) };
}

export const SPIRIT_THREAD = {
  /** How long a thread lingers before it unravels, refreshed by every new stack. */
  duration: 5,
  maxStacks: 4,
  /** Each stack drags movement: 5% per stack, so four stacks cost 20% speed. */
  slowPerStack: 0.05,
  /**
   * Payoff-hit harvest (Model B): only Spirit Arrows plant stacks now. When a
   * skill's payoff hit lands — Barrage detonation, Ward burst — it consumes the
   * demon's flowers for +5 damage each. Lattice shatter (+6/stack on the
   * primary pool) and the Weaver sunburst (+25%/stack) keep their own payouts.
   */
  skillBonusPerStack: 5,
  /** Spirit Lattice's frame-9 shatter: +6 damage for every stack it consumes. */
  latticeShatterPerStack: 6,
  /** Celestial Soul Weaver's sunburst: +25% finisher damage per stack consumed. */
  weaverBonusPerStack: 0.25,
} as const;

/**
 * Lumi's basic arrows are true travelling projectiles: they loose from her bow,
 * pierce one extra demon down the lane and hit on contact out to ~902px — by far
 * the farthest reach in the roster, as befits a spiritual archer — threading
 * every demon they touch. The extreme range is paid for with lighter damage
 * (14 -> 11): she snipes demons long before they can reach her, at a softer sting.
 */
export const SPIRIT_ARROW = {
  /** Seconds a new Spirit Arrow cannot be loosed after the previous one (anti-spam). */
  cooldown: 0.42,
  speed: 760,
  /** Flight time; 30 + 760 x 1.04 + 82 puts the reach at ~902px (archer spec 850-950). */
  duration: 1.04,
  spawnOffset: 30,
  contactAhead: 82,
  contactBehind: 60,
  /** -20% damage pass (was 11). */
  damage: 9,
  /** Energy restored on every demon the arrow touches. */
  energyPerHit: 4,
  /** Demons struck beyond the first before the shaft dissolves. */
  pierce: 1,
} as const;

/**
 * Spirit Bloom Barrage, phased to its supplied 4x4 sheet at 14fps (16 frames,
 * 1.143s): frames 0-1 charge (no hitbox yet), the fan rakes frames 2/4/5 for 9
 * each, the loose arrows bloom into lotuses on frames 6-7 (25% slow for 2s),
 * then detonate on frames 8-9 for 18 in the lotus radius PLUS a +5-per-flower
 * harvest of any Spirit Flowers the demon carries (flowers come only from
 * basic arrows now).
 * Frames 10-15 are the shockwave/petal recovery and carry no hitbox.
 */
export const SPIRIT_BLOOM_BARRAGE = {
  fps: 14,
  duration: 16 / 14,
  /** The volley lands this far ahead of Lumi (long archer range, clamped to active world bounds). */
  castDistance: 400,
  /** Maximum auto-lock distance when firing Spirit Bloom Barrage at distant enemies. */
  lockRange: 560,
  radius: 150,
  tickFrames: [2, 4, 5] as const,
  tickDamage: 9,
  tickKnockback: 6,
  /** Bloom (slow + threads) opens on this frame and the lotus pops on the next. */
  bloomFrame: 6,
  detonateFrame: 8,
  detonateDamage: 18,
  slowDuration: 2,
  /** The slow is 25%, softer than the generic hit-stun slow. */
  slowFactor: 0.75,
  energy: 10,
} as const;

/**
 * Spirit Lattice, phased to its sheet at 12fps (16 frames, 1.333s): frames 0-2
 * raise the ground rune and ribbons, frame 3 snaps the chains shut, frame 9
 * fractures the lattice, 11-15 is smoke. Lumi is an archer — her weakness is
 * close combat — so the lattice now hunts the CLOSEST demons to her (any
 * direction, the pack breathing down her neck included), freezes up to five of
 * them, and splits its damage between the frozen: the closest takes 50% of the
 * pool and the rest share the other half. A lone demon still eats the whole
 * pool. The pool stays the old single-target numbers: 12 on the bind, then
 * 22 + 6 per Spirit Thread on the primary at the shatter.
 */
export const SPIRIT_LATTICE = {
  fps: 12,
  duration: 16 / 12,
  /** Traps the cluster this far ahead of Lumi (long archer range, clamped to active world bounds). */
  castDistance: 380,
  /** Maximum distance from Lumi (any direction) for auto-targeting the closest demons. */
  lockRange: 540,
  /** Drawn size of the lattice trap on the primary (the freeze itself targets by closeness to Lumi). */
  radius: 135,
  /** Most demons one lattice can freeze at once — the closest ones win the slots. */
  maxTargets: 5,
  /** The closest frozen demon's share of the damage pool; the rest split the remainder. */
  primaryShare: 0.5,
  bindFrame: 3,
  bindDamage: 12,
  rootDuration: 1.6,
  shatterFrame: 9,
  shatterDamage: 22,
  shatterKnockback: 26,
  energy: 8,
} as const;

/**
 * Faerie Ward, played on its sheet with a held dome: frames 0-1 ignite the
 * floor rune, frame 2 locks the 35-point glyph shield (3.5s, +15% movement) and
 * heals 8% of Max HP — and the knockback burst detonates RIGHT THEN (sheet
 * frames 8-10), blasting demons 140px back to bow range so Lumi heals in peace
 * instead of being sat on for the whole hold. Frames 4-7 loop while it holds
 * (frame 5 flashes on an absorb), 11-15 fade. The dome tracks Lumi; if the
 * shield breaks early the dome fades early too.
 */
export const FAERIE_WARD = {
  fps: 12,
  duration: 4.15,
  /** Frame 2 of the 12fps sheet: shield, heal and speed blessing land here. */
  shieldFrame: 2,
  shield: 18,
  shieldDuration: 3.5,
  healPct: 0.04,
  speedPct: 0.1,
  radius: 140,
  burstFrame: 9,
  burstDamage: 16,
  burstRadius: 150,
  /** Flat knockback shove (px) plus a light hit-stun nudge. */
  knockback: 140,
  burstKnockback: 26,
  energy: 6,
  /** Phase lengths used by the renderer and the burst beat. */
  startupDuration: 0.16,
  formDuration: 0.16,
  loopFps: 10,
  burstDuration: 0.25,
  fadeDuration: 0.4,
} as const;

export const GLACIAL_NOVA = {
  name: 'Glacial Nova (Shadow Burst)',
  key: 'E / K',
  damage: 54,
  // Screen-wide: the freeze wave catches every demon on screen (any lane).
  radius: 1200,
  freeze: 2.5,
} as const;

export const TEMPEST_FANG_OVERDRIVE = {
  name: 'Tempest Fang Overdrive (Shadow Burst)',
  key: 'E / K',
  damage: 51,
  range: 350,
  stun: 1.5,
  bossStun: 0.6,
  staticBonus: 5,
} as const;

/**
 * Celestial Soul Weaver, phased to its sheet at 12fps (16 frames, 1.333s):
 * frames 0-1 spin the celestial vortex, 2-3 raise the Spirit Phoenix (Lumi has
 * i-frames for 0-9), frames 4-7 rain spirit lances across the screen for 12
 * each, frames 8-9 detonate every Spirit Thread in a sunburst (42 base, +25%
 * per stack consumed, so up to 2.0x) and stun survivors for 2s, 11-15 is the
 * astral cloud ring.
 */
export const CELESTIAL_SOUL_WEAVER = {
  name: 'Celestial Soul Weaver (Shadow Burst)',
  key: 'E / K',
  fps: 12,
  duration: 16 / 12,
  radius: 1400,
  rainFrames: [4, 5, 6, 7] as const,
  rainDamage: 10,
  burstFrame: 8,
  burstDamage: 34,
  stun: 2,
  bossStun: 0.8,
  invulnFrames: 9,
} as const;

/** Yuki's four skills share one combined projectile sheet (v4): row 0
 *  Frost Crescent, row 1 Glacial Spire, row 2 Blizzard Tempest, row 3
 *  Glacial Nova — 4 frames each, picked per kind in the renderer. */
export const YUKI_SKILL_ATLASES: Record<YukiEffectKind, EffectAtlasDefinition> = {
  frostCrescent: {
    asset: 'yukiProjectiles',
    file: 'yuki-projectile-atlas-v4.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
  },
  glacialSpire: {
    asset: 'yukiProjectiles',
    file: 'yuki-projectile-atlas-v4.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
  },
  blizzardTempest: {
    asset: 'yukiProjectiles',
    file: 'yuki-projectile-atlas-v4.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
  },
  glacialNova: {
    // The ult plays its own dedicated 16-frame sheet (rune circle ->
    // charge tornado/core -> eruption -> aftermath), not a projectile row.
    asset: 'yukiGlacialNova',
    file: 'yuki-glacial-nova-atlas-v5.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
  },
};

/**
 * Yuki's Frostbite passive mark — the Chilled / Frozen / Shatter readout drawn
 * on a demon. 4×4, 512px cells, row-major:
 *   R1  F01–F02 Chill 1 · F03–F04 Chill 2
 *   R2  F05–F06 Chill 3 · F07–F08 Chill 4
 *   R3  F09–F12 Stack-5 Freeze lock (loops while the demon is frozen solid)
 *   R4  F13–F16 Ice Shatter burst (one-shot on shatter, then the mark clears)
 * It is a pure readout: slow, freeze and shatter numbers stay in YUKI_FROSTBITE.
 */
export const YUKI_FROSTBITE_MARK_ATLAS: EffectAtlasDefinition = {
  asset: 'yukiFrostbiteMark',
  file: 'yuki-frostbite-mark-atlas.webp',
  width: 2048,
  height: 2048,
  columns: 4,
  rows: 4,
  cellSize: 512,
};

/** Frame / hold-time contract for YUKI_FROSTBITE_MARK_ATLAS (milliseconds). */
export const YUKI_FROSTBITE_MARK = {
  /** Two-frame loop per Chill stack (1–4), row-major frame indices. */
  chillLoop: [[0, 1], [2, 3], [4, 5], [6, 7]],
  /** Hold time of the first / second frame of each Chill pair. */
  chillHoldMs: [120, 130],
  /** Freeze lock: four frames looping while `enemy.freeze > 0`. */
  freezeLoop: [8, 9, 10, 11],
  freezeHoldMs: 90,
  /** Ice Shatter burst: one-shot, then the mark clears. */
  shatterBurst: [12, 13, 14, 15],
  shatterHoldMs: [90, 110, 120, 140],
  /**
   * Mark draw size as a multiple of the enemy's render size (cell bottom on
   * the lane line). The sheet's own art grows with intensity — Chill 1 fills
   * ~35% of its cell, Chill 4 ~70%, Freeze ~78%, the burst ~83% — so one
   * shared scale is the honest read. 1.35 keeps the burst within ~7% of the
   * 95 px AoE ring while lifting the Chill 1–2 motifs off the floor.
   */
  markScale: 1.35,
  /** Shatter burst draw size as a multiple of the AoE diameter (2 × shatterBurstRadius). */
  burstDiameterScale: 1.2,
  /** Total time the shatter burst stays on screen. */
  shatterBurstMs: 90 + 110 + 120 + 140,
} as const;

/**
 * Ren's Ignite passive mark sheet — the ember brand drawn over burning demons.
 * 2048², 4×4, 512px cells, transparent WebP with a `-mobile.webp` sibling.
 * Frame contract lives in `REN_IGNITE_MARK` below; slicing is the shared
 * `col = frame % 4`, `row = Math.floor(frame / 4)` rule (`atlasCellRect`).
 */
export const REN_IGNITE_MARK_ATLAS: EffectAtlasDefinition = {
  asset: 'renIgniteMark',
  file: 'ren-ignite-mark-atlas.webp',
  width: 2048,
  height: 2048,
  columns: 4,
  rows: 4,
  cellSize: 512,
};

/**
 * Frame / hold-time contract for REN_IGNITE_MARK_ATLAS (milliseconds).
 *
 * Row 1  F01–F04  Ignite 1 loop (1 burn stack)      120 ms each
 * Row 2  F05–F06  Ignite 2 loop (2 stacks)           120 / 130 ms
 *        F07–F08  Ignite 3 loop (3 stacks, max)      120 / 130 ms
 * Row 3  F09–F12  Finisher Lock — one-shot convergence when a dragon-fire
 *                finisher (Dragon's Breath / Solar Inferno) lands on a demon
 *                already at 3 stacks; chains straight into the Inferno Pop.
 * Row 4  F13–F16  Inferno Pop — detonation burst, then the brand clears.
 */
export const REN_IGNITE_MARK = {
  /** Loop per Ignite stack count (index 0 = 1 stack … index 2 = 3 stacks). */
  igniteLoop: [
    { frames: [0, 1, 2, 3], holdMs: [120, 120, 120, 120] },
    { frames: [4, 5], holdMs: [120, 130] },
    { frames: [6, 7], holdMs: [120, 130] },
  ],
  /** Finisher Lock: one-shot convergence on a max-stack target. */
  finisherLock: { frames: [8, 9, 10, 11], holdMs: [80, 75, 70, 70] },
  /** Inferno Pop: one-shot detonation burst, chained after the lock. */
  infernoPop: { frames: [12, 13, 14, 15], holdMs: [90, 110, 120, 140] },
  /** Mark draw size as a multiple of the enemy's render size (cell bottom on the lane line). */
  markScale: 1.35,
  /** Inferno Pop draw size as a multiple of the enemy's render size (no AoE to match — single-target detonation). */
  popScale: 1.6,
  /** Total time the Finisher Lock stays on screen. */
  finisherLockMs: 80 + 75 + 70 + 70,
  /** Total time the Inferno Pop stays on screen. */
  infernoPopMs: 90 + 110 + 120 + 140,
} as const;

/**
 * Visual tone-down for passive marks (consumed by `renderer.ts`).
 *
 * Purely cosmetic — no gameplay number lives here. The knobs exist so a
 * Chilled / Ignited / Hexed / Threaded demon still reads at a glance without
 * the brand covering its silhouette, its HP bar, or the fight behind it:
 *
 *  - stack rows (sheet F01–F08 and the procedural brands) draw at `stackAlpha`
 *    with normal blending; additive glow is reserved for the lock / burst rows;
 *  - a stack mark is `stackScale` × the target's body width, not a full cell;
 *  - 1–2 stacks hold a static frame with a `breatheHz` alpha breathe instead
 *    of looping; the loop only animates at the top tiers and during bursts;
 *  - at most `maxBursts` one-shot bursts draw in a frame, and their last frame
 *    drops to `burstTailAlpha` so old bursts fade fast;
 *  - a mark on a demon that is already dying drops to `dyingMarkAlpha`.
 */
export const MARK_TONE = {
  /** Alpha for looping stack marks. */
  stackAlpha: 0.72,
  /** Stack-mark cell size as a fraction of the target's body width. */
  stackScale: 0.66,
  /** Stacks at or below this hold a static frame + slow breathe instead of looping. */
  breatheMaxStacks: 2,
  /** Breathe rate (Hz) and depth (alpha swing) for held stack marks. */
  breatheHz: 0.5,
  breatheDepth: 0.1,
  /** Most one-shot bursts drawn per frame (newest first). */
  maxBursts: 5,
  /** Alpha multiplier on the final frame of a burst row. */
  burstTailAlpha: 0.55,
  /** Alpha multiplier for a mark on a demon that is already dying. */
  dyingMarkAlpha: 0.3,
  /** Procedural brand idle after tone-down: spin (rad/s) and bob (px). */
  brandSpin: 0.8,
  brandBob: 1.5,
  /** PvP clone marks drop their halo and slow their pulse at or below this many stacks. */
  pvpCalmStacks: 2,
} as const;

export const REN_SKILL_ATLASES: Record<RenEffectKind, EffectAtlasDefinition> = {
  blazingLunge: {
    asset: 'renBlazingLunge',
    file: 'ren-blazing-lunge-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
  },
  flameWheel: {
    asset: 'renFlameWheel',
    file: 'ren-flame-wheel-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
  },
  dragonsBreath: {
    asset: 'renDragonsBreath',
    file: 'ren-dragons-breath-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
  },
  solarInferno: {
    asset: 'renSolarInferno',
    file: 'ren-solar-inferno-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
  },
};

export const ZEKO_SKILL_ATLASES: Record<ZekoAtlasEffectKind, EffectAtlasDefinition> = {
  voltDash: {
    asset: 'zekoVoltDash',
    file: 'zeko-volt-dash-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
  },
  stormbellSpin: {
    asset: 'zekoStormbellSpin',
    file: 'zeko-stormbell-spin-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
  },
  cracklingBarrage: {
    asset: 'zekoCracklingBarrage',
    file: 'zeko-crackling-barrage-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
  },
  tempestFangOverdrive: {
    asset: 'zekoTempestFangOverdrive',
    file: 'zeko-tempest-fang-overdrive-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
  },
};

export const LUMI_SKILL_ATLASES: Record<LumiAtlasEffectKind, EffectAtlasDefinition> = {
  spiritBloomBarrage: {
    asset: 'lumiSpiritBloomBarrage',
    // Supplied v3 sheet: charge sigil + loose fan, raking arrows, lotus blooms,
    // the frame-8 detonation, then the shockwave/petal recovery.
    file: 'lumi-spirit-bloom-barrage-atlas-v3.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  spiritLattice: {
    asset: 'lumiSpiritLattice',
    // Supplied sheet: ground rune + rising ribbons, the chained lattice, the
    // frame-9 fracture and the smoke-ring fade.
    file: 'lumi-spirit-lattice-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  faerieWard: {
    asset: 'lumiFaerieWard',
    // Supplied v3 sheet: floor rune, the teal-gold hex dome, its absorb flash,
    // the frame-9 shatter and the ripple fade.
    file: 'lumi-faerie-ward-atlas-v3.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  celestialSoulWeaver: {
    asset: 'lumiCelestialSoulWeaver',
    // Supplied v3 sheet: celestial vortex, the Spirit Phoenix, the sky-wide
    // lance rain, the sunburst and the astral cloud ring.
    file: 'lumi-celestial-soul-weaver-atlas-v3.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
};

/**
 * Theo's S1 phase timing, tied to the 4x4 sheet at 17fps (16 frames, 0.941s):
 * frames 0-2 startup (no hitbox), first tick on frame 3, flurry ticks on
 * frames 3/5/7, heavy finisher on frame 10, frames 12-15 recovery (no hitbox).
 * The cone anchors 40px in front of Theo (locked facing) and rides with him.
 * Range/backReach are measured from Theo; laneTolerance is in lane units.
 */
export const SPIRIT_FIST_BARRAGE = {
  duration: 0.941,
  fps: 17,
  anchorOffset: 40,
  tickFrames: [3, 5, 7] as const,
  tickDamage: 5,
  finisherFrame: 10,
  finisherDamage: 14,
  range: 255,
  finisherRange: 275,
  backReach: 20,
  laneTolerance: 0.9,
  tickKnockback: 8,
  finisherKnockback: 34,
  stagger: 0.22,
  bossStagger: 0.06,
  finisherStagger: 0.35,
  bossFinisherStagger: 0.12,
} as const;

export const THEO_SKILL_ATLASES: Record<TheoAtlasEffectKind, EffectAtlasDefinition> = {
  spiritFistBarrage: {
    asset: 'theoBarrage',
    file: 'theo-spirit-fist-barrage-atlas-v2.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  seismicCounter: {
    asset: 'theoCounter',
    file: 'theo-seismic-counter-atlas-v2.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  earthAegis: {
    asset: 'theoAegis',
    file: 'theo-earth-aegis-atlas-v2.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  golemAwakening: {
    asset: 'theoAwakening',
    // Supplied v2 golem sheet (2048², 4×4, cell 512, 16 frames): sigil + beam
    // manifest, spirit golem, gauntleted fists, streaming punches, the slam
    // (frame 7), the gold-burst cataclysm and rock-spike eruptions (8-11), then
    // the quake rings and smoke tail (12-15). Cell edges are feathered so the
    // art's clipped beams/dust fade instead of ending in hard rectangles.
    file: 'theo-golem-awakening-atlas-v2.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
};

/** Vexa's four supplied skill sheets (2048², 4×4, cell 512, 16-frame sequences). */
export const VEXA_SKILL_ATLASES: Record<VexaAtlasEffectKind, EffectAtlasDefinition> = {
  shadowBlink: {
    asset: 'vexaBlink',
    file: 'vexa-shadow-blink-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  crescentSweep: {
    asset: 'vexaSweep',
    file: 'vexa-crescent-sweep-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  hallOfMirrors: {
    asset: 'vexaMirrors',
    file: 'vexa-hall-of-mirrors-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  phantomEclipse: {
    asset: 'vexaEclipse',
    file: 'vexa-phantom-eclipse-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
};

/**
 * Grimm's supplied pet-VFX sheet (2048², 4×4, cell 512). One image carries four
 * four-frame sequences, so it is registered once and windowed per effect:
 * row 0 pounce (claw hits on frame 2), row 1 the Hex mark it leaves, row 2 the
 * Eclipse Howl ring, row 3 the empowerment/fade overlay.
 */
export const GRIMM_VFX_ATLAS: EffectAtlasDefinition = {
  asset: 'grimmVfx',
  file: 'grimm-skill-vfx-atlas.webp',
  width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
};

/** One windowed sequence inside a shared 4×4 VFX sheet. */
export interface VfxWindow {
  first: number;
  last: number;
  fps: number;
  duration: number;
  /** Drive the frames from the effect's progress instead of its clock (travelling effects). */
  progress?: boolean;
  /** Loop the window for the effect's whole life (travelling projectiles). */
  loop?: boolean;
}

export const GRIMM_VFX_FRAMES: Record<GrimmVfxKind, VfxWindow> = {
  grimmPounce: { first: 0, last: 3, fps: 15, duration: 0.28 },
  grimmHexBurst: { first: 4, last: 7, fps: 14, duration: 0.3 },
  eclipseHowl: { first: 8, last: 11, fps: 14, duration: 0.32 },
  grimmEmpower: { first: 12, last: 15, fps: 11, duration: 0.4 },
};

export function isGrimmVfxKind(kind: string): kind is GrimmVfxKind {
  return kind === 'grimmPounce' || kind === 'grimmHexBurst' || kind === 'eclipseHowl' || kind === 'grimmEmpower';
}

/**
 * Vexa's supplied Crescent Hex Bolt sheet (2048², 4×4, cell 512), again one
 * image with four windowed rows: cast/muzzle flash, the bolt in flight, the
 * impact + Hex tag, and the max-range fade.
 */
export const VEXA_BOLT_ATLAS: EffectAtlasDefinition = {
  asset: 'vexaBolt',
  file: 'vexa-crescent-hex-bolt-atlas.webp',
  width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
};

export const VEXA_BOLT_FRAMES: Record<VexaBoltVfxKind, VfxWindow> = {
  // 0-3 cast: crescent spark -> runic ring -> bolt surge -> fading ring, at the staff tip.
  hexBoltCast: { first: 0, last: 3, fps: 17, duration: 0.24 },
  // 4-7 flight: hex dart -> shadow-flame crescent -> crescent -> glowing tail,
  // expanded across the bolt's travel instead of a fixed clock.
  hexBolt: { first: 4, last: 7, fps: 14, duration: HEX_BOLT.duration, progress: true },
  // 8-11 impact: starburst -> cleave splash -> crescent Hex brand -> shard scatter.
  hexBoltHit: { first: 8, last: 11, fps: 14, duration: 0.3 },
  // 12-15 max range: breaking wisps -> ribbons -> haze -> fading glints.
  hexBoltFade: { first: 12, last: 15, fps: 14, duration: 0.3 },
};

/**
 * Pebble's supplied pet-VFX sheet (2048², 4×4, cell 512): jade stone toss, the
 * Earth Mark it leaves, the Earth-Spirit Resonance ring and the micro-shield
 * dome. One image again, windowed per effect.
 */
export const PEBBLE_VFX_ATLAS: EffectAtlasDefinition = {
  asset: 'pebbleVfx',
  file: 'pebble-skill-vfx-atlas.webp',
  width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
};

/**
 * Shared 6-row × 4-column traveling projectile sheet for the 6 elemental
 * companion pets (2048², cell 512×341.3). Rows 0..5 match:
 * frost-wisp, ember-pup, spark-kit, lotus-moth, petal-crane, ruby-owl.
 */
export const PET_PROJECTILES_ATLAS: EffectAtlasDefinition = {
  asset: 'petProjectiles',
  file: 'pet-projectiles-atlas.webp',
  width: 2048, height: 2048, columns: 4, rows: 6, cellSize: 512,
};

export const PET_PROJECTILE_ROW: Readonly<Record<string, number>> = {
  'frost-wisp': 0,
  'ember-pup': 1,
  'spark-kit': 2,
  'lotus-moth': 3,
  'petal-crane': 4,
  'ruby-owl': 5,
};

/**
 * Shared 7-row × 4-column traveling projectile sheet for the 7 stage-exclusive
 * companion pets (2048², cell 512×292.6). Rows 0..6 match STAGE_PET_IDS:
 * mochi, kurobo, raijin-ko, vesper, kori-bi, silkie, chibi-kage. Columns per
 * row: launch spark, mid-flight A, mid-flight B, impact burst.
 */
export const STAGE_PET_PROJECTILES_ATLAS: EffectAtlasDefinition = {
  asset: 'stagePetProjectiles',
  file: 'stage-pet-projectiles-atlas.webp',
  width: 2048, height: 2048, columns: 4, rows: 7, cellSize: 512,
};

export const STAGE_PET_PROJECTILE_ROW: Readonly<Record<string, number>> = {
  mochi: 0,
  kurobo: 1,
  'raijin-ko': 2,
  vesper: 3,
  'kori-bi': 4,
  silkie: 5,
  'chibi-kage': 6,
};

export const PEBBLE_VFX_FRAMES: Record<PebbleVfxKind | 'pebbleStone', VfxWindow> = {
  // 0-1 cast: gathering swirl -> launch ring, at Pebble's shoulder.
  pebbleStoneCast: { first: 0, last: 1, fps: 15, duration: 0.2 },
  // 2-3 flight: the streaking jade crystal, looped for the whole flight.
  pebbleStone: { first: 2, last: 3, fps: 16, duration: 0.5, loop: true },
  // 4-7 impact: crystal burst -> rocky Earth Mark -> ripple -> rune fade.
  pebbleEarthMark: { first: 4, last: 7, fps: 14, duration: 0.3 },
  // 8-11 sync: inward vortex -> emerald shockwave -> shrine halo -> shield ring.
  pebbleResonance: { first: 8, last: 11, fps: 14, duration: 0.32 },
  // 12-15 the jade micro-shield dome and its fade.
  pebbleShield: { first: 12, last: 15, fps: 11, duration: 0.4 },
};

export function pebbleVfxFor(kind: string): VfxWindow | undefined {
  if (kind === 'pebbleStoneCast' || kind === 'pebbleStone' || kind === 'pebbleEarthMark'
    || kind === 'pebbleResonance' || kind === 'pebbleShield') {
    return PEBBLE_VFX_FRAMES[kind as PebbleVfxKind | 'pebbleStone'];
  }
  return undefined;
}

/**
 * Lumi's supplied Spirit Arrow sheet: cast flash -> the streaking arrow (with
 * its feather wake) -> the impact starburst and runic mark -> the max-range
 * dissolve. One image, four windows.
 */
export const LUMI_ARROW_VFX_ATLAS: EffectAtlasDefinition = {
  asset: 'lumiSpiritArrow',
  file: 'lumi-spirit-arrow-atlas-v2.webp',
  width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
};

export const LUMI_ARROW_VFX_FRAMES: Record<LumiArrowVfxKind, VfxWindow> = {
  // 0-3 muzzle: the bow ring gathers and the shaft forms, at Lumi's bow tip.
  lumiArrowCast: { first: 0, last: 3, fps: 16, duration: 0.25 },
  // 4-7 flight: arrow -> feather wake -> long shaft -> tail, looped at 640px/s.
  spiritArrow: { first: 4, last: 7, fps: 14, duration: SPIRIT_ARROW.duration, loop: true },
  // 8-11 impact: starburst -> feather fan -> runic ring -> shard scatter.
  lumiArrowHit: { first: 8, last: 11, fps: 14, duration: 0.29 },
  // 12-15 max range: the shaft breaks into motes and fades.
  lumiArrowFade: { first: 12, last: 15, fps: 14, duration: 0.29 },
};

export function lumiArrowVfxFor(kind: string): VfxWindow | undefined {
  if (kind === 'lumiArrowCast' || kind === 'spiritArrow' || kind === 'lumiArrowHit' || kind === 'lumiArrowFade') {
    return LUMI_ARROW_VFX_FRAMES[kind as LumiArrowVfxKind];
  }
  return undefined;
}

export function vexaBoltVfxFor(kind: string): VfxWindow | undefined {
  if (kind === 'hexBoltCast' || kind === 'hexBolt' || kind === 'hexBoltHit' || kind === 'hexBoltFade') {
    return VEXA_BOLT_FRAMES[kind];
  }
  return undefined;
}

export const HANA_SKILL_ATLASES: Record<HanaAtlasEffectKind, EffectAtlasDefinition> = {
  blossomSnare: {
    asset: 'hanaBlossomSnare',
    file: 'hana-skill1-blossom-snare.webp',
    width: 1024, height: 1024, columns: 4, rows: 4, cellSize: 256,
  },
  starfallRibbon: {
    asset: 'hanaStarfallRibbon',
    file: 'hana-skill2-starfall-ribbon.webp',
    width: 1024, height: 1024, columns: 4, rows: 4, cellSize: 256,
  },
  dreamstepBloom: {
    asset: 'hanaDreamstepBloom',
    file: 'hana-skill3-dreamstep-bloom.webp',
    width: 1024, height: 1024, columns: 4, rows: 4, cellSize: 256,
  },
  thousandPetalEclipse: {
    asset: 'hanaThousandPetalEclipse',
    file: 'hana-skill4-thousand-petal-eclipse.webp',
    width: 1024, height: 1024, columns: 4, rows: 4, cellSize: 256,
  },
};

export const HANA_BOLT_VFX_ATLAS: EffectAtlasDefinition = {
  asset: 'hanaPetalBolt',
  file: 'hana-basic-petal-bolt.webp',
  width: 1024, height: 1024, columns: 4, rows: 4, cellSize: 256,
};

// Blue-dragon VFX atlas rebuilt from the user's projectile sheet: one
// element per effect kind in the 4x4 grid (cell row/col per kind lives in
// the renderer's JORUX_VFX_CELL map).
export const JORUX_VFX_ATLAS: EffectAtlasDefinition = {
  asset: 'joruxVfx',
  file: 'jorux_vfx.webp',
  width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
};

// Jorux's cast-pose sheet (full-body poses, drawn in place of the base
// attack/special rows while a skill casts): rows are sigilSpread /
// rubyLance / crimsonSwap / ultimate, 4 cast frames each, baseline y=491
// in 512px cells — same convention as the hero + state sheets.
// Jorux ult finisher sequence (user sheet): 16 frames left->right,
// top->bottom — vortex forms, sky dragon emerges/coils, dives, impact
// explosion, flame residue and embers fading. Played piecewise across the
// Sky Dragon Descent timeline (summon -> hover -> dive -> impact).
export const JORUX_ULT_ATLAS: EffectAtlasDefinition = {
  asset: 'joruxUlt',
  file: 'jorux_ult.webp',
  width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
};

export const JORUX_SKILLS_ATLAS: EffectAtlasDefinition = {
  asset: 'joruxSkills',
  file: 'jorux_skills.webp',
  width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
};

export const HANA_BOLT_VFX_FRAMES: Record<HanaBoltVfxKind, VfxWindow> = {
  petalBoltCast: { first: 0, last: 3, fps: 16, duration: 0.25 },
  petalBolt: { first: 4, last: 7, fps: 14, duration: 0.55, loop: true },
  petalBoltHit: { first: 8, last: 11, fps: 16, duration: 0.25 },
  petalBoltFade: { first: 12, last: 15, fps: 14, duration: 0.29 },
};

export function hanaBoltVfxFor(kind: string): VfxWindow | undefined {
  if (kind === 'petalBoltCast' || kind === 'petalBolt' || kind === 'petalBoltHit' || kind === 'petalBoltFade') {
    return HANA_BOLT_VFX_FRAMES[kind as HanaBoltVfxKind];
  }
  return undefined;
}

export const SKILL_ATLASES: Record<AtlasSkillEffectKind, EffectAtlasDefinition> = {
  ...YUKI_SKILL_ATLASES,
  ...REN_SKILL_ATLASES,
  ...ZEKO_SKILL_ATLASES,
  ...LUMI_SKILL_ATLASES,
  ...THEO_SKILL_ATLASES,
  ...VEXA_SKILL_ATLASES,
  ...HANA_SKILL_ATLASES,
};

export const SAMURAI_BOSS_SKILLS: Record<SamuraiBossAttackKind, {
  name: string;
  phase: 1 | 2;
  windup: number;
  duration: number;
  damage: number;
}> = {
  kanaboCleave: { name: 'Kanabō Cleave', phase: 1, windup: 0.7, duration: 1.3, damage: 18 },
  corruptedCharge: { name: 'Corrupted Charge', phase: 1, windup: 0.7, duration: 1.8, damage: 20 },
  shrineSlammer: { name: 'Shrine Slammer', phase: 1, windup: 0.8, duration: 1.8, damage: 22 },
  hellFlameGroundPound: { name: 'Hell-Flame Ground Pound', phase: 2, windup: 0.65, duration: 2.35, damage: 14 },
  demonicCyclone: { name: 'Demonic Cyclone', phase: 2, windup: 0.7, duration: 2, damage: 10 },
  cataclysmicShatter: { name: 'Cataclysmic Shrine Shatter', phase: 2, windup: 1.8, duration: 3.2, damage: 32 },
};

export const SAMURAI_BOSS_ATLASES: Record<SamuraiBossAttackKind, EffectAtlasDefinition> = {
  kanaboCleave: {
    asset: 'boss1KanaboCleave',
    file: 'boss-1-kanabo-cleave-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
  },
  corruptedCharge: {
    asset: 'boss1CorruptedCharge',
    file: 'boss-1-corrupted-charge-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
  },
  shrineSlammer: {
    asset: 'boss1ShrineSlammer',
    file: 'boss-1-shrine-slammer-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
  },
  hellFlameGroundPound: {
    asset: 'boss1HellFlameGroundPound',
    file: 'boss-1-hell-flame-ground-pound-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
  },
  demonicCyclone: {
    asset: 'boss1DemonicCyclone',
    file: 'boss-1-demonic-cyclone-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
  },
  cataclysmicShatter: {
    asset: 'boss1CataclysmicShatter',
    file: 'boss-1-cataclysmic-shatter-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
  },
};

export const HERO_RENDER_SIZE = 148;
/** How long the death state row plays on the canvas before the results overlay
 *  covers it. The runtime keeps painting for this long, then idles. */
export const DEATH_ANIM_MS = 1000;

/**
 * Boss-hit shove. The impulse decays linearly across `duration`, so the hero
 * travels ~`speed * duration / 2` ≈ 19px — enough to read as a hit, small
 * enough that it can never push her into the next telegraph by itself.
 * Minion chip damage never triggers it (`damagePlayerFromBoss` only).
 */
export const PLAYER_KNOCKBACK = { duration: 0.18, speed: 210 } as const;

/**
 * How long the hurt pose (state row 1) plays after real damage. Deliberately a
 * separate clock from `player.inv`: invulnerability is handed out by dashes,
 * boss intros, boss deaths and ultimates too, and reading it as "she was hit"
 * made her flinch every time a boss arrived or died.
 */
export const HURT_POSE_SECONDS = 0.45;

/** Boss 1 alone is enlarged; heroes, regular demons, and other bosses keep their sizes. */
export const SAMURAI_BOSS_SIZE = 320;

export const ASURA_BOSS_SKILLS: Record<AsuraBossAttackKind, {
  name: string;
  phase: 1 | 2;
  windup: number;
  duration: number;
  damage: number;
}> = {
  twinFlurry: { name: 'Twin-Blade Six-Fold Flurry', phase: 1, windup: 0.75, duration: 2.15, damage: 9 },
  chainSnare: { name: 'Molten Chain Snare', phase: 1, windup: 0.85, duration: 2.0, damage: 16 },
  brazierVolley: { name: 'Brazier Leap & Magma Spear Volley', phase: 1, windup: 0.7, duration: 2.5, damage: 16 },
  ashTempest: { name: 'Volcanic Wheel: Ash Tempest', phase: 2, windup: 0.8, duration: 2.6, damage: 12 },
  titansShatter: { name: 'Titan\u2019s Shatter & Magma Surge', phase: 2, windup: 0.6, duration: 2.8, damage: 18 },
  thousandArmCataclysm: { name: 'Asura\u2019s Thousand-Arm Cataclysm', phase: 2, windup: 1.6, duration: 6.1, damage: 14 },
};

/** Asura towers over the other bosses; heroes, regular demons, and other bosses keep their sizes. */
export const ASURA_BOSS_SIZE = 310;

/** Story Stage 2 boss HP — SB_B05 recalibration (verified multi-tick skill damage; flat 600–650 band). Survival wave bosses keep generic stage scaling. */
export const ASURA_STORY_HP = 650;

/** Boss 3 — Dragon-Oni, Warlord of the Cursed Storm (Stage 3 / bossId 'dragononi'). */
export const DRAGON_ONI_BOSS_SKILLS: Record<DragonOniBossAttackKind, {
  name: string;
  phase: 1 | 2;
  windup: number;
  duration: number;
  damage: number;
}> = {
  shadowGlaiveCrescent: { name: 'Shadow-Glaive Crescent', phase: 1, windup: 0.7, duration: 1.6, damage: 14 },
  draconicMaw: { name: 'Draconic Maw Projection', phase: 1, windup: 0.85, duration: 2.0, damage: 16 },
  stormGlaiveDive: { name: 'Storm-Glaive Dive', phase: 1, windup: 0.75, duration: 1.9, damage: 18 },
  twinVortex: { name: 'Twin Abyssal Vortex', phase: 2, windup: 0.9, duration: 3.4, damage: 12 },
  obsidianFangs: { name: 'Obsidian Fang Eruption', phase: 2, windup: 0.8, duration: 2.2, damage: 16 },
  crescentEclipse: { name: 'Crescent Eclipse: Dragon-Storm Cataclysm', phase: 2, windup: 1.6, duration: 6.2, damage: 16 },
};

/** Broad wings and tail need a larger frame than the other bosses. */
export const DRAGON_ONI_BOSS_SIZE = 330;

/** Story Stage 3 boss HP — SB_B05 recalibration (flat 600–650 band; kits, not health, separate the bosses). Survival keeps generic stage scaling. */
export const DRAGON_ONI_STORY_HP = 650;

/** Boss 4 — Demon God, Sovereign of the Eclipse (Stage 4 / bossId 'demongod'). */
export const DEMON_GOD_BOSS_SKILLS: Record<DemonGodBossAttackKind, {
  name: string;
  phase: 1 | 2;
  windup: number;
  duration: number;
  damage: number;
}> = {
  abyssalGlide: { name: 'Abyssal Eclipse Glide', phase: 1, windup: 0.65, duration: 1.7, damage: 15 },
  bloodMoonCrescent: { name: 'Blood-Moon Crescent', phase: 1, windup: 0.8, duration: 2.0, damage: 16 },
  judgmentPlunge: { name: 'Judgment Plunge', phase: 1, windup: 0.9, duration: 2.2, damage: 18 },
  crimsonBarrage: { name: 'Crimson Lightning Barrage', phase: 2, windup: 0.8, duration: 3.0, damage: 14 },
  abyssRiftSnare: { name: 'Abyssal Rift & Crystal Snare', phase: 2, windup: 0.85, duration: 2.6, damage: 18 },
  bloodEclipseCataclysm: { name: 'Cataclysm of the Blood Eclipse', phase: 2, windup: 1.7, duration: 6.0, damage: 18 },
};

/** The Demon God's halo and wings need the largest frame of any boss so far. */
export const DEMON_GOD_BOSS_SIZE = 335;

/** Story Stage 4 boss HP anchor — SB_B05 recalibration keeps Demon God at 600 (600 measured best-fit). Survival keeps generic scaling. */
export const DEMON_GOD_STORY_HP = 600;

/** Boss 5 — Kitsune, the Nine-Tailed Mirage (Stage 5 / bossId 'kitsune'). Fastest, most evasive boss: dash-throughs, phantom thrust fans, fox-fire pillars, clone ambushes, homing wisps. */
export const KITSUNE_BOSS_SKILLS: Record<KitsuneBossAttackKind, {
  name: string;
  phase: 1 | 2;
  windup: number;
  duration: number;
  damage: number;
}> = {
  // SB_B05 home-truth numbers: threat has to come from landed rate (homing wisps,
  // converging clones, punish dash), not from health.
  spiritMistDash: { name: 'Spirit-Mist Dash', phase: 1, windup: 0.5, duration: 1.5, damage: 20 },
  phantomThrust: { name: 'Five-Fold Phantom Thrust', phase: 1, windup: 0.6, duration: 1.8, damage: 12 },
  foxFireSpire: { name: 'Fox-Fire Spire', phase: 1, windup: 0.75, duration: 2.2, damage: 14 },
  mirageAmbush: { name: 'Mirage Clone Ambush', phase: 2, windup: 0.7, duration: 2.4, damage: 14 },
  wispBarrage: { name: 'Soul-Wisp Spiral Barrage', phase: 2, windup: 0.8, duration: 2.6, damage: 10 },
  kitsuneRequiem: { name: 'Moonlit Kitsune Requiem', phase: 2, windup: 1.8, duration: 5.4, damage: 20 },
};

/** Her nine tails blaze wider than any other boss frame. */
/**
 * Kitsune's six generated skill-VFX sheets (2048², 4×4, 16 sequential frames each:
 * frames 1-3 telegraph, 4-12 active hit, 13-16 dissipation). The generator bled the
 * art onto pure black, so the build converts luminance to alpha (floor 6, gamma 0.85,
 * colours straightened) and resizes premultiplied — the sheets read as additive glow
 * without needing `globalCompositeOperation = 'lighter'`.
 */
export const KITSUNE_BOSS_ATLASES: Record<KitsuneBossAttackKind, EffectAtlasDefinition> = {
  spiritMistDash: {
    asset: 'boss5KitsuneMist',
    file: 'boss-5-kitsune-spirit-mist-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  phantomThrust: {
    asset: 'boss5KitsuneThrust',
    file: 'boss-5-kitsune-phantom-thrust-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  foxFireSpire: {
    asset: 'boss5KitsuneSpire',
    file: 'boss-5-kitsune-fox-fire-spire-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  mirageAmbush: {
    asset: 'boss5KitsuneMirage',
    file: 'boss-5-kitsune-mirage-clone-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  wispBarrage: {
    asset: 'boss5KitsuneWisp',
    file: 'boss-5-kitsune-soul-wisp-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  kitsuneRequiem: {
    asset: 'boss5KitsuneRequiem',
    file: 'boss-5-kitsune-requiem-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
};

/**
 * Render size only. The supplied sheet keeps ~6% empty padding under her feet and
 * its art fills 430/512 of a cell, so 380 puts her ~319px tall on screen (the
 * samurai's 320) — see the kitsune seat offset in `drawEnemy`.
 */
export const KITSUNE_BOSS_SIZE = 380;

/** Story Stage 5 boss HP anchor — SB_B05 measured at 700 HP. Survival keeps generic stage scaling. */
export const KITSUNE_STORY_HP = 700; // SB_B05 measured at 700 HP; homing wisps carry the threat, health just rides along.

/** Clone convergence offset (px from the locked spot) — mid-field, so the center is never free. */
export const KITSUNE_CLONE_OFFSET = 135;

/** Homing soul-wisp cruise speed (px/s) for the Spiral Barrage. */
export const KITSUNE_WISP_SPEED = 265;

/** Boss 6 — Arachnid, Queen of the Webbed Abyss (Stage 6 / bossId 'arachnid'). Relentless skittering rushdown, crimson-violet cross-cleaves, venom-crystal eruptions, web snares, and subterranean ambushes. */
export const ARACHNID_BOSS_SKILLS: Record<ArachnidBossAttackKind, {
  name: string;
  phase: 1 | 2;
  windup: number;
  duration: number;
  damage: number;
}> = {
  // SB_B06_Arachnid calibration: final-boss timings & damage bands.
  skitteringRush: { name: 'Skittering Scythe Rush', phase: 1, windup: 0.55, duration: 1.6, damage: 22 },
  crossCleave: { name: 'Crimson-Violet Cross Cleave', phase: 1, windup: 0.65, duration: 1.9, damage: 14 },
  venomCrystalStomp: { name: 'Venom-Crystal Stomp', phase: 1, windup: 0.8, duration: 2.2, damage: 30 },
  shadowSilkSnare: { name: 'Shadow-Silk Snare', phase: 2, windup: 0.6, duration: 2.4, damage: 16 },
  subterraneanAmbush: { name: 'Subterranean Ambush', phase: 2, windup: 0.7, duration: 2.6, damage: 16 },
  abyssalBroodCataclysm: { name: 'Abyssal Brood Cataclysm', phase: 2, windup: 1.9, duration: 3.4, damage: 18 },
};

/** Her eight razor-tipped legs and sweeping dual scythes fill a wide boss frame. */
export const ARACHNID_BOSS_SIZE = 340;

/** Story Stage 6 boss HP anchor — SB_B06_Arachnid calibrated final-boss plateau (800–950 band). Survival keeps generic scaling. */
export const ARACHNID_STORY_HP = 900;

/** Bite damage when stepping onto an active Shadow-Silk web (3 webs × 8 + 16 lunge). */
export const ARACHNID_WEB_DAMAGE = 8;

/** Movement multiplier applied while snared by Arachnid's Shadow-Silk webs. */
export const ARACHNID_WEB_SLOW = 0.52;

/** Duration (s) of the slow applied when stepping onto a Shadow-Silk web. */
export const ARACHNID_WEB_SLOW_DURATION = 1.9;

/** Cruise speed (px/s) of Arachnid's intersecting Crimson-Violet crescent waves. */
export const ARACHNID_WAVE_SPEED = 430;

/**
 * Boss 7 — Sovereign Kurokage, The Six-Seal Demon Lord (Abyss Mode finale,
 * Stage 7: The Throne of the Six Seals). Accessible only after all six Hell
 * Levels are broken. Kurokage fights in three phases keyed to his HP:
 *  - Phase 1 (100–66%): Sealed Form — the obsidian-and-gold ō-yoroi shogun,
 *    six magatama seal orbs, the Kuro-Maru nodachi. Fields the seal-clanned
 *    edicts (Twin-Flame, Tempest, Mirage Silk).
 *  - Phase 2 (66–30%): Sealed Form enraged — adds the arena-wide Judgment of
 *    the Six Seals and summons Imperial Seal-Guard minions.
 *  - Phase 3 (<30%): Awakened Form — demon horns, the seventh-seal wing-halo,
 *    dual blades. Shatters into a 2.5s invincible transition, then unleashes
 *    Severing Iaido, Sovereign's Decree (reflects projectiles), Judgment, and
 *    the P3-only Calamity Convergence (3-beat gauntlet + 2.5s exhausted kneel).
 *
 * The `phase` field is the phase at which a skill unlocks; the AI gates on
 * `phase <= currentPhase` and draws from explicit per-phase pools so each
 * phase reads as a distinct kit.
 */
export const KUROKAGE_BOSS_SKILLS: Record<KurokageBossAttackKind, {
  name: string;
  /** Unlock phase: the skill is available in this phase and every later phase. */
  phase: 1 | 2 | 3;
  windup: number;
  duration: number;
  damage: number;
}> = {
  // S1 — P1+ (all phases): disciplined iaido slash. P3 upgrades to a 3-hit blink chain.
  severingIaido: { name: 'Severing Iaido', phase: 1, windup: 0.6, duration: 1.9, damage: 24 },
  // S2 — P2+: Oni + Asura flame-edict — twin flame bursts.
  twinFlameEdict: { name: 'Twin-Flame Edict', phase: 2, windup: 0.7, duration: 2.0, damage: 20 },
  // S3 — P1+: Dragon-Oni + Demon God tempest — a sweeping eclipse storm. Promoted to
  // phase 1: with only the iaido and a barrier in the first third of a 1800 HP bar,
  // the sovereign spent 34% of his health as a training dummy.
  tempestEclipse: { name: 'Tempest Eclipse', phase: 1, windup: 0.8, duration: 2.2, damage: 24 },
  // S4 — P2+: Kitsune + Arachnid mirage — silk snare webs the field.
  mirageSilkSnare: { name: 'Mirage Silk Snare', phase: 2, windup: 0.75, duration: 2.2, damage: 18 },
  // S5 — P1+ (all phases): Sovereign's Decree counter barrier. P3 reflects projectiles.
  sovereignsDecree: { name: "Sovereign's Decree", phase: 1, windup: 0.5, duration: 2.2, damage: 0 },
  // S6 — P2+: arena-wide celestial blade beam across the six seals. The hardest
  // single hit in the game, and it belongs to the last boss.
  judgmentSixSeals: { name: 'Judgment of the Six Seals', phase: 2, windup: 1.3, duration: 3.2, damage: 32 },
  // S7 — P3-only: 3-beat elemental gauntlet (one lane each), then a short kneel.
  calamityConvergence: { name: 'Calamity Convergence', phase: 3, windup: 1.2, duration: 4.4, damage: 26 },
};

/** Kurokage is the largest boss in the game — ō-yoroi, halo, wing-blades. */
export const KUROKAGE_BOSS_SIZE = 400;

/**
 * Fraction of incoming knockback the sovereign simply ignores. He is 400px of
 * ō-yoroi on a throne of seals; a katana does not move him. Without this, a hunter
 * mashing lights walked him across the arena and out of reach at the wall.
 */
export const KUROKAGE_KNOCKBACK_RESIST = 0.8;

/**
 * Phase-3 blink-step. Phases 1–2 keep the regal 124px/s stalk — he closes on you at
 * his own pace. At <30% HP the Awakened Form stops conceding the arena: the moment
 * the hunter opens more than `RANGE` px between attacks, he warps in to `LANDING`
 * px, leaving a fading afterimage at the spot he left. A kite that worked for two
 * phases stops working for the third.
 */
/**
 * His stride while stalking. 124px/s is about half the hunter's run: he closes at
 * his own pace, which is what makes a good kite a real answer for two thirds of
 * the fight. Phase 3 multiplies this (see `KUROKAGE_PHASE_THREE_SPEED_MUL`).
 */
export const KUROKAGE_STALK_SPEED = 124;

/**
 * Phase-3 stride multiplier. The Awakened Form stops walking you down at the
 * regal pace: 124 → 167px/s, still slower than the hunter but no longer
 * something a steady backpedal outruns between warps.
 */
export const KUROKAGE_PHASE_THREE_SPEED_MUL = 1.35;

/**
 * Fraction of incoming damage the Awakened Form still takes — his ō-yoroi hardens
 * as the seals break, so a tenth of every hit is shrugged off.
 *
 * The exhausted kneel after Calamity Convergence is exempt (see `damageEnemy`):
 * that 1.2s window is the one the fight asks the hunter to spend, and discounting
 * it would tax the only reward the phase offers.
 */
export const KUROKAGE_PHASE_THREE_DAMAGE_TAKEN = 0.9;

export const KUROKAGE_BLINK_RANGE = 220;
export const KUROKAGE_BLINK_LANDING = 150;
/**
 * Warp cadence. The blink only exists in Phase 3 (`updateKurokageBoss` gates it on
 * the phase), so this is a P3 knob by construction — there is no sealed-form value
 * to keep in sync. 2.2 → 1.7s: the cadence is what actually pressures a kite, since
 * the 175–220px band where his 167px/s stride would matter is only 45px wide.
 */
export const KUROKAGE_BLINK_COOLDOWN = 1.7;
export const KUROKAGE_BLINK_GHOST_LIFE = 0.45;

/**
 * Kurokage HP anchor — the toughest boss, and the longest fight in the game: the
 * six-wave gauntlet is the walk up, this is the fight.
 *
 * Raised 1200 → 1800 with the rank pass, then 1800 → 3200 once it was measured:
 * a level-6 hunter lands ~82 damage/s in sustained contact, so 1800 HP was a
 * 22-second finale — shorter than the walk up to it. 3200 sits at 3.5× the Stage-6
 * Arachnid anchor (900), which is what "he is the last fight" has to mean in a
 * game where every other lord dies in 7–11 seconds.
 */
export const KUROKAGE_STORY_HP = 3200;

/**
 * Kurokage's pool in the Story campaign finale only.
 *
 * The 3200 wall above is the endless/Abyss anchor (Survival loops scale it
 * further). In Story he arrives after six stages of linear HP growth with a
 * flat hero damage curve, and Phase 3's Decree already zeroes your damage
 * for stretches — at 3200 the finale slogged past the length of the walk up
 * to it and heroes (especially low-damage melee) felt helpless. 2200 is
 * still ~2.4x the Stage-6 Arachnid anchor (900): clearly the last fight,
 * without the damage-sponge tail. Difficulty multipliers apply on top.
 */
export const KUROKAGE_CAMPAIGN_HP = 2200;

/**
 * Kurokage's pool when Boss Rush fight VII reaches the throne.
 *
 * The rush is a chain of short fights (the six lords sit on 180–333 HP on its own
 * curve), but his three seals are HP-gated — at the curve's ~364 HP a hunter with
 * contact damage blows through Phase 1 before the iaido lands, and the Awakened
 * Form never arrives. 900 is ~2.5× the curve and ~28% of his story pool: enough
 * bar for all three phases to breathe, still a gauntlet fight rather than a
 * campaign finale.
 */
export const KUROKAGE_RUSH_HP = 900;

/** Abyss Mode wave count: the 6 minified lord waves + the Kurokage finale. */
export const ABYSS_WAVE_COUNT = 7;

/** Kurokage intro copy (Stage loading / boss intro banner). */
export const KUROKAGE_TITLE = 'Sovereign Kurokage, The Six-Seal Demon Lord';
export const KUROKAGE_THREAT = 'The six seals break. Face the sovereign.';

/**
 * Kurokage's Calamity Echoes: minified versions of Bosses 1–6, summoned during
 * Phases 2 and 3. Each echo reuses its source boss's 4×4 sprite sheet at a
 * reduced render scale (45–52%) so it never obscures Kurokage's telegraphs.
 * The elemental color matches the source boss's monolith hue.
 */
export interface KurokageMiniBossSpec {
  /** Source boss whose atlas the echo reuses. */
  bossId: BossId;
  /** Elemental color for the echo aura/outline. */
  color: string;
  /** Echo HP pool (2–4 hunter hits). */
  hp: number;
  /** Render-size scale relative to the source boss's full size. */
  scale: number;
}

/**
 * Echo HP was 60–80, i.e. two to four hunter hits: the sovereign's signature
 * mechanic read as extra targets rather than pressure. Doubled, they cost the
 * player real attention without outshining the boss they serve.
 */
export const KUROKAGE_MINI_BOSSES: Record<MiniBossId, KurokageMiniBossSpec> = {
  oni_lord: { bossId: 'samurai', color: '#ef4444', hp: 120, scale: 0.48 },
  asura: { bossId: 'inferno', color: '#f97316', hp: 130, scale: 0.48 },
  dragon_oni: { bossId: 'dragononi', color: '#a78bfa', hp: 150, scale: 0.48 },
  demon_god: { bossId: 'demongod', color: '#f43f5e', hp: 150, scale: 0.48 },
  kitsune: { bossId: 'kitsune', color: '#38bdf8', hp: 130, scale: 0.45 },
  arachnid: { bossId: 'arachnid', color: '#e879f9', hp: 130, scale: 0.48 },
};

/**
 * HP-triggered Calamity Echo summon waves. Each wave fires when Kurokage's HP
 * drops to or below the trigger fraction. A new wave is suppressed while
 * previous echoes are still alive (max 2 active at once).
 */
export interface KurokageSummonWave {
  /** HP fraction (of maxHp) at or below which this wave triggers. */
  hpTrigger: number;
  /** Phase in which this wave is active. */
  phase: 1 | 2 | 3;
  /** The two minified bosses summoned by this wave. */
  miniBosses: [MiniBossId, MiniBossId];
}

export const KUROKAGE_SUMMON_WAVES: readonly KurokageSummonWave[] = [
  // Phase 2 — Wave A: Mini Oni Lord + Mini Asura.
  { hpTrigger: 0.60, phase: 2, miniBosses: ['oni_lord', 'asura'] },
  // Phase 2 — Wave B: Mini Dragon-Oni + Mini Demon God.
  { hpTrigger: 0.42, phase: 2, miniBosses: ['dragon_oni', 'demon_god'] },
  // Phase 3 — Wave C: Mini Kitsune + Mini Arachnid (optional pressure).
  { hpTrigger: 0.20, phase: 3, miniBosses: ['kitsune', 'arachnid'] },
];

/**
 * Kurokage skill VFX sheet blueprint (Phase 6 / low-priority).
 *
 * Each skill maps to a 4×4 additive black-BG atlas (16 frames, rendered with
 * globalCompositeOperation = 'lighter'). The atlases are external art assets;
 * when dropped into the VFX atlas registry, these filenames wire the sheets in.
 * Until then, procedural VFX in renderer.ts drawKurokageAttackEffects serves as
 * the visual fallback.
 */
export const KUROKAGE_VFX_SHEETS: Record<KurokageBossAttackKind, string> = {
  severingIaido: 'lord1_s1_iaido.webp',
  twinFlameEdict: 'lord1_s2_twinflame.webp',
  tempestEclipse: 'lord1_s3_tempest.webp',
  mirageSilkSnare: 'lord1_s4_miragesilk.webp',
  sovereignsDecree: 'lord1_s5_decree.webp',
  judgmentSixSeals: 'lord1_s6_judgment.webp',
  calamityConvergence: 'lord1_s7_convergence.webp',
};

/** Kurokage projectile VFX sheet blueprint (external assets, Phase 6). */
export const KUROKAGE_PROJECTILE_VFX_SHEETS = {
  crescent: 'lord1_proj_crescent.webp',
  magatama: 'lord1_proj_magatama.webp',
  counterLance: 'lord1_proj_lance.webp',
} as const;

/**
 * Kurokage music BPM crossfade blueprint (Phase 6 / low-priority).
 * The arena music crossfades between three BPM layers as Kurokage escalates:
 * 148 BPM (Phase 1) → 162 BPM (Phase 2) → 176 BPM (Phase 3), with a short
 * transition SFX at each phase change. The audio engine crossfades the layers
 * over ~1.2s when the phase transitions.
 */
export const KUROKAGE_MUSIC_BPM: Readonly<Record<1 | 2 | 3, number>> = {
  1: 148,
  2: 162,
  3: 176,
};

/** Transition SFX filenames for Kurokage phase changes (Phase 6 / low-priority). */
export const KUROKAGE_PHASE_TRANSITION_SFX: Readonly<Record<2 | 3, string>> = {
  2: 'kurokage-phase2-shatter.wav',
  3: 'kurokage-phase3-seal-break.wav',
};

export interface AbyssWaveSpec {
  /** Boss commander of this wave. */
  boss: Exclude<BossId, 'overlord'>;
  /** Clan-minion escort count (0 for the pure finale wave). */
  minions: number;
  /** Boss HP scale for minified waves (the 6 lords are reduced, not full-strength). */
  hpScale: number;
  /** Boss render-size scale for minified waves. */
  sizeScale: number;
}

/**
 * Abyss Mode gauntlet: waves 1–6 are the six Demon Lords minified (reduced
 * HP + size, with a small clan-minion escort), wave 7 is Kurokage at
 * full power. The mode is long by design — seven full boss fights.
 *
 * `hpScale` climbs instead of sitting flat at 0.55: six waves at one HP value
 * made the second half of the gauntlet a warm-up before the finale, and the ramp
 * is what turns the walk up to the sovereign into a walk up. Wave 1 is unchanged.
 */
/**
 * The Abyss gauntlet: the six lords minified into waves, then the sovereign.
 *
 * `hpScale` is a fraction of the same lord's Story HP, and the ramp used to start
 * at 0.55 — which made the recap **lighter than the story it recaps** (wave 1 was
 * a 281 HP Samurai against his own 510 on the same difficulty). That was priced
 * against a hunter who missed: every boss hit test measured to `enemy.x` while the
 * lords are drawn 300–400px wide, and a minified lord is a 0.7-scale sprite. Once
 * the hurt box followed the drawn body, the missing stopped, and six waves of
 * 3–7 second fights read as trash rather than lords.
 *
 * So each wave is now at least as heavy as its own Story incarnation and ramps
 * into the finale: +0% → +35% across the six, then the sovereign himself at his own
 * anchor (3200 HP). Easy ×0.85 / Normal ×1.0 / Hell ×1.3 still applies on top.
 */
export const ABYSS_WAVES: readonly AbyssWaveSpec[] = [
  { boss: 'samurai', minions: 2, hpScale: 1, sizeScale: 0.7 },
  { boss: 'inferno', minions: 2, hpScale: 1.05, sizeScale: 0.7 },
  { boss: 'dragononi', minions: 2, hpScale: 1.1, sizeScale: 0.7 },
  { boss: 'demongod', minions: 2, hpScale: 1.15, sizeScale: 0.7 },
  { boss: 'kitsune', minions: 2, hpScale: 1.25, sizeScale: 0.7 },
  { boss: 'arachnid', minions: 2, hpScale: 1.35, sizeScale: 0.7 },
  { boss: 'kurokage', minions: 0, hpScale: 1, sizeScale: 1 },
];

export const ASURA_BOSS_ATLASES: Record<AsuraBossAttackKind, EffectAtlasDefinition> = {
  twinFlurry: {
    asset: 'boss2AsuraFlurry',
    file: 'boss-2-asura-flurry-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  chainSnare: {
    asset: 'boss2AsuraChain',
    file: 'boss-2-asura-chain-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  brazierVolley: {
    asset: 'boss2AsuraVolley',
    file: 'boss-2-asura-volley-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  ashTempest: {
    asset: 'boss2AsuraTempest',
    file: 'boss-2-asura-tempest-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  titansShatter: {
    asset: 'boss2AsuraShatter',
    file: 'boss-2-asura-shatter-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  thousandArmCataclysm: {
    asset: 'boss2AsuraCataclysm',
    file: 'boss-2-asura-cataclysm-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
};

export const DEMON_ATLASES: Record<DemonAsset, AtlasDefinition> = {
  forestDemon: {
    asset: 'forestDemon',
    file: 'forest-demon-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    rowMap: { idle: 0, run: 1, attack: 2, special: 3 },
  },
  crimsonElite: {
    asset: 'crimsonElite',
    file: 'crimson-elite-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    rowMap: { idle: 0, run: 1, attack: 2, special: 3 },
  },
  overlord: {
    asset: 'overlord',
    file: 'demon-overlord-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    rowMap: { idle: 0, run: 1, attack: 2, special: 3 },
  },
  purpleWinged: {
    asset: 'purpleWinged',
    file: 'demon-4-purple-winged-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    rowMap: { idle: 0, run: 1, attack: 2, special: 3 },
  },
  tealReaper: {
    asset: 'tealReaper',
    file: 'demon-5-teal-reaper-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    rowMap: { idle: 0, run: 1, attack: 2, special: 3 },
  },
  fireArmored: {
    asset: 'fireArmored',
    file: 'demon-6-fire-armored-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    rowMap: { idle: 0, run: 1, attack: 2, special: 3 },
  },
};

/** Dragon-Oni's per-skill VFX sheets (S1-S6), generated to the supplied 4x4 specs on pure black. */
export const DRAGON_ONI_BOSS_ATLASES: Record<DragonOniBossAttackKind, EffectAtlasDefinition> = {
  shadowGlaiveCrescent: {
    asset: 'boss3DragonOniCrescent',
    file: 'boss-3-dragon-oni-crescent-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  draconicMaw: {
    asset: 'boss3DragonOniMaw',
    file: 'boss-3-dragon-oni-maw-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  stormGlaiveDive: {
    asset: 'boss3DragonOniDive',
    file: 'boss-3-dragon-oni-dive-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  twinVortex: {
    asset: 'boss3DragonOniVortex',
    file: 'boss-3-dragon-oni-vortex-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  obsidianFangs: {
    asset: 'boss3DragonOniFangs',
    file: 'boss-3-dragon-oni-fangs-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  crescentEclipse: {
    asset: 'boss3DragonOniEclipse',
    file: 'boss-3-dragon-oni-eclipse-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
};

/** Demon God's per-skill VFX sheets (S1-S6) on pure black, built from the supplied breakdown. */
export const DEMON_GOD_BOSS_ATLASES: Record<DemonGodBossAttackKind, EffectAtlasDefinition> = {
  abyssalGlide: {
    asset: 'boss4DemonGodGlide',
    file: 'boss-4-demon-god-glide-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  bloodMoonCrescent: {
    asset: 'boss4DemonGodCrescent',
    file: 'boss-4-demon-god-crescent-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  judgmentPlunge: {
    asset: 'boss4DemonGodPlunge',
    file: 'boss-4-demon-god-plunge-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  crimsonBarrage: {
    asset: 'boss4DemonGodBarrage',
    file: 'boss-4-demon-god-barrage-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  abyssRiftSnare: {
    asset: 'boss4DemonGodRift',
    file: 'boss-4-demon-god-rift-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  bloodEclipseCataclysm: {
    asset: 'boss4DemonGodCataclysm',
    file: 'boss-4-demon-god-cataclysm-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
};

/** Boss 6 — Arachnid 4×4 skill VFX sheets (solid #000000 background for additive screen blending). */
export const ARACHNID_BOSS_ATLASES: Record<ArachnidBossAttackKind, EffectAtlasDefinition> = {
  skitteringRush: {
    asset: 'boss6ArachnidRush',
    file: 'boss-6-arachnid-rush-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  crossCleave: {
    asset: 'boss6ArachnidCleave',
    file: 'boss-6-arachnid-cleave-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  venomCrystalStomp: {
    asset: 'boss6ArachnidStomp',
    file: 'boss-6-arachnid-stomp-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  shadowSilkSnare: {
    asset: 'boss6ArachnidSnare',
    file: 'boss-6-arachnid-snare-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  subterraneanAmbush: {
    asset: 'boss6ArachnidAmbush',
    file: 'boss-6-arachnid-ambush-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  abyssalBroodCataclysm: {
    asset: 'boss6ArachnidCataclysm',
    file: 'boss-6-arachnid-cataclysm-atlas.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
};

/**
 * Kurokage's skill VFX sheets (Section 4 of the handoff). Each is a 4×4
 * uniform grid (16 frames) authored on #000000, rendered with additive
 * ('lighter' / 'screen') blending. The frame timing maps:
 *   F1–F4/F5  → telegraph (windup)
 *   F5–F11/F12 → active (damage window)
 *   F12–F16/F13–F16 → dissipation
 * Until the actual .webp art is supplied, drawBossAtlasFrame returns early
 * (image not loaded) and the procedural canvas VFX in drawKurokageAttackEffects
 * serves as the visual fallback.
 */
export const KUROKAGE_BOSS_ATLASES: Record<KurokageBossAttackKind, EffectAtlasDefinition> = {
  severingIaido: {
    asset: 'kurokageS1Iaido',
    file: 'lord1_s1_iaido.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  twinFlameEdict: {
    asset: 'kurokageS2Twinflame',
    file: 'lord1_s2_twinflame.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  tempestEclipse: {
    asset: 'kurokageS3Tempest',
    file: 'lord1_s3_tempest.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  mirageSilkSnare: {
    asset: 'kurokageS4Miragesilk',
    file: 'lord1_s4_miragesilk.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  sovereignsDecree: {
    asset: 'kurokageS5Decree',
    file: 'lord1_s5_decree.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  judgmentSixSeals: {
    asset: 'kurokageS6Judgment',
    file: 'lord1_s6_judgment.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  calamityConvergence: {
    asset: 'kurokageS7Convergence',
    file: 'lord1_s7_convergence.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
};

/**
 * Kurokage's projectile VFX sheets (Section 4 of the handoff). Each is a
 * 4×4 grid: rows 1–2 (frames 0–7) = flight loop, rows 3–4 (frames 8–15) =
 * impact burst. Rendered additively. Falls back to procedural canvas drawing
 * when the art is not yet loaded.
 */
export const KUROKAGE_PROJECTILE_ATLASES = {
  crescent: {
    asset: 'kurokageProjCrescent',
    file: 'lord1_proj_crescent.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  magatama: {
    asset: 'kurokageProjMagatama',
    file: 'lord1_proj_magatama.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
  counterLance: {
    asset: 'kurokageProjLance',
    file: 'lord1_proj_lance.webp',
    width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
  },
} as const;

/**
 * Rendered body size per lord in px. One square sheet cell is seated per frame, so
 * this is also the width of the sprite on screen — the number the melee hurt box
 * has to agree with, which is why it lives here instead of in the renderer.
 * `overlord` is the generic boss without a dedicated sheet (ENEMIES.boss.size).
 */
export const BOSS_RENDER_SIZES: Record<BossId, number> = {
  samurai: SAMURAI_BOSS_SIZE,
  inferno: ASURA_BOSS_SIZE,
  dragononi: DRAGON_ONI_BOSS_SIZE,
  demongod: DEMON_GOD_BOSS_SIZE,
  kitsune: KITSUNE_BOSS_SIZE,
  arachnid: ARACHNID_BOSS_SIZE,
  kurokage: KUROKAGE_BOSS_SIZE,
  overlord: 230,
};

/**
 * Half-width of a lord's *drawn body* as a fraction of his render size.
 *
 * Measured off the supplied sheets (per-frame alpha-column profile): the torso,
 * ō-yoroi and cloak hold 0.54–0.58 of the cell on the idle row, while the slash
 * arcs of the attack rows throw ink out to 0.9–1.0. Hitting to the outermost
 * pixel would mean every swing connects from a body-length away, so the hurt box
 * follows the torso: half of 0.56 ≈ 0.28. A 400px Kurokage therefore carries a
 * 112px half-width, and a blade whose sprite overlaps his cloak lands.
 */
export const BOSS_HURTBOX_HALF_FRACTION = 0.28;

/** Half-width (px) of a lord's hittable body, scaled by Abyss minification. */
export function bossHurtboxHalfWidth(bossId: BossId | undefined, renderScale = 1): number {
  if (!bossId) return 0;
  return BOSS_RENDER_SIZES[bossId] * renderScale * BOSS_HURTBOX_HALF_FRACTION;
}

/**
 * Drawn body size (px) of any enemy — hero duelists, lords, summoned minions
 * and ordinary demons all read from the same tables the renderer seats, so VFX
 * sized against a body (Ren's Inferno Pop) can never disagree with the sprite.
 */
export function enemyRenderSize(enemy: {
  heroId?: CharacterId;
  kind: EnemyKind;
  bossId?: BossId;
  minionId?: MinionId;
}): number {
  if (enemy.heroId) return HERO_RENDER_SIZE;
  if (enemy.kind === 'boss') return BOSS_RENDER_SIZES[enemy.bossId ?? 'overlord'];
  const minion = enemy.minionId ? MINION_CONFIGS[enemy.minionId] : undefined;
  return minion ? minion.size : ENEMIES[enemy.kind].size;
}

/**
 * Padding from the left/right arena walls that boss knockback is clamped to. It is
 * the same band the hunter is clamped to, so a lord shoved at the wall can never be
 * pushed out of the hunter's reach and left unhittable.
 */
export const BOSS_WALL_PAD = 60;

/** Dedicated boss sheets use the same verified 4×4 animation contract as the demon sheets. */
export const BOSS_ATLASES: Record<BossId, AtlasDefinition> = {
  samurai: {
    asset: 'boss1Samurai',
    file: 'boss-1-samurai-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    rowMap: { idle: 0, run: 1, attack: 2, special: 3 },
  },
  inferno: {
    asset: 'boss2Inferno',
    file: 'boss-2-asura-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    rowMap: { idle: 0, run: 1, attack: 2, special: 3 },
  },
  dragononi: {
    asset: 'boss3DragonOni',
    file: 'boss-3-dragon-oni-atlas-v2.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    rowMap: { idle: 0, run: 1, attack: 2, special: 3 },
  },
  demongod: {
    asset: 'boss4DemonGod',
    file: 'boss-4-demon-god-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    rowMap: { idle: 0, run: 1, attack: 2, special: 3 },
  },
  kitsune: {
    asset: 'boss5Kitsune',
    // Supplied 2048² 4×4 sheet (real alpha, ~50% transparent, no black matte;
    // hidden RGB zeroed, 3px seams cleaned). Rows: idle / glide-dash / thrust / cast.
    file: 'boss-5-kitsune-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    rowMap: { idle: 0, run: 1, attack: 2, special: 3 },
  },
  arachnid: {
    asset: 'boss6Arachnid',
    // Rows: idle stance (0) / skittering scythe rush (1) / cross cleave (2) / venom-crystal stomp (3).
    file: 'boss-6-arachnid-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    rowMap: { idle: 0, run: 1, attack: 2, special: 3 },
  },
  // Kurokage: dual 4×4 body sheets — Sealed Form (base) for Phases 1–2,
  // Awakened Form (phase3) for Phase 3. The renderer swaps to the phase3
  // sheet once kurokagePhase === 3; both sheets share the idle/run/attack/special
  // row contract, so only the asset + file differ.
  kurokage: {
    asset: 'boss7Kurokage',
    file: 'lord1-base-atlas.webp',
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    rowMap: { idle: 0, run: 1, attack: 2, special: 3 },
    phase3: { asset: 'boss7KurokagePhase3', file: 'lord1-phase3-atlas.webp' },
  },
  // The original overlord remains the final boss and the safe fallback for unfinished stages.
  overlord: DEMON_ATLASES.overlord,
};

/** Total duration of the cinematic boss intro staging sequence before combat resumes. */
export const BOSS_INTRO_DURATION = 3.1;
export const BOSS_INTRO_ARRIVE_AT = 0.85;
export const BOSS_INTRO_FIGHT_AT = 2.2;

export type BossIntroArrival = 'slam' | 'erupt' | 'dive' | 'descend' | 'mist' | 'emerge';

export interface BossIntroSpec {
  arrival: BossIntroArrival;
  primaryColor: string;
  secondaryColor: string;
  kanji: string;
}

export const BOSS_INTRO_SPECS: Record<BossId, BossIntroSpec> = {
  samurai: { arrival: 'slam', primaryColor: '#ef4444', secondaryColor: '#fde047', kanji: '鬼将' },
  inferno: { arrival: 'erupt', primaryColor: '#ff6d00', secondaryColor: '#fff3b0', kanji: '阿修羅' },
  dragononi: { arrival: 'dive', primaryColor: '#a78bfa', secondaryColor: '#f472b6', kanji: '竜鬼' },
  demongod: { arrival: 'descend', primaryColor: '#e11d48', secondaryColor: '#fda4af', kanji: '魔神' },
  kitsune: { arrival: 'mist', primaryColor: '#7dd3fc', secondaryColor: '#fb7185', kanji: '九尾' },
  arachnid: { arrival: 'emerge', primaryColor: '#d946ef', secondaryColor: '#fda4af', kanji: '蜘蛛姫' },
  kurokage: { arrival: 'descend', primaryColor: '#7c2d12', secondaryColor: '#fbbf24', kanji: '六印' },
  overlord: { arrival: 'slam', primaryColor: '#ef4444', secondaryColor: '#fde047', kanji: '魔王' },
};

/** Total duration of the cinematic boss death scene before Stage Clear / next wave. */
export const BOSS_DEATH_DURATION = 3.95;

export interface BossDeathSpriteSpec {
  asset: string;
  file: string;
  width: number;
  height: number;
  primaryColor: string;
  secondaryColor: string;
  kanji: string;
}

/** Dedicated transparent 512×512 kneeling/defeat death sprites for all 6 bosses. */
export const BOSS_DEATH_SPRITES: Record<BossId, BossDeathSpriteSpec> = {
  samurai: {
    asset: 'boss1SamuraiDeath',
    file: 'boss-1-samurai-death.webp',
    width: 512,
    height: 512,
    primaryColor: '#ef4444',
    secondaryColor: '#fde047',
    kanji: '討伐',
  },
  inferno: {
    asset: 'boss2AsuraDeath',
    file: 'boss-2-asura-death.webp',
    width: 512,
    height: 512,
    primaryColor: '#ff6d00',
    secondaryColor: '#fff3b0',
    kanji: '業火鎮',
  },
  dragononi: {
    asset: 'boss3DragonOniDeath',
    file: 'boss-3-dragon-oni-death.webp',
    width: 512,
    height: 512,
    primaryColor: '#c084fc',
    secondaryColor: '#f472b6',
    kanji: '竜堕',
  },
  demongod: {
    asset: 'boss4DemonGodDeath',
    file: 'boss-4-demon-god-death.webp',
    width: 512,
    height: 512,
    primaryColor: '#e11d48',
    secondaryColor: '#fda4af',
    kanji: '蝕滅',
  },
  kitsune: {
    asset: 'boss5KitsuneDeath',
    file: 'boss-5-kitsune-death.webp',
    width: 512,
    height: 512,
    primaryColor: '#7dd3fc',
    secondaryColor: '#fb7185',
    kanji: '狐散',
  },
  arachnid: {
    asset: 'boss6ArachnidDeath',
    file: 'boss-6-arachnid-death.webp',
    width: 512,
    height: 512,
    primaryColor: '#e879f9',
    secondaryColor: '#fda4af',
    kanji: '蜘蛛砕',
  },
  kurokage: {
    // Dedicated defeat art: the sovereign on one knee, seals shattered around
    // him. Keyed and normalised by `scripts/key-death-sprite.py` to the same
    // 512² cell, 480px content height and bottom-edge baseline as the other five,
    // so the procedural fall/shatter phases land identically.
    asset: 'lord1Death',
    file: 'lord1-death.webp',
    width: 512,
    height: 512,
    primaryColor: '#7c2d12',
    secondaryColor: '#fbbf24',
    kanji: '六印砕',
  },
  overlord: {
    // Dedicated defeat art: the warlord on one knee with his chest sigil cracked
    // open. Same 512² cell / 480px content / bottom-edge baseline as the six
    // lords, keyed by `scripts/key-death-sprite.py`.
    asset: 'overlordDeath',
    file: 'overlord-death.webp',
    width: 512,
    height: 512,
    primaryColor: '#7f1d1d',
    secondaryColor: '#f97316',
    kanji: '覇滅',
  },
};

/**
 * Six story stages. Only the first two pairs have been supplied so far; the other
 * entries deliberately retain the original art until their replacements arrive.
 * Survival cycles through these six presentations as its waves increase.
 */
export const STAGE_DEFINITIONS: StageDefinition[] = [
  {
    stage: 1, name: 'Cherry Blossom Shrine', backdrop: 'shrine', boss: 'samurai',
    subtitle: 'Petals fall. The guardian wakes.',
    bossTitle: 'Corrupted Shrine Guardian',
    bossThreat: 'Parry the charge. Respect the slam.',
    accent: '#f9a8d4',
    tips: [
      'Heavy-strike (L) the samurai’s charge to parry it and break his assault.',
      'Stand in glowing safe zones when the shrine shatters. The floor is not lava. It’s worse.',
      'Red ground warnings mean move — a lane over, a beat early.',
    ],
  },
  {
    stage: 2, name: 'Inferno Fortress', backdrop: 'infernoFortress', boss: 'inferno',
    subtitle: 'Where the shrine’s fire learned to hunt.',
    bossTitle: 'Asura, Six-Armed Warlord',
    bossThreat: 'Jump the chains. Punish the smash.',
    accent: '#fb923c',
    tips: [
      'Jump (Space) the waist-high chain snare — his reel-in after a miss is free damage.',
      'Asura steps into his flurry from range — parry the slashes (L), then dash behind the smash.',
      'In phase 2, keep moving off glowing fissures and never stand in lava puddles.',
    ],
  },
  {
    stage: 3, name: 'Moonlit Dragon-Peak Temple', backdrop: 'dragonPeak', boss: 'dragononi',
    subtitle: 'Beneath a crescent moon, the storm wakes.',
    bossTitle: 'Dragon-Oni, Warlord of the Cursed Storm',
    bossThreat: 'Jump the maw surge. Dodge the dive.',
    accent: '#a78bfa',
    tips: [
      'Jump (Space) the low Draconic Maw surge, or change lanes — it only hunts one lane.',
      'Sprint under Dragon-Oni’s Storm-Glaive Dive, then punish his landing — the electrified trail fades fast.',
      'Heavy-strike (L) the Shadow-Glaive Crescent lunge to parry it and break his assault.',
      'In the Eclipse, stand between the violet lightning markers and jump the final center shockwave.',
    ],
  },
  {
    stage: 4, name: 'Blood Eclipse Citadel', backdrop: 'bloodCitadel', boss: 'demongod',
    subtitle: 'Beneath a bleeding moon, the sovereign wakes.',
    bossTitle: 'Demon God, Sovereign of the Eclipse',
    bossThreat: 'Leap the crescent. Outrun the eclipse.',
    accent: '#f43f5e',
    tips: [
      'Heavy-strike (L) the Abyssal Eclipse Glide sweep to parry it — then jump his delayed afterimage.',
      'Dash through the Blood-Moon Crescent’s horizontal arc, and leap the vertical ground wave behind it.',
      'Dodge outside the Judgment Plunge’s crystal bloom — the fractured floor marks where it lands.',
      'In the Cataclysm, sprint to the outer edges to escape the center pillar, then jump the crystal shockwave.',
    ],
  },
  {
    stage: 5, name: 'Moonlit Kitsune Shrine', backdrop: 'kitsuneShrine', boss: 'kitsune',
    subtitle: 'Beneath the full moon, nine tails wake.',
    bossTitle: 'Kitsune, the Nine-Tailed Mirage',
    bossThreat: 'Mind the mist. Punish the plunge.',
    accent: '#7dd3fc',
    tips: [
      'Dash opposite her Spirit-Mist glide, or heavy-strike (L) the pass-through to parry it.',
      'Jump the Five-Fold Phantom Thrust fan and the Fox-Fire pillars — dash behind her during the thrust lock.',
      'The real Kitsune strikes last in the Mirage Ambush — her tails keep their crimson tips.',
      'In the Requiem, weave the horizontal fox spirits, then sprint to the far edges before the center detonation.',
    ],
  },
  {
    stage: 6, name: 'Subterranean Webbed Cavern', backdrop: 'webbedCavern', boss: 'arachnid',
    subtitle: 'Silk shrouds the ruins. The queen awaits.',
    bossTitle: 'Arachnid, Queen of the Webbed Abyss',
    bossThreat: 'Break the webs. Leap the crystals.',
    accent: '#d946ef',
    tips: [
      'Heavy-strike (L) Arachnid’s Skittering Scythe Rush to parry her final uppercut, or jump clean over the charge.',
      'Attack glowing Shadow-Silk webs to cut them apart before they snare you — or jump right over them.',
      'In Phase 2, keep sprinting when purple ambush rings lock beneath you and dash as the ring tightens.',
      'During Abyssal Brood Cataclysm, move INTO the glowing center safe zone, then dash/i-frame the X-cleave.',
    ],
  },
  {
    stage: 7,
    name: 'The Throne of the Six Seals',
    backdrop: 'throneOfSixSeals',
    boss: 'kurokage',
    subtitle: 'The six seals break. Face the sovereign.',
    bossTitle: 'Sovereign Kurokage, The Six-Seal Demon Lord',
    bossThreat: 'The six seals break. Face the sovereign.',
    accent: '#fbbf24',
    tips: [
      'Kurokage runs three phases: Phase 1 (Iaido + Counter Barrier), Phase 2 (Dual-Boss Echoes + Judgment), Phase 3 (Blink-Step + Calamity Convergence).',
      'In Phase 2, defeat the minified boss echoes (Calamity Waves) to clear the pressure — max 2 active at once.',
      'Phase 3 S5 reflects your damage as a Counter Lance projectile — don’t throw projectiles into the barrier.',
      'S7 Calamity Convergence ends with a 2.5s Exhausted Kneel — that is your punish window for the final seal.',
    ],
  },
];

export function stageContentFor(stage: number): StageDefinition {
  const normalized = Math.max(1, Math.floor(stage));
  const index = (normalized - 1) % STAGE_DEFINITIONS.length;
  return STAGE_DEFINITIONS[index];
}

/**
 * The Demon Lords' own names, for UI that lists the bosses rather than the
 * places they are fought in. `stageContentFor(n).name` is a chapter (Cherry
 * Blossom Shrine); this is who is standing in it.
 */
export const BOSS_NAMES: Record<BossId, string> = {
  samurai: 'Oni Lord',
  inferno: 'Asura',
  dragononi: 'Dragon-Oni',
  demongod: 'Demon God',
  kitsune: 'Kitsune',
  arachnid: 'Arachnid',
  kurokage: 'Sovereign Kurokage',
  overlord: 'Overlord',
};

/**
 * How many phases a lord's kit defines. Every other lord walks out of phase 1 into
 * phase 2; the sovereign adds the Awakened Form. Used by the fight log so "P3/3"
 * only ever appears for a lord who actually has a third phase.
 */
export function bossPhaseCount(bossId: BossId): number {
  return bossId === 'kurokage' ? 3 : 2;
}

/**
 * How many fights the Boss Rush gauntlet holds.
 *
 * Six lords, then the sovereign: the rush is the Story's boss ladder with its
 * own ceiling, so it ends where the Story does — on Chapter VII's throne.
 */
export const BOSS_RUSH_FIGHTS = STORY_CHAPTERS + 1;

/**
 * The boss of Boss Rush fight `index` (1..BOSS_RUSH_FIGHTS).
 *
 * Boss Rush counts lords, not stages, so it reads the definition table directly:
 * `bossForStage` wraps at `STORY_CHAPTERS` for Survival's endless cycle and would
 * hand the seventh fight the Samurai again.
 */
export function bossForBossRush(index: number): BossId {
  const normalized = Math.max(1, Math.min(BOSS_RUSH_FIGHTS, Math.floor(index) || 1));
  return STAGE_DEFINITIONS[normalized - 1].boss;
}

export function bossForStage(stage: number): BossId {
  // Cycle through the 6 story stages: survival waves past 6 wrap to stage 1.
  // Abyss Mode bypasses this entirely (spawnAbyssWave uses forceBossId).
  const index = ((Math.max(1, Math.floor(stage)) - 1) % STORY_CHAPTERS);
  return STAGE_DEFINITIONS[index].boss;
}

export function backdropForStage(stage: number, mode: GameMode = 'story'): BackgroundDefinition {
  if (mode === 'lanternDefense') {
    return LANTERN_SHRINE_BACKGROUND;
  }
  // Abyss Mode: waves 1–6 fight in the Webbed Abyss (the deepest arena, shared
  // with Arachnid's realm); wave 7 — Kurokage's throne — uses the Throne of
  // the Six Seals arena (cracked monoliths beneath an eclipsed sky).
  if (mode === 'abyss') {
    return stage >= ABYSS_WAVE_COUNT
      ? BACKGROUNDS.throneOfSixSeals
      : BACKGROUNDS.webbedCavern;
  }
  if (mode === 'survival') {
    const normalized = Math.max(1, Math.floor(stage));
    return SURVIVAL_BACKGROUNDS[(normalized - 1) % SURVIVAL_BACKGROUNDS.length];
  }
  return BACKGROUNDS[stageContentFor(stage).backdrop];
}

export const ENEMIES: Record<EnemyKind, {
  hp: number;
  speed: number;
  damage: number;
  xp: number;
  score: number;
  color: string;
  atlas: DemonAsset;
  size: number;
}> = {
  demon: { hp: 85, speed: 62, damage: 10, xp: 18, score: 100, color: '#a78bfa', atlas: 'forestDemon', size: 153 },
  fast: { hp: 58, speed: 102, damage: 6, xp: 16, score: 120, color: '#f0abfc', atlas: 'forestDemon', size: 130 },
  armored: { hp: 170, speed: 42, damage: 16, xp: 28, score: 180, color: '#94a3b8', atlas: 'crimsonElite', size: 171 },
  winged: { hp: 70, speed: 88, damage: 10, xp: 24, score: 150, color: '#c084fc', atlas: 'purpleWinged', size: 162 },
  reaper: { hp: 95, speed: 52, damage: 14, xp: 32, score: 210, color: '#5eead4', atlas: 'tealReaper', size: 171 },
  inferno: { hp: 150, speed: 38, damage: 18, xp: 42, score: 280, color: '#fb923c', atlas: 'fireArmored', size: 185 },
  boss: { hp: 180, speed: 35, damage: 16, xp: 70, score: 600, color: '#fb7185', atlas: 'overlord', size: 230 },
};

/** Earlier demon archetypes remain available as later sheets unlock. */
export function demonPoolForStage(stage: number, mode: GameMode = 'story'): EnemyKind[] {
  const pool: EnemyKind[] = ['demon', 'fast'];
  if (mode === 'survival') {
    pool.push('armored');
    if (stage >= 2) pool.push('winged');
    if (stage >= 3) pool.push('reaper');
    if (stage >= 4) pool.push('inferno');
    return pool;
  }
  if (stage >= 2) pool.push('armored');
  if (stage >= 4) pool.push('winged');
  if (stage >= 5) pool.push('reaper');
  if (stage >= 6) pool.push('inferno');
  return pool;
}

export function stageFor(mode: GameMode, chapter: number, wave: number): number {
  // A mode's "stage" is whatever its progression counter is. Story, Boss Rush
  // and Abyss advance by chapter; Survival and Lantern advance by wave. Boss Rush
  // used to read `wave` here while only ever advancing `chapter`, so every one of
  // its six fights resolved to stage 1 and spawned the same Samurai — the counter
  // said 1/6 ... 6/6 and the boss never changed.
  return mode === 'story' || mode === 'bossRush' || mode === 'abyss' ? chapter : wave;
}

/**
 * Reward per kill, relative to its base value, by stage.
 *
 * Enemy HP has always grown with the stage (`1 + (stage - 1) * 0.17`) while the
 * score and XP a kill pays stayed flat, so depth paid the same as the shallow
 * end for strictly more work. Survival now pays along the same curve it makes
 * you fight: a wave-12 demon is worth 2.87x a wave-1 demon, exactly as tanky.
 *
 * Boss Rush and Abyss keep flat rewards — they are authored ladders, not
 * endless ones, and changing their payouts would move the level curve.
 *
 * Story is an authored ladder too, but Normal/Hell field more waves per stage
 * than Easy, so its EXP is scaled by difficulty (STORY_XP_DIFF_SCALE) to keep
 * single-stage levels balanced across those larger wave counts.
 */
export const STAGE_REWARD_STEP = 0.17;

/** Story EXP multipliers keeping single-stage levels balanced across larger Normal/Hell wave counts. */
export const STORY_XP_DIFF_SCALE: Readonly<Record<'easy' | 'normal' | 'hell', number>> = {
  easy: 1.0,
  normal: 0.85,
  hell: 0.9,
};

export function stageRewardScale(
  mode: GameMode,
  stage: number,
  difficulty?: 'easy' | 'normal' | 'hell',
): number {
  if (mode === 'abyss') return 0;
  if (mode === 'story') return STORY_XP_DIFF_SCALE[difficulty ?? 'normal'];
  const diffBonus = difficulty === 'hell' ? 1.25 : 1;
  if (mode !== 'survival') return diffBonus;
  return (1 + Math.max(0, stage - 1) * STAGE_REWARD_STEP) * diffBonus;
}

/** Arena ladder: arena `n` of six is wave `n`, because arenas cycle every six waves. */
export function survivalStartWaveForArena(arena: number): number {
  return Math.max(1, Math.min(SURVIVAL_ARENA_NAMES.length, Math.floor(arena) || 1));
}

export interface MinionConfig {
  id: MinionId;
  name: string;
  bossId: Exclude<BossId, 'overlord'>;
  tier: MinionTier;
  /** Compact render size strictly locked to 45%–55% of its boss's height. */
  size: number;
  /** True for hovering/winged silhouettes that bob smoothly above the lane line. */
  aerial: boolean;
  /** Fallback tint matching the parent boss clan. */
  color: string;
  /** Row in the 4×4 VFX atlas used for this minion's signature attack burst. */
  attackVfxRow: 0 | 1 | 2;
  /** Row in the 4×4 VFX atlas used for defeat dissolution. */
  defeatVfxRow: 3;
}

function minionAtlas(asset: string, file: string): AtlasDefinition {
  return {
    asset,
    file,
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
    rowMap: { idle: 0, run: 1, attack: 2, special: 3 },
  };
}

function minionVfxAtlas(asset: string, file: string): EffectAtlasDefinition {
  return {
    asset,
    file,
    width: 2048,
    height: 2048,
    columns: 4,
    rows: 4,
    cellSize: 512,
  };
}

/** 18 transparent sRGBA 4×4 character sheets (Sets 1–3, 6 clans × 3 tiers). */
export const MINION_ATLASES: Record<MinionId, AtlasDefinition> = {
  // Boss 1 — Oni Lord (Samurai)
  shrineAcolyte: minionAtlas('minion1ShrineAcolyte', 'minion-1-shrine-acolyte-atlas.webp'),
  ashigaruBrute: minionAtlas('minion2AshigaruBrute', 'minion2-1-ashigaru-brute-atlas.webp'),
  crimsonBannerOni: minionAtlas('minion3CrimsonBannerOni', 'minion3-1-crimson-banner-oni-atlas.webp'),
  // Boss 2 — Asura
  ashSlave: minionAtlas('minion1AshSlave', 'minion-2-ash-slave-atlas.webp'),
  cinderBellCaster: minionAtlas('minion2CinderBellCaster', 'minion2-2-cinder-bell-caster-atlas.webp'),
  furnaceGuard: minionAtlas('minion3FurnaceGuard', 'minion3-2-furnace-guard-atlas.webp'),
  // Boss 3 — Dragon-Oni
  stormWyrmling: minionAtlas('minion1StormWyrmling', 'minion-3-storm-wyrmling-atlas.webp'),
  tempestHatchling: minionAtlas('minion2TempestHatchling', 'minion2-3-tempest-hatchling-atlas.webp'),
  galeHornSentinel: minionAtlas('minion3GaleHornSentinel', 'minion3-3-gale-horn-sentinel-atlas.webp'),
  // Boss 4 — Demon God
  eclipseHerald: minionAtlas('minion1EclipseHerald', 'minion-4-eclipse-herald-atlas.webp'),
  bloodRiftReaver: minionAtlas('minion2BloodRiftReaver', 'minion2-4-blood-rift-reaver-atlas.webp'),
  abyssalEclipseKnight: minionAtlas('minion3AbyssalEclipseKnight', 'minion3-4-abyssal-eclipse-knight-atlas.webp'),
  // Boss 5 — Kitsune
  foxFirePhantom: minionAtlas('minion1FoxFirePhantom', 'minion-5-fox-fire-phantom-atlas.webp'),
  lanternKitsune: minionAtlas('minion2LanternKitsune', 'minion2-5-lantern-kitsune-atlas.webp'),
  warFanDancer: minionAtlas('minion3WarFanDancer', 'minion3-5-war-fan-dancer-atlas.webp'),
  // Boss 6 — Arachnid
  silkBroodling: minionAtlas('minion1SilkBroodling', 'minion-6-silk-broodling-atlas.webp'),
  webSpinnerWeaver: minionAtlas('minion2WebSpinnerWeaver', 'minion2-6-web-spinner-weaver-atlas.webp'),
  widowMatron: minionAtlas('minion3WidowMatron', 'minion3-6-widow-matron-atlas.webp'),
};

/** 18 pure-black additive 4×4 skill & defeat VFX sheets paired with MINION_ATLASES. */
export const MINION_VFX_ATLASES: Record<MinionId, EffectAtlasDefinition> = {
  shrineAcolyte: minionVfxAtlas('minionVfx1ShrineAcolyte', 'minion-1-acolyte-talisman-vfx-atlas.webp'),
  ashigaruBrute: minionVfxAtlas('minionVfx2AshigaruBrute', 'minion2-1-ashigaru-slam-vfx-atlas.webp'),
  crimsonBannerOni: minionVfxAtlas('minionVfx3CrimsonBannerOni', 'minion3-1-banner-oni-vfx-atlas.webp'),
  ashSlave: minionVfxAtlas('minionVfx1AshSlave', 'minion-2-ash-slave-chain-vfx-atlas.webp'),
  cinderBellCaster: minionVfxAtlas('minionVfx2CinderBellCaster', 'minion2-2-cinder-bell-vfx-atlas.webp'),
  furnaceGuard: minionVfxAtlas('minionVfx3FurnaceGuard', 'minion3-2-furnace-guard-vfx-atlas.webp'),
  stormWyrmling: minionVfxAtlas('minionVfx1StormWyrmling', 'minion-3-wyrmling-lightning-vfx-atlas.webp'),
  tempestHatchling: minionVfxAtlas('minionVfx2TempestHatchling', 'minion2-3-hatchling-fang-vfx-atlas.webp'),
  galeHornSentinel: minionVfxAtlas('minionVfx3GaleHornSentinel', 'minion3-3-gale-horn-vfx-atlas.webp'),
  eclipseHerald: minionVfxAtlas('minionVfx1EclipseHerald', 'minion-4-herald-eclipse-vfx-atlas.webp'),
  bloodRiftReaver: minionVfxAtlas('minionVfx2BloodRiftReaver', 'minion2-4-reaver-rift-vfx-atlas.webp'),
  abyssalEclipseKnight: minionVfxAtlas('minionVfx3AbyssalEclipseKnight', 'minion3-4-eclipse-knight-vfx-atlas.webp'),
  foxFirePhantom: minionVfxAtlas('minionVfx1FoxFirePhantom', 'minion-5-foxfire-phantom-vfx-atlas.webp'),
  lanternKitsune: minionVfxAtlas('minionVfx2LanternKitsune', 'minion2-5-lantern-kitsune-vfx-atlas.webp'),
  warFanDancer: minionVfxAtlas('minionVfx3WarFanDancer', 'minion3-5-war-fan-vfx-atlas.webp'),
  silkBroodling: minionVfxAtlas('minionVfx1SilkBroodling', 'minion-6-silk-broodling-vfx-atlas.webp'),
  webSpinnerWeaver: minionVfxAtlas('minionVfx2WebSpinnerWeaver', 'minion2-6-web-spinner-vfx-atlas.webp'),
  widowMatron: minionVfxAtlas('minionVfx3WidowMatron', 'minion3-6-widow-matron-vfx-atlas.webp'),
};

/**
 * Ranged-minion projectile sheets: the same solid `#000000` matte 4×4
 * additive contract as MINION_VFX_ATLASES, but one sheet per caster instead
 * of one per minion — these are the travelling projectiles, not the cast burst.
 *
 * Single-skill row layout (ATLAS_AND_ART_STYLE_GUIDE §5):
 *   Row 0 (F0–F3)  telegraph / condensation / spawn
 *   Row 1 (F4–F7)  flight loop
 *   Row 2 (F8–F11) impact / detonation
 *   Row 3 (F12–F15) embers / fade to black
 *
 * Missing entries (and missing files) fall back to the procedural projectile
 * in drawEnemyProjectiles — art never gates the projectile's existence.
 */
export const MINION_PROJECTILE_ATLASES: Partial<Record<MinionId, EffectAtlasDefinition>> = {
  shrineAcolyte: minionVfxAtlas('minionProj1ShrineAcolyte', 'minion-1-acolyte-talisman-projectile-atlas.webp'),
  cinderBellCaster: minionVfxAtlas('minionProj2CinderBell', 'minion2-2-cinder-bell-projectile-atlas.webp'),
  stormWyrmling: minionVfxAtlas('minionProj1StormWyrmling', 'minion-3-wyrmling-bolt-projectile-atlas.webp'),
  eclipseHerald: minionVfxAtlas('minionProj1EclipseHerald', 'minion-4-herald-bolt-projectile-atlas.webp'),
  lanternKitsune: minionVfxAtlas('minionProj2LanternKitsune', 'minion2-5-lantern-wisp-projectile-atlas.webp'),
  webSpinnerWeaver: minionVfxAtlas('minionProj2WebSpinner', 'minion2-6-weaver-venom-projectile-atlas.webp'),
};

/** Minion gameplay metadata (scale locked to 45%–55% of each boss's render height). */
export const MINION_CONFIGS: Record<MinionId, MinionConfig> = {
  // Boss 1 — Samurai (320px): 148 (46%), 156 (49%), 174 (54%)
  shrineAcolyte: { id: 'shrineAcolyte', name: 'Cursed Shrine Acolyte', bossId: 'samurai', tier: 'scout', size: 148, aerial: false, color: '#f97316', attackVfxRow: 2, defeatVfxRow: 3 },
  ashigaruBrute: { id: 'ashigaruBrute', name: 'Cursed Ashigaru Brute', bossId: 'samurai', tier: 'striker', size: 156, aerial: false, color: '#ef4444', attackVfxRow: 0, defeatVfxRow: 3 },
  crimsonBannerOni: { id: 'crimsonBannerOni', name: 'Crimson Banner Oni', bossId: 'samurai', tier: 'elite', size: 174, aerial: false, color: '#dc2626', attackVfxRow: 0, defeatVfxRow: 3 },
  // Boss 2 — Asura (310px): 144 (46%), 152 (49%), 168 (54%)
  ashSlave: { id: 'ashSlave', name: 'Chained Ash Slave', bossId: 'inferno', tier: 'scout', size: 144, aerial: false, color: '#fb923c', attackVfxRow: 1, defeatVfxRow: 3 },
  cinderBellCaster: { id: 'cinderBellCaster', name: 'Cinder Bell Caster', bossId: 'inferno', tier: 'striker', size: 152, aerial: true, color: '#f59e0b', attackVfxRow: 2, defeatVfxRow: 3 },
  furnaceGuard: { id: 'furnaceGuard', name: 'Four-Armed Furnace Guard', bossId: 'inferno', tier: 'elite', size: 168, aerial: false, color: '#ea580c', attackVfxRow: 0, defeatVfxRow: 3 },
  // Boss 3 — Dragon-Oni (330px): 152 (46%), 158 (48%), 178 (54%)
  stormWyrmling: { id: 'stormWyrmling', name: 'Storm Wyrmling', bossId: 'dragononi', tier: 'scout', size: 152, aerial: true, color: '#a78bfa', attackVfxRow: 1, defeatVfxRow: 3 },
  tempestHatchling: { id: 'tempestHatchling', name: 'Tempest Fang Hatchling', bossId: 'dragononi', tier: 'striker', size: 158, aerial: false, color: '#8b5cf6', attackVfxRow: 0, defeatVfxRow: 3 },
  galeHornSentinel: { id: 'galeHornSentinel', name: 'Gale Horn Sentinel', bossId: 'dragononi', tier: 'elite', size: 178, aerial: false, color: '#c084fc', attackVfxRow: 0, defeatVfxRow: 3 },
  // Boss 4 — Demon God (335px): 154 (46%), 162 (48%), 182 (54%)
  eclipseHerald: { id: 'eclipseHerald', name: 'Eclipse Herald', bossId: 'demongod', tier: 'scout', size: 154, aerial: true, color: '#f43f5e', attackVfxRow: 1, defeatVfxRow: 3 },
  bloodRiftReaver: { id: 'bloodRiftReaver', name: 'Blood-Rift Reaver', bossId: 'demongod', tier: 'striker', size: 162, aerial: false, color: '#e11d48', attackVfxRow: 0, defeatVfxRow: 3 },
  abyssalEclipseKnight: { id: 'abyssalEclipseKnight', name: 'Abyssal Eclipse Knight', bossId: 'demongod', tier: 'elite', size: 182, aerial: false, color: '#be123c', attackVfxRow: 0, defeatVfxRow: 3 },
  // Boss 5 — Kitsune (380px): 172 (45%), 178 (47%), 196 (52%)
  foxFirePhantom: { id: 'foxFirePhantom', name: 'Fox-Fire Phantom', bossId: 'kitsune', tier: 'scout', size: 172, aerial: true, color: '#7dd3fc', attackVfxRow: 2, defeatVfxRow: 3 },
  lanternKitsune: { id: 'lanternKitsune', name: 'Shrine Lantern Kitsune', bossId: 'kitsune', tier: 'striker', size: 178, aerial: false, color: '#38bdf8', attackVfxRow: 0, defeatVfxRow: 3 },
  warFanDancer: { id: 'warFanDancer', name: 'Shrine War-Fan Dancer', bossId: 'kitsune', tier: 'elite', size: 196, aerial: true, color: '#a855f7', attackVfxRow: 0, defeatVfxRow: 3 },
  // Boss 6 — Arachnid (340px): 154 (45%), 166 (49%), 184 (54%)
  silkBroodling: { id: 'silkBroodling', name: 'Silk Broodling', bossId: 'arachnid', tier: 'scout', size: 154, aerial: false, color: '#d946ef', attackVfxRow: 0, defeatVfxRow: 3 },
  webSpinnerWeaver: { id: 'webSpinnerWeaver', name: 'Web-Spinner Weaver', bossId: 'arachnid', tier: 'striker', size: 166, aerial: true, color: '#c084fc', attackVfxRow: 1, defeatVfxRow: 3 },
  widowMatron: { id: 'widowMatron', name: 'Obsidian Widow Matron', bossId: 'arachnid', tier: 'elite', size: 184, aerial: false, color: '#e879f9', attackVfxRow: 0, defeatVfxRow: 3 },
};

/** 3-tier clan minion roster mapped directly to each boss. */
export const BOSS_MINION_ROSTER: Record<
  Exclude<BossId, 'overlord'>,
  { scout: MinionId; striker: MinionId; elite: MinionId }
> = {
  samurai: { scout: 'shrineAcolyte', striker: 'ashigaruBrute', elite: 'crimsonBannerOni' },
  inferno: { scout: 'ashSlave', striker: 'cinderBellCaster', elite: 'furnaceGuard' },
  dragononi: { scout: 'stormWyrmling', striker: 'tempestHatchling', elite: 'galeHornSentinel' },
  demongod: { scout: 'eclipseHerald', striker: 'bloodRiftReaver', elite: 'abyssalEclipseKnight' },
  kitsune: { scout: 'foxFirePhantom', striker: 'lanternKitsune', elite: 'warFanDancer' },
  arachnid: { scout: 'silkBroodling', striker: 'webSpinnerWeaver', elite: 'widowMatron' },
  // Kurokage summons no clan minions — its Phase 2/3 pressure comes from
  // Calamity Echoes (minified bosses), not clan escorts.
  kurokage: { scout: 'shrineAcolyte', striker: 'ashigaruBrute', elite: 'crimsonBannerOni' },
};

export interface RangedMinionSpec {
  range: number;
  preferredMin: number;
  speed: number;
  cooldown: number;
  windup: number;
  radius: number;
  damageMul: number;
  color: string;
  coreColor: string;
  style: 'talisman' | 'orb' | 'bolt' | 'wisp' | 'venom';
}

/** One caster / projectile-type minion per boss clan (dodgeable via Jump or Dash). */
export const RANGED_MINION_SPECS: Partial<Record<MinionId, RangedMinionSpec>> = {
  shrineAcolyte: {
    range: 340, preferredMin: 120, speed: 280, cooldown: 2.3, windup: 0.52,
    radius: 11, damageMul: 0.85, color: '#f97316', coreColor: '#fef08a', style: 'talisman',
  },
  cinderBellCaster: {
    range: 360, preferredMin: 125, speed: 265, cooldown: 2.4, windup: 0.55,
    radius: 12, damageMul: 0.9, color: '#f97316', coreColor: '#fef08a', style: 'orb',
  },
  stormWyrmling: {
    range: 375, preferredMin: 125, speed: 315, cooldown: 2.2, windup: 0.5,
    // Violet, not lightning-sky: the Dragon-Oni clan accent is #a78bfa, and
    // this minion's body, cast-burst and projectile sheets are all violet. The
    // old #7dd3fc made the procedural fallback pop blue against violet art the
    // moment the sheet decoded.
    radius: 11, damageMul: 0.9, color: '#a78bfa', coreColor: '#ffffff', style: 'bolt',
  },
  eclipseHerald: {
    range: 390, preferredMin: 130, speed: 310, cooldown: 2.15, windup: 0.52,
    radius: 12, damageMul: 0.95, color: '#e11d48', coreColor: '#e9d5ff', style: 'bolt',
  },
  lanternKitsune: {
    range: 380, preferredMin: 125, speed: 270, cooldown: 2.25, windup: 0.54,
    radius: 12, damageMul: 0.9, color: '#2dd4bf', coreColor: '#fef9c3', style: 'wisp',
  },
  webSpinnerWeaver: {
    range: 385, preferredMin: 125, speed: 295, cooldown: 2.1, windup: 0.5,
    radius: 11, damageMul: 0.9, color: '#a855f7', coreColor: '#86efac', style: 'venom',
  },
};

/** Choose a clan-matched minion for the given stage and enemy stat archetype. */
export function pickMinionForStage(
  stage: number,
  kind: EnemyKind,
  rng: () => number = Math.random,
): MinionId | undefined {
  if (kind === 'boss') return undefined;
  const rawBoss = bossForStage(stage);
  const bossKey = rawBoss === 'overlord' ? 'samurai' : rawBoss;
  const roster = BOSS_MINION_ROSTER[bossKey];
  if (kind === 'armored' || kind === 'inferno') return roster.elite;
  if (kind === 'fast' || kind === 'winged' || kind === 'reaper') {
    return rng() < 0.65 ? roster.striker : roster.scout;
  }
  // Regular 'demon' spawns mix mostly scouts with occasional strikers & rare elites.
  const roll = rng();
  if (roll < 0.56) return roster.scout;
  if (roll < 0.88) return roster.striker;
  return roster.elite;
}

/**
 * Story Stage 1 (Cherry Blossom Shrine) final tuning — SB_Stage1 v1.0.
 * The 30-kill quota is only a safety rail above the 24-kill boss summon;
 * the stage actually clears when the boss dies (see checkProgress). The
 * 1.38s spawn interval is deliberately unchanged: it also sets boss-fight
 * difficulty. While the boss lives, adds are throttled to 2 alive / 2.0s.
 */
export const STAGE_1_TUNING = {
  goal: 30,
  bossAtKills: 24,
  spawnCap: 3,
  spawnInterval: 1.0,
  bossHp: 1200, // SB_B05 recalibration: verified multi-tick skill damage (was 450)
  bossAliveSpawnCap: 2,
  bossAliveSpawnInterval: 2.0,
} as const;

export function goalFor(mode: GameMode, stage: number): number {
  if (mode === 'story' && stage === 1) return STAGE_1_TUNING.goal;
  return stage * (mode === 'story' ? 20 : 14);
}

export function groundY(lane: number): number {
  return GROUND_BASE + lane * LANE_GAP;
}
