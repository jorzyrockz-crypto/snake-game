import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import type { AudioManager } from '../audio';
import { assetUrl, type AssetLibrary } from '../game/assets';
import { resolveActivePetId, type PetId } from '../game/pets';
import type { MenuNotifications } from '../game/notifications';
import { NotificationBadge } from './NotificationBadge';
import { CurrencyIcon } from './CurrencyIcon';
import { PlayerTitleBadge } from './PlayerTitleBadge';
import { resolveEquippedMedal, resolveEquippedTitle } from '../game/titles';
import { BASIC_ATTACK_DESCRIPTIONS, BASIC_ATTACK_NAMES, CHARACTERS, HERO_SKILL_IDS, HERO_UPDATES, HUNTER_BACKDROPS, SKILL_DEFINITIONS, STORY_CHAPTERS } from '../game/config';
import {
  DIFFICULTY_CONFIG,
  DIFFICULTY_ORDER,
  isChapterUnlocked,
  isDifficultyUnlocked,
  totalStarsFor,
  type DifficultyId,
} from '../game/difficulty';
import { drawCharacterPreview, previewPoseForMode, type PreviewSkillSlot } from '../game/renderer';
import { frameGate } from '../game/frameGate';
import { isCoarseTouchDevice, stabilizeCanvasSize } from '../game/mobilePerf';
import { formatKeyLabel } from '../game/keybindings';
import type { CharacterConfig, CharacterId, GameMode, SaveData, SkillId } from '../game/types';
import { StageSelectorPanel } from './StageSelectorPanel';
import type { MapJourneyEvent } from '../game/mapJourney';
import { WorldMapPanel } from './WorldMapPanel';
import type { EpisodePart } from '../game/episodes';
import { BOSS_ROMAN, clampBossIndex } from '../game/bossRushTheme';
import { SurvivalSelectorPanel } from './SurvivalSelectorPanel';
import { BossRushSelection } from './BossRushSelectorPanel';
import { bossRushEntryTheme, menuFigureOwner, menuPanelOwnsEntry, menuScreenAccent } from '../game/bossRushTheme';
import { toggleDocumentFullscreen } from './LandscapeGate';
import { earnedStatPointsFor, heroAllocationFor, statBonusPct, totalAllocatedPoints } from '../game/statUpgrades';
import { HERO_LEVEL_CAP, heroLevelBonuses, heroXpForNextLevel, maxRosterHeroLevel } from '../game/heroLevel';
import { computeEquipBonuses } from '../game/equipment';
import { computeSkillTreeBonuses } from '../game/skillTree';
import { IN_APP_BACK_EVENT } from './TouchSafeguardHost';

interface MainMenuProps {
  save: SaveData;
  selectedChapter: number;
  assets: AssetLibrary;
  audio: AudioManager;
  muted: boolean;
  onToggleMute: () => void;
  onOpenSettings: (tab?: 'audio' | 'graphics' | 'controls') => void;
  onOpenStats?: () => void;
  onOpenMissions?: () => void;
  onOpenPets?: () => void;
  onOpenArmory?: () => void;
  onOpenArena?: () => void;
  onOpenSkillTree?: () => void;
  onOpenShop?: () => void;
  unclaimedMissionsCount?: number;
  notifications?: MenuNotifications;
  onClaimMission?: (missionId: string) => void;
  onBackHome: () => void;
  onSelectChar: (id: CharacterId) => void;
  onMarkHeroUpdateSeen: (id: CharacterId) => void;
  onSelectMode: (mode: GameMode) => void;
  onSelectDifficulty: (difficulty: DifficultyId) => void;
  onSelectChapter: (chapter: number) => void;
  onStart: (chapter?: number, part?: EpisodePart) => void;
  /** Chapter VII in the Story grid: teleport into the selected tier's Abyss. */
  onEnterAbyss: () => void;
  onResetSave: () => void;
  /** One-shot title entry intent: open straight on the stage/arena selector
   *  (the title screen's ENDLESS SURVIVAL button). Consumed via the callback
   *  so returning from battle later lands on the hunter dossier as usual. */
  startSelectingStage?: boolean;
  onStartSelectingStageConsumed?: () => void;
  mapJourney?: MapJourneyEvent | null;
  onMapJourneyConsumed?: () => void;
  onSelectStorySupport?: (char: CharacterId | null) => void;
}

const HUNTER_ORDER: CharacterId[] = ['yuki', 'ren', 'zeko', 'lumi', 'theo', 'vexa', 'hana', 'jorux', 'asta', 'gwyn'];

const HUNTER_KICKERS: Record<CharacterId, string> = {
  yuki: 'Control · Defense',
  ren: 'Aggression · Burn',
  zeko: 'Mobility · Chain Lightning',
  lumi: 'Range · Spirit Threads',
  theo: 'Guard · Companion',
  vexa: 'Illusion · Shadow Hex',
  hana: 'Range · Sakura Arcana',
  jorux: 'Melee · Azure Dragon Ki',
  asta: 'Support · Nature Healing',
  gwyn: 'Monarch · Shadow Legion',
};

type SlotKey = 'basic' | 'skill1' | 'skill2' | 'skill3' | 'ult';

interface SkillPreviewItem {
  slot: SlotKey;
  keyLabel: string;
  name: string;
  badge: string;
  /** Player-facing description paragraph (dossier). */
  description: string;
  /** Compact meta line: numbers + bound key. */
  detail: string;
}

interface AmbientDot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  a: number;
  phase: number;
}

function PortraitSlot({
  character,
  selected,
  isUpdated,
  assets,
  onSelect,
  onHover,
}: {
  character: CharacterConfig;
  selected: boolean;
  /** Hero has an unseen update entry — show the UPDATED ribbon. */
  isUpdated?: boolean;
  assets: AssetLibrary;
  onSelect: (id: CharacterId) => void;
  onHover: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let frame = 0;
    // Mobile/tablet Android: seven portrait canvases at display rate (90/120Hz)
    // is the menu's biggest idle battery cost. Throttle busts to ~20fps,
    // staggered per hero so they don't all repaint in the same tick.
    // Desktop keeps the original every-frame loop.
    const isMobileTouch = isCoarseTouchDevice();
    const intervalMs = isMobileTouch ? 50 : 1000 / 240;
    const stagger = isMobileTouch
      ? (character.id.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % 5) * 10
      : 0;
    let dueAt = stagger > 0 ? performance.now() + stagger : 0;
    const render = (ts: number) => {
      const gate = frameGate(dueAt, ts, intervalMs);
      dueAt = gate.dueAt;
      if (gate.draw && !document.hidden) {
        // Selection always keeps its portrait, exactly as Story does. The pose a
        // mode implies belongs to the big dossier figure only.
        drawCharacterPreview(ctx, character.id, assets, ts, 'bust');
      }
      frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frame);
  }, [assets, character.id]);

  return (
    <button
      className={`spotlight-slot${selected ? ' selected' : ''}`}
      type="button"
      data-char={character.id}
      data-sfx="custom"
      aria-pressed={selected}
      aria-label={`Select ${character.name}, ${character.className}`}
      style={{ '--slot-color': character.color } as CSSProperties}
      onMouseEnter={onHover}
      onClick={() => onSelect(character.id)}
    >
      <span className="spotlight-slot-inner">
        <canvas ref={canvasRef} width={160} height={160} aria-hidden="true" />
        <span className="spotlight-slot-name">{character.name}</span>
      </span>
      {isUpdated && <span className="spotlight-slot-updated">Updated</span>}
    </button>
  );
}

/**
 * Hold a theme swap until the new backdrop is actually paintable.
 *
 * The boss arenas are 300–730 KB. Flipping the screen over to one before it has
 * decoded fades everything to black and then pops the art in; waiting for the
 * decode lets the existing 0.6 s crossfade do the whole job. The hunter's
 * backdrop stays underneath until this returns true.
 */
function useBackdropReady(file: string | null): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!file) {
      setReady(false);
      return;
    }
    let cancelled = false;
    setReady(false);
    const done = () => {
      if (!cancelled) setReady(true);
    };
    const image = new Image();
    image.decoding = 'async';
    image.onload = done;
    image.src = assetUrl(file);
    if (image.complete && image.naturalWidth > 0) done();
    return () => {
      cancelled = true;
    };
  }, [file]);
  return ready;
}

function AmbientParticles({ color }: { color: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    // Mobile/tablet Android: fewer dots, DPR 1.5, 30fps (see TitleBackdropParticles).
    const isMobileTouch = isCoarseTouchDevice();
    const count = isMobileTouch ? 24 : 42;
    const dots: AmbientDot[] = Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.028,
      vy: -(0.02 + Math.random() * 0.048),
      r: 1.4 + Math.random() * 3.1,
      a: 0.22 + Math.random() * 0.48,
      phase: Math.random() * Math.PI * 2,
    }));

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, isMobileTouch ? 1.5 : 2);
      const cssW = Math.max(1, rect.width || 1);
      const cssH = Math.max(1, rect.height || 1);
      // Same sticky backing size as the battle/title canvases: a couple of
      // pixels of toolbar/DPR jitter must not clear the particle layer.
      const stable = stabilizeCanvasSize(
        canvas.width,
        canvas.height,
        Math.max(1, Math.round(cssW * dpr)),
        Math.max(1, Math.round(cssH * dpr)),
        isMobileTouch,
      );
      if (canvas.width !== stable.width || canvas.height !== stable.height) {
        canvas.width = stable.width;
        canvas.height = stable.height;
      }
      ctx.setTransform(stable.width / cssW, 0, 0, stable.height / cssH, 0, 0);
      return { w: cssW, h: cssH };
    };

    let size = resize();
    let raf = 0;
    let last = 0;

    const onResize = () => {
      size = resize();
    };
    window.addEventListener('resize', onResize);

    const frameIntervalMs = isMobileTouch ? 1000 / 30 : 1000 / 240;
    let frameDueAt = 0;
    const draw = (ts: number) => {
      const gate = frameGate(frameDueAt, ts, frameIntervalMs);
      frameDueAt = gate.dueAt;
      if (!gate.draw || document.hidden) {
        raf = requestAnimationFrame(draw);
        return;
      }
      const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016;
      last = ts;
      ctx.clearRect(0, 0, size.w, size.h);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = color;
      for (let i = 0; i < count; i += 1) {
        const d = dots[i];
        d.phase += dt * 1.6;
        d.x += (d.vx + Math.sin(d.phase) * 0.012) * dt;
        d.y += d.vy * dt;
        if (d.y < -0.05) {
          d.y = 1.05;
          d.x = Math.random();
        }
        if (d.x < -0.04) d.x += 1.08;
        if (d.x > 1.04) d.x -= 1.08;
        const pulse = 0.72 + Math.sin(d.phase * 1.4) * 0.28;
        ctx.globalAlpha = d.a * pulse;
        ctx.beginPath();
        ctx.arc(d.x * size.w, d.y * size.h, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [color]);

  return <canvas className="spotlight-particles" ref={canvasRef} aria-hidden="true" />;
}


function pad2(value: number): string {
  return String(Math.max(1, Math.floor(value))).padStart(2, '0');
}

const MODE_OPTIONS: Array<[GameMode, string]> = [
  ['story', 'Story'],
  ['survival', 'Survival'],
  ['bossRush', 'Boss Rush'],
  ['lanternDefense', 'Lantern'],
  ['training', 'Dojo'],
];

export function MainMenu({
  save,
  selectedChapter,
  assets,
  audio,
  muted,
  onToggleMute,
  onOpenSettings,
  onOpenStats,
  onOpenMissions,
  onOpenPets,
  onOpenArmory,
  onOpenArena,
  onOpenSkillTree,
  onOpenShop,
  unclaimedMissionsCount = 0,
  notifications,
  onClaimMission,
  onBackHome,
  onSelectChar,
  onMarkHeroUpdateSeen,
  onSelectMode: _onSelectMode,
  onSelectDifficulty,
  onSelectChapter,
  onStart,
  onEnterAbyss,
  onResetSave: _onResetSave,
  startSelectingStage,
  onStartSelectingStageConsumed,
  mapJourney,
  onMapJourneyConsumed,
  onSelectStorySupport,
}: MainMenuProps) {
  const selectedChar = CHARACTERS[save.char] ?? CHARACTERS.yuki;
  // Hero Updates are scoped to the hero in the dossier: the panel (and the
  // icon's unseen dot) only ever refer to this hero's own registry entry.
  // Other heroes' unseen updates stay flagged by their roster ribbons.
  const selectedHeroUpdate = HERO_UPDATES[selectedChar.id];
  const selectedHeroUpdateUnseen = Boolean(
    selectedHeroUpdate && !save.seenHeroUpdates.includes(selectedChar.id),
  );
  const activeModeLabel = MODE_OPTIONS.find(([modeId]) => modeId === save.mode)?.[1] ?? 'Story';
  // Only the big dossier figure takes the mode's pose. The seven roster slots
  // stay portraits, the same in every mode (Story included).
  const heroPose = previewPoseForMode(save.mode);

  // Some poses live on the second state sheet, and that sheet is deliberately
  // never preloaded — a 2048² atlas is ~16.8 MB decoded, so the game only fetches
  // the sheet of the hero actually being played. Without this the Dojo jump had
  // no image to draw and silently fell back to the idle row: the pose was wired
  // and the figure still stood still. Ask for it while the pose needs it, and
  // hand the memory back when it does not.
  const needsStateSheet = heroPose === 'air';
  useEffect(() => {
    if (!needsStateSheet) return;
    const id = selectedChar.id;
    void assets.ensureHeroStateAtlas(id);
    return () => assets.releaseHeroStateAtlas(id);
  }, [assets, needsStateSheet, selectedChar.id]);
  const rootRef = useRef<HTMLElement>(null);
  const heroCanvasRef = useRef<HTMLCanvasElement>(null);
  const updateStackRef = useRef<HTMLDivElement>(null);
  const updateStackRafRef = useRef(0);
  const previewActionRef = useRef<{ slot: PreviewSkillSlot; startedAt: number; duration: number } | null>(null);
  const heroSwipeRef = useRef<{ x: number; y: number } | null>(null);
  const rosterRef = useRef<HTMLDivElement>(null);
  const [rosterOverflow, setRosterOverflow] = useState({ left: false, right: false, active: false });
  const [activeSlot, setActiveSlot] = useState<SlotKey>('ult');
  const [casting, setCasting] = useState<number>(0);
  const [showHeroUpdates, setShowHeroUpdates] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [updateCardIndex, setUpdateCardIndex] = useState(0);
  const [storyView, setStoryView] = useState<'map' | 'grid'>('map');
  const [selectingStage, setSelectingStage] = useState(startSelectingStage ?? false);
  const stageSelectConsumedRef = useRef(false);
  useEffect(() => {
    if (startSelectingStage && !stageSelectConsumedRef.current) {
      stageSelectConsumedRef.current = true;
      onStartSelectingStageConsumed?.();
    }
  }, [startSelectingStage, onStartSelectingStageConsumed]);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // ── The gauntlet rail is themed by the boss, not the hunter ───────────────
  // Every other surface on this screen belongs to the hero. The one exception is
  // Boss Rush with its rail open: at that point the boss you would enter on is
  // the subject, so its accent and its own arena art take the screen over and
  // `--accent` (CTA gradient, scrim, panel chrome) follows it.
  // The hunter's figure keeps that column in every mode but one: the open
  // gauntlet, where `BossRushSelection` puts the entry boss there instead.
  const figureOwner = menuFigureOwner({ mode: save.mode, selectingStage });
  // Survival's ladder and Boss Rush's rail load the run themselves: their pill is
  // the start control, so the menu's CTA (and the Enter shortcut) stands down.
  const panelOwnsEntry = menuPanelOwnsEntry({ mode: save.mode, selectingStage });
  const { accent: screenAccent, bossTheme: bossEntry } = menuScreenAccent({
    mode: save.mode,
    selectingStage,
    entryBoss: selectedChapter,
    heroAccent: selectedChar.color,
  });
  // Prefetch as soon as Boss Rush is the chosen mode — not when the rail opens —
  // so the first "Choose Gauntlet" is already crossfading real art.
  const entryBackdropFile = save.mode === 'bossRush'
    ? bossRushEntryTheme(selectedChapter).backdropFile
    : null;
  const entryBackdropReady = useBackdropReady(entryBackdropFile);
  // Two layers at most: the boss you just left stays mounted for the crossfade,
  // and older arenas are dropped so six 2688px decodes never sit in memory.
  const [bossBackdrops, setBossBackdrops] = useState<string[]>([]);
  useEffect(() => {
    if (!entryBackdropFile) {
      setBossBackdrops([]);
      return;
    }
    setBossBackdrops((previous) => (
      previous[previous.length - 1] === entryBackdropFile
        ? previous
        : [...previous, entryBackdropFile].slice(-2)
    ));
  }, [entryBackdropFile]);
  // Mounted on this render even before the effect above has run, otherwise the
  // first frame of the rail would have no active backdrop at all.
  const bossLayers = entryBackdropFile && !bossBackdrops.includes(entryBackdropFile)
    ? [...bossBackdrops, entryBackdropFile]
    : bossBackdrops;
  const previousBossFile = bossLayers.length > 1 ? bossLayers[0] : null;
  // Hold the previous arena only while switching between bosses. On first
  // entry there is no previous arena: activate the entry layer immediately
  // (its image pops in under the fade as it decodes) instead of leaving the
  // hunter's own backdrop active for the decode window.
  const bossBackdrop = bossEntry
    ? (entryBackdropReady || !previousBossFile ? entryBackdropFile : previousBossFile)
    : null;
  const heroBackdropId = bossBackdrop ? null : selectedChar.id;

  // Each mode reads `selectedChapter` as its own unit (chapter / wave / lord), so
  // switching modes returns to the dossier and resets the entry to the top rather
  // than carrying a chapter number into a wave slot.
  useEffect(() => {
    setSelectingStage(false);
    onSelectChapter(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [save.mode]);

  // Clamp selectedChapter cleanly when switching difficulty tiers
  useEffect(() => {
    if (isChapterUnlocked(save.chapterStars, save.difficulty, selectedChapter)) return;
    let highest = 1;
    for (let ch = 1; ch <= STORY_CHAPTERS; ch += 1) {
      if (isChapterUnlocked(save.chapterStars, save.difficulty, ch)) highest = ch;
    }
    if (highest !== selectedChapter) onSelectChapter(highest);
  }, [onSelectChapter, save.chapterStars, save.difficulty, selectedChapter]);

  const handleSelectHunter = (id: CharacterId) => {
    const idx = HUNTER_ORDER.indexOf(id);
    audio.click('soft', 0.1 + Math.max(0, idx) * 0.14);
    onSelectChar(id);
    if (id === 'yuki' || id === 'ren' || id === 'zeko' || id === 'lumi' || id === 'theo' || id === 'vexa' || id === 'hana' || id === 'jorux' || id === 'asta' || id === 'gwyn') audio.playVoice('select', 0, id);
    // Pressing any hero portrait reveals the hero dossier again
    setSelectingStage(false);
  };

  // Desktop chevrons for the Hero Updates horizontal stack: scroll by one
  // card, and keep updateCardIndex (hence chevron disabled states) in sync
  // with touch/trackpad scrolling via onScroll.
  const handleUpdateStackScroll = () => {
    // rAF-throttle: scroll events fire far faster than frames during a swipe
    // fling, and the body reads offsetWidth (layout) — running it per event
    // re-rendered the whole menu mid-swipe and made swiping feel heavy.
    if (updateStackRafRef.current) return;
    updateStackRafRef.current = requestAnimationFrame(() => {
      updateStackRafRef.current = 0;
      const el = updateStackRef.current;
      if (!el) return;
      const first = el.firstElementChild as HTMLElement | null;
      const step = first ? first.offsetWidth + 8 : el.clientWidth;
      const total = selectedHeroUpdate?.changes.length ?? 1;
      const idx = Math.max(0, Math.min(total - 1, Math.round(el.scrollLeft / step)));
      if (idx !== updateCardIndex) setUpdateCardIndex(idx);
    });
  };

  const scrollUpdateStack = (dir: number) => {
    const el = updateStackRef.current;
    if (!el) return;
    const first = el.firstElementChild as HTMLElement | null;
    const step = first ? first.offsetWidth + 8 : el.clientWidth;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({ left: dir * step, behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  // Story, Survival and Boss Rush each open their own selector before a run
  // starts; Lantern and Dojo are single-entry and start straight away.
  const hasSelector = save.mode === 'story' || save.mode === 'survival' || save.mode === 'bossRush';
  const handlePrimaryCta = () => {
    if (hasSelector && !selectingStage) {
      audio.click('toggle', 0.65);
      setSelectingStage(true);
      return;
    }
    // The panel is already loading this run — its pill is the start control.
    if (panelOwnsEntry) return;
    // `selectedChapter` doubles as the entry point: a chapter in story, a wave
    // in Survival (the arena ladder), a boss index in Boss Rush.
    onStart(hasSelector ? selectedChapter : 1);
  };

  // Track fullscreen state cleanly
  useEffect(() => {
    const syncFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', syncFs);
    syncFs();
    return () => document.removeEventListener('fullscreenchange', syncFs);
  }, []);

  // Hero-update showcase: the first time a patched hero is selected, show
  // its change callout for this viewing session and mark it seen (the
  // roster ribbon clears; the callout stays via local state until the
  // selected hero changes).
  const [updateCalloutId, setUpdateCalloutId] = useState<string | null>(null);
  const seenHeroUpdatesRef = useRef(save.seenHeroUpdates);
  seenHeroUpdatesRef.current = save.seenHeroUpdates;
  useEffect(() => {
    const id = selectedChar.id;
    if (HERO_UPDATES[id] && !seenHeroUpdatesRef.current.includes(id)) {
      setUpdateCalloutId(id);
      onMarkHeroUpdateSeen(id);
    }
    // No else-clear: the Hero Updates panel can re-open a seen hero's
    // callout manually, and it must survive this effect. Stale ids simply
    // fail the render-time match against the selected hero.
  }, [selectedChar.id, onMarkHeroUpdateSeen]);

  // Fresh hero = fresh stack position for the Hero Updates card.
  useEffect(() => {
    setUpdateCardIndex(0);
  }, [selectedChar.id]);

  // Ren/Zeko/Lumi/Theo/Vexa/Hana/Jorux/Asta/Gwyn idle bark: linger on their select screen and they start
  // grumbling (first at 12s, then every 45s; reset whenever the hero changes).
  useEffect(() => {
    const id = selectedChar.id;
    if (id !== 'ren' && id !== 'zeko' && id !== 'lumi' && id !== 'theo' && id !== 'vexa' && id !== 'hana' && id !== 'jorux' && id !== 'asta' && id !== 'gwyn') return;
    const first = window.setTimeout(() => audio.playVoice('idle', 0, id), 12000);
    const repeat = window.setInterval(() => audio.playVoice('idle', 0, id), 45000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(repeat);
    };
  }, [audio, selectedChar.id]);

  // Reset highlighted skill, cancel any active preview cast, and prioritize
  // this hunter's real VFX sheets so clicking skills plays them instantly.
  useEffect(() => {
    setActiveSlot('ult');
    previewActionRef.current = null;
    setCasting(0);
    assets.prioritizeHeroVfx(selectedChar.id);
  }, [assets, selectedChar.id]);

  const isMapView = selectingStage && save.mode === 'story' && storyView === 'map';
  const showHeroFigure = figureOwner === 'hunter' && !isMapView;

  // Show compact left/right chevrons only when the roster rail actually overflows.
  useEffect(() => {
    const el = rosterRef.current;
    if (!el || isMapView) return;
    const sync = () => {
      const overflow = el.scrollWidth > el.clientWidth + 2;
      setRosterOverflow({
        active: overflow,
        left: overflow && el.scrollLeft > 2,
        right: overflow && el.scrollLeft + el.clientWidth < el.scrollWidth - 2,
      });
    };
    sync();
    el.addEventListener('scroll', sync, { passive: true });
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sync) : null;
    ro?.observe(el);
    window.addEventListener('resize', sync);
    return () => {
      el.removeEventListener('scroll', sync);
      ro?.disconnect();
      window.removeEventListener('resize', sync);
    };
  }, [isMapView]);

  const scrollRoster = (dir: -1 | 1) => {
    rosterRef.current?.scrollBy({ left: dir * 240, behavior: 'smooth' });
  };

  // Animate large spotlight hunter figure + live skill VFX preview on click
  useEffect(() => {
    if (!showHeroFigure) return;
    const canvas = heroCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let frame = 0;
    // Mobile/tablet Android: the full-body dossier figure is one large atlas
    // draw per frame; cap it at 30fps there (desktop unchanged). Skill
    // previews still play — elapsed is derived from the rAF timestamp, so
    // the cast timing is identical, only sampled at 30Hz.
    const isMobileTouch = isCoarseTouchDevice();
    const frameIntervalMs = isMobileTouch ? 1000 / 30 : 1000 / 240;
    let frameDueAt = 0;
    const draw = (ts: number) => {
      const gate = frameGate(frameDueAt, ts, frameIntervalMs);
      frameDueAt = gate.dueAt;
      if (!gate.draw || document.hidden) {
        frame = requestAnimationFrame(draw);
        return;
      }
      const activePetId = resolveActivePetId(selectedChar.id, save.pets, selectedChar.petId as PetId | undefined);
      const current = previewActionRef.current;
      if (current) {
        const elapsed = (ts - current.startedAt) / 1000;
        if (elapsed >= current.duration) {
          previewActionRef.current = null;
          drawCharacterPreview(ctx, selectedChar.id, assets, ts, 'full', undefined, heroPose, activePetId);
        } else {
          drawCharacterPreview(ctx, selectedChar.id, assets, ts, 'full', {
            slot: current.slot,
            elapsed: Math.max(0, elapsed),
            duration: current.duration,
          }, 'spotlight', activePetId);
        }
      } else {
        drawCharacterPreview(ctx, selectedChar.id, assets, ts, 'full', undefined, heroPose, activePetId);
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
    // `showHeroFigure` is in the deps because closing the gauntlet OR leaving
    // the Story World Map remounts the canvas: without it the loop would still
    // be running against the old, detached node and the hunter would vanish.
  }, [assets, selectedChar.id, selectedChar.petId, save.pets, heroPose, showHeroFigure]);

  const triggerSkillPreview = (slot: SlotKey) => {
    setActiveSlot(slot);
    audio.skillPreview(slot, selectedChar.id);
    const duration = slot === 'ult' ? 1.15 : slot === 'basic' ? 0.62 : 0.85;
    previewActionRef.current = {
      slot,
      startedAt: performance.now(),
      duration,
    };
    setCasting((n) => n + 1);
  };

  // Keyboard shortcuts: ArrowLeft/ArrowRight cycle hunters, Enter starts hunt, Escape closes controls popover
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (event.key === 'Escape') {
        if (showHeroUpdates) {
          setShowHeroUpdates(false);
        } else if (selectingStage) {
          setSelectingStage(false);
        } else {
          onBackHome();
        }
        return;
      }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        const idx = HUNTER_ORDER.indexOf(selectedChar.id);
        const dir = event.key === 'ArrowRight' ? 1 : -1;
        const nextIdx = (idx + dir + HUNTER_ORDER.length) % HUNTER_ORDER.length;
        handleSelectHunter(HUNTER_ORDER[nextIdx]);
      } else if (event.key === 'Enter' && target?.tagName !== 'BUTTON') {
        event.preventDefault();
        handlePrimaryCta();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const onInAppBack = (event: Event) => {
      if (showHeroUpdates) {
        event.preventDefault();
        setShowHeroUpdates(false);
      } else if (selectingStage) {
        event.preventDefault();
        setSelectingStage(false);
      }
    };
    window.addEventListener(IN_APP_BACK_EVENT, onInAppBack);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener(IN_APP_BACK_EVENT, onInAppBack);
    };
  }, [onBackHome, onSelectChar, onStart, selectedChar.id, selectedChapter, save.mode, selectingStage, showHeroUpdates]);

  // Zero-rerender pointer parallax driving CSS custom properties --px / --py
  const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    const el = rootRef.current;
    if (!el || event.pointerType === 'touch') return;
    const nx = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = (event.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    el.style.setProperty('--px', nx.toFixed(3));
    el.style.setProperty('--py', ny.toFixed(3));
  };

  const handlePointerLeave = () => {
    const el = rootRef.current;
    if (!el) return;
    el.style.setProperty('--px', '0');
    el.style.setProperty('--py', '0');
  };

  const handleFullscreen = () => {
    void toggleDocumentFullscreen().then(setIsFullscreen);
  };

  const skillItems = useMemo<SkillPreviewItem[]>(() => {
    const kb = save.keybindings;
    const ids = HERO_SKILL_IDS[selectedChar.id];
    const items: SkillPreviewItem[] = [
      {
        slot: 'basic',
        keyLabel: formatKeyLabel(kb.slash),
        name: BASIC_ATTACK_NAMES[selectedChar.id],
        badge: 'Basic',
        description: BASIC_ATTACK_DESCRIPTIONS[selectedChar.id],
        detail: `Chain attack · ${selectedChar.damage} base power · ${selectedChar.range} reach.`,
      },
    ];
    ids.forEach((skillId: SkillId, idx) => {
      const def = SKILL_DEFINITIONS[skillId];
      const boundKey = formatKeyLabel(idx === 0 ? kb.skill1 : idx === 1 ? kb.skill2 : kb.skill3);
      items.push({
        slot: (`skill${idx + 1}` as SlotKey),
        keyLabel: boundKey,
        name: def.name,
        badge: `${def.cooldown}s CD`,
        description: def.description,
        detail: def.damage > 0
          ? `${def.damage} base power · ${def.castDuration.toFixed(1)}s cast · press ${boundKey}.`
          : `Utility / defensive art · ${def.castDuration.toFixed(1)}s cast · press ${boundKey}.`,
      });
    });
    items.push({
      slot: 'ult',
      keyLabel: formatKeyLabel(kb.ultimate),
      name: selectedChar.ultimate.replace(' (Shadow Burst)', ''),
      badge: 'Ultimate',
      description: selectedChar.skillDescription,
      detail: `Requires full Shadow Art · press ${formatKeyLabel(kb.ultimate)}.`,
    });
    return items;
  }, [selectedChar, save.keybindings]);

  const activeSkill = skillItems.find((item) => item.slot === activeSlot) ?? skillItems[skillItems.length - 1];

  const heroAlloc = heroAllocationFor(save.heroAllocations, selectedChar.id);
  const heroLvl = Math.max(1, Math.min(HERO_LEVEL_CAP, Math.floor(save.heroLevels?.[selectedChar.id] ?? 1)));
  const levelBonuses = heroLevelBonuses(heroLvl);
  const equipBonuses = computeEquipBonuses(selectedChar.id, save.equipment);
  const skillBonuses = computeSkillTreeBonuses(selectedChar.id, save.skillTrees);
  // Spirit Points: allocation is reached from the hero figure's action button,
  // which carries the unspent-count badge.
  const unspentStatPts = Math.max(0, earnedStatPointsFor(save.chapterStars) - totalAllocatedPoints(heroAlloc));

  const hpPct = statBonusPct('hp', heroAlloc.hp) + equipBonuses.hpPct + skillBonuses.hpPct;
  const atkPct = statBonusPct('attack', heroAlloc.attack) + equipBonuses.atkPct + skillBonuses.atkPct;
  const spdPct = statBonusPct('speed', heroAlloc.speed) + equipBonuses.speedPct + skillBonuses.speedPct;
  const critBonus = statBonusPct('crit', heroAlloc.crit) + equipBonuses.critChance + skillBonuses.critChance;
  const engBonus = statBonusPct('energy', heroAlloc.energy) + equipBonuses.energyPct + skillBonuses.energyGainPct;

  const hpVal = Math.round((selectedChar.hp + levelBonuses.hpBonus) * (1 + hpPct));
  const atkVal = Math.round(selectedChar.damage * levelBonuses.atkMult * (1 + atkPct));
  const spdVal = Math.round(selectedChar.speed * (1 + spdPct));

  const statRows = [
    { label: 'HP', value: String(hpVal), pct: Math.min(100, Math.round((hpVal / 155) * 100)), boosted: hpPct > 0 || levelBonuses.hpBonus > 0 },
    { label: 'ATK', value: String(atkVal), pct: Math.min(100, Math.round((atkVal / 28) * 100)), boosted: atkPct > 0 || levelBonuses.atkMult > 1 },
    { label: 'SPD', value: String(spdVal), pct: Math.min(100, Math.round((spdVal / 305) * 100)), boosted: spdPct > 0 },
    { label: 'CRIT', value: `${Math.round(critBonus * 100)}%`, pct: Math.min(100, Math.round((critBonus / 0.08) * 100)), boosted: critBonus > 0 },
    { label: 'ENG', value: `+${Math.round(engBonus * 100)}%`, pct: Math.min(100, Math.round((engBonus / 0.12) * 100)), boosted: engBonus > 0 },
  ];

  const bestLabel = save.mode === 'survival'
    ? (save.survivalBestWave > 0 || save.survivalBestScore > 0
      ? `W${save.survivalBestWave} · ${save.survivalBestScore.toLocaleString()}`
      : 'No runs yet')
    : save.mode === 'bossRush'
      ? (save.bossRushBestTime && save.bossRushBestTime > 0
        ? `Best · ${save.bossRushBestTime}s`
        : '7 bosses')
      : save.mode === 'lanternDefense'
        ? (save.lanternBestWave && save.lanternBestWave > 0
          ? `Best · Wave ${save.lanternBestWave}`
          : 'Guard the Shrine')
        : save.mode === 'training'
          ? 'Sandbox · ∞ HP'
            : (save.best ? `Best · ${save.best.toLocaleString()}` : 'No runs yet');

  const handleHeroTouchStart = (event: React.TouchEvent<HTMLElement>) => {
    if (selectingStage || event.touches.length !== 1) return;
    const t = event.touches[0];
    // Reserve the left 84px strictly for in-app swipe-back navigation
    if (t.clientX <= 84) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('.spotlight-rail-scroll, .stage-selector-map, .spotlight-update-card, input, button')) return;
    heroSwipeRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleHeroTouchEnd = (event: React.TouchEvent<HTMLElement>) => {
    const start = heroSwipeRef.current;
    heroSwipeRef.current = null;
    if (!start || event.changedTouches.length !== 1) return;
    const t = event.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    const idx = HUNTER_ORDER.indexOf(selectedChar.id);
    const dir = dx < 0 ? 1 : -1; // swipe left = next hunter, swipe right = previous hunter
    const nextIdx = (idx + dir + HUNTER_ORDER.length) % HUNTER_ORDER.length;
    handleSelectHunter(HUNTER_ORDER[nextIdx]);
  };

  // Header "More" popover (coarse pointers): Arena / Missions / Fullscreen /
  // Sound live here on touch screens so the dossier + map header stays calm.
  // The same buttons render in the header clusters on fine pointers; both
  // copies share handlers, notification state and mute/fullscreen state.
  useEffect(() => {
    if (!moreOpen) return undefined;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('.spotlight-more-pop, .spotlight-more-btn')) return;
      setMoreOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMoreOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [moreOpen]);
  useEffect(() => {
    if (isMapView) setMoreOpen(false);
  }, [isMapView]);

  const renderArenaButton = (inMenu: boolean) => (
    <button
      type="button"
      className={`spotlight-util-btn spotlight-nav-pill is-arena notif-host-btn${inMenu ? ' spotlight-more-item' : ''}`}
      data-sfx="toggle"
      aria-label={`Arena${notifications?.arena.ariaSuffix ?? ''}`}
      onClick={() => {
        setMoreOpen(false);
        setShowHeroUpdates(false);
        onOpenArena?.();
      }}
    >
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M14.5 4.5l5 5-9.5 9.5H5v-5l9.5-9.5z" />
        <path d="M5 4.5l4.5 4.5M14.5 14.5L19 19" />
      </svg>
      <span>Arena</span>
      <NotificationBadge state={notifications?.arena} />
    </button>
  );

  const renderMissionsButton = (inMenu: boolean) => (
    <button
      type="button"
      className={`spotlight-util-btn spotlight-nav-pill is-missions notif-host-btn${inMenu ? ' spotlight-more-item' : ''}`}
      data-sfx="toggle"
      aria-label={`Missions${notifications?.missions.ariaSuffix ?? ` (${unclaimedMissionsCount} ready to claim)`}`}
      title="Missions & Medals"
      onClick={() => {
        setMoreOpen(false);
        setShowHeroUpdates(false);
        onOpenMissions?.();
      }}
    >
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 11l3 3L22 4" />
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </svg>
      <span>Missions</span>
      <NotificationBadge state={notifications?.missions ?? (unclaimedMissionsCount > 0 ? { kind: 'count', count: unclaimedMissionsCount, ariaSuffix: '' } : undefined)} />
    </button>
  );

  const renderFullscreenButton = (inMenu: boolean) => (
    <button
      type="button"
      className={`spotlight-util-btn spotlight-sys-btn is-fullscreen${inMenu ? ' spotlight-more-item' : ''}`}
      data-sfx="toggle"
      aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
      title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
      onClick={() => { handleFullscreen(); if (inMenu) setMoreOpen(false); }}
    >
      {isFullscreen ? (
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
        </svg>
      )}
      {inMenu && <span>{isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}</span>}
    </button>
  );

  const renderSoundButton = (inMenu: boolean) => (
    <button
      id={inMenu ? undefined : 'muteBtn'}
      type="button"
      className={`spotlight-util-btn spotlight-sys-btn is-sound${muted ? ' is-muted' : ''}${inMenu ? ' spotlight-more-item' : ''}`}
      data-sfx="custom"
      aria-label="Toggle sound"
      title={muted ? 'Unmute sound' : 'Mute sound'}
      onClick={() => { onToggleMute(); if (inMenu) setMoreOpen(false); }}
    >
      {muted ? (
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <line x1="23" y1="9" x2="17" y2="15" />
          <line x1="17" y1="9" x2="23" y2="15" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14" />
        </svg>
      )}
      {inMenu && <span>{muted ? 'Sound off' : 'Sound on'}</span>}
    </button>
  );

  return (
    <section
      ref={rootRef}
      className={`screen spotlight-screen spotlight-fullscreen${selectingStage ? ' is-selecting-stage' : ''}${isMapView ? ' is-map-view' : ''}`}
      id="menuScreen"
      style={{ '--accent': screenAccent, '--px': 0, '--py': 0 } as CSSProperties}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onTouchStart={handleHeroTouchStart}
      onTouchEnd={handleHeroTouchEnd}
    >
      {/* Crossfading parallax atmospheric stage backdrops */}
      <div className="spotlight-backdrop-layer" aria-hidden="true">
        {HUNTER_ORDER.map((id) => (
          <div
            key={id}
            className={`spotlight-backdrop${heroBackdropId === id ? ' active' : ''}`}
            style={{ backgroundImage: `url("${assetUrl(HUNTER_BACKDROPS[id])}")` }}
          />
        ))}
        {bossLayers.map((file) => (
          <div
            key={file}
            className={`spotlight-backdrop is-boss${bossBackdrop === file ? ' active' : ''}`}
            style={{ backgroundImage: `url("${assetUrl(file)}")` }}
          />
        ))}
      </div>
      <div className="spotlight-scrim" aria-hidden="true" />
      <AmbientParticles color={screenAccent} />
      <div
        key={`flash-${bossEntry ? `boss-${bossEntry.bossIndex}` : selectedChar.id}`}
        className="spotlight-flash"
        aria-hidden="true"
      />

      {/* Integrated full-screen top bar */}
      <header className="spotlight-top">
        <div className="spotlight-top-left">
          {!isMapView ? (
          <button
            type="button"
            className="spotlight-brand spotlight-brand-btn spotlight-home-combo"
            data-sfx="custom"
            aria-label="Back to home title screen"
            title="Home"
            onClick={onBackHome}
          >
            <span className="spotlight-home-arrow" aria-hidden="true">←</span>
            <span className="brand-mark" aria-hidden="true"><img className="brand-mark-img" src={`${import.meta.env.BASE_URL}icon.svg`} alt="" draggable={false} /></span>
            <span className="spotlight-brand-text">
              <span className="brand-name">SHADOW BREATH</span>
              <span className="brand-sub">
                DEMON HUNTER <span className="spotlight-mode-sep" aria-hidden="true">·</span> <span className="spotlight-mode-tag">{activeModeLabel}</span>
              </span>
            </span>
          </button>
          ) : (
            <div className="wmap-topbar-left">
              <button
                type="button"
                className="wmap-btn"
                data-sfx="toggle"
                onClick={() => setSelectingStage(false)}
              >
                ← Hunter
              </button>
              <div className="wmap-diff-pills" role="group" aria-label="Difficulty">
                {DIFFICULTY_ORDER.map((diff) => {
                  const unlocked = isDifficultyUnlocked(save.chapterStars, diff);
                  return (
                    <button
                      key={diff}
                      type="button"
                      disabled={!unlocked}
                      data-sfx="toggle"
                      className={`wmap-diff-btn${save.difficulty === diff ? ' is-active' : ''}`}
                      onClick={() => onSelectDifficulty(diff)}
                      title={unlocked ? DIFFICULTY_CONFIG[diff].label : `Locked ${DIFFICULTY_CONFIG[diff].label}`}
                    >
                      {DIFFICULTY_CONFIG[diff].label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="spotlight-top-meta">
          {isMapView && (
            <span
              className="wmap-progress-pill"
              aria-label={`Total stars on ${DIFFICULTY_CONFIG[save.difficulty].label}: ${totalStarsFor(save.chapterStars, save.difficulty)} of ${STORY_CHAPTERS * 3}`}
              title={`Stars earned on ${DIFFICULTY_CONFIG[save.difficulty].label}`}
            >
              ★ {totalStarsFor(save.chapterStars, save.difficulty)}/{STORY_CHAPTERS * 3}
            </span>
          )}

          {/* Cluster A: Unified currency rail */}
          <div className="spotlight-currency-rail" role="group" aria-label="Currencies">
            <button
              type="button"
              className="spotlight-currency-item is-coin"
              data-sfx="toggle"
              aria-label={`${(save.coins ?? 0).toLocaleString()} Coins — open Shop`}
              title={`Coins (${bestLabel})`}
              onClick={() => {
                setShowHeroUpdates(false);
                onOpenShop?.();
              }}
            >
              <CurrencyIcon kind="coin" size={16} className="spotlight-coin-icon" />
              <span>{(save.coins ?? 0).toLocaleString()}</span>
            </button>
            <button
              type="button"
              className="spotlight-currency-item is-essence"
              data-sfx="toggle"
              aria-label={`${(save.missions?.essence ?? 0).toLocaleString()} Demon Essence`}
              title="Demon Essence"
              onClick={() => {
                setShowHeroUpdates(false);
                if (onOpenMissions) onOpenMissions();
                else onOpenShop?.();
              }}
            >
              <CurrencyIcon kind="essence" size={16} className="spotlight-coin-icon" />
              <span>{(save.missions?.essence ?? 0).toLocaleString()}</span>
            </button>
            {!isMapView && (
              <button
                type="button"
                className="spotlight-currency-item is-marks"
                data-sfx="toggle"
                aria-label={`${(save.arena?.marks ?? 0).toLocaleString()} Arena Marks`}
                title="Arena Marks"
                onClick={() => {
                  setShowHeroUpdates(false);
                  if (onOpenArena) onOpenArena();
                  else onOpenShop?.();
                }}
              >
                <CurrencyIcon kind="marks" size={16} className="spotlight-coin-icon" />
                <span>{(save.arena?.marks ?? 0).toLocaleString()}</span>
              </button>
            )}
          </div>

          {/* Cluster B: Camp feature buttons */}
          <div className="spotlight-action-group">
            {!isMapView && onOpenShop && (
              <button
                type="button"
                className="spotlight-util-btn spotlight-nav-pill is-shop"
                data-sfx="toggle"
                onClick={() => {
                  setShowHeroUpdates(false);
                  onOpenShop();
                }}
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                  <path d="M3 6h18M16 10a4 4 0 0 1-8 0" />
                </svg>
                <span>Shop</span>
              </button>
            )}
            {!isMapView && onOpenArena && renderArenaButton(false)}
            {onOpenMissions && renderMissionsButton(false)}
            <button
              type="button"
              className="spotlight-util-btn spotlight-more-btn"
              data-sfx="toggle"
              aria-label="More options"
              aria-haspopup="menu"
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen((v) => !v)}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
                <circle cx="5" cy="12" r="1.9" />
                <circle cx="12" cy="12" r="1.9" />
                <circle cx="19" cy="12" r="1.9" />
              </svg>
            </button>
            {moreOpen && (
              <div className="spotlight-more-pop" role="menu" aria-label="More options">
                {!isMapView && onOpenArena && renderArenaButton(true)}
                {onOpenMissions && renderMissionsButton(true)}
                {renderFullscreenButton(true)}
                {renderSoundButton(true)}
              </div>
            )}
          </div>

          {/* Cluster C: Quiet system icon buttons */}
          <div className="spotlight-system-group">
            <button
              type="button"
              className="spotlight-util-btn spotlight-sys-btn"
              data-sfx="toggle"
              aria-label="Settings"
              title="Settings"
              onClick={() => {
                setShowHeroUpdates(false);
                onOpenSettings('audio');
              }}
            >
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.25.4-1.51 1Z" />
              </svg>
            </button>
            {renderFullscreenButton(false)}
            {renderSoundButton(false)}
          </div>
        </div>
      </header>

      {/* Main Spotlight Stage */}
      <div className="spotlight-stage">
        {selectingStage && save.mode === 'survival' ? (
          <SurvivalSelectorPanel
            difficulty={save.difficulty}
            selectedWave={selectedChapter}
            bestWave={save.survivalBestWave}
            assets={assets}
            onSelectWave={onSelectChapter}
            onStartWave={(wave) => onStart(wave)}
            onBackToHunter={() => setSelectingStage(false)}
          />
        ) : selectingStage && save.mode === 'bossRush' ? (
          // Two grid children inside: the rail keeps its column, the boss takes
          // the half the hunter's figure would have used.
          <BossRushSelection
            difficulty={save.difficulty}
            selectedBoss={selectedChapter}
            bestTime={save.bossRushBestTime}
            assets={assets}
            onSelectBoss={onSelectChapter}
            onStartBoss={(boss) => onStart(boss)}
            onBackToHunter={() => setSelectingStage(false)}
          />
        ) : selectingStage && save.mode === 'story' ? (
          storyView === 'map' ? (
            <WorldMapPanel
              difficulty={save.difficulty}
              chapterStars={save.chapterStars}
              episodeStars={save.episodeStars}
              selectedChapter={selectedChapter}
              assets={assets}
              audio={audio}
              activeHero={save.char}
              storySupportChar={save.storySupportChar && save.storySupportChar !== save.char ? save.storySupportChar : null}
              onSelectStorySupport={onSelectStorySupport}
              heroLevels={save.heroLevels}
              journey={mapJourney}
              onJourneyConsumed={onMapJourneyConsumed}
              onOpenMissions={onOpenMissions}
              unclaimedMissionsCount={unclaimedMissionsCount}
              missions={save.missions}
              onClaimMission={onClaimMission}
              onSelectDifficulty={onSelectDifficulty}
              onSelectChapter={onSelectChapter}
              onStartChapter={(ch, part) => onStart(ch, part)}
              onEnterAbyss={onEnterAbyss}
              abyssBestTime={save.abyssBestTime}
              onBackToHunter={() => setSelectingStage(false)}
              onSwitchToGrid={() => setStoryView('grid')}
            />
          ) : (
            <div className="wmap-grid-wrap">
              <div className="wmap-grid-switch-row">
                <button
                  type="button"
                  className="wmap-btn"
                  data-sfx="toggle"
                  onClick={() => setStoryView('map')}
                >
                  🗺 World Map
                </button>
              </div>
              <StageSelectorPanel
                difficulty={save.difficulty}
                chapterStars={save.chapterStars}
                selectedChapter={selectedChapter}
                assets={assets}
                onSelectDifficulty={onSelectDifficulty}
                onSelectChapter={onSelectChapter}
                onStartChapter={(ch) => onStart(ch)}
                onEnterAbyss={onEnterAbyss}
                abyssBestTime={save.abyssBestTime}
                onBackToHunter={() => setSelectingStage(false)}
              />
            </div>
          )
        ) : (
        <div className="spotlight-dossier" key={`dossier-${selectedChar.id}`}>
          <div className="spotlight-kicker">{HUNTER_KICKERS[selectedChar.id]}</div>
          {(() => {
            const eqTitle = resolveEquippedTitle(save);
            const eqMedal = resolveEquippedMedal(save);
            if (!eqTitle && !eqMedal) return null;
            return (
              <div style={{ marginTop: 4, marginBottom: 2 }}>
                <PlayerTitleBadge
                  medalPath={eqMedal?.path}
                  titleLabel={eqTitle?.label}
                  accent={eqTitle?.accent}
                />
              </div>
            );
          })()}
          <div className="spotlight-title-group">
            <h1 className="spotlight-name">{selectedChar.name}</h1>
            <span className="spotlight-class">{selectedChar.className} · Age {selectedChar.age}</span>
          </div>
          {updateCalloutId === selectedChar.id && HERO_UPDATES[selectedChar.id] && (
            <div className="spotlight-update-callout" role="note" aria-label={`${selectedChar.name} updated`}>
              <span className="spotlight-update-tag">{HERO_UPDATES[selectedChar.id]!.tag}</span>
              <ul className="spotlight-update-list">
                {HERO_UPDATES[selectedChar.id]!.changes.map((change) => (
                  <li key={change}>{change}</li>
                ))}
              </ul>
            </div>
          )}
          <p className="spotlight-desc">{selectedChar.description}</p>

          <div className="spotlight-stats" aria-label="Hunter stats">
            {statRows.map((stat) => (
              <div className={`spotlight-stat${stat.boosted ? ' is-boosted' : ''}`} key={stat.label}>
                <span className="spotlight-stat-label">{stat.label}</span>
                <span className="spotlight-stat-track">
                  <span className="spotlight-stat-fill" style={{ width: `${stat.pct}%` }} />
                </span>
                <span className="spotlight-stat-val">{stat.value}</span>
              </div>
            ))}
          </div>

          <div className="spotlight-skills">
            <div className="spotlight-skill-row" role="tablist" aria-label="Hunter skills">
              {skillItems.map((item, idx) => (
                <button
                  key={item.slot}
                  type="button"
                  role="tab"
                  data-sfx="custom"
                  aria-selected={activeSlot === item.slot}
                  className={`spotlight-skill-chip${item.slot === 'ult' ? ' is-ult' : ''}${activeSlot === item.slot ? ' active' : ''}`}
                  onMouseEnter={() => {
                    setActiveSlot(item.slot);
                    audio.hover(0.15 + idx * 0.08);
                  }}
                  onFocus={() => setActiveSlot(item.slot)}
                  onClick={() => triggerSkillPreview(item.slot)}
                >
                  <img
                    src={assetUrl(`skills/${selectedChar.id}-${item.slot}.webp`)}
                    alt={item.name}
                    loading="eager"
                  />
                  <span className="spotlight-skill-key">{item.keyLabel}</span>
                </button>
              ))}
            </div>
            <div className="spotlight-skill-detail">
              <span className="spotlight-skill-badge">{activeSkill.badge}</span>
              <strong>{activeSkill.name}</strong>
              <p className="spotlight-skill-desc">{activeSkill.description}</p>
              <span className="spotlight-skill-meta">
                {activeSkill.detail}
                <span className="spotlight-skill-hint"> · Click icon to cast</span>
              </span>
            </div>
          </div>
        </div>
        )}

        {showHeroFigure && (
        <div className="spotlight-figure" key={`fig-${selectedChar.id}`}>
          {casting > 0 && <div key={`cast-${casting}`} className="spotlight-cast-pulse" aria-hidden="true" />}
          <div className="spotlight-aura" aria-hidden="true" />
          <div className="spotlight-pedestal" aria-hidden="true" />
          <div className="spotlight-canvas-wrap">
            <canvas
              className="spotlight-canvas"
              ref={heroCanvasRef}
              width={512}
              height={512}
              aria-label={`${selectedChar.name} animated preview`}
            />
            {(() => {
              const lvl = Math.max(1, Math.min(HERO_LEVEL_CAP, Math.floor(save.heroLevels?.[selectedChar.id] ?? 1)));
              const xp = lvl >= HERO_LEVEL_CAP ? 0 : Math.max(0, Math.floor(save.heroXp?.[selectedChar.id] ?? 0));
              const nextXp = heroXpForNextLevel(lvl);
              const pct = lvl >= HERO_LEVEL_CAP ? 100 : Math.min(100, Math.round((xp / Math.max(1, nextXp)) * 100));
              const isAltBoosted = lvl < maxRosterHeroLevel(save.heroLevels);
              return (
                <span
                  className="spotlight-level-chip"
                  aria-label={`${selectedChar.name} level ${lvl}${lvl >= HERO_LEVEL_CAP ? ' max' : ''}${isAltBoosted ? ', alt +100% XP active' : ''}`}
                  title={lvl >= HERO_LEVEL_CAP ? 'Max Hero Level reached' : `${xp.toLocaleString()} / ${nextXp.toLocaleString()} XP${isAltBoosted ? ' · ALT +100% XP' : ''}`}
                  style={{ display: 'inline-flex', flexDirection: 'column', gap: 3, alignItems: 'flex-start' }}
                >
                  <span>
                    LV {lvl}{lvl >= HERO_LEVEL_CAP ? ' MAX' : ''}
                    {isAltBoosted && (
                      <small style={{ marginLeft: 5, fontSize: '0.62em', color: '#7dd3fc', letterSpacing: '0.04em' }}>+100% XP</small>
                    )}
                  </span>
                  <span style={{ display: 'block', width: '100%', minWidth: 54, height: 3, background: 'rgba(255,255,255,0.16)', borderRadius: 99, overflow: 'hidden' }}>
                    <span style={{ display: 'block', width: `${pct}%`, height: '100%', background: lvl >= HERO_LEVEL_CAP ? '#f6d58a' : 'linear-gradient(90deg, #38bdf8, #34d399)', borderRadius: 99 }} />
                  </span>
                </span>
              );
            })()}
            {(Object.keys(HERO_UPDATES).length > 0 || onOpenArmory || onOpenPets || onOpenSkillTree || onOpenStats) && (
              <div className="spotlight-figure-actions">
                {Object.keys(HERO_UPDATES).length > 0 && (
                  <button
                    type="button"
                    className="spotlight-update-icon-btn spotlight-figure-action-btn"
                    data-sfx="toggle"
                    aria-expanded={showHeroUpdates}
                    aria-label={`Hero updates${selectedHeroUpdateUnseen ? `, new update for ${selectedChar.name}` : ''}`}
                    title="Hero updates"
                    onClick={() => {
                      if (!showHeroUpdates) setUpdateCardIndex(0);
                      setShowHeroUpdates((v) => !v);
                    }}
                  >
                    <span aria-hidden="true">✦</span>
                    {selectedHeroUpdateUnseen && <span className="spotlight-update-icon-dot" aria-hidden="true" />}
                  </button>
                )}
                {onOpenSkillTree && (
                  <button
                    type="button"
                    className="spotlight-update-icon-btn spotlight-figure-action-btn notif-host-btn"
                    data-sfx="toggle"
                    aria-haspopup="dialog"
                    aria-label={`Skills${notifications?.skills.ariaSuffix ?? ''}`}
                    title="Skill Tree"
                    onClick={() => {
                      setShowHeroUpdates(false);
                      onOpenSkillTree();
                    }}
                  >
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                      <path d="M12 7.5V12m0 0-4.5 4.5M12 12l4.5 4.5" />
                      <circle cx="12" cy="5" r="2.3" fill="currentColor" stroke="none" />
                      <circle cx="7.5" cy="18.5" r="2.3" fill="currentColor" stroke="none" />
                      <circle cx="16.5" cy="18.5" r="2.3" fill="currentColor" stroke="none" />
                    </svg>
                    <NotificationBadge state={notifications?.skills} />
                  </button>
                )}
                {onOpenStats && (
                  <button
                    type="button"
                    className="spotlight-update-icon-btn spotlight-figure-action-btn notif-host-btn"
                    data-sfx="toggle"
                    aria-haspopup="dialog"
                    aria-label={`Stats upgrade${notifications?.stats.ariaSuffix ?? (unspentStatPts > 0 ? ` (${unspentStatPts} unspent Spirit Points)` : '')}`}
                    title="Allocate Spirit Points"
                    onClick={() => {
                      setShowHeroUpdates(false);
                      onOpenStats();
                    }}
                  >
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                      <path d="M4 7h8M16 7h4M4 12h3M11 12h9M4 17h10M18 17h2" />
                      <circle cx="14" cy="7" r="2" />
                      <circle cx="9" cy="12" r="2" />
                      <circle cx="16" cy="17" r="2" />
                    </svg>
                    <NotificationBadge state={notifications?.stats ?? (unspentStatPts > 0 ? { kind: 'count', count: unspentStatPts, ariaSuffix: '' } : undefined)} />
                  </button>
                )}
                {onOpenArmory && (
                  <button
                    type="button"
                    className="spotlight-update-icon-btn spotlight-figure-action-btn notif-host-btn"
                    data-sfx="toggle"
                    aria-haspopup="dialog"
                    aria-label={`Armory${notifications?.armory.ariaSuffix ?? ''}`}
                    title="Armory"
                    onClick={() => {
                      setShowHeroUpdates(false);
                      onOpenArmory();
                    }}
                  >
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                      <path d="M12 3l7 2.6V11c0 4.6-3 7.8-7 10-4-2.2-7-5.4-7-10V5.6L12 3Z" />
                      <path d="M12 7.2v5.8" />
                      <path d="M9.8 10h4.4" />
                      <path d="M10.5 16.5h3" />
                    </svg>
                    <NotificationBadge state={notifications?.armory} />
                  </button>
                )}
                {onOpenPets && (
                  <button
                    type="button"
                    className="spotlight-update-icon-btn spotlight-figure-action-btn notif-host-btn"
                    data-sfx="toggle"
                    aria-haspopup="dialog"
                    aria-label={`Pet Sanctuary${notifications?.pets.ariaSuffix ?? ''}`}
                    title="Pet Sanctuary"
                    onClick={() => {
                      setShowHeroUpdates(false);
                      onOpenPets();
                    }}
                  >
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true" focusable="false">
                      <path d="M12 12.9c3 0 5.7 2.2 5.7 4.7 0 1.7-1.3 2.8-3 2.8-1 0-1.7-.3-2.7-.3s-1.7.3-2.7.3c-1.7 0-3-1.1-3-2.8 0-2.5 2.7-4.7 5.7-4.7Z" />
                      <ellipse cx="5.1" cy="10.4" rx="1.65" ry="2.25" transform="rotate(-18 5.1 10.4)" />
                      <ellipse cx="8.3" cy="6.6" rx="1.7" ry="2.35" transform="rotate(-7 8.3 6.6)" />
                      <ellipse cx="12" cy="5.5" rx="1.75" ry="2.4" />
                      <ellipse cx="15.7" cy="6.6" rx="1.7" ry="2.35" transform="rotate(7 15.7 6.6)" />
                      <ellipse cx="18.9" cy="10.4" rx="1.65" ry="2.25" transform="rotate(18 18.9 10.4)" />
                    </svg>
                    <NotificationBadge state={notifications?.pets} />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Hero Updates card — borderless, under the hero's feet, scoped to
              the selected hero. Changes sit in a horizontal snap stack: one
              card + a peek of the next, sideways-scrollable. Tapping a card
              closes this and re-shows the dossier callout. */}
          {showHeroUpdates && (
            <div className="spotlight-update-card" role="region" aria-label={`${selectedChar.name} updates`}>
              <div className="spotlight-update-card-head">
                <strong>{selectedChar.name} Updates</strong>
                {selectedHeroUpdate && <span className="spotlight-update-tag">{selectedHeroUpdate.tag}</span>}
                <button
                  type="button"
                  className="spotlight-update-card-close"
                  data-sfx="toggle"
                  aria-label="Close hero updates"
                  title="Close"
                  onClick={() => setShowHeroUpdates(false)}
                >
                  <span aria-hidden="true">✕</span>
                </button>
              </div>
              {selectedHeroUpdate ? (
                <div className="spotlight-update-stack-wrap">
                  {selectedHeroUpdate.changes.length > 1 && (
                    <button
                      type="button"
                      className="spotlight-update-chevron is-prev"
                      data-sfx="toggle"
                      aria-label="Previous update"
                      disabled={updateCardIndex <= 0}
                      onClick={() => scrollUpdateStack(-1)}
                    >
                      <span aria-hidden="true">‹</span>
                    </button>
                  )}
                  <div
                    className="spotlight-update-stack"
                    ref={updateStackRef}
                    onScroll={handleUpdateStackScroll}
                    aria-label={`${selectedChar.name} update changes`}
                  >
                  {selectedHeroUpdate.changes.map((change, idx) => (
                    <button
                      key={change}
                      type="button"
                      className="spotlight-update-change-card"
                      data-sfx="custom"
                      onClick={() => {
                        audio.uiCue('dismiss');
                        setShowHeroUpdates(false);
                        setUpdateCalloutId(selectedChar.id);
                      }}
                    >
                      <span className="spotlight-update-change-index" aria-hidden="true">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="spotlight-update-change-text">{change}</span>
                    </button>
                  ))}
                  </div>
                  {selectedHeroUpdate.changes.length > 1 && (
                    <button
                      type="button"
                      className="spotlight-update-chevron is-next"
                      data-sfx="toggle"
                      aria-label="Next update"
                      disabled={updateCardIndex >= selectedHeroUpdate.changes.length - 1}
                      onClick={() => scrollUpdateStack(1)}
                    >
                      <span aria-hidden="true">›</span>
                    </button>
                  )}
                </div>
              ) : (
                <p className="spotlight-updates-empty">
                  No updates for {selectedChar.name} yet — changes to this hero will appear here.
                </p>
              )}
            </div>
          )}
        </div>
        )}
      </div>

      {/* Bottom docked 8-portrait selector + primary CTA (hidden during full-screen World Map) */}
      {!(selectingStage && save.mode === 'story' && storyView === 'map') && (
      <div className="spotlight-dock">
        <div className={`spotlight-roster-wrap${rosterOverflow.active ? ' is-overflowing' : ''}`}>
          {rosterOverflow.active && (
            <button
              type="button"
              className="spotlight-roster-chevron is-left"
              data-sfx="toggle"
              aria-label="Scroll hunters left"
              disabled={!rosterOverflow.left}
              onClick={() => scrollRoster(-1)}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
          )}
          <div
            ref={rosterRef}
            className="spotlight-roster"
            id="roster"
            role="group"
            aria-label="Choose your hunter"
            // The dock is still the hunter's: keep its ribbons on the hero accent
            // even while the screen above has been handed to a boss.
            style={{ '--accent': selectedChar.color } as CSSProperties}
          >
            {HUNTER_ORDER.map((id, idx) => (
              <PortraitSlot
                key={id}
                character={CHARACTERS[id]}
                selected={selectedChar.id === id}
                isUpdated={Boolean(HERO_UPDATES[id]) && !save.seenHeroUpdates.includes(id)}
                assets={assets}
                onHover={() => audio.hover(0.1 + idx * 0.14)}
                onSelect={handleSelectHunter}
              />
            ))}
          </div>
          {rosterOverflow.active && (
            <button
              type="button"
              className="spotlight-roster-chevron is-right"
              data-sfx="toggle"
              aria-label="Scroll hunters right"
              disabled={!rosterOverflow.right}
              onClick={() => scrollRoster(1)}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          )}
        </div>

        {/* Survival's ladder carries its own CTA and its own loading meter, so the
            menu's button would be a second start control on the same screen. */}
        <div className={`spotlight-cta-wrap${panelOwnsEntry ? ' is-hidden' : ''}`}>
          <button className="spotlight-cta cta-pulse" type="button" id="startBtn" data-sfx="custom" onClick={handlePrimaryCta}>
            {save.mode === 'story'
              ? selectingStage
                ? `Start Chapter ${selectedChapter} →`
                : 'Select Chapter →'
              : save.mode === 'bossRush'
                ? selectingStage
                  ? `Begin at Boss ${BOSS_ROMAN[clampBossIndex(selectedChapter) - 1]} →`
                  : 'Choose Gauntlet →'
                : save.mode === 'lanternDefense'
                  ? 'Defend the Lantern →'
                  : save.mode === 'training'
                    ? 'Enter Dojo →'
                      : selectingStage
                        ? `Enter at Wave ${pad2(selectedChapter)} →`
                        : 'Choose Arena →'}
          </button>
          <span className="spotlight-cta-sub">
            {save.mode === 'story'
              ? selectingStage
                ? 'Click portrait to view hunter · Esc back · Enter start'
                : 'Six chapters · eight hunters · ← → cycle · Enter next'
              : save.mode === 'bossRush'
                ? selectingStage
                  ? 'Click a boss to choose the entry · Esc back · Enter start'
                  : '6 lords, then the sovereign · +45% HP healed between fights'
                : save.mode === 'lanternDefense'
                  ? 'Guard the center Spirit Lantern from both wings'
                  : save.mode === 'training'
                    ? 'Infinite HP · Spawn enemies & bosses · Test combos'
                      : 'Endless waves · eight hunters · ← → cycle · Enter start'}
          </span>
        </div>
      </div>
      )}
    </section>
  );
}
