import {
  AssetLibrary,
  assetUrl,
  isDecodedLoadedImage,
  loadedImageHeight,
  loadedImageWidth,
  type LoadedImage,
} from './assets';
import { cloverMoteCellIndex } from './astaPassive';
import { spiritFlowerBurstCell, spiritFlowerMarkCell } from './lumiPassive';
import { hexBurstCell, hexMarkCell } from './vexaPassive';

let spiritLanternImg: HTMLImageElement | null = null;
function getSpiritLanternImage(): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  if (!spiritLanternImg) {
    spiritLanternImg = new Image();
    spiritLanternImg.src = assetUrl('ui/spirit-lantern.webp');
  }
  return spiritLanternImg.complete && spiritLanternImg.naturalWidth > 0 ? spiritLanternImg : null;
}

function drawAtlasFrame4x4(
  ctx: CanvasRenderingContext2D,
  img: LoadedImage,
  frame: number,
  drawW: number,
  drawH: number,
): void {
  const clamped = Math.max(0, Math.min(15, Math.floor(frame)));
  const col = clamped % 4;
  const row = Math.floor(clamped / 4);
  const cellW = loadedImageWidth(img) / 4;
  const cellH = loadedImageHeight(img) / 4;
  ctx.drawImage(img, col * cellW, row * cellH, cellW, cellH, -drawW / 2, -drawH / 2, drawW, drawH);
}
import {
  DEFAULT_GRAPHICS_SETTINGS,
  ambientParticleDensity,
  type GraphicsSettings,
  type HeroSpriteQuality,
} from './graphicsSettings';
import { PET_CONFIGS, PEBBLE_ASSIST_ANIM, type PetId } from './pets';
import type { BossBackdropParticles } from './vfx/BossBackdropParticles';
import {
  ARACHNID_BOSS_ATLASES,
  ARACHNID_BOSS_SKILLS,
  ASURA_BOSS_ATLASES,
  ASURA_BOSS_SKILLS,
  ATLASES,
  backdropForStage,
  BOSS_ATLASES,
  BOSS_DEATH_SPRITES,
  BOSS_INTRO_ARRIVE_AT,
  BOSS_INTRO_FIGHT_AT,
  BOSS_INTRO_SPECS,
  BOSS_RENDER_SIZES,
  bossPhaseCount,
  CELESTIAL_SOUL_WEAVER,
  CHARACTERS,
  CLONE_ULT_CD,
  DEMON_ATLASES,
  DEMON_GOD_BOSS_ATLASES,
  DEMON_GOD_BOSS_SKILLS,
  DOJO_FIGHT_FLASH_TIME,
  dojoCountdownPhase,
  DRAGON_ONI_BOSS_ATLASES,
  DRAGON_ONI_BOSS_SKILLS,
  EARTH_AEGIS,
  ENEMIES,
  enemyRenderSize,
  MARK_TONE,
  FAERIE_WARD,
  GAME_HEIGHT,
  GAME_WIDTH,
  GOLEM_AWAKENING,
  GRIMM_VFX_ATLAS,
  GRIMM_VFX_FRAMES,
  groundY,
  HANA_BOLT_VFX_ATLAS,
  HERO_RENDER_SIZE,
  HURT_POSE_SECONDS,
  isGrimmVfxKind,
  JORUX_SKILLS_ATLAS,
  KITSUNE_BOSS_ATLASES,
  KITSUNE_BOSS_SKILLS,
  KITSUNE_CLONE_OFFSET,
  KUROKAGE_BOSS_ATLASES,
  KUROKAGE_BOSS_SKILLS,
  KUROKAGE_PROJECTILE_ATLASES,
  LANE_HOP_DURATION,
  LANE_HOP_HEIGHT,
  LEGION_OF_ASH,
  LUMI_ARROW_VFX_ATLAS,
  lumiArrowVfxFor,
  MINION_ATLASES,
  MINION_CONFIGS,
  MINION_PROJECTILE_ATLASES,
  MINION_VFX_ATLASES,
  PEBBLE_VFX_ATLAS,
  pebbleVfxFor,
  PET_PROJECTILE_ROW,
  PET_PROJECTILES_ATLAS,
  STAGE_PET_PROJECTILE_ROW,
  STAGE_PET_PROJECTILES_ATLAS,
  PLAYER_KNOCKBACK,
  RANGED_MINION_SPECS,
  REN_IGNITE_MARK,
  REN_IGNITE_MARK_ATLAS,
  SEISMIC_COUNTER,
  SPIRIT_FIST_BARRAGE,
  SPIRIT_BLOOM_BARRAGE,
  SPIRIT_LATTICE,
  SPIRIT_THREAD,
  legionFrameAt,
  sanctuaryFrameAt,
  SANCTUARY_OF_FIRST_BLOOM,
  SAMURAI_BOSS_ATLASES,
  SAMURAI_BOSS_SKILLS,
  SIDE_SCROLL_PAD,
  SKILL_ATLASES,
  stageFor,
  STATE_ATLASES,
  VEXA_BOLT_ATLAS,
  vexaBoltVfxFor,
  YUKI_FROSTBITE,
  YUKI_FROSTBITE_MARK,
  YUKI_FROSTBITE_MARK_ATLAS,
} from './config';
import type {
  AtlasSkillEffectKind,
  BossAttackState,
  BossId,
  BossHazard,
  CharacterConfig,
  CharacterId,
  EffectAtlasDefinition,
  EnemyProjectile,
  EnemyStateData,
  EnemyKind,
  SkillEffect,
  GameMode,
  GameState,
  AsuraBossAttackKind,
  DemonGodBossAttackKind,
  KitsuneBossAttackKind,
  ArachnidBossAttackKind,
  DragonOniBossAttackKind,
  BossAttackKind,
  SamuraiBossAttackKind,
  KurokageBossAttackKind,
  SkillEffectKind,
} from './types';
import { clamp } from './random';
import { STATIC_CAP, spiritLatticePack, bossFightRecordFor, bossFightSeconds, bossPhaseReached, chillStacksOf, enemyHurtboxHalfWidth, igniteStacksOf } from './simulation';

function usableImage(image: LoadedImage | undefined, width: number, height: number): LoadedImage | undefined {
  if (!isDecodedLoadedImage(image)) return undefined;
  // Accept desktop full-size, phone backdrop variant (2/3), and mobile atlas
  // variant (1/2) alongside the original. The 1/2 path lets 1024x1024 mobile
  // atlas variants render through the same draw code as 2048x2048 originals.
  const matches = (actual: number, expected: number) =>
    actual === expected || actual === Math.round((expected * 2) / 3) || actual === Math.round(expected / 2);
  return matches(loadedImageWidth(image), width) && matches(loadedImageHeight(image), height) ? image : undefined;
}

/**
 * Draw-site self-heal for art that the stage decode pass does not cover: boss
 * skill VFX sheets and a boss's swapped body sheet ride the background preload
 * waves only (which stop at Stage 1 on phones), so a cold cache or a timed-out
 * wave leaves them un-requested and the renderer would draw procedural
 * fallbacks for the whole fight. Ask for the bytes the first time a draw site
 * notices the image is missing; the procedural fallback renders this frame and
 * the real sprite lands once the request settles. On a warm cache every call
 * is a no-op. The requested-set only gates these implicit draw-site requests —
 * explicit retries (stage decode self-heal, boot retry) still go through
 * ensureLoaded directly. A key leaves the set once its load lands (so a
 * low-memory eviction can be re-requested later), but a FAILED key stays in
 * the set, so a genuinely missing file cannot trigger a per-frame
 * re-request storm.
 */
const requestedArt = new Set<string>();
function requestAtlasArt(assets: AssetLibrary, key: string): void {
  if (requestedArt.has(key)) return;
  requestedArt.add(key);
  const pending = assets.ensureLoaded(key);
  if (pending && typeof pending.then === 'function') {
    void pending.then(() => {
      // Loaded OK: forget the key so that if a low-memory eviction
      // (releaseInactiveHeroAtlases) drops it again later, the next draw
      // site may ask again. A FAILED load stays in the set — a genuinely
      // missing file must not trigger a per-frame re-request storm.
      if (assets.get(key)) requestedArt.delete(key);
    });
  }
}

/**
 * Dynamic cell size: derive the source-rect cell dimension from the image's
 * actual natural width and the atlas column count. This makes 1024x1024 mobile
 * atlas variants render identically to 2048x2048 originals — the source rect
 * always matches the loaded image's real cell size instead of a hardcoded 512.
 */
function cellOf(image: LoadedImage, columns: number): number {
  return loadedImageWidth(image) / columns;
}

/**
 * Pre-scaled stage backdrops, cached per destination size.
 *
 * The backdrop source is 2688×1512 and is painted once (sometimes twice) every
 * frame. Resampling a 4-megapixel source down into a ~1-megapixel destination
 * costs a full filtered read of the source each time — on software-raster
 * canvas paths (several mobile browsers) that alone can eat most of a 16ms
 * frame. The destination size only changes when the viewport does, so the
 * scaled copy is rendered once and blitted 1:1 afterwards. Two slots cover the
 * stage backdrop plus the letterbox "cover" fill without thrashing; anything
 * else evicts FIFO.
 */
interface BackdropScratch {
  key: string;
  canvas: HTMLCanvasElement;
}
const backdropScratch: BackdropScratch[] = [];

function scaledBackdrop(image: LoadedImage, width: number, height: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  const key = `${(image as unknown as { src?: string }).src ?? 'img'}@${w}x${h}`;
  for (let i = 0; i < backdropScratch.length; i += 1) {
    if (backdropScratch[i].key === key) return backdropScratch[i].canvas;
  }
  const slot = backdropScratch.length >= 2
    ? backdropScratch.shift() as BackdropScratch
    : { key: '', canvas: document.createElement('canvas') };
  slot.key = key;
  if (slot.canvas.width !== w) slot.canvas.width = w;
  if (slot.canvas.height !== h) slot.canvas.height = h;
  const sctx = slot.canvas.getContext('2d');
  if (!sctx) return null;
  sctx.clearRect(0, 0, w, h);
  sctx.imageSmoothingEnabled = true;
  try {
    sctx.imageSmoothingQuality = 'medium';
  } catch {
    // Older engines ignore the quality hint.
  }
  sctx.drawImage(image, 0, 0, w, h);
  backdropScratch.push(slot);
  return slot.canvas;
}

/**
 * Paints the active stage backdrop covering an arbitrary canvas viewport
 * (used for edge-to-edge full-screen fill on non-16:9 tablets & wide phones).
 */
/** Logical view width for the current frame: 960 at 16:9, wider on tall-aspect
 *  phones whose canvas element fills the screen (see runtime height-fit). */
let activeViewWidth = GAME_WIDTH;

/** Extra world visible on each side when the view is wider than the 960 arena window. */
function viewExtraHalf(): number {
  return Math.max(0, (activeViewWidth - GAME_WIDTH) / 2);
}

export function drawBackdropCover(
  ctx: CanvasRenderingContext2D,
  assets: AssetLibrary,
  stage: number,
  mode: GameState['mode'],
  viewW: number,
  viewH: number,
): void {
  const background = backdropForStage(stage, mode);
  const image = usableImage(assets.get(background.asset), background.width, background.height);
  if (image) {
    const scale = Math.max(viewW / loadedImageWidth(image), viewH / loadedImageHeight(image));
    const width = Math.round(loadedImageWidth(image) * scale);
    const height = Math.round(loadedImageHeight(image) * scale);
    const scaled = scaledBackdrop(image, width, height);
    ctx.drawImage(scaled ?? image, (viewW - width) / 2, (viewH - height) / 2, width, height);
  } else {
    const gradient = ctx.createLinearGradient(0, 0, 0, viewH);
    gradient.addColorStop(0, '#263b55');
    gradient.addColorStop(0.55, '#142a35');
    gradient.addColorStop(1, '#07111b');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, viewW, viewH);
  }
  // Cached per view height: this runs on every letterboxed frame (paused /
  // game-over repaints) and a fresh gradient per call is pure allocation.
  const shade = cachedGradient(ctx, `cover-shade-${Math.round(viewH)}`, () => {
    const g = ctx.createLinearGradient(0, 0, 0, viewH);
    g.addColorStop(0, 'rgba(4,9,18,.34)');
    g.addColorStop(0.55, 'rgba(4,9,18,.42)');
    g.addColorStop(1, 'rgba(4,9,18,.74)');
    return g;
  });
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, viewW, viewH);
}

function drawBackground(ctx: CanvasRenderingContext2D, assets: AssetLibrary, stage: number, enraged: boolean, elapsed: number, mode: GameState['mode'] = 'story', cameraX = 0): void {
  const background = backdropForStage(stage, mode);
  const image = usableImage(assets.get(background.asset), background.width, background.height);
  // Subtle horizontal parallax scrolling (0.35x camera offset) with gentle overscale so edges never tear
  const parallaxFactor = 0.35;
  const maxParallaxShift = SIDE_SCROLL_PAD * parallaxFactor;
  if (image) {
    const baseScale = Math.max(activeViewWidth / loadedImageWidth(image), GAME_HEIGHT / loadedImageHeight(image));
    const minWidthForParallax = activeViewWidth + maxParallaxShift * 2 + 24;
    const widthScale = Math.max(baseScale, minWidthForParallax / loadedImageWidth(image));
    const width = Math.round(loadedImageWidth(image) * widthScale);
    const height = Math.round(loadedImageHeight(image) * widthScale);
    const shiftX = Math.max(-maxParallaxShift, Math.min(maxParallaxShift, cameraX * parallaxFactor));
    // Anchor vertical crop toward the courtyard floor (not dead center) so parallax overscale
    // never pushes the stone ground line below lanes 0–1 (keeps characters solidly grounded).
    // Leaves ~17px of bottom bleed for screen shake while keeping sky/moon framed cleanly.
    const anchorY = mode === 'lanternDefense' ? 0.94 : 0.86;
    const drawY = (GAME_HEIGHT - height) * anchorY;
    // Camera scroll only moves this blit; the scaled pixels themselves are cached.
    const scaled = scaledBackdrop(image, width, height);
    ctx.drawImage(scaled ?? image, (activeViewWidth - width) / 2 - shiftX, drawY, width, height);
  } else {
    const gradient = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
    gradient.addColorStop(0, '#263b55');
    gradient.addColorStop(0.55, '#142a35');
    gradient.addColorStop(1, '#07111b');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, activeViewWidth, GAME_HEIGHT);
    ctx.fillStyle = '#1b3540';
    const shiftX = cameraX * 0.25;
    ctx.beginPath();
    ctx.moveTo(-200 - shiftX, 310);
    ctx.lineTo(180 - shiftX, 150);
    ctx.lineTo(330 - shiftX, 310);
    ctx.lineTo(520 - shiftX, 110);
    ctx.lineTo(760 - shiftX, 310);
    ctx.lineTo(960 - shiftX, 170);
    ctx.lineTo(1260 + Math.max(0, activeViewWidth - GAME_WIDTH) - shiftX, 310);
    ctx.lineTo(1260 + Math.max(0, activeViewWidth - GAME_WIDTH) - shiftX, 540);
    ctx.lineTo(-200 - shiftX, 540);
    ctx.fill();
  }

  const shade = cachedGradient(ctx, 'bg-shade', () => {
    const gradient = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
    gradient.addColorStop(0, 'rgba(4,9,18,.18)');
    gradient.addColorStop(0.55, 'rgba(4,9,18,.28)');
    gradient.addColorStop(1, 'rgba(4,9,18,.62)');
    return gradient;
  });
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, activeViewWidth, GAME_HEIGHT);
  ctx.strokeStyle = 'rgba(210,230,255,.055)';
  ctx.lineWidth = 1;
  [0, 1, 2].forEach((lane) => {
    const y = groundY(lane);
    ctx.beginPath();
    ctx.moveTo(Math.min(35 - SIDE_SCROLL_PAD - cameraX, -60), y + 10);
    ctx.lineTo(Math.max(GAME_WIDTH - 35 + SIDE_SCROLL_PAD - cameraX, activeViewWidth + 60), y + 10);
    ctx.stroke();
  });

  if (enraged) {
    const corruption = cachedGradient(ctx, `bg-enraged-${Math.round(activeViewWidth)}`, () => {
      const gradient = ctx.createRadialGradient(activeViewWidth / 2, GAME_HEIGHT * 0.45, 40, activeViewWidth / 2, GAME_HEIGHT * 0.45, 620);
      gradient.addColorStop(0, 'rgba(76,20,105,.12)');
      gradient.addColorStop(0.65, 'rgba(45,8,70,.28)');
      gradient.addColorStop(1, 'rgba(12,3,25,.58)');
      return gradient;
    });
    ctx.fillStyle = corruption;
    ctx.fillRect(0, 0, activeViewWidth, GAME_HEIGHT);
    for (let i = 0; i < 7; i += 1) {
      const x = 80 + i * 137 + Math.sin(elapsed * 0.7 + i) * 35;
      const y = 150 + (i % 3) * 105 + Math.cos(elapsed + i) * 22;
      ctx.globalAlpha = 0.08 + (i % 2) * 0.035;
      ctx.fillStyle = i % 2 ? '#a855f7' : '#6d28d9';
      ctx.beginPath();
      ctx.ellipse(x, y, 120, 34, -0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function fallbackFighter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  facing: number,
  size = 150,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.fillStyle = 'rgba(0,0,0,.28)';
  ctx.beginPath();
  ctx.ellipse(0, 3, size * 0.28, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-size * 0.2, -size * 0.72);
  ctx.lineTo(size * 0.16, -size * 0.72);
  ctx.lineTo(size * 0.28, -size * 0.12);
  ctx.lineTo(-size * 0.28, -size * 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8f2ff';
  ctx.beginPath();
  ctx.arc(0, -size * 0.82, size * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e8f2ff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(size * 0.12, -size * 0.5);
  ctx.lineTo(size * 0.55, -size * 0.85);
  ctx.stroke();
  ctx.restore();
}

/** A source-independent Zeko portrait/fighter used only if the supplied sheet fails to load. */
function drawZekoFallback(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: number,
  size: number,
  frame = 0,
  row = 0,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * size / 170, size / 170);
  const bob = row === 1 ? Math.sin(frame * 1.7) * 3 : 0;
  ctx.translate(0, bob);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Electric tail and bat wings sit behind the body.
  ctx.strokeStyle = '#67e8f9';
  ctx.lineWidth = 4;
  ctx.shadowColor = '#67e8f9';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(-20, -43);
  ctx.quadraticCurveTo(-62, -30, -70, -52);
  ctx.lineTo(-76, -60);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#173b59';
  ctx.strokeStyle = '#67e8f9';
  ctx.lineWidth = 2;
  [-1, 1].forEach((side) => {
    ctx.beginPath();
    ctx.moveTo(side * 19, -103);
    ctx.lineTo(side * 60, -139);
    ctx.lineTo(side * 50, -112);
    ctx.lineTo(side * 60, -90);
    ctx.lineTo(side * 30, -90);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  // Winged boots and dark shorts.
  ctx.fillStyle = '#111c2d';
  ctx.beginPath();
  ctx.moveTo(-27, -47); ctx.lineTo(-4, -47); ctx.lineTo(-10, -8); ctx.lineTo(-31, -8); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(4, -47); ctx.lineTo(27, -47); ctx.lineTo(31, -8); ctx.lineTo(10, -8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#24465e';
  ctx.fillRect(-34, -13, 25, 10);
  ctx.fillRect(9, -13, 25, 10);
  ctx.strokeStyle = '#f6d58a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-31, -18); ctx.lineTo(-18, -18); ctx.moveTo(18, -18); ctx.lineTo(31, -18); ctx.stroke();

  // Navy cloud haori with teal trim and the gold bell.
  ctx.fillStyle = '#172b49';
  ctx.strokeStyle = '#2dd4bf';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-29, -108); ctx.lineTo(29, -108); ctx.lineTo(39, -43); ctx.lineTo(17, -37);
  ctx.lineTo(0, -51); ctx.lineTo(-17, -37); ctx.lineTo(-39, -43); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e8f7f5';
  ctx.beginPath(); ctx.moveTo(-25, -111); ctx.lineTo(25, -111); ctx.lineTo(18, -96); ctx.lineTo(-18, -96); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f6d58a';
  ctx.beginPath(); ctx.arc(0, -82, 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#a16207'; ctx.lineWidth = 2; ctx.stroke();

  // Head, ice-white spikes, cracked horns, and gold eyes.
  ctx.fillStyle = '#f2c7a5';
  ctx.beginPath(); ctx.arc(0, -132, 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e5f4f6';
  ctx.beginPath();
  ctx.moveTo(-25, -137); ctx.lineTo(-31, -157); ctx.lineTo(-17, -149); ctx.lineTo(-15, -169);
  ctx.lineTo(-3, -153); ctx.lineTo(8, -172); ctx.lineTo(15, -151); ctx.lineTo(31, -160);
  ctx.lineTo(25, -137); ctx.lineTo(17, -148); ctx.lineTo(-17, -148); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#67e8f9'; ctx.lineWidth = 5; ctx.shadowColor = '#67e8f9'; ctx.shadowBlur = 8;
  [-1, 1].forEach((side) => {
    ctx.beginPath(); ctx.moveTo(side * 14, -151); ctx.lineTo(side * 25, -178); ctx.lineTo(side * 19, -151); ctx.stroke();
  });
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#0e7490'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-22, -163); ctx.lineTo(-17, -157); ctx.lineTo(-23, -153); ctx.moveTo(22, -163); ctx.lineTo(17, -157); ctx.stroke();
  ctx.fillStyle = '#f6d58a';
  ctx.beginPath(); ctx.arc(-8, -132, 2.5, 0, Math.PI * 2); ctx.arc(8, -132, 2.5, 0, Math.PI * 2); ctx.fill();

  // Dual daggers; the attack/special rows extend them into a readable silhouette.
  const reach = row >= 2 ? 60 : 30;
  ctx.strokeStyle = '#d9fbff'; ctx.lineWidth = 5; ctx.shadowColor = '#67e8f9'; ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.moveTo(20, -91); ctx.lineTo(reach, row >= 2 ? -105 : -70); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-20, -91); ctx.lineTo(-reach, row >= 2 ? -70 : -90); ctx.stroke();
  ctx.shadowBlur = 0;
  if (row === 3) {
    ctx.strokeStyle = '#f6d58a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, -85, 60, -1.2, 1.2); ctx.stroke();
  }
  ctx.restore();
}

function drawSkillFallback(ctx: CanvasRenderingContext2D, kind: SkillEffectKind, size: number, grounded: boolean, accentColor?: string): void {
  // Pebble's pet-VFX fallback: jade rings and crystal shards.
  if (kind === 'pebbleStone' || kind === 'pebbleStoneCast' || kind === 'pebbleEarthMark'
    || kind === 'pebbleResonance' || kind === 'pebbleShield') {
    const y = grounded ? -size * 0.3 : 0;
    ctx.save();
    ctx.strokeStyle = '#6ee7b7';
    ctx.fillStyle = 'rgba(110,231,183,.35)';
    ctx.shadowColor = '#34d399';
    ctx.shadowBlur = 16;
    ctx.lineWidth = kind === 'pebbleShield' ? 11 : 6;
    const radius = kind === 'pebbleStone' ? size * 0.16 : kind === 'pebbleShield' ? size * 0.42 : size * 0.34;
    ctx.beginPath(); ctx.arc(size * 0.06, y, radius, 0, Math.PI * 2); ctx.stroke();
    if (kind !== 'pebbleShield') {
      ctx.fillStyle = '#a7f3d0';
      for (let i = 0; i < 4; i += 1) {
        const angle = (i / 4) * Math.PI * 2 + 0.4;
        ctx.beginPath();
        ctx.arc(Math.cos(angle) * radius * 1.25, y + Math.sin(angle) * radius * 0.75, size * 0.045, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }
  // Generic companion shot (Frost Wisp / Lotus Moth / Petal Crane assists):
  // a glowing orb with a fading trail in the equipped pet's accent color.
  if (kind === 'petShot') {
    const color = accentColor ?? '#f6d58a';
    const y = grounded ? -size * 0.3 : 0;
    ctx.save();
    ctx.fillStyle = color;
    for (let i = 1; i <= 3; i += 1) {
      ctx.globalAlpha = 0.5 - i * 0.12;
      ctx.beginPath(); ctx.arc(-i * 22, y + Math.sin(i * 2.1) * 4, 9 - i * 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(0, y, size * 0.13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.beginPath(); ctx.arc(0, y, size * 0.05, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  // Vexa's atlas-less leftovers (the decoy's hex mist, the Howl ring, Grimm's pounce):
  // violet shadow-hex shapes, used only if a supplied sheet fails to load.
  if (kind === 'hexBolt' || kind === 'crescentSweep' || kind === 'shadowBlink' || kind === 'hallOfMirrors'
    || kind === 'phantomEclipse' || kind === 'hexMist' || kind === 'eclipseHowl' || kind === 'grimmPounce') {
    const y = grounded ? -size * 0.42 : 0;
    ctx.save();
    ctx.strokeStyle = '#c084fc';
    ctx.fillStyle = 'rgba(168,85,247,.35)';
    ctx.shadowColor = '#a855f7';
    ctx.shadowBlur = 16;
    if (kind === 'hexBolt') {
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(size * 0.18, y, size * 0.22, -1.2, 1.2); ctx.stroke();
      ctx.fillStyle = '#e9d5ff';
      ctx.beginPath(); ctx.arc(size * 0.3, y, size * 0.07, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'crescentSweep') {
      ctx.lineWidth = 9;
      ctx.beginPath(); ctx.arc(0, y, size * 0.42, -1.3, 1.3); ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(size * 0.08, y, size * 0.34, -1.2, 1.2); ctx.stroke();
    } else if (kind === 'shadowBlink' || kind === 'hexMist') {
      for (let i = 0; i < 5; i += 1) {
        const px = -size * 0.3 + i * size * 0.15;
        const py = y + Math.sin(i * 2.1) * size * 0.09;
        ctx.beginPath(); ctx.arc(px, py, size * (0.11 + (i % 2) * 0.05), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(size * 0.2, y - size * 0.12, size * 0.16, -1.1, 1.1); ctx.stroke();
    } else if (kind === 'hallOfMirrors') {
      for (let i = -1; i <= 1; i += 1) {
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(i * size * 0.3, y, size * 0.17, -1.2, 1.2); ctx.stroke();
      }
    } else if (kind === 'phantomEclipse') {
      ctx.lineWidth = 14;
      ctx.beginPath(); ctx.arc(0, y, size * 0.44, -1.35, 1.35); ctx.stroke();
      ctx.fillStyle = '#2e1065';
      ctx.beginPath(); ctx.arc(size * 0.1, y, size * 0.36, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#e9d5ff';
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i += 1) {
        const angle = -0.9 + i * 0.6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle) * size * 0.3, y + Math.sin(angle) * size * 0.3);
        ctx.lineTo(Math.cos(angle) * size * 0.52, y + Math.sin(angle) * size * 0.52);
        ctx.stroke();
      }
    } else if (kind === 'eclipseHowl') {
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(0, y + size * 0.18, size * 0.42, size * 0.14, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, y - size * 0.1, size * 0.2, -1.2, 1.2); ctx.stroke();
    } else {
      // grimmPounce: three violet claw rakes
      ctx.lineWidth = 6;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * size * 0.14 - size * 0.1, y - size * 0.3);
        ctx.lineTo(i * size * 0.14 + size * 0.08, y + size * 0.28);
        ctx.stroke();
      }
    }
    ctx.restore();
    return;
  }
  const y = grounded ? -size * 0.42 : 0;
  ctx.strokeStyle = '#b9f4ff';
  ctx.fillStyle = 'rgba(141,231,255,.28)';
  ctx.lineWidth = 5;
  ctx.shadowColor = '#8de7ff';
  ctx.shadowBlur = 18;
  if (kind === 'voltDash' || kind === 'stormbellSpin' || kind === 'cracklingBarrage'
    || kind === 'tempestFangOverdrive' || kind === 'chainSpark' || kind === 'overload') {
    ctx.strokeStyle = kind === 'stormbellSpin' || kind === 'tempestFangOverdrive' ? '#f6d58a' : '#a5f3fc';
    ctx.fillStyle = 'rgba(103,232,249,.32)';
    ctx.shadowColor = '#67e8f9';
    if (kind === 'voltDash' || kind === 'chainSpark') {
      ctx.lineWidth = kind === 'chainSpark' ? 4 : 7;
      ctx.beginPath();
      ctx.moveTo(-size * 0.42, y);
      ctx.lineTo(-size * 0.2, y - size * 0.12);
      ctx.lineTo(-size * 0.05, y + size * 0.08);
      ctx.lineTo(size * 0.16, y - size * 0.1);
      ctx.lineTo(size * 0.42, y);
      ctx.stroke();
    } else if (kind === 'stormbellSpin') {
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.ellipse(0, y, size * 0.38, size * 0.2, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#f6d58a';
      ctx.beginPath(); ctx.arc(0, y - size * 0.08, size * 0.09, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'cracklingBarrage') {
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath(); ctx.arc(i * size * 0.25, y - Math.abs(i) * size * 0.08, size * 0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    } else if (kind === 'tempestFangOverdrive') {
      ctx.lineWidth = 12;
      ctx.beginPath(); ctx.arc(0, y, size * 0.42, -1.25, 1.25); ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-size * 0.35, y - size * 0.25); ctx.lineTo(size * 0.28, y + size * 0.25); ctx.stroke();
    } else {
      ctx.lineWidth = 5;
      for (let i = 0; i < 8; i += 1) {
        const angle = i * Math.PI / 4;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(Math.cos(angle) * size * 0.38, y + Math.sin(angle) * size * 0.38); ctx.stroke();
      }
    }
    return;
  }
  if (kind === 'spiritBloomBarrage' || kind === 'spiritLattice' || kind === 'faerieWard'
    || kind === 'celestialSoulWeaver' || kind === 'spiritArrow' || kind === 'lumiArrowCast'
    || kind === 'lumiArrowHit' || kind === 'lumiArrowFade') {
    // Procedural stand-ins for Lumi's five sheets, used until the atlas decodes.
    ctx.strokeStyle = '#c9fbf5';
    ctx.fillStyle = 'rgba(139,233,226,.3)';
    ctx.shadowColor = '#8be9e2';
    if (kind === 'spiritArrow' || kind === 'lumiArrowCast' || kind === 'lumiArrowFade') {
      const dim = kind === 'lumiArrowFade' ? 0.45 : 1;
      ctx.globalAlpha *= dim;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-size * 0.42, y);
      ctx.lineTo(size * 0.34, y);
      ctx.stroke();
      ctx.fillStyle = '#f9c5d5';
      ctx.beginPath();
      ctx.moveTo(size * 0.34, y - size * 0.06);
      ctx.lineTo(size * 0.48, y);
      ctx.lineTo(size * 0.34, y + size * 0.06);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'lumiArrowHit') {
      for (let i = 0; i < 10; i += 1) {
        const angle = (i / 10) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle) * size * 0.1, y + Math.sin(angle) * size * 0.1);
        ctx.lineTo(Math.cos(angle) * size * 0.4, y + Math.sin(angle) * size * 0.4);
        ctx.stroke();
      }
      ctx.fillStyle = '#f9c5d5';
      ctx.beginPath(); ctx.arc(0, y, size * 0.12, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'spiritBloomBarrage') {
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(0, y, size * 0.4, size * 0.16, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(167,243,208,.5)';
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.arc(i * size * 0.16, y - size * 0.2 - Math.abs(i) * size * 0.03, size * 0.055, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      }
    } else if (kind === 'spiritLattice') {
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(0, y, size * 0.34, size * 0.13, 0, 0, Math.PI * 2); ctx.stroke();
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * size * 0.12, y);
        ctx.lineTo(i * size * 0.2, y - size * 0.36);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(0, y - size * 0.3, size * 0.26, size * 0.06, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (kind === 'faerieWard') {
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, y, size * 0.32, size * 0.32, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, y, size * 0.34, size * 0.1, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(201,251,245,.24)';
      ctx.beginPath(); ctx.ellipse(0, y, size * 0.31, size * 0.31, 0, Math.PI, Math.PI * 2); ctx.fill();
    } else {
      // Celestial Soul Weaver: a sunburst with lance streaks above the lane.
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#f6d58a';
      for (let i = 0; i < 8; i += 1) {
        const angle = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle) * size * 0.14, y + Math.sin(angle) * size * 0.14);
        ctx.lineTo(Math.cos(angle) * size * 0.44, y + Math.sin(angle) * size * 0.44);
        ctx.stroke();
      }
      ctx.strokeStyle = '#c9fbf5';
      ctx.beginPath(); ctx.arc(0, y, size * 0.16, 0, Math.PI * 2); ctx.stroke();
    }
    return;
  }
  if (kind === 'frostCrescent') {
    ctx.beginPath();
    ctx.arc(0, y, size * 0.34, -1.15, 1.15);
    ctx.stroke();
  } else if (kind === 'glacialSpire') {
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * size * 0.18 - size * 0.1, 0);
      ctx.lineTo(i * size * 0.18, y - size * 0.35);
      ctx.lineTo(i * size * 0.18 + size * 0.1, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.arc(0, y, size * (kind === 'glacialNova' ? 0.36 : 0.3), 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * size * 0.12, y + Math.sin(angle) * size * 0.12);
      ctx.lineTo(Math.cos(angle) * size * 0.42, y + Math.sin(angle) * size * 0.42);
      ctx.stroke();
    }
  }
}


function drawTheoSkillEffect(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  effect: SkillEffect,
  local: number,
): void {
  const progress = clamp(local / effect.duration, 0, 1);
  const fade = clamp(Math.min(local * 10, (effect.duration - local) * 3), 0, 1);
  const ground = groundY(effect.lane);
  ctx.save();
  ctx.translate(effect.x, ground);
  ctx.scale(effect.facing, 1);

  const stoneFist = (x: number, y: number, r: number, alpha: number): void => {
    ctx.save();
    ctx.globalAlpha = fade * alpha;
    ctx.translate(x, y);
    ctx.shadowColor = '#34d399';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#93a89b';
    ctx.strokeStyle = '#065f46';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#aebfa9';
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.arc(i * r * 0.42, -r * 0.55, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#6ee7b7';
    ctx.beginPath();
    ctx.arc(0, r * 0.08, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  if (effect.kind === 'spiritFistBarrage') {
    const beat = (local * 6.7) % 2;
    const extA = beat < 1 ? beat * 170 : (2 - beat) * 170;
    const extB = 170 - extA;
    ctx.fillStyle = 'rgba(52,211,153,.35)';
    ctx.beginPath(); ctx.ellipse(60 + extA * 0.5, -92, 60 + extA * 0.5, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(60 + extB * 0.5, -52, 60 + extB * 0.5, 13, 0, 0, Math.PI * 2); ctx.fill();
    stoneFist(46 + extA, -92, 27, 1);
    stoneFist(46 + extB, -52, 27, 0.92);
  } else if (effect.kind === 'spiritEcho') {
    ctx.save();
    ctx.globalAlpha = fade * (1 - progress * 0.4);
    ctx.strokeStyle = '#6ee7b7';
    ctx.shadowColor = '#34d399';
    ctx.shadowBlur = 16;
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(30, -65, 150, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = '#d1fae5';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(30, -65, 118, -1.1, 1.1); ctx.stroke();
    ctx.restore();
  } else if (effect.kind === 'earthAegis') {
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(0, -58);
    ctx.strokeStyle = '#34d399';
    ctx.shadowColor = '#34d399';
    ctx.shadowBlur = 12;
    ctx.lineWidth = 3.5;
    const ringR = 58 + progress * 26;
    ctx.beginPath(); ctx.ellipse(0, 0, ringR, ringR * 0.58, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#93a89b';
    for (let i = 0; i < 4; i += 1) {
      const a = state.elapsed * 3.2 + (i * Math.PI * 2) / 4;
      const sx = Math.cos(a) * ringR;
      const sy = Math.sin(a) * ringR * 0.58;
      ctx.beginPath(); ctx.arc(sx, sy, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  } else if (effect.kind === 'golemAwakening') {
    const drop = clamp(local / 0.28, 0, 1);
    const ease = drop * drop;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.strokeStyle = '#34d399';
    ctx.shadowColor = '#34d399';
    ctx.shadowBlur = 12;
    for (let ring = 0; ring < 2; ring += 1) {
      const rp = clamp(progress * 1.4 - ring * 0.28, 0, 1);
      const radius = GOLEM_AWAKENING.radius * (0.3 + rp * 0.7);
      ctx.lineWidth = 6 - ring * 2;
      ctx.beginPath(); ctx.ellipse(0, 0, radius, radius * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.strokeStyle = '#065f46';
    ctx.shadowBlur = 0;
    ctx.lineWidth = 3;
    for (let i = 0; i < 9; i += 1) {
      const angle = (i / 9) * Math.PI * 2 + 0.3;
      const len = GOLEM_AWAKENING.radius * 0.72 * (0.5 + ((i * 53) % 10) / 18);
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * 40, Math.sin(angle) * 12);
      ctx.lineTo(Math.cos(angle) * len * 0.6, Math.sin(angle) * len * 0.18);
      ctx.lineTo(Math.cos(angle) * len, Math.sin(angle) * len * 0.3 + 5);
      ctx.stroke();
    }
    ctx.restore();
    stoneFist(-95, -420 + ease * 330, 52, 1);
    stoneFist(95, -420 + ease * 330, 52, 1);
  } else if (effect.kind === 'pebbleStone') {
    ctx.save();
    ctx.translate(0, -84);
    ctx.fillStyle = 'rgba(52,211,153,.5)';
    for (let i = 1; i <= 3; i += 1) {
      ctx.globalAlpha = fade * (0.5 - i * 0.12);
      ctx.beginPath(); ctx.arc(-i * 26, Math.sin(i * 2.1) * 4, 9 - i * 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = fade;
    ctx.rotate(local * 9);
    ctx.shadowColor = '#34d399';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#93a89b';
    ctx.strokeStyle = '#065f46';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * 13;
      const py = Math.sin(a) * 11;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6ee7b7';
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Stormbell Spin's big splash. The authored sheet is a 280px burst, and drawn at
 * Zeko's feet it read as a floor disc spanning all three lanes. It belongs in the
 * lane with the demons: centred on the pack he is striking, squashed into the
 * lane's perspective, and drawn BEFORE the enemies so they stand inside the blast
 * instead of being pasted over by it.
 */
/** Vertical squash of the Stormbell splash. 1.0 = raw sheet, 0.6 = puddle. */
const STORM_SPLASH_SQUASH = 0.82;

function drawStormSplash(ctx: CanvasRenderingContext2D, state: GameState, assets: AssetLibrary): void {
  if (state.char !== 'zeko') return;
  const effect = state.effects.find((candidate) => candidate.kind === 'stormbellSpin' && !candidate.hostile);
  if (!effect) return;
  const local = effect.time - effect.delay;
  if (local < 0 || local >= effect.duration) return;
  const atlas = SKILL_ATLASES[effect.kind as AtlasSkillEffectKind] as EffectAtlasDefinition | undefined;
  const image = atlas ? usableImage(assets.get(atlas.asset), atlas.width, atlas.height) : undefined;
  if (!atlas || !image) return;

  const reach = 165;
  const struck = state.enemies.filter((enemy) => !enemy.dead
    && Math.abs(enemy.lane - effect.lane) <= 0.5
    && Math.abs(enemy.x - effect.x) <= reach);
  // Centre on the pack, not on him. No pack: the blast waits in his lane so the
  // skill still announces itself.
  const centreX = struck.length
    ? struck.reduce((sum, enemy) => sum + enemy.x, 0) / struck.length
    : effect.x;
  const lane = struck.length
    ? struck.reduce((sum, enemy) => sum + enemy.lane, 0) / struck.length
    : effect.lane;

  const frame = Math.min(atlas.columns * atlas.rows - 1, Math.floor((local / effect.duration) * atlas.columns * atlas.rows));
  const size = 280;
  const fade = clamp(Math.min(local * 10, (effect.duration - local) * 6), 0, 1);
  ctx.save();
  ctx.translate(centreX, groundY(lane) - size * 0.1);
  // Lane perspective: a circle drawn flat on the floor covers three lanes, so the
  // blast is squashed into the band the storm actually reaches. 1.0 is the raw
  // sheet (a full-blown circle), 0.6 read as a puddle. This is the dial.
  ctx.scale(1, STORM_SPLASH_SQUASH);
  ctx.globalAlpha = fade * 0.9;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = richEffectsEnabled ? 'medium' : 'low';
  ctx.drawImage(
    image,
    (frame % atlas.columns) * cellOf(image, atlas.columns),
    Math.floor(frame / atlas.columns) * cellOf(image, atlas.columns),
    cellOf(image, atlas.columns),
    cellOf(image, atlas.columns),
    -size / 2,
    -size * 0.39,
    size,
    size,
  );
  ctx.restore();
}

/** Yuki's combined projectile sheet carries one 4-frame sequence per
 *  skill in its own row: Frost Crescent darts row 0, Glacial Spire rune
 *  circle -> eruption row 1, Blizzard Tempest tornadoes row 2. Each
 *  plays its row across the effect's cast duration. (Glacial Nova has
 *  its own dedicated 16-frame ult atlas.) */
const YUKI_PROJECTILE_ROW: Partial<Record<string, number>> = {
  frostCrescent: 0,
  glacialSpire: 1,
  blizzardTempest: 2,
  // Glacial Nova plays its dedicated 16-frame atlas via the generic
  // full-sheet progress mapping below.
};

function drawSkillEffects(ctx: CanvasRenderingContext2D, state: GameState, assets: AssetLibrary): void {
  state.effects.forEach((effect) => {
    const local = effect.time - effect.delay;
    if (local < 0 || local >= effect.duration) return;
    // Theo's barrage/counter/aegis/awakening use generated atlases (below);
    // only the tossed pebble and the Spirit Echo arc stay procedural.
    if (effect.kind === 'spiritEcho') {
      drawTheoSkillEffect(ctx, state, effect, local);
      return;
    }
    if (
      effect.kind === 'joruxBasicHit' ||
      effect.kind === 'joruxSigilProjectile' ||
      effect.kind === 'joruxSigilVolley' ||
      effect.kind === 'joruxSigilErupt' ||
      effect.kind === 'joruxLanceCharge' ||
      effect.kind === 'joruxLanceBolt' ||
      effect.kind === 'joruxLanceBeam' ||
      effect.kind === 'joruxLanceShatter' ||
      effect.kind === 'joruxSwapPortal' ||
      effect.kind === 'joruxSwapStreak' ||
      effect.kind === 'joruxSwapShockwave' ||
      effect.kind === 'joruxSwapDouble' ||
      effect.kind === 'joruxStarfallPortal' ||
      effect.kind === 'joruxStarfallMeteor' ||
      effect.kind === 'joruxStarfallBigMeteor' ||
      effect.kind === 'joruxStarfallCrater' ||
      effect.kind === 'joruxDragonOrb' ||
      effect.kind === 'joruxDragonHead' ||
      effect.kind === 'joruxFlamePillar' ||
      effect.kind === 'scarletStarfall'
    ) {
      drawJoruxSkillEffect(ctx, state, assets, effect, local);
      return;
    }
    if (
      effect.kind === 'phantomReapWave' ||
      effect.kind === 'sovereignsAuthority' ||
      effect.kind === 'shadowExchange' ||
      effect.kind === 'paleDomain' ||
      effect.kind === 'legionOfAsh'
    ) {
      const p = Math.max(0, Math.min(1, local / Math.max(0.05, effect.duration)));
      const gy = groundY(effect.lane);
      const projImg = usableImage(assets.get('gwynProjectiles'), 2048, 2048);
      if (!projImg) requestAtlasArt(assets, 'gwynProjectiles');
      const passiveImg = effect.kind === 'legionOfAsh' ? usableImage(assets.get('gwynPassive'), 2048, 2048) : null;
      if (effect.kind === 'legionOfAsh' && !passiveImg) requestAtlasArt(assets, 'gwynPassive');

      ctx.save();
      ctx.imageSmoothingEnabled = true;
      if (effect.kind === 'sovereignsAuthority') {
        const frameIdx = Math.min(3, Math.floor(p * 4));
        ctx.translate(effect.x, gy - 84);
        if (effect.facing < 0) ctx.scale(-1, 1);
        if (projImg) drawAtlasFrame4x4(ctx, projImg, frameIdx, 270, 270);
      } else if (effect.kind === 'shadowExchange') {
        const frameIdx = 4 + Math.min(3, Math.floor(p * 4));
        ctx.translate(effect.x, gy - 68);
        if (effect.facing < 0) ctx.scale(-1, 1);
        if (projImg) drawAtlasFrame4x4(ctx, projImg, frameIdx, 230, 230);
      } else if (effect.kind === 'paleDomain') {
        const frameIdx = p < 0.08 ? 8 : p < 0.22 ? 9 : p < 0.85 ? 10 : 11;
        ctx.translate(effect.x, gy - 96);
        ctx.globalAlpha = p > 0.88 ? (1 - p) / 0.12 : 0.92;
        if (projImg) drawAtlasFrame4x4(ctx, projImg, frameIdx, 390, 310);
      } else if (effect.kind === 'phantomReapWave') {
        const drawX = effect.x + effect.facing * p * 310;
        ctx.translate(drawX, gy - 72);
        if (effect.facing < 0) ctx.scale(-1, 1);
        ctx.globalAlpha = 1 - p * 0.55;
        if (projImg) drawAtlasFrame4x4(ctx, projImg, 6, 170, 170);
      } else if (effect.kind === 'legionOfAsh') {
        const ultVfxImg = usableImage(assets.get('gwynUltVfx'), 2048, 2048);
        if (!ultVfxImg) requestAtlasArt(assets, 'gwynUltVfx');
        // Lock strictly 1:1 with Gwyn's Ult cast timer using exact 16-frame choreography.
        const clock = state.char === 'gwyn' && state.player.attack?.kind === 'ultimate'
          ? state.player.attack.time
          : local;
        const f16 = legionFrameAt(clock);
        const anchorX = state.char === 'gwyn' ? state.player.x : effect.x;
        // Lift VFX vertically with Gwyn during Spectral Ascent / Apex Charge (F03–F05).
        const liftY = f16 === 2 ? -64 : f16 === 3 ? -86 : f16 === 4 ? -32 : 0;
        const isGroundSea = f16 >= 6 && f16 <= 11;
        const drawW = isGroundSea ? 440 : 390;
        const drawH = isGroundSea ? 330 : 360;
        ctx.translate(anchorX, gy - drawH * 0.44 + liftY);
        if (effect.facing < 0) ctx.scale(-1, 1);
        ctx.globalAlpha = f16 >= 14 ? Math.max(0, 1 - (f16 - 13.5) / 3) : 1;
        if (ultVfxImg) drawAtlasFrame4x4(ctx, ultVfxImg, f16, drawW, drawH);
        // Real Shadow Vanguard manifestation behind Gwyn at F11–F12!
        if (passiveImg && f16 >= 10 && f16 <= 12) {
          const sf = Math.floor(local * 10) % 4;
          const c = cellOf(passiveImg, 4);
          ctx.save();
          ctx.translate(-128, drawH * 0.44);
          ctx.drawImage(passiveImg, sf * c, 2 * c, c, c, -72, -144, 144, 144);
          ctx.restore();
        }
      }
      ctx.restore();
      return;
    }
    if (
      effect.kind === 'vitalBolt' ||
      effect.kind === 'herbTonicToss' ||
      effect.kind === 'vineWard' ||
      effect.kind === 'cloverBreeze' ||
      effect.kind === 'sanctuaryBloom'
    ) {
      const p = Math.max(0, Math.min(1, local / Math.max(0.05, effect.duration)));
      const gy = groundY(effect.lane);
      const isUlt = effect.kind === 'sanctuaryBloom';
      const atlasKey = isUlt ? 'astaSanctuaryVfx' : 'astaProjectiles';
      const atlas = usableImage(assets.get(atlasKey), 2048, 2048);
      if (!atlas) requestAtlasArt(assets, atlasKey);

      let frameIdx: number;
      let drawSize: number;
      let drawX: number;
      let drawY: number;
      if (isUlt) {
        // 16 sequential frames synced 1:1 with Asta's Ult cast sheet using exact choreography timing.
        const clock = state.char === 'asta' && state.player.attack?.kind === 'ultimate'
          ? state.player.attack.time
          : local;
        frameIdx = sanctuaryFrameAt(clock);
        drawSize = 400;
        drawX = state.char === 'asta' ? state.player.x : effect.x;
        drawY = gy - drawSize * 0.44;
      } else if (effect.kind === 'herbTonicToss') {
        // F0–F1: flying vial arc from Asta's hand; F2: shatter splash; F3: lingering mist pool.
        if (local < 0.1) frameIdx = 0;
        else if (local < 0.28) frameIdx = 1;
        else if (local < 0.48) frameIdx = 2;
        else frameIdx = 3;
        const flyP = Math.min(1, local / 0.28);
        drawX = effect.x + effect.facing * (flyP * 164);
        const arc = flyP < 1 ? Math.sin(flyP * Math.PI) * 52 : 0;
        drawSize = frameIdx === 3 ? 210 : 175;
        drawY = gy - 58 - arc;
      } else if (effect.kind === 'vineWard') {
        // F4 stamp burst -> F5 weaving vines -> F6 protective vine ring -> F7 fade.
        frameIdx = 4 + Math.min(3, Math.floor(p * 4));
        drawSize = 235;
        drawX = state.char === 'asta' ? state.player.x : effect.x;
        drawY = gy - drawSize * 0.46;
      } else if (effect.kind === 'cloverBreeze') {
        // F8 ring burst -> F9 clover wind jet -> F10 vortex -> F11 ribbon fade.
        frameIdx = 8 + Math.min(3, Math.floor(p * 4));
        drawSize = 250;
        drawX = effect.x + effect.facing * p * 185;
        drawY = gy - 78;
      } else {
        // Vital Bolt: emerald-gold seed/energy orb from Row 4 Col 1 (F12).
        frameIdx = 12;
        drawSize = 104 + Math.sin(p * Math.PI) * 14;
        drawX = effect.x + effect.facing * p * 270;
        drawY = gy - 68;
      }

      ctx.save();
      ctx.translate(drawX, drawY);
      if (effect.facing < 0) ctx.scale(-1, 1);
      if (atlas) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = richEffectsEnabled ? 'medium' : 'low';
        drawAtlasFrame4x4(ctx, atlas, frameIdx, drawSize, drawSize);
      } else {
        ctx.fillStyle = isUlt ? 'rgba(246,213,138,0.45)' : 'rgba(74,222,128,0.5)';
        ctx.beginPath();
        ctx.arc(0, 0, drawSize * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }
    if (
      effect.kind === 'petalBolt' ||
      effect.kind === 'blossomSnare' ||
      effect.kind === 'starfallRibbon' ||
      effect.kind === 'dreamstepBloom' ||
      effect.kind === 'thousandPetalEclipse'
    ) {
      drawHanaSkillEffect(ctx, assets, effect, local);
      return;
    }
    if (effect.kind === 'petShot' || effect.kind === 'petShotCast' || effect.kind === 'petShotHit') {
      const stagePetRow = state.pet ? STAGE_PET_PROJECTILE_ROW[state.pet.id] : undefined;
      const petRow = stagePetRow ?? (state.pet ? PET_PROJECTILE_ROW[state.pet.id] : undefined);
      const projAtlas = stagePetRow !== undefined ? STAGE_PET_PROJECTILES_ATLAS : PET_PROJECTILES_ATLAS;
      const projImg = petRow !== undefined
        ? usableImage(assets.get(projAtlas.asset), projAtlas.width, projAtlas.height)
        : undefined;
      if (projImg && petRow !== undefined) {
        const cols = projAtlas.columns;
        const rows = projAtlas.rows;
        const cellW = loadedImageWidth(projImg) / cols;
        const cellH = loadedImageHeight(projImg) / rows;
        const col = effect.kind === 'petShotCast'
          ? 0
          : effect.kind === 'petShot'
            ? 1
            : local < effect.duration * 0.5 ? 2 : 3;
        const drawW = effect.kind === 'petShotHit' ? 148 : 128;
        const drawH = Math.round(drawW * (cellH / cellW));
        const fade = clamp(Math.min(local * 18, (effect.duration - local) * 10), 0, 1);
        ctx.save();
        ctx.translate(effect.x, groundY(effect.lane) - 72);
        ctx.scale(effect.facing, 1);
        ctx.globalAlpha = fade;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = richEffectsEnabled ? 'medium' : 'low';
        ctx.drawImage(projImg, col * cellW, petRow * cellH, cellW, cellH, -drawW / 2, -drawH / 2, drawW, drawH);
        ctx.restore();
        return;
      }
      if (effect.kind !== 'petShot') return;
    }
    // Grimm's pet-VFX sheet carries four four-frame sequences in one image, so
    // these kinds resolve to the shared atlas and window their own row.
    const grimmVfx = isGrimmVfxKind(effect.kind) ? GRIMM_VFX_FRAMES[effect.kind] : undefined;
    const boltVfx = vexaBoltVfxFor(effect.kind);
    const pebbleVfx = pebbleVfxFor(effect.kind);
    // Lumi's Spirit Arrow sheet carries cast/flight/impact/fade windows.
    const lumiArrowVfx = lumiArrowVfxFor(effect.kind);
    const atlas = grimmVfx
      ? GRIMM_VFX_ATLAS
      : boltVfx ? VEXA_BOLT_ATLAS
        : pebbleVfx ? PEBBLE_VFX_ATLAS
          : lumiArrowVfx ? LUMI_ARROW_VFX_ATLAS
            : SKILL_ATLASES[effect.kind as AtlasSkillEffectKind] as EffectAtlasDefinition | undefined;
    const image = atlas ? usableImage(assets.get(atlas.asset), atlas.width, atlas.height) : undefined;
    const frameCount = atlas ? atlas.columns * atlas.rows : 16;
    // The remade barrage sheet finishes its bloom by frame 12; stretch those frames
    // over the full 2.5s zone instead of fading to near-empty in the last quarter.
    // Spirit Fist Barrage plays at a fixed 17fps (frames 0-15 over 0.941s) so
    // the simulation's frame beats (ticks 3/5/7, finisher 10) land on the art.
    // Earth-Spirit Aegis is phase-driven (effect.damage = phase, effect.pulse =
    // phase start): activation 0-3 at 15fps, orbit loop 4-7 at 11fps, resonance
    // 8-11 on Pebble sync, deflect 9-11 on absorb (mirrored by effect.facing),
    // break/expiry 12-15 once.
    // Seismic Counter's sheet is two-part: the brace (damage 0) loops frames 0-3
    // while the guard waits, and the slam jumps straight to the frame-4 parry
    // flash and plays frames 4-15 (wind-up dive -> spike eruption -> aftershock).
    let frame = 0;
    if (atlas) {
      if (grimmVfx) {
        // Play the four-frame window once, holding its last frame.
        frame = Math.min(grimmVfx.last, grimmVfx.first + Math.floor(local * grimmVfx.fps));
      } else if (pebbleVfx) {
        // The tossed crystal loops its two flight frames for the whole throw.
        const span = pebbleVfx.last - pebbleVfx.first + 1;
        frame = pebbleVfx.loop
          ? pebbleVfx.first + (Math.floor(local * pebbleVfx.fps) % span)
          : Math.min(pebbleVfx.last, pebbleVfx.first + Math.floor(local * pebbleVfx.fps));
      } else if (lumiArrowVfx) {
        // The flight window loops its four frames; the others play once at 14fps.
        const span = lumiArrowVfx.last - lumiArrowVfx.first + 1;
        frame = lumiArrowVfx.loop
          ? lumiArrowVfx.first + (Math.floor(local * lumiArrowVfx.fps) % span)
          : Math.min(lumiArrowVfx.last, lumiArrowVfx.first + Math.floor(local * lumiArrowVfx.fps));
      } else if (boltVfx) {
        // Travelling bolts spread their window over the flight; the rest run on a clock.
        const window = boltVfx.last - boltVfx.first + 1;
        frame = boltVfx.progress
          ? boltVfx.first + Math.min(window - 1, Math.floor(clamp(local / effect.duration, 0, 0.999999) * window))
          : Math.min(boltVfx.last, boltVfx.first + Math.floor(local * boltVfx.fps));
      } else if (effect.kind === 'golemAwakening') {
        frame = Math.min(15, Math.floor(local * GOLEM_AWAKENING.fps));
      } else if (effect.kind === 'spiritFistBarrage') {
        frame = Math.min(15, Math.floor(local * SPIRIT_FIST_BARRAGE.fps));
      } else if (effect.kind === 'earthAegis') {
        const phase = effect.damage ?? 0;
        if (phase === 2) {
          frame = 12 + Math.min(3, Math.floor(Math.max(0, local - effect.pulse) * EARTH_AEGIS.activationFps));
        } else if (phase === 1 && local >= effect.pulse && local < effect.pulse + EARTH_AEGIS.deflectDuration) {
          frame = 9 + Math.min(2, Math.floor((local - effect.pulse) * EARTH_AEGIS.activationFps));
        } else if (local < EARTH_AEGIS.activationDuration) {
          frame = Math.min(3, Math.floor(local * EARTH_AEGIS.activationFps));
        } else if (phase === 3 && local >= effect.pulse && local < effect.pulse + EARTH_AEGIS.resonanceDuration) {
          frame = 8 + Math.min(3, Math.floor((local - effect.pulse) * EARTH_AEGIS.activationFps));
        } else {
          frame = 4 + (Math.floor(local * EARTH_AEGIS.loopFps) % 4);
        }
      } else if (effect.kind === 'seismicCounter') {
        frame = (effect.damage ?? 0) === 0
          ? Math.floor(local * 8) % 4
          : 4 + Math.min(11, Math.floor((local / effect.duration) * 12));
      } else if (effect.kind === 'faerieWard') {
        // Held dome: rune 0-1, form 2-3, then the knockback burst frames 8-10
        // play IMMEDIATELY (the burst detonates as the shield forms), loop 4-7
        // while the shield burns, ripple fade 11-15 as the dome expires.
        const formEnd = FAERIE_WARD.startupDuration + FAERIE_WARD.formDuration;
        const burstEnd = formEnd + FAERIE_WARD.burstDuration;
        const fadeStart = effect.duration - FAERIE_WARD.fadeDuration;
        if (local < FAERIE_WARD.startupDuration) {
          frame = Math.min(1, Math.floor(local * FAERIE_WARD.fps));
        } else if (local < formEnd) {
          frame = 2 + Math.min(1, Math.floor((local - FAERIE_WARD.startupDuration) * FAERIE_WARD.fps));
        } else if (local < burstEnd) {
          frame = 8 + Math.min(2, Math.floor((local - formEnd) * FAERIE_WARD.fps));
        } else if (local < fadeStart) {
          frame = 4 + (Math.floor((local - burstEnd) * FAERIE_WARD.loopFps) % 4);
        } else {
          const fadeLocal = local - fadeStart;
          frame = 11 + Math.min(4, Math.floor(fadeLocal * (5 / FAERIE_WARD.fadeDuration)));
        }
      } else if (effect.kind === 'spiritBloomBarrage' || effect.kind === 'spiritLattice'
        || effect.kind === 'celestialSoulWeaver') {
        // These three play their full 16 frames at the sheet's own frame rate, so
        // the simulation's damage beats land on the matching art.
        const fps = effect.kind === 'spiritBloomBarrage' ? SPIRIT_BLOOM_BARRAGE.fps
          : effect.kind === 'spiritLattice' ? SPIRIT_LATTICE.fps : CELESTIAL_SOUL_WEAVER.fps;
        frame = Math.min(15, Math.floor(local * fps));
      } else if (YUKI_PROJECTILE_ROW[effect.kind] !== undefined) {
        frame = YUKI_PROJECTILE_ROW[effect.kind]! * 4
          + Math.min(3, Math.floor((local / effect.duration) * 4));
      } else {
        frame = Math.min(frameCount - 1, Math.floor((local / effect.duration) * frameCount));
      }
    }
    const sourceX = atlas && image ? (frame % atlas.columns) * cellOf(image, atlas.columns) : 0;
    const sourceY = atlas && image ? Math.floor(frame / atlas.columns) * cellOf(image, atlas.columns) : 0;
    const grounded = effect.kind === 'glacialSpire' || effect.kind === 'flameWheel' || effect.kind === 'stormbellSpin'
      || effect.kind === 'spiritBloomBarrage' || effect.kind === 'spiritLattice' || effect.kind === 'faerieWard';
    const size = effect.kind === 'frostCrescent' ? 200
      : effect.kind === 'glacialSpire' ? 210
        : effect.kind === 'blizzardTempest' ? 260
          : effect.kind === 'blazingLunge' ? 240
            : effect.kind === 'flameWheel' ? 300
              : effect.kind === 'dragonsBreath' ? 360
                : effect.kind === 'solarInferno' ? 440
                  : effect.kind === 'voltDash' ? 250
                    : effect.kind === 'stormbellSpin' ? 280
                      : effect.kind === 'cracklingBarrage' ? 260
                        : effect.kind === 'tempestFangOverdrive' ? 390
                          : effect.kind === 'chainSpark' ? 130 : effect.kind === 'overload' ? 210
                            : effect.kind === 'spiritArrow' ? 190
                              : effect.kind === 'lumiArrowCast' ? 150
                                : effect.kind === 'lumiArrowHit' ? 180
                                  : effect.kind === 'lumiArrowFade' ? 140
                                    : effect.kind === 'spiritBloomBarrage' ? 350
                                      : effect.kind === 'spiritLattice' ? 300
                                        : effect.kind === 'faerieWard' ? 340
                                          : effect.kind === 'celestialSoulWeaver' ? 620
                                      : effect.kind === 'glacialNova' ? 300
                                        : effect.kind === 'spiritFistBarrage' ? 380
                                          : effect.kind === 'seismicCounter' ? 360
                                            : effect.kind === 'earthAegis' ? 270
                                              : effect.kind === 'golemAwakening' ? 600
                                            : effect.kind === 'hexBoltCast' ? 150
                                            : effect.kind === 'hexBoltHit' ? 170
                                            : effect.kind === 'hexBoltFade' ? 120
                                            : effect.kind === 'hexBolt' ? 130
                                            : effect.kind === 'crescentSweep' ? 170
                                            : effect.kind === 'phantomEclipse' ? 520
                                            : effect.kind === 'hexMist' ? 240
                                            : effect.kind === 'shadowBlink' ? 160
                                            : effect.kind === 'hallOfMirrors' ? 420
                                            : effect.kind === 'eclipseHowl' ? 260
                                            : effect.kind === 'petShot' ? 90
                                            : effect.kind === 'pebbleStone' ? 110
                                            : effect.kind === 'pebbleStoneCast' ? 130
                                            : effect.kind === 'pebbleEarthMark' ? 150
                                            : effect.kind === 'pebbleResonance' ? 260
                                            : effect.kind === 'pebbleShield' ? 175
                                            : effect.kind === 'grimmPounce' ? 165
                                            : effect.kind === 'grimmHexBurst' ? 150
                                            : effect.kind === 'grimmEmpower' ? 130 : 320;
    // Lumi's arrow sheet centres its shaft in the cell (measured rows 258-260
    // of 512), so the flight line is the effect centre. It must sit on her bow
    // shaft: in the attack-row frames the bow line measures ~102px above the
    // sprite anchor at HERO_RENDER_SIZE (frame 1: cell row 206), and the player
    // anchor itself bobs with her hover — mirror both so the arrow looses from
    // the bow instead of ~13px above it. Total drop from the lane line:
    // 75 (base) + 30 (lift) = 105 above anchor+hover.
    const lumiArrowLift = effect.kind === 'spiritArrow' || effect.kind === 'lumiArrowCast'
      || effect.kind === 'lumiArrowHit' || effect.kind === 'lumiArrowFade' ? 30 : 0;
    const lumiHover = state.char === 'lumi' ? 12 + Math.sin(state.elapsed * 3.2) * 3 : 0;
    // Yuki's Glacial Nova crystal hovers above her raised hand during summon/charge
    // (0..0.5), then plunges down from above toward the lane impact point (0.5..0.68).
    const novaP = Math.max(0, Math.min(1, local / Math.max(0.05, effect.duration)));
    const novaLift = effect.kind === 'glacialNova'
      ? (novaP < 0.5
        ? 172
        : novaP < 0.68
          ? 172 - ((novaP - 0.5) / 0.18) * 76
          : 96)
      : 0;
    const y = groundY(effect.lane)
      - (effect.kind === 'glacialNova' ? novaLift : effect.kind === 'solarInferno' ? 100 : 75)
      - lumiArrowLift
      - (lumiArrowLift ? state.player.jump + lumiHover : 0);
    // Lumi's four sheets carry 6-10% empty padding under their ground rune, dome
    // and celestial ring, so anchoring by the cell bottom floated the art ~55-75px
    // above the lane (her dome's floor rune sat at chest height). These multipliers
    // put each sheet's real alpha bottom ~15px off the lane line, the same seat the
    // roster's grounded skills use (frost crescent -13, crescent sweep -13,
    // golem caldera -16). Measured per sheet across all 16 frames, median frame.
    // The v2 golem sheet's rock bases sit at ~96% of the cell, and this effect
    // is drawn 75px above the lane, so anchor 0.835 drops the caldera onto the
    // ground instead of sinking it ~45px under the floor (the old sheet's 0.76).
    const atlasY = effect.kind === 'golemAwakening' ? -size * 0.835
      : effect.kind === 'seismicCounter' ? -size * 0.65
        : effect.kind === 'earthAegis' ? -size * 0.44
        : effect.kind === 'spiritBloomBarrage' ? -size * 0.705
      : effect.kind === 'spiritLattice' ? -size * 0.705
      : effect.kind === 'faerieWard' ? -size * 0.72
      : effect.kind === 'celestialSoulWeaver' ? -size * 0.857
        : effect.kind === 'glacialSpire' ? -size * 0.61
          : effect.kind === 'frostCrescent' ? -size * 0.55
            : grounded ? -size * 0.12 : -size / 2;
    const fade = effect.kind === 'spiritArrow' || effect.kind === 'lumiArrowHit'
      || effect.kind === 'lumiArrowFade'
      ? clamp(Math.min(local * 16, (effect.duration - local) * 10), 0, 1)
      : clamp(Math.min(local * 8, (effect.duration - local) * 4), 0, 1);
    const lumiFullOpacity = effect.kind === 'spiritArrow' || effect.kind === 'lumiArrowCast'
      || effect.kind === 'lumiArrowHit' || effect.kind === 'lumiArrowFade'
      || effect.kind === 'spiritBloomBarrage' || effect.kind === 'spiritLattice'
      || effect.kind === 'faerieWard' || effect.kind === 'celestialSoulWeaver';
    const yukiFullOpacity = effect.kind === 'frostCrescent' || effect.kind === 'glacialSpire'
      || effect.kind === 'glacialNova';
    const opacity = lumiFullOpacity || yukiFullOpacity ? 1
      : effect.kind === 'blizzardTempest' ? 0.85 : 0.9;

    ctx.save();
    ctx.translate(effect.x, y);
    ctx.scale(effect.facing, 1);
    ctx.globalAlpha = fade * opacity;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = richEffectsEnabled ? 'medium' : 'low';
    // Stormbell Spin draws its own lane-bound storm in drawPlayer. The authored
    // 280px disc reads as a floor-wide circle covering all three lanes while the
    // skill only reaches 165px, so the art promised hits the rule didn't give.
    if (image && atlas && effect.kind !== 'stormbellSpin') {
      ctx.drawImage(
        image,
        sourceX,
        sourceY,
        cellOf(image, atlas.columns),
        cellOf(image, atlas.columns),
        -size / 2,
        atlasY,
        size,
        size,
      );
    } else if (effect.kind !== 'stormbellSpin') {
      drawSkillFallback(ctx, effect.kind, size, grounded, state.pet ? PET_CONFIGS[state.pet.id as PetId].assist.accentColor : undefined);
    }
    ctx.restore();

    if (effect.kind === 'blizzardTempest' || effect.kind === 'glacialNova' || effect.kind === 'flameWheel' || effect.kind === 'solarInferno'
      || effect.kind === 'spiritBloomBarrage' || effect.kind === 'spiritLattice'
      || effect.kind === 'faerieWard') {
      const solar = effect.kind === 'solarInferno';
      const wheel = effect.kind === 'flameWheel';
      const lumiZone = effect.kind === 'spiritBloomBarrage' || effect.kind === 'spiritLattice'
        || effect.kind === 'faerieWard';
      ctx.save();
      ctx.translate(effect.x, groundY(effect.lane));
      ctx.globalAlpha = fade * (solar ? 0.65 : 0.45);
      ctx.strokeStyle = solar || wheel ? '#ff8a3d' : lumiZone ? '#8be9e2' : '#b9f4ff';
      ctx.lineWidth = solar || wheel ? 7 : 2;
      ctx.shadowColor = solar || wheel ? '#ff5a24' : lumiZone ? '#8be9e2' : '#8de7ff';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.ellipse(0, 0, size * (0.32 + local * (solar ? 0.55 : 0.08)), size * 0.12, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (solar) {
        ctx.globalAlpha = fade * 0.35;
        ctx.fillStyle = '#ffb15e';
        ctx.beginPath();
        ctx.ellipse(0, 0, size * (0.32 + local * 0.55), size * 0.12, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  });
}

/** The slice of AssetLibrary the fallback layer needs: a keyed image lookup. */
type VfxAtlasSource = Pick<AssetLibrary, 'get'>;

interface BossAtlasPlacement {
  kind: BossAttackKind;
  x: number;
  y: number;
  size: number;
  frame: number;
  opacity: number;
  facing?: number;
  /** Fraction of the cell height below the ground anchor. */
  anchor?: number;
  /** Squash the square cell vertically (wide effects like chain/beams). */
  heightScale?: number;
  /** VFX sheet authored on an opaque solid #000000 matte (Arachnid/Kurokage
   *  families): must composite with 'screen' even when glow is off, or the
   *  black matte draws as a solid rectangle. Not a glow effect — correctness. */
  additive?: boolean;
}

function bossAtlasFrame(local: number, duration: number, first = 0, last = 15): number {
  if (duration <= 0) return last;
  const progress = clamp(local / duration, 0, 0.999999);
  return first + Math.floor(progress * (last - first + 1));
}

/** The supplied skill sheet a boss attack draws its VFX from, if it has one. */
function bossAtlasForKind(kind: BossAttackKind): EffectAtlasDefinition | undefined {
  return (SAMURAI_BOSS_ATLASES as Partial<Record<BossAttackKind, EffectAtlasDefinition>>)[kind]
    ?? (ASURA_BOSS_ATLASES as Partial<Record<BossAttackKind, EffectAtlasDefinition>>)[kind]
    ?? (DRAGON_ONI_BOSS_ATLASES as Partial<Record<BossAttackKind, EffectAtlasDefinition>>)[kind]
    ?? (DEMON_GOD_BOSS_ATLASES as Partial<Record<BossAttackKind, EffectAtlasDefinition>>)[kind]
    ?? (KITSUNE_BOSS_ATLASES as Partial<Record<BossAttackKind, EffectAtlasDefinition>>)[kind]
    ?? (ARACHNID_BOSS_ATLASES as Partial<Record<BossAttackKind, EffectAtlasDefinition>>)[kind]
    ?? (KUROKAGE_BOSS_ATLASES as Partial<Record<BossAttackKind, EffectAtlasDefinition>>)[kind];
}

function drawBossAtlasFrame(ctx: CanvasRenderingContext2D, assets: AssetLibrary, placement: BossAtlasPlacement): void {
  const atlas = bossAtlasForKind(placement.kind);
  if (!atlas) return;
  const image = usableImage(assets.get(atlas.asset), atlas.width, atlas.height);
  if (!image) {
    // Skill sheets are not in the stage decode set — self-heal the request so
    // the procedural fallback is replaced by the real sprite once it lands.
    requestAtlasArt(assets, atlas.asset);
    return;
  }
  const frameCount = atlas.columns * atlas.rows;
  const frame = Math.max(0, Math.min(frameCount - 1, Math.floor(placement.frame)));
  const sourceX = (frame % atlas.columns) * cellOf(image, atlas.columns);
  const sourceY = Math.floor(frame / atlas.columns) * cellOf(image, atlas.columns);
  // Black-matte sheets (additive placements) shrink on mobile like the
  // Kitsune sheets: a 920px screen-blended cataclysm matte is the single
  // biggest fill item in the Arachnid/Kurokage fights on Mali GPUs.
  const size = placement.size * (placement.additive ? mobileFxScale : 1);
  ctx.save();
  ctx.translate(snappedCoord(placement.x), snappedCoord(placement.y));
  ctx.scale(placement.facing ?? 1, 1);
  // Opaque black-matte sheets: 'screen' always (see BossAtlasPlacement.additive).
  // Deliberately NOT screenOp() — its glow-off source-over fallback would
  // paint the matte black as a rectangle around the effect.
  if (placement.additive) ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = clamp(placement.opacity, 0, 1);
  ctx.imageSmoothingEnabled = true;
  // Bicubic 'high' smoothing is noticeably more expensive on large atlas
  // draws (Stage 2's thousandArmCataclysm blits 940px), so battle draws use
  // 'medium' (and 'low' on glow-off/mobile) — imperceptible at speed.
  ctx.imageSmoothingQuality = richEffectsEnabled ? 'medium' : 'low';
  const destHeight = size * (placement.heightScale ?? 1);
  ctx.drawImage(
    image,
    sourceX,
    sourceY,
    cellOf(image, atlas.columns),
    cellOf(image, atlas.columns),
    -size / 2,
    -destHeight * (placement.anchor ?? 0.76),
    size,
    destHeight,
  );
  ctx.restore();
}

/** The supplied sheets are visual effects only; all damage and timing stay in simulation.ts. */
function drawBossAttackAtlasEffects(ctx: CanvasRenderingContext2D, state: GameState, assets: AssetLibrary): void {
  state.enemies.forEach((enemy) => {
    if (enemy.kind !== 'boss' || enemy.bossId !== 'samurai' || enemy.dead) return;
    const attack: BossAttackState | undefined = enemy.bossAttack;
    if (!attack) return;
    const active = attack.time - attack.windup;
    const ground = groundY(enemy.lane);

    if (attack.kind === 'kanaboCleave') {
      if (active < 0) return;
      drawBossAtlasFrame(ctx, assets, {
        kind: attack.kind,
        x: clamp(enemy.x + attack.facing * 72, 60, GAME_WIDTH -60),
        y: ground,
        size: 310,
        frame: bossAtlasFrame(active, attack.duration - attack.windup),
        opacity: 0.9,
        facing: attack.facing,
        anchor: 0.72,
      });
    } else if (attack.kind === 'corruptedCharge') {
      drawBossAtlasFrame(ctx, assets, {
        kind: attack.kind,
        x: enemy.x + attack.facing * 35,
        y: ground,
        size: 310,
        frame: active < 0 ? 0 : bossAtlasFrame(active, attack.duration - attack.windup),
        opacity: active < 0 ? 0.35 : 0.9,
        facing: attack.facing,
        anchor: 0.82,
      });
    } else if (attack.kind === 'shrineSlammer') {
      const impact = attack.windup + 0.55;
      if (attack.time < attack.windup) {
        drawBossAtlasFrame(ctx, assets, {
          kind: attack.kind,
          x: attack.targetX,
          y: groundY(attack.targetLane),
          size: 300,
          frame: 0,
          opacity: 0.25 + clamp(attack.time / attack.windup, 0, 1) * 0.35,
          anchor: 0.78,
        });
      } else if (attack.time < impact) {
        drawBossAtlasFrame(ctx, assets, {
          kind: attack.kind,
          x: attack.targetX,
          y: groundY(attack.targetLane),
          size: 310,
          frame: 1,
          opacity: 0.65,
          anchor: 0.78,
        });
      } else {
        drawBossAtlasFrame(ctx, assets, {
          kind: attack.kind,
          x: attack.targetX,
          y: groundY(attack.targetLane),
          size: 340,
          frame: bossAtlasFrame(attack.time - impact, attack.duration - impact, 2, 15),
          opacity: 0.9,
          anchor: 0.78,
        });
      }
    } else if (attack.kind === 'hellFlameGroundPound') {
      if (active < 0) {
        drawBossAtlasFrame(ctx, assets, {
          kind: attack.kind,
          x: enemy.x,
          y: ground,
          size: 230,
          frame: 0,
          opacity: 0.35,
          anchor: 0.78,
        });
      }
      state.bossHazards.forEach((hazard) => {
        if (hazard.kind !== 'firePillar') return;
        const local = hazard.time - hazard.delay;
        if (local < 0 || local >= hazard.duration) return;
        drawBossAtlasFrame(ctx, assets, {
          kind: attack.kind as SamuraiBossAttackKind,
          x: hazard.x,
          y: groundY(Math.max(0, hazard.lane)),
          size: 190,
          frame: bossAtlasFrame(local, hazard.duration),
          opacity: 0.88 * (1 - clamp(local / hazard.duration, 0, 1) * 0.25),
          anchor: 0.78,
        });
      });
    } else if (attack.kind === 'demonicCyclone') {
      drawBossAtlasFrame(ctx, assets, {
        kind: attack.kind,
        x: enemy.x,
        y: ground,
        size: 380,
        frame: active < 0 ? 0 : bossAtlasFrame(active, attack.duration - attack.windup),
        opacity: active < 0 ? 0.35 : 0.9,
        facing: attack.facing,
        anchor: 0.78,
      });
    } else if (attack.kind === 'cataclysmicShatter') {
      if (active < 0) {
        drawBossAtlasFrame(ctx, assets, {
          kind: attack.kind,
          x: GAME_WIDTH / 2,
          y: groundY(1),
          size: 340,
          frame: 0,
          opacity: 0.25 + clamp(attack.time / attack.windup, 0, 1) * 0.45,
          anchor: 0.78,
        });
      } else {
        drawBossAtlasFrame(ctx, assets, {
          kind: attack.kind,
          x: GAME_WIDTH / 2,
          y: groundY(1),
          size: 480,
          frame: bossAtlasFrame(active, attack.duration - attack.windup, 1, 15),
          opacity: 0.9,
          anchor: 0.78,
        });
      }
    }
  });
}

function drawFreeze(ctx: CanvasRenderingContext2D, state: GameState, enemy: EnemyStateData, size: number): void {
  if (enemy.freeze <= 0) return;
  const y = groundY(enemy.lane) - (enemy.bossAttack?.airHeight ?? 0);
  // Deterministic per-enemy seed so the crystal facets/rime stay stable while frozen.
  let seed = (enemy.id * 2654435761) >>> 0;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const thaw = clamp(enemy.freeze * 1.6, 0, 1);
  const alpha = thaw * 0.96;
  ctx.save();
  ctx.translate(snappedCoord(enemy.x), y);
  ctx.globalAlpha = alpha;

  // Snow-and-rime pile where the ice meets the ground.
  ctx.fillStyle = 'rgba(218,244,255,.4)';
  ctx.beginPath();
  ctx.ellipse(0, size * 0.015, size * 0.44, size * 0.075, 0, 0, Math.PI * 2);
  ctx.fill();

  // Main crystal block: jagged encasement with a deepening blue gradient.
  const block: Array<[number, number]> = [
    [-0.4, 0], [-0.46, -0.18], [-0.37, -0.34], [-0.44, -0.52], [-0.29, -0.67],
    [-0.34, -0.83], [-0.15, -0.92], [0.02, -1.0], [0.15, -0.9], [0.27, -0.97],
    [0.35, -0.8], [0.43, -0.66], [0.36, -0.5], [0.44, -0.35], [0.38, -0.17], [0.33, 0],
  ];
  const gradient = ctx.createLinearGradient(0, -size, 0, 0);
  gradient.addColorStop(0, 'rgba(205,243,255,.6)');
  gradient.addColorStop(0.45, 'rgba(118,205,255,.3)');
  gradient.addColorStop(1, 'rgba(52,126,224,.44)');
  ctx.beginPath();
  block.forEach(([px, py], index) => {
    if (index === 0) ctx.moveTo(px * size, py * size);
    else ctx.lineTo(px * size, py * size);
  });
  ctx.closePath();
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.strokeStyle = 'rgba(234,252,255,.95)';
  ctx.lineWidth = 2;
  ctx.shadowColor = '#8de7ff';
  ctx.shadowBlur = 12;
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Facets: alternating bright/deep shards so the block reads as real crystal.
  const facets = [
    [[-0.37, -0.34], [-0.15, -0.92], [0.02, -1.0], [-0.05, -0.5]],
    [[0.15, -0.9], [0.35, -0.8], [0.36, -0.5], [0.08, -0.55]],
    [[-0.29, -0.67], [-0.05, -0.5], [0.08, -0.55], [-0.1, -0.2], [-0.3, -0.25]],
    [[-0.4, 0], [-0.3, -0.25], [-0.1, -0.2], [-0.08, 0]],
    [[0.08, -0.55], [0.36, -0.5], [0.38, -0.17], [0.12, 0], [-0.08, 0], [-0.1, -0.2]],
  ];
  facets.forEach((facet, index) => {
    ctx.beginPath();
    facet.forEach(([px, py], facetIndex) => {
      if (facetIndex === 0) ctx.moveTo(px * size, py * size);
      else ctx.lineTo(px * size, py * size);
    });
    ctx.closePath();
    ctx.fillStyle = index % 2 === 0 ? 'rgba(255,255,255,.16)' : 'rgba(40,110,215,.18)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(220,248,255,.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
  });

  // Crystal shards growing out of the base around the victim.
  const shards: Array<Array<[number, number]>> = [
    [[-0.42, 0], [-0.52, -0.3], [-0.36, -0.1], [-0.34, 0]],
    [[-0.2, 0], [-0.24, -0.42], [-0.1, -0.12], [-0.08, 0]],
    [[0.06, 0], [0.1, -0.34], [0.2, -0.08], [0.18, 0]],
    [[0.3, 0], [0.44, -0.26], [0.42, -0.04], [0.38, 0]],
  ];
  shards.forEach((shard, index) => {
    const shardGradient = ctx.createLinearGradient(0, -size * 0.42, 0, 0);
    shardGradient.addColorStop(0, index % 2 === 0 ? 'rgba(210,246,255,.75)' : 'rgba(140,220,255,.65)');
    shardGradient.addColorStop(1, 'rgba(60,140,235,.5)');
    ctx.beginPath();
    shard.forEach(([px, py], shardIndex) => {
      if (shardIndex === 0) ctx.moveTo(px * size, py * size);
      else ctx.lineTo(px * size, py * size);
    });
    ctx.closePath();
    ctx.fillStyle = shardGradient;
    ctx.fill();
    ctx.strokeStyle = 'rgba(235,252,255,.8)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  });

  // Hairline cracks (more visible as the ice thaws).
  ctx.strokeStyle = `rgba(242,253,255,${0.35 + (1 - thaw) * 0.4})`;
  ctx.lineWidth = 1.2;
  for (let c = 0; c < 4; c += 1) {
    let cx = (rand() - 0.5) * size * 0.5;
    let cy = -size * (0.55 + rand() * 0.35);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let seg = 0; seg < 3; seg += 1) {
      cx += (rand() - 0.5) * size * 0.16;
      cy += size * (0.1 + rand() * 0.12);
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  // Frost rime speckles frozen across the surface.
  for (let i = 0; i < 26; i += 1) {
    const sx = (rand() - 0.5) * size * 0.68;
    const sy = -rand() * size * 0.95;
    const sr = size * (0.008 + rand() * 0.014);
    ctx.fillStyle = `rgba(255,255,255,${0.25 + rand() * 0.35})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pulsing glints.
  for (let g = 0; g < 3; g += 1) {
    const gx = (rand() - 0.5) * size * 0.55;
    const gy = -size * (0.25 + rand() * 0.6);
    const gs = size * (0.035 + rand() * 0.03);
    const pulse = 0.55 + 0.45 * Math.sin(state.elapsed * 5 + g * 2.1 + enemy.id);
    ctx.fillStyle = `rgba(255,255,255,${Math.max(0, pulse) * 0.9})`;
    ctx.beginPath();
    ctx.moveTo(gx, gy - gs);
    ctx.lineTo(gx + gs * 0.28, gy - gs * 0.28);
    ctx.lineTo(gx + gs, gy);
    ctx.lineTo(gx + gs * 0.28, gy + gs * 0.28);
    ctx.lineTo(gx, gy + gs);
    ctx.lineTo(gx - gs * 0.28, gy + gs * 0.28);
    ctx.lineTo(gx - gs, gy);
    ctx.lineTo(gx - gs * 0.28, gy - gs * 0.28);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export type HeroStateSlot = 'air' | 'knock' | 'lowHp' | 'death';

/**
 * Visual-only body scale for a hero's in-battle sprite. `CharacterConfig.
 * renderScale` defaults to 1 (the shipped atlas size); Theo sets 0.85 so his
 * silhouette reads as the 14-year-old he is. Nothing here touches the atlas
 * files, the hurtbox, the melee reach, or any VFX/pet scale.
 */
export function heroBodyScale(character: Pick<CharacterConfig, 'renderScale'>): number {
  const scale = character.renderScale ?? 1;
  return Number.isFinite(scale) && scale > 0 ? scale : 1;
}

/**
 * The drawn body box for a hero standing at (feetX, feetY). The bottom edge
 * stays on `feetY` whatever `renderScale` says, so a scaled hero neither
 * floats above the stone path nor sinks into it — only the top edge moves.
 */
export function heroBodyBox(
  character: Pick<CharacterConfig, 'renderScale'>,
  feetX: number,
  feetY: number,
): { left: number; right: number; top: number; bottom: number; size: number } {
  const size = HERO_RENDER_SIZE * heroBodyScale(character);
  return { left: feetX - size / 2, right: feetX + size / 2, top: feetY - size, bottom: feetY, size };
}

/**
 * How much lower the drawn head sits than the 148px reference, in px. Overlays
 * that sit a fixed distance above the hero's head (the Dojo clone-mark pip
 * rows) shift down by this much so they keep the same gap above a scaled
 * hero's head instead of drifting up into empty air. Zero for every hero
 * without a `renderScale`. Feet-anchored heroes (Theo) lose the full height;
 * Lumi scales about her hovering centre, so only half the shrink comes off
 * the top and her head drops by half as much.
 */
export function heroHeadLift(character: Pick<CharacterConfig, 'renderScale' | 'id'>): number {
  const lift = HERO_RENDER_SIZE * (1 - heroBodyScale(character));
  return character.id === 'lumi' ? lift / 2 : lift;
}

/* ------------------------------------------------------------------ *
 * Yuki's Frostbite passive mark (YUKI_FROSTBITE_MARK_ATLAS).
 *
 * The sheet is a readout, not a mechanic: Chill stacks 1–4 each loop a
 * two-frame pair (120 ms then 130 ms), a frozen demon locks onto the four
 * Freeze-lock frames (90 ms each), and a shatter plays the four-frame Ice
 * Shatter burst once (90/110/120/140 ms) before the mark clears. Both
 * mappers are pure so the timing contract is testable without a canvas.
 * ------------------------------------------------------------------ */

/** Mark frame for a demon's current Chill state, or null when there is no mark. */
export function frostbiteMarkFrame(stacks: number, frozen: boolean, elapsedMs: number, animate = true): number | null {
  const t = ((elapsedMs % 60000) + 60000) % 60000;
  if (frozen) {
    const loop = YUKI_FROSTBITE_MARK.freezeLoop;
    return loop[Math.floor(t / YUKI_FROSTBITE_MARK.freezeHoldMs) % loop.length];
  }
  const capped = Math.max(0, Math.min(YUKI_FROSTBITE_MARK.chillLoop.length, Math.floor(stacks)));
  if (capped === 0) return null;
  const pair = YUKI_FROSTBITE_MARK.chillLoop[capped - 1];
  // Held marks (1–2 stacks, see MARK_TONE.breatheMaxStacks) sit on the first
  // frame of the pair; only the top tiers and the Freeze lock loop animate.
  if (!animate) return pair[0];
  const [firstMs, secondMs] = YUKI_FROSTBITE_MARK.chillHoldMs;
  return t % (firstMs + secondMs) < firstMs ? pair[0] : pair[1];
}

/** One-shot Ice Shatter burst frame for a burst that started `ageMs` ago, or null once it has faded. */
export function frostbiteShatterFrame(ageMs: number): number | null {
  const holds = YUKI_FROSTBITE_MARK.shatterHoldMs;
  let elapsed = 0;
  for (let i = 0; i < holds.length; i += 1) {
    elapsed += holds[i];
    if (ageMs < elapsed) return YUKI_FROSTBITE_MARK.shatterBurst[i];
  }
  return null;
}

/**
 * Body width a passive mark is sized against: a lord's hurtbox where the game
 * has one, otherwise the demon's drawn body. Stack marks are a fraction of
 * this (`MARK_TONE.stackScale`) so they sit on the target instead of over it.
 */
function markBodyWidth(enemy: EnemyStateData): number {
  const half = enemyHurtboxHalfWidth(enemy);
  return half > 0 ? half * 2 : enemyRenderSize(enemy) * (enemy.renderScale ?? 1);
}

/**
 * Source rect for one frame of a 4×4 effect sheet — the single slicing rule
 * every mark/VFX sheet shares: `col = frame % 4`, `row = Math.floor(frame / 4)`.
 * The cell is derived from the image, so a 2048² sheet (512px cells) and its
 * 1024² phone sibling (256px cells) slice identically through one draw path.
 */
export function atlasCellRect(
  image: LoadedImage,
  frame: number,
  columns = 4,
): { sx: number; sy: number; cell: number } {
  const cell = cellOf(image, columns);
  return {
    sx: (frame % columns) * cell,
    sy: Math.floor(frame / columns) * cell,
    cell,
  };
}

/** Frostbite mark sheet slicing (see `atlasCellRect`). */
export function frostbiteMarkCell(
  image: LoadedImage,
  frame: number,
): { sx: number; sy: number; cell: number } {
  return atlasCellRect(image, frame, YUKI_FROSTBITE_MARK_ATLAS.columns);
}

/* ------------------------------------------------------------------ *
 * Ren's Ignite passive mark (REN_IGNITE_MARK_ATLAS).
 *
 * Row 1–2 loop the brand by stack count (1 → four frames, 2 and 3 → a
 * two-frame pair), row 3 is the one-shot Finisher Lock that chains into
 * row 4's Inferno Pop when a dragon-fire finisher lands on a maxed brand.
 * Both mappers are pure so the timing contract is testable without a canvas.
 * ------------------------------------------------------------------ */

/** Brand frame for a demon's current Ignite stacks, or null when it is not burning. */
export function igniteMarkFrame(stacks: number, elapsedMs: number, animate = true): number | null {
  const tiers = REN_IGNITE_MARK.igniteLoop;
  const capped = Math.max(0, Math.min(tiers.length, Math.floor(stacks)));
  if (capped === 0) return null;
  const tier = tiers[capped - 1];
  // Held marks (1–2 stacks, see MARK_TONE.breatheMaxStacks) sit on the first
  // frame of the tier; the max tier animates.
  if (!animate) return tier.frames[0];
  const total = tier.holdMs.reduce((sum, ms) => sum + ms, 0);
  let t = ((elapsedMs % total) + total) % total;
  for (let i = 0; i < tier.frames.length; i += 1) {
    if (t < tier.holdMs[i]) return tier.frames[i];
    t -= tier.holdMs[i];
  }
  return tier.frames[tier.frames.length - 1];
}

/**
 * One-shot finisher frame for an Ignite detonation that happened `ageMs` ago:
 * the Finisher Lock row first (only for a max-stack brand), chained into the
 * Inferno Pop row, then null once the smoke has faded.
 */
export function igniteFinisherFrame(ageMs: number, lock: boolean): { frame: number; phase: 'lock' | 'pop' } | null {
  const { finisherLock, infernoPop, finisherLockMs } = REN_IGNITE_MARK;
  let t = ageMs;
  if (lock) {
    if (t < finisherLockMs) {
      let elapsed = 0;
      for (let i = 0; i < finisherLock.frames.length; i += 1) {
        elapsed += finisherLock.holdMs[i];
        if (t < elapsed) return { frame: finisherLock.frames[i], phase: 'lock' };
      }
    }
    t -= finisherLockMs;
  }
  if (t >= 0 && t < REN_IGNITE_MARK.infernoPopMs) {
    let elapsed = 0;
    for (let i = 0; i < infernoPop.frames.length; i += 1) {
      elapsed += infernoPop.holdMs[i];
      if (t < elapsed) return { frame: infernoPop.frames[i], phase: 'pop' };
    }
  }
  return null;
}

/**
 * Signature poses that outrank every state-sheet row. Adding a state sheet to a
 * hero must never quietly delete the tell for one of their abilities, so any
 * hero-specific pose lives here rather than in `pickHeroState`.
 */
export function heroPoseOverride(state: GameState): boolean {
  // Theo braces behind crossed Spirit-Fists while Seismic Counter's window is
  // open — that brace IS the ability's tell.
  return state.char === 'theo' && state.player.guardTimer > 0 && !state.player.attack;
}

/** Death hold: how long the death row plays before the results screen covers
 *  the canvas. Kept in sync with `DEATH_ANIM_MS` in config. */
const DEATH_FRAME_SECONDS = 0.25;

/**
 * Picks a frame from the optional state sheet instead of the base atlas. Pure,
 * so the whole state machine is testable without a canvas.
 *
 * Row meanings are the artist's own: 0 jump · 1 knockback · 2 low HP / critical
 * idle · 3 death. Priority: death → attack (never interrupt a swing: its
 * telegraph is gameplay information) → knockback → jump → critical idle.
 */
export function pickHeroState(
  player: {
    hp: number;
    maxHp: number;
    /** Time left on the hurt pose (real damage only). */
    hurtT: number;
    jump: number;
    jumpVy: number;
    /** Lane-swap hop progress 0..1 while gliding lanes (see drawPlayer). */
    laneHop?: number;
    attacking: boolean;
    moving: boolean;
    over: boolean;
    victory?: boolean;
    elapsed: number;
  },
  overT = 0,
): { slot: HeroStateSlot; frame: number } | null {
  if (player.over) {
    // A cleared stage ends on the victory beat, not a corpse.
    if (player.victory) return null;
    return { slot: 'death', frame: Math.max(0, Math.min(3, Math.floor(overT / DEATH_FRAME_SECONDS))) };
  }
  if (player.attacking) return null;
  // Row 1 runs on `hurtT`, which only real damage sets. Reading `inv` here made
  // her flinch whenever the sim granted i-frames for another reason — a boss
  // arriving, a boss dying, a dash, an ultimate.
  if (player.hurtT > 0) {
    const progress = 1 - player.hurtT / HURT_POSE_SECONDS;
    // +1e-3 absorbs float error at the frame boundaries.
    return { slot: 'knock', frame: Math.max(0, Math.min(3, Math.floor(progress * 4 + 1e-3))) };
  }
  // Jump row plays as an arc: push-off → rise → apex → fall.
  if (player.jump > 18) {
    const frame = player.jumpVy > 180 ? 0 : player.jumpVy > 40 ? 1 : player.jumpVy > -40 ? 2 : 3;
    return { slot: 'air', frame };
  }
  // Lane-swap hop (progress 0..1): borrows the same jump row so moving
  // up/down a lane reads as a little hop instead of an instant snap.
  // Gameplay already switched lanes; only the sprite glides (laneY).
  if (player.laneHop !== undefined && player.laneHop > 0 && player.laneHop < 1) {
    return { slot: 'air', frame: Math.min(3, Math.floor(player.laneHop * 4)) };
  }
  // Critical idle replaces the idle bob only while she is standing still; a
  // moving hero still runs on the base row.
  if (!player.moving && player.maxHp > 0 && player.hp / player.maxHp < 0.3) {
    return { slot: 'lowHp', frame: 1 + (Math.floor(player.elapsed * 1.2) % 2) };
  }
  return null;
}

/** Jorux basic poses on the skill-pose sheet, by combo tier: rising uppercut
 *  (0,0) -> roundhouse kick (0,2) -> Dragon-Fang palm thrust (0,1); heavy is
 *  the triple-dragon punch (1,2). Specific cells, not a row animation. */
export function joruxBasicPose(
  attack: { kind: string; combo: number } | undefined,
): { row: number; col: number } | undefined {
  if (!attack) return undefined;
  if (attack.kind === 'heavy') return { row: 1, col: 2 };
  if (attack.kind !== 'light') return undefined;
  if (attack.combo >= 3) return { row: 0, col: 1 };
  if (attack.combo === 2) return { row: 0, col: 2 };
  return { row: 0, col: 0 };
}

/** Jorux skill-pose sheet rows by cast kind (see JORUX_SKILLS_ATLAS). */
const JORUX_SKILL_CAST_ROWS: Partial<Record<string, number>> = {
  sigilSpread: 0,
  rubyLance: 1,
  crimsonSwap: 2,
  ultimate: 3,
};

/** Sky Dragon Descent sequence arc: feet point (x, groundY-call) per cast-relative time.
 *  Rise start->apex (35% toward target, -170px) over 0.4-0.5s (smoothstep),
 *  then plunge apex->target over 0.5-0.76s with ease-in cubic (t^3). */
function joruxUltArcPoint(seq: NonNullable<GameState['joruxUltSeq']>, t: number): { x: number; y: number } {
  const ground = groundY(seq.lane);
  const apexX = seq.startX + (seq.targetX - seq.startX) * 0.35;
  if (t < 0.4) return { x: seq.startX, y: ground };
  if (t < 0.5) {
    const p = (t - 0.4) / 0.1;
    const e = p * p * (3 - 2 * p);
    return { x: seq.startX + (apexX - seq.startX) * e, y: ground - 170 * e };
  }
  if (t < 0.76) {
    const p = (t - 0.5) / 0.26;
    const e = p * p * p;
    return { x: apexX + (seq.targetX - apexX) * e, y: ground - 170 + 170 * e };
  }
  return { x: seq.targetX, y: ground };
}

/** Hero pose cell for the ult sequence: summon (3,0) -> dive (1,1) -> slam (0,3). */
export function joruxUltPose(seq: NonNullable<GameState['joruxUltSeq']>, t: number): { row: number; col: number; x: number; y: number } {
  const pos = joruxUltArcPoint(seq, t);
  if (t < 0.4) return { row: 3, col: 0, ...pos };
  if (t < 0.76) return { row: 1, col: 1, ...pos };
  return { row: 0, col: 3, ...pos };
}

/** Yuki's v3 sheet carries dedicated cast rows beyond the shared
 *  attack/special rows: Glacial Spire stabs play row 4, Blizzard Tempest
 *  spins row 5. Basics and Frost Crescent use the attack row (2);
 *  Glacial Nova uses the special row (3). */
/** Yuki's new 4x4 character skill-pose sheet (`yuki-skill-poses-atlas.webp`).
 *  Row 0 = Frost Crescent (Skill 1), Row 1 = Glacial Spire (Skill 2),
 *  Row 2 = Blizzard Tempest (Skill 3), Row 3 = Glacial Nova orb summon (Ult). */
const YUKI_NEW_SKILL_POSE_ROWS: Partial<Record<string, number>> = {
  frostCrescent: 0,
  glacialSpire: 1,
  blizzardTempest: 2,
  ultimate: 3,
};

/** Legacy fallback rows on `yuki-frostblade-spritesheet-v3.webp`. */
const YUKI_SKILL_POSE_ROWS: Partial<Record<string, number>> = {
  glacialSpire: 4,
  blizzardTempest: 5,
};

/** Yuki's special-row (Glacial Nova) frames are authored with her body much
 *  smaller inside the cell than the idle row (the swirl/ice effects around
 *  her take the space), so at 1:1 she visibly shrinks when the ult starts.
 *  Draw her ult sprite scaled up about the ground anchor to match idle body
 *  height (measured: bodies ~48–61% of cell height vs idle's ~79%). */
export const YUKI_ULT_SPRITE_SCALE = 1.35;

function drawPlayer(ctx: CanvasRenderingContext2D, state: GameState, assets: AssetLibrary, overT = 0): void {
  const player = state.player;
  const character = CHARACTERS[state.char];
  const atlas = ATLASES[state.char];
  // Ethereal Flight: Lumi hovers a little above the lane line even while grounded.
  // A boss hit pushes that hover out from under her, so the knockback row reads
  // as her being knocked down rather than a pose swapped on a floating sprite.
  const knockDip = state.char === 'lumi'
    ? Math.min(1, Math.max(0, (player.knockTimer ?? 0) / PLAYER_KNOCKBACK.duration))
    : 0;
  const hover = state.char === 'lumi' ? (12 + Math.sin(state.elapsed * 3.2) * 3) * (1 - knockDip) : 0;
  const laneY = player.laneY ?? player.lane;
  const hopProgress = (player.laneHop ?? 0) > 0
    ? Math.min(1, Math.max(0, 1 - (player.laneHop ?? 0) / LANE_HOP_DURATION))
    : 0;
  const hopArc = (player.laneHop ?? 0) > 0 ? Math.sin(hopProgress * Math.PI) * LANE_HOP_HEIGHT : 0;
  const y = groundY(laneY) - player.jump - hopArc - hover;
  // Keep the hero close to regular demon height despite different atlas padding.
  const size = HERO_RENDER_SIZE;
  // Visual-only body scale (Theo & Lumi 0.85). Applied to the hero BODY blits
  // only, about the feet anchor at (player.x, y), so Theo's silhouette reads
  // younger while his feet stay on the lane line. Lumi flies, so her scale is
  // applied about her hovering centre instead (`hoverCenterLift` shifts the
  // anchor up by half the shrink — centre fixed, feet rising into the hover).
  // Shield/brace VFX, Earth Marks and Pebble are drawn elsewhere and keep 1.0.
  const bodyScale = heroBodyScale(character);
  const hoverCenterLift = state.char === 'lumi' ? (size * (bodyScale - 1)) / 2 : 0;
  // Yuki's Hexagonal Ice Barrier: a faceted ward drawn behind the sprite
  // while the Tempest barrier pool stands.
  if ((player.frostBarrier ?? 0) > 0) {
    const wardPulse = 0.75 + Math.sin(state.elapsed * 5) * 0.12;
    ctx.save();
    ctx.translate(snappedCoord(player.x), y - size * 0.42);
    ctx.globalAlpha = 0.5 * wardPulse;
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 3;
    ctx.fillStyle = 'rgba(56,189,248,0.10)';
    ctx.beginPath();
    for (let side = 0; side < 6; side += 1) {
      const a = (side * Math.PI) / 3 + Math.PI / 6;
      const px = Math.cos(a) * size * 0.58;
      const py = Math.sin(a) * size * 0.58;
      if (side === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  // Crispness: the hero is the one sprite the player always looks at, and a
  // single high-quality-filtered blit per frame is negligible next to the
  // boss sheets — so the hero branches below use the Hero Sprite Quality
  // dial ('crisp'/'balanced' = high-quality filter even with glow off on
  // Low; 'performance' = cheap filter). Enemies/FX keep the 'low' filter
  // where dozens of blits make it matter. This does not raise the
  // backing-store resolution (the governor owns that); it stops the atlas
  // downscale itself from being the soft step.

  ctx.save();
  if (state.char === 'ren' || state.char === 'zeko') {
    // Ren and Zeko are grounded melee hunters: a wider, softer contact shadow
    // plus faint bounce light under their boots seats the sprite in the lane
    // instead of letting it read as a flat sticker pasted over the background
    // (warm ember for Ren, cool electric for Zeko). Both are drawn as scaled
    // radial gradients so they fade to fully transparent at their edges — an
    // ellipse-clipped gradient/solid fill leaves a hard "puddle" outline. The
    // shadow shrinks and fades as they jump, like the generic one below.
    const ground = groundY(laneY);
    const shadowScale = Math.max(0.45, 1 - player.jump / 240);
    const radiusX = 64 * shadowScale;
    const radiusY = 12 * shadowScale;
    const bounceRgb = state.char === 'ren' ? '255,154,61' : '89,215,232';
    const bounceAlpha = (state.char === 'ren' ? 0.16 : 0.1) * shadowScale;
    ctx.save();
    ctx.translate(snappedCoord(player.x), ground + 2);
    ctx.scale(1, radiusY / radiusX);
    const shadow = ctx.createRadialGradient(0, 0, 4, 0, 0, radiusX);
    shadow.addColorStop(0, `rgba(0,0,0,${0.64 * shadowScale})`);
    shadow.addColorStop(0.55, `rgba(0,0,0,${0.38 * shadowScale})`);
    shadow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shadow;
    ctx.beginPath();
    ctx.arc(0, 0, radiusX, 0, Math.PI * 2);
    ctx.fill();
    const bounce = ctx.createRadialGradient(0, 0, 2, 0, 0, radiusX * 0.7);
    bounce.addColorStop(0, `rgba(${bounceRgb},${bounceAlpha})`);
    bounce.addColorStop(1, `rgba(${bounceRgb},0)`);
    ctx.fillStyle = bounce;
    ctx.beginPath();
    ctx.arc(0, 0, radiusX * 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    const ground = groundY(laneY);
    const shadowScale = Math.max(0.42, 1 - (player.jump + hopArc) / 240);
    const radiusX = Math.max(22, 54 * shadowScale);
    const radiusY = 11 * shadowScale;
    ctx.save();
    ctx.translate(snappedCoord(player.x), ground + 3);
    ctx.scale(1, radiusY / radiusX);
    const shadow = ctx.createRadialGradient(0, 0, 3, 0, 0, radiusX);
    shadow.addColorStop(0, `rgba(0,0,0,${0.58 * shadowScale})`);
    shadow.addColorStop(0.55, `rgba(0,0,0,${0.34 * shadowScale})`);
    shadow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shadow;
    ctx.beginPath();
    ctx.arc(0, 0, radiusX, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Zeko's Momentum aura: the in-world indicator for his speed/tempo buff.
  // Halo radius and arc/spark density grow with stacks (1-6), arcs swing
  // gold at the cap, and the whole aura flickers in the last 0.6s before
  // decay — no HUD reading required mid-fight. Basics and skill hits both
  // feed it; it follows him airborne via the same anchored y.
  if (state.char === 'zeko' && player.momentum > 0) {
    const stacks = Math.min(6, player.momentum);
    const intensity = stacks / 6;
    const expiring = player.momentumTimer <= 0.6;
    const flicker = expiring ? 0.55 + 0.45 * Math.sin(state.elapsed * 36) : 1;
    const cx = player.x;
    const cy = y - size * 0.42;
    const radius = size * (0.34 + 0.16 * intensity);
    ctx.save();
    const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius * 1.5);
    halo.addColorStop(0, `rgba(103, 232, 249, ${(0.1 + 0.22 * intensity) * flicker})`);
    halo.addColorStop(0.55, `rgba(103, 232, 249, ${(0.05 + 0.1 * intensity) * flicker})`);
    halo.addColorStop(1, 'rgba(103, 232, 249, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.5, 0, Math.PI * 2);
    ctx.fill();
    // Crackling arcs radiating from his torso: 1 + floor((stacks-1)/2) of them.
    ctx.globalAlpha = (0.45 + 0.45 * intensity) * flicker;
    ctx.strokeStyle = stacks >= 6 ? '#fde68a' : '#a5f3fc';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.shadowColor = stacks >= 6 ? '#f6d58a' : '#67e8f9';
    ctx.shadowBlur = 10;
    const arcCount = 1 + Math.floor((stacks - 1) / 2);
    for (let arcIndex = 0; arcIndex < arcCount; arcIndex += 1) {
      const baseAngle = state.elapsed * (1.4 + intensity * 1.6) + (arcIndex * Math.PI * 2) / arcCount;
      const length = radius * (0.95 + 0.18 * Math.sin(state.elapsed * 9 + arcIndex * 2.4));
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let seg = 1; seg <= 4; seg += 1) {
        const t = seg / 4;
        const jitter = Math.sin(state.elapsed * 17 + arcIndex * 6.1 + seg * 2.7) * 10 * t;
        ctx.lineTo(
          cx + Math.cos(baseAngle) * length * t - Math.sin(baseAngle) * jitter,
          cy + Math.sin(baseAngle) * length * t * 0.78 + Math.cos(baseAngle) * jitter * 0.4,
        );
      }
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    // Orbiting sparks: two per stack, circling faster as momentum builds. These
    // ARE the guard - each one is a shot he can eat - so they are drawn big,
    // bright and with a comet trail. At 1-2 stacks they used to be 1.6px dots
    // that vanished against the arena; they now read at any stack count.
    // Orbiting sparks: two per stack, circling faster as momentum builds.
    // Deliberately plain - small dots on no visible track. Bigger orbs, comet
    // trails and a drawn orbit all added clutter without adding information: the
    // stack count is already readable from how many dots there are and how fast
    // they move. The one loud moment is the guard flash, which only appears when
    // a shot is actually eaten.
    ctx.globalAlpha = (0.35 + 0.5 * intensity) * flicker;
    ctx.fillStyle = stacks >= 6 ? '#fde68a' : '#67e8f9';
    const sparkCount = stacks * 2;
    for (let spark = 0; spark < sparkCount; spark += 1) {
      const angle = state.elapsed * (2.2 + intensity * 1.8) + spark * 2.399963;
      ctx.beginPath();
      ctx.arc(
        cx + Math.cos(angle) * radius * 1.12,
        cy + Math.sin(angle) * radius * 0.82,
        1.6 + 1.4 * intensity,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.restore();
  }

  // Spark guard flash: a projectile just died on the orbit. Drawn as a hard ring
  // plus a body glow so the block is visible while the screen is full of demons.
  if (state.char === 'zeko' && (player.guardFlash ?? 0) > 0) {
    const t = 1 - (player.guardFlash ?? 0) / 0.26;
    const cy = y - size * 0.42;
    ctx.save();
    ctx.globalAlpha = 0.85 * (1 - t);
    ctx.strokeStyle = '#e0fbff';
    ctx.shadowColor = '#67e8f9';
    ctx.shadowBlur = 22;
    ctx.lineWidth = 4 * (1 - t) + 1;
    ctx.beginPath();
    ctx.ellipse(player.x, cy, size * (0.3 + 0.34 * t), size * (0.24 + 0.3 * t), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.5 * (1 - t);
    ctx.fillStyle = '#e0fbff';
    ctx.beginPath();
    ctx.ellipse(player.x, cy, size * (0.2 + 0.2 * t), size * (0.16 + 0.18 * t), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Stormbell Spin: the bolts go into the DEMONS, not the floor. He is already
  // off the ground for the cast, so the storm reads as lightning pouring out of
  // him onto the bodies he is spinning over - no ground ring, no floor frame.
  // Targets come from the same rule the damage uses: his lane, within 165px.
  const spinCast = state.char === 'zeko'
    ? state.effects.find((effect) => effect.kind === 'stormbellSpin' && !effect.hostile)
    : undefined;
  const spinProgress = spinCast ? Math.min(1, spinCast.time / spinCast.duration) : 0;
  if (spinCast) {
    const STORM_REACH = 165;
    const sourceX = player.x;
    const sourceY = y - size * 0.42;
    const marks = state.enemies
      .filter((enemy) => !enemy.dead
        && Math.abs(enemy.lane - player.lane) <= 0.5
        && Math.abs(enemy.x - player.x) <= STORM_REACH)
      .sort((a, b) => Math.abs(a.x - player.x) - Math.abs(b.x - player.x))
      .slice(0, 4);
    ctx.save();
    ctx.lineCap = 'round';
    // Charge-up glow in his hands: the storm is still gathering, so it foreshadows
    // the strike instead of drawing a shape on the ground.
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(spinProgress * Math.PI);
    ctx.fillStyle = '#fde68a';
    ctx.shadowColor = '#f6d58a';
    ctx.shadowBlur = 20;
    ctx.beginPath();
    ctx.arc(sourceX, sourceY, 7 + 9 * spinProgress, 0, Math.PI * 2);
    ctx.fill();
    // The damage ticks every 0.22s; the bolt brightens on that beat so each hit
    // on a demon is something you see land, not a constant hum.
    const beatFlash = Math.min(1, Math.max(0, (spinCast.pulse - 0.15) / 0.07));
    const strike = (targetX: number, targetY: number, index: number, heavy: boolean) => {
      const flicker = 0.6 + 0.4 * Math.sin(state.elapsed * 52 + index * 2.1);
      ctx.strokeStyle = heavy ? '#fff8dc' : index % 2 ? '#a5f3fc' : '#f6d58a';
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = heavy ? 20 : 12;
      ctx.globalAlpha = 0.55 + 0.45 * flicker;
      ctx.lineWidth = (heavy ? 3.6 : 2.4) + flicker * 1.6;
      ctx.beginPath();
      ctx.moveTo(sourceX, sourceY);
      for (let seg = 1; seg <= 4; seg += 1) {
        const t = seg / 4;
        const jitter = Math.sin(state.elapsed * 44 + index * 3.3 + seg * 2.2) * (heavy ? 13 : 9) * t;
        ctx.lineTo(
          sourceX + (targetX - sourceX) * t + (seg < 4 ? jitter : 0),
          sourceY + (targetY - sourceY) * t + (seg < 4 ? jitter * 0.4 : 0),
        );
      }
      ctx.stroke();
      if (!heavy) return;
      // Where it lands: a bright hit on the body, four short spokes off it.
      ctx.globalAlpha = (0.5 + 0.5 * flicker) * (0.45 + 0.55 * beatFlash);
      ctx.fillStyle = '#fffbe8';
      ctx.beginPath();
      ctx.arc(targetX, targetY, (9 + 4 * flicker) * (0.7 + 0.5 * beatFlash), 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      for (let spoke = 0; spoke < 4; spoke += 1) {
        const angle = (spoke / 4) * Math.PI * 2 + state.elapsed * 6;
        ctx.beginPath();
        ctx.moveTo(targetX + Math.cos(angle) * 10, targetY + Math.sin(angle) * 10);
        ctx.lineTo(targetX + Math.cos(angle) * (20 + 8 * flicker), targetY + Math.sin(angle) * (20 + 8 * flicker));
        ctx.stroke();
      }
    };
    marks.forEach((enemy, index) => {
      // body height, not the floor: head/torso of whatever he is spinning over
      strike(enemy.x, groundY(enemy.lane) - 62, index, true);
    });
    if (marks.length === 0) {
      // Nothing in reach: the storm still crackles around him while it waits.
      for (let i = 0; i < 3; i += 1) {
        const sweep = state.elapsed * 7 + (i * Math.PI * 2) / 3;
        strike(
          sourceX + Math.cos(sweep) * 46,
          sourceY + 26 + Math.sin(sweep) * 18,
          i,
          false,
        );
      }
    }
    ctx.restore();
  }

  let row = atlas.rowMap.idle;
  let frame = Math.floor(state.elapsed * 3) % atlas.columns;
  if (player.attack) {
    const special = player.attack.kind === 'ultimate'
      || (state.char === 'zeko' && player.attack.kind !== 'light' && player.attack.kind !== 'heavy');
    const yukiSkillRow = state.char === 'yuki' ? YUKI_SKILL_POSE_ROWS[player.attack.kind] : undefined;
    row = yukiSkillRow ?? (special ? atlas.rowMap.special : atlas.rowMap.attack);
    frame = Math.min(3, Math.floor((player.attack.time / player.attack.duration) * atlas.columns));
  } else if (player.moving) {
    row = atlas.rowMap.run;
    frame = Math.floor(state.elapsed * 10) % atlas.columns;
  }
  // Theo braces behind crossed Spirit-Fists while Seismic Counter's window runs.
  if (state.char === 'theo' && player.guardTimer > 0 && !player.attack) {
    row = atlas.rowMap.idle;
    frame = 1;
  }

  const stateMeta = STATE_ATLASES[state.char];
  // Gwyn & Asta put Celebrate (not Jump) in Row 0 of their state sheet;
  // their real Jump & Air cycle lives in Row 2 of their base action atlas.
  const useActionJumpRow = (state.char === 'gwyn' || state.char === 'asta')
    && !player.attack
    && (player.hurtT ?? 0) <= 0
    && !state.over
    && (player.jump > 0 || (player.laneHop ?? 0) > 0);
  if (useActionJumpRow) {
    row = 2;
    frame = player.jumpVy > 220 ? 0 : player.jumpVy > 40 ? 1 : player.jumpVy > -120 ? 2 : 3;
  }
  const statePick = stateMeta && !heroPoseOverride(state) && !useActionJumpRow
    ? pickHeroState(
        {
          hp: player.hp,
          maxHp: player.maxHp,
          hurtT: player.hurtT ?? 0,
          jump: player.jump,
          jumpVy: player.jumpVy,
          laneHop: (player.laneHop ?? 0) > 0 ? hopProgress : undefined,
          attacking: Boolean(player.attack),
          moving: player.moving,
          over: state.over,
          victory: state.victory,
          elapsed: state.elapsed,
        },
        overT,
      )
    : null;
  // Hero Sprite Quality dial (separate from scene preset/governor):
  // 'crisp' prefers the full-resolution hero/state sheets even on phones
  // (registered as `<asset>-full`; self-heals in via requestAtlasArt and
  // the mobile variant draws until the full sheet lands). 'balanced' and
  // 'performance' use the device-default variant. Smoothing: 'performance'
  // is the only mode allowed the cheap 'low' filter; crisp/balanced always
  // get the high-quality downscale.
  const heroSmoothing = heroSpriteQuality === 'performance' ? 'low' : 'high';
  const heroFullState = heroSpriteQuality === 'crisp' && statePick && stateMeta
    ? usableImage(assets.get(`${stateMeta.asset}-full`), stateMeta.width, stateMeta.height)
    : undefined;
  if (heroSpriteQuality === 'crisp' && statePick && stateMeta && !heroFullState) {
    requestAtlasArt(assets, `${stateMeta.asset}-full`);
  }
  const stateImage = heroFullState ?? (statePick && stateMeta
    ? usableImage(assets.get(stateMeta.asset), stateMeta.width, stateMeta.height)
    : undefined);

  const heroFullImage = heroSpriteQuality === 'crisp'
    ? usableImage(assets.get(`${character.asset}-full`), atlas.width, atlas.height)
    : undefined;
  if (heroSpriteQuality === 'crisp' && !heroFullImage) {
    requestAtlasArt(assets, `${character.asset}-full`);
  }
  const image = heroFullImage ?? usableImage(assets.get(character.asset), atlas.width, atlas.height);
  // Jorux casts his skills out of the dedicated skill-pose sheet (same cell
  // size, baseline and progress→frame mapping as the base attack rows).
  // Basic light/heavy keep the main sheet; until the pose sheet lands, a
  // cast falls through to the main attack/special rows below.
  const joruxCastRow = state.char === 'jorux' && player.attack
    ? JORUX_SKILL_CAST_ROWS[player.attack.kind]
    : undefined;
  const joruxBasicPoseCell = state.char === 'jorux' && player.attack ? joruxBasicPose(player.attack) : undefined;
  const joruxSkillsImage = state.char === 'jorux' && player.attack
    ? usableImage(assets.get(JORUX_SKILLS_ATLAS.asset), JORUX_SKILLS_ATLAS.width, JORUX_SKILLS_ATLAS.height)
    : undefined;
  if ((joruxCastRow !== undefined || joruxBasicPoseCell) && !joruxSkillsImage) requestAtlasArt(assets, JORUX_SKILLS_ATLAS.asset);
  const joruxCastImage = joruxCastRow !== undefined ? joruxSkillsImage : undefined;
  // Sky Dragon Descent: synced hero poses/arc from the sequence snapshot,
  // taking precedence over reaction/cast rows while the ult plays.
  const joruxUltSeq = state.char === 'jorux' && player.attack?.kind === 'ultimate' ? state.joruxUltSeq : undefined;
  const ultPose = joruxUltSeq && joruxCastImage ? joruxUltPose(joruxUltSeq, player.attack?.time ?? 0) : undefined;
  if (ultPose && joruxCastImage && joruxUltSeq) {
    ctx.save();
    ctx.translate(ultPose.x, ultPose.y);
    ctx.scale((joruxUltSeq.dir || 1) * bodyScale, bodyScale);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = heroSmoothing;
    const castCell = cellOf(joruxCastImage, JORUX_SKILLS_ATLAS.columns);
    ctx.drawImage(
      joruxCastImage,
      ultPose.col * castCell,
      ultPose.row * castCell,
      castCell,
      castCell,
      -size / 2,
      -size,
      size,
      size,
    );
    ctx.restore();
  } else if (joruxBasicPoseCell && joruxSkillsImage) {
    // Basic tier pose from the skill-pose sheet (uppercut -> roundhouse ->
    // palm thrust; triple punch on heavy), falling back to the main attack
    // row until the sheet lands.
    ctx.save();
    ctx.translate(snappedCoord(player.x), snappedCoord(y));
    ctx.scale(player.facing * bodyScale, bodyScale);
    if (player.inv > 0 && Math.floor(state.elapsed * 20) % 2) ctx.globalAlpha = 0.42;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = heroSmoothing;
    const poseCell = cellOf(joruxSkillsImage, JORUX_SKILLS_ATLAS.columns);
    ctx.drawImage(
      joruxSkillsImage,
      joruxBasicPoseCell.col * poseCell,
      joruxBasicPoseCell.row * poseCell,
      poseCell,
      poseCell,
      -size / 2,
      -size,
      size,
      size,
    );
    ctx.restore();
  } else if (statePick && stateImage && stateMeta) {
    // Reaction pose from the second sheet: same transform, scale and anchor as
    // the base atlas (both are 512px cells normalized to one ground baseline).
    ctx.save();
    ctx.translate(snappedCoord(player.x), snappedCoord(y));
    if (hoverCenterLift) ctx.translate(0, hoverCenterLift);
    ctx.scale(player.facing * bodyScale, bodyScale);
    // Stormbell Spin tumbles him: the sprite rolls a full turn about his own
    // middle, so mid-cast he is upside down and the storm underneath him is
    // what hits the floor.
    if (spinCast) {
      ctx.translate(0, -size * 0.5);
      ctx.rotate(-spinProgress * Math.PI * 2);
      ctx.translate(0, size * 0.5);
    }
    // Hurt flashes; a corpse must not.
    if (!state.over && player.inv > 0 && Math.floor(state.elapsed * 20) % 2) ctx.globalAlpha = 0.42;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = heroSmoothing; // Hero Sprite Quality dial (see drawPlayer note)
    // Derive cell size from the actual image dimensions: on mobile the atlas
    // is registered at half dimensions (1024² vs 2048²), so the hardcoded
    // cellSize (512) would grab a 512×512 region = 2×2 cells = all 4 frames
    // at once instead of a single frame.
    const stateCell = cellOf(stateImage, stateMeta.columns);
    ctx.drawImage(
      stateImage,
      statePick.frame * stateCell,
      stateMeta.rowMap[statePick.slot] * stateCell,
      stateCell,
      stateCell,
      -size / 2,
      -size,
      size,
      size,
    );
    ctx.restore();
  } else if (joruxCastImage && joruxCastRow !== undefined) {
    // Skill cast pose from Jorux's pose sheet: identical transform, scale
    // and ground anchor as the base atlas branch below.
    ctx.save();
    ctx.translate(snappedCoord(player.x), snappedCoord(y));
    ctx.scale(player.facing * bodyScale, bodyScale);
    if (player.inv > 0 && Math.floor(state.elapsed * 20) % 2) ctx.globalAlpha = 0.42;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = heroSmoothing;
    const castCell = cellOf(joruxCastImage, JORUX_SKILLS_ATLAS.columns);
    ctx.drawImage(
      joruxCastImage,
      frame * castCell,
      joruxCastRow * castCell,
      castCell,
      castCell,
      -size / 2,
      -size,
      size,
      size,
    );
    ctx.restore();
  } else if (image) {
    // Use Yuki's new dedicated 4x4 skill-pose sheet for Skills 1, 2, 3, and Ult (not her projectile VFX).
    const yukiNewRow = state.char === 'yuki' && player.attack
      ? YUKI_NEW_SKILL_POSE_ROWS[player.attack.kind]
      : undefined;
    const yukiPoseImg = yukiNewRow !== undefined
      ? usableImage(assets.get('yukiSkillPoses'), 2048, 2048)
      : null;
    if (yukiNewRow !== undefined && !yukiPoseImg) requestAtlasArt(assets, 'yukiSkillPoses');

    // Use Asta's dedicated 4x4 Skills sheet (S1/S2/S3) and 16-frame Ult Cast sheet (Sanctuary of the First Bloom).
    const isAstaUlt = state.char === 'asta' && player.attack?.kind === 'ultimate';
    const astaSkillRow = state.char === 'asta' && player.attack
      ? (player.attack.kind === 'herbTonicToss' ? 0
        : player.attack.kind === 'vineWard' ? 1
        : player.attack.kind === 'cloverBreeze' ? 2
        : undefined)
      : undefined;
    const astaAltImg = isAstaUlt
      ? usableImage(assets.get('astaUltCast'), 2048, 2048)
      : astaSkillRow !== undefined
        ? usableImage(assets.get('astaSkills'), 2048, 2048)
        : null;
    if (isAstaUlt && !astaAltImg) requestAtlasArt(assets, 'astaUltCast');
    if (astaSkillRow !== undefined && !astaAltImg) requestAtlasArt(assets, 'astaSkills');

    ctx.save();
    ctx.translate(snappedCoord(player.x), snappedCoord(y));
    if (hoverCenterLift) ctx.translate(0, hoverCenterLift);
    // Keep Yuki's new skill-pose sheet at crisp 1:1 base game scale (no shrinking).
    const ultSpriteScale = !yukiPoseImg && state.char === 'yuki' && player.attack?.kind === 'ultimate'
      ? YUKI_ULT_SPRITE_SCALE
      : 1;
    ctx.scale(player.facing * ultSpriteScale * bodyScale, ultSpriteScale * bodyScale);
    if (spinCast && !yukiPoseImg) {
      ctx.translate(0, -size * 0.5);
      ctx.rotate(-spinProgress * Math.PI * 2);
      ctx.translate(0, size * 0.5);
    }
    if (player.inv > 0 && Math.floor(state.elapsed * 20) % 2) ctx.globalAlpha = 0.42;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = heroSmoothing; // Hero Sprite Quality dial (see drawPlayer note)
    if (astaAltImg && isAstaUlt && player.attack) {
      const f16 = sanctuaryFrameAt(player.attack.time);
      // Match Asta's levitation frames (F04–F07) so her boots rise inside the light column & drop on F08–F09.
      const liftY = f16 === 4 ? -28 : f16 === 5 ? -46 : f16 === 6 ? -36 : f16 === 7 ? -16 : 0;
      const c = cellOf(astaAltImg, 4);
      ctx.drawImage(astaAltImg, (f16 % 4) * c, Math.floor(f16 / 4) * c, c, c, -size / 2, -size + liftY, size, size);
    } else if (astaAltImg && astaSkillRow !== undefined && player.attack) {
      const f4 = Math.min(3, Math.floor((player.attack.time / Math.max(0.05, player.attack.duration)) * 4));
      const c = cellOf(astaAltImg, 4);
      ctx.drawImage(astaAltImg, f4 * c, astaSkillRow * c, c, c, -size / 2, -size, size, size);
    } else if (state.char === 'gwyn' && player.attack?.kind === 'ultimate') {
      const gwynUltImg = usableImage(assets.get('gwynUltCast'), 2048, 2048);
      if (!gwynUltImg) requestAtlasArt(assets, 'gwynUltCast');
      const f16 = legionFrameAt(player.attack.time);
      const liftY = f16 === 2 ? -64 : f16 === 3 ? -86 : f16 === 4 ? -32 : 0;
      const gSheet = gwynUltImg ?? image;
      const c = cellOf(gSheet, 4);
      ctx.drawImage(gSheet, (f16 % 4) * c, Math.floor(f16 / 4) * c, c, c, -size / 2, -size + liftY, size, size);
    } else if (state.char === 'gwyn' && player.attack && (
      player.attack.kind === 'sovereignsAuthority' ||
      player.attack.kind === 'shadowExchange' ||
      player.attack.kind === 'paleDomain'
    )) {
      const gwynSkillImg = usableImage(assets.get('gwynSkills'), 2048, 2048);
      if (!gwynSkillImg) requestAtlasArt(assets, 'gwynSkills');
      const gRow = player.attack.kind === 'sovereignsAuthority' ? 0
        : player.attack.kind === 'shadowExchange' ? 1
        : 2;
      const gFrame = Math.min(3, Math.floor((player.attack.time / Math.max(0.05, player.attack.duration)) * 4));
      const gSheet = gwynSkillImg ?? image;
      const c = cellOf(gSheet, 4);
      ctx.drawImage(gSheet, gFrame * c, gRow * c, c, c, -size / 2, -size, size, size);
    } else {
      const activeSheet = yukiPoseImg ?? image;
      const activeRow = yukiPoseImg && yukiNewRow !== undefined ? yukiNewRow : row;
      const activeCols = yukiPoseImg ? 4 : atlas.columns;
      // Slow Yuki's Skill 3 (blizzardTempest) twirl so all 4 spin frames read gracefully.
      const activeFrame = yukiPoseImg && player.attack?.kind === 'blizzardTempest'
        ? Math.floor(player.attack.time * 5.2) % 4
        : frame;
      const activeCell = cellOf(activeSheet, activeCols);
      ctx.drawImage(
        activeSheet,
        activeFrame * activeCell,
        activeRow * activeCell,
        activeCell,
        activeCell,
        -size / 2,
        -size,
        size,
        size,
      );
    }
    ctx.restore();
  } else if (state.char === 'zeko') {
    drawZekoFallback(ctx, player.x, y, player.facing, size * bodyScale, frame, row);
  } else {
    if (state.char === 'vexa') {
      drawVexaFallback(ctx, player.x, y, player.facing, size * bodyScale, state.elapsed, player.moving);
    } else {
      // Procedural stand-in for a missing atlas: same feet anchor, same
      // visual-only body scale, so a failed art load never pops him back up.
      fallbackFighter(ctx, player.x, y, character.color, player.facing, size * bodyScale);
    }
  }

  // Lumi is an archer: her basic attacks show travelling Spirit Arrows, not a melee swoosh.
  if (player.attack && (player.attack.kind === 'light' || player.attack.kind === 'heavy' || player.attack.kind === 'ultimate')
    && (state.char !== 'lumi' || player.attack.kind === 'ultimate')) {
    const attack = player.attack;
    const progress = attack.time / attack.duration;
    ctx.save();
    ctx.translate(snappedCoord(player.x), y - 72);
    ctx.scale(player.facing, 1);
    ctx.globalAlpha = Math.max(0, 1 - progress) * 0.85;
    ctx.strokeStyle = character.color;
    ctx.lineWidth = attack.kind === 'ultimate' ? 10 : attack.kind === 'heavy' ? 8 : 5;
    ctx.shadowColor = character.color;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    if (attack.kind === 'ultimate') ctx.arc(0, 0, 55 + progress * 150, 0, Math.PI * 2);
    else ctx.arc(0, 0, character.range * 0.72, -1.15, 1.15);
    ctx.stroke();
    ctx.restore();
  }

  // Gwyn's awakened Shadow Soldiers orbit & fight for both player Gwyn AND companion Gwyn.
  if (state.char === 'gwyn' || (state.shadowSoldiers && state.shadowSoldiers.length > 0)) {
    const domainOn = (player.gwynDomainTimer ?? 0) > 0;
    if (domainOn) {
      ctx.save();
      ctx.translate(snappedCoord(player.x), y - 4);
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.72)';
      ctx.fillStyle = 'rgba(4, 12, 24, 0.45)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 96, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    const passiveImg = usableImage(assets.get('gwynPassive'), 2048, 2048);
    const units = state.shadowSoldiers ?? [];
    if (!passiveImg && units.length > 0) requestAtlasArt(assets, 'gwynPassive');
    const stepFrame = (ms: number, durs: readonly number[]) => {
      let acc = 0;
      for (let k = 0; k < durs.length; k += 1) {
        acc += durs[k];
        if (ms < acc) return k;
      }
      return durs.length - 1;
    };
    for (const unit of units) {
      const sy = groundY(unit.lane);
      const scale = domainOn ? 1.16 : 1;
      const ms = Math.max(0, unit.phaseTime * 1000);
      let row: number;
      let col: number;
      if (unit.phase === 'spawn') {
        row = 0;
        col = stepFrame(ms, [110, 100, 120, 150]);
      } else if (unit.phase === 'chase') {
        row = 1;
        col = stepFrame(ms % 410, [100, 100, 100, 110]);
      } else if (unit.phase === 'attack') {
        row = 2;
        col = stepFrame(ms, [110, 90, 110, 120]);
      } else {
        row = 3;
        col = stepFrame(ms, [100, 100, 120, 140]);
      }
      ctx.save();
      ctx.translate(unit.x, sy);
      ctx.scale(unit.facing * scale, scale);
      if (unit.phase === 'death' && col === 3) ctx.globalAlpha = 0.55;
      if (passiveImg) {
        const c = cellOf(passiveImg, 4);
        ctx.drawImage(passiveImg, col * c, row * c, c, c, -60, -120, 120, 120);
      } else {
        ctx.fillStyle = 'rgba(6, 12, 24, 0.9)';
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.65)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(-13, -52, 26, 52, [12, 12, 4, 4]);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Theo's brace glow and Earth-Spirit Aegis read as jade stone-spirit armor.
  if (state.char === 'theo') {
    const py = groundY(laneY) - player.jump - hopArc;
    if (player.guardTimer > 0) {
      ctx.save();
      ctx.translate(snappedCoord(player.x), py - 62);
      ctx.scale(player.facing, 1);
      ctx.strokeStyle = '#6ee7b7';
      ctx.shadowColor = '#34d399';
      ctx.shadowBlur = 14;
      ctx.lineWidth = 5;
      ctx.globalAlpha = 0.5 + (player.guardTimer / SEISMIC_COUNTER.guardWindow) * 0.5;
      ctx.beginPath(); ctx.arc(0, 0, 44, -1.2, 1.2); ctx.stroke();
      ctx.beginPath(); ctx.arc(9, 0, 31, -1.1, 1.1); ctx.stroke();
      ctx.restore();
    }
  }
}


/** Procedural Vexa portrait (used until the supplied sheet lands): violet robe, crescent staff. */
function drawVexaFallback(
  ctx: CanvasRenderingContext2D, x: number, y: number, facing: number, size: number,
  _elapsed = 0, moving = false,
): void {
  void _elapsed; void moving;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.fillStyle = 'rgba(0,0,0,.28)';
  ctx.beginPath(); ctx.ellipse(0, 3, size * 0.28, 9, 0, 0, Math.PI * 2); ctx.fill();
  // flowing robe
  ctx.fillStyle = '#7e22ce';
  ctx.beginPath();
  ctx.moveTo(-size * 0.17, -size * 0.66);
  ctx.lineTo(size * 0.15, -size * 0.66);
  ctx.lineTo(size * 0.3, -size * 0.08);
  ctx.lineTo(-size * 0.3, -size * 0.08);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#581c87';
  ctx.beginPath();
  ctx.moveTo(-size * 0.08, -size * 0.66);
  ctx.lineTo(size * 0.04, -size * 0.66);
  ctx.lineTo(size * 0.1, -size * 0.08);
  ctx.lineTo(-size * 0.16, -size * 0.08);
  ctx.closePath(); ctx.fill();
  // head + trickster hat brim
  ctx.fillStyle = '#f3e8ff';
  ctx.beginPath(); ctx.arc(0, -size * 0.78, size * 0.12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3b0764';
  ctx.beginPath(); ctx.ellipse(0, -size * 0.86, size * 0.24, size * 0.045, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-size * 0.1, -size * 0.87);
  ctx.lineTo(size * 0.1, -size * 0.87);
  ctx.lineTo(size * 0.05, -size * 1.04);
  ctx.closePath(); ctx.fill();
  // crescent shadow-staff held forward
  ctx.strokeStyle = '#e9d5ff';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(size * 0.12, -size * 0.5); ctx.lineTo(size * 0.34, -size * 0.92); ctx.stroke();
  ctx.strokeStyle = '#c084fc';
  ctx.lineWidth = 6;
  ctx.shadowColor = '#a855f7'; ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.arc(size * 0.42, -size * 0.98, size * 0.11, -1.2, 1.2); ctx.stroke();
  ctx.restore();
}

/** Procedural Grimm the shadow-cat (used until the supplied pet sheet lands). */
function drawGrimmFallback(ctx: CanvasRenderingContext2D, size: number, state: 'idle' | 'follow' | 'assist' | 'sync'): void {
  const crouch = state === 'assist' ? size * 0.06 : 0;
  ctx.fillStyle = '#1e1b2e';
  ctx.strokeStyle = '#c084fc';
  ctx.lineWidth = 2.5;
  // curled tail
  ctx.beginPath();
  ctx.moveTo(-size * 0.26, -size * 0.3);
  ctx.quadraticCurveTo(-size * 0.46, -size * 0.34, -size * 0.4, -size * 0.62);
  ctx.stroke();
  // body
  ctx.beginPath(); ctx.ellipse(0, -size * 0.3 + crouch, size * 0.28, size * 0.2, 0, 0, Math.PI * 2); ctx.fill();
  // head
  ctx.beginPath(); ctx.arc(size * 0.24, -size * 0.44 + crouch, size * 0.16, 0, Math.PI * 2); ctx.fill();
  // ears
  ctx.beginPath();
  ctx.moveTo(size * 0.12, -size * 0.54 + crouch);
  ctx.lineTo(size * 0.16, -size * 0.7 + crouch);
  ctx.lineTo(size * 0.22, -size * 0.56 + crouch);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(size * 0.26, -size * 0.56 + crouch);
  ctx.lineTo(size * 0.32, -size * 0.7 + crouch);
  ctx.lineTo(size * 0.36, -size * 0.54 + crouch);
  ctx.closePath(); ctx.fill();
  // glowing hex-green eyes
  ctx.fillStyle = '#c084fc';
  ctx.shadowColor = '#a855f7'; ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.arc(size * 0.29, -size * 0.45 + crouch, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(size * 0.36, -size * 0.45 + crouch, 3, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
}

function drawPet(ctx: CanvasRenderingContext2D, state: GameState, assets: AssetLibrary): void {
  const pet = state.pet;
  if (!pet) return;
  const cfg = PET_CONFIGS[pet.id as PetId];
  const size = HERO_RENDER_SIZE * cfg.scale;
  const bob = Math.sin(state.elapsed * 2.6) * 5;
  const ground = groundY(pet.lane);
  const bottomY = ground + cfg.followOffset.y + bob - state.player.jump * 0.45;
  const row = pet.state === 'idle' ? 0 : pet.state === 'follow' ? 1 : pet.state === 'assist' ? 2 : 3;
  // Optional per-pet sheet playback (pets.ts `anim`); defaults keep Pebble's
  // original 2fps bob / 10fps glide / alternating ring frames.
  const anim = cfg.anim ?? {};
  let frame: number;
  if (pet.state === 'idle') {
    frame = Math.floor(state.elapsed * (anim.idleFps ?? 2)) % 4;
  } else if (pet.state === 'follow') {
    frame = Math.floor(state.elapsed * (anim.followFps ?? 10)) % 4;
  } else if (pet.state === 'assist') {
    const progress = clamp((PEBBLE_ASSIST_ANIM.animSec - pet.assistTimer) / PEBBLE_ASSIST_ANIM.animSec, 0, 1);
    const start = anim.assistStartFrame ?? 0;
    frame = Math.min(3, start + Math.floor(progress * (4 - start)));
  } else if (anim.syncFrames?.length) {
    // One-shot sync sequence spread across the sync window, holding the last frame.
    const syncWindow = anim.syncAnimSec ?? 0.9;
    const elapsedSync = Math.max(0, syncWindow - Math.min(pet.syncTimer, syncWindow));
    const index = Math.min(anim.syncFrames.length - 1, Math.floor(elapsedSync * (anim.syncFps ?? 12)));
    frame = anim.syncFrames[index];
  } else {
    frame = [2, 3][Math.floor(state.elapsed * 5) % 2];
  }

  // Soft contact shadow seats the hovering sprite in the lane.
  ctx.save();
  ctx.fillStyle = 'rgba(4,20,14,.35)';
  ctx.beginPath();
  ctx.ellipse(pet.x, ground + 4, size * 0.3, size * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();
  if (pet.state === 'sync') {
    const glow = ctx.createRadialGradient(pet.x, bottomY - size * 0.5, 4, pet.x, bottomY - size * 0.5, size * 0.85);
    if (pet.id === 'grimm') {
      glow.addColorStop(0, 'rgba(192,132,252,.5)');
      glow.addColorStop(1, 'rgba(192,132,252,0)');
    } else {
      glow.addColorStop(0, 'rgba(110,231,183,.5)');
      glow.addColorStop(1, 'rgba(110,231,183,0)');
    }
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(pet.x, bottomY - size * 0.5, size * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const isSinglePortrait = cfg.atlas.grid.cols === 1 && cfg.atlas.grid.rows === 1;
  const expectedDim = isSinglePortrait ? 1024 : 2048;
  const image = usableImage(assets.get(cfg.atlas.asset), expectedDim, expectedDim);
  if (!image) requestAtlasArt(assets, cfg.atlas.asset);
  ctx.save();
  ctx.translate(snappedCoord(pet.x), snappedCoord(bottomY));
  ctx.scale(state.player.facing, 1);
  if (image) {
    if (isSinglePortrait) {
      ctx.drawImage(image, -size / 2, -size, size, size);
    } else {
      const petCell = loadedImageWidth(image) / cfg.atlas.grid.cols;
      ctx.drawImage(image, frame * petCell, row * petCell, petCell, petCell, -size / 2, -size, size, size);
    }
  } else if (pet.id === 'grimm') {
    drawGrimmFallback(ctx, size, pet.state);
  } else {
    ctx.fillStyle = '#9db3a4';
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -size * 0.45, size * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#06281c';
    ctx.beginPath(); ctx.arc(-size * 0.1, -size * 0.48, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(size * 0.1, -size * 0.48, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

/**
 * Vexa's mirage decoys: mirror clones of her own witch sheet rather than the
 * procedural stand-in, so Shadow Blink's decoy and Hall of Mirrors' panes read
 * as *her*, ghost-lit and mocking, on the ground they taunt from.
 */
function drawDecoys(ctx: CanvasRenderingContext2D, state: GameState, assets?: AssetLibrary): void {
  const atlas = ATLASES.vexa;
  const image = assets ? usableImage(assets.get(atlas.asset), atlas.width, atlas.height) : undefined;
  const size = HERO_RENDER_SIZE;
  state.decoys.forEach((decoy) => {
    const y = groundY(decoy.lane);
    const urgency = decoy.timer < 0.45 ? 0.35 + (decoy.timer / 0.45) * 0.35 : 0.72;
    const alpha = decoy.empowered ? Math.min(1, urgency + 0.25) : urgency;
    ctx.save();
    ctx.globalAlpha = alpha;
    // Mirage pool + taunt ring on the ground.
    ctx.fillStyle = decoy.empowered ? 'rgba(192,132,252,.4)' : 'rgba(88,28,135,.35)';
    ctx.beginPath();
    ctx.ellipse(decoy.x, y + 4, 44, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(decoy.x, y + 4, decoy.radius * 0.6, decoy.radius * 0.16, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    if (image) {
      // Idle row of Vexa's sheet, faintly bobbing like a reflection that is not
      // quite there. A violet aura behind the clone plus the glow on the sprite
      // is what sells it as a mirage instead of a second Vexa.
      const frame = Math.floor(state.elapsed * 3 + decoy.id * 0.7) % atlas.columns;
      const bob = Math.sin(state.elapsed * 2.6 + decoy.id) * 2.5;
      ctx.save();
      ctx.translate(snappedCoord(decoy.x), y - size * 0.42 + bob);
      const aura = ctx.createRadialGradient(0, 0, size * 0.06, 0, 0, size * 0.46);
      aura.addColorStop(0, decoy.empowered ? 'rgba(233,213,255,.42)' : 'rgba(168,85,247,.32)');
      aura.addColorStop(1, 'rgba(88,28,135,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.4, size * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = Math.min(0.92, alpha + 0.08);
      ctx.translate(snappedCoord(decoy.x), y + bob);
      ctx.scale(decoy.facing, 1);
      ctx.shadowColor = decoy.empowered ? '#e9d5ff' : '#a855f7';
      ctx.shadowBlur = decoy.empowered ? 26 : 18;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = richEffectsEnabled ? 'medium' : 'low';
      ctx.drawImage(
        image,
        frame * cellOf(image, atlas.columns),
        atlas.rowMap.idle * cellOf(image, atlas.columns),
        cellOf(image, atlas.columns),
        cellOf(image, atlas.columns),
        -size / 2,
        -size,
        size,
        size,
      );
      ctx.restore();
      return;
    }
    drawVexaFallback(ctx, decoy.x, y, decoy.facing, HERO_RENDER_SIZE, state.elapsed, false);
  });
}

/** Vexa's Hex brand hovering over hexed demons (violet counter-rotating triangles). */
function drawHexMarks(ctx: CanvasRenderingContext2D, state: GameState, assets?: AssetLibrary): void {
  const img = assets ? usableImage(assets.get('vexaPassive'), 2048, 2048) : null;
  if (assets && !img) requestAtlasArt(assets, 'vexaPassive');
  ctx.save();
  state.enemies.forEach((enemy) => {
    if (enemy.dead || (enemy.hexTimer ?? 0) <= 0) return;
    const stacks = enemy.hexStacks ?? 1;
    const y = groundY(enemy.lane) - (enemy.kind === 'boss' ? 145 : 78);
    if (img) {
      // Hex mark sheet (vexaPassive) — the canonical brand when it has loaded.
      const cell = hexMarkCell(stacks, state.elapsed);
      const col = cell % 4;
      const row = Math.floor(cell / 4);
      const size = stacks >= 5 ? 84 : 68;
      const cw = loadedImageWidth(img) / 4;
      const ch = loadedImageHeight(img) / 4;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(img, col * cw, row * ch, cw, ch, snappedCoord(enemy.x) - size / 2, snappedCoord(y) - size / 2, size, size);
      ctx.restore();
      return;
    }
    // Procedural fallback (sheet missing): tone-down (MARK_TONE) — a small,
    // slow brand parked just above the bar, not a sigil over the demon.
    const fallbackY = groundY(enemy.lane) - (enemy.kind === 'boss' ? 300 : 192);
    ctx.save();
    ctx.translate(snappedCoord(enemy.x), fallbackY + Math.sin(state.elapsed * Math.PI * 2 * MARK_TONE.breatheHz + enemy.id) * MARK_TONE.brandBob);
    ctx.globalAlpha = MARK_TONE.stackAlpha;
    ctx.strokeStyle = '#c084fc';
    ctx.fillStyle = 'rgba(168,85,247,.28)';
    ctx.shadowColor = '#a855f7';
    ctx.shadowBlur = 10;
    ctx.lineWidth = 2;
    for (const flip of [0, Math.PI]) {
      ctx.save();
      ctx.rotate(state.elapsed * MARK_TONE.brandSpin + flip);
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(8, 6);
      ctx.lineTo(-8, 6);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  });
  ctx.restore();
}

/**
 * Spirit Lattice area indicator: marks the exact demons the next lattice will
 * freeze (the shared spiritLatticePack selection). While the skill is ready it
 * previews them faintly over the would-be primary's trap; during the cast the
 * markers flare up with the trap ring on the ground, and the primary — the one
 * taking 50% of the damage — wears the gold marker.
 */
function drawLatticeTargetIndicators(ctx: CanvasRenderingContext2D, state: GameState): void {
  if (state.char !== 'lumi' || state.over) return;
  const active = state.effects.find((effect) => effect.kind === 'spiritLattice');
  const casting = active && (active.damage ?? 0) === 0;
  const frozen = active && (active.damage ?? 0) >= 1;
  if (!active && state.player.spiritLatticeCd > 0) return;
  const pack = spiritLatticePack(state);
  if (pack.length === 0) return;
  const strength = casting ? 1 : frozen ? 0.35 : 0.55;
  ctx.save();
  // Area ring: Lumi's lattice reach on her lane line — every marked demon
  // inside it is in the frozen pack (markers pinpoint the exact five).
  const trapY = groundY(state.player.lane) + 3;
  ctx.globalAlpha = (casting ? 0.4 : 0.14) * (0.8 + 0.2 * Math.sin(state.elapsed * 5));
  ctx.strokeStyle = '#8be9e2';
  ctx.lineWidth = casting ? 2 : 1.5;
  ctx.setLineDash(casting ? [] : [9, 7]);
  ctx.beginPath();
  ctx.ellipse(state.player.x, trapY, SPIRIT_LATTICE.lockRange, SPIRIT_LATTICE.lockRange * 0.24, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  pack.forEach((enemy, index) => {
    const isPrimary = index === 0;
    const color = isPrimary ? '#fde68a' : '#8be9e2';
    const pulse = 0.8 + 0.2 * Math.sin(state.elapsed * (casting ? 10 : 5) + index * 1.3);
    const gy = groundY(enemy.lane);
    ctx.globalAlpha = strength * pulse;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = casting ? 10 : 5;
    // Ground ring under the demon.
    ctx.lineWidth = isPrimary ? 2.5 : 1.8;
    ctx.beginPath();
    ctx.ellipse(enemy.x, gy + 3, isPrimary ? 36 : 29, isPrimary ? 10 : 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Thread strands from the marker down to the demon's shoulders.
    const topY = gy - 122 - Math.sin(state.elapsed * 3 + index) * 2;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(enemy.x - 6, topY + 6);
    ctx.lineTo(enemy.x - 15, gy - 66);
    ctx.moveTo(enemy.x + 6, topY + 6);
    ctx.lineTo(enemy.x + 15, gy - 66);
    ctx.stroke();
    // Rotating diamond marker above the head.
    ctx.save();
    ctx.translate(snappedCoord(enemy.x), topY);
    ctx.rotate(Math.PI / 4 + Math.sin(state.elapsed * 2.4 + index) * 0.35);
    const r = isPrimary ? 10 : 8;
    ctx.lineWidth = 2;
    ctx.strokeRect(-r / Math.SQRT2, -r / Math.SQRT2, r * Math.SQRT2, r * Math.SQRT2);
    ctx.beginPath();
    ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
  ctx.restore();
}

function drawEarthMarks(ctx: CanvasRenderingContext2D, state: GameState): void {
  ctx.save();
  state.enemies.forEach((enemy) => {
    if (enemy.dead || (enemy.earthMark ?? 0) <= 0) return;
    // Tone-down (MARK_TONE): smaller, slower and dimmer, parked above the bar.
    const y = groundY(enemy.lane) - (enemy.kind === 'boss' ? 272 : 176);
    ctx.save();
    ctx.translate(snappedCoord(enemy.x), y + Math.sin(state.elapsed * Math.PI * 2 * MARK_TONE.breatheHz + enemy.id) * MARK_TONE.brandBob);
    ctx.rotate(state.elapsed * MARK_TONE.brandSpin);
    ctx.globalAlpha = MARK_TONE.stackAlpha;
    ctx.fillStyle = '#34d399';
    ctx.shadowColor = '#34d399';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 0);
    ctx.lineTo(0, 7);
    ctx.lineTo(-5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });
  ctx.restore();
}

function drawSafeZone(ctx: CanvasRenderingContext2D, hazard: BossHazard): void {
  const remaining = hazard.delay + hazard.duration - hazard.time;
  ctx.save();
  ctx.globalAlpha = clamp(Math.min(0.85, remaining * 2), 0, 0.85);
  ctx.fillStyle = 'rgba(94,234,212,.18)';
  ctx.strokeStyle = '#5eead4';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 7]);
  [0, 1, 2].forEach((lane) => {
    ctx.beginPath();
    ctx.ellipse(hazard.x, groundY(lane), hazard.radius, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
  ctx.setLineDash([]);
  ctx.fillStyle = '#a7f3d0';
  ctx.font = 'bold 11px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText('SAFE', hazard.x, groundY(2) + 32);
  ctx.restore();
}

export function drawBossHazard(ctx: CanvasRenderingContext2D, hazard: BossHazard): void {
  const lane = hazard.lane < 0 ? 1 : hazard.lane;
  const y = groundY(lane);
  const local = hazard.time - hazard.delay;
  if (local < 0) {
    if (hazard.kind === 'soulWisp') {
      // Homing wisps hang mid-air, swelling, before they curve after the hunter.
      const wy = y - 52;
      const swell = 0.65 + Math.min(1, hazard.time / Math.max(0.01, hazard.delay)) * 0.5;
      const grad: CanvasGradient | string = richEffectsEnabled
        ? cachedGradient(ctx, 'hazard-soul-wisp-telegraph', () => {
            const g = ctx.createRadialGradient(0, 0, 1, 0, 0, hazard.radius);
            g.addColorStop(0, 'rgba(255,255,255,.95)');
            g.addColorStop(0.5, 'rgba(103,232,249,.8)');
            g.addColorStop(1, 'rgba(103,232,249,0)');
            return g;
          })
        : 'rgba(103,232,249,.55)';
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(hazard.x, wy, hazard.radius * swell, 0, Math.PI * 2); ctx.fill();
      return;
    }
    const pulse = 0.5 + Math.sin(hazard.time * 18) * 0.5;
    if (hazard.kind === 'ambushRing') {
      // Swirling purple lock-on ring tightening over 0.7s before Arachnid bursts upward.
      const t = clamp(hazard.time / Math.max(0.05, hazard.delay), 0, 1);
      const shrink = 1.35 - t * 0.45;
      ctx.save();
      ctx.translate(hazard.x, y);
      ctx.globalAlpha = 0.45 + t * 0.5;
      ctx.fillStyle = 'rgba(20,4,34,.55)';
      ctx.beginPath();
      ctx.ellipse(0, 0, hazard.radius * shrink, Math.max(14, hazard.radius * shrink * 0.28), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = t > 0.72 ? '#f43f5e' : '#d946ef';
      ctx.lineWidth = 3 + t * 2;
      ctx.shadowColor = '#d946ef';
      ctx.shadowBlur = 14;
      ctx.stroke();
      if (richEffectsEnabled) {
        for (let i = 0; i < 3; i += 1) {
          const a = hazard.time * (5 + t * 8) + (i * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.ellipse(0, 0, hazard.radius * (0.4 + 0.55 * shrink), hazard.radius * 0.2 * shrink, 0, a, a + 1.25);
          ctx.stroke();
        }
      }
      ctx.restore();
      return;
    }
    if (hazard.kind === 'cataclysmX') {
      // Cavern darkens as twin crimson-violet X-cleave guide lines blaze into focus.
      const t = clamp(hazard.time / Math.max(0.05, hazard.delay), 0, 1);
      ctx.save();
      ctx.fillStyle = `rgba(12,2,20,${0.28 + t * 0.34})`;
      ctx.fillRect(-viewExtraHalf(), 0, activeViewWidth, GAME_HEIGHT);
      ctx.strokeStyle = `rgba(217,70,239,${0.4 + t * 0.55})`;
      ctx.lineWidth = 3 + t * 6;
      ctx.setLineDash([18, 12]);
      ctx.beginPath();
      ctx.moveTo(-viewExtraHalf(), 0); ctx.lineTo(activeViewWidth - viewExtraHalf(), GAME_HEIGHT);
      ctx.moveTo(activeViewWidth - viewExtraHalf(), 0); ctx.lineTo(-viewExtraHalf(), GAME_HEIGHT);
      ctx.stroke();
      ctx.restore();
      return;
    }
    ctx.save();
    ctx.globalAlpha = 0.35 + pulse * 0.35;
    ctx.strokeStyle = (hazard.kind === 'firePillar' || hazard.kind === 'magmaSpear' || hazard.kind === 'magmaGeyser') ? '#fb923c'
      : (hazard.kind === 'foxFirePillar' || hazard.kind === 'phantomThrust') ? '#7dd3fc'
      : (hazard.kind === 'venomCrystal' || hazard.kind === 'shadowWeb' || hazard.kind === 'crimsonCrossWave') ? '#d946ef'
      : (hazard.kind === 'eclipseBolt' || hazard.kind === 'abyssalVortex' || hazard.kind === 'obsidianSpike' || hazard.kind === 'dragonMaw' || hazard.kind === 'shadowWave') ? '#c084fc'
      : (hazard.kind === 'bloodBolt' || hazard.kind === 'bloodCrystal' || hazard.kind === 'abyssRift' || hazard.kind === 'bloodWave') ? '#f43f5e' : '#fb7185';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(hazard.x, y, hazard.radius, Math.max(12, hazard.radius * 0.22), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  const progress = clamp(local / hazard.duration, 0, 1);
  ctx.save();
  if (hazard.kind === 'groundShockwave') {
    ctx.globalAlpha = 1 - progress;
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(hazard.x, y, hazard.radius * (0.25 + progress * 0.75), 18 + progress * 22, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (hazard.kind === 'firePillar' || hazard.kind === 'magmaSpear' || hazard.kind === 'magmaGeyser') {
    const height = (hazard.kind === 'magmaGeyser' ? 185 : 145) * (1 - progress * 0.25);
    ctx.globalAlpha = 1 - progress * 0.65;
    if (!richEffectsEnabled) {
      // Simplified: solid orange pillar, no gradient.
      ctx.fillStyle = 'rgba(251,146,60,.8)';
      ctx.beginPath();
      ctx.moveTo(hazard.x - hazard.radius * 0.7, y);
      ctx.lineTo(hazard.x - hazard.radius * 0.35, y - height * 0.45);
      ctx.lineTo(hazard.x - hazard.radius * 0.1, y - height * 0.75);
      ctx.lineTo(hazard.x + Math.sin(progress * 12) * 12, y - height);
      ctx.lineTo(hazard.x + hazard.radius * 0.35, y - height * 0.55);
      ctx.lineTo(hazard.x + hazard.radius * 0.7, y);
      ctx.closePath();
      ctx.fill();
      return;
    }
    // Cache the flame gradient: it has constant colour stops and only the
    // height changes, which is handled by the path coordinates below. Building
    // a fresh CanvasGradient per hazard per frame was the single biggest
    // Stage 2 frame-time cost on mobile.
    const flame = cachedGradient(ctx, `hazard-flame-${hazard.kind}`, () => {
      const g = ctx.createLinearGradient(0, 0, 0, -185);
      g.addColorStop(0, 'rgba(255,237,210,.95)');
      g.addColorStop(0.35, 'rgba(251,146,60,.9)');
      g.addColorStop(1, 'rgba(168,85,247,0)');
      return g;
    });
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(hazard.x - hazard.radius * 0.7, y);
    ctx.lineTo(hazard.x - hazard.radius * 0.35, y - height * 0.45);
    ctx.lineTo(hazard.x - hazard.radius * 0.1, y - height * 0.75);
    ctx.lineTo(hazard.x + Math.sin(progress * 12) * 12, y - height);
    ctx.lineTo(hazard.x + hazard.radius * 0.35, y - height * 0.55);
    ctx.lineTo(hazard.x + hazard.radius * 0.7, y);
    ctx.closePath();
    ctx.fill();
  } else if (hazard.kind === 'roofDebris') {
    ctx.globalAlpha = 1 - progress * 0.5;
    ctx.fillStyle = 'rgba(0,0,0,.28)';
    ctx.beginPath();
    ctx.ellipse(hazard.x, y, hazard.radius, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(hazard.x, y - 180 * (1 - progress));
    ctx.rotate(progress * 5);
    ctx.fillStyle = '#7c3aed';
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 2;
    ctx.fillRect(-hazard.radius * 0.65, -10, hazard.radius * 1.3, 20);
    ctx.strokeRect(-hazard.radius * 0.65, -10, hazard.radius * 1.3, 20);
  } else if (hazard.kind === 'rock') {
    const height = 115 * Math.sin(progress * Math.PI);
    ctx.globalAlpha = 1 - progress * 0.35;
    ctx.fillStyle = '#3f3f46';
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hazard.x - hazard.radius, y);
    ctx.lineTo(hazard.x - hazard.radius * 0.65, y - height * 0.55);
    ctx.lineTo(hazard.x - hazard.radius * 0.2, y - height);
    ctx.lineTo(hazard.x + hazard.radius * 0.25, y - height * 0.72);
    ctx.lineTo(hazard.x + hazard.radius, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hazard.kind === 'lavaPuddle') {
    ctx.globalAlpha = 1 - progress * 0.35;
    ctx.fillStyle = '#431407';
    ctx.beginPath(); ctx.ellipse(hazard.x, y, hazard.radius, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ea580c';
    ctx.beginPath(); ctx.ellipse(hazard.x, y - 2, hazard.radius * 0.84, 11, 0, 0, Math.PI * 2); ctx.fill();
    if (richEffectsEnabled) {
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.ellipse(hazard.x, y - 3, hazard.radius * 0.55, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,247,237,.85)';
      ctx.beginPath(); ctx.ellipse(hazard.x, y - 4, hazard.radius * 0.28, 4, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (richEffectsEnabled) {
      ctx.strokeStyle = '#fdba74';
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i += 1) {
        const bx = hazard.x + Math.sin(hazard.time * 2.4 + i * 2.1 + hazard.x) * hazard.radius * 0.55;
        const br = 3 + Math.abs(Math.sin(hazard.time * 3.1 + i * 1.7)) * 4;
        ctx.beginPath(); ctx.arc(bx, y - 4, br, 0, Math.PI * 2); ctx.stroke();
      }
    }
  } else if (hazard.kind === 'chainSnare') {
    const yChain = y - 54;
    ctx.globalAlpha = 1 - progress * 0.35;
    ctx.strokeStyle = '#fdba74';
    ctx.lineWidth = 5;
    if (richEffectsEnabled) {
      ctx.shadowColor = '#ea580c';
      ctx.shadowBlur = 12;
    }
    ctx.beginPath();
    ctx.moveTo(hazard.x - hazard.radius, yChain - 8);
    ctx.quadraticCurveTo(hazard.x, yChain + 14, hazard.x + hazard.radius, yChain - 8);
    ctx.stroke();
    ctx.shadowBlur = 0;
    if (richEffectsEnabled) {
      ctx.fillStyle = '#431407';
      ctx.lineWidth = 2;
      const links = Math.max(6, Math.floor((hazard.radius * 2) / 34));
      for (let i = 0; i <= links; i += 1) {
        const t = i / links;
        const lx = hazard.x - hazard.radius + hazard.radius * 2 * t;
        const ly = (1 - t) * (1 - t) * (yChain - 8) + 2 * (1 - t) * t * (yChain + 14) + t * t * (yChain - 8);
        ctx.beginPath(); ctx.ellipse(lx, ly, 9, 5, t * 2.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }
  } else if (hazard.kind === 'chainSpark') {
    ctx.globalAlpha = 1 - progress * 0.7;
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.beginPath();
    const steps = Math.max(4, Math.floor((hazard.radius * 2) / 26));
    for (let i = 0; i <= steps; i += 1) {
      const sx = hazard.x - hazard.radius + (hazard.radius * 2 * i) / steps;
      const sy = y - 4 - (i % 3) * 5 - progress * 3;
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    if (richEffectsEnabled) {
      ctx.fillStyle = '#fb923c';
      for (let i = 0; i < steps; i += 1) {
        const sx = hazard.x - hazard.radius + (hazard.radius * 2 * (i + 0.5)) / steps;
        ctx.beginPath(); ctx.arc(sx, y - 10 - (i % 4) * 4 - progress * 10, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (hazard.kind === 'foxFirePillar') {
    const height = 185 * (1 - progress * 0.2);
    const flame: CanvasGradient | string = richEffectsEnabled
      ? cachedGradient(ctx, 'hazard-fox-fire', () => {
          const g = ctx.createLinearGradient(0, 0, 0, -185);
          g.addColorStop(0, 'rgba(240,249,255,.95)');
          g.addColorStop(0.35, 'rgba(103,232,249,.92)');
          g.addColorStop(0.75, 'rgba(139,92,246,.75)');
          g.addColorStop(1, 'rgba(139,92,246,0)');
          return g;
        })
      : 'rgba(56,189,248,.82)';
    ctx.globalAlpha = 1 - progress * 0.45;
    ctx.fillStyle = flame;
    if (richEffectsEnabled) {
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 16;
    }
    ctx.beginPath();
    ctx.moveTo(hazard.x - hazard.radius * 0.75, y);
    ctx.lineTo(hazard.x - hazard.radius * 0.4, y - height * 0.5);
    ctx.lineTo(hazard.x - hazard.radius * 0.12, y - height * 0.8);
    ctx.lineTo(hazard.x + Math.sin(progress * 14 + hazard.x) * 12, y - height);
    ctx.lineTo(hazard.x + hazard.radius * 0.38, y - height * 0.6);
    ctx.lineTo(hazard.x + hazard.radius * 0.75, y);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(186,230,253,.8)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(hazard.x, y, hazard.radius * (0.5 + progress * 0.5), 10 + progress * 8, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (hazard.kind === 'phantomThrust') {
    ctx.globalAlpha = 1 - progress * 0.4;
    ctx.translate(hazard.x, y - 62);
    ctx.scale(hazard.facing ?? 1, 1);
    if (richEffectsEnabled) {
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 12;
    }
    const grad: CanvasGradient | string = richEffectsEnabled
      ? cachedGradient(ctx, 'hazard-phantom-thrust', () => {
          const g = ctx.createLinearGradient(-hazard.radius, 0, hazard.radius * 1.3, 0);
          g.addColorStop(0, 'rgba(125,211,252,0)');
          g.addColorStop(0.45, 'rgba(125,211,252,.75)');
          g.addColorStop(1, 'rgba(240,249,255,.95)');
          return g;
        })
      : 'rgba(125,211,252,.8)';
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-hazard.radius * 1.05, 0);
    ctx.quadraticCurveTo(0, -hazard.radius * 0.34, hazard.radius * 1.35, 0);
    ctx.quadraticCurveTo(0, hazard.radius * 0.34, -hazard.radius * 1.05, 0);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,.85)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-hazard.radius * 0.7, 0); ctx.lineTo(hazard.radius * 1.2, 0); ctx.stroke();
  } else if (hazard.kind === 'soulWisp') {
    ctx.globalAlpha = 1 - progress * 0.3;
    if (hazard.vx) {
      for (let g = 1; g <= 2; g += 1) {
        ctx.globalAlpha = (1 - progress * 0.3) * (0.32 - g * 0.12);
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath();
        ctx.arc(-hazard.vx * 0.07 * g, -(hazard.vlane ?? 0) * 85 * 0.07 * g, hazard.radius * (0.82 - g * 0.22), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1 - progress * 0.3;
    }
    const flicker = 1 + Math.sin(hazard.time * 16 + hazard.x) * 0.12;
    ctx.translate(hazard.x, y - 52);
    ctx.scale(flicker, flicker);
    const halo: CanvasGradient | string = richEffectsEnabled
      ? cachedGradient(ctx, 'hazard-soul-wisp', () => {
          const g = ctx.createRadialGradient(0, 0, 2, 0, 0, hazard.radius * 1.15);
          g.addColorStop(0, 'rgba(255,255,255,.98)');
          g.addColorStop(0.35, 'rgba(186,230,253,.9)');
          g.addColorStop(0.7, 'rgba(56,189,248,.55)');
          g.addColorStop(1, 'rgba(56,189,248,0)');
          return g;
        })
      : 'rgba(125,211,252,.75)';
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, hazard.radius * 1.15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(125,211,252,.85)';
    ctx.beginPath();
    ctx.moveTo(0, -hazard.radius * 0.95);
    ctx.quadraticCurveTo(hazard.radius * 0.42, -hazard.radius * 0.2, 0, hazard.radius * 0.55);
    ctx.quadraticCurveTo(-hazard.radius * 0.42, -hazard.radius * 0.2, 0, -hazard.radius * 0.95);
    ctx.fill();
  } else if (hazard.kind === 'bladeWave') {
    const height = 128 * (1 - progress * 0.3);
    ctx.globalAlpha = 1 - progress * 0.5;
    ctx.translate(hazard.x, y);
    ctx.scale(hazard.facing ?? 1, 1);
    if (!richEffectsEnabled) {
      // Simplified: solid orange wave shape, no gradient. thousandArmCataclysm
      // spawns 14 of these — caching + simplifying cuts the biggest Stage 2 cost.
      ctx.fillStyle = 'rgba(251,146,60,.8)';
      ctx.beginPath();
      ctx.moveTo(-hazard.radius * 0.75, 0);
      ctx.quadraticCurveTo(-hazard.radius * 0.1, -height * 0.72, hazard.radius * 0.55, -height);
      ctx.quadraticCurveTo(hazard.radius * 0.15, -height * 0.42, hazard.radius * 0.8, -height * 0.18);
      ctx.quadraticCurveTo(hazard.radius * 0.2, -height * 0.1, -hazard.radius * 0.75, 0);
      ctx.closePath();
      ctx.fill();
      return;
    }
    const gradient = cachedGradient(ctx, 'hazard-blade-wave', () => {
      const g = ctx.createLinearGradient(0, 0, 0, -128);
      g.addColorStop(0, 'rgba(255,247,237,.95)');
      g.addColorStop(0.4, 'rgba(251,146,60,.9)');
      g.addColorStop(1, 'rgba(251,146,60,0)');
      return g;
    });
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(-hazard.radius * 0.75, 0);
    ctx.quadraticCurveTo(-hazard.radius * 0.1, -height * 0.72, hazard.radius * 0.55, -height);
    ctx.quadraticCurveTo(hazard.radius * 0.15, -height * 0.42, hazard.radius * 0.8, -height * 0.18);
    ctx.quadraticCurveTo(hazard.radius * 0.2, -height * 0.1, -hazard.radius * 0.75, 0);
    ctx.closePath();
    ctx.fill();
  } else if (hazard.kind === 'shadowWave') {
    const height = 95 * (1 - progress * 0.25);
    ctx.globalAlpha = 1 - progress * 0.45;
    ctx.translate(hazard.x, y);
    ctx.scale(hazard.facing ?? 1, 1);
    if (!richEffectsEnabled) {
      // Simplified: a single solid violet-pink wave shape, no gradient, no shadow.
      ctx.fillStyle = 'rgba(192,38,211,.7)';
      ctx.beginPath();
      ctx.moveTo(-hazard.radius * 0.8, 0);
      ctx.quadraticCurveTo(-hazard.radius * 0.1, -height * 0.75, hazard.radius * 0.6, -height);
      ctx.quadraticCurveTo(hazard.radius * 0.1, -height * 0.4, hazard.radius * 0.2, -height * 0.12);
      ctx.quadraticCurveTo(-hazard.radius * 0.3, -height * 0.2, -hazard.radius * 0.8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(30,10,40,.5)';
      ctx.beginPath(); ctx.ellipse(0, 2, hazard.radius, 9, 0, 0, Math.PI * 2); ctx.fill();
      return;
    }
    const gradient = cachedGradient(ctx, 'hazard-shadow-wave', () => {
      const g = ctx.createLinearGradient(0, 0, 0, -95);
      g.addColorStop(0, 'rgba(190,24,93,.95)');
      g.addColorStop(0.55, 'rgba(192,38,211,.85)');
      g.addColorStop(1, 'rgba(192,38,211,0)');
      return g;
    });
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(-hazard.radius * 0.8, 0);
    ctx.quadraticCurveTo(-hazard.radius * 0.1, -height * 0.75, hazard.radius * 0.6, -height);
    ctx.quadraticCurveTo(hazard.radius * 0.1, -height * 0.4, hazard.radius * 0.2, -height * 0.12);
    ctx.quadraticCurveTo(-hazard.radius * 0.3, -height * 0.2, -hazard.radius * 0.8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(30,10,40,.5)';
    ctx.beginPath(); ctx.ellipse(0, 2, hazard.radius, 9, 0, 0, Math.PI * 2); ctx.fill();
  } else if (hazard.kind === 'dragonMaw') {
    ctx.globalAlpha = 1 - progress * 0.3;
    ctx.translate(hazard.x, y - 48);
    ctx.scale(hazard.facing ?? 1, 1);
    if (!richEffectsEnabled) {
      // Simplified: a single solid violet-magenta shape, no gradient, no shadow, no teeth.
      ctx.fillStyle = 'rgba(192,38,211,.8)';
      ctx.beginPath();
      ctx.moveTo(-115, -6);
      ctx.quadraticCurveTo(-20, -38, 62, -26);
      ctx.quadraticCurveTo(96, -18, 98, -4);
      ctx.lineTo(74, 2);
      ctx.lineTo(94, 10);
      ctx.quadraticCurveTo(70, 30, 10, 26);
      ctx.quadraticCurveTo(-60, 20, -115, 8);
      ctx.closePath();
      ctx.fill();
      return;
    }
    const body = cachedGradient(ctx, 'hazard-dragon-maw', () => {
      const g = ctx.createLinearGradient(-110, 0, 90, 0);
      g.addColorStop(0, 'rgba(76,29,149,0)');
      g.addColorStop(0.45, 'rgba(147,51,234,.75)');
      g.addColorStop(0.8, 'rgba(219,39,119,.95)');
      g.addColorStop(1, 'rgba(251,113,133,.95)');
      return g;
    });
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-115, -6);
    ctx.quadraticCurveTo(-20, -38, 62, -26);
    ctx.quadraticCurveTo(96, -18, 98, -4);
    ctx.lineTo(74, 2);
    ctx.lineTo(94, 10);
    ctx.quadraticCurveTo(70, 30, 10, 26);
    ctx.quadraticCurveTo(-60, 20, -115, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fdf4ff';
    ctx.shadowColor = '#e879f9';
    ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.arc(58, -12, 5, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,237,213,.9)';
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(66 + i * 8, -2);
      ctx.lineTo(70 + i * 8, 9);
      ctx.lineTo(74 + i * 8, -2);
      ctx.closePath();
      ctx.fill();
    }
  } else if (hazard.kind === 'stormTrail') {
    ctx.globalAlpha = 1 - progress * 0.3;
    ctx.fillStyle = 'rgba(46,16,101,.85)';
    ctx.beginPath(); ctx.ellipse(hazard.x, y, hazard.radius, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(139,92,246,.8)';
    ctx.beginPath(); ctx.ellipse(hazard.x, y - 2, hazard.radius * 0.8, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ddd6fe';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#a855f7';
    ctx.shadowBlur = 8;
    if (richEffectsEnabled) {
      for (let i = 0; i < 4; i += 1) {
        const sx = hazard.x - hazard.radius * 0.6 + i * hazard.radius * 0.4;
        const flicker = Math.abs(Math.sin(hazard.time * 17 + i * 2.4 + hazard.x));
        ctx.beginPath();
        ctx.moveTo(sx, y - 2);
        ctx.lineTo(sx + 8, y - 10 - flicker * 12);
        ctx.lineTo(sx - 5, y - 16 - flicker * 10);
        ctx.stroke();
      }
    }
    ctx.shadowBlur = 0;
  } else if (hazard.kind === 'abyssalVortex') {
    ctx.globalAlpha = 0.85;
    ctx.translate(hazard.x, y);
    if (!richEffectsEnabled) {
      // Simplified: a single violet-filled cone, no gradient, no shadow, no arms.
      ctx.fillStyle = 'rgba(139,92,246,.6)';
      ctx.beginPath();
      ctx.moveTo(-hazard.radius * 0.8, 0);
      ctx.lineTo(-26, -118);
      ctx.lineTo(26, -118);
      ctx.lineTo(hazard.radius * 0.8, 0);
      ctx.closePath();
      ctx.fill();
      return;
    }
    const cone = cachedGradient(ctx, 'hazard-vortex-cone', () => {
      const g = ctx.createLinearGradient(0, 0, 0, -120);
      g.addColorStop(0, 'rgba(76,29,149,.75)');
      g.addColorStop(1, 'rgba(76,29,149,.15)');
      return g;
    });
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(-hazard.radius * 0.8, 0);
    ctx.lineTo(-26, -118);
    ctx.lineTo(26, -118);
    ctx.lineTo(hazard.radius * 0.8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#a855f7';
    ctx.shadowBlur = 10;
    for (let arm = 0; arm < 3; arm += 1) {
      const spin = hazard.time * 7 + arm * ((Math.PI * 2) / 3);
      ctx.beginPath();
      for (let i = 0; i <= 10; i += 1) {
        const t = i / 10;
        const angle = spin + t * 4.2;
        const rr = 8 + t * (hazard.radius * 0.62);
        const px = Math.cos(angle) * rr;
        const py = -8 - t * 96;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fdf4ff';
    ctx.beginPath(); ctx.arc(0, -10, 6 + Math.sin(hazard.time * 9) * 1.5, 0, Math.PI * 2); ctx.fill();
  } else if (hazard.kind === 'stormOrb') {
    ctx.globalAlpha = 1 - progress * 0.35;
    ctx.translate(hazard.x, y - 56);
    if (!richEffectsEnabled) {
      // Simplified: a single solid-violet circle, no gradient, no shadow, no arcs.
      ctx.fillStyle = 'rgba(168,85,247,.7)';
      ctx.beginPath(); ctx.arc(0, 0, hazard.radius * 1.5, 0, Math.PI * 2); ctx.fill();
      return;
    }
    const halo = cachedGradient(ctx, 'hazard-storm-halo', () => {
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, hazard.radius * 1.5);
      g.addColorStop(0, 'rgba(253,244,255,.95)');
      g.addColorStop(0.35, 'rgba(192,132,252,.8)');
      g.addColorStop(1, 'rgba(168,85,247,0)');
      return g;
    });
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, hazard.radius * 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e9d5ff';
    ctx.lineWidth = 2.5;
    for (let arm = 0; arm < 2; arm += 1) {
      const a0 = hazard.time * 8 + arm * Math.PI;
      ctx.beginPath();
      ctx.arc(0, 0, hazard.radius * 0.85, a0, a0 + 2.1);
      ctx.stroke();
    }
  } else if (hazard.kind === 'obsidianRing') {
    ctx.globalAlpha = 1 - progress * 0.6;
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 6;
    if (richEffectsEnabled) {
      ctx.shadowColor = '#e11d48';
      ctx.shadowBlur = 12;
    }
    ctx.beginPath();
    ctx.ellipse(hazard.x, y, hazard.radius * (0.2 + progress * 0.8), 12 + progress * 18, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    if (richEffectsEnabled) {
      ctx.fillStyle = '#881337';
      for (let i = 0; i < 7; i += 1) {
        const sx = hazard.x + (i / 6 - 0.5) * hazard.radius * 1.7 * (0.3 + progress * 0.7);
        ctx.beginPath();
        ctx.moveTo(sx - 7, y);
        ctx.lineTo(sx, y - 16 - (i % 3) * 7);
        ctx.lineTo(sx + 7, y);
        ctx.closePath();
        ctx.fill();
      }
    }
  } else if (hazard.kind === 'obsidianSpike') {
    const rise = Math.sin(progress * Math.PI);
    ctx.globalAlpha = 1 - progress * 0.25;
    ctx.fillStyle = 'rgba(20,8,26,.9)';
    ctx.beginPath(); ctx.ellipse(hazard.x, y, hazard.radius, 12, 0, 0, Math.PI * 2); ctx.fill();
    if (!richEffectsEnabled) {
      // Simplified: a single dark-violet triangle spike, no stroke, no multi-spike.
      const spikeH = 105 * rise;
      ctx.fillStyle = '#4c1d95';
      ctx.beginPath();
      ctx.moveTo(hazard.x - 17, y);
      ctx.lineTo(hazard.x, y - spikeH);
      ctx.lineTo(hazard.x + 17, y);
      ctx.closePath();
      ctx.fill();
      return;
    }
    ctx.fillStyle = '#1c1424';
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2;
    for (const [offset, heightScale] of [[-0.45, 0.62], [0, 1], [0.45, 0.72]] as const) {
      const bx = hazard.x + offset * hazard.radius;
      const spikeH = 105 * heightScale * rise;
      ctx.beginPath();
      ctx.moveTo(bx - 17, y);
      ctx.lineTo(bx - 5, y - spikeH * 0.55);
      ctx.lineTo(bx + 2, y - spikeH);
      ctx.lineTo(bx + 10, y - spikeH * 0.5);
      ctx.lineTo(bx + 16, y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (hazard.kind === 'eclipseBolt') {
    ctx.globalAlpha = 1 - progress * 0.45;
    const topY = y - 280;
    const seed = hazard.x * 0.37;
    const boltPath = (): void => {
      for (let i = 0; i <= 6; i += 1) {
        const t = i / 6;
        const px = hazard.x + Math.sin(seed + t * 21 + hazard.time * 30) * 16 * (1 - t);
        const py = topY + (y - topY) * t;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
    };
    if (!richEffectsEnabled) {
      // Simplified: a single violet line, no shadow, no white overlay.
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 9;
      ctx.beginPath(); boltPath(); ctx.stroke();
      ctx.fillStyle = 'rgba(192,132,252,.5)';
      ctx.beginPath(); ctx.ellipse(hazard.x, y, hazard.radius, 12, 0, 0, Math.PI * 2); ctx.fill();
      return;
    }
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 9;
    ctx.shadowColor = '#a855f7';
    ctx.shadowBlur = 16;
    ctx.beginPath(); boltPath(); ctx.stroke();
    ctx.strokeStyle = '#fdf4ff';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); boltPath(); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(192,132,252,.5)';
    ctx.beginPath(); ctx.ellipse(hazard.x, y, hazard.radius, 12, 0, 0, Math.PI * 2); ctx.fill();
  } else if (hazard.kind === 'bloodWave') {
    const height = 155 * (1 - progress * 0.2);
    ctx.globalAlpha = 1 - progress * 0.4;
    ctx.translate(hazard.x, y);
    ctx.scale(hazard.facing ?? 1, 1);
    const gradient = cachedGradient(ctx, 'hazard-blood-wave', () => {
      const g = ctx.createLinearGradient(0, 0, 0, -155);
      g.addColorStop(0, 'rgba(255,237,237,.95)');
      g.addColorStop(0.35, 'rgba(244,63,94,.9)');
      g.addColorStop(0.75, 'rgba(159,18,57,.75)');
      g.addColorStop(1, 'rgba(159,18,57,0)');
      return g;
    });
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(-hazard.radius * 0.55, 0);
    ctx.quadraticCurveTo(-hazard.radius * 0.2, -height * 0.7, hazard.radius * 0.28, -height);
    ctx.quadraticCurveTo(hazard.radius * 0.42, -height * 0.4, hazard.radius * 0.3, -height * 0.1);
    ctx.quadraticCurveTo(hazard.radius * 0.05, -height * 0.18, -hazard.radius * 0.55, 0);
    ctx.closePath();
    ctx.fill();
  } else if (hazard.kind === 'bloodCrystal') {
    const rise = Math.sin(progress * Math.PI);
    ctx.globalAlpha = 1 - progress * 0.25;
    ctx.fillStyle = 'rgba(40,4,14,.9)';
    ctx.beginPath(); ctx.ellipse(hazard.x, y, hazard.radius, 12, 0, 0, Math.PI * 2); ctx.fill();
    const shardGrad = cachedGradient(ctx, 'hazard-blood-crystal', () => {
      const g = ctx.createLinearGradient(0, 0, 0, -118);
      g.addColorStop(0, '#881337');
      g.addColorStop(1, '#fb7185');
      return g;
    });
    if (richEffectsEnabled) {
      for (const [offset, heightScale] of [[-0.5, 0.6], [-0.12, 1], [0.3, 0.78], [0.55, 0.5]] as const) {
        const bx = hazard.x + offset * hazard.radius;
        const shardH = 118 * heightScale * rise;
        ctx.fillStyle = shardGrad;
        ctx.strokeStyle = '#fecdd3';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(bx - 13, y);
        ctx.lineTo(bx - 4, y - shardH * 0.55);
        ctx.lineTo(bx + 2, y - shardH);
        ctx.lineTo(bx + 9, y - shardH * 0.45);
        ctx.lineTo(bx + 12, y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
  } else if (hazard.kind === 'bloodBolt') {
    ctx.globalAlpha = 1 - progress * 0.45;
    const topY = y - 285;
    const seed = hazard.x * 0.53;
    const boltPath = (): void => {
      for (let i = 0; i <= 6; i += 1) {
        const t = i / 6;
        const px = hazard.x + Math.sin(seed + t * 19 + hazard.time * 34) * 15 * (1 - t);
        const py = topY + (y - topY) * t;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
    };
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 9;
    ctx.shadowColor = '#e11d48';
    ctx.shadowBlur = 16;
    if (richEffectsEnabled) {
      ctx.beginPath(); boltPath(); ctx.stroke();
    }
    ctx.strokeStyle = '#fff1f2';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); boltPath(); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(244,63,94,.5)';
    ctx.beginPath(); ctx.ellipse(hazard.x, y, hazard.radius, 12, 0, 0, Math.PI * 2); ctx.fill();
  } else if (hazard.kind === 'abyssRift') {
    ctx.globalAlpha = 0.9;
    ctx.translate(hazard.x, y);
    ctx.fillStyle = 'rgba(8,2,10,.92)';
    ctx.beginPath(); ctx.ellipse(0, 0, hazard.radius, hazard.radius * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 3.5;
    ctx.shadowColor = '#e11d48';
    ctx.shadowBlur = 12;
    const pulse = 1 + Math.sin(hazard.time * 8) * 0.06;
    ctx.beginPath();
    ctx.ellipse(0, 0, hazard.radius * pulse, hazard.radius * 0.3 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 2.5;
    if (richEffectsEnabled) {
      for (let arm = 0; arm < 3; arm += 1) {
        const spin = hazard.time * 5 + arm * ((Math.PI * 2) / 3);
        ctx.beginPath();
        for (let i = 0; i <= 9; i += 1) {
          const t = i / 9;
          const angle = spin + t * 3.6;
          const rr = 10 + t * (hazard.radius * 0.8);
          const px = Math.cos(angle) * rr;
          const py = Math.sin(angle) * rr * 0.3;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    }
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffe4e6';
    ctx.beginPath(); ctx.ellipse(0, 0, 7, 3, 0, 0, Math.PI * 2); ctx.fill();
  } else if (hazard.kind === 'venomCrystal') {
    // Cracked stone impact + erupting jagged purple-magenta venom spikes.
    const rise = progress < 0.25 ? progress / 0.25 : 1 - (progress - 0.25) / 0.75 * 0.35;
    ctx.globalAlpha = progress < 0.75 ? 0.96 : (1 - progress) * 3.8;
    ctx.fillStyle = 'rgba(18,5,30,.72)';
    ctx.beginPath();
    ctx.ellipse(hazard.x, y + 2, hazard.radius * 0.95, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d946ef';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(hazard.x + i * 8, y + 2);
      ctx.lineTo(hazard.x + i * (hazard.radius * 0.38), y + (i % 2 ? 12 : -10));
      ctx.stroke();
    }
    const spikeGrad = cachedGradient(ctx, 'hazard-venom-crystal', () => {
      const g = ctx.createLinearGradient(0, 0, 0, -98);
      g.addColorStop(0, '#1e0a2f');
      g.addColorStop(0.45, '#a21caf');
      g.addColorStop(1, '#f5d0fe');
      return g;
    });
    if (richEffectsEnabled) {
      const spikes = [-0.62, -0.3, 0, 0.32, 0.64];
      spikes.forEach((off, idx) => {
        const sx = hazard.x + off * hazard.radius;
        const sh = (idx === 2 ? 98 : idx % 2 === 1 ? 74 : 52) * Math.max(0.15, rise);
        const sw = idx === 2 ? 18 : 13;
        ctx.fillStyle = spikeGrad;
        ctx.shadowColor = '#d946ef';
        ctx.shadowBlur = idx === 2 ? 16 : 8;
        ctx.beginPath();
        ctx.moveTo(sx - sw, y + 2);
        ctx.lineTo(sx - sw * 0.25, y - sh * 0.78);
        ctx.lineTo(sx + (idx - 2) * 4, y - sh);
        ctx.lineTo(sx + sw * 0.4, y - sh * 0.55);
        ctx.lineTo(sx + sw, y + 2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fae8ff';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      });
    }
    ctx.shadowBlur = 0;
  } else if (hazard.kind === 'shadowWeb') {
    // Sticky glowing violet-white silk floor trap ring + dark purple mist.
    const fade = progress > 0.85 ? (1 - progress) / 0.15 : 1;
    const pulse = 0.92 + Math.sin(hazard.time * 5) * 0.08;
    ctx.save();
    ctx.translate(hazard.x, y);
    ctx.scale(1, 0.34);
    ctx.globalAlpha = 0.78 * fade;
    const mist = cachedGradient(ctx, 'hazard-shadow-web', () => {
      const g = ctx.createRadialGradient(0, 0, 6, 0, 0, hazard.radius * 1.15);
      g.addColorStop(0, 'rgba(88,28,135,.55)');
      g.addColorStop(0.65, 'rgba(30,8,48,.38)');
      g.addColorStop(1, 'rgba(30,8,48,0)');
      return g;
    });
    ctx.fillStyle = mist;
    ctx.beginPath();
    ctx.arc(0, 0, hazard.radius * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = hazard.snareTriggered ? '#f43f5e' : '#f3e8ff';
    ctx.shadowColor = '#d946ef';
    ctx.shadowBlur = 10;
    ctx.lineWidth = 2;
    for (let ring = 0.38; ring <= 1.01; ring += 0.31) {
      ctx.beginPath();
      ctx.arc(0, 0, hazard.radius * ring * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (richEffectsEnabled) {
      for (let spoke = 0; spoke < 8; spoke += 1) {
        const a = (spoke / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * hazard.radius * pulse, Math.sin(a) * hazard.radius * pulse);
        ctx.stroke();
      }
    }
    ctx.restore();
  } else if (hazard.kind === 'ambushRing') {
    // Upward toxic magenta venom splash & crimson flash on emergence.
    const splash = (1 - progress);
    ctx.globalAlpha = splash * 0.95;
    ctx.fillStyle = 'rgba(18,3,30,.82)';
    ctx.beginPath();
    ctx.ellipse(hazard.x, y, hazard.radius, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d946ef';
    ctx.lineWidth = 6;
    ctx.shadowColor = '#d946ef';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.ellipse(hazard.x, y, hazard.radius * (0.4 + progress * 0.75), 18 + progress * 24, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = -3; i <= 3; i += 1) {
      const px = hazard.x + i * (hazard.radius * 0.24) + i * progress * 14;
      const ph = (88 + (3 - Math.abs(i)) * 26) * Math.sin(Math.min(1, progress * 1.4) * Math.PI * 0.5);
      ctx.fillStyle = i % 2 === 0 ? '#e879f9' : '#f43f5e';
      ctx.beginPath();
      ctx.moveTo(px - 8, y);
      ctx.quadraticCurveTo(px, y - ph * 1.2, px + 8, y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  } else if (hazard.kind === 'crimsonCrossWave') {
    // Wide intersecting crimson & electric magenta crescent scythe waves with dark core.
    const dir = hazard.facing ?? -1;
    ctx.save();
    ctx.translate(hazard.x, y - 48);
    ctx.scale(dir, 1);
    ctx.globalAlpha = 1 - progress * 0.65;
    const drawArc = (color: string, width: number, tilt: number) => {
      ctx.save();
      ctx.rotate(tilt);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      if (richEffectsEnabled) {
        ctx.shadowColor = color;
        ctx.shadowBlur = 14;
      }
      ctx.beginPath();
      ctx.arc(-18, 0, hazard.radius * 0.96, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
      ctx.restore();
    };
    drawArc('#0f0314', 18, 0.24);
    drawArc('#f43f5e', 11, 0.24);
    drawArc('#e879f9', 8, -0.24);
    drawArc('#fff1f2', 3, 0.02);
    ctx.restore();
  } else if (hazard.kind === 'cataclysmX') {
    // Massive screen-wide crimson-violet X-cleave finale.
    const flash = 1 - progress;
    ctx.save();
    ctx.fillStyle = `rgba(10,1,18,${flash * 0.55})`;
    ctx.fillRect(-viewExtraHalf(), 0, activeViewWidth, GAME_HEIGHT);
    ctx.globalAlpha = flash;
    const slash = (x1: number, y1: number, x2: number, y2: number, color: string, width: number) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      if (richEffectsEnabled) {
        ctx.shadowColor = color;
        ctx.shadowBlur = 24;
      }
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    };
    const w = 18 + flash * 46;
    slash(-20 - viewExtraHalf(), -20, activeViewWidth + 20 - viewExtraHalf(), GAME_HEIGHT + 20, '#09020f', w + 18);
    slash(activeViewWidth + 20 - viewExtraHalf(), -20, -20 - viewExtraHalf(), GAME_HEIGHT + 20, '#09020f', w + 18);
    slash(-20 - viewExtraHalf(), -20, activeViewWidth + 20 - viewExtraHalf(), GAME_HEIGHT + 20, '#d946ef', w);
    slash(activeViewWidth + 20 - viewExtraHalf(), -20, -20 - viewExtraHalf(), GAME_HEIGHT + 20, '#f43f5e', w);
    slash(-20 - viewExtraHalf(), -20, activeViewWidth + 20 - viewExtraHalf(), GAME_HEIGHT + 20, '#fff1f2', w * 0.28);
    slash(activeViewWidth + 20 - viewExtraHalf(), -20, -20 - viewExtraHalf(), GAME_HEIGHT + 20, '#fae8ff', w * 0.28);
    ctx.restore();
  } else if (hazard.kind === 'cursedShockwave') {
    ctx.globalAlpha = (1 - progress) * 0.85;
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.ellipse(hazard.x, y, hazard.radius * Math.max(0.05, progress), 80 * progress, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 11; i += 1) {
      const x = hazard.x + (i / 10 - 0.5) * GAME_WIDTH * progress;
      const height = 45 + (i % 3) * 22;
      ctx.fillStyle = i % 2 ? '#fb923c' : '#a855f7';
      ctx.beginPath();
      ctx.moveTo(x - 12, y);
      ctx.lineTo(x, y - height);
      ctx.lineTo(x + 12, y);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawBossHazards(ctx: CanvasRenderingContext2D, state: GameState): void {
  // Two passes over the live array (no per-frame filter allocations);
  // safe zones still render on top.
  for (let i = 0; i < state.bossHazards.length; i += 1) {
    const hazard = state.bossHazards[i];
    if (hazard.kind !== 'safeZone') drawBossHazard(ctx, hazard);
  }
  for (let i = 0; i < state.bossHazards.length; i += 1) {
    const hazard = state.bossHazards[i];
    if (hazard.kind === 'safeZone') drawSafeZone(ctx, hazard);
  }
}

function drawAsuraTelegraph(ctx: CanvasRenderingContext2D, enemy: EnemyStateData, attack: BossAttackState): void {
  const progress = clamp(attack.time / attack.windup, 0, 1);
  const ground = groundY(enemy.lane);
  ctx.save();
  if (attack.kind === 'twinFlurry' && attack.time < attack.windup) {
    const cx = enemy.x + attack.facing * 72;
    const cy = ground - 88;
    ctx.globalAlpha = cueAlpha(0.45 + progress * 0.5);
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy - 34); ctx.lineTo(cx + 34, cy + 34);
    ctx.moveTo(cx + 34, cy - 34); ctx.lineTo(cx - 34, cy + 34);
    ctx.stroke();
    ctx.globalAlpha = cueAlpha(0.25 + progress * 0.3);
    ctx.fillStyle = 'rgba(244,63,94,.16)';
    ctx.beginPath();
    ctx.ellipse(enemy.x + attack.facing * 80, ground, 105, 24, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (attack.kind === 'chainSnare' && attack.time < attack.windup) {
    const startX = clamp(enemy.x + attack.facing * 36, 40, GAME_WIDTH - 40);
    const endX = clamp(enemy.x + attack.facing * 748, 40, GAME_WIDTH - 40);
    const yChain = ground - 54;
    ctx.globalAlpha = cueAlpha(0.5 + progress * 0.45);
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 4;
    ctx.setLineDash([16, 10]);
    ctx.beginPath();
    ctx.moveTo(startX, yChain - 8);
    ctx.quadraticCurveTo((startX + endX) / 2, yChain + 16, endX, yChain - 8);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#fdba74';
    const chainDotCount = richEffectsEnabled ? 7 : 3;
    for (let i = 0; i < chainDotCount; i += 1) {
      const t = i / (chainDotCount - 1);
      const x = startX + (endX - startX) * t;
      const sag = Math.sin(t * Math.PI) * 16;
      ctx.beginPath();
      ctx.arc(x, yChain - 8 + sag, 3 + progress * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (attack.kind === 'brazierVolley' && attack.time < attack.windup) {
    ctx.fillStyle = '#fb923c';
    const arcCount = richEffectsEnabled ? 11 : 5;
    for (let i = 0; i < arcCount; i += 1) {
      const t = i / (arcCount - 1);
      const x = enemy.x + (attack.targetX - enemy.x) * t;
      const y = (ground - 120) + (groundY(attack.targetLane) - 8 - (ground - 120)) * t - Math.sin(t * Math.PI) * 64;
      ctx.globalAlpha = cueAlpha((0.25 + progress * 0.65) * (1 - t * 0.4));
      ctx.beginPath();
      ctx.arc(x, y, 2.5 + progress * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (attack.kind === 'ashTempest' && attack.time < attack.windup) {
    ctx.globalAlpha = cueAlpha(0.4 + progress * 0.45);
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(enemy.x, ground - 8, 85 + progress * 45, 22 + progress * 10, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (attack.kind === 'titansShatter' && attack.time < attack.windup) {
    ctx.globalAlpha = cueAlpha(0.4 + progress * 0.4);
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(enemy.x + attack.facing * 85, ground, 75 + progress * 30, 22, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (attack.kind === 'thousandArmCataclysm' && attack.time < attack.windup) {
    const p = clamp(attack.time / attack.windup, 0, 1);
    ctx.globalAlpha = cueAlpha(0.4 + p * 0.45);
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(GAME_WIDTH / 2, groundY(1), 110 + p * 65, 30 + p * 14, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(GAME_WIDTH / 2 - 150, groundY(1)); ctx.lineTo(GAME_WIDTH / 2 + 150, groundY(1));
    ctx.moveTo(GAME_WIDTH / 2, groundY(1) - 42); ctx.lineTo(GAME_WIDTH / 2, groundY(1) + 42);
    ctx.stroke();
  }
  ctx.restore();
}


function drawDragonOniTelegraph(ctx: CanvasRenderingContext2D, enemy: EnemyStateData, attack: BossAttackState, elapsed: number): void {
  if (attack.time >= attack.windup) return;
  const progress = clamp(attack.time / attack.windup, 0, 1);
  ctx.save();
  const laneStrip = (x1: number, x2: number, lane: number): void => {
    const y = groundY(lane);
    const cx = (x1 + x2) / 2;
    const rx = Math.max(24, Math.abs(x2 - x1) / 2);
    ctx.globalAlpha = cueAlpha(0.22 + progress * 0.35);
    ctx.fillStyle = 'rgba(192,132,252,.16)';
    ctx.beginPath();
    ctx.ellipse(cx, y, rx, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = cueAlpha(0.5 + progress * 0.45);
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cx, y, rx, 20, 0, 0, Math.PI * 2);
    ctx.stroke();
  };
  const groundMarker = (x: number, lane: number, radius: number): void => {
    const y = groundY(lane);
    ctx.globalAlpha = cueAlpha(0.3 + progress * 0.45);
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y, radius, Math.max(12, radius * 0.24), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = cueAlpha(0.14 + progress * 0.2);
    ctx.fillStyle = 'rgba(232,121,249,.14)';
    ctx.fill();
  };

  if (attack.kind === 'shadowGlaiveCrescent') {
    laneStrip(enemy.x, clamp(enemy.x + attack.facing * 300, 40, GAME_WIDTH - 40), enemy.lane);
  } else if (attack.kind === 'draconicMaw') {
    laneStrip(enemy.x + attack.facing * 40, clamp(enemy.x + attack.facing * 750, 40, GAME_WIDTH - 40), enemy.lane);
  } else if (attack.kind === 'stormGlaiveDive') {
    const pulse = 0.55 + Math.sin(elapsed * 14) * 0.3;
    ctx.globalAlpha = cueAlpha(0.35 + progress * 0.4);
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 9]);
    ctx.beginPath();
    ctx.moveTo(enemy.x, groundY(enemy.lane) - 120);
    ctx.lineTo(attack.targetX, groundY(attack.targetLane) - 6);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = cueAlpha(pulse);
    groundMarker(attack.targetX, attack.targetLane, 72);
  } else if (attack.kind === 'twinVortex') {
    groundMarker(GAME_WIDTH / 3, attack.targetLane, 165);
    groundMarker((GAME_WIDTH * 2) / 3, attack.targetLane, 165);
  } else if (attack.kind === 'obsidianFangs') {
    groundMarker(enemy.x, enemy.lane, 195);
    if (richEffectsEnabled) {
      for (const offset of [-420, -280, -140, 140, 280, 420]) {
        groundMarker(clamp(enemy.x + offset, 50, GAME_WIDTH - 50), enemy.lane, 56);
      }
    }
  } else if (attack.kind === 'crescentEclipse') {
    const dir = attack.targetX >= GAME_WIDTH / 2 ? 1 : -1;
    laneStrip(GAME_WIDTH / 2, clamp(GAME_WIDTH / 2 + dir * 720, 40, GAME_WIDTH - 40), attack.targetLane);
    laneStrip(GAME_WIDTH / 2, clamp(GAME_WIDTH / 2 + dir * 720, 40, GAME_WIDTH - 40), attack.targetLane === 1 ? 0 : 1);
    groundMarker(GAME_WIDTH / 2, 1, 235);
    if (richEffectsEnabled) {
      for (const offset of [-170, 0, 170]) {
        groundMarker(clamp(attack.targetX + offset, 50, GAME_WIDTH - 50), attack.targetLane, 48);
      }
    }
  }
  ctx.restore();
}


function drawDemonGodTelegraph(ctx: CanvasRenderingContext2D, enemy: EnemyStateData, attack: BossAttackState, _elapsed: number): void {
  if (attack.time >= attack.windup) return;
  const progress = clamp(attack.time / attack.windup, 0, 1);
  ctx.save();
  const groundMarker = (x: number, lane: number, radius: number): void => {
    const y = groundY(lane);
    ctx.globalAlpha = cueAlpha(0.3 + progress * 0.45);
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y, radius, Math.max(12, radius * 0.24), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = cueAlpha(0.14 + progress * 0.2);
    ctx.fillStyle = 'rgba(244,63,94,.14)';
    ctx.fill();
  };
  const laneStrip = (x1: number, x2: number, lane: number): void => {
    groundMarker((x1 + x2) / 2, lane, Math.max(24, Math.abs(x2 - x1) / 2));
  };

  if (attack.kind === 'abyssalGlide') {
    laneStrip(enemy.x, clamp(enemy.x + attack.facing * 300, 40, GAME_WIDTH - 40), enemy.lane);
  } else if (attack.kind === 'bloodMoonCrescent') {
    groundMarker(enemy.x + attack.facing * 110, enemy.lane, 215);
    laneStrip(enemy.x + attack.facing * 60, clamp(enemy.x + attack.facing * 720, 40, GAME_WIDTH - 40), enemy.lane);
  } else if (attack.kind === 'judgmentPlunge') {
    ctx.globalAlpha = cueAlpha(0.35 + progress * 0.4);
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 9]);
    ctx.beginPath();
    ctx.moveTo(enemy.x, groundY(enemy.lane) - 200);
    ctx.lineTo(attack.targetX, groundY(attack.targetLane) - 6);
    ctx.stroke();
    ctx.setLineDash([]);
    groundMarker(attack.targetX, attack.targetLane, 300);
  } else if (attack.kind === 'crimsonBarrage') {
    if (richEffectsEnabled) {
      for (const offset of [-190, 0, 190]) {
        groundMarker(clamp(attack.targetX + offset, 50, GAME_WIDTH - 50), attack.targetLane, 46);
      }
    }
  } else if (attack.kind === 'abyssRiftSnare') {
    groundMarker(attack.targetX, attack.targetLane, 150);
  } else if (attack.kind === 'bloodEclipseCataclysm') {
    groundMarker(GAME_WIDTH / 2, 1, 235);
    groundMarker(170, 1, 48);
    groundMarker(790, 1, 48);
  }
  ctx.restore();
}

function drawArachnidTelegraph(ctx: CanvasRenderingContext2D, enemy: EnemyStateData, attack: BossAttackState, _elapsed: number): void {
  if (attack.time >= attack.windup) return;
  const progress = clamp(attack.time / attack.windup, 0, 1);
  ctx.save();
  const groundMarker = (x: number, lane: number, radius: number, color = '#d946ef'): void => {
    const y = groundY(lane);
    ctx.globalAlpha = cueAlpha(0.3 + progress * 0.48);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y, radius, Math.max(12, radius * 0.24), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = cueAlpha(0.14 + progress * 0.22);
    ctx.fillStyle = color === '#f43f5e' ? 'rgba(244,63,94,.16)' : 'rgba(217,70,239,.18)';
    ctx.fill();
  };

  if (attack.kind === 'skitteringRush') {
    const endX = clamp(enemy.x + attack.facing * 420, 40, GAME_WIDTH - 40);
    ctx.globalAlpha = cueAlpha(0.42 + progress * 0.45);
    ctx.strokeStyle = '#d946ef';
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.moveTo(enemy.x, groundY(enemy.lane) + 8);
    ctx.lineTo(endX, groundY(enemy.lane) + 8);
    ctx.stroke();
    ctx.setLineDash([]);
    groundMarker(endX, enemy.lane, 72, '#f43f5e');
  } else if (attack.kind === 'crossCleave') {
    groundMarker(clamp(enemy.x + attack.facing * 120, 40, GAME_WIDTH - 40), enemy.lane, 140, '#f43f5e');
  } else if (attack.kind === 'venomCrystalStomp') {
    groundMarker(enemy.x, enemy.lane, 155, '#d946ef');
    groundMarker(clamp(enemy.x - 180, 44, GAME_WIDTH - 44), enemy.lane, 56, '#c084fc');
    groundMarker(clamp(enemy.x + 180, 44, GAME_WIDTH - 44), enemy.lane, 56, '#c084fc');
  } else if (attack.kind === 'shadowSilkSnare') {
    ctx.globalAlpha = cueAlpha(0.45 + progress * 0.4);
    ctx.strokeStyle = '#f3e8ff';
    ctx.lineWidth = 2;
    for (const offset of [-140, 0, 140]) {
      ctx.beginPath();
      ctx.moveTo(enemy.x, groundY(enemy.lane) - 65);
      ctx.lineTo(clamp(attack.targetX + offset, 60, GAME_WIDTH - 60), groundY(attack.targetLane));
      ctx.stroke();
    }
  } else if (attack.kind === 'subterraneanAmbush') {
    groundMarker(enemy.x, enemy.lane, 95, '#9333ea');
  } else if (attack.kind === 'abyssalBroodCataclysm') {
    // Glowing outer crystal seams converging inward + explicit center-safe cue arrows.
    ctx.globalAlpha = cueAlpha(0.25 + progress * 0.45);
    ctx.strokeStyle = '#e9d5ff';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 6; i += 1) {
      const yTop = 20 + i * 36;
      ctx.beginPath();
      ctx.moveTo(0, yTop);
      ctx.quadraticCurveTo(GAME_WIDTH / 2, yTop + 140 * progress, GAME_WIDTH, yTop);
      ctx.stroke();
    }
    for (const side of [-1, 1]) {
      groundMarker(GAME_WIDTH / 2 + side * (415 - progress * 200), 1, 80, '#d946ef');
      // Inward arrows pointing players toward the glowing SAFE center zone.
      ctx.globalAlpha = cueAlpha(0.55 + progress * 0.35);
      ctx.strokeStyle = '#5eead4';
      ctx.lineWidth = 3;
      const ax = GAME_WIDTH / 2 + side * 210;
      const ay = groundY(1);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax - side * 44, ay);
      ctx.moveTo(ax - side * 30, ay - 11);
      ctx.lineTo(ax - side * 44, ay);
      ctx.lineTo(ax - side * 30, ay + 11);
      ctx.stroke();
    }
  }
  ctx.restore();
}


/**
 * `#rrggbb` + alpha -> `rgba(...)`. Telegraph pools fade to zero at the rim, so
 * they need a colour whose alpha can be animated without a parse per frame.
 */
/**
 * Wind-up cue opacity multiplier. The procedural cue is the cold-cache safety net;
 * once the attack's painted skill sheet has decoded the overlay is already
 * telegraphing the wind-up, so the geometry is drawn at this scale rather than
 * competing with it. 1 = full strength (no art, or no asset library at all).
 */
const PAINTED_TELEGRAPH_CUE_SCALE = 0.42;
let telegraphCueScale = 1;

/** Apply the wind-up cue scale to a literal alpha. */
function cueAlpha(alpha: number): number {
  return alpha * telegraphCueScale;
}

function inkAlpha(hex: string, alpha: number): string {
  const v = parseInt(hex.slice(1), 16);
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${(v >> 16) & 255},${(v >> 8) & 255},${v & 255},${a.toFixed(3)})`;
}

/**
 * Kitsune telegraphs: the ground geometry her damage beats actually land on.
 *
 * Every other boss gets a procedural wind-up cue from
 * `drawBossGroundTelegraphs`; Kitsune's six skill sheets were the *only* thing
 * painting one, and `drawKitsuneAttackAtlasEffects` has no procedural fallback
 * (its frames 1-3 are the telegraph). On a cold cache — or a missing sheet —
 * her wind-up therefore painted nothing at all, while the damage beats below
 * still ran: a `phantomThrust` fan, `mirageAmbush` clones and a `kitsuneRequiem`
 * detonation are hazards or plain distance checks and hit regardless of art.
 * This paints the same ground truth the simulation will use, so the cue never
 * depends on the sheets; the atlas overlay still draws on top of it.
 */
function drawKitsuneTelegraph(ctx: CanvasRenderingContext2D, enemy: EnemyStateData, attack: BossAttackState): void {
  if (attack.time >= attack.windup) return;
  const progress = clamp(attack.time / attack.windup, 0, 1);
  const pulse = 0.5 + Math.sin(attack.time * 18) * 0.5;
  const ground = groundY(enemy.lane);
  ctx.save();
  // Ground danger marker. A pale additive ring on its own is invisible against
  // Kitsune's bright moonlit backdrop, so the cue is built the way every
  // readable AoE marker is: a dark plate that kills the backdrop underneath, a
  // charge fill that grows as the wind-up runs out, a saturated rim, and a soft
  // additive glow outside it. shadowBlur is neutered on the battle canvas, so
  // the glow comes from the gradient.
  const ring = (x: number, lane: number, radius: number, color: string, strength: number): void => {
    const y = groundY(lane);
    const ry = Math.max(14, radius * 0.26);
    const charge = 0.35 + progress * 0.5;
    ctx.save();
    // 1. Soft dark pool: without this the cue washes out on a bright backdrop.
    // Feathered rather than a hard plate so it reads as shadow, not as a decal.
    ctx.translate(x, y);
    ctx.scale(1, ry / radius);
    const shade = ctx.createRadialGradient(0, 0, radius * 0.3, 0, 0, radius * 1.18);
    shade.addColorStop(0, 'rgba(4,6,14,.86)');
    shade.addColorStop(0.72, 'rgba(4,6,14,.62)');
    shade.addColorStop(1, 'rgba(4,6,14,0)');
    ctx.globalAlpha = cueAlpha(Math.min(1, 0.85 * strength));
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    // 2. Charge fill, swelling toward the hit.
    ctx.globalAlpha = cueAlpha(Math.min(1, (0.16 + progress * 0.3) * strength));
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, radius * (0.22 + progress * 0.78), ry * (0.22 + progress * 0.78), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. Additive glow pool, squashed onto the ground plane.
    ctx.save();
    ctx.globalCompositeOperation = additiveOp();
    ctx.translate(x, y);
    ctx.scale(1, ry / radius);
    const pool = ctx.createRadialGradient(0, 0, radius * 0.08, 0, 0, radius);
    pool.addColorStop(0, inkAlpha(color, 0.34 * strength * (0.72 + pulse * 0.28)));
    pool.addColorStop(0.7, inkAlpha(color, 0.13 * strength));
    pool.addColorStop(1, inkAlpha(color, 0));
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 4. Saturated rim, three rings so it holds up when the fight is busy.
    ctx.save();
    for (const [scale, width, gain] of [[1, 4.5, 1], [0.78, 2, 0.5], [0.46, 1.4, 0.32]] as const) {
      ctx.globalAlpha = cueAlpha(Math.min(1, charge * strength * gain));
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.ellipse(x, y, radius * scale, ry * scale, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  };
  const laneMarks = (x: number, facing: number, reach: number): void => {
    // Five-fold thrust: lanes -1..+1 fan out from her, the centre lane lands first.
    ctx.globalAlpha = cueAlpha(0.3 + progress * 0.45);
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    for (const offset of [-1, -0.5, 0, 0.5, 1]) {
      const laneY = groundY(clamp(enemy.lane + offset, 0, 2));
      const tx = clamp(x + facing * reach, 40, GAME_WIDTH - 40);
      // Fan line out to the lane, then a short tick so the target lane reads.
      ctx.moveTo(x, groundY(enemy.lane));
      ctx.lineTo(tx, laneY);
      ctx.moveTo(tx, laneY);
      ctx.lineTo(tx + facing * 26, laneY);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  };

  if (attack.kind === 'spiritMistDash') {
    // She glides 640px/s along `facing` for the whole active window; the hit is
    // `|dx| < 190` once she is 0.16s in, so the cue is the lane she will sweep.
    const reach = 190 + 640 * 0.34;
    const x0 = enemy.x;
    const x1 = clamp(enemy.x + attack.facing * reach, 40, GAME_WIDTH - 40);
    ctx.globalAlpha = cueAlpha(0.16 + progress * 0.3);
    ctx.fillStyle = 'rgba(186,230,253,.22)';
    ctx.beginPath();
    ctx.ellipse((x0 + x1) / 2, ground, Math.abs(x1 - x0) / 2 + 46, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = cueAlpha(0.4 + progress * 0.45);
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse((x0 + x1) / 2, ground, Math.abs(x1 - x0) / 2 + 46, 30, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Arrow toward the lane she drifts to (max 2.4 lanes/s during the glide).
    const ty = groundY(clamp(attack.targetLane, 0, 2));
    ctx.globalAlpha = cueAlpha(0.5 + progress * 0.4);
    ctx.beginPath();
    ctx.moveTo(x1 - attack.facing * 30, ty - 15);
    ctx.lineTo(x1, ty);
    ctx.lineTo(x1 - attack.facing * 30, ty + 15);
    ctx.stroke();
  } else if (attack.kind === 'phantomThrust') {
    // 215px hit at active 0, then a five-fold fan out to 120+4*44 = 296px.
    laneMarks(enemy.x + attack.facing * 30, attack.facing, 296);
    ring(enemy.x + attack.facing * 120, enemy.lane, 96, '#7dd3fc', 0.85);
  } else if (attack.kind === 'foxFireSpire') {
    // Two pillars on the target lane: `targetX` at 0.35s, +195 ahead at 1.0s.
    ring(attack.targetX, attack.targetLane, 60, '#7dd3fc', 1);
    ring(clamp(attack.targetX + attack.facing * 195, 50, GAME_WIDTH - 50), attack.targetLane, 60, '#7dd3fc', 0.6);
  } else if (attack.kind === 'mirageAmbush') {
    // Two clones at targetX ± 135, then her real strike at targetX - facing*150.
    ring(clamp(attack.targetX - KITSUNE_CLONE_OFFSET, 40, GAME_WIDTH - 40), attack.targetLane, 62, '#bae6fd', 0.75);
    ring(clamp(attack.targetX + KITSUNE_CLONE_OFFSET, 40, GAME_WIDTH - 40), attack.targetLane, 62, '#bae6fd', 0.75);
    ring(clamp(attack.targetX - attack.facing * 150, 40, GAME_WIDTH - 40), attack.targetLane, 96, '#fb7185', 1);
  } else if (attack.kind === 'wispBarrage') {
    // Six homing wisps leave her at 0.44s intervals; each wisp telegraphs
    // itself, so the cue here is her launch point.
    ring(enemy.x, enemy.lane, 88 + pulse * 12, '#7dd3fc', 0.9);
    ctx.globalAlpha = cueAlpha(0.45 + progress * 0.4);
    ctx.fillStyle = '#bae6fd';
    for (const side of [-1, 1]) {
      const sx = clamp(enemy.x + side * 44, 40, GAME_WIDTH - 40);
      ctx.beginPath();
      ctx.arc(sx, groundY(clamp(enemy.lane + side * 0.35, 0, 2)) - 40, 5 + progress * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (attack.kind === 'kitsuneRequiem') {
    // Center detonation: foxFirePillar r=150 at 1.15s, then obsidianRing r=240.
    const cx = GAME_WIDTH / 2;
    const cy = groundY(1);
    ctx.globalAlpha = cueAlpha(0.16 + progress * 0.3);
    ctx.fillStyle = 'rgba(12,18,34,.5)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 250, 74, 0, 0, Math.PI * 2);
    ctx.fill();
    ring(cx, 1, 150, '#fb7185', 1);
    ring(cx, 1, 240, '#7dd3fc', 0.55 + pulse * 0.25);
    // Spirit surges come in from both edges of all three lanes.
    ctx.globalAlpha = cueAlpha(0.3 + progress * 0.35);
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 3;
    ctx.setLineDash([16, 12]);
    ctx.beginPath();
    for (const lane of [0, 1, 2]) {
      const y = groundY(lane);
      ctx.moveTo(60, y);
      ctx.lineTo(cx - 250, y);
      ctx.moveTo(GAME_WIDTH - 60, y);
      ctx.lineTo(cx + 250, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

/** Kurokage telegraphs: gold-seal ground markers for each of his seven skills. */
export function drawKurokageTelegraph(ctx: CanvasRenderingContext2D, enemy: EnemyStateData, attack: BossAttackState, elapsed: number): void {
  if (attack.time >= attack.windup) return;
  const progress = clamp(attack.time / attack.windup, 0, 1);
  ctx.save();
  const groundMarker = (x: number, lane: number, radius: number): void => {
    const y = groundY(lane);
    ctx.globalAlpha = cueAlpha(0.3 + progress * 0.45);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y, radius, Math.max(12, radius * 0.24), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = cueAlpha(0.14 + progress * 0.2);
    ctx.fillStyle = 'rgba(251,191,36,.14)';
    ctx.fill();
  };

  if (attack.kind === 'twinFlameEdict') {
    // Two flame orbs: mark the target lane and an adjacent lane.
    groundMarker(attack.targetX, attack.targetLane, 60);
    groundMarker(attack.targetX, (attack.targetLane + 1) % 3, 60);
  } else if (attack.kind === 'tempestEclipse') {
    // Sweeping shockwaves across all lanes.
    for (let lane = 0; lane < 3; lane += 1) {
      groundMarker(enemy.x, lane, 90);
    }
  } else if (attack.kind === 'mirageSilkSnare') {
    // Silk webs on the player's lane and flanks.
    groundMarker(attack.targetX - 160, attack.targetLane, 60);
    groundMarker(attack.targetX, attack.targetLane, 60);
    groundMarker(attack.targetX + 160, attack.targetLane, 60);
  } else if (attack.kind === 'severingIaido') {
    // Blink target: a dashed line to where Kurokage will appear.
    ctx.globalAlpha = cueAlpha(0.35 + progress * 0.4);
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(enemy.x, groundY(enemy.lane) - 200);
    ctx.lineTo(attack.targetX, groundY(attack.targetLane) - 6);
    ctx.stroke();
    ctx.setLineDash([]);
    groundMarker(attack.targetX, attack.targetLane, 90);
  } else if (attack.kind === 'sovereignsDecree') {
    // Barrier aura around Kurokage.
    groundMarker(enemy.x, enemy.lane, 130);
  } else if (attack.kind === 'judgmentSixSeals') {
    // Arena-wide beam: mark all lanes, with the safe lane fainter.
    const safeLane = Math.floor(elapsed) % 3;
    for (let lane = 0; lane < 3; lane += 1) {
      ctx.globalAlpha = cueAlpha((0.2 + progress * 0.3) * (lane === safeLane ? 0.4 : 1));
      ctx.strokeStyle = lane === safeLane ? '#86efac' : '#fbbf24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(GAME_WIDTH / 2, groundY(lane), 130, 32, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (attack.kind === 'calamityConvergence') {
    // Three-beat gauntlet: mark the three beat lanes sequentially.
    for (let i = 0; i < 3; i += 1) {
      groundMarker(attack.targetX, i, 100);
    }
  }
  ctx.restore();
}

/**
 * Boss wind-up cues. Procedural by design — a dodge cue must never depend on an
 * image that may not have decoded (see `kurokageVfxFallback.test.ts` and
 * `bossHazardRender.test.ts`).
 *
 * When the attack's painted skill sheet *has* decoded, the overlay in
 * `drawBossAttackAtlasEffects` is already telegraphing the wind-up and the
 * procedural geometry only competes with it — so it is skipped. Without the
 * sheet, or without an asset library at all, the geometry is all there is and it
 * always draws.
 */
export function drawBossGroundTelegraphs(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  assets?: AssetLibrary,
): void {
  // True when the painted telegraph for this attack is actually on screen.
  const paintedTelegraph = (attack: BossAttackState): boolean => {
    if (!assets) return false;
    const atlas = bossAtlasForKind(attack.kind);
    if (!atlas) return false;
    return usableImage(assets.get(atlas.asset), atlas.width, atlas.height) !== undefined;
  };
  state.enemies.forEach((enemy) => {
    const attack = enemy.bossAttack;
    if (enemy.kind !== 'boss' || !attack) return;
    // Painted overlay present: keep the hitbox-accurate geometry, but quieten it
    // so the art reads. No art (or no asset library): full strength.
    telegraphCueScale = paintedTelegraph(attack) ? PAINTED_TELEGRAPH_CUE_SCALE : 1;
    if (enemy.bossId === 'inferno') { drawAsuraTelegraph(ctx, enemy, attack); return; }
    if (enemy.bossId === 'dragononi') { drawDragonOniTelegraph(ctx, enemy, attack, state.elapsed); return; }
    if (enemy.bossId === 'demongod') { drawDemonGodTelegraph(ctx, enemy, attack, state.elapsed); return; }
    if (enemy.bossId === 'kurokage') { drawKurokageTelegraph(ctx, enemy, attack, state.elapsed); return; }
    if (enemy.bossId === 'arachnid') { drawArachnidTelegraph(ctx, enemy, attack, state.elapsed); return; }
    if (enemy.bossId === 'kitsune') { drawKitsuneTelegraph(ctx, enemy, attack); return; }
    if (enemy.bossId !== 'samurai') return;
    const progress = clamp(attack.time / attack.windup, 0, 1);
    ctx.save();
    if (attack.kind === 'kanaboCleave' && attack.time < attack.windup) {
      const x = enemy.x + attack.facing * 72;
      ctx.globalAlpha = cueAlpha(0.35 + progress * 0.45);
      ctx.fillStyle = 'rgba(251,113,133,.22)';
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x, groundY(enemy.lane), 105, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (attack.kind === 'corruptedCharge' && attack.time < attack.windup) {
      ctx.globalAlpha = cueAlpha(0.45 + progress * 0.4);
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 3;
      ctx.setLineDash([14, 10]);
      ctx.beginPath();
      ctx.moveTo(enemy.x, groundY(enemy.lane) + 12);
      ctx.lineTo(enemy.x + attack.facing * GAME_WIDTH * 0.6, groundY(enemy.lane) + 12);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let i = 0; i < 4; i += 1) {
        ctx.fillStyle = 'rgba(168,162,158,.35)';
        ctx.beginPath();
        ctx.arc(enemy.x - attack.facing * i * 24, groundY(enemy.lane) - 8, 12 + i * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (attack.kind === 'shrineSlammer' && !attack.hit) {
      ctx.globalAlpha = cueAlpha(0.35 + progress * 0.4);
      ctx.fillStyle = 'rgba(20,5,35,.42)';
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(attack.targetX, groundY(attack.targetLane), 150, 30 + progress * 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(attack.targetX - 170, groundY(attack.targetLane));
      ctx.lineTo(attack.targetX + 170, groundY(attack.targetLane));
      ctx.stroke();
    } else if (attack.kind === 'hellFlameGroundPound' && attack.time < attack.windup) {
      ctx.globalAlpha = cueAlpha(0.4 + progress * 0.4);
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(enemy.x, groundY(enemy.lane), 75 + progress * 35, 24, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (attack.kind === 'demonicCyclone' && attack.time < attack.windup) {
      ctx.globalAlpha = cueAlpha(0.55 + progress * 0.35);
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(enemy.x, groundY(enemy.lane) -60, 82 + progress * 30, state.elapsed * 12, state.elapsed * 12 + Math.PI * 1.5);
      ctx.stroke();
    } else if (attack.kind === 'cataclysmicShatter' && !attack.hit) {
      ctx.globalAlpha = cueAlpha(0.45 + progress * 0.4);
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(GAME_WIDTH / 2, groundY(1), 95 + progress * 35, 28, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(GAME_WIDTH / 2 - 110, groundY(1));
      ctx.lineTo(GAME_WIDTH / 2 + 110, groundY(1));
      ctx.moveTo(GAME_WIDTH / 2, groundY(1) - 35);
      ctx.lineTo(GAME_WIDTH / 2, groundY(1) + 35);
      ctx.stroke();
    }
    ctx.restore();
  });
  telegraphCueScale = 1;
}

function drawDemonicFlames(ctx: CanvasRenderingContext2D, size: number, elapsed: number, cyclone: boolean): void {
  ctx.save();
  ctx.shadowColor = '#a855f7';
  ctx.shadowBlur = 18;
  const flame = (x: number, y: number, scale: number): void => {
    const flicker = Math.sin(elapsed * 16 + x) * 8;
    ctx.fillStyle = '#a855f7';
    ctx.beginPath();
    ctx.moveTo(x - 10 * scale, y);
    ctx.lineTo(x - 4 * scale, y - 30 * scale);
    ctx.lineTo(x + flicker * 0.25, y - (48 + flicker) * scale);
    ctx.lineTo(x + 9 * scale, y - 25 * scale);
    ctx.lineTo(x + 12 * scale, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.moveTo(x - 4 * scale, y);
    ctx.lineTo(x + flicker * 0.15, y - 28 * scale);
    ctx.lineTo(x + 5 * scale, y);
    ctx.closePath();
    ctx.fill();
  };
  flame(-size * 0.23, -size * 0.78, 0.8);
  flame(size * 0.23, -size * 0.78, 0.8);
  flame(size * 0.36, -size * 0.25, 1.1);
  if (cyclone) {
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, -size * 0.42, size * 0.68, size * 0.22, elapsed * 8, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** Asura's white-hot war flames, lit once the shackles shatter in phase 2. */
function drawDragonOniStormArcs(ctx: CanvasRenderingContext2D, size: number, elapsed: number): void {
  ctx.save();
  ctx.strokeStyle = '#c084fc';
  ctx.lineWidth = 2.5;
  ctx.shadowColor = '#a855f7';
  ctx.shadowBlur = 12;
  const arc = (x: number, y: number, seed: number): void => {
    const reach = (0.5 + 0.5 * Math.sin(elapsed * 11 + seed * 7.3)) * 46 + 12;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(elapsed * 23 + seed) * 14, y - reach * 0.55);
    ctx.lineTo(x + Math.cos(elapsed * 19 + seed * 2) * 20, y - reach);
    ctx.stroke();
  };
  arc(-size * 0.3, -size * 0.62, 1);
  arc(size * 0.28, -size * 0.66, 2);
  arc(size * 0.05, -size * 0.8, 3);
  ctx.restore();
}

function drawDemonGodStormArcs(ctx: CanvasRenderingContext2D, size: number, elapsed: number): void {
  ctx.save();
  ctx.strokeStyle = '#fb7185';
  ctx.lineWidth = 2.5;
  ctx.shadowColor = '#e11d48';
  ctx.shadowBlur = 12;
  const arc = (x: number, y: number, seed: number): void => {
    const reach = (0.5 + 0.5 * Math.sin(elapsed * 12 + seed * 6.1)) * 52 + 12;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(elapsed * 21 + seed) * 15, y - reach * 0.55);
    ctx.lineTo(x + Math.cos(elapsed * 17 + seed * 2) * 22, y - reach);
    ctx.stroke();
  };
  arc(-size * 0.32, -size * 0.6, 1);
  arc(size * 0.3, -size * 0.64, 2);
  arc(-size * 0.05, -size * 0.82, 3);
  ctx.restore();
}

function drawAsuraFlames(ctx: CanvasRenderingContext2D, size: number, elapsed: number): void {
  ctx.save();
  ctx.shadowColor = '#fb923c';
  ctx.shadowBlur = 20;
  const flame = (x: number, y: number, scale: number): void => {
    const flicker = Math.sin(elapsed * 17 + x * 0.7) * 9;
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.moveTo(x - 13 * scale, y);
    ctx.lineTo(x - 5 * scale, y - 34 * scale);
    ctx.lineTo(x + flicker * 0.3, y - (56 + flicker) * scale);
    ctx.lineTo(x + 10 * scale, y - 28 * scale);
    ctx.lineTo(x + 14 * scale, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(x - 6 * scale, y);
    ctx.lineTo(x + flicker * 0.15, y - 32 * scale);
    ctx.lineTo(x + 7 * scale, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff7ed';
    ctx.beginPath();
    ctx.moveTo(x - 2.5 * scale, y);
    ctx.lineTo(x + flicker * 0.1, y - 16 * scale);
    ctx.lineTo(x + 3 * scale, y);
    ctx.closePath();
    ctx.fill();
  };
  flame(-size * 0.34, -size * 0.8, 0.85);
  flame(size * 0.34, -size * 0.8, 0.85);
  flame(-size * 0.46, -size * 0.42, 1.1);
  flame(size * 0.46, -size * 0.42, 1.1);
  flame(0, -size * 0.96, 1.0);
  ctx.restore();
}

/**
 * Kitsune's six supplied skill sheets, played over her procedural telegraphs.
 * Every sheet is 16 sequential frames authored as 1-3 telegraph / 4-12 active /
 * 13-16 dissipation, so the telegraph maps onto the wind-up and the rest onto the
 * active window — that way the art lands on the frames the SB_B05 damage beats use.
 * Anchors come from each sheet's measured alpha bottom/centre (see HANDOVER §3C2).
 */
function drawKitsuneAttackAtlasEffects(ctx: CanvasRenderingContext2D, state: GameState, assets: AssetLibrary): void {
  state.enemies.forEach((enemy) => {
    if (enemy.kind !== 'boss' || enemy.bossId !== 'kitsune' || enemy.dead) return;
    const attack = enemy.bossAttack;
    if (!attack) return;
    const active = attack.time - attack.windup;
    const ground = groundY(enemy.lane);
    const place = (placement: Omit<BossAtlasPlacement, 'kind'>) =>
      drawBossAtlasFrame(ctx, assets, { ...placement, kind: attack.kind });
    const frame = active < 0
      ? Math.floor(clamp(attack.time / Math.max(attack.windup, 0.001), 0, 0.999) * 3)
      : 3 + Math.floor(clamp(active / Math.max(attack.duration - attack.windup, 0.001), 0, 0.999) * 13);
    const telegraph = active < 0;
    // Mobile/low FX budget: the supplied sheets are decorative overlays on
    // top of the procedural hazards that carry the actual hitboxes. At
    // 520-980px they are the largest single fill-rate item in the Kitsune
    // fight on Mali-class GPUs, so when rich effects are off they render at
    // 72% size (55% in the emergency-degrade floor). Glow-on/desktop is
    // pixel-identical to before.
    const fxScale = richEffectsEnabled ? 1 : ((state.fxParticleScale ?? 1) < 1 ? 0.55 : 0.72);

    if (attack.kind === 'spiritMistDash') {
      // Horizontal mist wake + ghost fox: rides the glide, mirrored by the dash.
      place({
        x: enemy.x - attack.facing * 46,
        y: ground,
        size: 520 * fxScale,
        frame,
        opacity: telegraph ? 0.5 : 0.92,
        facing: attack.facing,
        anchor: 0.82,
      });
    } else if (attack.kind === 'phantomThrust') {
      // Five-pronged naginata fan in front of her, centre on the thrust line.
      place({
        x: clamp(enemy.x + attack.facing * 96, 40, GAME_WIDTH - 40),
        y: ground,
        size: 540 * fxScale,
        frame,
        opacity: telegraph ? 0.45 : 0.92,
        facing: attack.facing,
        anchor: 0.8,
      });
    } else if (attack.kind === 'foxFireSpire') {
      // Ground-anchored pillar: sheet alpha bottom is 0.962 of the cell.
      place({
        x: attack.targetX,
        y: groundY(attack.targetLane),
        size: 560 * fxScale,
        frame,
        opacity: telegraph ? 0.6 : 0.95,
        anchor: 0.962,
      });
    } else if (attack.kind === 'mirageAmbush') {
      // Twin clone cross-slash at the ambush point, at hunter chest height.
      place({
        x: attack.targetX,
        y: groundY(attack.targetLane),
        size: 560 * fxScale,
        frame,
        opacity: telegraph ? 0.45 : 0.92,
        facing: attack.facing,
        anchor: 0.66,
      });
    } else if (attack.kind === 'wispBarrage') {
      // Orb + curved ribbon around her while the six homing wisps launch.
      place({
        x: enemy.x,
        y: ground,
        size: 480 * fxScale,
        frame,
        opacity: telegraph ? 0.55 : 0.9,
        facing: attack.facing,
        anchor: 0.8,
      });
    } else if (attack.kind === 'kitsuneRequiem') {
      // Screen-centre cataclysm: ring sits on the lane, vortex fills the stage.
      place({
        x: GAME_WIDTH / 2,
        y: groundY(attack.targetLane),
        size: 980 * fxScale,
        frame,
        opacity: telegraph ? 0.6 : 0.96,
        anchor: 0.984,
      });
    }
  });
}

/** Asura's supplied VFX sheets, played over the procedural telegraphs/damage hazards. */
function drawAsuraAttackAtlasEffects(ctx: CanvasRenderingContext2D, state: GameState, assets: AssetLibrary): void {
  state.enemies.forEach((enemy) => {
    if (enemy.kind !== 'boss' || enemy.bossId !== 'inferno' || enemy.dead) return;
    const attack = enemy.bossAttack;
    if (!attack) return;
    const active = attack.time - attack.windup;
    const ground = groundY(enemy.lane);
    const place = (placement: Omit<BossAtlasPlacement, 'kind'>, kind: AsuraBossAttackKind) =>
      drawBossAtlasFrame(ctx, assets, { ...placement, kind });
    if (attack.kind === 'twinFlurry') {
      const x = enemy.x + attack.facing * 55;
      if (active < 0) {
        place({ x, y: ground, size: 300, frame: bossAtlasFrame(attack.time, attack.windup, 0, 2), opacity: 0.35 + clamp(attack.time / attack.windup, 0, 1) * 0.55, facing: attack.facing, anchor: 0.62 }, 'twinFlurry');
      } else {
        place({ x, y: ground, size: 360, frame: bossAtlasFrame(active, attack.duration - attack.windup, 3, 15), opacity: 0.92, facing: attack.facing, anchor: 0.68 }, 'twinFlurry');
      }
    } else if (attack.kind === 'chainSnare') {
      const startX = clamp(enemy.x + attack.facing * 36, 40, GAME_WIDTH - 40);
      const endX = clamp(enemy.x + attack.facing * 748, 40, GAME_WIDTH - 40);
      const centerX = (startX + endX) / 2;
      const span = Math.abs(endX - startX);
      if (active < 0) {
        place({ x: enemy.x, y: ground, size: 290, frame: bossAtlasFrame(attack.time, attack.windup, 0, 2), opacity: 0.5, facing: attack.facing, anchor: 0.6 }, 'chainSnare');
      } else if (attack.hit || active < 0.95) {
        place({ x: centerX, y: ground - 54, size: span, frame: bossAtlasFrame(active, 0.9, 3, 12), opacity: 0.95, facing: attack.facing, anchor: 0.5, heightScale: 0.34 }, 'chainSnare');
      } else {
        place({ x: centerX, y: ground, size: span * 0.92, frame: bossAtlasFrame(active - 0.95, Math.max(0.1, attack.duration - attack.windup - 0.95), 13, 15), opacity: 0.85, facing: attack.facing, anchor: 0.85, heightScale: 0.4 }, 'chainSnare');
      }
    } else if (attack.kind === 'brazierVolley') {
      if (active < 0) {
        place({ x: enemy.x, y: ground, size: 250, frame: bossAtlasFrame(attack.time, attack.windup, 0, 2), opacity: 0.55, facing: attack.facing, anchor: 0.65 }, 'brazierVolley');
      } else if (active < 0.75) {
        place({ x: enemy.x + attack.facing * 50, y: ground - attack.airHeight - 105, size: 300, frame: bossAtlasFrame(active, 0.75, 3, 7), opacity: 0.92, facing: attack.facing, anchor: 0.55 }, 'brazierVolley');
      }
      if (richEffectsEnabled) {
        state.bossHazards.forEach((hazard) => {
          if (hazard.kind !== 'magmaSpear') return;
          const local = hazard.time - hazard.delay;
          const hy = groundY(Math.max(0, hazard.lane));
          if (local < 0) {
            place({ x: hazard.x, y: hy, size: 155, frame: bossAtlasFrame(hazard.time, hazard.delay, 8, 10), opacity: 0.9, anchor: 0.88 }, 'brazierVolley');
          } else if (local < hazard.duration) {
            place({ x: hazard.x, y: hy, size: 215, frame: bossAtlasFrame(local, hazard.duration, 11, 15), opacity: 0.95, anchor: 0.82 }, 'brazierVolley');
          }
        });
      }
    } else if (attack.kind === 'ashTempest') {
      if (active < 0) {
        place({ x: enemy.x, y: ground, size: 320, frame: bossAtlasFrame(attack.time, attack.windup, 0, 2), opacity: 0.5, anchor: 0.7 }, 'ashTempest');
      } else {
        place({ x: enemy.x, y: ground, size: 400, frame: bossAtlasFrame(active, attack.duration - attack.windup, 3, 11), opacity: 0.92, anchor: 0.72 }, 'ashTempest');
      }
    } else if (attack.kind === 'titansShatter') {
      if (active < 0) {
        place({ x: enemy.x + attack.facing * 70, y: ground, size: 240, frame: 0, opacity: 0.5, facing: attack.facing, anchor: 0.75 }, 'titansShatter');
      }
      if (richEffectsEnabled) {
        state.bossHazards.forEach((hazard) => {
          if (hazard.kind !== 'magmaGeyser' || hazard.radius > 100) return;
          const local = hazard.time - hazard.delay;
          const hy = groundY(Math.max(0, hazard.lane));
          if (local < 0) {
            place({ x: hazard.x, y: hy, size: 200, frame: bossAtlasFrame(hazard.time, hazard.delay, 0, 5), opacity: 0.95, anchor: 0.55 }, 'titansShatter');
          } else if (local < hazard.duration) {
            place({ x: hazard.x, y: hy, size: 240, frame: bossAtlasFrame(local, hazard.duration, 6, 15), opacity: 0.95, anchor: 0.9 }, 'titansShatter');
          }
        });
      }
    } else if (attack.kind === 'thousandArmCataclysm') {
      if (active < 0) {
        place({ x: GAME_WIDTH / 2, y: groundY(1), size: 560, frame: bossAtlasFrame(attack.time, attack.windup, 0, 2), opacity: 0.3 + clamp(attack.time / attack.windup, 0, 1) * 0.6, anchor: 0.6 }, 'thousandArmCataclysm');
      } else if (active < 3.2) {
        const firstWave = active < 1.8;
        const waveActive = firstWave ? active - 0.3 : active - 1.8;
        place({ x: GAME_WIDTH / 2, y: groundY(attack.targetLane) - 62, size: 940, frame: bossAtlasFrame(Math.max(0, waveActive), 1.2, 3, 7), opacity: 0.92, facing: firstWave ? 1 : -1, anchor: 0.5, heightScale: 0.46 }, 'thousandArmCataclysm');
      } else {
        place({ x: GAME_WIDTH / 2, y: groundY(1), size: 640, frame: bossAtlasFrame(active - 3.2, Math.max(0.1, attack.duration - attack.windup - 3.2), 8, 15), opacity: 0.95, anchor: 0.62 }, 'thousandArmCataclysm');
      }
    }
  });
}


function drawDragonOniAttackAtlasEffects(ctx: CanvasRenderingContext2D, state: GameState, assets: AssetLibrary): void {
  state.enemies.forEach((enemy) => {
    if (enemy.kind !== 'boss' || enemy.bossId !== 'dragononi' || enemy.dead) return;
    const attack = enemy.bossAttack;
    if (!attack) return;
    const active = attack.time - attack.windup;
    const ground = groundY(enemy.lane);
    const place = (placement: Omit<BossAtlasPlacement, 'kind'>, kind: DragonOniBossAttackKind) =>
      drawBossAtlasFrame(ctx, assets, { ...placement, kind });

    if (attack.kind === 'shadowGlaiveCrescent') {
      const x = enemy.x + attack.facing * 65;
      if (active < 0) {
        place({ x, y: ground, size: 300, frame: bossAtlasFrame(attack.time, attack.windup, 0, 2), opacity: 0.4 + clamp(attack.time / attack.windup, 0, 1) * 0.5, facing: attack.facing, anchor: 0.62 }, 'shadowGlaiveCrescent');
      } else {
        place({ x, y: ground, size: 385, frame: bossAtlasFrame(active, attack.duration - attack.windup, 3, 15), opacity: 0.95, facing: attack.facing, anchor: 0.64 }, 'shadowGlaiveCrescent');
      }
    } else if (attack.kind === 'draconicMaw') {
      const x = enemy.x + attack.facing * 90;
      if (active < 0) {
        place({ x, y: ground - 70, size: 300, frame: bossAtlasFrame(attack.time, attack.windup, 0, 2), opacity: 0.45 + clamp(attack.time / attack.windup, 0, 1) * 0.5, facing: attack.facing, anchor: 0.55 }, 'draconicMaw');
      } else if (active < 0.85) {
        place({ x: x + attack.facing * 80, y: ground - 72, size: 440, frame: bossAtlasFrame(active, 0.85, 3, 12), opacity: 0.97, facing: attack.facing, anchor: 0.52 }, 'draconicMaw');
      } else {
        place({ x: x + attack.facing * 80, y: ground - 72, size: 440, frame: bossAtlasFrame(active - 0.85, 0.4, 13, 15), opacity: 0.85, facing: attack.facing, anchor: 0.52 }, 'draconicMaw');
      }
    } else if (attack.kind === 'stormGlaiveDive') {
      if (active < 0) {
        place({ x: enemy.x, y: ground - 120, size: 265, frame: bossAtlasFrame(attack.time, attack.windup, 0, 2), opacity: 0.5 + clamp(attack.time / attack.windup, 0, 1) * 0.45, facing: attack.facing, anchor: 0.5 }, 'stormGlaiveDive');
      } else if (active < 0.45) {
        const progress = clamp(active / 0.45, 0, 1);
        const diveX = attack.startX + (attack.targetX - attack.startX) * progress;
        const diveLane = attack.startLane + (attack.targetLane - attack.startLane) * progress;
        place({ x: diveX, y: groundY(diveLane) - attack.airHeight - 90, size: 410, frame: bossAtlasFrame(active, 0.45, 3, 8), opacity: 0.97, facing: Math.sign(attack.targetX - attack.startX) || attack.facing, anchor: 0.5 }, 'stormGlaiveDive');
      } else if (active < 1.0) {
        place({ x: attack.targetX, y: groundY(attack.targetLane), size: 385, frame: bossAtlasFrame(active - 0.45, 0.55, 9, 15), opacity: 0.95, facing: attack.facing, anchor: 0.82 }, 'stormGlaiveDive');
      }
    } else if (attack.kind === 'twinVortex') {
      if (active < 0) {
        for (const fraction of [0.33, 0.66]) {
          place({ x: GAME_WIDTH * fraction, y: groundY(attack.targetLane), size: 285, frame: bossAtlasFrame(attack.time, attack.windup, 0, 2), opacity: 0.55, anchor: 0.82 }, 'twinVortex');
        }
      } else if (richEffectsEnabled) {
        state.bossHazards.forEach((hazard) => {
          if (hazard.kind !== 'abyssalVortex') return;
          place({ x: hazard.x, y: groundY(Math.max(0, hazard.lane)), size: 325, frame: bossAtlasFrame(hazard.time, hazard.duration, 3, 13), opacity: 0.95, anchor: 0.85 }, 'twinVortex');
        });
      }
    } else if (attack.kind === 'obsidianFangs') {
      if (active < 0) {
        place({ x: enemy.x, y: ground, size: 430, frame: bossAtlasFrame(attack.time, attack.windup, 0, 3), opacity: 0.55 + clamp(attack.time / attack.windup, 0, 1) * 0.4, anchor: 0.88 }, 'obsidianFangs');
      } else if (richEffectsEnabled) {
        state.bossHazards.forEach((hazard) => {
          if (hazard.kind !== 'obsidianSpike') return;
          const local = hazard.time - hazard.delay;
          const hy = groundY(Math.max(0, hazard.lane));
          if (local < 0) {
            place({ x: hazard.x, y: hy, size: 205, frame: bossAtlasFrame(hazard.time, hazard.delay, 0, 3), opacity: 0.9, anchor: 0.9 }, 'obsidianFangs');
          } else if (local < hazard.duration) {
            place({ x: hazard.x, y: hy, size: 265, frame: bossAtlasFrame(local, hazard.duration, 4, 15), opacity: 0.97, anchor: 0.9 }, 'obsidianFangs');
          }
        });
      }
    } else if (attack.kind === 'crescentEclipse') {
      if (active < 0) {
        place({ x: GAME_WIDTH / 2, y: groundY(1), size: 500, frame: bossAtlasFrame(attack.time, attack.windup, 0, 2), opacity: 0.35 + clamp(attack.time / attack.windup, 0, 1) * 0.6, anchor: 0.66 }, 'crescentEclipse');
      } else if (richEffectsEnabled) {
        state.bossHazards.forEach((hazard) => {
          if (hazard.kind !== 'eclipseBolt') return;
          const local = hazard.time - hazard.delay;
          const hy = groundY(Math.max(0, hazard.lane));
          if (local < 0) {
            place({ x: hazard.x, y: hy, size: 300, frame: bossAtlasFrame(hazard.time, hazard.delay, 0, 2), opacity: 0.9, anchor: 0.98 }, 'crescentEclipse');
          } else if (local < hazard.duration) {
            place({ x: hazard.x, y: hy, size: 365, frame: bossAtlasFrame(local, hazard.duration, 3, 7), opacity: 1, anchor: 0.98 }, 'crescentEclipse');
          }
        });
      }
      if (active >= 4.1) {
        place({ x: GAME_WIDTH / 2, y: groundY(1), size: 650, frame: bossAtlasFrame(active - 4.1, 0.5, 8, 14), opacity: 0.97, anchor: 0.85 }, 'crescentEclipse');
      }
    }
  });
}


function drawDemonGodAttackAtlasEffects(ctx: CanvasRenderingContext2D, state: GameState, assets: AssetLibrary): void {
  state.enemies.forEach((enemy) => {
    if (enemy.kind !== 'boss' || enemy.bossId !== 'demongod' || enemy.dead) return;
    const attack = enemy.bossAttack;
    if (!attack) return;
    const active = attack.time - attack.windup;
    const ground = groundY(enemy.lane);
    const place = (placement: Omit<BossAtlasPlacement, 'kind'>, kind: DemonGodBossAttackKind) =>
      drawBossAtlasFrame(ctx, assets, { ...placement, kind });

    if (attack.kind === 'abyssalGlide') {
      const x = enemy.x + attack.facing * 50;
      if (active < 0) {
        place({ x, y: ground, size: 300, frame: bossAtlasFrame(attack.time, attack.windup, 0, 2), opacity: 0.4 + clamp(attack.time / attack.windup, 0, 1) * 0.5, facing: attack.facing, anchor: 0.66 }, 'abyssalGlide');
      } else {
        place({ x, y: ground, size: 380, frame: bossAtlasFrame(active, attack.duration - attack.windup, 3, 15), opacity: 0.95, facing: attack.facing, anchor: 0.66 }, 'abyssalGlide');
      }
    } else if (attack.kind === 'bloodMoonCrescent') {
      const x = enemy.x + attack.facing * 80;
      if (active < 0) {
        place({ x, y: ground, size: 330, frame: bossAtlasFrame(attack.time, attack.windup, 0, 2), opacity: 0.45 + clamp(attack.time / attack.windup, 0, 1) * 0.5, facing: attack.facing, anchor: 0.68 }, 'bloodMoonCrescent');
      } else if (active < 0.9) {
        place({ x, y: ground, size: 450, frame: bossAtlasFrame(active, 0.9, 3, 11), opacity: 0.97, facing: attack.facing, anchor: 0.7 }, 'bloodMoonCrescent');
      } else {
        place({ x: x + attack.facing * 200, y: ground, size: 400, frame: bossAtlasFrame(active - 0.9, 0.5, 12, 15), opacity: 0.85, facing: attack.facing, anchor: 0.8 }, 'bloodMoonCrescent');
      }
    } else if (attack.kind === 'judgmentPlunge') {
      if (active < 0) {
        place({ x: enemy.x, y: ground - attack.airHeight - 110, size: 300, frame: bossAtlasFrame(attack.time, attack.windup, 0, 2), opacity: 0.5 + clamp(attack.time / attack.windup, 0, 1) * 0.45, facing: attack.facing, anchor: 0.5 }, 'judgmentPlunge');
      } else if (active < 0.35) {
        place({ x: enemy.x, y: ground - attack.airHeight - 90, size: 350, frame: bossAtlasFrame(active, 0.35, 3, 7), opacity: 0.97, facing: attack.facing, anchor: 0.5 }, 'judgmentPlunge');
      }
      if (richEffectsEnabled) {
        state.bossHazards.forEach((hazard) => {
          if (hazard.kind !== 'bloodCrystal') return;
          const local = hazard.time - hazard.delay;
          const hy = groundY(Math.max(0, hazard.lane));
          if (local < 0) {
            place({ x: hazard.x, y: hy, size: 200, frame: bossAtlasFrame(hazard.time, hazard.delay, 0, 3), opacity: 0.9, anchor: 0.92 }, 'judgmentPlunge');
          } else if (local < hazard.duration) {
            place({ x: hazard.x, y: hy, size: 245, frame: bossAtlasFrame(local, hazard.duration, 8, 15), opacity: 0.97, anchor: 0.92 }, 'judgmentPlunge');
          }
        });
      }
    } else if (attack.kind === 'crimsonBarrage') {
      if (active < 0) {
        place({ x: enemy.x, y: ground - 60, size: 320, frame: bossAtlasFrame(attack.time, attack.windup, 0, 2), opacity: 0.5 + clamp(attack.time / attack.windup, 0, 1) * 0.45, facing: attack.facing, anchor: 0.6 }, 'crimsonBarrage');
      }
      if (richEffectsEnabled) {
        state.bossHazards.forEach((hazard) => {
          if (hazard.kind !== 'bloodBolt') return;
          const local = hazard.time - hazard.delay;
          const hy = groundY(Math.max(0, hazard.lane));
          if (local < 0) {
            place({ x: hazard.x, y: hy, size: 270, frame: bossAtlasFrame(hazard.time, hazard.delay, 0, 2), opacity: 0.9, anchor: 1 }, 'crimsonBarrage');
          } else if (local < hazard.duration) {
            place({ x: hazard.x, y: hy, size: 340, frame: bossAtlasFrame(local, hazard.duration, 3, 9), opacity: 1, anchor: 1 }, 'crimsonBarrage');
          }
        });
      }
    } else if (attack.kind === 'abyssRiftSnare') {
      if (active < 0) {
        place({ x: attack.targetX, y: groundY(attack.targetLane), size: 300, frame: bossAtlasFrame(attack.time, attack.windup, 0, 3), opacity: 0.55 + clamp(attack.time / attack.windup, 0, 1) * 0.4, anchor: 0.9 }, 'abyssRiftSnare');
      } else if (active < 1.05) {
        place({ x: attack.targetX, y: groundY(attack.targetLane), size: 350, frame: bossAtlasFrame(active, 1.05, 4, 10), opacity: 0.97, anchor: 0.9 }, 'abyssRiftSnare');
      } else if (active < 1.55) {
        place({ x: attack.targetX, y: groundY(attack.targetLane), size: 390, frame: bossAtlasFrame(active - 1.05, 0.5, 11, 15), opacity: 0.97, anchor: 0.9 }, 'abyssRiftSnare');
      }
    } else if (attack.kind === 'bloodEclipseCataclysm') {
      if (active < 0) {
        place({ x: GAME_WIDTH / 2, y: groundY(1), size: 520, frame: bossAtlasFrame(attack.time, attack.windup, 0, 2), opacity: 0.35 + clamp(attack.time / attack.windup, 0, 1) * 0.6, anchor: 0.72 }, 'bloodEclipseCataclysm');
      } else if (richEffectsEnabled) {
        state.bossHazards.forEach((hazard) => {
          if (hazard.kind !== 'bloodBolt') return;
          const local = hazard.time - hazard.delay;
          const hy = groundY(Math.max(0, hazard.lane));
          const pillar = hazard.radius > 100;
          if (local < 0) {
            place({ x: hazard.x, y: hy, size: pillar ? 430 : 280, frame: bossAtlasFrame(hazard.time, hazard.delay, 0, 2), opacity: 0.9, anchor: 1 }, 'bloodEclipseCataclysm');
          } else if (local < hazard.duration) {
            place({ x: hazard.x, y: hy, size: pillar ? 530 : 350, frame: bossAtlasFrame(local, hazard.duration, 3, 8), opacity: 1, anchor: 1 }, 'bloodEclipseCataclysm');
          }
        });
      }
      if (active >= 2.8 && active < 3.9) {
        place({ x: GAME_WIDTH / 2, y: groundY(1), size: 700, frame: bossAtlasFrame(active - 2.8, 1.1, 9, 12), opacity: 0.95, anchor: 0.88 }, 'bloodEclipseCataclysm');
      } else if (active >= 3.9) {
        place({ x: GAME_WIDTH / 2, y: groundY(1), size: 680, frame: bossAtlasFrame(active - 3.9, Math.max(0.1, attack.duration - attack.windup - 3.9), 13, 15), opacity: 0.95, anchor: 0.92 }, 'bloodEclipseCataclysm');
      }
    }
  });
}

/** Arachnid's 4×4 skill VFX sheets (solid black background blended additively via 'screen'). */
function drawArachnidAttackAtlasEffects(ctx: CanvasRenderingContext2D, state: GameState, assets: AssetLibrary): void {
  const hasArachnid = state.enemies.some((enemy) => enemy.kind === 'boss' && enemy.bossId === 'arachnid' && !enemy.dead);
  if (!hasArachnid && !state.bossHazards.some((h) => h.kind === 'shadowWeb' || h.kind === 'venomCrystal' || h.kind === 'ambushRing' || h.kind === 'crimsonCrossWave' || h.kind === 'cataclysmX')) return;
  const place = (placement: Omit<BossAtlasPlacement, 'kind'>, kind: ArachnidBossAttackKind) =>
    drawBossAtlasFrame(ctx, assets, { ...placement, kind, additive: true });

  // Persistent / travelling Arachnid hazard VFX sheets.
  state.bossHazards.forEach((hazard) => {
    const local = hazard.time - hazard.delay;
    const hy = groundY(Math.max(0, hazard.lane));
    if (!richEffectsEnabled) return;
    if (hazard.kind === 'crimsonCrossWave' && local >= 0) {
      place({
        x: hazard.x,
        y: hy - 52,
        size: 190,
        frame: bossAtlasFrame(local, hazard.duration, 3, 11),
        opacity: 0.95 * (1 - clamp(local / hazard.duration, 0, 1) * 0.45),
        facing: hazard.facing ?? -1,
        anchor: 0.5,
      }, 'crossCleave');
    } else if (hazard.kind === 'venomCrystal') {
      if (local < 0) {
        place({ x: hazard.x, y: hy + 10, size: 175, frame: bossAtlasFrame(hazard.time, hazard.delay, 0, 2), opacity: 0.85, anchor: 0.85 }, 'venomCrystalStomp');
      } else {
        place({ x: hazard.x, y: hy + 10, size: 210, frame: bossAtlasFrame(local, hazard.duration, 3, 15), opacity: 0.96, anchor: 0.88 }, 'venomCrystalStomp');
      }
    } else if (hazard.kind === 'shadowWeb') {
      if (local < 0) {
        place({ x: hazard.x, y: hy, size: 140, frame: bossAtlasFrame(hazard.time, hazard.delay, 0, 4), opacity: 0.88, anchor: 0.55 }, 'shadowSilkSnare');
      } else if (local < hazard.duration - 0.65) {
        const pulseFrame = 5 + (Math.floor(hazard.time * 5) % 8);
        place({ x: hazard.x, y: hy, size: 170, frame: pulseFrame, opacity: hazard.snareTriggered ? 0.95 : 0.82, anchor: 0.5, heightScale: 0.48 }, 'shadowSilkSnare');
      } else {
        place({ x: hazard.x, y: hy, size: 170, frame: bossAtlasFrame(local - (hazard.duration - 0.65), 0.65, 13, 15), opacity: 0.78, anchor: 0.5, heightScale: 0.48 }, 'shadowSilkSnare');
      }
    } else if (hazard.kind === 'ambushRing') {
      if (local < 0) {
        place({ x: hazard.x, y: hy + 12, size: hazard.radius * 2.5, frame: bossAtlasFrame(hazard.time, hazard.delay, 0, 3), opacity: 0.92, anchor: 0.82 }, 'subterraneanAmbush');
      } else {
        place({ x: hazard.x, y: hy + 12, size: hazard.radius * 2.8, frame: bossAtlasFrame(local, hazard.duration, 4, 15), opacity: 0.96, anchor: 0.86 }, 'subterraneanAmbush');
      }
    } else if (hazard.kind === 'cataclysmX') {
      if (local < 0) {
        place({ x: GAME_WIDTH / 2, y: groundY(1) + 40, size: 780, frame: bossAtlasFrame(hazard.time, hazard.delay, 0, 2), opacity: 0.75, anchor: 0.65, heightScale: 0.68 }, 'abyssalBroodCataclysm');
      } else {
        place({ x: GAME_WIDTH / 2, y: groundY(1) + 120, size: 920, frame: bossAtlasFrame(local, hazard.duration, 8, 15), opacity: 1, anchor: 0.62, heightScale: 0.64 }, 'abyssalBroodCataclysm');
      }
    }
  });

  // Boss-anchored attack VFX sequences (S1–S6).
  state.enemies.forEach((enemy) => {
    if (enemy.kind !== 'boss' || enemy.bossId !== 'arachnid' || enemy.dead) return;
    const attack = enemy.bossAttack;
    if (!attack) return;
    const active = attack.time - attack.windup;
    const ground = groundY(enemy.lane);
    if (attack.kind === 'skitteringRush') {
      if (active < 0) {
        place({ x: enemy.x - attack.facing * 30, y: ground + 8, size: 280, frame: bossAtlasFrame(attack.time, attack.windup, 0, 2), opacity: 0.7, facing: attack.facing, anchor: 0.82 }, 'skitteringRush');
      } else if (active < 0.56) {
        place({ x: enemy.x - attack.facing * 50, y: ground + 8, size: 320, frame: bossAtlasFrame(active, 0.56, 3, 5), opacity: 0.92, facing: attack.facing, anchor: 0.76 }, 'skitteringRush');
      } else {
        place({ x: enemy.x + attack.facing * 85, y: ground + 12, size: 360, frame: bossAtlasFrame(active - 0.56, Math.max(0.1, attack.duration - attack.windup - 0.56), 6, 15), opacity: 0.98, facing: attack.facing, anchor: 0.8 }, 'skitteringRush');
      }
    } else if (attack.kind === 'crossCleave') {
      if (active < 0) {
        place({ x: enemy.x + attack.facing * 70, y: ground - 20, size: 300, frame: bossAtlasFrame(attack.time, attack.windup, 0, 2), opacity: 0.75, facing: attack.facing, anchor: 0.68 }, 'crossCleave');
      } else {
        place({ x: enemy.x + attack.facing * 110, y: ground - 20, size: 390, frame: bossAtlasFrame(active, Math.max(0.1, attack.duration - attack.windup), 3, 15), opacity: 0.96, facing: attack.facing, anchor: 0.68 }, 'crossCleave');
      }
    } else if (attack.kind === 'venomCrystalStomp') {
      if (active < 0) {
        place({ x: enemy.x, y: ground + 12, size: 320, frame: bossAtlasFrame(attack.time, attack.windup, 0, 2), opacity: 0.75, anchor: 0.86 }, 'venomCrystalStomp');
      } else {
        place({ x: enemy.x, y: ground + 12, size: 380, frame: bossAtlasFrame(active, Math.max(0.1, attack.duration - attack.windup), 3, 15), opacity: 0.96, anchor: 0.88 }, 'venomCrystalStomp');
      }
    } else if (attack.kind === 'shadowSilkSnare') {
      if (active < 0) {
        place({ x: enemy.x + attack.facing * 45, y: ground - 40, size: 220, frame: bossAtlasFrame(attack.time, attack.windup, 0, 2), opacity: 0.88, facing: attack.facing, anchor: 0.6 }, 'shadowSilkSnare');
      } else if (active < 0.45) {
        place({ x: enemy.x + attack.facing * 130, y: ground - 30, size: 310, frame: bossAtlasFrame(active, 0.45, 3, 5), opacity: 0.92, facing: attack.facing, anchor: 0.6 }, 'shadowSilkSnare');
      }
    } else if (attack.kind === 'abyssalBroodCataclysm') {
      if (active < 0) {
        place({ x: GAME_WIDTH / 2, y: groundY(1) + 40, size: 680, frame: bossAtlasFrame(attack.time, attack.windup, 0, 2), opacity: 0.82, anchor: 0.78, heightScale: 0.65 }, 'abyssalBroodCataclysm');
      } else if (active < 0.55) {
        place({ x: GAME_WIDTH / 2, y: groundY(1) + 40, size: 740, frame: bossAtlasFrame(active, 0.55, 3, 7), opacity: 0.92, anchor: 0.82, heightScale: 0.68 }, 'abyssalBroodCataclysm');
      }
    }
  });
}


/**
 * True when the supplied .webp VFX sheet for this skill is decoded and drawable.
 *
 * The ten Lord-1 sheets have been in the repo since the boss landed, so in practice
 * this is normally `true` and the procedural layer below stays silent. It matters on
 * a cold cache, a failed decode or a device that drops the file: the fight still has
 * to read with shapes drawn straight to canvas.
 */
function kurokageVfxSheetReady(assets: VfxAtlasSource, kind: KurokageBossAttackKind): boolean {
  const atlas = KUROKAGE_BOSS_ATLASES[kind];
  return Boolean(usableImage(assets.get(atlas.asset), atlas.width, atlas.height));
}

/**
 * Kurokage procedural attack VFX — the **fallback** layer.
 *
 * Every branch here duplicates something a supplied sheet already draws (S1 slash
 * arcs, S3 shockwave rings, S4 web strands, S5 barrier aura, S6 blade bars, S7 beat
 * rings), so each one only paints when its atlas is missing or not yet decoded.
 * Ground telegraphs are NOT here: `drawKurokageTelegraph` draws those from the
 * attack state alone and stays on regardless, as do the live hazard zones from
 * `drawBossHazards` — readability never depends on the art loading.
 */
export function drawKurokageAttackEffects(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  assets: VfxAtlasSource,
): void {
  state.enemies.forEach((enemy) => {
    if (enemy.kind !== 'boss' || enemy.bossId !== 'kurokage' || enemy.dead) return;
    const attack = enemy.bossAttack;
    if (!attack) return;
    const active = attack.time - attack.windup;
    const ground = groundY(enemy.lane);
    const phase3 = (enemy.kurokagePhase ?? 1) === 3;
    // One lookup per attack: only the branch matching `attack.kind` can paint.
    const fallback = !kurokageVfxSheetReady(assets, attack.kind as KurokageBossAttackKind);

    // S2: Twin-Flame Edict — travelling flame orbs (drawn from enemyProjectiles).
    // (The projectiles themselves are drawn by the standard projectile renderer.)

    // S3: Tempest Eclipse — sweeping shockwave arcs on each lane.
    if (fallback && attack.kind === 'tempestEclipse' && active >= 0.2) {
      ctx.save();
      const waveColors = ['#f97316', '#fbbf24', '#f43f5e'];
      for (let lane = 0; lane < 3; lane += 1) {
        const hy = groundY(lane);
        const t = clamp((active - 0.2) / 0.7, 0, 1);
        ctx.globalAlpha = 0.6 * (1 - t);
        ctx.strokeStyle = waveColors[lane];
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(enemy.x, hy, 90 + t * 60, 30, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // S4: Mirage Silk Snare — web strands at the drop points.
    if (fallback && attack.kind === 'mirageSilkSnare' && active >= 0.15) {
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = '#e9d5ff';
      ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i += 1) {
        const wx = attack.targetX + i * 160;
        const wy = groundY(attack.targetLane) - 30;
        for (let s = 0; s < 5; s += 1) {
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.lineTo(wx + (s - 2) * 18, wy + 30);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // S1: Severing Iaido — slash arc bursts at each beat.
    if (fallback && attack.kind === 'severingIaido' && active >= 0) {
      ctx.save();
      const beatIdx = Math.floor(active / 0.25);
      if (beatIdx < 3 && active < beatIdx * 0.25 + 0.2) {
        ctx.globalAlpha = 0.8 * (1 - (active - beatIdx * 0.25) / 0.2);
        ctx.strokeStyle = phase3 ? '#fbbf24' : '#f43f5e';
        ctx.lineWidth = 5;
        ctx.beginPath();
        const sx = enemy.x + attack.facing * 50;
        const sy = ground - 70;
        ctx.arc(sx, sy, 60, attack.facing > 0 ? -Math.PI / 3 : Math.PI - Math.PI / 3, attack.facing > 0 ? Math.PI / 3 : Math.PI + Math.PI / 3);
        ctx.stroke();
      }
      ctx.restore();
    }

    // S5: Sovereign's Decree — gold barrier aura around Kurokage.
    if (fallback && attack.kind === 'sovereignsDecree' && active >= 0) {
      ctx.save();
      const pulse = 0.5 + Math.sin(state.elapsed * 6) * 0.2;
      ctx.globalAlpha = 0.35 * pulse;
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(enemy.x, ground - 60, 120, 80, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.15 * pulse;
      ctx.fillStyle = 'rgba(251,191,36,.15)';
      ctx.fill();
      ctx.restore();
    }

    // S6: Judgment of the Six Seals — vertical celestial blade beams.
    if (fallback && attack.kind === 'judgmentSixSeals' && active >= 0.4) {
      ctx.save();
      const safeLane = Math.floor(state.elapsed) % 3;
      const beamColors = ['#f97316', '#fbbf24', '#f43f5e'];
      for (let lane = 0; lane < 3; lane += 1) {
        if (lane === safeLane) continue;
        const hy = groundY(lane);
        const t = clamp((active - 0.4) / 0.8, 0, 1);
        ctx.globalAlpha = 0.7 * (1 - t * 0.5);
        ctx.fillStyle = beamColors[lane];
        ctx.fillRect(40, hy - 200, GAME_WIDTH - 80, 8);
        ctx.globalAlpha = 0.3 * (1 - t * 0.5);
        ctx.fillRect(40, hy - 200, GAME_WIDTH - 80, 40);
      }
      ctx.restore();
    }

    // S7: Calamity Convergence — three-colored burst rings per beat.
    if (fallback && attack.kind === 'calamityConvergence' && active >= 0.3) {
      ctx.save();
      const beatTime = [0.5, 1.5, 2.5];
      const beatColors = ['#f97316', '#a78bfa', '#f43f5e'];
      for (let i = 0; i < beatTime.length; i += 1) {
        const beatActive = active - beatTime[i];
        if (beatActive >= 0 && beatActive < 0.5) {
          const t = beatActive / 0.5;
          ctx.globalAlpha = 0.7 * (1 - t);
          ctx.strokeStyle = beatColors[i];
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.ellipse(attack.targetX, groundY(i), 110 + t * 40, 35, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Phase 3 shatter transition: expanding wing-halo ring.
    if ((enemy.bossTransition ?? 0) > 0 && (enemy.kurokagePhase ?? 1) === 3) {
      ctx.save();
      const t = 1 - (enemy.bossTransition ?? 0) / 2.5;
      ctx.globalAlpha = 0.5 * (1 - t);
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(enemy.x, ground - 60, 140 + t * 100, 90 + t * 60, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Exhausted kneel: dim aura + kneel indicator.
    if ((enemy.exhaustTimer ?? 0) > 0) {
      ctx.save();
      ctx.globalAlpha = 0.3 + Math.sin(state.elapsed * 8) * 0.1;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(enemy.x, ground - 30, 80, 50, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  });
}

/**
 * Kurokage's skill VFX sheets (S1–S7), played over the procedural telegraphs.
 * Each sheet is a 4×4 additive black-BG grid (16 frames) authored per the
 * handoff §4 timing: F1–F4/F5 telegraph → F5–F11/F12 active → F12–F16/F13–F16
 * dissipation. The frame index maps the attack's windup→active→fade window
 * onto the sheet's 16 frames. When the art is not yet loaded, drawBossAtlasFrame
 * returns early and the procedural VFX in drawKurokageAttackEffects serves as
 * the fallback.
 */
function drawKurokageAttackAtlasEffects(ctx: CanvasRenderingContext2D, state: GameState, assets: AssetLibrary): void {
  state.enemies.forEach((enemy) => {
    if (enemy.kind !== 'boss' || enemy.bossId !== 'kurokage' || enemy.dead) return;
    const attack = enemy.bossAttack;
    if (!attack) return;
    const active = attack.time - attack.windup;
    const ground = groundY(enemy.lane);
    const place = (placement: Omit<BossAtlasPlacement, 'kind'>) =>
      drawBossAtlasFrame(ctx, assets, { ...placement, kind: attack.kind, additive: true });

    // Frame mapping: windup covers F1–F4 (frames 0–3), active covers F5–F11
    // (frames 4–10), dissipation covers F12–F16 (frames 11–15).
    const frame = active < 0
      ? Math.floor(clamp(attack.time / Math.max(attack.windup, 0.001), 0, 0.999) * 4)
      : 4 + Math.floor(clamp(active / Math.max(attack.duration - attack.windup, 0.001), 0, 0.999) * 12);
    const telegraph = active < 0;

    if (attack.kind === 'severingIaido') {
      // S1: hilt glint → rift slash → gold snap. Anchored at the slash point.
      place({
        x: enemy.x + attack.facing * 50,
        y: ground - 60,
        size: 480,
        frame,
        opacity: telegraph ? 0.5 : 0.92,
        facing: attack.facing,
        anchor: 0.72,
      });
    } else if (attack.kind === 'twinFlameEdict') {
      // S2: magma crack → volcanic geyser → embers. Anchored at Kurokage's
      // front, covering the twin-flame launch point.
      place({
        x: enemy.x + attack.facing * 40,
        y: ground,
        size: 520,
        frame,
        opacity: telegraph ? 0.5 : 0.92,
        facing: attack.facing,
        anchor: 0.85,
      });
    } else if (attack.kind === 'tempestEclipse') {
      // S3: floor seal → sky lightning → static fade. Arena-wide, anchored
      // at Kurokage's position covering all lanes.
      place({
        x: enemy.x,
        y: ground,
        size: 720,
        frame,
        opacity: telegraph ? 0.45 : 0.9,
        anchor: 0.92,
      });
    } else if (attack.kind === 'mirageSilkSnare') {
      // S4: cyan wisps → slashes + web root → petals. Anchored at the snare
      // drop point on the target lane.
      place({
        x: attack.targetX,
        y: groundY(attack.targetLane),
        size: 560,
        frame,
        opacity: telegraph ? 0.5 : 0.92,
        anchor: 0.8,
      });
    } else if (attack.kind === 'sovereignsDecree') {
      // S5: hex shield → counter shockwave → rune shards. Anchored at
      // Kurokage's position, the barrier surrounds him.
      place({
        x: enemy.x,
        y: ground - 60,
        size: 460,
        frame,
        opacity: telegraph ? 0.55 : 0.95,
        anchor: 0.7,
      });
    } else if (attack.kind === 'judgmentSixSeals') {
      // S6: prismatic seal circle → obsidian-gold blade beam → kanji sparks.
      // Arena-wide celestial beam, anchored at screen centre on the target lane.
      place({
        x: GAME_WIDTH / 2,
        y: groundY(attack.targetLane),
        size: 820,
        frame,
        opacity: telegraph ? 0.5 : 0.95,
        anchor: 0.95,
        heightScale: 0.7,
      });
    } else if (attack.kind === 'calamityConvergence') {
      // S7: eclipse charge → dual-blade X-detonation → exhausted kneel.
      // Anchored at the convergence point on the target lane.
      place({
        x: attack.targetX,
        y: groundY(attack.targetLane),
        size: 760,
        frame,
        opacity: telegraph ? 0.5 : 0.96,
        anchor: 0.9,
      });
    }
  });
}

function drawBossAttackLabel(ctx: CanvasRenderingContext2D, state: GameState): void {
  const boss = state.enemies.find((enemy) => enemy.kind === 'boss' && (enemy.bossId === 'samurai' || enemy.bossId === 'inferno' || enemy.bossId === 'dragononi' || enemy.bossId === 'demongod' || enemy.bossId === 'kitsune' || enemy.bossId === 'arachnid' || enemy.bossId === 'kurokage') && enemy.bossAttack);
  if (!boss?.bossAttack) return;
  const isAsura = boss.bossId === 'inferno';
  const isDragonOni = boss.bossId === 'dragononi';
  const isDemonGod = boss.bossId === 'demongod';
  const isKitsune = boss.bossId === 'kitsune';
  const isArachnid = boss.bossId === 'arachnid';
  const isKurokage = boss.bossId === 'kurokage';
  const name = isKurokage
    ? KUROKAGE_BOSS_SKILLS[boss.bossAttack.kind as KurokageBossAttackKind].name
    : isArachnid
    ? ARACHNID_BOSS_SKILLS[boss.bossAttack.kind as ArachnidBossAttackKind].name
    : isKitsune
    ? KITSUNE_BOSS_SKILLS[boss.bossAttack.kind as KitsuneBossAttackKind].name
    : isDemonGod
    ? DEMON_GOD_BOSS_SKILLS[boss.bossAttack.kind as DemonGodBossAttackKind].name
    : isDragonOni
    ? DRAGON_ONI_BOSS_SKILLS[boss.bossAttack.kind as DragonOniBossAttackKind].name
    : isAsura
      ? ASURA_BOSS_SKILLS[boss.bossAttack.kind as AsuraBossAttackKind].name
      : SAMURAI_BOSS_SKILLS[boss.bossAttack.kind as SamuraiBossAttackKind].name;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 13px system-ui';
  ctx.fillStyle = boss.bossPhase === 2 ? (isAsura ? '#ffd9a8' : '#d8b4fe') : '#fecdd3';
  if (isDragonOni) ctx.fillStyle = boss.bossPhase === 2 ? '#e9d5ff' : '#f5d0fe';
  if (isDemonGod) ctx.fillStyle = boss.bossPhase === 2 ? '#fecdd3' : '#ffe4e6';
  if (isKitsune) ctx.fillStyle = boss.bossPhase === 2 ? '#bae6fd' : '#e0f2fe';
  if (isArachnid) ctx.fillStyle = boss.bossPhase === 2 ? '#f5d0fe' : '#e879f9';
  if (isKurokage) ctx.fillStyle = (boss.kurokagePhase ?? 1) === 3 ? '#fde68a' : boss.bossPhase === 2 ? '#fcd34d' : '#fbbf24';
  ctx.fillText(name.toUpperCase(), GAME_WIDTH / 2, 126);
  const hints: Partial<Record<BossAttackKind, string>> = {
    corruptedCharge: 'HEAVY: PARRY · JUMP: LEAP',
    demonicCyclone: 'RETREAT OR DASH THROUGH THE SPIN',
    twinFlurry: 'HEAVY: PARRY THE SLASHES · DASH BEHIND THE SMASH',
    chainSnare: 'JUMP THE WAIST-HIGH CHAINS',
    brazierVolley: 'WEAVE BETWEEN THE SPEARS',
    ashTempest: 'JUMP OR DASH OVER THE WHEEL',
    titansShatter: 'KEEP MOVING · GUARDED FROM THE FRONT',
    thousandArmCataclysm: 'JUMP THE WAVES · FLEE THE CENTER CLAP',
    shadowGlaiveCrescent: 'HEAVY: PARRY THE LUNGE · JUMP THE WAVE',
    draconicMaw: 'JUMP THE DRAGON SURGE · CHANGE LANES',
    stormGlaiveDive: 'SPRINT UNDER THE DIVE · PUNISH THE LANDING',
    twinVortex: 'DASH FROM THE PULL · WEAVE THE ORBS',
    obsidianFangs: 'JUMP THE RING · AIRBORNE OVER THE FANGS',
    crescentEclipse: 'DODGE BETWEEN THE BOLTS · JUMP THE FINAL SHOCKWAVE',
    abyssalGlide: 'PARRY THE SWEEP · JUMP THE AFTERIMAGE',
    bloodMoonCrescent: 'DASH THROUGH THE ARC · LEAP THE WAVE',
    judgmentPlunge: 'OUTSIDE THE CRYSTAL BLOOM · PUNISH THE LANDING',
    crimsonBarrage: 'WEAVE BETWEEN THE BOLTS · WATCH THE BLINK',
    abyssRiftSnare: 'DASH OUT OF THE RIFT · MIND THE CLEAVE',
    bloodEclipseCataclysm: 'SPRINT TO THE EDGES · JUMP THE SHOCKWAVE',
    spiritMistDash: 'DASH OPPOSITE HER GLIDE · HEAVY: PARRY THE PASS',
    phantomThrust: 'JUMP THE FAN · DASH BEHIND HER',
    foxFireSpire: 'LEAP THE FLAME PILLARS · PUNISH THE PLUNGE',
    mirageAmbush: 'THE REAL ONE STRIKES LAST · CRIMSON TIPS',
    wispBarrage: 'SPRINT IN A WIDE ARC · WEAVE THE PAIRS',
    kitsuneRequiem: 'WEAVE THE SPIRITS · FLEE THE CENTER BLAST',
    skitteringRush: 'JUMP THE RUSH · HEAVY: PARRY THE UPPERCUT',
    crossCleave: 'JUMP THE WAVES · DASH BEHIND HER FLANK',
    venomCrystalStomp: 'JUMP THE VENOM CRYSTAL ERUPTION',
    shadowSilkSnare: 'ATTACK TO CUT WEBS · OR JUMP CLEAN OVER',
    subterraneanAmbush: 'SPRINT · DASH AS THE PURPLE RING TIGHTENS',
    abyssalBroodCataclysm: 'MOVE TO SAFE CENTER · DASH THE X-CLEAVE',
  };
  const hint = hints[boss.bossAttack.kind];
  if (hint) {
    ctx.font = '11px system-ui';
    ctx.fillStyle = isArachnid ? '#fae8ff' : isKitsune ? '#e0f2fe' : isDemonGod ? '#ffe4e6' : isDragonOni ? '#f3e8ff' : isAsura ? '#ffedd5' : '#e9d5ff';
    ctx.fillText(hint, GAME_WIDTH / 2, 145);
  }
  ctx.restore();
}

/**
 * Lumi's Spirit Flower marker: a small blossom above a flowered demon. Petals
 * light up pink one per stack (1 hit = 1 pink petal … 3 hits = 3); at max
 * stacks (4) the whole flower turns a subtle pulsating pink — the "careful,
 * big payout ready" signal. Planted only by basic arrows; harvested by skills.
 */
function drawSpiritThreadStatus(ctx: CanvasRenderingContext2D, state: GameState, enemy: EnemyStateData, centerX: number, barY: number, assets?: AssetLibrary): void {
  if ((enemy.threadTimer ?? 0) <= 0) return;
  const stacks = enemy.threadStacks ?? 0;
  if (stacks <= 0) return;
  const maxed = stacks >= SPIRIT_THREAD.maxStacks;
  const x = centerX;
  const y = Math.max(20, barY - 26);
  const flowerImg = assets ? usableImage(assets.get('lumiPassive'), 2048, 2048) : null;
  if (assets && !flowerImg) requestAtlasArt(assets, 'lumiPassive');
  if (flowerImg) {
    // Spirit flower sheet (lumiPassive) — the canonical ring when it has loaded.
    const cell = spiritFlowerMarkCell(stacks, state.elapsed);
    const col = cell % 4;
    const row = Math.floor(cell / 4);
    const drawSize = maxed ? 48 : 38;
    const cw = loadedImageWidth(flowerImg) / 4;
    const ch = loadedImageHeight(flowerImg) / 4;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(flowerImg, col * cw, row * ch, cw, ch, snappedCoord(x) - drawSize / 2, snappedCoord(y) - drawSize / 2, drawSize, drawSize);
    ctx.restore();
    return;
  }
  // Procedural fallback (sheet missing): tone-down (MARK_TONE) — a slow
  // breathe instead of a fast pulse so the ring does not shout over the fight.
  const pulse = 1 + Math.sin(state.elapsed * (maxed ? 4 : Math.PI * 2 * MARK_TONE.breatheHz)) * (maxed ? 0.18 : 0.08);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pulse, pulse);
  ctx.strokeStyle = maxed ? '#f9a8c9' : '#8be9e2';
  ctx.shadowColor = maxed ? '#f9a8c9' : '#8be9e2';
  ctx.shadowBlur = maxed ? 14 : 8;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 5; i += 1) {
    const lit = maxed || i < stacks;
    ctx.fillStyle = lit ? 'rgba(249,168,201,.95)' : 'rgba(249,197,213,.18)';
    const angle = (i / 5) * Math.PI * 2 + state.elapsed * 0.8;
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * 5, Math.sin(angle) * 5, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  if (maxed) {
    // Soft halo so the fully-flowered demon reads at a glance.
    ctx.globalAlpha = 0.25 + 0.12 * Math.sin(state.elapsed * 4);
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = '#c9fbf5';
  ctx.beginPath(); ctx.arc(0, 0, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawZekoStatus(ctx: CanvasRenderingContext2D, state: GameState, enemy: EnemyStateData, size: number): void {
  const stunned = (enemy.stun ?? 0) > 0;
  if (!stunned) return;
  const x = enemy.x;
  const y = groundY(enemy.lane) - (enemy.bossAttack?.airHeight ?? 0);
  ctx.save();
  ctx.strokeStyle = '#67e8f9';
  ctx.fillStyle = '#a5f3fc';
  ctx.shadowColor = '#67e8f9';
  ctx.shadowBlur = 10;
  ctx.globalAlpha = 0.55 + Math.sin(state.elapsed * 18) * 0.2;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y - size * 0.45, size * 0.46, 0, Math.PI * 2); ctx.stroke();
  ctx.font = 'bold 10px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText('STUN', x, y - size * 0.45 + 4);
  ctx.restore();
}

/** What Zeko's Static mark should look like right now. Pulled out of the draw
 *  call so the rules are testable without a canvas: five slots, lit pips for
 *  live stacks, gold once a heavy attack would detonate, and a fade over the
 *  last stretch of the 6s timer so a dying mark does not look permanent. */
export interface ZekoStaticPipView {
  slots: number;
  lit: number;
  maxed: boolean;
  alpha: number;
}

export function zekoStaticPipView(
  enemy: { staticStacks?: number; staticTimer?: number },
): ZekoStaticPipView | null {
  const stacks = Math.max(0, Math.min(STATIC_CAP, Math.round(enemy.staticStacks ?? 0)));
  const timer = enemy.staticTimer ?? 0;
  if (stacks <= 0 || timer <= 0) return null;
  return {
    slots: STATIC_CAP,
    lit: stacks,
    maxed: stacks >= STATIC_CAP,
    // The last 1.2s of the timer drops to 45% instead of vanishing, so the
    // player sees the mark about to lapse rather than losing it mid-read.
    alpha: timer < 1.2 ? 0.45 + 0.55 * (timer / 1.2) : 1,
  };
}

/** A lightning bolt, in pips-per-entity units. It is a vertex table rather
 *  than a drawing so the shape can be asserted: at this size a rod collapses
 *  into a lowercase "i" and a round dot reads as a particle, but a bolt still
 *  says electricity at 8px. Six points, traced clockwise from the top tip. */
export const ZEKO_BOLT_PATH: ReadonlyArray<readonly [number, number]> = [
  [1.6, -6.0], [-3.2, 0.8], [-0.9, 0.8], [-2.0, 6.0], [3.2, -1.0], [0.7, -1.0],
];


/** Rim thickness, in multiples of the glyph. The mark carries no plate or
 *  border, so the rim behind each bolt is the only thing separating it from the
 *  backdrop - it is drawn as a filled silhouette one size up, never a stroke. */
const ZEKO_BOLT_RIM = 1.45;

/** Detonate-ready fill. Saturated rather than pale: at this size a pastel reads
 *  as "slightly warmer white", which is not a state change you can see. */
const ZEKO_BOLT_LOADED = '#ffd400';

/** Static pips, seated above the health bar in the same slot as Lumi's Spirit
 *  Threads. These used to be 3.5px dots floating at the enemy's head height —
 *  they read as decoration, tangled with the nameplate, and the only thing
 *  distinguishing them from a particle was a shadowBlur that mobile turns off.
 *  Now they are outlined bolts (legible with glow disabled), they light a fixed
 *  five-slot row so a partial mark is countable at a glance, and they flip to
 *  gold with a chevron when a heavy attack would detonate the stack. */
export function drawZekoStaticPips(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  enemy: EnemyStateData,
  centerX: number,
  barY: number,
): void {
  const view = zekoStaticPipView(enemy);
  if (!view) return;
  const y = Math.max(14, barY - 25);
  const spacing = 12;
  const half = (view.slots - 1) / 2;
  const pulse = view.maxed ? 1 + Math.sin(state.elapsed * 9) * 0.06 : 1;
  ctx.save();
  ctx.globalAlpha = view.alpha;
  ctx.translate(centerX, y);
  ctx.scale(pulse, pulse);
  // No plate, no border: the row floats above the health bar and the ink rim
  // behind each bolt does the contrast work on its own.
  const traceBolt = (px: number, scale: number): void => {
    // Bolts are already in the translated frame: the row origin is (centerX, y),
    // so every vertex is relative to that origin. Adding `y` again here (as the
    // first cut of this did) pushed the whole row off the bottom of the enemy
    // and made the mark invisible - the vertex table is local, not absolute.
    ctx.beginPath();
    ZEKO_BOLT_PATH.forEach(([bx, by], point) => {
      if (point === 0) ctx.moveTo(px + bx * scale, by * scale);
      else ctx.lineTo(px + bx * scale, by * scale);
    });
    ctx.closePath();
  };
  for (let i = 0; i < view.slots; i += 1) {
    const px = (i - half) * spacing;
    const lit = i < view.lit;
    if (lit) {
      // Rim first, one size up, then the bright body on top.
      traceBolt(px, ZEKO_BOLT_RIM);
      ctx.fillStyle = 'rgba(2,6,14,.95)';
      ctx.fill();
    }
    traceBolt(px, 1);
    // Lit reads near-white (with the storm's tint) rather than pure cyan: at
    // this size a mid-tone fill on a mid-tone backdrop has no contrast left.
    // At 5/5 the whole row goes blazing yellow instead, so "loaded" is a colour
    // you catch without reading the count.
    ctx.fillStyle = lit
      ? (view.maxed ? ZEKO_BOLT_LOADED : '#ecfeff')
      : 'rgba(120,180,200,.25)';
    ctx.fill();
  }
  ctx.restore();
}

/** Procedural nine-tailed Kitsune (used until the supplied sheet lands): flame tails, fox mask, naginata. */
function drawKitsuneFallback(
  ctx: CanvasRenderingContext2D, size: number, facing: number, elapsed: number, enraged: boolean, flash = false,
): void {
  ctx.save();
  ctx.scale(facing, 1);
  const hipY = -size * 0.42;
  const tailColors = ['#38bdf8', '#60a5fa', '#818cf8', '#a78bfa', '#c084fc', '#a78bfa', '#818cf8', '#60a5fa', '#38bdf8'];
  for (let i = 0; i < 9; i += 1) {
    const spread = (i - 4) / 4;
    const sway = Math.sin(elapsed * 2.2 + i * 0.7) * size * 0.03;
    const len = size * (0.62 - Math.abs(spread) * 0.12) * (enraged ? 1.06 : 1);
    const tipX = -size * 0.18 - len * 0.75 + sway;
    const tipY = hipY - size * 0.34 + spread * size * 0.3 + Math.abs(spread) * size * 0.12;
    ctx.save();
    ctx.globalAlpha = 0.88;
    ctx.fillStyle = flash ? '#ffffff' : tailColors[i];
    ctx.shadowColor = '#7dd3fc';
    ctx.shadowBlur = enraged ? 14 : 7;
    ctx.beginPath();
    ctx.moveTo(-size * 0.04, hipY + size * 0.05);
    ctx.quadraticCurveTo(tipX * 0.55, hipY - size * 0.16 + spread * size * 0.1, tipX, tipY);
    ctx.quadraticCurveTo(tipX * 0.5, hipY + size * 0.08 + spread * size * 0.06, -size * 0.04, hipY + size * 0.05);
    ctx.closePath();
    ctx.fill();
    if (enraged && !flash) {
      const cr = size * 0.09;
      ctx.fillStyle = '#fb7185';
      ctx.shadowColor = '#f43f5e';
      ctx.beginPath();
      ctx.ellipse(tipX, tipY, cr, cr * 0.55, spread * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  // Shrine robe: white outer robe, maroon front panel, gold sash.
  ctx.fillStyle = flash ? '#ffffff' : '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(-size * 0.16, -size * 0.68);
  ctx.lineTo(size * 0.15, -size * 0.68);
  ctx.lineTo(size * 0.26, -size * 0.1);
  ctx.lineTo(-size * 0.27, -size * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = flash ? '#ffffff' : '#7f1d1d';
  ctx.beginPath();
  ctx.moveTo(-size * 0.06, -size * 0.68);
  ctx.lineTo(size * 0.08, -size * 0.68);
  ctx.lineTo(size * 0.14, -size * 0.1);
  ctx.lineTo(-size * 0.12, -size * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = flash ? '#ffffff' : '#f6d58a';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-size * 0.17, -size * 0.46); ctx.lineTo(size * 0.17, -size * 0.46); ctx.stroke();
  // Head: white hair mass, fox mask with crimson markings, horn nubs.
  ctx.fillStyle = flash ? '#ffffff' : '#e2e8f0';
  ctx.beginPath(); ctx.arc(0, -size * 0.76, size * 0.15, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-size * 0.13, -size * 0.66, size * 0.05, size * 0.16, 0.25, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(size * 0.13, -size * 0.66, size * 0.05, size * 0.16, -0.25, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = flash ? '#ffffff' : '#fef3f2';
  ctx.beginPath(); ctx.ellipse(size * 0.02, -size * 0.75, size * 0.1, size * 0.12, 0, 0, Math.PI * 2); ctx.fill();
  if (!flash) {
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(size * 0.06, -size * 0.84); ctx.lineTo(size * 0.1, -size * 0.76); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-size * 0.02, -size * 0.7); ctx.lineTo(size * 0.04, -size * 0.66); ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.moveTo(-size * 0.09, -size * 0.78); ctx.lineTo(-size * 0.03, -size * 0.8); ctx.lineTo(-size * 0.06, -size * 0.71); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = flash ? '#ffffff' : '#f8fafc';
  ctx.beginPath(); ctx.moveTo(-size * 0.08, -size * 0.88); ctx.lineTo(-size * 0.12, -size * 1.0); ctx.lineTo(-size * 0.02, -size * 0.92); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(size * 0.09, -size * 0.88); ctx.lineTo(size * 0.13, -size * 1.0); ctx.lineTo(size * 0.03, -size * 0.92); ctx.closePath(); ctx.fill();
  // Naginata held forward, blade wreathed in blue spirit flame.
  ctx.strokeStyle = flash ? '#ffffff' : '#92400e';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-size * 0.08, -size * 0.42); ctx.lineTo(size * 0.42, -size * 0.72); ctx.stroke();
  ctx.save();
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = enraged ? 16 : 10;
  ctx.fillStyle = flash ? '#ffffff' : '#bae6fd';
  ctx.beginPath();
  ctx.moveTo(size * 0.42, -size * 0.72);
  ctx.quadraticCurveTo(size * 0.66, -size * 0.82, size * 0.74, -size * 0.7);
  ctx.quadraticCurveTo(size * 0.6, -size * 0.6, size * 0.44, -size * 0.64);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

/** Kitsune's proc-only flourish: the two ambush clone silhouettes (her sprite, not a VFX sheet). */
function drawKitsuneAttackFx(ctx: CanvasRenderingContext2D, state: GameState, enemy: EnemyStateData, size: number): void {
  const attack = enemy.bossAttack;
  if (!attack) return;
  const active = attack.time - attack.windup;
  ctx.save();
  if (attack.kind === 'mirageAmbush' && active < 0.9) {
    const progress = clamp(active / 0.85, 0, 1);
    const cloneLane = attack.startLane + (attack.targetLane - attack.startLane) * progress;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.globalAlpha = 0.4;
      ctx.translate(attack.targetX + side * KITSUNE_CLONE_OFFSET, groundY(cloneLane));
      drawKitsuneFallback(ctx, size, side < 0 ? 1 : -1, state.elapsed, true);
      ctx.restore();
    }
  }
  // The mist wake and the wisp orbit now come from the supplied sheets (see
  // drawKitsuneAttackAtlasEffects); only the clone silhouettes stay procedural,
  // because they are her own sprite rather than a VFX sheet.
  ctx.restore();
}

/** Blazing magenta venom aura and pulsing silk sparks when Arachnid awakens Phase 2. */
function drawArachnidPhaseAura(ctx: CanvasRenderingContext2D, size: number, elapsed: number): void {
  ctx.save();
  for (let i = 0; i < 6; i += 1) {
    const angle = elapsed * 2.6 + (i / 6) * Math.PI * 2;
    const rx = Math.cos(angle) * size * 0.34;
    const ry = -size * 0.42 + Math.sin(angle * 1.4) * size * 0.22;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(217,70,239,.85)' : 'rgba(244,63,94,.72)';
    ctx.shadowColor = '#d946ef';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(rx, ry, 2.5 + Math.sin(elapsed * 8 + i) * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(232,121,249,.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, -size * 0.06, size * 0.44 + Math.sin(elapsed * 5) * 8, 18, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** Faint sticky silk strands clinging to the hunter's boots while snared by Shadow-Silk. */
/**
 * Dojo PvP prep: marks hero clones have left on the PLAYER, stacked as glowing
 * pip rows above the hero's head (mirroring the demon-side status markers) so
 * every setup is readable before it detonates — top to bottom: Theo-clone
 * Earth Mark, Ren-clone Ignite, Lumi-clone Threads, Zeko-clone Static, and
 * Vexa-clone Hex (with its HEXED tag). Row slots are fixed so rows never collide.
 */
/**
 * Pulse scale for a PvP clone mark row. PvP clarity pass (MARK_TONE
 * .pvpCalmStacks): a low-stack opponent mark keeps its pips but breathes
 * slowly and shallowly instead of strobing, so peripheral marks stay quiet.
 */
export function cloneMarkPulse(stacks: number, elapsed: number, pulseFast: boolean): number {
  const calm = stacks <= MARK_TONE.pvpCalmStacks;
  return 1 + Math.sin(elapsed * (calm ? 3 : pulseFast ? 10 : 6)) * (calm ? 0.08 : 0.15);
}

function drawPlayerCloneHex(ctx: CanvasRenderingContext2D, state: GameState, dy: number, stacks: number, max: number, lit: string, dim: string, pulseFast = false): void {
  const player = state.player;
  // Rows sit a fixed distance above the hero's head, so they ride down with a
  // scaled body (Theo 0.88) instead of drifting up into empty air. Zero for
  // every hero without a `renderScale`.
  const y = groundY(player.lane) - player.jump + dy + heroHeadLift(CHARACTERS[state.char]);
  const pulse = cloneMarkPulse(stacks, state.elapsed, pulseFast);
  ctx.save();
  ctx.translate(snappedCoord(player.x), snappedCoord(y));
  ctx.scale(pulse, pulse);
  ctx.strokeStyle = lit;
  ctx.shadowColor = lit;
  ctx.shadowBlur = 8;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < max; i += 1) {
    const px = (i - (max - 1) / 2) * 13;
    ctx.fillStyle = i < stacks ? lit : dim;
    ctx.beginPath();
    ctx.moveTo(px, -5);
    ctx.lineTo(px + 4.5, 0);
    ctx.lineTo(px, 5);
    ctx.lineTo(px - 5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlayerCloneMarks(ctx: CanvasRenderingContext2D, state: GameState): void {
  const player = state.player;
  if ((player.cloneEarthMarkTimer ?? 0) > 0) {
    drawPlayerCloneHex(ctx, state, -204, 1, 1, '#6ee7b7', 'rgba(110,231,183,.16)');
  }
  const ignite = (player.cloneIgniteTimer ?? 0) > 0 ? (player.cloneIgniteStacks ?? 0) : 0;
  if (ignite > 0) {
    drawPlayerCloneHex(ctx, state, -186, ignite, 3, '#fb923c', 'rgba(251,146,60,.16)', ignite >= 3);
  }
  const threads = (player.cloneThreadTimer ?? 0) > 0 ? (player.cloneThreadStacks ?? 0) : 0;
  if (threads > 0) {
    drawPlayerCloneHex(ctx, state, -168, threads, 4, '#f9a8c9', 'rgba(249,168,201,.16)', threads >= 4);
  }
  const staticStacks = (player.cloneStaticTimer ?? 0) > 0 ? (player.cloneStaticStacks ?? 0) : 0;
  if (staticStacks > 0) {
    drawPlayerCloneHex(ctx, state, -150, staticStacks, 5, '#67e8f9', 'rgba(103,232,249,.16)', staticStacks >= 5);
  }
  const hexStacks = player.cloneHexStacks ?? 0;
  if (hexStacks > 0) {
    const maxed = hexStacks >= 3;
    // PvP clarity: same calm rule as the pip rows — slow, shallow pulse at low stacks.
    const calm = hexStacks <= MARK_TONE.pvpCalmStacks;
    const y = groundY(player.lane) - player.jump - 132 + heroHeadLift(CHARACTERS[state.char]);
    const pulse = 1 + Math.sin(state.elapsed * (calm ? 3 : maxed ? 10 : 6)) * (calm ? 0.08 : maxed ? 0.22 : 0.12);
    ctx.save();
    ctx.translate(snappedCoord(player.x), snappedCoord(y));
    ctx.scale(pulse, pulse);
    ctx.strokeStyle = '#c084fc';
    ctx.shadowColor = '#a855f7';
    ctx.shadowBlur = maxed ? 14 : 9;
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i += 1) {
      const px = (i - 1) * 15;
      ctx.fillStyle = i < hexStacks ? '#c084fc' : 'rgba(192,132,252,.16)';
      ctx.beginPath();
      ctx.moveTo(px, -6);
      ctx.lineTo(px + 5, 0);
      ctx.lineTo(px, 6);
      ctx.lineTo(px - 5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    if (maxed) {
      ctx.globalAlpha = 0.4 + 0.25 * Math.sin(state.elapsed * 10);
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.shadowBlur = 0;
    ctx.font = 'bold 10px system-ui';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e9d5ff';
    ctx.fillText('HEXED', 0, 20);
    ctx.restore();
  }
  if ((player.cloneStunTimer ?? 0) > 0) {
    const y = groundY(player.lane) - player.jump - 96 + heroHeadLift(CHARACTERS[state.char]);
    ctx.save();
    ctx.font = 'bold 11px system-ui';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#67e8f9';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#cffafe';
    ctx.fillText('OVERLOADED!', player.x, y);
    ctx.restore();
  }
}

/** Jorux Dragon Ki pips + Dragon Barrier bubble (Azure Overdrive state). */
function drawJoruxKiAura(ctx: CanvasRenderingContext2D, state: GameState): void {
  if (state.char !== 'jorux') return;
  const player = state.player;
  const ki = player.joruxKi ?? 0;
  const barrier = player.joruxBarrier ?? 0;
  if (ki <= 0 && barrier <= 0) return;
  const x = player.x;
  const y = groundY(player.lane) - player.jump - 62;
  ctx.save();
  for (let i = 0; i < 5; i += 1) {
    ctx.fillStyle = i < ki ? (ki >= 5 ? '#7dd3fc' : '#38bdf8') : 'rgba(125,211,252,0.25)';
    ctx.beginPath();
    ctx.arc(x + (i - 2) * 16, y - 82, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (barrier > 0) {
    ctx.strokeStyle = 'rgba(125,211,252,0.75)';
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 10;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 68, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlayerWebSnare(ctx: CanvasRenderingContext2D, state: GameState): void {
  if ((state.player.webSnareTimer ?? 0) <= 0) return;
  const x = state.player.x;
  const y = groundY(state.player.lane) - state.player.jump;
  ctx.save();
  ctx.strokeStyle = 'rgba(243,232,255,.88)';
  ctx.shadowColor = '#d946ef';
  ctx.shadowBlur = 8;
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x - 24, y - 4 + i * 5);
    ctx.quadraticCurveTo(x, y - 12 - i * 4, x + 24, y - 4 - i * 4);
    ctx.stroke();
  }
  ctx.font = 'bold 11px system-ui';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5d0fe';
  ctx.fillText('WEBBED', x, y - 118);
  ctx.restore();
}

/**
 * Kurokage's Phase-3 blink-step afterimages: the silhouette he left behind, cast in
 * gold and fading over KUROKAGE_BLINK_GHOST_LIFE. Drawn behind the live body so the
 * warp reads as "he was there, now he is here" instead of a teleport pop.
 */
function drawBlinkGhosts(ctx: CanvasRenderingContext2D, state: GameState, assets: AssetLibrary): void {
  const ghosts = state.blinkGhosts;
  if (!ghosts || ghosts.length === 0) return;
  const atlas = BOSS_ATLASES.kurokage;
  const asset = atlas.phase3?.asset ?? atlas.asset;
  const image = usableImage(assets.get(asset), atlas.width, atlas.height)
    ?? usableImage(assets.get(atlas.asset), atlas.width, atlas.height);
  if (!image) return;
  const size = BOSS_RENDER_SIZES.kurokage;
  // Stride row, second frame: mid-step, the pose he was in when he left.
  const sx = 2 * atlas.cellSize;
  const sy = 1 * atlas.cellSize;
  for (const ghost of ghosts) {
    const t = clamp(ghost.life / Math.max(0.01, ghost.maxLife), 0, 1);
    const y = groundY(ghost.lane);
    ctx.save();
    ctx.translate(snappedCoord(ghost.x), snappedCoord(y));
    // Crimson penumbra that survives the silhouette fading out.
    ctx.globalAlpha = 0.3 * t;
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.ellipse(0, -size * 0.44, size * 0.24, size * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.scale(ghost.facing, 1);
    ctx.globalAlpha = 0.5 * t;
    // sepia + saturation is the cheapest way to gold-cast a provided sheet without
    // repainting it; glow-less graphics settings fall back to a plain faint copy.
    ctx.filter = richEffectsEnabled ? 'sepia(0.8) saturate(2.1) brightness(1.25)' : 'none';
    ctx.drawImage(image, sx, sy, atlas.cellSize, atlas.cellSize, -size / 2, -size, size, size);
    ctx.filter = 'none';
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawEnemy(ctx: CanvasRenderingContext2D, state: GameState, enemy: EnemyStateData, assets: AssetLibrary): void {
  const atkCheck = enemy.bossAttack;
  if (enemy.kind === 'boss' && enemy.bossId === 'arachnid' && atkCheck?.kind === 'subterraneanAmbush') {
    const active = atkCheck.time - atkCheck.windup;
    if (active >= 0.08 && active < 1.32) return; // hidden beneath the cavern ruins
  }
  const x = enemy.x;
  let airHeight = enemy.bossAttack?.airHeight ?? 0;
  // The Demon God hovers regally whenever he is not mid-attack.
  if (enemy.kind === 'boss' && (enemy.bossId === 'demongod' || enemy.bossId === 'kurokage') && !enemy.bossAttack && enemy.freeze <= 0) {
    airHeight = 16 + Math.sin(state.elapsed * 2.2) * 7;
  }
  // Kitsune glides on spirit mist whenever she is not mid-attack.
  if (enemy.kind === 'boss' && enemy.bossId === 'kitsune' && !enemy.bossAttack && enemy.freeze <= 0) {
    airHeight = 20 + Math.sin(state.elapsed * 2.6) * 6;
  }
  const minionCfg = enemy.kind !== 'boss' && !enemy.heroId && enemy.minionId ? MINION_CONFIGS[enemy.minionId] : undefined;
  if (minionCfg?.aerial && enemy.freeze <= 0) {
    airHeight = 18 + Math.sin(state.elapsed * 2.8 + enemy.id) * 6;
  }
  // Glacial Spire launch: a brief pop-up arc as the demon hangs in the air.
  const launchT = enemy.launchT ?? 0;
  const launchDur = enemy.launchDur ?? 0;
  if (launchT > 0 && launchDur > 0) {
    const launchProg = 1 - launchT / launchDur;
    airHeight += Math.sin(Math.min(1, Math.max(0, launchProg)) * Math.PI) * YUKI_FROSTBITE.spireLaunchHeight;
  }
  const y = groundY(enemy.lane) - airHeight;
  const boss = enemy.kind === 'boss';
  // Enhanced-mode Elite Minion aura ring + compact micro-tag (zero extra textures).
  if (enemy.eliteAffix && !boss && !enemy.dead) {
    const ELITE_PALETTE: Record<NonNullable<EnemyStateData['eliteAffix']>, { color: string; label: string }> = {
      frenzied: { color: '#fbbf24', label: 'FRENZIED' },
      bulwark: { color: '#34d399', label: 'BULWARK' },
      volley: { color: '#a78bfa', label: 'VOLLEY' },
      venomous: { color: '#a3e635', label: 'VENOM' },
      hexed: { color: '#e879f9', label: 'HEXED' },
      siphoner: { color: '#fb7185', label: 'SIPHON' },
    };
    const meta = ELITE_PALETTE[enemy.eliteAffix];
    const pulse = 0.72 + Math.sin(state.elapsed * 5.2 + enemy.id) * 0.22;
    const ground = groundY(enemy.lane);
    ctx.save();
    ctx.strokeStyle = meta.color;
    ctx.globalAlpha = 0.55 * pulse;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(x, ground + 4, 34, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (richEffectsEnabled) {
      ctx.globalAlpha = 0.92;
      ctx.font = '800 9px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(5,9,17,0.78)';
      ctx.fillText(meta.label, x + 0.8, y - 103);
      ctx.fillStyle = meta.color;
      ctx.fillText(meta.label, x, y - 104);
    }
    ctx.restore();
  }
  const config = ENEMIES[enemy.kind];
  const atlas = enemy.heroId
    ? ATLASES[enemy.heroId]
    : boss
      ? BOSS_ATLASES[enemy.bossId ?? 'overlord']
      : minionCfg
        ? MINION_ATLASES[minionCfg.id]
        : DEMON_ATLASES[config.atlas];
  // Kurokage dual-sheet: in Phase 3 (Awakened Form), swap the body sheet to
  // the phase3 atlas. The phase3 sheet shares the same 4×4 frame contract
  // (dimensions/rowMap), so only the asset key differs — every downstream
  // drawImage (frame/row/cellSize) carries over unchanged.
  let bodyAtlas = atlas;
  if (boss && enemy.bossId === 'kurokage' && enemy.kurokagePhase === 3 && atlas.phase3) {
    bodyAtlas = { ...atlas, asset: atlas.phase3.asset, file: atlas.phase3.file };
  }
  // One shared size table (config) so the melee hurt box and the drawn sprite can
  // never disagree about how wide a lord is.
  const baseSize = enemyRenderSize(enemy);
  // Abyss Mode minified waves shrink their lord without touching the sprite sheet.
  const size = baseSize * (enemy.renderScale ?? 1);
  const facing = enemy.bossAttack?.facing ?? (state.player.x < enemy.x ? -1 : 1);
  let row = enemy.freeze > 0 ? atlas.rowMap.idle : atlas.rowMap.run;
  let frame = enemy.freeze > 0 ? 0 : Math.floor(state.elapsed * (enemy.kind === 'fast' ? 12 : 7)) % atlas.columns;
  if (enemy.state === 'windup' && enemy.freeze <= 0) {
    row = atlas.rowMap.attack;
    const windupDuration = enemy.bossAttack?.windup ?? (boss ? 0.75 : 0.55);
    frame = Math.floor(clamp(1 - enemy.timer / windupDuration, 0, 0.99) * atlas.columns);
  } else if (minionCfg && enemy.freeze <= 0 && (enemy.flash > 0 || (enemy.stun ?? 0) > 0)) {
    // Standardized 4×4 minion sheet: Row 3 frames 0–1 are Hit Stagger (2–3 are defeat).
    row = atlas.rowMap.special;
    frame = Math.floor(state.elapsed * 8) % 2;
  } else if (enemy.state === 'recover' && enemy.freeze <= 0) {
    row = minionCfg ? atlas.rowMap.idle : atlas.rowMap.special;
    frame = Math.floor(state.elapsed * 6) % atlas.columns;
  }
  // Asura's remodeled 4x4 sheet: idle/vanguard (0) · rush (1) · sword/chain-flail combos (2) · leap/slam/recover (3).
  if (boss && enemy.bossId === 'inferno' && enemy.freeze <= 0) {
    const atk = enemy.bossAttack;
    if (atk) {
      const atkActive = atk.time - atk.windup;
      if (atk.kind === 'twinFlurry') { row = 1; frame = atkActive < 0 ? 0 : atkActive < 0.15 ? 1 : atkActive < 0.45 ? 2 : 3; }
      else if (atk.kind === 'chainSnare') { row = 2; frame = atkActive < 0 ? 0 : 2; }
      else if (atk.kind === 'brazierVolley') { row = 2; frame = atkActive < 0.35 ? 1 : 3; }
      else if (atk.kind === 'ashTempest') { row = 3; frame = 1; }
      else { row = 3; frame = atkActive < 0 ? 0 : 2; }
    } else if (enemy.state === 'recover') { row = 3; frame = 3; }
    else if (enemy.state === 'windup') { row = 1; frame = 0; }
    else { row = 0; frame = [0, 1, 2, 3][Math.floor(state.elapsed * 2.5) % 4]; }
  }
  // Dragon-Oni's remodeled 4x4 sheet: idle (0) · glide lunge (1) · crescent/dragon-maw/thrust (2) · storm/plunge/shatter/recover (3).
  if (boss && enemy.bossId === 'dragononi' && enemy.freeze <= 0) {
    const atk = enemy.bossAttack;
    if (atk) {
      const atkActive = atk.time - atk.windup;
      if (atk.kind === 'shadowGlaiveCrescent') { row = 1; frame = atkActive < 0 ? 0 : atkActive < 0.2 ? 1 : atkActive < 0.5 ? 2 : 3; }
      else if (atk.kind === 'draconicMaw') { row = 2; frame = atkActive < 0 ? 1 : 2; }
      else if (atk.kind === 'stormGlaiveDive') { if (atkActive < 0) { row = 3; frame = 1; } else { row = 2; frame = 3; } }
      else if (atk.kind === 'twinVortex') { row = 3; frame = 0; }
      else if (atk.kind === 'obsidianFangs') { if (atkActive < 0) { row = 0; frame = 1; } else { row = 3; frame = 2; } }
      else if (atk.kind === 'crescentEclipse') { row = 3; frame = atkActive < 4.1 ? 2 : 0; }
    } else if (enemy.state === 'recover') { row = 3; frame = 3; }
    else if (enemy.state === 'windup') { row = 0; frame = 1; }
    else { row = 0; frame = [0, 2, 1, 3][Math.floor(state.elapsed * 2.2) % 4]; }
  }
  // Demon God's remodeled 4x4 sheet: idle (0) · shadow glide (1) · crimson crescent sweeps (2) · overhead/plunge/pillar/recover (3).
  if (boss && enemy.bossId === 'demongod' && enemy.freeze <= 0) {
    const atk = enemy.bossAttack;
    if (atk) {
      const atkActive = atk.time - atk.windup;
      if (atk.kind === 'abyssalGlide') { row = 1; frame = atkActive < 0 ? 0 : atkActive < 0.28 ? 1 : atkActive < 0.5 ? 2 : 3; }
      else if (atk.kind === 'bloodMoonCrescent') { row = 2; frame = atkActive < 0 ? 0 : atkActive < 0.35 ? 1 : 2; }
      else if (atk.kind === 'judgmentPlunge') { if (atkActive < 0) { row = 3; frame = 0; } else { row = 3; frame = 1; } }
      else if (atk.kind === 'crimsonBarrage') { row = 3; frame = 2; }
      else if (atk.kind === 'abyssRiftSnare') { if (atkActive < 1.3) { row = 3; frame = 2; } else { row = 1; frame = 3; } }
      else if (atk.kind === 'bloodEclipseCataclysm') { row = 3; frame = 2; }
    } else if (enemy.state === 'recover') { row = 3; frame = 3; }
    else if (enemy.state === 'windup') { row = 0; frame = 1; }
    else { row = 0; frame = [0, 1, 2, 3][Math.floor(state.elapsed * 2) % 4]; }
  }
  // Kitsune's sheet rows are semantic: stance · mist-glide/clones · phantom thrust · spirit cast.
  if (boss && enemy.bossId === 'kitsune' && enemy.freeze <= 0) {
    const atk = enemy.bossAttack;
    if (atk) {
      const atkActive = atk.time - atk.windup;
      if (atk.kind === 'spiritMistDash') { row = 1; frame = atkActive < 0 ? 0 : atkActive < 0.2 ? 1 : atkActive < 0.5 ? 2 : 3; }
      else if (atk.kind === 'mirageAmbush') { row = 1; frame = atkActive < 0 ? 0 : 2; }
      else if (atk.kind === 'phantomThrust') { row = 2; frame = atkActive < 0 ? 0 : atkActive < 0.35 ? 1 : atkActive < 1 ? 2 : 3; }
      else if (atk.kind === 'foxFireSpire') { row = 3; frame = atkActive < 0 ? Math.floor(clamp(atk.time / atk.windup, 0, 1) * 3) : 2; }
      else if (atk.kind === 'wispBarrage') { row = 3; frame = atkActive < 0 ? 1 : 3; }
      else if (atk.kind === 'kitsuneRequiem') { row = 3; frame = atkActive < 0 ? 0 : Math.floor(state.elapsed * 5) % 4; }
    } else if (enemy.state === 'recover') { row = 3; frame = 2; }
    else if (enemy.state === 'windup') { row = 0; frame = 1; }
    else { row = 0; frame = [0, 1, 2, 3][Math.floor(state.elapsed * 2.2) % 4]; }
  }
  // Arachnid's supplied 4x4 sheet maps directly: idle (0) · skittering rush (1) · cross cleave (2) · venom-crystal stomp (3).
  if (boss && enemy.bossId === 'arachnid' && enemy.freeze <= 0) {
    const atk = enemy.bossAttack;
    if (atk) {
      const atkActive = atk.time - atk.windup;
      if (atk.kind === 'skitteringRush') { row = 1; frame = atkActive < 0 ? 0 : Math.min(3, Math.floor((atkActive / 0.75) * 4)); }
      else if (atk.kind === 'crossCleave') { row = 2; frame = atkActive < 0 ? 0 : Math.min(3, 1 + Math.floor((atkActive / 0.65) * 3)); }
      else if (atk.kind === 'venomCrystalStomp') { row = 3; frame = atkActive < 0 ? 0 : Math.min(3, Math.floor((atkActive / 0.85) * 4)); }
      else if (atk.kind === 'shadowSilkSnare') { row = atkActive < 0 ? 3 : 2; frame = atkActive < 0 ? 0 : Math.min(3, Math.floor(state.elapsed * 6) % 4); }
      else if (atk.kind === 'subterraneanAmbush') { row = atkActive < 0 ? 3 : 2; frame = atkActive < 0 ? 1 : 2; }
      else if (atk.kind === 'abyssalBroodCataclysm') {
        if (atkActive < 0.55) { row = 3; frame = Math.floor(state.elapsed * 4) % 3; }
        else { row = 2; frame = 3; }
      }
    } else if (enemy.state === 'recover') { row = 3; frame = 3; }
    else if (enemy.state === 'windup') { row = 0; frame = 2; }
    else { row = 0; frame = Math.floor(state.elapsed * 4.5) % 4; }
  }
  // Kurokage's dual 4x4 sheets share the lords' idle/run/attack/special contract,
  // and the sealed-to-Awakened swap only changes the asset — so the row map is the
  // same for both forms. Without this block he fell through to the generic path
  // and played the RUN cycle while standing still, then dropped back to it the
  // instant a skill's windup ended: a sovereign who never looked like he was
  // casting, and never looked like he was idle either.
  if (boss && enemy.bossId === 'kurokage' && enemy.freeze <= 0) {
    const atk = enemy.bossAttack;
    const awakened = (enemy.kurokagePhase ?? 1) === 3;
    if ((enemy.bossTransition ?? 0) > 0) {
      // The seventh seal breaking: the Awakened sheet's first two special frames
      // are the radiant burst, so the shatter flickers between exactly those.
      row = 3;
      frame = Math.floor(state.elapsed * 9) % 2;
    } else if (atk) {
      const atkActive = atk.time - atk.windup;
      const windupFrame = Math.floor(clamp(atk.time / Math.max(0.01, atk.windup), 0, 0.99) * 2);
      if (atk.kind === 'severingIaido') { row = 2; frame = atkActive < 0 ? windupFrame : atkActive < 0.16 ? 1 : atkActive < 0.42 ? 2 : 3; }
      else if (atk.kind === 'twinFlameEdict') { row = 2; frame = atkActive < 0 ? windupFrame : atkActive < 0.3 ? 1 : 3; }
      else if (atk.kind === 'tempestEclipse') { row = 2; frame = atkActive < 0 ? 0 : atkActive < 0.5 ? 2 : 3; }
      else if (atk.kind === 'mirageSilkSnare') { row = 3; frame = atkActive < 0 ? 0 : atkActive < 0.35 ? 1 : 2; }
      else if (atk.kind === 'sovereignsDecree') { row = 3; frame = Math.floor(state.elapsed * 5) % 2; }
      else if (atk.kind === 'judgmentSixSeals') { row = 3; frame = atkActive < 0 ? windupFrame : atkActive < 0.5 ? 2 : 3; }
      else if (atk.kind === 'calamityConvergence') { row = 3; frame = atkActive < 0 ? 1 : atkActive < 3 ? 2 : 3; }
    } else if ((enemy.exhaustTimer ?? 0) > 0) {
      // Kneeling: the Awakened sheet's special row ends on an actual kneeling
      // figure (frames 2–3), which is the pose the punish window deserves.
      row = 3;
      frame = 2;
    } else if (enemy.state === 'recover') {
      // Follow-through: the attack row's last frame is the settled slash.
      row = 2; frame = 3;
    } else if (Math.abs(state.player.x - enemy.x) > 170) {
      // Closing (or stalking through a windup): the run row, at his stride.
      row = 1;
      frame = Math.floor(state.elapsed * 7) % 4;
    } else {
      // In reach and between blows: idle, breathing on the phase's cadence.
      row = 0;
      frame = [0, 1, 2, 3][Math.floor(state.elapsed * (awakened ? 2.8 : 2.2)) % 4];
    }
  }
  // If the Awakened Form sheet has not landed yet, wear the sealed one rather
  // than drawing nothing: a boss missing his body is indistinguishable from a
  // bug, and the swap can happen mid-fight on a cold cache.
  const image = usableImage(assets.get(bodyAtlas.asset), atlas.width, atlas.height)
    ?? (bodyAtlas === atlas ? null : usableImage(assets.get(atlas.asset), atlas.width, atlas.height));
  if (!image) {
    // A body sheet that never arrived (cold cache, timed-out wave, or the
    // Kurokage phase-3 swap whose sheet is only in the background waves) would
    // otherwise strand the boss as the procedural triangle for the whole fight.
    // Self-heal the request; the fallback renders this frame, real art next.
    requestAtlasArt(assets, bodyAtlas.asset);
  }

  ctx.save();
  ctx.translate(snappedCoord(x), snappedCoord(y));
  {
    const shadowScale = clamp(1 - airHeight / 180, 0.48, 1);
    const radiusX = Math.max(16, size * 0.34 - airHeight * 0.05);
    const radiusY = Math.max(6, (boss ? 12 : 10) * shadowScale);
    ctx.save();
    ctx.translate(0, airHeight + 3);
    ctx.scale(1, radiusY / radiusX);
    const shadow = ctx.createRadialGradient(0, 0, 2, 0, 0, radiusX);
    shadow.addColorStop(0, `rgba(0,0,0,${0.6 * shadowScale})`);
    shadow.addColorStop(0.56, `rgba(0,0,0,${0.34 * shadowScale})`);
    shadow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shadow;
    ctx.beginPath();
    ctx.arc(0, 0, radiusX, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (enemy.state === 'windup' && enemy.freeze <= 0) {
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.65 + Math.sin(state.elapsed * 18) * 0.25;
    ctx.beginPath();
    ctx.arc(0, -size * 0.45, size * 0.52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fb7185';
    ctx.font = 'bold 22px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, enemy.heroId ? -size - 62 : -size * 0.82); // hero clones: telegraph above their plate
  }
  if (image) {
    ctx.save();
    ctx.scale(facing, 1);
    if ((enemy.bossAttack?.kind === 'demonicCyclone' || enemy.bossAttack?.kind === 'ashTempest') && enemy.bossAttack.time >= enemy.bossAttack.windup) {
      ctx.translate(0, -size * 0.45);
      ctx.rotate(state.elapsed * 20);
      ctx.translate(0, size * 0.45);
    }
    ctx.globalAlpha = enemy.freeze > 0 ? 0.9 : enemy.slow > 0 ? 0.72 : enemy.flash > 0 ? 0.85 : 1;
    ctx.filter = richEffectsEnabled ? (enemy.flash > 0 ? 'brightness(2.2)' : enemy.freeze > 0 ? 'brightness(1.12) saturate(0.65)' : 'none') : 'none';
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = richEffectsEnabled ? 'medium' : 'low';
    // Kitsune's supplied sheet keeps ~6% empty padding under her feet (alpha
    // bottom 0.93-0.95 of the cell vs 0.963-0.975 for bosses 1-4), so the
    // generic -size seat leaves her hovering ~17px above the lane line.
    // 0.955 drops her art back onto it; re-measure if the sheet is replaced.
    const seat = boss && enemy.bossId === 'kitsune' ? -size * 0.955 : -size;
    ctx.drawImage(
      image,
      frame * cellOf(image, atlas.columns),
      row * cellOf(image, atlas.columns),
      cellOf(image, atlas.columns),
      cellOf(image, atlas.columns),
      -size / 2,
      seat,
      size,
      size,
    );
    // Calamity Echo aura: a faint colored glow + outline so players immediately
    // recognize minified bosses summoned by Kurokage.
    if (enemy.calamityEcho && enemy.echoColor) {
      ctx.save();
      const echoPulse = 0.5 + Math.sin(state.elapsed * 4 + enemy.id) * 0.2;
      ctx.globalAlpha = 0.35 * echoPulse;
      ctx.strokeStyle = enemy.echoColor;
      ctx.lineWidth = 3;
      ctx.shadowColor = enemy.echoColor;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.ellipse(0, seat + size * 0.4, size * 0.42, size * 0.18, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.18 * echoPulse;
      ctx.fillStyle = enemy.echoColor;
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  } else if (boss && enemy.bossId === 'kitsune') {
    drawKitsuneFallback(ctx, size, facing, state.elapsed, (enemy.bossPhase ?? 1) === 2, enemy.flash > 0);
  } else {
    ctx.fillStyle = enemy.flash > 0 ? '#ffffff' : enemy.color;
    ctx.globalAlpha = enemy.slow > 0 ? 0.72 : 0.9;
    ctx.beginPath();
    ctx.moveTo(-size * 0.25, -size * 0.12);
    ctx.lineTo(-size * 0.18, -size * 0.65);
    ctx.lineTo(0, -size * 0.82);
    ctx.lineTo(size * 0.2, -size * 0.62);
    ctx.lineTo(size * 0.28, -size * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.moveTo(-size * 0.17, -size * 0.7);
    ctx.lineTo(-size * 0.35, -size * 0.98);
    ctx.lineTo(-size * 0.04, -size * 0.79);
    ctx.lineTo(size * 0.17, -size * 0.72);
    ctx.lineTo(size * 0.34, -size * 0.98);
    ctx.lineTo(size * 0.18, -size * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = enemy.state === 'windup' ? '#fff1f2' : '#fb7185';
    ctx.beginPath();
    ctx.arc(-size * 0.08, -size * 0.53, 3, 0, Math.PI * 2);
    ctx.arc(size * 0.08, -size * 0.53, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Yuki's Chilled: an icy tint deepening with stacks, plus the Frostbite
  // mark sheet overhead (Chill 1-4 loops, Freeze lock, and the one-shot Ice
  // Shatter burst drawn separately in drawFrostShatterBursts). The old pip
  // row survives as the fallback when the sheet has not landed yet.
  const chillStacks = chillStacksOf(enemy);
  const frozenSolid = enemy.freeze > 0;
  if (chillStacks > 0 || frozenSolid) {
    const tintStacks = frozenSolid ? YUKI_FROSTBITE.maxStacks : chillStacks;
    ctx.save();
    ctx.globalAlpha = 0.1 + tintStacks * 0.045;
    ctx.fillStyle = '#67e8f9';
    ctx.beginPath();
    ctx.ellipse(0, -size * 0.45, size * 0.34, size * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const markImage = usableImage(
      assets.get(YUKI_FROSTBITE_MARK_ATLAS.asset),
      YUKI_FROSTBITE_MARK_ATLAS.width,
      YUKI_FROSTBITE_MARK_ATLAS.height,
    );
    if (!markImage) requestAtlasArt(assets, YUKI_FROSTBITE_MARK_ATLAS.asset);
    // Tone-down (MARK_TONE): 1–2 stacks hold the first frame of their pair and
    // breathe slowly; the loop only animates at the top tiers and while frozen.
    const held = !frozenSolid && chillStacks <= MARK_TONE.breatheMaxStacks;
    const markFrame = markImage
      ? frostbiteMarkFrame(chillStacks, frozenSolid, state.elapsed * 1000, !held)
      : null;
    if (markImage && markFrame !== null) {
      // Cell bottom on the lane line, centred on the demon, at a fraction of its
      // body width so the brand sits on the target instead of over its silhouette.
      const { sx, sy, cell: markCell } = frostbiteMarkCell(markImage, markFrame);
      const markSize = markBodyWidth(enemy) * MARK_TONE.stackScale;
      const breathe = held
        ? MARK_TONE.breatheDepth * (0.5 + 0.5 * Math.sin(state.elapsed * Math.PI * 2 * MARK_TONE.breatheHz))
        : 0;
      ctx.save();
      ctx.globalAlpha = (enemy.dead || enemy.hp <= 0 ? MARK_TONE.dyingMarkAlpha : 1) * (MARK_TONE.stackAlpha - breathe);
      // Stack rows stay normal-blended; only the Freeze lock row is allowed to glow.
      if (frozenSolid) ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(
        markImage,
        sx,
        sy,
        markCell,
        markCell,
        -markSize / 2,
        -markSize,
        markSize,
        markSize,
      );
      ctx.restore();
    } else {
      ctx.save();
      const pipY = -size - 14;
      for (let i = 0; i < YUKI_FROSTBITE.maxStacks; i += 1) {
        ctx.globalAlpha = i < chillStacks ? 0.95 : 0.25;
        ctx.fillStyle = i < chillStacks ? '#a5f3fc' : '#155e75';
        ctx.beginPath();
        ctx.arc((i - (YUKI_FROSTBITE.maxStacks - 1) / 2) * 9, pipY, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  // Ren's Ignite brand: the ember mark loops by stack count (1–3) for as long
  // as the demon burns; the one-shot Finisher Lock / Inferno Pop rows are drawn
  // separately in drawIgniteFinisherBursts. Purely a readout — burn damage,
  // stack caps and detonations stay in the simulation.
  const igniteStacks = igniteStacksOf(enemy);
  if (igniteStacks > 0) {
    const markImage = usableImage(
      assets.get(REN_IGNITE_MARK_ATLAS.asset),
      REN_IGNITE_MARK_ATLAS.width,
      REN_IGNITE_MARK_ATLAS.height,
    );
    if (!markImage) requestAtlasArt(assets, REN_IGNITE_MARK_ATLAS.asset);
    // Tone-down (MARK_TONE): 1–2 stacks hold the first frame of their tier and
    // breathe slowly; only the max tier animates.
    const held = igniteStacks <= MARK_TONE.breatheMaxStacks;
    const markFrame = markImage ? igniteMarkFrame(igniteStacks, state.elapsed * 1000, !held) : null;
    if (markImage && markFrame !== null) {
      // Cell bottom on the lane line, centred on the demon, at a fraction of its
      // body width so the brand sits on the target instead of over its silhouette.
      const { sx, sy, cell } = atlasCellRect(markImage, markFrame, REN_IGNITE_MARK_ATLAS.columns);
      const markSize = markBodyWidth(enemy) * MARK_TONE.stackScale;
      const breathe = held
        ? MARK_TONE.breatheDepth * (0.5 + 0.5 * Math.sin(state.elapsed * Math.PI * 2 * MARK_TONE.breatheHz))
        : 0;
      ctx.save();
      ctx.globalAlpha = (enemy.dead || enemy.hp <= 0 ? MARK_TONE.dyingMarkAlpha : 1) * (MARK_TONE.stackAlpha - breathe);
      ctx.drawImage(markImage, sx, sy, cell, cell, -markSize / 2, -markSize, markSize, markSize);
      ctx.restore();
    }
  }
  if (boss && enemy.bossId === 'samurai' && (enemy.bossPhase ?? 1) === 2) {
    const cycloneAtlas = SAMURAI_BOSS_ATLASES.demonicCyclone;
    const cycloneArtwork = usableImage(assets.get(cycloneAtlas.asset), cycloneAtlas.width, cycloneAtlas.height);
    drawDemonicFlames(
      ctx,
      size,
      state.elapsed,
      enemy.bossAttack?.kind === 'demonicCyclone'
        && enemy.bossAttack.time >= enemy.bossAttack.windup
        && !cycloneArtwork,
    );
  }
  if (boss && enemy.bossId === 'inferno' && (enemy.bossPhase ?? 1) === 2) {
    drawAsuraFlames(ctx, size, state.elapsed);
  }
  if (boss && enemy.bossId === 'dragononi' && (enemy.bossPhase ?? 1) === 2) {
    drawDragonOniStormArcs(ctx, size, state.elapsed);
  }
  if (boss && enemy.bossId === 'demongod' && (enemy.bossPhase ?? 1) === 2) {
    drawDemonGodStormArcs(ctx, size, state.elapsed);
  }
  if (boss && enemy.bossId === 'arachnid' && (enemy.bossPhase ?? 1) === 2) {
    drawArachnidPhaseAura(ctx, size, state.elapsed);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  if (boss && enemy.bossId === 'kitsune' && enemy.freeze <= 0) {
    drawKitsuneAttackFx(ctx, state, enemy, size);
  }
  drawFreeze(ctx, state, enemy, size);
  drawZekoStatus(ctx, state, enemy, size);

  const barWidth = boss ? 144 : enemy.kind === 'armored' ? 100 : 72;
  const barHeight = boss ? 8 : 7;
  const barMargin = 8;
  const camX = state.cameraX ?? 0;
  const barX = clamp(x - barWidth / 2, camX - viewExtraHalf() + barMargin, camX - viewExtraHalf() + activeViewWidth - barWidth - barMargin);
  const barY = clamp(y - size * 0.82 - 14, 16, GAME_HEIGHT - barHeight - barMargin);
  const barCenterX = barX + barWidth / 2;
  const hpRatio = clamp(enemy.hp / enemy.maxHp, 0, 1);
  const fillWidth = barWidth * hpRatio;
  const enragedSamurai = boss && enemy.bossId === 'samurai' && (enemy.bossPhase ?? 1) === 2;

  let statusCenterX = barCenterX;
  let statusTopY = barY;
  if (enemy.heroId) {
    // Proper enemy hero plate (mirrors the player plate): bust portrait,
    // name, HP bar + numbers, and ULT charge — instead of the generic
    // demon bar. Only hero clones get this; demons keep the bar below.
    const heroCfg = CHARACTERS[enemy.heroId];
    const plateW = 168;
    const plateH = 44;
    const plateX = clamp(x - plateW / 2, camX - viewExtraHalf() + 8, camX - viewExtraHalf() + activeViewWidth - plateW - 8);
    const plateTop = clamp(y - size - 54, 8, GAME_HEIGHT - plateH - 8);
    statusCenterX = plateX + plateW / 2;
    statusTopY = plateTop;
    const ultLeft = enemy.cloneUltCd ?? CLONE_ULT_CD;
    const ultCharge = clamp(1 - ultLeft / CLONE_ULT_CD, 0, 1);
    const ultReady = ultLeft <= 0;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(plateX, plateTop, plateW, plateH, 8);
    ctx.fillStyle = 'rgba(7,10,18,.88)';
    ctx.fill();
    ctx.strokeStyle = heroCfg.color;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(plateX + 8, plateTop + 1.5, plateW - 16, 2);
    // Bust portrait in a hero-ringed circle (same crop as the HUD portrait).
    const portX = plateX + 16;
    const portY = plateTop + 14;
    const portR = 10;
    ctx.save();
    ctx.beginPath();
    ctx.arc(portX, portY, portR, 0, Math.PI * 2);
    ctx.clip();
    if (image) {
      const crop = PORTRAIT_BUST_CROPS[enemy.heroId];
      // Scale crop coords by cell/512: on mobile the atlas is 1024² (256px
      // cells) vs the desktop 2048² (512px) the crops were authored against.
      const cell = cellOf(image, atlas.columns);
      const cellScale = cell / 512;
      ctx.drawImage(image, crop.x * cellScale, atlas.rowMap.idle * cell + crop.y * cellScale, crop.size * cellScale, crop.size * cellScale, portX - portR, portY - portR, portR * 2, portR * 2);
    } else {
      ctx.fillStyle = heroCfg.color;
      ctx.fillRect(portX - portR, portY - portR, portR * 2, portR * 2);
      ctx.fillStyle = '#0b0f17';
      ctx.font = 'bold 11px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(heroCfg.name[0], portX, portY + 1);
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(portX, portY, portR, 0, Math.PI * 2);
    ctx.strokeStyle = heroCfg.color;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Name (with class when it fits beside the HP numbers) + HP numbers.
    ctx.textBaseline = 'middle';
    const hpText = `${Math.max(0, Math.ceil(enemy.hp))} / ${enemy.maxHp}`;
    ctx.font = 'bold 9px system-ui';
    const hpTextW = ctx.measureText(hpText).width;
    ctx.font = 'bold 10px system-ui';
    const fullName = `${heroCfg.name} · ${heroCfg.className}`;
    const shownName = ctx.measureText(fullName).width <= plateW - 29 - 8 - hpTextW - 6 ? fullName : heroCfg.name;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(shownName, plateX + 29, portY);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fecdd3';
    ctx.font = 'bold 9px system-ui';
    ctx.fillText(hpText, plateX + plateW - 8, portY);
    // HP bar in the hero's own color.
    const hpBarX = plateX + 8;
    const hpBarY = plateTop + 21;
    const hpBarW = plateW - 16;
    ctx.fillStyle = 'rgba(255,255,255,.12)';
    ctx.beginPath();
    ctx.roundRect(hpBarX, hpBarY, hpBarW, 6, 3);
    ctx.fill();
    if (hpRatio > 0) {
      ctx.fillStyle = heroCfg.color;
      ctx.beginPath();
      ctx.roundRect(hpBarX, hpBarY, Math.max(3, hpBarW * hpRatio), 6, 3);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.24)';
      ctx.fillRect(hpBarX + 1, hpBarY + 1, Math.max(0, hpBarW * hpRatio - 2), 1.5);
    }
    // ULT charge bar (the clone snapshots the hero's energy economy).
    ctx.font = 'bold 7px system-ui';
    ctx.textAlign = 'left';
    ctx.fillStyle = ultReady ? '#fde68a' : 'rgba(253,230,138,.55)';
    ctx.fillText('ULT', plateX + 8, plateTop + 36);
    const ultBarX = plateX + 26;
    const ultBarW = plateW - 26 - 8 - 24;
    ctx.fillStyle = 'rgba(255,255,255,.12)';
    ctx.beginPath();
    ctx.roundRect(ultBarX, plateTop + 34, ultBarW, 4, 2);
    ctx.fill();
    if (ultCharge > 0) {
      ctx.globalAlpha = ultReady ? 0.75 + Math.sin(state.elapsed * 10) * 0.25 : 1;
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.roundRect(ultBarX, plateTop + 34, Math.max(3, ultBarW * ultCharge), 4, 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.textAlign = 'right';
    ctx.font = 'bold 8px system-ui';
    ctx.fillStyle = ultReady ? '#fde68a' : 'rgba(254,205,211,.75)';
    ctx.fillText(ultReady ? 'READY' : `${Math.floor(ultCharge * 100)}%`, plateX + plateW - 8, plateTop + 36);
    ctx.restore();
  } else {
  ctx.save();
  // Subtle outer dark halo backing so bars stay crisp over bright VFX
  ctx.fillStyle = 'rgba(0,0,0,.72)';
  ctx.fillRect(barX - 1, barY - 1, barWidth + 2, barHeight + 2);
  // Dark obsidian backing
  ctx.fillStyle = 'rgba(7,10,18,.94)';
  ctx.fillRect(barX, barY, barWidth, barHeight);
  // Crimson gradient fill (Phase 2 samurai keeps its purple-rose accent)
  if (fillWidth > 0) {
    const hpGrad = ctx.createLinearGradient(barX, barY, barX + barWidth, barY);
    if (enragedSamurai) {
      hpGrad.addColorStop(0, '#9333ea');
      hpGrad.addColorStop(1, '#e879f9');
    } else if (boss) {
      hpGrad.addColorStop(0, '#991b1b');
      hpGrad.addColorStop(0.55, '#dc2626');
      hpGrad.addColorStop(1, '#fb7185');
    } else {
      hpGrad.addColorStop(0, '#7f1d1d');
      hpGrad.addColorStop(0.55, '#dc2626');
      hpGrad.addColorStop(1, '#f43f5e');
    }
    ctx.fillStyle = hpGrad;
    ctx.fillRect(barX + 1, barY + 1, Math.max(0, fillWidth - 2), barHeight - 2);
    // Subtle top sheen
    ctx.fillStyle = 'rgba(255,255,255,.24)';
    ctx.fillRect(barX + 1, barY + 1, Math.max(0, fillWidth - 2), 1.5);
  }
  // Thin border
  ctx.strokeStyle = boss ? 'rgba(246,213,138,.58)' : 'rgba(226,232,240,.32)';
  ctx.lineWidth = 1;
  ctx.strokeRect(barX + 0.5, barY + 0.5, barWidth - 1, barHeight - 1);
  if (enragedSamurai) {
    ctx.fillStyle = '#e9d5ff';
    ctx.font = 'bold 10px system-ui';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(5,9,18,.9)';
    ctx.lineWidth = 3;
    ctx.strokeText('PHASE 2', barCenterX, Math.max(12, barY - 6));
    ctx.fillText('PHASE 2', barCenterX, Math.max(12, barY - 6));
  } else if (boss || enemy.kind === 'armored') {
    // Boss plate: name, the live fight clock and the phase he is in. The clock is
    // the number a lord fight actually asks for — "how long is this taking" — and
    // the phase count tells you whether the 3200 HP pool has even opened its
    // second half. Armored trash keeps its plain label.
    const name = enemy.bossId ? enemy.bossId.toUpperCase() : 'BOSS';
    // Calamity echoes and any boss-class enemy the fight log does not track keep
    // the old static plate; a logged lord gets the clock and his phase count.
    const fight = bossFightRecordFor(state, enemy);
    const phases = enemy.bossId ? bossPhaseCount(enemy.bossId) : 2;
    const tag = boss
      ? fight
        ? `${name} · ${formatFightClock(bossFightSeconds(state, enemy))} · P${bossPhaseReached(enemy)}/${phases}`
        : `${name} · Lv. ${state.player.level}`
      : `ARMORED · Lv. ${state.player.level}`;
    ctx.font = 'bold 9px system-ui';
    ctx.textAlign = 'center';
    const tagHalf = ctx.measureText(tag).width * 0.5 + 6;
    const tagX = clamp(barCenterX, camX - viewExtraHalf() + tagHalf, camX - viewExtraHalf() + activeViewWidth - tagHalf);
    const tagY = Math.max(11, barY - 5);
    ctx.strokeStyle = 'rgba(5,9,18,.92)';
    ctx.lineWidth = 3;
    ctx.strokeText(tag, tagX, tagY);
    ctx.fillStyle = boss ? '#f6d58a' : '#dbeafe';
    ctx.fillText(tag, tagX, tagY);
  }
  ctx.restore();
  }
  drawSpiritThreadStatus(ctx, state, enemy, statusCenterX, statusTopY, assets);
  drawZekoStaticPips(ctx, state, enemy, statusCenterX, statusTopY);
}

/** Soft-disc sprite per particle colour: one 32px radial disc drawn with
 *  drawImage beats an arc+fill path per particle — path fills are
 *  CPU-rasterized on many mobile browsers, small blits are not. */
const particleSpriteCache = new Map<string, HTMLCanvasElement>();

function particleSprite(color: string): HTMLCanvasElement | null {
  const cached = particleSpriteCache.get(color);
  if (cached) return cached;
  try {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const spriteCtx = canvas.getContext('2d');
    if (!spriteCtx) return null;
    const grad = spriteCtx.createRadialGradient(16, 16, 1, 16, 16, 16);
    grad.addColorStop(0, color);
    grad.addColorStop(0.55, color);
    grad.addColorStop(1, 'transparent');
    spriteCtx.fillStyle = grad;
    spriteCtx.fillRect(0, 0, 32, 32);
    if (particleSpriteCache.size >= 64) particleSpriteCache.clear();
    particleSpriteCache.set(color, canvas);
    return canvas;
  } catch {
    return null; // exotic canvas impls: caller falls back to arc paths
  }
}

/** `m:ss` for the live boss fight clock. Zero-padded seconds keep the tag from
 *  jittering in width as the fight runs past ten seconds. */
function formatFightClock(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** Per-context gradient cache: several gradients (backdrop shade, crit/ult
 *  text) are recreated identically every frame. Keyed by ctx via WeakMap so
 *  menu preview canvases never share another canvas's paint servers. */
const gradientCaches = new WeakMap<CanvasRenderingContext2D, Map<string, CanvasGradient>>();

function cachedGradient(
  ctx: CanvasRenderingContext2D,
  key: string,
  make: () => CanvasGradient,
): CanvasGradient {
  let cache = gradientCaches.get(ctx);
  if (!cache) {
    cache = new Map();
    gradientCaches.set(ctx, cache);
  }
  let gradient = cache.get(key);
  if (!gradient) {
    gradient = make();
    cache.set(key, gradient);
  }
  return gradient;
}

function drawEffects(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  graphics: GraphicsSettings = DEFAULT_GRAPHICS_SETTINGS,
): void {
  const step = graphics.combatVfx === 'low' ? 2 : 1;
  for (let i = 0; i < state.particles.length; i += step) {
    const particle = state.particles[i];
    ctx.globalAlpha = clamp(particle.life / particle.max, 0, 1);
    const sprite = particleSprite(particle.color);
    if (sprite) {
      // Soft edge replaces the old hard disc, so draw slightly larger.
      const r = particle.size * 1.35;
      ctx.drawImage(sprite, particle.x - r, particle.y - r, r * 2, r * 2);
    } else {
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  if (!graphics.damageNumbers) return;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  const camX = state.cameraX ?? 0;
  for (let i = 0; i < state.texts.length; i += 1) {
    const popup = state.texts[i];
    const maxLife = popup.maxLife ?? 0.72;
    const progress = clamp(1 - popup.life / maxLife, 0, 1);
    const fadeT = progress < 0.72 ? 0 : clamp((progress - 0.72) / 0.28, 0, 1);
    const alpha = 1 - fadeT * fadeT;
    const tier = popup.tier ?? 'normal';

    ctx.save();
    ctx.globalAlpha = alpha;

    if (tier === 'ultimate') {
      const popT = clamp(progress / 0.2, 0, 1);
      const popEase = 1 - Math.pow(1 - popT, 5);
      const pop = progress < 0.2 ? 1.2 - popEase * 0.2 : 1;
      ctx.font = '800 18px Georgia, serif';
      const textW = ctx.measureText(popup.text).width;
      const halfW = textW * 0.55 + 14;
      const px = clamp(popup.x, camX - viewExtraHalf() + halfW, camX - viewExtraHalf() + activeViewWidth - halfW);
      const py = clamp(popup.y, 26, GAME_HEIGHT - 22);
      ctx.translate(px, py);
      ctx.scale(pop, pop);

      const grad = cachedGradient(ctx, `ult:${Math.round(halfW / 16)}`, () => {
        const g = ctx.createLinearGradient(-halfW * 0.8, -10, halfW * 0.8, 10);
        g.addColorStop(0, '#fff7d6');
        g.addColorStop(0.5, '#f6d58a');
        g.addColorStop(1, '#8de7ff');
        return g;
      });

      // Subtle glowing halo + dark outline
      ctx.shadowColor = 'rgba(246, 213, 138, 0.72)';
      ctx.shadowBlur = 12;
      ctx.strokeStyle = 'rgba(5, 9, 18, 0.96)';
      ctx.lineWidth = 5;
      ctx.strokeText(popup.text, 0, 0);
      ctx.fillStyle = grad;
      ctx.fillText(popup.text, 0, 0);

      // Tapered underline glint
      ctx.shadowBlur = 0;
      const lineW = Math.min(180, textW * 0.82);
      const rule = cachedGradient(ctx, `rule:${Math.round(lineW / 16)}`, () => {
        const g = ctx.createLinearGradient(-lineW / 2, 0, lineW / 2, 0);
        g.addColorStop(0, 'rgba(246,213,138,0)');
        g.addColorStop(0.5, 'rgba(141,231,255,0.9)');
        g.addColorStop(1, 'rgba(246,213,138,0)');
        return g;
      });
      ctx.fillStyle = rule;
      ctx.fillRect(-lineW / 2, 11, lineW, 1.5);
    } else if (tier === 'crit') {
      const popT = clamp(progress / 0.22, 0, 1);
      const popEase = 1 - Math.pow(1 - popT, 5);
      const pop = progress < 0.22 ? 1.28 - popEase * 0.28 : 1;
      const jitterX = progress < 0.24 ? Math.sin(progress * 52) * (popup.jitter ?? 2.8) * (1 - progress / 0.24) : 0;
      ctx.font = '900 19px system-ui, sans-serif';
      const label = popup.text.toUpperCase().includes('CRIT') ? popup.text.replace(/\s*CRIT!?$/i, '') : popup.text;
      const halfW = Math.max(ctx.measureText(label).width, 34) * 0.58 + 10;
      const px = clamp(popup.x + jitterX, camX - viewExtraHalf() + halfW, camX - viewExtraHalf() + activeViewWidth - halfW);
      const py = clamp(popup.y, 26, GAME_HEIGHT - 18);
      ctx.translate(px, py);
      ctx.scale(pop, pop);

      const grad = cachedGradient(ctx, 'crit', () => {
        const g = ctx.createLinearGradient(0, -11, 0, 11);
        g.addColorStop(0, '#fef08a');
        g.addColorStop(0.52, '#fb923c');
        g.addColorStop(1, '#f43f5e');
        return g;
      });

      ctx.strokeStyle = 'rgba(5, 8, 16, 0.96)';
      ctx.lineWidth = 4.5;
      ctx.strokeText(label, 0, 0);
      ctx.fillStyle = grad;
      ctx.fillText(label, 0, 0);

      // Compact CRIT! tag tucked right above
      ctx.font = '800 9px system-ui, sans-serif';
      ctx.lineWidth = 3;
      ctx.strokeText('CRIT!', 0, -13);
      ctx.fillStyle = '#fde047';
      ctx.fillText('CRIT!', 0, -13);
    } else if (tier === 'elemental') {
      ctx.font = '700 11px system-ui, sans-serif';
      const textW = ctx.measureText(popup.text).width;
      const pillW = textW + 14;
      const pillH = 18;
      const px = clamp(popup.x, camX - viewExtraHalf() + pillW / 2 + 8, camX - viewExtraHalf() + activeViewWidth - pillW / 2 - 8);
      const py = clamp(popup.y, pillH / 2 + 8, GAME_HEIGHT - pillH / 2 - 8);
      ctx.translate(px, py);

      // Tinted dark-obsidian pill matching the hero/element accent
      ctx.fillStyle = 'rgba(6, 11, 20, 0.82)';
      ctx.beginPath();
      ctx.roundRect(-pillW / 2, -pillH / 2, pillW, pillH, 9);
      ctx.fill();
      ctx.strokeStyle = popup.color;
      ctx.globalAlpha = alpha * 0.72;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.globalAlpha = alpha;
      ctx.fillStyle = popup.color;
      ctx.fillText(popup.text, 0, 0.5);
    } else {
      const pop = progress < 0.14 ? 1.12 - (progress / 0.14) * 0.12 : 1;
      ctx.font = '800 15px system-ui, sans-serif';
      const halfW = ctx.measureText(popup.text).width * 0.54 + 8;
      const px = clamp(popup.x, camX - viewExtraHalf() + halfW, camX - viewExtraHalf() + activeViewWidth - halfW);
      const py = clamp(popup.y, 18, GAME_HEIGHT - 14);
      ctx.translate(px, py);
      ctx.scale(pop, pop);

      ctx.strokeStyle = 'rgba(6, 9, 16, 0.94)';
      ctx.lineWidth = 4;
      ctx.strokeText(popup.text, 0, 0);
      ctx.fillStyle = popup.color === '#ffffff' ? '#fff7e2' : popup.color;
      ctx.fillText(popup.text, 0, 0);
    }

    ctx.restore();
  }

  ctx.restore();
  ctx.globalAlpha = 1;
}

/**
 * Yuki's Ice Shatter bursts: the one-shot tail of the Frostbite mark sheet
 * (row 4, F13–F16) played where a frozen demon detonated. The simulation only
 * records where/when (visual-only `state.frostShatterBursts`); the 14 damage /
 * 95 px radius and the mark clearing itself stay in `damageEnemy`.
 */
function drawFrostShatterBursts(ctx: CanvasRenderingContext2D, state: GameState, assets: AssetLibrary): void {
  const bursts = state.frostShatterBursts;
  if (!bursts || bursts.length === 0) return;
  const image = usableImage(
    assets.get(YUKI_FROSTBITE_MARK_ATLAS.asset),
    YUKI_FROSTBITE_MARK_ATLAS.width,
    YUKI_FROSTBITE_MARK_ATLAS.height,
  );
  if (!image) {
    requestAtlasArt(assets, YUKI_FROSTBITE_MARK_ATLAS.asset);
    return;
  }
  // Sized to the AoE it announces: the art's visible burst fills ~83% of its
  // cell, so 1.2× the 190 px diameter lands the ring on the 95 px radius.
  const size = YUKI_FROSTBITE.shatterBurstRadius * 2 * YUKI_FROSTBITE_MARK.burstDiameterScale;
  const lastFrame = YUKI_FROSTBITE_MARK.shatterBurst[YUKI_FROSTBITE_MARK.shatterBurst.length - 1];
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = richEffectsEnabled ? 'medium' : 'low';
  // Tone-down (MARK_TONE): the burst row is one of the two rows allowed to
  // glow, and at most `maxBursts` of them draw in a frame (newest first) so a
  // dense wave cannot stack a wall of flashes.
  ctx.globalCompositeOperation = 'lighter';
  for (let i = Math.max(0, bursts.length - MARK_TONE.maxBursts); i < bursts.length; i += 1) {
    const burst = bursts[i];
    const frame = frostbiteShatterFrame((state.elapsed - burst.at) * 1000);
    if (frame === null) continue;
    const { sx, sy, cell } = frostbiteMarkCell(image, frame);
    const ground = groundY(burst.lane);
    ctx.globalAlpha = frame === lastFrame ? MARK_TONE.burstTailAlpha : 1;
    ctx.drawImage(
      image,
      sx,
      sy,
      cell,
      cell,
      burst.x - size / 2,
      ground - size,
      size,
      size,
    );
  }
  ctx.restore();
}

/**
 * Ren's Ignite detonations: the Finisher Lock row (F09–F12) when a dragon-fire
 * finisher landed on a max-stack brand, chained into the Inferno Pop row
 * (F13–F16). The simulation only records where/when (`state.ignitePopBursts`,
 * visual-only); the detonation damage and the brand clearing stay in the sim.
 */
function drawIgniteFinisherBursts(ctx: CanvasRenderingContext2D, state: GameState, assets: AssetLibrary): void {
  const bursts = state.ignitePopBursts;
  if (!bursts || bursts.length === 0) return;
  const image = usableImage(
    assets.get(REN_IGNITE_MARK_ATLAS.asset),
    REN_IGNITE_MARK_ATLAS.width,
    REN_IGNITE_MARK_ATLAS.height,
  );
  if (!image) {
    requestAtlasArt(assets, REN_IGNITE_MARK_ATLAS.asset);
    return;
  }
  const columns = REN_IGNITE_MARK_ATLAS.columns;
  const lockTail = REN_IGNITE_MARK.finisherLock.frames[REN_IGNITE_MARK.finisherLock.frames.length - 1];
  const popTail = REN_IGNITE_MARK.infernoPop.frames[REN_IGNITE_MARK.infernoPop.frames.length - 1];
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = richEffectsEnabled ? 'medium' : 'low';
  // Tone-down (MARK_TONE): lock + pop are the glow rows, and at most
  // `maxBursts` of them draw in a frame (newest first).
  ctx.globalCompositeOperation = 'lighter';
  for (let i = Math.max(0, bursts.length - MARK_TONE.maxBursts); i < bursts.length; i += 1) {
    const burst = bursts[i];
    const hit = igniteFinisherFrame((state.elapsed - burst.at) * 1000, burst.lock);
    if (!hit) continue;
    const { sx, sy, cell } = atlasCellRect(image, hit.frame, columns);
    // The lock row is a brand-sized flourish; the pop is the detonation flash,
    // drawn a little larger than the demon it consumed.
    const size = burst.size * (hit.phase === 'lock' ? REN_IGNITE_MARK.markScale : REN_IGNITE_MARK.popScale);
    const ground = groundY(burst.lane);
    ctx.globalAlpha = hit.frame === lockTail || hit.frame === popTail ? MARK_TONE.burstTailAlpha : 1;
    ctx.drawImage(image, sx, sy, cell, cell, burst.x - size / 2, ground - size, size, size);
  }
  ctx.restore();
}

function drawMinionVfxBursts(ctx: CanvasRenderingContext2D, state: GameState, assets: AssetLibrary): void {
  const bursts = state.minionVfxBursts;
  if (!bursts || bursts.length === 0) return;
  ctx.save();
  // All 18 minion VFX sheets are opaque pure-black additive art — 'lighter'
  // is required even with glow off, otherwise attack/defeat bursts paint
  // their black matte as a square (the reported "demons die inside a black
  // box" on mobile). Bursts are short and capped (24), so the blend pass is
  // affordable; correctness wins over the glow-off fallback here.
  ctx.globalCompositeOperation = 'lighter';
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = richEffectsEnabled ? 'medium' : 'low';
  // Glow-off: draw only the 12 most recent bursts and shrink them — 24
  // simultaneous screen-blended mattes during a wave-clear pile-up was a
  // real Stage-6 fill cost. Attack/defeat readability is unaffected.
  const burstStart = richEffectsEnabled ? 0 : Math.max(0, bursts.length - 12);
  for (let i = burstStart; i < bursts.length; i += 1) {
    const burst = bursts[i];
    const atlas = MINION_VFX_ATLASES[burst.minionId];
    const image = usableImage(assets.get(atlas.asset), atlas.width, atlas.height);
    if (!image) continue;
    const progress = clamp(burst.time / burst.duration, 0, 0.999);
    const frame = Math.floor(progress * atlas.columns);
    const cfg = MINION_CONFIGS[burst.minionId];
    const y = groundY(burst.lane) - (cfg.aerial ? 20 : 0) - burst.size * 0.42;
    const fade = progress < 0.72 ? 1 : (1 - progress) / 0.28;
    ctx.save();
    ctx.translate(burst.x, y);
    ctx.scale(burst.facing, 1);
    ctx.globalAlpha = clamp(fade * 0.92, 0, 1);
    const burstSize = burst.size * mobileFxScale;
    ctx.drawImage(
      image,
      frame * cellOf(image, atlas.columns),
      burst.row * cellOf(image, atlas.columns),
      cellOf(image, atlas.columns),
      cellOf(image, atlas.columns),
      -burstSize * 0.5,
      -burstSize * 0.5,
      burstSize,
      burstSize,
    );
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Renders the dedicated 3-act cinematic Boss Intro Staging Sequence (3.10s):
 *  - Act 1 (0.00–0.85s): Arena dim, letterbox bars, spinning summoning sigil & swirling omen motes
 *  - Act 2 (0.85–2.20s): Per-boss dramatic entrance (slam/erupt/dive/descend/mist/emerge), shockwave,
 *                        kanji watermark & Title Card (bossTitle + bossThreat + skip hint)
 *  - Act 3 (2.20–3.10s): Letterbox retract & crisp gold FIGHT! callout releasing live combat
 */
/** Dojo hero-duel count-in: big center-screen ROUND 1 / 3 / 2 / 1 / FIGHT!
 *  text (Street Fighter staging). Each phase punches in oversized and settles;
 *  FIGHT! reads hotter (orange) and lingers briefly while play resumes.
 *  Pure canvas text — no image asset needed. */
function drawDojoCountdown(ctx: CanvasRenderingContext2D, state: GameState): void {
  const remaining = state.dojoCountdown ?? 0;
  const flash = state.dojoFightFlash ?? 0;
  if (remaining <= 0 && flash <= 0) return;
  const isFight = remaining <= 0;
  const label = remaining > 0 ? dojoCountdownPhase(remaining).label : 'FIGHT!';
  const progress = remaining > 0
    ? dojoCountdownPhase(remaining).progress
    : 1 - flash / DOJO_FIGHT_FLASH_TIME;
  const punch = 1 + (isFight ? 0.4 : 0.28) * Math.pow(1 - Math.max(0, Math.min(1, progress)), 2);
  const cx = activeViewWidth / 2;
  const cy = GAME_HEIGHT / 2 - 30;
  ctx.save();
  ctx.globalAlpha = isFight ? Math.min(1, flash * 3) : 1;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const scrim = ctx.createLinearGradient(cx - 340, cy, cx + 340, cy);
  scrim.addColorStop(0, 'rgba(6,12,24,0)');
  scrim.addColorStop(0.28, 'rgba(6,12,24,.42)');
  scrim.addColorStop(0.5, 'rgba(6,12,24,.52)');
  scrim.addColorStop(0.72, 'rgba(6,12,24,.42)');
  scrim.addColorStop(1, 'rgba(6,12,24,0)');
  ctx.fillStyle = scrim;
  ctx.fillRect(cx - 340, cy - 60, 680, 120);

  const rule = ctx.createLinearGradient(cx - 270, 0, cx + 270, 0);
  rule.addColorStop(0, 'rgba(246,213,138,0)');
  rule.addColorStop(0.32, 'rgba(246,213,138,.78)');
  rule.addColorStop(0.5, 'rgba(141,231,255,.92)');
  rule.addColorStop(0.68, 'rgba(246,213,138,.78)');
  rule.addColorStop(1, 'rgba(246,213,138,0)');
  ctx.fillStyle = rule;
  ctx.fillRect(cx - 270, cy - 54, 540, 1.5);
  ctx.fillRect(cx - 210, cy + 52, 420, 1);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(punch, punch);
  ctx.shadowColor = isFight ? 'rgba(127,29,29,0.92)' : 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = isFight ? 18 : 12;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = isFight ? '#ffb03a' : '#f6d58a';
  const fontPx = isFight ? 92 : label === 'ROUND 1' ? 56 : 88;
  ctx.font = `bold ${fontPx}px Georgia`;
  ctx.fillText(label, 0, 0);
  ctx.restore();

  if (state.bannerSub) {
    ctx.shadowColor = 'rgba(0,0,0,.85)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 1;
    ctx.fillStyle = '#9ceeff';
    ctx.font = '600 15px system-ui';
    ctx.fillText(state.bannerSub, cx, cy + 68);
  }
  ctx.restore();
}

function drawBossIntroScene(ctx: CanvasRenderingContext2D, state: GameState, assets: AssetLibrary): void {
  const bi = state.bossIntro;
  if (!bi) return;
  const spec = BOSS_INTRO_SPECS[bi.bossId];
  const t = bi.timer;
  const p = clamp(t / bi.duration, 0, 1);
  const footY = groundY(bi.lane);
  const cx = bi.x;
  const cy = footY - bi.size * 0.44;
  const barEnv = p < 0.14 ? p / 0.14 : p > 0.78 ? clamp((1 - p) / 0.22, 0, 1) : 1;

  ctx.save();

  // Soft dramatic vignette focusing attention on the summoning sigil.
  // Cached at full envelope strength; the per-frame envelope is applied via
  // globalAlpha so the gradient object is built once per boss/size.
  const vignette = cachedGradient(ctx, `intro-vig:${Math.round(cx)}:${Math.round(cy)}:${Math.round(bi.size)}:${activeViewWidth}`, () => {
    const g = ctx.createRadialGradient(cx, cy, bi.size * 0.22, cx, cy, activeViewWidth * 0.74);
    g.addColorStop(0, 'rgba(6, 8, 16, 0.08)');
    g.addColorStop(0.56, 'rgba(6, 8, 16, 0.34)');
    g.addColorStop(1, 'rgba(2, 4, 10, 0.62)');
    return g;
  });
  ctx.save();
  ctx.globalAlpha = barEnv;
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, activeViewWidth, GAME_HEIGHT);
  ctx.restore();

  // Spinning ground summoning sigil across Act 1 & Act 2
  const sigilAlpha = t < BOSS_INTRO_FIGHT_AT
    ? clamp(t / 0.4, 0, 1) * 0.85
    : clamp(1 - (t - BOSS_INTRO_FIGHT_AT) / 0.55, 0, 1) * 0.85;
  if (sigilAlpha > 0.02) {
    const pulse = 0.92 + Math.sin(t * 9.5) * 0.08;
    const rx = bi.size * 0.46 * pulse;
    const ry = rx * 0.27;
    ctx.save();
    ctx.globalCompositeOperation = additiveOp();
    ctx.globalAlpha = sigilAlpha;
    const glow = cachedGradient(ctx, `intro-glow:${spec.primaryColor}:${spec.secondaryColor}:${Math.round(cx)}:${Math.round(footY)}:${Math.round(rx * 1.15)}`, () => {
      const g = ctx.createRadialGradient(cx, footY + 2, 4, cx, footY + 2, rx * 1.15);
      g.addColorStop(0, spec.secondaryColor);
      g.addColorStop(0.45, spec.primaryColor);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      return g;
    });
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(cx, footY + 2, rx * 1.15, ry * 1.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Outer & inner arcane rings + rotating seal spokes
    ctx.strokeStyle = spec.secondaryColor;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(cx, footY + 2, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = spec.primaryColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(cx, footY + 2, rx * 0.72, ry * 0.72, 0, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 6; i += 1) {
      const a = t * 2.2 + (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * rx * 0.72, footY + 2 + Math.sin(a) * ry * 0.72);
      ctx.lineTo(cx + Math.cos(a) * rx, footY + 2 + Math.sin(a) * ry);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Dramatic vertical energy pillar right on arrival (t=0.85s..1.45s)
  if (t >= BOSS_INTRO_ARRIVE_AT - 0.1 && t < BOSS_INTRO_ARRIVE_AT + 0.65) {
    const bp = clamp((t - (BOSS_INTRO_ARRIVE_AT - 0.1)) / 0.75, 0, 1);
    const beamW = bi.size * (0.48 + (1 - bp) * 0.25);
    ctx.save();
    ctx.globalCompositeOperation = additiveOp();
    ctx.globalAlpha = Math.sin(bp * Math.PI) * 0.56;
    const beam = cachedGradient(ctx, `intro-beam:${spec.primaryColor}:${spec.secondaryColor}:${Math.round(cx)}:${Math.round(beamW / 8) * 8}`, () => {
      const g = ctx.createLinearGradient(cx - beamW / 2, 0, cx + beamW / 2, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.32, spec.primaryColor);
      g.addColorStop(0.5, spec.secondaryColor);
      g.addColorStop(0.68, spec.primaryColor);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      return g;
    });
    ctx.fillStyle = beam;
    ctx.fillRect(cx - beamW / 2, 0, beamW, footY + 6);
    ctx.restore();
  }

  // Expanding shockwave ring on arrival
  if (t >= BOSS_INTRO_ARRIVE_AT && t < BOSS_INTRO_ARRIVE_AT + 0.9) {
    const rp = (t - BOSS_INTRO_ARRIVE_AT) / 0.9;
    const eased = 1 - Math.pow(1 - rp, 3);
    ctx.save();
    ctx.globalCompositeOperation = additiveOp();
    ctx.globalAlpha = (1 - rp) * 0.78;
    ctx.strokeStyle = spec.secondaryColor;
    ctx.lineWidth = 4 * (1 - rp * 0.6);
    ctx.beginPath();
    ctx.ellipse(cx, footY - 2, 24 + eased * 290, 10 + eased * 58, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Animate the boss atlas sprite entering during Act 2 (0.85s .. 2.20s)
  if (t >= BOSS_INTRO_ARRIVE_AT && t < BOSS_INTRO_FIGHT_AT) {
    const atlas = BOSS_ATLASES[bi.bossId];
    const image = usableImage(assets.get(atlas.asset), atlas.width, atlas.height);
    if (image) {
      const ap = clamp((t - BOSS_INTRO_ARRIVE_AT) / 0.34, 0, 1);
      // Strong ease-out matching emil-design-eng cubic-bezier(0.23, 1, 0.32, 1)
      const easeOut = 1 - Math.pow(1 - ap, 5);
      let offsetY = 0;
      let alpha = 1;
      let scaleX = 1;
      let scaleY = 1;
      switch (spec.arrival) {
        case 'slam':
          offsetY = -(1 - easeOut) * 280;
          if (ap > 0.85) {
            const sq = Math.sin(((ap - 0.85) / 0.15) * Math.PI);
            scaleX = 1 + sq * 0.1;
            scaleY = 1 - sq * 0.1;
          }
          break;
        case 'erupt':
        case 'emerge':
          offsetY = (1 - easeOut) * 140;
          alpha = clamp(ap * 1.4, 0, 1);
          break;
        case 'dive':
        case 'descend':
          offsetY = -(1 - easeOut) * 210;
          alpha = clamp(ap * 1.5, 0, 1);
          break;
        case 'mist':
          alpha = easeOut;
          scaleX = 0.88 + easeOut * 0.12;
          scaleY = 0.94 + easeOut * 0.06;
          break;
      }

      // Switch from idle (row 0) to intimidating special/roar pose (row 3) briefly after landing
      const row = ap < 0.8 ? atlas.rowMap.idle : atlas.rowMap.special;
      const frame = Math.floor(t * 6) % atlas.columns;
      const sx = frame * cellOf(image, atlas.columns);
      const sy = row * cellOf(image, atlas.columns);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(cx, footY + offsetY);
      ctx.scale(-scaleX, scaleY); // face the player on the left
      ctx.drawImage(
        image,
        sx,
        sy,
        cellOf(image, atlas.columns),
        cellOf(image, atlas.columns),
        -bi.size / 2,
        -bi.size + 18,
        bi.size,
        bi.size,
      );
      if (ap < 0.35) {
        ctx.globalCompositeOperation = additiveOp();
        ctx.globalAlpha = (1 - ap / 0.35) * 0.65;
        ctx.drawImage(
          image,
          sx,
          sy,
          cellOf(image, atlas.columns),
          cellOf(image, atlas.columns),
          -bi.size / 2,
          -bi.size + 18,
          bi.size,
          bi.size,
        );
      }
      ctx.restore();
    }
  }

  // Subtle arrival impact flash
  if (t >= BOSS_INTRO_ARRIVE_AT && t < BOSS_INTRO_ARRIVE_AT + 0.18) {
    const fp = (t - BOSS_INTRO_ARRIVE_AT) / 0.18;
    ctx.save();
    ctx.globalCompositeOperation = additiveOp();
    ctx.fillStyle = spec.secondaryColor;
    ctx.globalAlpha = (1 - fp) * 0.38;
    ctx.fillRect(0, 0, activeViewWidth, GAME_HEIGHT);
    ctx.restore();
  }

  // Cinematic letterbox bars
  const barH = 40 * barEnv;
  if (barH > 0.5) {
    ctx.fillStyle = 'rgba(2, 5, 11, 0.92)';
    ctx.fillRect(0, 0, activeViewWidth, barH);
    ctx.fillRect(0, GAME_HEIGHT - barH, activeViewWidth, barH);
    ctx.fillStyle = spec.primaryColor;
    ctx.globalAlpha = barEnv * 0.4;
    ctx.fillRect(0, barH - 1, activeViewWidth, 1);
    ctx.fillRect(0, GAME_HEIGHT - barH, activeViewWidth, 1);
    ctx.globalAlpha = 1;
  }

  // Act 2 Boss Title Card (kanji seal + chapter label + bossTitle + bossThreat + skip pill)
  if (t >= BOSS_INTRO_ARRIVE_AT && t < BOSS_INTRO_FIGHT_AT + 0.25) {
    const inP = clamp((t - BOSS_INTRO_ARRIVE_AT) / 0.32, 0, 1);
    const outP = t >= BOSS_INTRO_FIGHT_AT ? clamp(1 - (t - BOSS_INTRO_FIGHT_AT) / 0.25, 0, 1) : 1;
    const cardAlpha = inP * outP;
    const centerY = 122 - (1 - inP) * 14;

    ctx.save();
    ctx.globalAlpha = cardAlpha;
    ctx.textAlign = 'center';

    // Feathered horizontal scrim band
    const scrim = cachedGradient(ctx, `intro-scrim:${activeViewWidth}:${Math.round(centerY)}`, () => {
      const g = ctx.createLinearGradient(activeViewWidth / 2 - 300, centerY, activeViewWidth / 2 + 300, centerY);
      g.addColorStop(0, 'rgba(4, 6, 12, 0)');
      g.addColorStop(0.22, 'rgba(4, 6, 12, 0.62)');
      g.addColorStop(0.5, 'rgba(4, 6, 12, 0.78)');
      g.addColorStop(0.78, 'rgba(4, 6, 12, 0.62)');
      g.addColorStop(1, 'rgba(4, 6, 12, 0)');
      return g;
    });
    ctx.fillStyle = scrim;
    ctx.fillRect(activeViewWidth / 2 - 300, centerY - 42, 600, 86);

    // Kanji seal watermark
    ctx.fillStyle = spec.primaryColor;
    ctx.globalAlpha = cardAlpha * 0.24;
    ctx.font = 'bold 66px Georgia, serif';
    ctx.fillText(spec.kanji, activeViewWidth / 2, centerY + 22);
    ctx.globalAlpha = cardAlpha;

    // Tapered accent rules
    const rule = cachedGradient(ctx, `intro-rule:${activeViewWidth}:${spec.primaryColor}`, () => {
      const g = ctx.createLinearGradient(activeViewWidth / 2 - 220, 0, activeViewWidth / 2 + 220, 0);
      g.addColorStop(0, 'rgba(246, 213, 138, 0)');
      g.addColorStop(0.3, spec.primaryColor);
      g.addColorStop(0.5, '#fde68a');
      g.addColorStop(0.7, spec.primaryColor);
      g.addColorStop(1, 'rgba(246, 213, 138, 0)');
      return g;
    });
    ctx.fillStyle = rule;
    ctx.fillRect(activeViewWidth / 2 - 220, centerY - 36, 440, 1.5);
    ctx.fillRect(activeViewWidth / 2 - 180, centerY + 34, 360, 1.2);

    ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
    ctx.shadowBlur = shadowBlurUnit(10);
    ctx.fillStyle = spec.secondaryColor;
    ctx.font = '800 10px system-ui, sans-serif';
    ctx.fillText(bi.label, activeViewWidth / 2, centerY - 19);

    ctx.shadowBlur = shadowBlurUnit(14);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText(bi.title, activeViewWidth / 2, centerY + 6);

    ctx.shadowBlur = shadowBlurUnit(8);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 11.5px system-ui, sans-serif';
    ctx.fillText(bi.threat, activeViewWidth / 2, centerY + 25);

    // Subtle skip prompt in bottom letterbox bar
    ctx.shadowBlur = shadowBlurUnit(0);
    ctx.globalAlpha = cardAlpha * 0.72;
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 9.5px system-ui, sans-serif';
    ctx.fillText('SPACE / ENTER · SKIP', activeViewWidth / 2, GAME_HEIGHT - 16);
    ctx.restore();
  }

  // Act 3 gold FIGHT! callout releasing live combat
  if (t >= BOSS_INTRO_FIGHT_AT) {
    const fp = clamp((t - BOSS_INTRO_FIGHT_AT) / (bi.duration - BOSS_INTRO_FIGHT_AT), 0, 1);
    const scale = fp < 0.2 ? 0.65 + (fp / 0.2) * 0.45 : 1.1 + (fp - 0.2) * 0.14;
    const alpha = fp < 0.18 ? fp / 0.18 : clamp(1 - (fp - 0.18) / 0.82, 0, 1);
    ctx.save();
    ctx.translate(activeViewWidth / 2, GAME_HEIGHT * 0.42);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
    ctx.shadowBlur = shadowBlurUnit(22);
    ctx.fillStyle = '#fde68a';
    ctx.font = '900 58px Georgia, serif';
    ctx.fillText('FIGHT!', 0, 18);
    ctx.lineWidth = 2;
    ctx.strokeStyle = spec.primaryColor;
    ctx.strokeText('FIGHT!', 0, 18);
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Renders the dedicated 3-act cinematic Boss Death Scene (3.95s):
 *  - Act 1 (0.00–0.55s): Final-blow white-gold radial flash, anime speed-lines & impact tremor
 *  - Act 2 (0.55–2.35s): Spotlight dim, letterbox bars, ground shockwaves & bespoke kneeling death sprite
 *  - Act 3 (2.35–3.95s): Dissolving upward disintegration strips, shatter ring & BOSS SLAIN banner
 */
function drawBossDeathScene(ctx: CanvasRenderingContext2D, state: GameState, assets: AssetLibrary): void {
  const bd = state.bossDeath;
  if (!bd) return;
  const spec = BOSS_DEATH_SPRITES[bd.bossId];
  const t = bd.timer;
  const p = clamp(t / bd.duration, 0, 1);
  const footY = groundY(bd.lane);
  const cx = bd.x;
  const cy = footY - bd.size * 0.44;

  // Smooth cinema envelope (fast ease-in, gentle ease-out near end)
  const barEnv = p < 0.12 ? p / 0.12 : p > 0.88 ? (1 - p) / 0.12 : 1;

  ctx.save();

  // Soft dramatic vignette spotlighting the fallen boss. Cached at full
  // dim strength (dimAlpha maxes at 0.46 * barEnv); barEnv via globalAlpha.
  const vignette = cachedGradient(ctx, `death-vig:${Math.round(cx)}:${Math.round(cy)}:${Math.round(bd.size)}:${activeViewWidth}`, () => {
    const g = ctx.createRadialGradient(cx, cy, bd.size * 0.25, cx, cy, activeViewWidth * 0.72);
    g.addColorStop(0, 'rgba(6, 8, 16, 0.083)');
    g.addColorStop(0.55, 'rgba(6, 8, 16, 0.331)');
    g.addColorStop(1, 'rgba(2, 4, 10, 0.543)');
    return g;
  });
  ctx.save();
  ctx.globalAlpha = barEnv;
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, activeViewWidth, GAME_HEIGHT);
  ctx.restore();

  // Ground scorch / spirit sigil beneath the kneeling boss
  const sigilAlpha = barEnv * (bd.phase === 'dissolve' ? 0.62 * (1 - clamp((t - 2.35) / 1.6, 0, 1)) : 0.72);
  if (sigilAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = sigilAlpha;
    const scorch = cachedGradient(ctx, `death-scorch:${spec.primaryColor}:${Math.round(cx)}:${Math.round(footY)}:${Math.round(bd.size)}`, () => {
      const g = ctx.createRadialGradient(cx, footY + 2, 4, cx, footY + 2, bd.size * 0.56);
      g.addColorStop(0, spec.primaryColor);
      g.addColorStop(0.42, 'rgba(0, 0, 0, 0.78)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      return g;
    });
    ctx.fillStyle = scorch;
    ctx.beginPath();
    ctx.ellipse(cx, footY + 2, bd.size * 0.56, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Expanding ground shockwave ring on impact (0s), kneel drop (0.55s) & soul shatter (2.35s)
  const rings: Array<{ start: number; dur: number; maxR: number; color: string; width: number }> = [
    { start: 0, dur: 0.65, maxR: 230, color: spec.secondaryColor, width: 4 },
    { start: 0.55, dur: 0.9, maxR: 270, color: spec.primaryColor, width: 3.5 },
    { start: 2.35, dur: 1.25, maxR: 370, color: spec.secondaryColor, width: 4.5 },
  ];
  for (const r of rings) {
    if (t < r.start || t > r.start + r.dur) continue;
    const rp = (t - r.start) / r.dur;
    const eased = 1 - Math.pow(1 - rp, 3);
    ctx.save();
    ctx.globalCompositeOperation = additiveOp();
    ctx.globalAlpha = (1 - rp) * 0.72;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = r.width * (1 - rp * 0.65);
    ctx.beginPath();
    ctx.ellipse(cx, footY - 4, 24 + eased * r.maxR, 8 + eased * (r.maxR * 0.2), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Bespoke 512×512 transparent Boss Death Sprite
  const image = usableImage(assets.get(spec.asset), spec.width, spec.height);
  if (image) {
    const tremor = t < 0.55 ? Math.sin(t * 72) * 5.8 * (1 - t / 0.55) : t < 0.85 ? Math.sin(t * 48) * 2.4 * (1 - (t - 0.55) / 0.3) : 0;
    const dropOffset = t < 0.55 ? -10 * (1 - t / 0.55) : 0;
    // Slight heavy squash settling into the kneel
    const settleP = clamp((t - 0.48) / 0.3, 0, 1);
    const squashX = t < 0.55 ? 1 : 1 + Math.sin(settleP * Math.PI) * 0.06;
    const squashY = t < 0.55 ? 1 : 1 - Math.sin(settleP * Math.PI) * 0.07;
    const drawSize = bd.size * 1.04;
    const dissolveP = bd.phase === 'dissolve' ? clamp((t - 2.35) / 1.48, 0, 1) : 0;
    const spriteAlpha = dissolveP > 0 ? clamp(1 - Math.pow(dissolveP, 1.3), 0, 1) : 1;

    // Backlit element rim glow behind the fallen boss (gentle dying pulse during kneel hold)
    const breathe = bd.phase === 'fall' ? 0.85 + Math.sin(t * 5.2) * 0.15 : 1;
    ctx.save();
    ctx.globalCompositeOperation = additiveOp();
    ctx.globalAlpha = spriteAlpha * breathe * (bd.phase === 'impact' ? 0.58 : bd.phase === 'dissolve' ? 0.78 * (1 - dissolveP * 0.35) : 0.38);
    const aura = cachedGradient(ctx, `death-aura:${spec.primaryColor}:${spec.secondaryColor}:${Math.round(cx)}:${Math.round(cy)}:${Math.round(drawSize)}`, () => {
      const g = ctx.createRadialGradient(cx, cy, drawSize * 0.08, cx, cy, drawSize * 0.58);
      g.addColorStop(0, spec.secondaryColor);
      g.addColorStop(0.45, spec.primaryColor);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      return g;
    });
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, drawSize * 0.58, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (spriteAlpha > 0.01) {
      ctx.save();
      ctx.translate(cx + tremor, footY + 6 + dropOffset);
      ctx.scale(bd.facing < 0 ? -squashX : squashX, squashY);

      if (dissolveP <= 0.01) {
        ctx.globalAlpha = spriteAlpha;
        ctx.drawImage(image, -drawSize / 2, -drawSize + 10, drawSize, drawSize);
      } else {
        // Horizontal feathered disintegration strips rising & fading apart.
        // Derive strip dimensions from the actual image, not the spec's hardcoded
        // 512: on mobile the death sprite is 256×256, so spec.width/height (512)
        // would make each source strip 2× too wide and out of bounds.
        const strips = 28;
        const sh = loadedImageHeight(image) / strips;
        const sw = loadedImageWidth(image);
        const dh = drawSize / strips;
        for (let i = 0; i < strips; i += 1) {
          const bandNorm = i / strips; // 0=top, 1=bottom
          const stripDelay = (1 - bandNorm) * 0.34;
          const sp = clamp((dissolveP - stripDelay) / 0.66, 0, 1);
          if (sp >= 1) continue;
          const driftX = Math.sin(i * 2.1 + t * 8.5) * sp * sp * 34;
          const liftY = -sp * sp * 42;
          ctx.globalAlpha = (1 - sp) * spriteAlpha;
          ctx.drawImage(
            image,
            0,
            i * sh,
            sw,
            sh,
            -drawSize / 2 + driftX,
            -drawSize + 10 + i * dh + liftY,
            drawSize,
            dh + 0.6,
          );
        }
      }

      // White-hot hit flash overlay during Act 1 final blow
      if (t < 0.3) {
        ctx.globalCompositeOperation = additiveOp();
        ctx.globalAlpha = (1 - t / 0.3) * 0.7;
        ctx.drawImage(image, -drawSize / 2, -drawSize + 10, drawSize, drawSize);
      }
      ctx.restore();
    }
  }

  // Act 1 anime radial speed-lines & impact screen flash
  if (t < 0.5) {
    const fp = t / 0.5;
    ctx.save();
    ctx.globalCompositeOperation = additiveOp();
    ctx.strokeStyle = spec.secondaryColor;
    ctx.globalAlpha = (1 - fp) * 0.55;
    for (let i = 0; i < 20; i += 1) {
      const angle = (i / 20) * Math.PI * 2 + 0.14;
      const inner = 72 + fp * 150;
      const outer = 520 + (i % 3) * 80;
      ctx.lineWidth = i % 2 === 0 ? 3 : 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
      ctx.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
      ctx.stroke();
    }
    if (t < 0.2) {
      ctx.fillStyle = '#fffbeb';
      ctx.globalAlpha = (1 - t / 0.2) * 0.52;
      ctx.fillRect(0, 0, activeViewWidth, GAME_HEIGHT);
    }
    ctx.restore();
  }

  // Cinematic letterbox bars (top & bottom)
  const barH = 40 * barEnv;
  if (barH > 0.5) {
    ctx.fillStyle = 'rgba(2, 5, 11, 0.92)';
    ctx.fillRect(0, 0, activeViewWidth, barH);
    ctx.fillRect(0, GAME_HEIGHT - barH, activeViewWidth, barH);
    ctx.fillStyle = spec.primaryColor;
    ctx.globalAlpha = barEnv * 0.38;
    ctx.fillRect(0, barH - 1, activeViewWidth, 1);
    ctx.fillRect(0, GAME_HEIGHT - barH, activeViewWidth, 1);
    ctx.globalAlpha = 1;
  }

  // Heroic BOSS SLAIN banner (enters cleanly right after kneel impact)
  if (t >= 0.6) {
    const bp = clamp((t - 0.6) / 0.42, 0, 1);
    const out = p > 0.89 ? clamp((1 - p) / 0.11, 0, 1) : 1;
    const bannerAlpha = bp * out;
    const centerY = 128 - (1 - bp) * 14;

    ctx.save();
    ctx.globalAlpha = bannerAlpha;
    ctx.textAlign = 'center';

    // Feathered backdrop band
    const scrim = cachedGradient(ctx, `death-scrim:${activeViewWidth}:${Math.round(centerY)}`, () => {
      const g = ctx.createLinearGradient(activeViewWidth / 2 - 260, centerY, activeViewWidth / 2 + 260, centerY);
      g.addColorStop(0, 'rgba(4, 6, 12, 0)');
      g.addColorStop(0.24, 'rgba(4, 6, 12, 0.58)');
      g.addColorStop(0.5, 'rgba(4, 6, 12, 0.72)');
      g.addColorStop(0.76, 'rgba(4, 6, 12, 0.58)');
      g.addColorStop(1, 'rgba(4, 6, 12, 0)');
      return g;
    });
    ctx.fillStyle = scrim;
    ctx.fillRect(activeViewWidth / 2 - 260, centerY - 38, 520, 74);

    // Subtle kanji seal watermark
    ctx.fillStyle = spec.primaryColor;
    ctx.globalAlpha = bannerAlpha * 0.22;
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText(spec.kanji, activeViewWidth / 2, centerY + 20);
    ctx.globalAlpha = bannerAlpha;

    // Tapered gold + boss-element rule lines
    const rule = cachedGradient(ctx, `death-rule:${activeViewWidth}:${spec.primaryColor}`, () => {
      const g = ctx.createLinearGradient(activeViewWidth / 2 - 200, 0, activeViewWidth / 2 + 200, 0);
      g.addColorStop(0, 'rgba(246, 213, 138, 0)');
      g.addColorStop(0.3, spec.primaryColor);
      g.addColorStop(0.5, '#fde68a');
      g.addColorStop(0.7, spec.primaryColor);
      g.addColorStop(1, 'rgba(246, 213, 138, 0)');
      return g;
    });
    ctx.fillStyle = rule;
    ctx.fillRect(activeViewWidth / 2 - 200, centerY - 32, 400, 1.5);
    ctx.fillRect(activeViewWidth / 2 - 165, centerY + 28, 330, 1.2);

    ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
    ctx.shadowBlur = shadowBlurUnit(14);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.fillText('BOSS SLAIN', activeViewWidth / 2, centerY + 4);

    ctx.shadowBlur = shadowBlurUnit(8);
    ctx.fillStyle = spec.secondaryColor;
    ctx.font = '800 11px system-ui, sans-serif';
    ctx.fillText(bd.name.toUpperCase(), activeViewWidth / 2, centerY + 22);
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Subtle warm-gold edge chevrons when live enemies sit outside the scrolled
 * horizontal camera window so the player always spots the next demon.
 */
/**
 * Draws travelling dodgeable projectiles fired by ranged caster minions
 * plus a subtle glowing cast aura around winding-up casters.
 */
function drawSpiritLantern(ctx: CanvasRenderingContext2D, state: GameState): void {
  if (state.mode !== 'lanternDefense' || state.lanternHp === undefined || !state.lanternMaxHp) return;
  const x = GAME_WIDTH / 2;
  const y = groundY(1);
  const ratio = Math.max(0, Math.min(1, state.lanternHp / state.lanternMaxHp));
  const pulse = 0.92 + Math.sin(state.elapsed * 4.2) * 0.08;
  const hitFlash = (state.lanternFlash ?? 0) > 0;
  ctx.save();

  // Warm sacred aura pool on ground
  const spriteH = 148;
  const spriteW = 72;
  const flameY = y - 101;
  const pool = ctx.createRadialGradient(x, flameY, 10, x, flameY, 132 * pulse);
  pool.addColorStop(0, hitFlash ? 'rgba(248,113,113,0.48)' : 'rgba(251,191,36,0.36)');
  pool.addColorStop(0.5, 'rgba(245,158,11,0.13)');
  pool.addColorStop(1, 'rgba(245,158,11,0)');
  ctx.fillStyle = pool;
  ctx.beginPath();
  ctx.arc(x, flameY, 132 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.48)';
  ctx.beginPath();
  ctx.ellipse(x, y + 3, 36, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  const img = getSpiritLanternImage();
  if (img) {
    ctx.drawImage(img, x - spriteW / 2, y - spriteH + 10, spriteW, spriteH);
    // Warm additive pulse over the lantern's glowing chamber
    ctx.save();
    ctx.globalCompositeOperation = screenOp();
    const glow = ctx.createRadialGradient(x, flameY, 3, x, flameY, 30 * pulse);
    glow.addColorStop(0, hitFlash ? 'rgba(254,202,202,0.68)' : ratio < 0.35 ? 'rgba(252,165,165,0.52)' : 'rgba(253,224,71,0.52)');
    glow.addColorStop(1, 'rgba(245,158,11,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, flameY, 30 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (hitFlash) {
      ctx.save();
      ctx.globalCompositeOperation = screenOp();
      const dmg = ctx.createRadialGradient(x, flameY, 8, x, flameY, 54);
      dmg.addColorStop(0, 'rgba(248,113,113,0.58)');
      dmg.addColorStop(1, 'rgba(239,68,68,0)');
      ctx.fillStyle = dmg;
      ctx.beginPath();
      ctx.arc(x, flameY, 54, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else {
    // Procedural fallback while sprite loads
    ctx.fillStyle = '#3b3346';
    ctx.fillRect(x - 16, y - 12, 32, 12);
    ctx.fillStyle = '#5c3c2e';
    ctx.fillRect(x - 5, y - 58, 10, 46);
    ctx.fillStyle = hitFlash ? '#fecaca' : ratio < 0.35 ? '#fca5a5' : '#fef3c7';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(x - 18, y - 92, 36, 38, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#292232';
    ctx.beginPath();
    ctx.moveTo(x - 28, y - 89);
    ctx.quadraticCurveTo(x, y - 110, x + 28, y - 89);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = hitFlash ? '#ef4444' : '#f59e0b';
    ctx.beginPath();
    ctx.arc(x, y - 73, 8 * pulse, 0, Math.PI * 2);
    ctx.fill();
  }

  // Floating world-space HP bar above roof
  const barW = 84;
  const barH = 8;
  const barX = x - barW / 2;
  const barY = y - spriteH - 4;
  ctx.fillStyle = 'rgba(15,12,24,0.88)';
  ctx.strokeStyle = 'rgba(251,191,36,0.75)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(barX - 1, barY - 1, barW + 2, barH + 2, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = ratio > 0.5 ? '#fbbf24' : ratio > 0.25 ? '#f97316' : '#ef4444';
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW * ratio, barH, 3);
  ctx.fill();

  ctx.font = '700 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fef3c7';
  ctx.fillText(`LANTERN ${Math.ceil(state.lanternHp)}/${state.lanternMaxHp}`, x, barY - 4);
  ctx.restore();
}

/**
 * Draws a ranged minion's projectile sheet, if that caster has one. Returns
 * true when the sheet was drawn (the caller then skips the procedural core).
 *
 * The sheet is opaque #000000 matte art, so it composites with `lighter` —
 * additive is correctness here, not glow, on every graphics preset including
 * glow-off. Frames map from projectile life: row 0 spawn (<12%), row 1 flight
 * loop at 10 fps, row 2 impact (75–92%), row 3 fade (92–100%). Drawn at 9× the
 * collision radius, matching the Kurokage projectile sheets, and mirrored by
 * `ctx.scale(dir, 1)` because the art is authored facing +X.
 */
function drawMinionProjectileAtlas(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  assets: AssetLibrary,
  p: EnemyProjectile,
  dir: 1 | -1,
): boolean {
  const atlas = MINION_PROJECTILE_ATLASES[p.minionId];
  if (!atlas) return false;
  const image = usableImage(assets.get(atlas.asset), atlas.width, atlas.height);
  if (!image) {
    // Not in the stage decode set on a cold cache: ask for the bytes so the
    // procedural fallback is replaced by the real sprite once it lands.
    requestAtlasArt(assets, atlas.asset);
    return false;
  }
  const t = Math.max(0, Math.min(0.9999, 1 - p.life / p.maxLife));
  const frameIdx = t < 0.12
    ? Math.floor((t / 0.12) * 4)
    : t < 0.75
      ? 4 + Math.floor((state.elapsed * 10 + p.id) % 4)
      : t < 0.92
        ? 8 + Math.floor(((t - 0.75) / 0.17) * 4)
        : 12 + Math.floor(((t - 0.92) / 0.08) * 4);
  const fr = Math.max(0, Math.min(15, frameIdx));
  const cell = loadedImageWidth(image) / 4;
  const drawSize = p.radius * 9;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter'; // opaque black-matte sheet: additive is correctness, not glow
  ctx.globalAlpha = 0.95;
  ctx.scale(dir, 1);
  ctx.drawImage(
    image,
    (fr % 4) * cell, Math.floor(fr / 4) * cell, cell, cell,
    -drawSize / 2, -drawSize / 2, drawSize, drawSize,
  );
  ctx.restore();
  return true;
}

export function drawEnemyProjectiles(ctx: CanvasRenderingContext2D, state: GameState, assets: AssetLibrary): void {
  // Subtle cast telegraph ring on winding-up ranged minions
  for (const enemy of state.enemies) {
    if (enemy.dead || enemy.state !== 'windup' || !enemy.minionId) continue;
    const spec = RANGED_MINION_SPECS[enemy.minionId];
    if (!spec) continue;
    const dir = state.player.x >= enemy.x ? 1 : -1;
    const x = enemy.x + dir * 24;
    const y = groundY(enemy.lane) - 44;
    const charge = 1 - Math.max(0, Math.min(1, enemy.timer / spec.windup));
    const r = 7 + charge * 9;
    ctx.save();
    ctx.globalCompositeOperation = additiveOp();
    if (richEffectsEnabled) {
      const g = ctx.createRadialGradient(x, y, 1, x, y, r * 1.9);
      g.addColorStop(0, spec.coreColor);
      g.addColorStop(0.5, spec.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
    } else {
      // Glow-off: solid cast glow (the ring stroke below still reads clearly).
      ctx.fillStyle = spec.color;
    }
    ctx.globalAlpha = 0.45 + charge * 0.45;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = spec.coreColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const list = state.enemyProjectiles;
  if (!list || list.length === 0) return;

  for (const p of list) {
    const dir = p.vx >= 0 ? 1 : -1;
    const y = groundY(p.lane) - 44 + Math.sin(state.elapsed * 14 + p.id) * 3.5;

    ctx.save();
    // Ground lane contact shadow for crisp depth & jump readability
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(p.x, groundY(p.lane) + 6, p.radius * 1.1, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glowing trail tail
    ctx.globalCompositeOperation = additiveOp();
    const tailLen = p.style === 'bolt' ? 42 : 30;
    if (richEffectsEnabled) {
      const trail = ctx.createLinearGradient(p.x, y, p.x - dir * tailLen, y);
      trail.addColorStop(0, p.color);
      trail.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = trail;
    } else {
      // Glow-off: solid trail (globalAlpha below softens it). Two fresh
      // gradients per projectile per frame was a real Mali cost in the
      // Chapter-5 caster waves.
      ctx.fillStyle = p.color;
    }
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.ellipse(p.x - dir * (tailLen * 0.42), y, tailLen * 0.6, p.radius * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    // Outer radiant halo
    if (richEffectsEnabled) {
      const halo = ctx.createRadialGradient(p.x, y, 2, p.x, y, p.radius * 1.85);
      halo.addColorStop(0, p.coreColor);
      halo.addColorStop(0.45, p.color);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
    } else {
      ctx.fillStyle = p.color;
    }
    ctx.globalAlpha = 0.95;
    ctx.beginPath();
    ctx.arc(p.x, y, p.radius * 1.85, 0, Math.PI * 2);
    ctx.fill();

    // Crisp projectile core shape by style
    ctx.translate(p.x, y);
    // Ranged-minion projectile sheets: one black-matte 4×4 additive sheet per
    // caster drives the look when it is present — row 0 spawn, row 1 flight
    // loop, row 2 impact, row 3 fade (ATLAS_AND_ART_STYLE_GUIDE §5 single-skill
    // layout). Every style shares the draw; the per-style procedural shapes
    // below stay as the fallback when a caster has no sheet (or it is absent).
    if (drawMinionProjectileAtlas(ctx, state, assets, p, dir)) {
      // Sheet drawn; nothing else to do for the core.
    } else if (p.style === 'talisman') {
      ctx.rotate(dir * 0.2);
      ctx.fillStyle = p.coreColor;
      ctx.fillRect(-p.radius * 0.9, -p.radius * 0.42, p.radius * 1.8, p.radius * 0.84);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      ctx.strokeRect(-p.radius * 0.9, -p.radius * 0.42, p.radius * 1.8, p.radius * 0.84);
    } else if (p.style === 'bolt') {
      ctx.fillStyle = p.coreColor;
      ctx.beginPath();
      ctx.moveTo(dir * p.radius * 1.35, 0);
      ctx.lineTo(-dir * p.radius * 0.85, -p.radius * 0.58);
      ctx.lineTo(-dir * p.radius * 0.4, 0);
      ctx.lineTo(-dir * p.radius * 0.85, p.radius * 0.58);
      ctx.closePath();
      ctx.fill();
    } else if (p.style === 'crescent') {
      // P1 Crimson-Gold Crescent Wave: atlas flight-loop frames while flying,
      // impact-burst frames near end-of-life. The procedural crescent below is
      // the cold-cache fallback only — it must not paint on top of the sheet.
      const crescentAtlas = KUROKAGE_PROJECTILE_ATLASES.crescent;
      const crescentImg = usableImage(assets.get(crescentAtlas.asset), crescentAtlas.width, crescentAtlas.height);
      if (crescentImg) {
        const frameIdx = (p.life / p.maxLife) < 0.25
          ? 8 + Math.floor(((1 - p.life / p.maxLife) * 8))
          : Math.floor((state.elapsed * 10 + p.id) % 8);
        const fr = Math.max(0, Math.min(15, frameIdx));
        const crescentCell = loadedImageWidth(crescentImg) / 4;
        const sourceX = (fr % 4) * crescentCell;
        const sourceY = Math.floor(fr / 4) * crescentCell;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter'; // opaque black-matte sheet: additive is correctness, not glow
        ctx.globalAlpha = 0.9;
        ctx.translate(p.x, y);
        ctx.scale(dir, 1);
        ctx.drawImage(crescentImg, sourceX, sourceY, crescentCell, crescentCell, -72, -72, 144, 144);
        ctx.restore();
      } else {
        ctx.translate(p.x, y);
        ctx.rotate(dir * 0.1);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 1.25, -Math.PI * 0.42, Math.PI * 0.42, false);
        ctx.arc(0, 0, p.radius * 0.55, Math.PI * 0.42, -Math.PI * 0.42, true);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = p.coreColor;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 0.75, -Math.PI * 0.35, Math.PI * 0.35, false);
        ctx.arc(0, 0, p.radius * 0.3, Math.PI * 0.35, -Math.PI * 0.35, true);
        ctx.closePath();
        ctx.fill();
      }
    } else if (p.style === 'magatama') {
      // P2 Six-Seal Magatama Orb: atlas flight-loop frames while flying.
      const magatamaAtlas = KUROKAGE_PROJECTILE_ATLASES.magatama;
      const magatamaImg = usableImage(assets.get(magatamaAtlas.asset), magatamaAtlas.width, magatamaAtlas.height);
      if (magatamaImg) {
        const frameIdx = Math.floor((state.elapsed * 8 + p.id) % 8);
        const fr = Math.max(0, Math.min(15, frameIdx));
        const magatamaCell = loadedImageWidth(magatamaImg) / 4;
        const sourceX = (fr % 4) * magatamaCell;
        const sourceY = Math.floor(fr / 4) * magatamaCell;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter'; // opaque black-matte sheet: additive is correctness, not glow
        ctx.globalAlpha = 0.9;
        ctx.translate(p.x, y);
        ctx.drawImage(magatamaImg, sourceX, sourceY, magatamaCell, magatamaCell, -56, -56, 112, 112);
        ctx.restore();
      } else {
        // Cold-cache fallback: the seal orb and its glyph line, no sheet.
        ctx.translate(p.x, y);
        ctx.rotate(state.elapsed * 3 + p.id);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = p.coreColor;
        ctx.beginPath();
        ctx.arc(dir * p.radius * 0.3, 0, p.radius * 0.45, 0, Math.PI * 2);
        ctx.fill();
        // Seal glyph line.
        ctx.strokeStyle = p.coreColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-p.radius * 0.5, -p.radius * 0.3);
        ctx.lineTo(p.radius * 0.5, p.radius * 0.3);
        ctx.stroke();
      }
    } else if (p.style === 'counterLance') {
      // P3 Sovereign's Counter Lance: atlas flight-loop frames while flying.
      const lanceAtlas = KUROKAGE_PROJECTILE_ATLASES.counterLance;
      const lanceImg = usableImage(assets.get(lanceAtlas.asset), lanceAtlas.width, lanceAtlas.height);
      if (lanceImg) {
        const frameIdx = Math.floor((state.elapsed * 12 + p.id) % 8);
        const fr = Math.max(0, Math.min(15, frameIdx));
        const lanceCell = loadedImageWidth(lanceImg) / 4;
        const sourceX = (fr % 4) * lanceCell;
        const sourceY = Math.floor(fr / 4) * lanceCell;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter'; // opaque black-matte sheet: additive is correctness, not glow
        ctx.globalAlpha = 0.9;
        ctx.translate(p.x, y);
        ctx.scale(dir, 1);
        ctx.drawImage(lanceImg, sourceX, sourceY, lanceCell, lanceCell, -90, -30, 180, 60);
        ctx.restore();
      } else {
        // Cold-cache fallback: the lance wedge, no sheet.
        ctx.translate(p.x, y);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(dir * p.radius * 2.0, 0);
        ctx.lineTo(-dir * p.radius * 0.6, -p.radius * 0.45);
        ctx.lineTo(-dir * p.radius * 0.3, 0);
        ctx.lineTo(-dir * p.radius * 0.6, p.radius * 0.45);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = p.coreColor;
        ctx.beginPath();
        ctx.moveTo(dir * p.radius * 1.4, 0);
        ctx.lineTo(-dir * p.radius * 0.3, -p.radius * 0.2);
        ctx.lineTo(0, 0);
        ctx.lineTo(-dir * p.radius * 0.3, p.radius * 0.2);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      ctx.fillStyle = p.coreColor;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 0.9, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawOffscreenEnemyIndicators(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  cameraX: number,
): void {
  let offLeft = 0;
  let offRight = 0;
  for (const enemy of state.enemies) {
    if (enemy.dead) continue;
    if (enemy.x < cameraX - viewExtraHalf() - 24) offLeft += 1;
    else if (enemy.x > cameraX - viewExtraHalf() + activeViewWidth + 24) offRight += 1;
  }
  if (!offLeft && !offRight) return;

  const pulse = 0.72 + Math.sin(state.elapsed * 6.5) * 0.28;
  const drawPill = (side: 'left' | 'right', count: number) => {
    const x = side === 'left' ? 30 : activeViewWidth - 30;
    const y = 316;
    ctx.save();
    ctx.globalAlpha = 0.88 * pulse;
    ctx.fillStyle = 'rgba(10, 14, 24, 0.78)';
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x - 18, y - 16, 36, 32, 999);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fde68a';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(side === 'left' ? `‹${count}` : `${count}›`, x, y + 0.5);
    ctx.restore();
  };
  if (offLeft > 0) drawPill('left', offLeft);
  if (offRight > 0) drawPill('right', offRight);
}

/** Rich per-shape effects budget, mirrored from GraphicsSettings.glowEnabled
 *  by drawGame. canvas2d shadow blur gets its own always-on kill-switch patch
 *  in drawGame, but ctx.filter (enemy hit-flash/freeze tint below) has no such
 *  patch — several mobile browsers rasterize filtered draws on the CPU, so
 *  the filter must be skipped outright when glow is off. Battle sprite draws
 *  use 'medium' smoothing under this budget (bicubic 'high' resampling on
 *  every scaled drawImage is a measurable per-frame cost); 'high' remains
 *  for the idle hero-select/portrait previews and the explicit Crisp hero
 *  dial in drawPlayer. */
let richEffectsEnabled = true;
/** Mobile FX sheet scale for glow-off devices: 1 = full size (desktop/glow
 *  on), 0.72 on mobile/low presets, 0.55 at the emergency-degrade floor
 *  (state.fxParticleScale < 1, set by the runtime at level >= 4). Set per
 *  frame in drawGame; consumed by the opaque black-matte boss-sheet and
 *  minion-burst draws. Decorative overlays only — procedural hazard shapes
 *  carry hitbox readability at full size regardless. */
let mobileFxScale = 1;
/** Hero-sprite dial (GraphicsSettings.heroSpriteQuality), mirrored by
 *  drawGame. Separate from richEffectsEnabled/glow on purpose: the player
 *  picks it once and neither the scene preset nor the adaptive governor
 *  overrides it. Defaults to 'crisp' for draw calls outside drawGame. */
let heroSpriteQuality: HeroSpriteQuality = 'crisp';
/** Mobile/low-tier sprite snapping, mirrored by drawGame from the effective
 *  graphics settings (the 'low'/'mobile' presets — glow off — plus any
 *  governor-degraded frame). On those budgets, battle sprite anchors snap
 *  to logical pixels so HD atlas linework does not swim through bilinear
 *  sub-pixel resampling every frame; the snap is identity on desktop
 *  presets, so High/Ultra rendering is untouched. */
let snapSpriteCoordinates = false;
function snappedCoord(value: number): number {
  return snapSpriteCoordinates ? Math.round(value) : value;
}

/**
 * Additive blending ('lighter'/'screen') forces an extra blend pass per draw
 * on mobile GPUs and is the second-biggest fill cost after shadowBlur. When
 * glow is off (the mobile/low presets) the hottest per-frame atlas draws fall
 * back to 'source-over' — at speed the difference is imperceptible, and the
 * frame budget is not. The boss intro/death cinematics go through the same
 * helpers: on a glow-off device their full-screen additive washes were part
 * of the Chapter-5 collapse reports, and they now fall back identically.
 *
 * EXCEPTION — opaque black-matte sheets (minion VFX bursts, Arachnid and
 * Kurokage boss/projectile sheets): those images have no alpha channel, so
 * 'source-over' paints the black background as a solid rectangle around the
 * effect (demons dying inside a black box on mobile). Their draw sites use
 * 'lighter'/'screen' directly and must never route through these helpers.
 * The helpers are only safe for transparent sprites and procedural glow.
 */
function additiveOp() {
  return richEffectsEnabled ? 'lighter' : 'source-over';
}
function screenOp() {
  return richEffectsEnabled ? 'screen' : 'source-over';
}

/** Shadow-blur is the classic frame killer (a multi-pass software Gaussian
 *  blur inside the driver, paid per glowing shape per frame — the #1 desktop
 *  lag source in busy waves, not just on phones). On the battle canvas it is
 *  therefore ALWAYS neutered to 0 (see applyShadowPatch), so call sites can
 *  keep writing their design values. The glow look itself survives via the
 *  radial gradients + additive/screen compositing that `richEffectsEnabled`
 *  still gates (additiveOp()/screenOp(), ctx.filter) — that is the cheap
 *  90% of the effect. shadowBlurUnit remains for the unpatched preview
 *  contexts, where it keeps the established glow-off gate. */
function shadowBlurUnit(px: number): number {
  return richEffectsEnabled ? px : 0;
}

/** Context whose shadowBlur setter is currently neutered by the battle
 *  budget. Patching an accessor on a native canvas context every single
 *  frame is a slow-path property redefinition, so it is applied once per
 *  context and left in place (toggling shadow blur back on mid-session is
 *  exactly the hitch this avoids). Preview/portrait canvases never go
 *  through drawGame, so their contexts are never patched. */
let shadowPatchedCtx: CanvasRenderingContext2D | null = null;

/** Scratch buffer + comparator for the per-frame lane sort. `enemies.slice()`
 *  built a fresh array 30-60 times a second — a steady allocation stream in the
 *  render loop is the classic source of GC hitches mid-fight, and the array was
 *  thrown away immediately every time. Reused, refilled per frame, and never
 *  handed to anything that could outlive the frame. */
const laneDrawOrder: EnemyStateData[] = [];
const byLane = (a: EnemyStateData, b: EnemyStateData): number => a.lane - b.lane;

function applyShadowPatch(ctx: CanvasRenderingContext2D): void {
  if (shadowPatchedCtx === ctx) return;
  try {
    ctx.shadowBlur = 0;
    Object.defineProperty(ctx, 'shadowBlur', {
      configurable: true,
      get: () => 0,
      set: () => {},
    });
    shadowPatchedCtx = ctx;
  } catch {
    // Patching refused (exotic context): direct shadowBlur assignments fall
    // back to native behaviour rather than risking a broken context.
    shadowPatchedCtx = null;
  }
}

/**
 * Brief cinematic overlay for hero ultimates:
 * - Dark spotlight vignette centered on the player
 * - Hero-tinted additive flash peaking on cast frame
 * - Subtle top/bottom cinema letterbox bars (~7% height)
 */
function drawUltCinemaOverlay(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  camX: number,
  graphics: GraphicsSettings,
): void {
  const remaining = state.ultCinemaTimer ?? 0;
  if (remaining <= 0) return;
  const total = state.ultCinemaDuration ?? 0.95;
  const elapsed = Math.max(0, total - remaining);
  const fadeIn = Math.min(1, elapsed / 0.08);
  const fadeOut = Math.min(1, remaining / 0.38);
  const alpha = fadeIn * fadeOut;
  const flashAlpha = Math.max(0, 1 - elapsed / 0.28);
  const w = activeViewWidth;
  const h = GAME_HEIGHT;
  const accent = state.ultCinemaColor ?? '#f6d58a';

  ctx.save();
  // Dark spotlight vignette (skipped only on lowest combatVfx tier).
  // Jorux's Descent uses a dark-blue vignette ramping to 0.35 over Phase 1,
  // and only when rich effects are enabled.
  if (graphics.combatVfx !== 'low' && !(state.char === 'jorux' && !richEffectsEnabled)) {
    const joruxUlt = state.char === 'jorux';
    const vigAlpha = joruxUlt
      ? Math.min(1, elapsed / 0.4) * Math.min(1, remaining / 0.38)
      : alpha;
    const vigRgb = joruxUlt ? '8,24,64' : '6,4,14';
    const px = clamp(state.player.x - camX, w * 0.1, w * 0.9);
    const py = clamp(groundY(state.player.lane) - 64 - state.player.jump, h * 0.15, h * 0.85);
    const vig = ctx.createRadialGradient(px, py, 90, px, py, Math.max(w, h) * 0.72);
    vig.addColorStop(0, `rgba(${vigRgb},0)`);
    vig.addColorStop(0.55, `rgba(${vigRgb},${(joruxUlt ? 0.2 : 0.26) * vigAlpha})`);
    vig.addColorStop(1, `rgba(${vigRgb},${(joruxUlt ? 0.35 : 0.56) * vigAlpha})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  // Brief hero-tinted activation flash
  if (flashAlpha > 0.01) {
    ctx.globalCompositeOperation = additiveOp();
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.22 * flashAlpha;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  // Subtle black cinema letterbox bars (~7% height)
  const barH = Math.round(h * 0.07 * alpha);
  if (barH > 0) {
    ctx.fillStyle = 'rgba(4,4,10,0.88)';
    ctx.fillRect(0, 0, w, barH);
    ctx.fillRect(0, h - barH, w, barH);
  }
  ctx.restore();
}

function drawCoinDrops(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  assets: AssetLibrary,
  richEffectsEnabled: boolean,
): void {
  const drops = state.coinDrops;
  if (!drops || drops.length === 0) return;

  const raw = assets.get('coinDrop');
  const atlas = usableImage(raw, 1024, 1024);
  if (!atlas) requestAtlasArt(assets, 'coinDrop');

  const prevSmooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = richEffectsEnabled ? 'medium' : 'low';

  for (let i = 0; i < drops.length; i += 1) {
    const d = drops[i];
    if (d.spawnDelay > 0) continue;

    const gy = groundY(d.lane);
    const py = gy - d.z;

    // Ground shadow anchored on the lane plane (shrinks & fades with bounce height)
    if (d.state !== 'collect') {
      const heightRatio = Math.max(0, Math.min(1, d.z / 90));
      const rx = d.sizePx * (0.34 - heightRatio * 0.14);
      const ry = Math.max(2.5, d.sizePx * 0.11 * (1 - heightRatio * 0.45));
      ctx.fillStyle = `rgba(0,0,0,${(0.32 * (1 - heightRatio * 0.55)).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(d.x, gy + 3, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    let frame: number;
    let drawSize = d.sizePx;
    let alpha = 1;
    if (d.state === 'spawn') {
      // Row 1 (0..3): Spawn & Bounce
      frame = Math.min(3, Math.floor((d.age * 10 + d.bounces) % 4));
    } else if (d.state === 'idle') {
      // Row 2 (4..7): Seamless 360° Spin Loop (phase-shifted per coin)
      frame = 4 + (Math.floor(d.age * 9 + d.spinOffset) % 4);
    } else if (d.state === 'magnet') {
      // Row 3 (8..11): Idle Glint & Magnet Pull
      frame = 8 + (Math.floor(d.age * 12) % 4);
      drawSize = d.sizePx * 1.06;
    } else {
      // Row 4 (12..15): Collect VFX sakura petal burst
      frame = 12 + Math.min(3, Math.floor(d.collectT * 4));
      drawSize = d.sizePx * (1.15 + d.collectT * 0.55);
      alpha = Math.max(0, 1 - d.collectT * 0.85);
    }

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(d.x, py - d.sizePx * 0.42);
    if (atlas) {
      drawAtlasFrame4x4(ctx, atlas, frame, drawSize, drawSize);
    } else {
      // Clean fallback disc while the atlas finishes decoding on cold cache
      ctx.fillStyle = '#f5c542';
      ctx.beginPath();
      ctx.arc(0, 0, drawSize * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2b1b0e';
      ctx.fillRect(-drawSize * 0.09, -drawSize * 0.09, drawSize * 0.18, drawSize * 0.18);
    }
    ctx.restore();
  }

  ctx.imageSmoothingEnabled = prevSmooth;
}

function drawSparkleStar(ctx: CanvasRenderingContext2D, r: number, color: string): void {
  const inner = r * 0.28;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(inner, -inner);
  ctx.lineTo(r, 0);
  ctx.lineTo(inner, inner);
  ctx.lineTo(0, r);
  ctx.lineTo(-inner, inner);
  ctx.lineTo(-r, 0);
  ctx.lineTo(-inner, -inner);
  ctx.closePath();
  ctx.fill();
}

function easeOutBackLevelUp(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

/** Back layer (behind hero): double sakura-gold ground ring + warm shrine light pillar. */
function drawLevelUpBack(ctx: CanvasRenderingContext2D, state: GameState, richEffects: boolean): void {
  const fx = state.levelUpFx;
  if (!fx) return;
  const p = Math.max(0, Math.min(1, fx.timer / Math.max(0.1, fx.duration)));
  const fade = p < 0.16 ? p / 0.16 : Math.max(0, 1 - (p - 0.16) / 0.84);
  const px = state.player.x;
  const gy = groundY(state.player.lane) + 4;

  ctx.save();
  // Soft vertical shrine light pillar
  const pillarW = 54 * (1 - p * 0.25);
  const pillarH = 175 * Math.min(1, p * 4.5);
  const pillarAlpha = fade * (richEffects ? 0.34 : 0.22);
  if (richEffects) {
    const grad = ctx.createLinearGradient(px, gy, px, gy - pillarH);
    grad.addColorStop(0, `rgba(246, 213, 138, ${pillarAlpha.toFixed(3)})`);
    grad.addColorStop(0.55, `rgba(249, 168, 212, ${(pillarAlpha * 0.65).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(255, 247, 214, 0)');
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = `rgba(246, 213, 138, ${(pillarAlpha * 0.55).toFixed(3)})`;
  }
  ctx.beginPath();
  ctx.moveTo(px - pillarW * 0.55, gy);
  ctx.lineTo(px + pillarW * 0.55, gy);
  ctx.lineTo(px + pillarW * 0.9, gy - pillarH);
  ctx.lineTo(px - pillarW * 0.9, gy - pillarH);
  ctx.closePath();
  ctx.fill();

  // Outer sakura ripple ring
  const outerT = Math.min(1, p * 1.15);
  const outerRx = 26 + outerT * 66;
  const outerRy = 8 + outerT * 18;
  ctx.strokeStyle = `rgba(249, 168, 212, ${(fade * 0.85).toFixed(3)})`;
  ctx.lineWidth = 3 * (1 - outerT * 0.45);
  ctx.beginPath();
  ctx.ellipse(px, gy, outerRx, outerRy, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Inner gold ring
  const innerT = Math.min(1, p * 1.4);
  const innerRx = 18 + innerT * 44;
  const innerRy = 6 + innerT * 12;
  ctx.strokeStyle = `rgba(246, 213, 138, ${(fade * 0.95).toFixed(3)})`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(px, gy, innerRx, innerRy, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** Front layer (in front of hero): spiraling sakura petals, twinkling stars, animated winged LEVEL UP! atlas. */
function drawLevelUpFront(ctx: CanvasRenderingContext2D, state: GameState, assets: AssetLibrary): void {
  const fx = state.levelUpFx;
  if (!fx) return;
  const p = Math.max(0, Math.min(1, fx.timer / Math.max(0.1, fx.duration)));
  const px = state.player.x;
  const gy = groundY(state.player.lane) - state.player.jump;

  ctx.save();

  // 10 cute pink sakura petals spiraling upward around the hero
  const petalCount = 10;
  for (let i = 0; i < petalCount; i += 1) {
    const start = i * 0.035;
    const localP = (p - start) / Math.max(0.1, 0.92 - start);
    if (localP <= 0 || localP >= 1) continue;
    const angle = localP * Math.PI * 2.6 + (i / petalCount) * Math.PI * 2;
    const radius = 26 + Math.sin(localP * Math.PI) * 26;
    const sx = px + Math.cos(angle) * radius;
    const sy = gy - 8 - localP * 135 + Math.sin(angle * 2) * 5;
    const alpha = localP < 0.15 ? localP / 0.15 : Math.max(0, 1 - (localP - 0.15) / 0.85);
    const tilt = Math.sin(fx.timer * 7 + i * 1.4) * 0.7;

    ctx.save();
    ctx.globalAlpha = alpha * 0.95;
    ctx.translate(sx, sy);
    ctx.rotate(tilt);
    ctx.fillStyle = i % 2 === 0 ? '#ffd6e7' : '#f9a8d4';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.quadraticCurveTo(5.5, -1.5, 0, 5.5);
    ctx.quadraticCurveTo(-5.5, -1.5, 0, -5);
    ctx.fill();
    ctx.restore();
  }

  // 6 twinkling 4-point gold/ivory stars with overshoot pop
  const starDefs = [
    { ox: -38, oy: -46, r: 9.5, d: 0.0 },
    { ox: 42, oy: -64, r: 10.5, d: 0.08 },
    { ox: -24, oy: -98, r: 8.0, d: 0.14 },
    { ox: 28, oy: -112, r: 8.5, d: 0.2 },
    { ox: -48, oy: -82, r: 7.5, d: 0.26 },
    { ox: 46, oy: -38, r: 7.0, d: 0.32 },
  ];
  for (let i = 0; i < starDefs.length; i += 1) {
    const s = starDefs[i];
    const localP = (p - s.d) / Math.max(0.1, 0.62);
    if (localP <= 0 || localP >= 1) continue;
    const scale = localP < 0.35
      ? easeOutBackLevelUp(localP / 0.35)
      : Math.max(0, 1 - (localP - 0.35) / 0.65);
    const alpha = localP < 0.2 ? localP / 0.2 : Math.max(0, 1 - (localP - 0.2) / 0.8);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(px + s.ox, gy + s.oy - localP * 18);
    ctx.rotate(fx.timer * 1.8 + i);
    ctx.scale(scale, scale);
    drawSparkleStar(ctx, s.r, i % 2 === 0 ? '#fff7d6' : '#f6d58a');
    ctx.restore();
  }

  // 16-frame animated winged LEVEL UP! crest atlas (1,420 ms total, starts at +240 ms)
  const rawAtlas = assets.get('levelUp');
  const atlas = usableImage(rawAtlas, 1024, 1024);
  if (!atlas) requestAtlasArt(assets, 'levelUp');

  const elapsedMs = fx.timer * 1000;
  const BADGE_START_MS = 240;
  const FRAME_MS = [55, 55, 70, 85, 110, 130, 130, 140, 140, 95, 85, 80, 70, 65, 55, 55]; // sum = 1,420 ms
  const badgeElapsed = elapsedMs - BADGE_START_MS;

  if (atlas) {
    if (badgeElapsed >= 0 && badgeElapsed <= 1420) {
      let frameIdx = 15;
      let acc = 0;
      for (let i = 0; i < FRAME_MS.length; i += 1) {
        acc += FRAME_MS[i];
        if (badgeElapsed < acc) {
          frameIdx = i;
          break;
        }
      }

      // Scale pop during Row 1 (0..265ms): 0.92 -> 1.04 -> 1.0
      let scale = 1.0;
      if (badgeElapsed < 265) {
        const t = badgeElapsed / 265;
        scale = t < 0.6
          ? 0.92 + (t / 0.6) * 0.12
          : 1.04 - ((t - 0.6) / 0.4) * 0.04;
      }

      // Upward float: -10px across Readable Hold (265..775ms), -6px more during Wing Dissolve (1175..1420ms)
      let driftY = 0;
      if (badgeElapsed >= 265 && badgeElapsed < 775) {
        driftY = -10 * ((badgeElapsed - 265) / 510);
      } else if (badgeElapsed >= 775 && badgeElapsed < 1175) {
        driftY = -10;
      } else if (badgeElapsed >= 1175) {
        driftY = -10 - 6 * Math.min(1, (badgeElapsed - 1175) / 245);
      }

      // Ease cleanly into transparency during Glow Taper (frames 9..15)
      let badgeAlpha = 1;
      if (badgeElapsed > 915) {
        badgeAlpha = Math.max(0, 1 - (badgeElapsed - 915) / 505);
      }

      const crestSize = Math.round(172 * 0.9); // 10% smaller per feedback
      const halfCrest = crestSize * 0.5 + 8;
      const camX = Math.max(0, Math.min(Math.max(0, state.player.x - activeViewWidth * 0.4), 99999));
      const clampedX = Math.max(camX - viewExtraHalf() + halfCrest, Math.min(px, camX - viewExtraHalf() + activeViewWidth - halfCrest));
      // Park the crest fully above the hero's head (head top ≈ gy-136 at
      // HERO_RENDER_SIZE 148): crest bottom clears the head by ~14px.
      // Clamped so the raised crest never clips off the top of the screen.
      const crestBaseY = Math.max(crestSize * 0.5 + 8, gy - 228);
      const crestY = crestBaseY + driftY;

      ctx.save();
      ctx.globalAlpha = badgeAlpha;
      ctx.translate(clampedX, crestY);
      ctx.scale(scale, scale);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = richEffectsEnabled ? 'medium' : 'low';
      drawAtlasFrame4x4(ctx, atlas, frameIdx, crestSize, crestSize);
      ctx.restore();

      // Compact LV N sub-pill nestled under the crest during Readable Hold (frames 4..8)
      if (frameIdx >= 4 && frameIdx <= 9) {
        const subAlpha = frameIdx === 4 ? 0.85 : frameIdx === 9 ? 0.55 : 1;
        const subLabel = fx.isMax ? `LV ${fx.level} MAX` : `LV ${fx.level}`;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, subAlpha * badgeAlpha));
        ctx.translate(clampedX, crestY + 43);
        ctx.font = '800 10px system-ui, -apple-system, sans-serif';
        const sw = ctx.measureText(subLabel).width + 16;
        ctx.fillStyle = 'rgba(20, 16, 28, 0.88)';
        ctx.beginPath();
        ctx.roundRect(-sw / 2, -9, sw, 18, 9);
        ctx.fill();
        ctx.strokeStyle = '#f6d58a';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = '#fff7d6';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(subLabel, 0, 0.5);
        ctx.restore();
      }
    }
  } else {
    // Fallback bouncy pill while atlas finishes loading
    const badgeBob = Math.sin(fx.timer * 5.2) * 2.5;
    const badgeIn = Math.min(1, p / 0.18);
    const badgeOut = p > 0.72 ? Math.max(0, 1 - (p - 0.72) / 0.28) : 1;
    const badgeScale = p < 0.18
      ? 0.45 + easeOutBackLevelUp(badgeIn) * 0.55
      : 1 + Math.sin((p - 0.18) * Math.PI * 5) * 0.04 * badgeOut;
    const badgeY = gy - 128 - p * 22 + badgeBob;
    const label = fx.isMax ? `✦ LV ${fx.level} MAX! ✦` : `✦ LV ${fx.level}! ✦`;

    ctx.save();
    ctx.globalAlpha = badgeOut;
    ctx.translate(px, badgeY);
    ctx.scale(badgeScale, badgeScale);
    ctx.font = '800 13px system-ui, -apple-system, sans-serif';
    const tw = ctx.measureText(label).width;
    const bw = tw + 22;
    const bh = 24;
    ctx.fillStyle = 'rgba(20, 16, 28, 0.86)';
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 12);
    ctx.fill();
    ctx.strokeStyle = fx.isMax ? '#f6d58a' : '#f9a8d4';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fff7d6';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 1);
    ctx.restore();
  }

  ctx.restore();
}

function drawHanaPetals(ctx: CanvasRenderingContext2D, state: GameState, assets: AssetLibrary): void {
  const list = state.hanaPetals;
  if (!list || list.length === 0) return;
  const img = usableImage(assets.get('hanaPassive'), 2048, 2048);
  if (!img) requestAtlasArt(assets, 'hanaPassive');
  for (const pt of list) {
    const y = groundY(pt.lane) - 56 + Math.sin(state.elapsed * 3.8 + pt.id) * 6;
    const row = pt.phase === 'spawn' ? 0 : pt.phase === 'drift' ? 1 : pt.phase === 'lock' ? 2 : 3;
    const col = Math.min(3, Math.floor(pt.phaseTime * (pt.phase === 'drift' ? 6 : 9)) % 4);
    ctx.save();
    ctx.translate(pt.x, y);
    if (img) {
      const c = cellOf(img, 4);
      ctx.drawImage(img, col * c, row * c, c, c, -48, -48, 96, 96);
    } else {
      ctx.fillStyle = 'rgba(249, 168, 212, 0.72)';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawAlly(ctx: CanvasRenderingContext2D, state: GameState, assets: AssetLibrary): void {
  const ally = state.ally;
  if (!ally) return;
  const cfg = CHARACTERS[ally.char];
  const atlas = ATLASES[ally.char];
  const stateMeta = STATE_ATLASES[ally.char];
  const y = groundY(ally.lane);
  const size = Math.round(HERO_RENDER_SIZE * 0.92);
  const isDowned = ally.aiState === 'downed';
  const assistReady = !isDowned && ally.assistCd <= 0;

  ctx.save();
  ctx.translate(snappedCoord(ally.x), snappedCoord(y));
  ctx.fillStyle = isDowned ? 'rgba(71,85,105,0.28)' : 'rgba(6,12,24,0.34)';
  ctx.strokeStyle = isDowned ? 'rgba(148,163,184,0.45)' : cfg.color;
  ctx.lineWidth = assistReady ? 2.5 + Math.sin(state.elapsed * 6) * 0.8 : 2;
  ctx.globalAlpha = isDowned ? 0.48 : assistReady ? 0.85 : 0.6;
  ctx.beginPath();
  ctx.ellipse(0, 0, assistReady ? 42 + Math.sin(state.elapsed * 6) * 3 : 38, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  const stateImg = stateMeta ? usableImage(assets.get(stateMeta.asset), stateMeta.width, stateMeta.height) : null;
  if (stateMeta && !stateImg && (isDowned || ally.hurtTimer > 0)) requestAtlasArt(assets, stateMeta.asset);
  const img = usableImage(assets.get(atlas.asset), atlas.width, atlas.height);
  if (!img) requestAtlasArt(assets, atlas.asset);
  ctx.save();
  ctx.translate(snappedCoord(ally.x), snappedCoord(y));
  if (isDowned) ctx.globalAlpha = 0.72;
  else if (ally.inv > 0 && Math.floor(state.elapsed * 18) % 2) ctx.globalAlpha = 0.6;
  ctx.scale(ally.facing, 1);

  if (stateImg && stateMeta && isDowned) {
    const cell = cellOf(stateImg, stateMeta.columns);
    ctx.drawImage(stateImg, (stateMeta.columns - 1) * cell, stateMeta.rowMap.death * cell, cell, cell, -size / 2, -size, size, size);
  } else if (stateImg && stateMeta && ally.hurtTimer > 0) {
    const cell = cellOf(stateImg, stateMeta.columns);
    ctx.drawImage(stateImg, 0, stateMeta.rowMap.knock * cell, cell, cell, -size / 2, -size, size, size);
  } else if (img) {
    const cell = cellOf(img, atlas.columns);
    let row = atlas.rowMap.idle;
    let frame = 0;
    if (atlas.columns > 1) {
      if (ally.attack) {
        row = ally.attack.kind === 'assist' ? atlas.rowMap.special : atlas.rowMap.attack;
        frame = Math.min(atlas.columns - 1, Math.floor((ally.attack.time / Math.max(0.05, ally.attack.duration)) * atlas.columns));
      } else if (ally.moving) {
        row = atlas.rowMap.run;
        frame = Math.floor(state.elapsed * 9) % atlas.columns;
      } else {
        row = atlas.rowMap.idle;
        frame = Math.floor(state.elapsed * 4.5) % atlas.columns;
      }
    }
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, frame * cell, row * cell, cell, cell, -size / 2, -size, size, size);
  } else {
    fallbackFighter(ctx, 0, 0, cfg.color, 1, size);
  }
  ctx.restore();

  const barW = 58;
  const barH = 5;
  const topY = y - size - 14 + (isDowned ? 30 : 0);
  const pct = Math.max(0, Math.min(1, ally.hp / Math.max(1, ally.maxHp)));
  ctx.save();
  ctx.font = '800 9px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = isDowned ? '#f87171' : cfg.color;
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 4;
  ctx.fillText(isDowned ? `${cfg.name.toUpperCase()} · FALLEN` : `${cfg.name.toUpperCase()} · LV${ally.level}`, ally.x, topY - 4);
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(6,12,24,0.78)';
  ctx.fillRect(ally.x - barW / 2, topY, barW, barH);
  ctx.fillStyle = isDowned ? '#ef4444' : pct < 0.35 ? '#f59e0b' : cfg.color;
  ctx.fillRect(ally.x - barW / 2, topY, barW * pct, barH);
  ctx.restore();
}

function drawCloverMotesLayer(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  assets: AssetLibrary,
  layer: 'back' | 'front',
): void {
  const list = state.cloverMotes;
  if (!list || list.length === 0) return;
  const img = usableImage(assets.get('astaPassive'), 2048, 2048);
  if (!img) requestAtlasArt(assets, 'astaPassive');
  for (const mote of list) {
    const isFront = mote.phase === 'magnet' || mote.phase === 'burst' || mote.phase === 'expire';
    if ((layer === 'front') !== isFront) continue;
    const cell = cloverMoteCellIndex(mote);
    const col = cell % 4;
    const row = Math.floor(cell / 4);
    const bobY = mote.phase === 'idle' ? Math.sin(mote.phaseTime * 5.6) * 6 : 0;
    const popY = mote.phase === 'spawn' ? -12 * Math.min(1, mote.phaseTime / 0.35) : 0;
    const drawSize = mote.phase === 'burst' ? 148 : 88;
    const gy = groundY(mote.lane);
    ctx.save();
    ctx.translate(mote.x, gy - 46 + bobY + popY);
    if (mote.phase === 'magnet' && mote.facing < 0) ctx.scale(-1, 1);
    if (img) {
      ctx.imageSmoothingEnabled = true;
      const cw = loadedImageWidth(img) / 4;
      const ch = loadedImageHeight(img) / 4;
      ctx.drawImage(img, col * cw, row * ch, cw, ch, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
    } else {
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawSpiritFlowerBursts(ctx: CanvasRenderingContext2D, state: GameState, assets: AssetLibrary): void {
  const list = state.spiritFlowerBursts;
  if (!list || list.length === 0) return;
  const img = usableImage(assets.get('lumiPassive'), 2048, 2048);
  if (!img) requestAtlasArt(assets, 'lumiPassive');
  if (!img) return;
  const cw = loadedImageWidth(img) / 4;
  const ch = loadedImageHeight(img) / 4;
  for (const b of list) {
    const cell = spiritFlowerBurstCell(b.time);
    const col = cell % 4;
    const row = Math.floor(cell / 4);
    const drawSize = cell >= 12 ? 156 : 112;
    ctx.save();
    ctx.translate(b.x, groundY(b.lane) - 58);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, col * cw, row * ch, cw, ch, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
    ctx.restore();
  }
}

function drawHexBursts(ctx: CanvasRenderingContext2D, state: GameState, assets: AssetLibrary): void {
  const list = state.hexBursts;
  if (!list || list.length === 0) return;
  const img = usableImage(assets.get('vexaPassive'), 2048, 2048);
  if (!img) requestAtlasArt(assets, 'vexaPassive');
  if (!img) return;
  const cw = loadedImageWidth(img) / 4;
  const ch = loadedImageHeight(img) / 4;
  for (const b of list) {
    const cell = hexBurstCell(b.time);
    const col = cell % 4;
    const row = Math.floor(cell / 4);
    const size = cell >= 12 ? 168 : 118;
    ctx.save();
    ctx.translate(b.x, groundY(b.lane) - 62);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, col * cw, row * ch, cw, ch, -size / 2, -size / 2, size, size);
    ctx.restore();
  }
}

function drawFrostAndIgniteMarks(ctx: CanvasRenderingContext2D, state: GameState, assets: AssetLibrary): void {
  const enemies = state.enemies;
  if (!enemies || enemies.length === 0) return;
  let frostImg: LoadedImage | null = null;
  let flameImg: LoadedImage | null = null;
  for (const enemy of enemies) {
    if (enemy.dead) continue;
    const isFrozen = (enemy.freeze ?? 0) > 0;
    const chillStacks = (enemy.chillTimer ?? 0) > 0 ? Math.min(4, enemy.chillStacks ?? 0) : 0;
    const isBurning = (enemy.burn ?? 0) > 0 || (enemy.igniteStacks ?? 0) > 0;
    if (!isFrozen && chillStacks <= 0 && !isBurning) continue;

    const gy = groundY(enemy.lane);
    const bodyY = gy - (enemy.kind === 'boss' ? 86 : 52);

    if (isFrozen || chillStacks > 0) {
      if (!frostImg) {
        frostImg = usableImage(assets.get('yukiGlacialNova'), 2048, 2048) ?? null;
        if (!frostImg) requestAtlasArt(assets, 'yukiGlacialNova');
      }
      if (frostImg) {
        const frame = isFrozen ? 4 : Math.max(0, Math.min(3, chillStacks - 1));
        const sz = enemy.kind === 'boss' ? 124 : isFrozen ? 84 : 58;
        ctx.save();
        ctx.translate(snappedCoord(enemy.x), bodyY);
        ctx.globalAlpha = isFrozen ? 0.78 : 0.62;
        drawAtlasFrame4x4(ctx, frostImg, frame, sz, sz);
        ctx.restore();
      }
    }

    if (isBurning) {
      if (!flameImg) {
        flameImg = usableImage(assets.get('renFlameWheel'), 2048, 2048) ?? null;
        if (!flameImg) requestAtlasArt(assets, 'renFlameWheel');
      }
      if (flameImg) {
        const stacks = enemy.igniteStacks ?? 1;
        const frame = stacks >= 3
          ? 5 + (Math.floor(state.elapsed * 10 + enemy.id) % 4)
          : Math.floor(state.elapsed * 8 + enemy.id) % 4;
        const sz = enemy.kind === 'boss' ? 128 : 76;
        ctx.save();
        ctx.translate(snappedCoord(enemy.x), bodyY);
        ctx.globalAlpha = stacks >= 3 ? 0.72 : 0.56;
        drawAtlasFrame4x4(ctx, flameImg, frame, sz, sz);
        ctx.restore();
      }
    }
  }
}

export function drawGame(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  assets: AssetLibrary,
  backdropParticles?: BossBackdropParticles,
  graphics: GraphicsSettings = DEFAULT_GRAPHICS_SETTINGS,
  viewWidth: number = GAME_WIDTH,
  /** Seconds since the run ended, for the death row. 0 during play. */
  overT = 0,
): void {
  activeViewWidth = Math.max(GAME_WIDTH, viewWidth);
  const ambientDensity = ambientParticleDensity(graphics.ambientParticles);
  richEffectsEnabled = graphics.glowEnabled;
  heroSpriteQuality = graphics.heroSpriteQuality ?? 'crisp';
  mobileFxScale = richEffectsEnabled ? 1 : ((state.fxParticleScale ?? 1) < 1 ? 0.55 : 0.72);
  // 'low'/'mobile' presets (and any glow-off effective budget, e.g. a
  // low-tier phone capped by the runtime governor) snap battle sprites.
  snapSpriteCoordinates = graphics.preset === 'low' || graphics.preset === 'mobile' || !graphics.glowEnabled;
  // Shadow-blur budget: applied on every preset/device (see applyShadowPatch).
  applyShadowPatch(ctx);

  try {
    ctx.clearRect(0, 0, activeViewWidth, GAME_HEIGHT);
    ctx.save();
    const shakeAmp = state.shake * graphics.shakeIntensity;
    if (shakeAmp > 0.05) {
      ctx.translate((Math.random() - 0.5) * shakeAmp, (Math.random() - 0.5) * shakeAmp);
    }
    // Sky Dragon Descent Phase 1: subtle upward camera pan (world drifts
    // down ~10px), easing back through the dive. Rich effects only.
    if (richEffectsEnabled && state.char === 'jorux' && state.player.attack?.kind === 'ultimate') {
      const ultT = state.player.attack.time;
      if (ultT < 0.4) {
        const p = ultT / 0.4;
        ctx.translate(0, 10 * p * p);
      } else if (ultT < 0.76) {
        ctx.translate(0, 10 * (1 - (ultT - 0.4) / 0.36));
      }
    }
    const camX = state.cameraX ?? 0;
    const enraged = state.enemies.some((enemy) => enemy.kind === 'boss' && (enemy.bossId === 'samurai' || enemy.bossId === 'arachnid') && !enemy.dead && (enemy.bossPhase ?? 1) === 2);
    drawBackground(ctx, assets, stageFor(state.mode, state.chapter, state.wave), enraged, state.elapsed, state.mode, camX);
    if (ambientDensity > 0) backdropParticles?.renderBack(ctx, ambientDensity);
    ctx.save();
    ctx.translate(-camX + viewExtraHalf(), 0);
    drawBossHazards(ctx, state);
    drawBossGroundTelegraphs(ctx, state, assets);
    drawBossAttackAtlasEffects(ctx, state, assets);
    drawAsuraAttackAtlasEffects(ctx, state, assets);
    drawDragonOniAttackAtlasEffects(ctx, state, assets);
    drawDemonGodAttackAtlasEffects(ctx, state, assets);
    drawKitsuneAttackAtlasEffects(ctx, state, assets);
    drawArachnidAttackAtlasEffects(ctx, state, assets);
    drawKurokageAttackAtlasEffects(ctx, state, assets);
    drawKurokageAttackEffects(ctx, state, assets);
    drawStormSplash(ctx, state, assets);
    drawBlinkGhosts(ctx, state, assets);
    drawCoinDrops(ctx, state, assets, richEffectsEnabled);
    laneDrawOrder.length = 0;
    for (let i = 0; i < state.enemies.length; i += 1) laneDrawOrder.push(state.enemies[i]);
    laneDrawOrder.sort(byLane);
    laneDrawOrder.forEach((enemy) => {
      // Hide the boss during Act 1 omen/arrival so drawBossIntroScene animates their entrance
      if (enemy.kind === 'boss' && state.bossIntro && state.bossIntro.timer < BOSS_INTRO_FIGHT_AT) return;
      drawEnemy(ctx, state, enemy, assets);
    });
    drawMinionVfxBursts(ctx, state, assets);
    drawFrostShatterBursts(ctx, state, assets);
    drawIgniteFinisherBursts(ctx, state, assets);
    drawSpiritLantern(ctx, state);
    drawEnemyProjectiles(ctx, state, assets);
    drawSkillEffects(ctx, state, assets);
    drawLatticeTargetIndicators(ctx, state);
    drawDecoys(ctx, state, assets);
    drawLevelUpBack(ctx, state, richEffectsEnabled);
    drawCloverMotesLayer(ctx, state, assets, 'back');
    drawAlly(ctx, state, assets);
    drawHanaPetals(ctx, state, assets);
    drawPlayer(ctx, state, assets, overT);
    drawCloverMotesLayer(ctx, state, assets, 'front');
    drawSpiritFlowerBursts(ctx, state, assets);
    drawLevelUpFront(ctx, state, assets);
    drawPlayerWebSnare(ctx, state);
    drawJoruxKiAura(ctx, state);
    drawPlayerCloneMarks(ctx, state);
    drawPet(ctx, state, assets);
    drawEarthMarks(ctx, state);
    drawHexMarks(ctx, state, assets);
    drawFrostAndIgniteMarks(ctx, state, assets);
    drawHexBursts(ctx, state, assets);
    drawBossAttackLabel(ctx, state);
    drawEffects(ctx, state, graphics);
    ctx.restore();
    if (ambientDensity > 0) backdropParticles?.renderFront(ctx, ambientDensity);
    drawOffscreenEnemyIndicators(ctx, state, camX);
    drawBossIntroScene(ctx, state, assets);
    drawBossDeathScene(ctx, state, assets);
    drawUltCinemaOverlay(ctx, state, camX, graphics);
    drawDojoCountdown(ctx, state);

  if (state.bannerTime > 0) {
    const alpha = Math.min(1, state.bannerTime * 2.2);
    const lift = (1 - alpha) * 8;
    const centerY = 98 + lift;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';

    // Soft feathered horizontal glow (no heavy box rectangle). Cached: the
    // banner lives for seconds at 60fps and these two gradients are constant.
    const scrim = cachedGradient(ctx, `banner-scrim-${Math.round(activeViewWidth)}`, () => {
      const g = ctx.createLinearGradient(activeViewWidth / 2 - 220, 0, activeViewWidth / 2 + 220, 0);
      g.addColorStop(0, 'rgba(6,12,24,0)');
      g.addColorStop(0.28, 'rgba(6,12,24,.34)');
      g.addColorStop(0.5, 'rgba(6,12,24,.46)');
      g.addColorStop(0.72, 'rgba(6,12,24,.34)');
      g.addColorStop(1, 'rgba(6,12,24,0)');
      return g;
    });
    ctx.fillStyle = scrim;
    ctx.fillRect(activeViewWidth / 2 - 220, centerY - 26, 440, 52);

    // Tapered gold/cyan accent rules above and below
    const rule = cachedGradient(ctx, `banner-rule-${Math.round(activeViewWidth)}`, () => {
      const g = ctx.createLinearGradient(activeViewWidth / 2 - 170, 0, activeViewWidth / 2 + 170, 0);
      g.addColorStop(0, 'rgba(246,213,138,0)');
      g.addColorStop(0.32, 'rgba(246,213,138,.78)');
      g.addColorStop(0.5, 'rgba(141,231,255,.92)');
      g.addColorStop(0.68, 'rgba(246,213,138,.78)');
      g.addColorStop(1, 'rgba(246,213,138,0)');
      return g;
    });
    ctx.fillStyle = rule;
    ctx.fillRect(activeViewWidth / 2 - 170, centerY - 24, 340, 1.5);
    ctx.fillRect(activeViewWidth / 2 - 140, centerY + 23, 280, 1);

    // Frameless gold title & cyan subtitle with crisp shadow
    ctx.shadowColor = 'rgba(0,0,0,.85)';
    ctx.shadowBlur = shadowBlurUnit(10);
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = '#f6d58a';
    ctx.font = 'bold 23px Georgia';
    ctx.fillText(state.banner, activeViewWidth / 2, centerY - 1);

    ctx.shadowBlur = shadowBlurUnit(7);
    ctx.shadowOffsetY = 1;
    ctx.fillStyle = '#9ceeff';
    ctx.font = '600 11px system-ui';
    ctx.fillText(state.bannerSub, activeViewWidth / 2, centerY + 16);

      ctx.restore();
    }
    ctx.restore();
  } finally {
    // The shadowBlur neutering is applied once per context (see
    // applyShadowPatch) instead of being defined and deleted on every frame.
  }
}

function drawHanaSkillEffect(
  ctx: CanvasRenderingContext2D,
  assets: AssetLibrary,
  effect: GameState['effects'][number],
  local: number,
): void {
  const t = Math.max(0, Math.min(1, local / Math.max(0.01, effect.duration)));
  const alpha = t < 0.7 ? 1 : (1 - t) / 0.3;
  const x = effect.x;
  const y = groundY(effect.lane);
  const atlasFor = (kind: typeof effect.kind) => (
    kind === 'petalBolt' ? HANA_BOLT_VFX_ATLAS : SKILL_ATLASES[kind as AtlasSkillEffectKind]
  );
  const getImg = (kind: typeof effect.kind) => {
    const atlas = atlasFor(kind);
    return atlas ? usableImage(assets.get(atlas.asset), atlas.width, atlas.height) : undefined;
  };
  ctx.save();
  ctx.globalAlpha = alpha;
  if (effect.kind === 'petalBolt') {
    // SB_B10: visual travel matches the sim's range-derived reach.
    const reach = CHARACTERS.hana.range + 80;
    const bx = x + effect.facing * reach * t;
    const by = y - 62;
    const img = getImg('petalBolt');
    if (img) {
      ctx.save();
      ctx.globalCompositeOperation = screenOp();
      // Row 0 (cast 0-3) -> Row 1 (flight loop 4-7) -> Row 2 (impact burst 8-11)
      const frame = t < 0.18
        ? Math.floor((t / 0.18) * 4)
        : t < 0.78
          ? 4 + (Math.floor(((t - 0.18) / 0.6) * 8) % 4)
          : 8 + Math.min(3, Math.floor(((t - 0.78) / 0.22) * 4));
      ctx.translate(bx, by);
      // Orient glowing tip toward travel direction (sheet flight orb head faces left)
      ctx.scale(-effect.facing, 1);
      drawAtlasFrame4x4(ctx, img, frame, 128, 128);
      ctx.restore();
    } else {
      const grad = ctx.createRadialGradient(bx, by, 2, bx, by, 32);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, '#fbcfe8');
      grad.addColorStop(0.7, 'rgba(244,114,182,0.55)');
      grad.addColorStop(1, 'rgba(244,114,182,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(bx, by, 32, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (effect.kind === 'blossomSnare') {
    const img = getImg('blossomSnare');
    if (img) {
      const frame = Math.min(15, Math.floor(t * 16));
      ctx.save();
      ctx.globalCompositeOperation = screenOp();
      ctx.translate(x, y - 48);
      drawAtlasFrame4x4(ctx, img, frame, 290, 290);
      ctx.restore();
    } else {
      const r = 135 * (0.55 + Math.sin(Math.min(1, t * 2) * Math.PI * 0.5) * 0.45);
      const pulse = ctx.createRadialGradient(x, y - 4, 8, x, y - 4, r);
      pulse.addColorStop(0, 'rgba(244,114,182,0.42)');
      pulse.addColorStop(0.7, 'rgba(253,230,138,0.22)');
      pulse.addColorStop(1, 'rgba(244,114,182,0)');
      ctx.fillStyle = pulse;
      ctx.beginPath();
      ctx.ellipse(x, y - 4, r, r * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (effect.kind === 'starfallRibbon') {
    const reach = 480;
    const img = getImg('starfallRibbon');
    if (img) {
      const frame = Math.min(15, Math.floor(t * 16));
      const travelX = x + effect.facing * (reach * t + 75);
      ctx.save();
      ctx.globalCompositeOperation = screenOp();
      ctx.translate(travelX, y - 66);
      ctx.scale(effect.facing, 1);
      drawAtlasFrame4x4(ctx, img, frame, 300, 300);
      ctx.restore();
    } else {
      const headX = x + effect.facing * reach * t;
      [-52, 0, 52].forEach((dy, idx) => {
        const ry = y - 62 + dy;
        const grad = ctx.createLinearGradient(headX - effect.facing * 200, ry, headX, ry);
        grad.addColorStop(0, 'rgba(244,114,182,0)');
        grad.addColorStop(0.55, idx === 1 ? 'rgba(253,230,138,0.85)' : 'rgba(244,114,182,0.78)');
        grad.addColorStop(1, '#ffffff');
        ctx.strokeStyle = grad;
        ctx.lineWidth = idx === 1 ? 12 : 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(headX - effect.facing * 200, ry + Math.sin(t * 14 + idx) * 14);
        ctx.quadraticCurveTo(headX - effect.facing * 100, ry - Math.sin(t * 12 + idx) * 18, headX, ry);
        ctx.stroke();
      });
    }
  } else if (effect.kind === 'dreamstepBloom') {
    const img = getImg('dreamstepBloom');
    if (img) {
      const frame = Math.min(15, Math.floor(t * 16));
      ctx.save();
      ctx.globalCompositeOperation = screenOp();
      ctx.translate(x, y - 60);
      drawAtlasFrame4x4(ctx, img, frame, 250, 250);
      ctx.restore();
    } else {
      const r = 40 + t * 120;
      ctx.strokeStyle = '#f9a8d4';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y - 56, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (effect.kind === 'thousandPetalEclipse') {
    // Deep rose-violet twilight wash + full 16-frame mandala/beam-rain/supernova/healing dome sequence
    ctx.fillStyle = `rgba(88,20,96,${0.4 * alpha})`;
    ctx.fillRect(x - 1000, -100, 2000, 900);
    const img = getImg('thousandPetalEclipse');
    if (img) {
      const frame = Math.min(15, Math.floor(t * 16));
      ctx.save();
      ctx.globalCompositeOperation = screenOp();
      ctx.translate(x, y - 135);
      drawAtlasFrame4x4(ctx, img, frame, 470, 470);
      ctx.restore();
    } else {
      const mr = 140 + Math.sin(t * Math.PI) * 70;
      ctx.strokeStyle = 'rgba(253,230,138,0.85)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(x, y - 120, mr, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 20; i++) {
      const seed = ((i * 97) % 100) / 100;
      const px = x - 720 + seed * 1440;
      const py = ((t * 620 + i * 70) % 580) - 60;
      ctx.fillStyle = i % 3 === 0 ? '#fde68a' : '#fbcfe8';
      ctx.beginPath();
      ctx.ellipse(px, py, 10, 4.5, t * 5 + i, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

const JORUX_VFX_CELL: Partial<Record<SkillEffect['kind'], { row: number; col: number; w: number; h: number; yOff: number }>> = {
  joruxBasicHit: { row: 0, col: 0, w: 120, h: 68, yOff: -58 },
  joruxSigilProjectile: { row: 0, col: 0, w: 132, h: 74, yOff: -56 },
  joruxSigilVolley: { row: 1, col: 0, w: 150, h: 150, yOff: -60 }, // big gathered orb at launch (r1c0); r0c1 is the triple-heads sprite
  joruxSigilErupt: { row: 0, col: 3, w: 200, h: 185, yOff: -80 },
  joruxLanceCharge: { row: 1, col: 0, w: 150, h: 86, yOff: -60 },
  joruxLanceBolt: { row: 1, col: 1, w: 210, h: 118, yOff: -60 },
  joruxLanceBeam: { row: 1, col: 2, w: 460, h: 96, yOff: -60 },
  joruxLanceShatter: { row: 1, col: 3, w: 145, h: 145, yOff: -60 },
  joruxSwapPortal: { row: 2, col: 0, w: 145, h: 145, yOff: -62 },
  joruxSwapStreak: { row: 2, col: 1, w: 260, h: 110, yOff: -62 },
  joruxSwapShockwave: { row: 2, col: 2, w: 230, h: 165, yOff: -56 },
  joruxSwapDouble: { row: 2, col: 3, w: 255, h: 190, yOff: -68 },
  joruxStarfallPortal: { row: 3, col: 0, w: 210, h: 118, yOff: -210 },
  joruxStarfallMeteor: { row: 3, col: 1, w: 180, h: 140, yOff: -120 },
  joruxStarfallBigMeteor: { row: 3, col: 2, w: 280, h: 220, yOff: -140 },
  joruxStarfallCrater: { row: 3, col: 3, w: 320, h: 180, yOff: -42 },
  scarletStarfall: { row: 3, col: 0, w: 260, h: 146, yOff: -200 },
  joruxDragonOrb: { row: 2, col: 0, w: 205, h: 205, yOff: -60 }, // row-2 orb with swirl trail (r0c1 is triple dragon heads)
  joruxDragonHead: { row: 0, col: 0, w: 220, h: 120, yOff: -60 },
  joruxFlamePillar: { row: 1, col: 3, w: 150, h: 200, yOff: -70 },
};

function drawJoruxSkillEffect(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  assets: AssetLibrary,
  effect: SkillEffect,
  local: number,
): void {
  const cell = JORUX_VFX_CELL[effect.kind];
  if (!cell) return;
  const img = assets.get('joruxVfx');
  const duration = Math.max(0.18, effect.duration || 0.45);
  const t = Math.min(1, Math.max(0, local / duration));
  // Sky Dragon Descent: play the dedicated 16-frame ult sheet piecewise
  // across the cast-relative phases (summon 0-0.4s -> dive 0.4-0.76s ->
  // slam 0.76-1.15s -> aftermath 1.15-1.85s), bottom-center anchored,
  // mirrored to the caster's facing.
  if (effect.kind === 'scarletStarfall') {
    const ultImg = assets.get('joruxUlt');
    if (ultImg) {
      const seq = state.joruxUltSeq;
      const dir = seq?.dir ?? effect.facing ?? 1;
      const lane = seq?.lane ?? effect.lane;
      const ground = groundY(lane);
      const tSec = local;
      let frame: number;
      let anchorX: number;
      let anchorY: number;
      let phaseScale: number;
      let alpha = 1;
      if (seq && tSec < 0.4) {
        frame = Math.min(3, Math.floor(tSec / 0.1));
        anchorX = seq.startX - dir * 20;
        anchorY = ground;
        phaseScale = 1 + 0.35 * (tSec / 0.4);
      } else if (seq && tSec < 0.76) {
        frame = 4 + Math.min(3, Math.floor(((tSec - 0.4) / 0.36) * 4));
        const pt = joruxUltArcPoint(seq, tSec);
        anchorX = pt.x;
        anchorY = pt.y;
        phaseScale = 1.35 - 0.15 * ((tSec - 0.4) / 0.36);
      } else if (seq && tSec < 1.15) {
        frame = 8 + Math.min(3, Math.floor(((tSec - 0.76) / 0.39) * 4));
        anchorX = seq.targetX;
        anchorY = ground;
        phaseScale = 1.2 + 0.3 * ((tSec - 0.76) / 0.39);
      } else {
        const p = seq ? clamp((tSec - 1.15) / 0.7, 0, 1) : t;
        frame = 12 + Math.min(3, Math.floor(p * 4));
        anchorX = seq?.targetX ?? effect.x;
        anchorY = ground;
        phaseScale = 1.5 - 0.65 * p;
        alpha = 1 - p * 0.3;
        if (frame >= 15) {
          const fp = ((tSec - 1.15) / 0.7) * 4 - 3;
          alpha *= 1 - clamp(fp, 0, 1) * 0.7;
        }
      }
      const cw = ultImg.width / 4;
      const ch = ultImg.height / 4;
      const size = 300 * phaseScale * (effect.pulse || 1);
      ctx.save();
      ctx.translate(anchorX, anchorY);
      ctx.scale(dir, 1);
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = richEffectsEnabled ? 'medium' : 'low';
      ctx.drawImage(
        ultImg,
        (frame % 4) * cw, Math.floor(frame / 4) * ch, cw, ch,
        -size / 2, -size, size, size,
      );
      ctx.restore();
      return;
    }
  }
  const y = groundY(effect.lane) + cell.yOff;
  const scale = effect.pulse || 1;
  // Sky Dragon Descent choreography: a shower of blue-fire comets PLUNGES
  // from high sky (ease-in fall + vertical stretch), the sky dragon sweeps
  // in, hovers over the barrage, then DIVES headfirst into the finisher
  // impact; portals tear open and the crater erupts outward.
  let fallLift = 0;
  let motionX = 0;
  let rot = 0;
  let extraScale = 1;
  let stretchY = 1;
  let stretchX = 1;
  if (effect.kind === 'joruxStarfallMeteor') {
    // Angled entry: screams in diagonally (drift + tilt along the path),
    // settling upright exactly on impact.
    const fall = Math.min(1, t / 0.42);
    fallLift = (1 - fall * fall) * 520;
    motionX = (effect.facing || 1) * (1 - fall) * 190;
    rot = -0.5 * (1 - fall);
    stretchY = 1 + 0.55 * (1 - fall);
    stretchX = 1 - 0.18 * (1 - fall);
  } else if (effect.kind === 'joruxStarfallBigMeteor') {
    const fall = Math.min(1, t / 0.42);
    fallLift = (1 - fall * fall) * 430;
    motionX = (effect.facing || 1) * (1 - fall) * 130;
    rot = -0.38 * (1 - fall);
    extraScale = 0.85 + 0.15 * fall;
    stretchY = 1 + 0.3 * (1 - fall);
  } else if (effect.kind === 'scarletStarfall') {
    // Dragon flight path (effect.x = finisher impact, duration spans the ult):
    // enter from high sky -> hover/drift over the shower -> dive to impact.
    const dir = effect.facing || 1;
    if (t < 0.22) {
      const p = t / 0.22;
      const ease = 1 - (1 - p) * (1 - p);
      motionX = dir * (520 - ease * 400);
      fallLift = 300 - ease * 160;
      extraScale = 0.55 + 0.5 * ease;
    } else if (t < 0.62) {
      const p = (t - 0.22) / 0.4;
      motionX = dir * (120 - p * 90);
      fallLift = 140 - p * 30 + Math.sin(p * Math.PI * 2) * 10;
      extraScale = 1.05;
    } else if (t < 0.76) {
      const p = (t - 0.62) / 0.14;
      motionX = dir * 30 * (1 - p);
      fallLift = 110 * (1 - p * p);
      extraScale = 1.05 - p * 0.1;
      stretchY = 1 + 0.18 * p;
      rot = -0.32 * p; // nose-down pitch into the slam
    } else {
      motionX = 0;
      fallLift = 0;
      extraScale = 0.95;
    }
  } else if (effect.kind === 'joruxStarfallPortal') {
    extraScale = 0.55 + 0.5 * Math.min(1, t / 0.28);
  } else if (effect.kind === 'joruxStarfallCrater') {
    extraScale = 0.65 + 0.55 * Math.min(1, t / 0.16);
  }
  ctx.save();
  ctx.translate(effect.x + motionX, y - fallLift);
  ctx.scale(effect.facing || 1, 1);
  if (rot) ctx.rotate(rot);
  ctx.globalAlpha = Math.max(0, 1 - Math.pow(t, 1.8));
  if (img) {
    const cw = img.width / 4;
    const ch = img.height / 4;
    const sx = cell.col * cw;
    const sy = cell.row * ch;
    const dw = cell.w * scale * extraScale * stretchX * (0.94 + t * 0.14);
    const dh = cell.h * scale * extraScale * stretchY * (0.94 + t * 0.14);
    // Blue-fire streak trailing angled comets while airborne.
    if ((effect.kind === 'joruxStarfallMeteor' || effect.kind === 'joruxStarfallBigMeteor') && fallLift > 12) {
      const streak = ctx.createLinearGradient(0, -dh * 1.7, 0, -dh * 0.1);
      streak.addColorStop(0, 'rgba(56,189,248,0)');
      streak.addColorStop(1, 'rgba(125,211,252,0.5)');
      ctx.fillStyle = streak;
      ctx.fillRect(-dw * 0.16, -dh * 1.7, dw * 0.32, dh * 1.6);
    }
    ctx.drawImage(img, sx, sy, cw, ch, -dw / 2, -dh / 2, dw, dh);
  } else {
    ctx.fillStyle = 'rgba(220, 38, 38, 0.55)';
    ctx.beginPath();
    ctx.arc(0, 0, 36 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

const PORTRAIT_BUST_CROPS: Record<CharacterId, { x: number; y: number; size: number }> = {
  yuki: { x: 145, y: 28, size: 205 },
  ren: { x: 183, y: 30, size: 205 },
  zeko: { x: 155, y: 25, size: 225 },
  lumi: { x: 150, y: 98, size: 220 },
  theo: { x: 132, y: 18, size: 225 },
  vexa: { x: 162, y: 58, size: 205 },
  hana: { x: 145, y: 12, size: 220 },
  jorux: { x: 150, y: 0, size: 215 },
  asta: { x: 150, y: 20, size: 210 },
  gwyn: { x: 150, y: 20, size: 210 },
};

export type PreviewSkillSlot = 'basic' | 'skill1' | 'skill2' | 'skill3' | 'ult';

export interface PreviewSkillAction {
  slot: PreviewSkillSlot;
  elapsed: number;
  duration: number;
}

const PREVIEW_SKILL_ATLAS: Record<CharacterId, Partial<Record<PreviewSkillSlot, AtlasSkillEffectKind>>> = {
  yuki: {
    skill1: 'frostCrescent',
    skill2: 'glacialSpire',
    skill3: 'blizzardTempest',
    ult: 'glacialNova',
  },
  ren: {
    skill1: 'blazingLunge',
    skill2: 'flameWheel',
    skill3: 'dragonsBreath',
    ult: 'solarInferno',
  },
  zeko: {
    skill1: 'voltDash',
    skill2: 'stormbellSpin',
    skill3: 'cracklingBarrage',
    ult: 'tempestFangOverdrive',
  },
  lumi: {
    skill1: 'spiritBloomBarrage',
    skill2: 'spiritLattice',
    skill3: 'faerieWard',
    ult: 'celestialSoulWeaver',
  },
  theo: {
    skill1: 'spiritFistBarrage',
    skill2: 'seismicCounter',
    skill3: 'earthAegis',
    ult: 'golemAwakening',
  },
  vexa: {
    skill1: 'shadowBlink',
    skill2: 'crescentSweep',
    skill3: 'hallOfMirrors',
    ult: 'phantomEclipse',
  },
  hana: {
    skill1: 'blossomSnare',
    skill2: 'starfallRibbon',
    skill3: 'dreamstepBloom',
    ult: 'thousandPetalEclipse',
  },
  // Jorux, Asta and Gwyn ship their skill VFX on hero-specific sheets instead
  // of SKILL_ATLASES, so they stay empty here and get their own branch in
  // drawPreviewSkillVfx below. (Gwyn used to point at Vexa's effect kinds,
  // which painted Vexa's art over Gwyn in the dossier preview.)
  jorux: {},
  asta: {},
  gwyn: {},
};

/** Blits one cell of a 4x4 hero VFX sheet into the dossier preview canvas. */
function drawPreviewSheetCell(
  ctx: CanvasRenderingContext2D,
  image: LoadedImage,
  col: number,
  row: number,
  px: number,
  py: number,
  w: number,
  h: number,
  alpha: number,
  angle = 0,
): void {
  const cell = loadedImageWidth(image) / 4;
  ctx.save();
  ctx.globalCompositeOperation = additiveOp();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(px, py);
  if (angle) ctx.rotate(angle);
  ctx.drawImage(image, col * cell, row * cell, cell, cell, -w / 2, -h / 2, w, h);
  ctx.restore();
}

function drawPreviewSkillVfx(
  ctx: CanvasRenderingContext2D,
  characterId: CharacterId,
  assets: AssetLibrary,
  action: PreviewSkillAction,
  width: number,
  height: number,
  scale: number,
): void {
  const progress = clamp(action.elapsed / Math.max(0.01, action.duration), 0, 0.999);
  const character = CHARACTERS[characterId];
  const centerX = width * 0.5;
  const footY = height - 18 * scale;

  // Ground cast shockwave ring for punchy anticipation
  if (progress < 0.48) {
    const rp = progress / 0.48;
    ctx.save();
    ctx.globalCompositeOperation = additiveOp();
    ctx.strokeStyle = action.slot === 'ult' ? '#f6d58a' : character.color;
    ctx.globalAlpha = (1 - rp) * 0.78;
    ctx.lineWidth = (action.slot === 'ult' ? 3.5 : 2.2) * scale;
    ctx.beginPath();
    ctx.ellipse(centerX, footY, (32 + rp * 86) * scale, (8 + rp * 22) * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Ranged signature basics use their real shipped projectile VFX sheets
  if (action.slot === 'basic' && (characterId === 'lumi' || characterId === 'vexa' || characterId === 'hana')) {
    const atlas = characterId === 'lumi' ? LUMI_ARROW_VFX_ATLAS : characterId === 'hana' ? HANA_BOLT_VFX_ATLAS : VEXA_BOLT_ATLAS;
    const image = usableImage(assets.get(atlas.asset), atlas.width, atlas.height);
    if (image) {
      const idx = 4 + (Math.floor(progress * 8) % 4);
      const col = idx % atlas.columns;
      const row = Math.floor(idx / atlas.columns);
      const size = 128 * scale;
      const px = centerX + (14 + progress * 92) * scale;
      // Lumi's bow shaft sits ~138*scale above the preview sprite's bottom
      // (cell row ~206 of 512 at 225*scale tall, bottom 5*scale above the
      // canvas edge) — the shared 102 line loosed her arrow above the bow.
      const py = characterId === 'lumi' ? height - 143 * scale : height - 102 * scale;
      const alpha = progress < 0.72 ? 1 : (1 - progress) / 0.28;
      ctx.save();
      ctx.globalCompositeOperation = characterId === 'hana' ? 'source-over' : additiveOp();
      ctx.globalAlpha = alpha;
      ctx.translate(px, py);
      if (characterId === 'hana') ctx.scale(-1, 1);
      ctx.drawImage(image, col * cellOf(image, atlas.columns), row * cellOf(image, atlas.columns), cellOf(image, atlas.columns), cellOf(image, atlas.columns), -size * 0.5, -size * 0.5, size, size);
      ctx.restore();
      return;
    }
  }

  // Jorux plays his shipped dragonfire VFX cells (single-element 4x4 atlas)
  // per slot: palm-dragon basic, orb->starburst S1, rush streak S2,
  // triple-headed barrage S3, plunging Sky Dragon Descent ult.
  if (characterId === 'jorux') {
    const vfx = assets.get('joruxVfx');
    const ultImg = assets.get('joruxUlt');
    if (vfx) {
      const cell = vfx.width / 4;
      const drawCell = (row: number, col: number, px: number, py: number, w: number, h: number, alpha: number, angle = 0) => {
        ctx.save();
        ctx.globalCompositeOperation = additiveOp();
        ctx.globalAlpha = clamp(alpha, 0, 1);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.translate(px, py);
        if (angle) ctx.rotate(angle);
        ctx.drawImage(vfx, col * cell, row * cell, cell, cell, -w / 2, -h / 2, w, h);
        ctx.restore();
      };
      const groundPy = height - 104 * scale;
      if (action.slot === 'basic') {
        const px = centerX + (24 + progress * 104) * scale;
        const alpha = progress < 0.7 ? 1 : (1 - progress) / 0.3;
        drawCell(0, 0, px, groundPy, 128 * scale, 72 * scale, alpha);
      } else if (action.slot === 'skill1') {
        const travel = Math.min(progress / 0.62, 1);
        const px = centerX + (16 + travel * 118) * scale;
        const orbAlpha = progress < 0.62 ? 1 : Math.max(0, 1 - (progress - 0.62) / 0.1);
        drawCell(2, 0, px, groundPy, 148 * scale, 148 * scale, orbAlpha); // row-2 orb sprite
        if (progress >= 0.62) {
          const bp = (progress - 0.62) / 0.38;
          const grow = 0.7 + bp * 0.55;
          drawCell(0, 3, px, groundPy - 6 * scale, 150 * scale * grow, 140 * scale * grow, Math.max(0, 1 - bp * bp));
        }
      } else if (action.slot === 'skill2') {
        const travel = Math.min(progress / 0.6, 1);
        const px = centerX + (10 + travel * 150) * scale;
        const alpha = progress < 0.6 ? 1 : Math.max(0, 1 - (progress - 0.6) / 0.25);
        drawCell(1, 1, px, groundPy, 196 * scale, 104 * scale, alpha);
        if (progress >= 0.45) {
          const bp = (progress - 0.45) / 0.55;
          drawCell(1, 3, centerX + 120 * scale, groundPy + 16 * scale, 120 * scale * (0.8 + bp * 0.3), 150 * scale * (0.8 + bp * 0.3), Math.max(0, 1 - bp));
        }
      } else if (action.slot === 'skill3') {
        const px = centerX + (18 + progress * 106) * scale;
        const alpha = progress < 0.72 ? 1 : (1 - progress) / 0.28;
        for (const off of [-1, 0, 1]) {
          const spread = off * (10 + progress * 26) * scale;
          drawCell(0, 0, px, groundPy + spread, 132 * scale, 76 * scale, alpha);
        }
      } else {
        // Sky Dragon Descent: a rolling shower of blue comets, the sky dragon
        // sweeping in overhead, then its dive into the ground-slam starburst.
        // Dragon: enter high -> hover -> dive to the impact point.
        let dpx = centerX + 56 * scale;
        let dpy = groundPy - 40 * scale;
        let dScale = 1;
        if (progress < 0.216) {
          const p = progress / 0.216;
          const ease = 1 - (1 - p) * (1 - p);
          dpx = centerX + (190 - ease * 110) * scale;
          dpy = height - (300 - ease * 150) * scale;
          dScale = 0.6 + 0.4 * ease;
        } else if (progress < 0.411) {
          const p = (progress - 0.216) / 0.195;
          dpx = centerX + (80 - p * 24) * scale;
          dpy = height - (150 - p * 24 + Math.sin(p * Math.PI * 2) * 6) * scale;
        } else if (progress < 0.622) {
          const p = (progress - 0.411) / 0.211;
          dpx = centerX + 56 * (1 - p) * scale;
          dpy = groundPy - 40 * scale - (1 - p * p) * 86 * scale;
        }
        const divePitch = progress >= 0.411 && progress < 0.622 ? -0.32 * ((progress - 0.411) / 0.211) : 0;
        if (ultImg) {
          // Same 16-frame sequence as battle, mapped to the preview beats.
          const ultFrame = progress < 0.216
            ? Math.min(3, Math.floor((progress / 0.216) * 4))
            : progress < 0.411
              ? 4 + Math.min(3, Math.floor(((progress - 0.216) / 0.195) * 4))
              : progress < 0.622
                ? 8 + Math.min(3, Math.floor(((progress - 0.411) / 0.211) * 4))
                : 12 + Math.min(3, Math.floor(((progress - 0.622) / 0.378) * 4));
          const ucell = ultImg.width / 4;
          ctx.save();
          ctx.globalAlpha = progress < 0.82 ? 1 : Math.max(0, 1 - (progress - 0.82) / 0.18);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          const usize = 215 * scale * dScale;
          ctx.translate(dpx, dpy);
          if (divePitch) ctx.rotate(divePitch);
          ctx.drawImage(ultImg, (ultFrame % 4) * ucell, Math.floor(ultFrame / 4) * ucell, ucell, ucell, -usize / 2, -usize / 2, usize, usize);
          ctx.restore();
        } else {
          drawCell(3, 0, dpx, dpy, 176 * scale * dScale, 100 * scale * dScale, progress < 0.82 ? 1 : Math.max(0, 1 - (progress - 0.82) / 0.18), divePitch);
        }
        if (progress >= 0.622) {
          const bp = (progress - 0.622) / 0.378;
          drawCell(0, 3, centerX + 56 * scale, groundPy, 180 * scale * (0.8 + bp * 0.4), 160 * scale * (0.8 + bp * 0.4), Math.max(0, 1 - bp));
        }
      }
      return;
    }
  }

  // Asta: astaProjectiles carries one authored row per skill (F0-F3 Herb
  // Tonic, F4-F7 Vine Ward, F8-F11 Clover Breeze, F12 Vital Bolt) and her ult
  // rides the dedicated 16-frame Sanctuary sheet — the same cells battle draws.
  if (characterId === 'asta') {
    const projImg = usableImage(assets.get('astaProjectiles'), 2048, 2048);
    const ultImg = usableImage(assets.get('astaSanctuaryVfx'), 2048, 2048);
    if (!projImg) requestAtlasArt(assets, 'astaProjectiles');
    if (!ultImg) requestAtlasArt(assets, 'astaSanctuaryVfx');
    const groundPy = height - 96 * scale;
    const fade = progress < 0.78 ? 1 : (1 - progress) / 0.22;
    if (action.slot === 'basic') {
      if (!projImg) return;
      const size = (104 + Math.sin(progress * Math.PI) * 14) * scale;
      drawPreviewSheetCell(ctx, projImg, 0, 3, centerX + (16 + progress * 104) * scale, groundPy, size, size, fade);
      return;
    }
    if (action.slot === 'ult') {
      if (!ultImg) return;
      // Compress the authored 1.97s choreography into the preview window so all
      // 16 frames play, with her levitation lift on F04-F07.
      const f16 = sanctuaryFrameAt(progress * SANCTUARY_OF_FIRST_BLOOM.duration);
      const liftY = f16 === 4 ? -28 : f16 === 5 ? -46 : f16 === 6 ? -36 : f16 === 7 ? -16 : 0;
      const size = 300 * scale;
      drawPreviewSheetCell(ctx, ultImg, f16 % 4, Math.floor(f16 / 4), centerX, height - 60 * scale + liftY, size, size, progress < 0.85 ? 1 : (1 - progress) / 0.15);
      return;
    }
    if (!projImg) return;
    const row = action.slot === 'skill1' ? 0 : action.slot === 'skill2' ? 1 : 2;
    const col = Math.min(3, Math.floor(progress * 4));
    const size = (action.slot === 'skill1' ? 150 : action.slot === 'skill2' ? 190 : 200) * scale;
    const drift = action.slot === 'skill1'
      ? (14 + Math.min(1, progress / 0.28) * 60) * scale
      : action.slot === 'skill3' ? progress * 80 * scale : 0;
    drawPreviewSheetCell(ctx, projImg, col, row, centerX + drift, groundPy, size, size, fade);
    return;
  }

  // Gwyn: gwynProjectiles holds Sovereign's Authority (F0-F3), Shadow
  // Exchange (F4-F7), Pale Domain (F8-F11) and the Phantom Reap wave (F6);
  // the ult rides gwynUltVfx with the Shadow Vanguard from gwynPassive on
  // F11-F12, mirroring the battle draw.
  if (characterId === 'gwyn') {
    const projImg = usableImage(assets.get('gwynProjectiles'), 2048, 2048);
    const ultImg = usableImage(assets.get('gwynUltVfx'), 2048, 2048);
    const passiveImg = usableImage(assets.get('gwynPassive'), 2048, 2048);
    if (!projImg) requestAtlasArt(assets, 'gwynProjectiles');
    if (!ultImg) requestAtlasArt(assets, 'gwynUltVfx');
    if (!passiveImg) requestAtlasArt(assets, 'gwynPassive');
    const groundPy = height - 96 * scale;
    if (action.slot === 'basic') {
      if (!projImg) return;
      drawPreviewSheetCell(ctx, projImg, 2, 1, centerX + (10 + progress * 110) * scale, groundPy, 150 * scale, 150 * scale, 1 - progress * 0.55);
      return;
    }
    if (action.slot === 'ult') {
      if (!ultImg) return;
      const f16 = legionFrameAt(progress * LEGION_OF_ASH.duration);
      const liftY = f16 === 2 ? -64 : f16 === 3 ? -86 : f16 === 4 ? -32 : 0;
      const groundSea = f16 >= 6 && f16 <= 11;
      const w = (groundSea ? 340 : 300) * scale;
      const h = (groundSea ? 250 : 280) * scale;
      drawPreviewSheetCell(ctx, ultImg, f16 % 4, Math.floor(f16 / 4), centerX, height - 70 * scale + liftY, w, h, f16 >= 14 ? Math.max(0, 1 - (f16 - 13.5) / 3) : 1);
      // Shadow Vanguard manifests behind him on F11-F12 (same beat as battle).
      if (passiveImg && f16 >= 11 && f16 <= 12) {
        drawPreviewSheetCell(ctx, passiveImg, Math.floor(progress * 10) % 4, 2, centerX - 96 * scale, height - 110 * scale, 130 * scale, 130 * scale, 0.9);
      }
      return;
    }
    if (!projImg) return;
    if (action.slot === 'skill3') {
      // Pale Domain: the same four authored beats as battle (cast, flood, hold, fade).
      const col = progress < 0.08 ? 0 : progress < 0.22 ? 1 : progress < 0.85 ? 2 : 3;
      drawPreviewSheetCell(ctx, projImg, col, 2, centerX, groundPy, 300 * scale, 240 * scale, progress > 0.88 ? (1 - progress) / 0.12 : 0.92);
      return;
    }
    const row = action.slot === 'skill1' ? 0 : 1;
    const col = Math.min(3, Math.floor(progress * 4));
    const size = (action.slot === 'skill1' ? 220 : 190) * scale;
    const drift = action.slot === 'skill2' ? Math.sin(progress * Math.PI) * 46 * scale : 0;
    drawPreviewSheetCell(ctx, projImg, col, row, centerX + drift, groundPy, size, size, progress < 0.8 ? 1 : (1 - progress) / 0.2);
    return;
  }

  // Melee basic attacks render a crisp dual-arc elemental slash
  if (action.slot === 'basic') {
    const arcAlpha = progress < 0.2 ? progress / 0.2 : Math.max(0, 1 - (progress - 0.2) / 0.65);
    const sweep = -1.15 + progress * 2.1;
    ctx.save();
    ctx.translate(centerX + 26 * scale, height - 104 * scale);
    ctx.globalCompositeOperation = additiveOp();
    ctx.globalAlpha = arcAlpha;
    ctx.strokeStyle = character.color;
    ctx.lineWidth = 14 * scale * (1 - progress * 0.5);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 74 * scale, sweep - 0.9, sweep + 0.55);
    ctx.stroke();
    ctx.strokeStyle = character.secondary;
    ctx.lineWidth = 5 * scale * (1 - progress * 0.5);
    ctx.beginPath();
    ctx.arc(0, 0, 74 * scale, sweep - 0.75, sweep + 0.5);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Skills 1–3 & Ultimate play their REAL shipped 2048×2048 4×4 SKILL_ATLASES sheet
  const effectKind = PREVIEW_SKILL_ATLAS[characterId][action.slot];
  if (!effectKind) return;
  const atlas = SKILL_ATLASES[effectKind];
  const image = usableImage(assets.get(atlas.asset), atlas.width, atlas.height);
  if (!image) return;

  const totalFrames = atlas.columns * atlas.rows;
  const yukiRow = YUKI_PROJECTILE_ROW[effectKind];
  const frameIndex = yukiRow !== undefined
    ? yukiRow * 4 + Math.min(3, Math.floor(progress * 4))
    : Math.min(totalFrames - 1, Math.floor(progress * totalFrames));
  const col = frameIndex % atlas.columns;
  const row = Math.floor(frameIndex / atlas.columns);
  const fade = progress < 0.8 ? 1 : (1 - progress) / 0.2;
  const isUlt = action.slot === 'ult';
  const vfxSize = (isUlt ? 268 : 238) * scale;
  const offsetX = isUlt || action.slot === 'skill3' ? 0 : 28 * scale;
  const offsetY = isUlt ? -18 * scale : -10 * scale;

  ctx.save();
  ctx.globalCompositeOperation = characterId === 'hana' ? 'source-over' : additiveOp();
  ctx.globalAlpha = clamp(fade * (isUlt ? 1 : 0.95), 0, 1);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    image,
    col * cellOf(image, atlas.columns),
    row * cellOf(image, atlas.columns),
    cellOf(image, atlas.columns),
    cellOf(image, atlas.columns),
    centerX + offsetX - vfxSize * 0.5,
    height - vfxSize * 0.9 + offsetY,
    vfxSize,
    vfxSize,
  );
  ctx.restore();
}

/** What a preview figure is doing: the selection sway, a fight-ready loop, a full
 *  sprint (row 1 of every hunter atlas), a victory pump (row 3, the special), or
 *  the authored jump from the second state sheet. */
export type PreviewPose = 'spotlight' | 'battle' | 'running' | 'celebrate' | 'air';

/** Run-loop cadence for the running pose. One step per frame at 110 ms reads as
 *  a sprint, not a jog. */
export const RUN_FRAME_MS = 110;

/** Celebrate: the special-row pose pumps back and forth on this cadence, and the
 *  figure leaves the ground once per hop. Slower than the run on purpose — the
 *  lantern is held, not chased. */
export const CELEBRATE_FRAME_MS = 220;
export const CELEBRATE_HOP_MS = 1100;

/** Jump pose: the authored arc (push-off -> rise -> apex -> fall) plays at this
 *  step. */
export const AIR_FRAME_MS = 150;

/**
 * How high the jump pose actually leaves the ground, per frame.
 *
 * The art does NOT carry the arc. Every state cell is normalised to one ground
 * baseline, so frame for frame the feet sit within a few pixels of the same line
 * (measured: hana 1px, theo 1px, ren 4px, zeko 8px across row 0). Without this
 * the "jump" is a crouch-and-stand. Heights follow the authored beat: grounded
 * push-off, rising, apex, falling.
 */
export const AIR_LIFT_BY_FRAME = [0, 0.55, 1, 0.55];
export const AIR_LIFT_PX = 20;

/** Combat flourish cadence for the battle pose: a stance, not a twitch — one
 *  swing every 2.8s, 0.42s long, with a slow breath in between. */
export const BATTLE_FLOURISH_PERIOD_MS = 2800;
export const BATTLE_FLOURISH_LENGTH_MS = 420;

/**
 * Where the battle-pose loop is at a given moment. Pure and exported so the
 * cadence can be asserted without a canvas: outside the flourish window the
 * figure idles, inside it the attack row plays 0 -> 1.
 */
/**
 * Which pose the dossier uses for a given mode. Survival is a hunt the player is
 * already walking into, so every hunter in the roster shows his combat stance the
 * moment that mode is selected; the story-side screens keep the selection sway.
 */
export function previewPoseForMode(mode: GameMode): PreviewPose {
  if (mode === 'survival') return 'battle';
  if (mode === 'bossRush') return 'running';
  if (mode === 'lanternDefense') return 'celebrate';
  if (mode === 'training') return 'air';
  return 'spotlight';
}

export function battlePoseBeat(timestamp: number): { attacking: boolean; progress: number } {
  const cycle = ((timestamp % BATTLE_FLOURISH_PERIOD_MS) + BATTLE_FLOURISH_PERIOD_MS) % BATTLE_FLOURISH_PERIOD_MS;
  if (cycle >= BATTLE_FLOURISH_LENGTH_MS) return { attacking: false, progress: 0 };
  return { attacking: true, progress: cycle / BATTLE_FLOURISH_LENGTH_MS };
}

export function drawCharacterPreview(
  ctx: CanvasRenderingContext2D,
  characterId: CharacterId,
  assets: AssetLibrary,
  timestamp: number,
  mode: 'full' | 'bust' = 'full',
  previewAction?: PreviewSkillAction,
  /** 'spotlight' is the menu's selection sway (default). 'battle' loops a
   *  fight-ready idle with a combat flourish every 1.9s. */
  pose: PreviewPose = 'spotlight',
  /** Optional equipped pet override; `undefined` uses the hero's default (Theo->Pebble, Vexa->Grimm), `null` hides it. */
  equippedPetId?: PetId | null,
): void {
  activeViewWidth = GAME_WIDTH;
  snapSpriteCoordinates = false;
  const canvas = ctx.canvas;
  const width = canvas.width;
  const height = canvas.height;
  const character = CHARACTERS[characterId];
  const atlas = ATLASES[characterId];
  ctx.clearRect(0, 0, width, height);
  const pulse = mode === 'bust' ? 0.16 + Math.sin(timestamp / 620) * 0.05 : 0.18;
  const gradient = ctx.createRadialGradient(width / 2, height * (mode === 'bust' ? 0.42 : 0.35), 4, width / 2, height * 0.5, width * 0.68);
  gradient.addColorStop(0, characterId === 'yuki' ? `rgba(141,231,255,${pulse + 0.04})` : characterId === 'zeko' ? `rgba(103,232,249,${pulse + 0.04})` : characterId === 'lumi' ? `rgba(139,233,226,${pulse + 0.04})` : characterId === 'vexa' ? `rgba(192,132,252,${pulse + 0.06})` : characterId === 'hana' ? `rgba(244,114,182,${pulse + 0.06})` : characterId === 'theo' ? `rgba(52,211,153,${pulse + 0.04})` : `rgba(255,173,102,${pulse + 0.04})`);
  gradient.addColorStop(1, 'rgba(5,10,20,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  const image = usableImage(assets.get(character.asset), atlas.width, atlas.height);
  // Self-heal like the boss draws: on low-memory devices a battle evicts the
  // other heroes' atlases, so returning to the menu must re-request them
  // (from the service-worker cache) instead of stranding portraits on the
  // procedural fallback for the whole visit.
  if (!image) requestAtlasArt(assets, character.asset);
  // Bust is a fixed head crop authored against the idle cells: it has no frame
  // cycle and cannot follow a pose. Callers that want a run or combat stance must
  // ask for 'full' instead (the roster slots do exactly that).
  if (mode === 'bust') {
    if (image) {
      const crop = PORTRAIT_BUST_CROPS[characterId];
      // Crop coords are authored against the desktop 512px cell. On mobile the
      // atlas is 1024² (256px cells), so scale all three by cell/512 to hit
      // the same region of the same cell.
      const cell = cellOf(image, atlas.columns);
      const cellScale = cell / 512;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(
        image,
        crop.x * cellScale,
        atlas.rowMap.idle * cell + crop.y * cellScale,
        crop.size * cellScale,
        crop.size * cellScale,
        0,
        0,
        width,
        height,
      );
    } else if (characterId === 'zeko') {
      drawZekoFallback(ctx, width / 2, height * 1.15, 1, width * 1.2, 0, atlas.rowMap.idle);
    } else if (characterId === 'vexa') {
      drawVexaFallback(ctx, width / 2, height * 1.15, 1, width * 1.2);
    } else {
      fallbackFighter(ctx, width / 2, height * 1.15, character.color, 1, width * 1.2);
    }
    return;
  }

  const scale = Math.min(width, height) / 256;
  ctx.fillStyle = 'rgba(255,255,255,.09)';
  ctx.beginPath();
  ctx.ellipse(width / 2, height - 18 * scale, (characterId === 'yuki' ? 76 : characterId === 'zeko' ? 62 : characterId === 'vexa' ? 58 : 48) * scale, Math.max(3, 7 * scale), 0, 0, Math.PI * 2);
  ctx.fill();

  const activeAction = previewAction && previewAction.elapsed < previewAction.duration ? previewAction : undefined;
  const actionProgress = activeAction ? clamp(activeAction.elapsed / Math.max(0.01, activeAction.duration), 0, 0.999) : 0;
  const lungeX = activeAction
    ? Math.sin(actionProgress * Math.PI) * (activeAction.slot === 'ult' ? 14 : 22) * scale
    : 0;
  // Battle pose: faster idle loop, and every 1.9s the attack row sweeps through
  // with a short lunge - the hero is already fighting when the camera settles.
  const battleBeat = !activeAction && pose === 'battle' ? battlePoseBeat(timestamp) : undefined;
  const battleLunge = battleBeat?.attacking ? Math.sin(battleBeat.progress * Math.PI) * 8 * scale : 0;
  // Running pose: the atlas run row, cut at sprint cadence, with one bounce per
  // two steps so the figure is leaving the ground rather than sliding.
  const running = !activeAction && pose === 'running';
  const runBob = running ? -Math.abs(Math.sin((timestamp * Math.PI) / (RUN_FRAME_MS * 2))) * 5 * scale : 0;
  // Celebrate: the special pose held and pumped, with a hop off the floor. The
  // frames ping-pong instead of looping so the pose never snaps back to its
  // first frame mid-gesture.
  const celebrating = !activeAction && pose === 'celebrate' && atlas.columns > 1;
  const celebrateHop = celebrating ? -Math.abs(Math.sin((timestamp * Math.PI) / CELEBRATE_HOP_MS)) * 6 * scale : 0;
  const celebrateSpan = atlas.columns * 2 - 2;
  const celebrateStep = Math.floor(timestamp / CELEBRATE_FRAME_MS) % Math.max(1, celebrateSpan);
  const celebrateFrame = celebrateStep < atlas.columns ? celebrateStep : celebrateSpan - celebrateStep;
  const frame = activeAction
    ? Math.min(atlas.columns - 1, Math.floor(actionProgress * atlas.columns * (activeAction.slot === 'ult' ? 1.5 : 1.0)) % atlas.columns)
    : battleBeat?.attacking
      ? Math.min(atlas.columns - 1, Math.floor(battleBeat.progress * atlas.columns))
      : celebrating
        ? celebrateFrame
        : Math.floor(timestamp / (running ? RUN_FRAME_MS : pose === 'battle' ? 200 : 210)) % atlas.columns;
  const row = activeAction
    ? (activeAction.slot === 'ult' ? atlas.rowMap.special
      : characterId === 'yuki' && activeAction.slot === 'skill2' ? YUKI_SKILL_POSE_ROWS.glacialSpire ?? atlas.rowMap.attack
      : characterId === 'yuki' && activeAction.slot === 'skill3' ? YUKI_SKILL_POSE_ROWS.blizzardTempest ?? atlas.rowMap.attack
      : atlas.rowMap.attack)
    : battleBeat?.attacking
      ? atlas.rowMap.attack
      : running
        ? atlas.rowMap.run
        : celebrating
          ? atlas.rowMap.special
          : atlas.rowMap.idle;

  // Airborne comes from the second state sheet, not the action atlas: row 0 is
  // the authored jump (push-off, rise, apex, fall), which no action row can fake.
  // Same 512px cell and ground baseline as the base sheet, so it swaps in place.
  const airAtlas = pose === 'air' ? STATE_ATLASES[characterId] : undefined;
  const airImage = airAtlas
    ? usableImage(assets.get(airAtlas.asset), airAtlas.width, airAtlas.height)
    : undefined;

  // Asta, Gwyn & Yuki keep their skill and ult poses on dedicated cast sheets —
  // Asta/Gwyn's action atlas only has idle / run / jump / basic, and Yuki's
  // action-atlas cast rows are the retired v3 poses battle no longer paints,
  // so without this the dossier preview replayed basic / legacy rows.
  let castImg: LoadedImage | undefined;
  let castFrame = 0;
  let castLift = 0;
  if (activeAction && (characterId === 'asta' || characterId === 'gwyn' || characterId === 'yuki') && activeAction.slot !== 'basic') {
    const skillRow = activeAction.slot === 'skill1' ? 0 : activeAction.slot === 'skill2' ? 1 : 2;
    if (characterId === 'yuki') {
      // Yuki's dedicated 4x4 skill-pose sheet — the same rows battle casts
      // from (YUKI_NEW_SKILL_POSE_ROWS): R1 Crescent, R2 Spire, R3 Tempest,
      // R4 Nova orb summon. While it is still decoding, castImg stays empty
      // and the generic draw below paints her legacy v3 cast rows instead.
      castImg = usableImage(assets.get('yukiSkillPoses'), 2048, 2048);
      if (!castImg) requestAtlasArt(assets, 'yukiSkillPoses');
      const yukiRow = activeAction.slot === 'ult' ? 3 : skillRow;
      castFrame = yukiRow * 4 + Math.min(3, Math.floor(actionProgress * 4));
    } else if (characterId === 'asta') {
      if (activeAction.slot === 'ult') {
        castImg = usableImage(assets.get('astaUltCast'), 2048, 2048);
        if (!castImg) requestAtlasArt(assets, 'astaUltCast');
        castFrame = sanctuaryFrameAt(actionProgress * SANCTUARY_OF_FIRST_BLOOM.duration);
        castLift = castFrame === 4 ? -28 : castFrame === 5 ? -46 : castFrame === 6 ? -36 : castFrame === 7 ? -16 : 0;
      } else {
        castImg = usableImage(assets.get('astaSkills'), 2048, 2048);
        if (!castImg) requestAtlasArt(assets, 'astaSkills');
        castFrame = skillRow * 4 + Math.min(3, Math.floor(actionProgress * 4));
      }
    } else if (activeAction.slot === 'ult') {
      castImg = usableImage(assets.get('gwynUltCast'), 2048, 2048);
      if (!castImg) requestAtlasArt(assets, 'gwynUltCast');
      castFrame = legionFrameAt(actionProgress * LEGION_OF_ASH.duration);
      castLift = castFrame === 2 ? -64 : castFrame === 3 ? -86 : castFrame === 4 ? -32 : 0;
    } else {
      castImg = usableImage(assets.get('gwynSkills'), 2048, 2048);
      if (!castImg) requestAtlasArt(assets, 'gwynSkills');
      castFrame = skillRow * 4 + Math.min(3, Math.floor(actionProgress * 4));
    }
  }

  if (airAtlas && airImage) {
    const size = 225 * scale;
    const airFrame = Math.floor(timestamp / AIR_FRAME_MS) % airAtlas.columns;
    // The lift is ours to draw: the cells are ground-normalised, so the pose
    // alone never leaves the floor. The ground shadow above does not move with
    // it, which is what sells the height.
    const airLift = (AIR_LIFT_BY_FRAME[Math.min(airFrame, AIR_LIFT_BY_FRAME.length - 1)] ?? 0) * AIR_LIFT_PX * scale;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    // Same cell-sizing fix as the in-battle state draw: on mobile the atlas
    // is 1024², so use cellOf() to derive the real cell width instead of the
    // hardcoded 512 (which would grab 2×2 cells = all 4 frames at once).
    const airCell = cellOf(airImage, airAtlas.columns);
    ctx.drawImage(
      airImage,
      airFrame * airCell,
      airAtlas.rowMap.air * airCell,
      airCell,
      airCell,
      width / 2 - size / 2 + lungeX,
      height - size - 5 * scale - airLift,
      size,
      size,
    );
  } else if (castImg) {
    const size = 225 * scale;
    const c = cellOf(castImg, 4);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      castImg,
      (castFrame % 4) * c,
      Math.floor(castFrame / 4) * c,
      c,
      c,
      width / 2 - size / 2 + lungeX,
      height - size - 5 * scale - castLift,
      size,
      size,
    );
  } else if (image) {
    // Yuki's special row (ult preview / celebrate) is authored small in the
    // cell — same ground-anchored enlargement as her in-battle Nova sprite.
    const specialScale = characterId === 'yuki' && row === atlas.rowMap.special
      ? YUKI_ULT_SPRITE_SCALE
      : 1;
    const size = 225 * scale * specialScale;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      image,
      frame * cellOf(image, atlas.columns),
      row * cellOf(image, atlas.columns),
      cellOf(image, atlas.columns),
      cellOf(image, atlas.columns),
      width / 2 - size / 2 + lungeX + battleLunge,
      height - size - 5 * scale,
      size,
      size,
    );
  } else if (characterId === 'zeko') {
    drawZekoFallback(ctx, width / 2 + lungeX, height - 12 * scale + runBob + celebrateHop, 1, 180 * scale, frame, row);
  } else if (characterId === 'vexa') {
    drawVexaFallback(ctx, width / 2 + lungeX, height - 12 * scale + runBob + celebrateHop, 1, 180 * scale);
  } else {
    fallbackFighter(ctx, width / 2 + lungeX, height - 12 * scale + runBob + celebrateHop, character.color, 1, 180 * scale);
  }

  // Show companion pet (equipped override, or default Pebble for Theo / Grimm for Vexa)
  // hovering at the exact canonical position and scale beside the hero.
  const previewPetId: PetId | null = equippedPetId !== undefined
    ? equippedPetId
    : (characterId === 'theo' ? 'pebble' : characterId === 'vexa' ? 'grimm' : null);
  if (previewPetId) {
    const petId: PetId = previewPetId;
    const petCfg = PET_CONFIGS[petId];
    const petAsset = petCfg.atlas.asset;
    const petImg = usableImage(assets.get(petAsset), 2048, 2048);
    if (!petImg) requestAtlasArt(assets, petAsset);
    const petSize = 92 * scale;
    const petBob = Math.sin(timestamp / 420) * 6 * scale;
    // Clamp inside the preview canvas so the companion is never clipped off the left edge.
    const petX = Math.max(4 * scale, width * 0.5 - 118 * scale);
    const petY = height - petSize - (petId === 'grimm' ? 88 : 74) * scale + petBob;
    const idleFps = petCfg.anim?.idleFps ?? 2;
    const petFrame = Math.floor((timestamp / 1000) * idleFps) % petCfg.atlas.grid.cols;
    ctx.save();
    // Subtle contact shadow beneath the hovering companion.
    ctx.fillStyle = 'rgba(4,12,20,.32)';
    ctx.beginPath();
    ctx.ellipse(petX + petSize * 0.5, height - 10 * scale, petSize * 0.24, 4.5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    if (petImg) {
      const petCell = loadedImageWidth(petImg) / petCfg.atlas.grid.cols;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(
        petImg,
        petFrame * petCell,
        petCfg.atlas.rows.idle * petCell,
        petCell,
        petCell,
        petX,
        petY,
        petSize,
        petSize,
      );
    } else if (petId === 'grimm') {
      ctx.translate(petX + petSize * 0.5, petY + petSize);
      drawGrimmFallback(ctx, petSize, 'idle');
    } else {
      ctx.translate(petX + petSize * 0.5, petY + petSize);
      ctx.fillStyle = '#9db3a4';
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2.5 * scale;
      ctx.beginPath();
      ctx.arc(0, -petSize * 0.45, petSize * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#06281c';
      ctx.beginPath(); ctx.arc(-petSize * 0.1, -petSize * 0.48, 2.5 * scale, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(petSize * 0.1, -petSize * 0.48, 2.5 * scale, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  if (activeAction) {
    drawPreviewSkillVfx(ctx, characterId, assets, activeAction, width, height, scale);
  }
}

/** Animated boss card art for the stage loading screen (idle ↔ attack loop). */
export function drawBossPreview(
  ctx: CanvasRenderingContext2D,
  bossId: BossId,
  assets: AssetLibrary,
  timestamp: number,
): void {
  activeViewWidth = GAME_WIDTH;
  snapSpriteCoordinates = false;
  const canvas = ctx.canvas;
  const width = canvas.width;
  const height = canvas.height;
  const atlas = BOSS_ATLASES[bossId];
  ctx.clearRect(0, 0, width, height);
  const gradient = ctx.createRadialGradient(width / 2, height * 0.38, 5, width / 2, height * 0.52, width * 0.62);
  gradient.addColorStop(0, 'rgba(251,113,133,.18)');
  gradient.addColorStop(1, 'rgba(5,10,20,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = 'rgba(255,255,255,.09)';
  ctx.beginPath();
  ctx.ellipse(width / 2, height - 14, Math.min(width, height) * 0.3, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  const image = usableImage(assets.get(atlas.asset), atlas.width, atlas.height);
  const frame = Math.floor(timestamp / 150) % atlas.columns;
  const cycle = Math.floor(timestamp / (150 * atlas.columns));
  if (image) {
    const row = cycle % 2 === 1 ? atlas.rowMap.attack : atlas.rowMap.idle;
    const size = Math.min(width, height) * 0.94;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      image,
      frame * cellOf(image, atlas.columns),
      row * cellOf(image, atlas.columns),
      cellOf(image, atlas.columns),
      cellOf(image, atlas.columns),
      width / 2 - size / 2,
      height - size - 4,
      size,
      size,
    );
  } else if (bossId === 'kitsune') {
    ctx.save();
    ctx.translate(width / 2, height - 14);
    drawKitsuneFallback(ctx, Math.min(width, height) * 0.62, 1, timestamp / 1000, false);
    ctx.restore();
  } else {
    fallbackFighter(ctx, width / 2, height - 10, '#fb7185', 1, Math.min(width, height) * 0.55);
  }
}

/** Small animated demon art for stage loading screen pool chips. */
export function drawEnemyPreview(
  ctx: CanvasRenderingContext2D,
  kind: EnemyKind,
  assets: AssetLibrary,
  timestamp: number,
): void {
  activeViewWidth = GAME_WIDTH;
  snapSpriteCoordinates = false;
  const canvas = ctx.canvas;
  const width = canvas.width;
  const height = canvas.height;
  const definition = ENEMIES[kind];
  const atlas = DEMON_ATLASES[definition.atlas];
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = 'rgba(255,255,255,.09)';
  ctx.beginPath();
  ctx.ellipse(width / 2, height - 8, Math.min(width, height) * 0.3, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const image = usableImage(assets.get(atlas.asset), atlas.width, atlas.height);
  const frame = Math.floor(timestamp / 160) % atlas.columns;
  if (image) {
    const size = Math.min(width, height) * 0.92;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      image,
      frame * cellOf(image, atlas.columns),
      atlas.rowMap.run * cellOf(image, atlas.columns),
      cellOf(image, atlas.columns),
      cellOf(image, atlas.columns),
      width / 2 - size / 2,
      height - size - 3,
      size,
      size,
    );
  } else {
    fallbackFighter(ctx, width / 2, height - 6, definition.color, 1, Math.min(width, height) * 0.6);
  }
}
