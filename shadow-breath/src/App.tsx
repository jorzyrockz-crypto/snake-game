import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AudioManager, type UiCue } from './audio';
import { DungeonMusicEngine, sceneForMode, type MusicScene } from './dungeonMusic';
import type { AudioSettings } from './game/audioSettings';
import { menuAmbientParticlesMode, type GraphicsSettings } from './game/graphicsSettings';
import { assetUrl } from './game/assets';
import { DownloadIndicator } from './components/DownloadIndicator';
import { LandscapeGate } from './components/LandscapeGate';
import { SettingsButton } from './components/SettingsButton';
import type { SettingsTab } from './components/SettingsOverlay';
import { TitleBackdropParticles } from './components/TitleBackdropParticles';
import type { LoadFileEntry } from './components/LoadFileList';
import { TitleScreen } from './components/TitleScreen';
import { AssetLibrary, type DownloadProgress } from './game/assets';
import { AudioBootChecker, audioBootKey } from './game/audioBootCheck';
import { bootGateOpen, bootProgressPct } from './game/bootGate';
import type { TouchButtonSlotId, TouchClusterId, TouchLayoutConfig, TouchOverlayMode } from './game/controls';
import {
  TOUCH_PROFILE_MAX,
  cloneTouchLayout,
  createTouchLayoutProfileId,
  nextTouchLayoutProfileName,
  resolveTouchLayoutProfile,
} from './game/controls';
import { chapterClearOpensAbyss, isDifficultyUnlocked, recordChapterStars, type DifficultyId } from './game/difficulty';
import { earnedStatPointsFor, heroAllocationFor, type HeroStatAllocation } from './game/statUpgrades';
import {
  ENDGAME_MODE_XP_LOSS,
  ENDGAME_MODE_XP_WIN,
  HERO_LEVEL_CAP,
  applyAltCatchUpXp,
  grantHeroXp,
  maxRosterHeroLevel,
} from './game/heroLevel';
import { episodeStageId, type EpisodePart } from './game/episodes';
import { STORY_CHAPTERS } from './game/config';
import { drawGearLot, splitCompanionResources } from './game/allyAi';
import type { MapJourneyEvent } from './game/mapJourney';
import {
  claimAllReadyMissions,
  claimMissionById,
  evaluateRunForMissions,
  getLevelMissionSnapshot,
  rerollDailyMissions,
  unclaimedMissionsCount,
} from './game/missions';
import { MissionsOverlay } from './components/MissionsOverlay';
import { PetSanctuaryOverlay } from './components/PetSanctuaryOverlay';
import { ArmoryOverlay } from './components/ArmoryOverlay';
import { ArenaOverlay } from './components/ArenaOverlay';
import { SkillTreeOverlay } from './components/SkillTreeOverlay';
import { ShopOverlay } from './components/ShopOverlay';
import {
  ESSENCE_POUCH_AMOUNT,
  ESSENCE_POUCH_COIN_PRICE,
  ESSENCE_SELL_AMOUNT,
  ESSENCE_SELL_COIN_GAIN,
  GEAR_CRATE_COIN_PRICE,
  GEAR_CRATE_WEEKLY_CAP,
  GRAND_ESSENCE_POUCH_AMOUNT,
  GRAND_ESSENCE_POUCH_COIN_PRICE,
  HERO_TONIC_COIN_PRICE,
  HERO_TONIC_WEEKLY_CAP,
  HERO_TONIC_XP,
  KEYSTONE_SEAL_COIN_PRICE,
  KEYSTONE_SEAL_ESSENCE_PRICE,
  KEYSTONE_SEAL_ESSENCE_WEEKLY_CAP,
  KEYSTONE_SEAL_WEEKLY_CAP,
  PET_FRAGMENT_BUNDLE_AMOUNT,
  PET_FRAGMENT_BUNDLE_COIN_PRICE,
  PET_FRAGMENT_BUNDLE_WEEKLY_CAP,
  computeRunCoinsEarned,
  emptyShopSave,
  marketRerollCost,
  rollGearCrateTemplate,
} from './game/shop';
import { ToastHost, type AppToast } from './components/ToastHost';
import { computeMenuNotifications } from './game/notifications';
import {
  canUnlockNode,
  computeSkillTreeBonuses,
  emptyHeroSkillTreeSave,
  emptySkillTreeSave,
  getHeroSkillTree,
  nextNodeCost,
  spentOnHeroTree,
} from './game/skillTree';
import {
  ARENA_TIERS,
  computeArenaMatchDelta,
  emptyArenaSave,
  type ArenaRivalProfile,
  type ArenaRuleset,
} from './game/arena';
import {
  HERO_MISSION_FRAGMENTS,
  PET_CONFIGS,
  PET_IDS,
  emptyPetSave,
  equipPetExclusive,
  grantPetFragments,
  isPetUnlocked,
  petRankFor,
  petUpgradeCost,
  resolveActivePetId,
  signaturePetForHero,
  summonPet,
  rollStagePetFragments,
  targetFragmentPetForHero,
  type PetId,
} from './game/pets';
import {
  activeSpecialIds,
  computeEquipBonuses,
  emptyEquipSave,
  equipEssenceBonusPct,
  equipSalvageValue,
  equipUpgradeCost,
  getEquipTemplate,
  rollStageDrop,
  type EquipTemplate,
} from './game/equipment';
import { CHARACTERS } from './game/config';
import { isRecordEligible } from './game/recordEligibility';
import type { CharacterId, GameMode, RunLogEntry, RunResult, SaveData } from './game/types';
import type { Keybindings } from './game/keybindings';
import { IN_APP_BACK_EVENT, TouchSafeguardHost } from './components/TouchSafeguardHost';
import { RUN_LOG_LIMIT, SAVE_VERSION, loadSave, persistSave, resetSave } from './save';

/**
 * Screen-level code splitting: the title (first paint) loads eagerly; the
 * menu, battle and settings chunks arrive on demand. On mobile this keeps
 * ~0.5 MB of simulation/renderer/battle code out of the first-load bundle —
 * the service worker caches each hashed chunk after its first fetch, so
 * repeat launches are unaffected. `React.lazy` factories use the named
 * exports of the screen modules.
 */
const MainMenu = lazy(() =>
  import('./components/MainMenu').then((m) => ({ default: m.MainMenu })),
);
const BattleScreen = lazy(() =>
  import('./components/BattleScreen').then((m) => ({ default: m.BattleScreen })),
);
const SettingsOverlay = lazy(() =>
  import('./components/SettingsOverlay').then((m) => ({ default: m.SettingsOverlay })),
);
const TouchControls = lazy(() =>
  import('./components/TouchControls').then((m) => ({ default: m.TouchControls })),
);
const TouchLayoutEditorBar = lazy(() =>
  import('./components/TouchLayoutEditorBar').then((m) => ({ default: m.TouchLayoutEditorBar })),
);
const StatsAllocationOverlay = lazy(() =>
  import('./components/StatsAllocationOverlay').then((m) => ({ default: m.StatsAllocationOverlay })),
);

/** Minimal dark placeholder while a lazy screen chunk loads (served from the
 *  service-worker cache after first visit, so this is normally sub-frame). */
function ScreenLoadingFallback() {
  // Same face as the boot loading screen (heroes splash + lockup) so a slow
  // lazy chunk between screens reads as intentional UI, not a bare placeholder.
  const splashUrl = assetUrl('splash-heroes.webp');
  return (
    <div className="loading-screen splash-screen" role="status" aria-busy="true" aria-label="Loading Shadow Breath">
      <div className="splash-art-blur" aria-hidden="true" style={{ backgroundImage: `url(${splashUrl})` }} />
      <div className="splash-art" aria-hidden="true" style={{ backgroundImage: `url(${splashUrl})` }} />
      <div className="splash-lockup" aria-hidden="true">
        <h1>SHADOW<br /><em>BREATH</em></h1>
        <div className="splash-lockup-sub">DEMON HUNTER</div>
        <p className="splash-lockup-tag">When darkness rises, the blade remembers.<br />Choose your path. Defy the night.</p>
      </div>
      <div className="loading-inner splash-inner">
        <div className="loading-bottom splash-bottom">
          <div className="splash-status-row">
            <div className="loading-status splash-status">Loading…</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [save, setSave] = useState<SaveData>(loadSave);
  const saveRef = useRef(save);
  const [screen, setScreen] = useState<'title' | 'menu' | 'battle' | 'credits'>('title');
  // One-shot title entry intent: ENDLESS SURVIVAL lands on the menu with
  // the arena/stage selector already open. MainMenu consumes + clears it
  // on mount, so later entries (e.g. returning from battle) are unaffected.
  const [menuStageSelectIntent, setMenuStageSelectIntent] = useState(false);
  const [pendingMapJourney, setPendingMapJourney] = useState<MapJourneyEvent | null>(null);

  // Pinch-zoom is locked only during battle (touch-action already guards the
  // canvas); menu/results screens allow browser zoom for accessibility.
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
    if (!meta) return;
    meta.content = screen === 'battle'
      ? 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover'
      : 'width=device-width, initial-scale=1.0, viewport-fit=cover';
  }, [screen]);
  const [assetNotice, setAssetNotice] = useState('');
  const [allArtReady, setAllArtReady] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [bossMusic, setBossMusic] = useState<{ active: boolean; phase: 1 | 2 }>({ active: false, phase: 1 });
  const [previewMusicScene, setPreviewMusicScene] = useState<MusicScene | null>(null);
  const [selectedChapter, setSelectedChapter] = useState<number>(1);
  const [selectedEpisodePart, setSelectedEpisodePart] = useState<EpisodePart>(3);
  const [editingTouchLayout, setEditingTouchLayout] = useState(false);
  const [battleEditingTouchLayout, setBattleEditingTouchLayout] = useState(false);
  // One settings dialog for the whole app: every screen opens this same overlay
  // from the shared gear, so options are never buried behind a screen you left.
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [petsOpen, setPetsOpen] = useState(false);
  const [armoryOpen, setArmoryOpen] = useState(false);
  const [skillTreeOpen, setSkillTreeOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [appToasts, setAppToasts] = useState<AppToast[]>([]);
  const toastIdRef = useRef(1);
  const pushToast = useCallback((message: string, tone: AppToast['tone'] = 'default') => {
    const id = toastIdRef.current++;
    setAppToasts((prev) => {
      if (prev.some((t) => t.message === message)) return prev;
      return [...prev.slice(-1), { id, message, tone }];
    });
    const ms = tone === 'gold' ? 4200 : 2800;
    window.setTimeout(() => {
      setAppToasts((prev) => prev.filter((t) => t.id !== id));
    }, ms);
  }, []);
  const menuNotifications = useMemo(() => computeMenuNotifications(save), [save]);
  const [arenaOpen, setArenaOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).has('duel');
  });
  const [initialDuelCode] = useState(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('duel') ?? '';
  });
  const [activeArenaRival, setActiveArenaRival] = useState<ArenaRivalProfile | null>(null);
  const [activeArenaRanked, setActiveArenaRanked] = useState(true);
  const [lastDrops, setLastDrops] = useState<EquipTemplate[]>([]);
  const [lastRunRewards, setLastRunRewards] = useState<{
    coins: number;
    essence: number;
    petFragments?: Array<{ petId: string; name: string; amount: number }>;
  } | null>(null);
  const [lastCompanionLoot, setLastCompanionLoot] = useState<{
    char: CharacterId;
    xp: number;
    coins: number;
    essence: number;
    wonGear: Array<{ name: string; winner: CharacterId }>;
  } | null>(null);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('audio');
  const settingsGearRef = useRef<HTMLButtonElement>(null);
  const [selectedTouchCluster, setSelectedTouchCluster] = useState<TouchClusterId>('combat');
  const [selectedTouchButton, setSelectedTouchButton] = useState<TouchButtonSlotId | null>(null);
  const [touchEditorCollapsed, setTouchEditorCollapsed] = useState(false);
  const touchEditorCollapsedBeforeDrag = useRef(false);
  const assetsRef = useRef<AssetLibrary | null>(null);
  const audioBootRef = useRef<AudioBootChecker | null>(null);
  const audioRef = useRef<AudioManager | null>(null);
  const musicRef = useRef<DungeonMusicEngine | null>(null);
  const chapterStarsRef = useRef(save.chapterStars);
  chapterStarsRef.current = save.chapterStars;
  if (!assetsRef.current) assetsRef.current = new AssetLibrary();
  if (!audioBootRef.current) audioBootRef.current = new AudioBootChecker();
  if (!audioRef.current) audioRef.current = new AudioManager(save.audio);
  if (!musicRef.current) musicRef.current = new DungeonMusicEngine(save.audio);
  // Boss/Lord/Phase cues duck the BGM through the audio manager's hook.
  audioRef.current.onBgmDuck = (targetGain, holdSec, recoverSec) =>
    musicRef.current?.duck(targetGain, holdSec, recoverSec);
  const assets = assetsRef.current;
  const audioBoot = audioBootRef.current;
  const audio = audioRef.current;
  const music = musicRef.current;
  // Boot checklist for the title loading panel: every boot file is listed from
  // the first frame (queued → reading → loaded / failed) and the bar is the
  // parade of that same list, so the two can never disagree.
  const bootEntriesRef = useRef<Map<string, LoadFileEntry>>(new Map());
  const [bootFiles, setBootFiles] = useState<LoadFileEntry[]>([]);
  const [bootSettled, setBootSettled] = useState(0);
  const [bootRetrying, setBootRetrying] = useState(false);
  const [bootFailureCount, setBootFailureCount] = useState(0);
  const [bootShown, setBootShown] = useState(0);
  const bootShownRef = useRef(0);
  const bootLoadedRef = useRef(false);
  const bootAudioLoadedRef = useRef(false);
  const bootLiftedRef = useRef(false);
  const bootFirstWaveRef = useRef(false);
  // Timestamp when the boot readout first reached 100% (completion-hold start).
  const bootCompleteAtRef = useRef(0);
  // Background battle-art download is tracked on the loading panel too:
  // Home lifts only once it settles (or the safety ceiling forces the lift
  // and the Home download pill takes over tracking from there).
  const [bgArtProgress, setBgArtProgress] = useState<DownloadProgress>({ active: false, done: 0, total: 0, firstWaveDone: false });
  const bgArtActiveRef = useRef(false);
  const bootSafetyForcedRef = useRef(false);
  // Checklist total = image boot files + shipped audio files. The audio half
  // is only known once the manifest resolves, so it lives in state (render)
  // mirrored to a ref (the boot watchdog reads it without re-running).
  const imageBootTotal = new Set(assets.getBootKeys()).size;
  const [bootTotal, setBootTotal] = useState(imageBootTotal);
  const bootTotalRef = useRef(imageBootTotal);
  const updateBootFile = useCallback((key: string, label: string, status: LoadFileEntry['status']) => {
    bootEntriesRef.current.set(key, { key, label, status });
    const entries = [...bootEntriesRef.current.values()];
    setBootFiles(entries);
    let settled = 0;
    let failed = 0;
    entries.forEach((entry) => {
      if (entry.status === 'done' || entry.status === 'failed') settled += 1;
      if (entry.status === 'failed') failed += 1;
    });
    setBootSettled(settled);
    setBootFailureCount(failed);
  }, []);

  useEffect(() => {
    let active = true;
    const startedAt = performance.now();
    assets.setProgressHandler((loaded, total) => {
      if (active && total > 0) setLoadProgress(Math.round((loaded / total) * 100));
    });
    let safetyUnlock = 0;
    let watchdog = 0;
    const liftBoot = () => {
      if (!active || bootLiftedRef.current) return;
      bootLiftedRef.current = true;
      window.clearInterval(watchdog);
      window.clearTimeout(safetyUnlock);
      setAllArtReady(true);
      void assets.startBackgroundPreload();
    };
    const startBoot = async () => {
      // Resolve the shipped-audio list first so the checklist total is stable
      // before the bar moves (the checker falls back to the runtime registries
      // when the manifest is unreadable). Only then seed every row — image boot
      // files and audio files alike — so the player sees the whole job from the
      // first frame instead of a line that fills in from nothing.
      const audioFiles = await audioBoot.listFiles();
      if (!active) return;
      const seeded = new Map<string, LoadFileEntry>();
      for (const key of assets.getBootKeys()) {
        seeded.set(key, { key, label: assets.fileForKey(key), status: 'queued' });
      }
      for (const file of audioFiles) {
        const key = audioBootKey(file);
        seeded.set(key, { key, label: file, status: 'queued' });
      }
      bootEntriesRef.current = seeded;
      bootTotalRef.current = seeded.size;
      setBootTotal(seeded.size);
      setBootFiles([...seeded.values()]);
      setBootSettled(0);
      setBootFailureCount(0);
      assets.setBootFileHandler((key, file, status) => {
        if (active) updateBootFile(key, file, status);
      });
      const onAudioFile = (key: string, file: string, status: 'loading' | 'done' | 'failed') => {
        if (active) updateBootFile(key, file, status);
      };

      // Hard boot safety ceiling (15s) so slow mobile Wi-Fi can never lock out Home forever.
      // It no longer jumps straight to Home: it snaps the readout to 100% and
      // lets the watchdog lift after the same completion hold as the normal path.
      safetyUnlock = window.setTimeout(() => {
        if (!active || bootLiftedRef.current) return;
        bootSafetyForcedRef.current = true; // lift via watchdog even if files are still downloading
        bootLoadedRef.current = true;
        bootAudioLoadedRef.current = true;
        bootShownRef.current = bootTotalRef.current;
        setBootShown(bootTotalRef.current);
        setLoadProgress(100);
        if (!bootCompleteAtRef.current) bootCompleteAtRef.current = performance.now();
      }, 15_000);
      // Lift once the boot tier (art + audio) is in, its checklist has been shown
      // filling to 100 %, and the first preload wave has settled — see
      // `bootGate.ts`. Waves 2+ keep streaming behind the menu; the pill tracks
      // them from there.
      watchdog = window.setInterval(() => {
        if (!active) return;
        const ready = bootGateOpen({
          filesLoaded: bootLoadedRef.current && bootAudioLoadedRef.current,
          shown: bootShownRef.current,
          total: bootTotalRef.current,
          firstWaveDone: bootFirstWaveRef.current,
          forced: bootSafetyForcedRef.current,
        });
        if (!ready) return;
        const now = performance.now();
        if (!bootCompleteAtRef.current) {
          bootCompleteAtRef.current = now;
        } else if (now - bootCompleteAtRef.current >= 450 && now - startedAt >= 650) {
          liftBoot();
        }
      }, 80);

      void assets.loadBootAssets().then(async () => {
        if (!active) return;
        bootLoadedRef.current = true;
        // Boot files are in: start the background battle-art waves now (they
        // used to start at lift) so the loading panel can track them too.
        void assets.startBackgroundPreload();
        // Anything that failed gets two more passes while the player is still on
        // the title — that is what lets a cold cache actually finish at 100 %
        // instead of reporting a failure the player can only live with.
        for (let round = 0; round < 2 && active; round += 1) {
          if (assets.getBootFailures().length === 0) break;
          await new Promise<void>((resolve) => window.setTimeout(resolve, 600));
          if (!active) return;
          setBootRetrying(true);
          await assets.retryBootFailures();
          if (!active) return;
          setBootRetrying(false);
        }
        if (!active) return;
        if (assets.getBootFailures().length > 0) {
          setAssetNotice(`${assets.getBootFailures().length} file(s) could not load — retry from the checklist.`);
        } else if (assets.errors.length) {
          setAssetNotice('Some art could not load. The fallback renderer is active.');
        }
      });

      // Audio rides the same checklist: every shipped music/SFX/voice file is
      // verified into the service-worker cache before Home lifts, with the
      // same two automatic retry passes as the art.
      void audioBoot.checkAll(onAudioFile).then(async () => {
        if (!active) return;
        bootAudioLoadedRef.current = true;
        for (let round = 0; round < 2 && active; round += 1) {
          if (audioBoot.getFailures().length === 0) break;
          await new Promise<void>((resolve) => window.setTimeout(resolve, 600));
          if (!active) return;
          setBootRetrying(true);
          await audioBoot.retryFailures(onAudioFile);
          if (!active) return;
          setBootRetrying(false);
        }
        if (!active) return;
        const audioFailures = audioBoot.getFailures().length;
        if (audioFailures > 0) {
          setAssetNotice(`${audioFailures} audio file(s) could not load — retry from the checklist.`);
        }
      });
    };
    void startBoot();
    return () => {
      active = false;
      window.clearInterval(watchdog);
      window.clearTimeout(safetyUnlock);
      assets.setBootFileHandler(undefined);
    };
  }, [assets, audioBoot, updateBootFile]);

  useEffect(() => assets.onDownloadProgress((progress) => {
    bgArtActiveRef.current = progress.active;
    bootFirstWaveRef.current = progress.firstWaveDone;
    setBgArtProgress(progress);
  }), [assets]);

  /** Manual retry, straight off the checklist (art + audio failures alike). */
  const retryBootFiles = useCallback(async () => {
    setBootRetrying(true);
    try {
      const [imagePending, audioPending] = await Promise.all([
        assets.retryBootFailures(),
        audioBoot.retryFailures((key, file, status) => updateBootFile(key, file, status)),
      ]);
      const pending = imagePending.length + audioPending.length;
      setAssetNotice(pending > 0 ? `${pending} file(s) still missing.` : '');
    } finally {
      setBootRetrying(false);
    }
  }, [assets, audioBoot, updateBootFile]);

  // Reveal the checklist one entry at a time at a readable pace; the panel's
  // progress bar is driven by this count, so name and bar stay in sync.
  useEffect(() => {
    if (bootShown >= bootSettled) return;
    // Pace adapts to checklist size so the whole parade stays ~1.6s max.
    const delay = bootTotal > 0 ? Math.max(6, Math.min(110, Math.round(1600 / bootTotal))) : 110;
    const timer = window.setTimeout(() => {
      bootShownRef.current += 1;
      setBootShown(bootShownRef.current);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [bootSettled, bootShown, bootTotal]);

  useEffect(() => {
    audio.applySettings(save.audio);
    music.applySettings(save.audio);
  }, [audio, music, save.audio]);

  const bootActiveEntry = [...bootFiles].reverse().find((file) => file.status === 'loading');
  const bootLoadingLabel = bootTotal > 0 && bootShown >= bootTotal && !bootFailureCount
    ? (bootFirstWaveRef.current ? 'Entering the shrine…' : 'Loading battle art…')
    : bootRetrying
      ? `Retrying ${bootFailureCount} failed file${bootFailureCount === 1 ? '' : 's'}…`
      : bootActiveEntry
        ? `Reading ${bootActiveEntry.label}…`
        : null;
  const bootDisplayProgress = bootProgressPct(bootShown, bootTotal, loadProgress);

  const handleBossMusicChange = useCallback((active: boolean, phase: 1 | 2) => {
    setBossMusic((current) => (current.active === active && current.phase === phase ? current : { active, phase }));
  }, []);

  // Procedural cinematic BGM loops:
  //   - 'menu'       → brooding hunter-reactive dungeon hall (title, credits & hero select)
  //   - 'story'      → sweeping heroic campaign march
  //   - 'survival'   → relentless dark gauntlet pulse
  //   - 'boss'       → thundering Demon Lord showdown (Phase 1)
  //   - 'bossPhase2' → cataclysmic enraged Phase 2 fury
  useEffect(() => {
    if (previewMusicScene && screen === 'title') {
      music.setScene(previewMusicScene, save.char);
      return;
    }
    if ((screen === 'title' || screen === 'credits' || screen === 'menu') && allArtReady) {
      music.setScene('menu', save.char);
    } else if (screen === 'battle') {
      if (bossMusic.active) {
        music.setScene(bossMusic.phase === 2 ? 'bossPhase2' : 'boss', save.char);
      } else {
        music.setScene(sceneForMode(save.mode), save.char);
      }
    } else {
      music.stop();
    }
  }, [music, screen, allArtReady, save.char, save.mode, bossMusic.active, bossMusic.phase, previewMusicScene]);

  const prevScreenRef = useRef(screen);
  const [transitionSeq, setTransitionSeq] = useState(0);
  useEffect(() => {
    if (prevScreenRef.current !== screen) {
      prevScreenRef.current = screen;
      setTransitionSeq((n) => n + 1);
      audio.playScreenTransition();
    }
  }, [audio, screen]);

  useEffect(() => {
    if (screen !== 'title' && previewMusicScene) setPreviewMusicScene(null);
  }, [screen, previewMusicScene]);

  useEffect(() => {
    return () => music.dispose();
  }, [music]);

  // Explicit AudioContext unlock on the first user gesture. Mobile browsers
  // start AudioContext suspended and require a user gesture to resume; without
  // this, SFX/music silently fail until the user happens to trigger audio.
  const autoFullscreenAttemptedRef = useRef(false);
  const autoFullscreenRef = useRef(save.autoFullscreen !== false);
  autoFullscreenRef.current = save.autoFullscreen !== false;
  useEffect(() => {
    // Persistent (not once-only): browsers can suspend/interrupt the
    // context mid-session (tab switch, call, screen lock) — every later
    // gesture re-asserts the unlock instead of staying silent until reload.
    const onGesture = () => {
      audioRef.current?.unlockAudio();
      // Browsers require a user gesture to enter fullscreen; run once on launch when enabled.
      if (!autoFullscreenAttemptedRef.current && autoFullscreenRef.current) {
        autoFullscreenAttemptedRef.current = true;
        const doc = document as Document & { webkitFullscreenElement?: Element };
        const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };
        if (!doc.fullscreenElement && !doc.webkitFullscreenElement) {
          try {
            if (typeof el.requestFullscreen === 'function') void el.requestFullscreen().catch(() => undefined);
            else if (typeof el.webkitRequestFullscreen === 'function') void el.webkitRequestFullscreen();
          } catch {
            // Fullscreen unavailable or blocked by browser policy.
          }
        }
      }
    };
    window.addEventListener('pointerdown', onGesture, { capture: true });
    window.addEventListener('touchstart', onGesture, { capture: true });
    window.addEventListener('keydown', onGesture, { capture: true });
    return () => {
      window.removeEventListener('pointerdown', onGesture, true);
      window.removeEventListener('touchstart', onGesture, true);
      window.removeEventListener('keydown', onGesture, true);
    };
  }, []);

  // Global delegated dynamic mouse click SFX across every screen & dialog.
  // Buttons carrying data-sfx="custom" or data-sfx="none" handle their own audio.
  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      const control = target.closest('button, [role="tab"], [role="button"], a');
      if (!control) return;
      if (control.hasAttribute('disabled') || control.getAttribute('aria-disabled') === 'true') return;
      const sfxAttr = control.getAttribute('data-sfx');
      if (sfxAttr === 'custom' || sfxAttr === 'none') return;
      const panHint = window.innerWidth > 0 ? event.clientX / window.innerWidth : 0.5;
      const variant = sfxAttr === 'toggle' || sfxAttr === 'danger' || sfxAttr === 'cta' ? sfxAttr : 'soft';
      audio.click(variant, panHint);
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    return () => window.removeEventListener('pointerdown', onPointerDown, true);
  }, [audio]);

  /** Tactile cues for controls the delegated click skips (sliders, touch pads). */
  const handleUiCue = useCallback((cue: UiCue, value?: number) => audio.uiCue(cue, value), [audio]);

  const updateSave = useCallback((patch: Partial<SaveData>) => {
    setSave((current) => {
      const next = { ...current, ...patch, version: SAVE_VERSION };
      persistSave(next);
      return next;
    });
  }, []);

  const selectChar = useCallback((char: CharacterId) => {
    updateSave({ char });
    audio.selectHunter(char);
  }, [audio, updateSave]);

  const markHeroUpdateSeen = useCallback((id: CharacterId) => {
    setSave((current) => {
      if (current.seenHeroUpdates.includes(id)) return current;
      const next = { ...current, seenHeroUpdates: [...current.seenHeroUpdates, id], version: SAVE_VERSION };
      persistSave(next);
      return next;
    });
  }, []);

  const selectMode = useCallback((mode: GameMode) => {
    // The Abyss is not a mode on the switch: it is Story Chapter VII, reached from
    // the chapter grid (or the Chapter VI handoff), so its gate lives there.
    updateSave({ mode });
    audio.click('toggle');
  }, [audio, updateSave]);

  const selectDifficulty = useCallback((difficulty: DifficultyId) => {
    setSave((current) => {
      if (!isDifficultyUnlocked(current.chapterStars, difficulty)) return current;
      const next = { ...current, difficulty };
      persistSave(next);
      return next;
    });
    audio.click('toggle');
  }, [audio]);

  const handleRecordHeroLevel = useCallback((heroChar: CharacterId, level: number) => {
    const safeLevel = Math.max(1, Math.floor(level));
    setSave((current) => {
      const prev = current.heroLevels?.[heroChar] ?? 1;
      if (safeLevel <= prev) return current;
      const next: SaveData = {
        ...current,
        heroLevels: {
          ...(current.heroLevels ?? {}),
          [heroChar]: safeLevel,
        },
      };
      persistSave(next);
      return next;
    });
  }, []);

  const handleStoryChapterClear = useCallback((
    difficulty: DifficultyId,
    chapter: number,
    stars: number,
    episodePartOverride?: EpisodePart,
  ): { unlocked: DifficultyId | null; abyssUnlocked: boolean } => {
    const part = episodePartOverride ?? selectedEpisodePart;
    if (episodePartOverride && episodePartOverride !== selectedEpisodePart) {
      setSelectedEpisodePart(episodePartOverride);
    }
    const epKey = episodeStageId(chapter, part);
    if (part !== 3) {
      setSave((current) => {
        const prevMap = current.episodeStars ?? {};
        const prevBucket = prevMap[difficulty] ?? {};
        if ((prevBucket[epKey] ?? 0) >= stars) return current;
        const next = {
          ...current,
          episodeStars: {
            ...prevMap,
            [difficulty]: { ...prevBucket, [epKey]: stars },
          },
        };
        persistSave(next);
        return next;
      });
      return { unlocked: null, abyssUnlocked: false };
    }
    const before = chapterStarsRef.current;
    const recorded = recordChapterStars(before, difficulty, chapter, stars);
    setSave((current) => {
      const prevMap = current.episodeStars ?? {};
      const prevBucket = prevMap[difficulty] ?? {};
      const nextEpStars = (prevBucket[epKey] ?? 0) < stars
        ? { ...prevMap, [difficulty]: { ...prevBucket, [epKey]: stars } }
        : prevMap;
      const nextRec = recordChapterStars(current.chapterStars, difficulty, chapter, stars);
      if (!nextRec.improved && nextEpStars === prevMap) return current;
      const next = { ...current, chapterStars: nextRec.next, episodeStars: nextEpStars };
      persistSave(next);
      chapterStarsRef.current = nextRec.next;
      return next;
    });
    if (!recorded.improved) return { unlocked: null, abyssUnlocked: false };
    chapterStarsRef.current = recorded.next;
    return {
      unlocked: recorded.unlocked,
      abyssUnlocked: chapterClearOpensAbyss(before, recorded.next, difficulty),
    };
  }, [selectedEpisodePart]);

  const enterUnlockedDifficulty = useCallback((difficulty: 'normal' | 'hell') => {
    setSave((current) => {
      const next = { ...current, mode: 'story' as GameMode, difficulty };
      persistSave(next);
      return next;
    });
    setSelectedChapter(1);
    music.setScene('menu', save.char);
    audio.click('cta', 0.5);
    setScreen('menu');
  }, [audio, music, save.char]);

  // Chapter VI ends a Story run on any tier by handing the hunter to that tier's
  // Abyss. The unlock overlay's CTA teleports straight into wave 1 — going back
  // to the menu first would make the "teleport" read as just another tile.
  const enterAbyss = useCallback(() => {
    setSave((current) => {
      const next = { ...current, mode: 'abyss' as GameMode };
      persistSave(next);
      return next;
    });
    setSelectedChapter(1);
    assets.prioritizeHeroVfx(save.char);
    audio.startHunt();
    setScreen('battle');
  }, [assets, audio, save.char]);

  const updateKeybindings = useCallback((keybindings: Keybindings) => {
    updateSave({ keybindings });
  }, [updateSave]);

  const updateTouchOverlay = useCallback((touchOverlay: TouchOverlayMode) => {
    updateSave({ touchOverlay });
  }, [updateSave]);

  const updateShowTouchKeyHints = useCallback((showTouchKeyHints: boolean) => {
    updateSave({ showTouchKeyHints });
  }, [updateSave]);

  // The layout in effect right now: the current hero's assigned profile when
  // one is pinned, otherwise the active profile. Edits always land in the
  // profile being viewed here, so the editor, battle overlay, and preview
  // modal all modify the same target.
  const effectiveTouchProfile = resolveTouchLayoutProfile(
    {
      profiles: save.touchLayoutProfiles,
      activeId: save.activeTouchLayoutId,
      byHero: save.touchLayoutByHero,
    },
    save.char,
  );
  const effectiveTouchLayout = effectiveTouchProfile.layout;

  const updateTouchLayout = useCallback((touchLayout: TouchLayoutConfig) => {
    // Dragging emits pointermove at display rate. Update the live layout, but
    // coalesce storage writes below instead of serializing the whole save on
    // every move (which can starve touch input on a low-end phone).
    setSave((current) => {
      const target = resolveTouchLayoutProfile(
        {
          profiles: current.touchLayoutProfiles,
          activeId: current.activeTouchLayoutId,
          byHero: current.touchLayoutByHero,
        },
        current.char,
      );
      const profiles = current.touchLayoutProfiles.map((entry) =>
        entry.id === target.id ? { ...entry, layout: touchLayout } : entry,
      );
      const active = profiles.find((entry) => entry.id === current.activeTouchLayoutId) ?? profiles[0];
      return {
        ...current,
        touchLayoutProfiles: profiles,
        touchLayout: active.layout,
        version: SAVE_VERSION,
      };
    });
  }, []);

  const switchTouchProfile = useCallback((id: string) => {
    setSave((current) => {
      const target = current.touchLayoutProfiles.find((entry) => entry.id === id);
      if (!target) return current;
      const byHero = { ...current.touchLayoutByHero };
      // Switching while a hero is pinned to a profile retargets that hero too:
      // the editor is editing "for this hero", so the pinned profile follows.
      if (byHero[current.char]) byHero[current.char] = id;
      return {
        ...current,
        activeTouchLayoutId: id,
        touchLayoutByHero: byHero,
        touchLayout: target.layout,
        version: SAVE_VERSION,
      };
    });
  }, []);

  const createTouchProfile = useCallback(() => {
    setSave((current) => {
      if (current.touchLayoutProfiles.length >= TOUCH_PROFILE_MAX) return current;
      const source = resolveTouchLayoutProfile(
        {
          profiles: current.touchLayoutProfiles,
          activeId: current.activeTouchLayoutId,
          byHero: current.touchLayoutByHero,
        },
        current.char,
      );
      const profile = {
        id: createTouchLayoutProfileId(),
        name: nextTouchLayoutProfileName(current.touchLayoutProfiles),
        layout: cloneTouchLayout(source.layout),
      };
      const byHero = { ...current.touchLayoutByHero };
      if (byHero[current.char]) byHero[current.char] = profile.id;
      return {
        ...current,
        touchLayoutProfiles: [...current.touchLayoutProfiles, profile],
        activeTouchLayoutId: profile.id,
        touchLayoutByHero: byHero,
        touchLayout: profile.layout,
        version: SAVE_VERSION,
      };
    });
  }, []);

  const deleteTouchProfile = useCallback((id: string) => {
    setSave((current) => {
      if (current.touchLayoutProfiles.length <= 1) return current;
      const profiles = current.touchLayoutProfiles.filter((entry) => entry.id !== id);
      if (profiles.length === current.touchLayoutProfiles.length) return current;
      const activeId = current.activeTouchLayoutId === id ? profiles[0].id : current.activeTouchLayoutId;
      const byHero: Record<string, string> = {};
      for (const [hero, profileId] of Object.entries(current.touchLayoutByHero)) {
        if (profileId !== id) byHero[hero] = profileId;
      }
      const active = profiles.find((entry) => entry.id === activeId) ?? profiles[0];
      return {
        ...current,
        touchLayoutProfiles: profiles,
        activeTouchLayoutId: activeId,
        touchLayoutByHero: byHero,
        touchLayout: active.layout,
        version: SAVE_VERSION,
      };
    });
  }, []);

  const renameTouchProfile = useCallback((name: string) => {
    setSave((current) => {
      const target = resolveTouchLayoutProfile(
        {
          profiles: current.touchLayoutProfiles,
          activeId: current.activeTouchLayoutId,
          byHero: current.touchLayoutByHero,
        },
        current.char,
      );
      return {
        ...current,
        touchLayoutProfiles: current.touchLayoutProfiles.map((entry) =>
          entry.id === target.id ? { ...entry, name } : entry,
        ),
        version: SAVE_VERSION,
      };
    });
  }, []);

  const toggleHeroTouchProfile = useCallback(() => {
    setSave((current) => {
      const target = resolveTouchLayoutProfile(
        {
          profiles: current.touchLayoutProfiles,
          activeId: current.activeTouchLayoutId,
          byHero: current.touchLayoutByHero,
        },
        current.char,
      );
      const byHero = { ...current.touchLayoutByHero };
      if (byHero[current.char] === target.id) delete byHero[current.char];
      else byHero[current.char] = target.id;
      return { ...current, touchLayoutByHero: byHero, version: SAVE_VERSION };
    });
  }, []);

  const touchLayoutPersistTimerRef = useRef<number | null>(null);
  const previousTouchLayoutRef = useRef({
    profiles: save.touchLayoutProfiles,
    activeId: save.activeTouchLayoutId,
    byHero: save.touchLayoutByHero,
  });
  useEffect(() => {
    saveRef.current = save;
  }, [save]);
  useEffect(() => {
    const previous = previousTouchLayoutRef.current;
    if (
      previous.profiles === save.touchLayoutProfiles
      && previous.activeId === save.activeTouchLayoutId
      && previous.byHero === save.touchLayoutByHero
    ) return undefined;
    previousTouchLayoutRef.current = {
      profiles: save.touchLayoutProfiles,
      activeId: save.activeTouchLayoutId,
      byHero: save.touchLayoutByHero,
    };
    if (touchLayoutPersistTimerRef.current !== null) {
      window.clearTimeout(touchLayoutPersistTimerRef.current);
    }
    touchLayoutPersistTimerRef.current = window.setTimeout(() => {
      touchLayoutPersistTimerRef.current = null;
      persistSave(saveRef.current);
    }, 180);
    return () => {
      if (touchLayoutPersistTimerRef.current !== null) {
        window.clearTimeout(touchLayoutPersistTimerRef.current);
        touchLayoutPersistTimerRef.current = null;
      }
    };
  }, [save.touchLayoutProfiles, save.activeTouchLayoutId, save.touchLayoutByHero]);

  // Flush a pending layout edit if the app is hidden or unmounted before the
  // debounce expires. Other save settings continue to persist immediately.
  useEffect(() => {
    const flushTouchLayout = () => {
      if (touchLayoutPersistTimerRef.current !== null) {
        window.clearTimeout(touchLayoutPersistTimerRef.current);
        touchLayoutPersistTimerRef.current = null;
      }
      persistSave(saveRef.current);
    };
    const onVisibilityChange = () => {
      if (document.hidden) flushTouchLayout();
    };
    window.addEventListener('pagehide', flushTouchLayout);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', flushTouchLayout);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      flushTouchLayout();
    };
  }, []);

  // While a cluster/button is being dragged in the layout editor, collapse
  // the panel so it never covers the thing under the finger; restore the
  // pre-drag state on release.
  const handleTouchEditDragStart = useCallback(() => {
    touchEditorCollapsedBeforeDrag.current = touchEditorCollapsed;
    setTouchEditorCollapsed(true);
  }, [touchEditorCollapsed]);
  const handleTouchEditDragEnd = useCallback(() => {
    setTouchEditorCollapsed(touchEditorCollapsedBeforeDrag.current);
  }, []);

  const openTouchLayoutEditor = useCallback(() => {
    // Automatically enable Touch Overlay so the live panel & buttons appear right away
    setSave((current) => {
      if (current.touchOverlay !== 'off') return current;
      const next = { ...current, touchOverlay: 'on' as TouchOverlayMode };
      persistSave(next);
      return next;
    });
    setEditingTouchLayout(true);
    setTouchEditorCollapsed(false);
  }, []);

  // Live in-battle editing: the editor bar floats over the frozen battlefield
  // (the pause menu's Move / Resize already paused the runtime) and the
  // battle's own TouchControls switch to their editing chrome — no separate
  // preview stage, so positions are judged against the real frame.
  const openBattleTouchEditor = useCallback(() => {
    setSelectedTouchButton(null);
    setBattleEditingTouchLayout(true);
    setTouchEditorCollapsed(false);
  }, []);

  const closeBattleTouchEditor = useCallback(() => {
    setBattleEditingTouchLayout(false);
    setSelectedTouchButton(null);
    setTouchEditorCollapsed(false);
  }, []);

  const updateAudioSettings = useCallback((nextAudio: AudioSettings) => {
    audio.applySettings(nextAudio);
    music.applySettings(nextAudio);
    updateSave({ audio: nextAudio, muted: nextAudio.muted });
  }, [audio, music, updateSave]);

  const updateGraphicsSettings = useCallback((nextGraphics: GraphicsSettings) => {
    updateSave({ graphics: nextGraphics });
  }, [updateSave]);

  const toggleMute = useCallback(() => {
    setSave((current) => {
      const nextAudio: AudioSettings = { ...current.audio, muted: !current.audio.muted };
      const next = { ...current, muted: nextAudio.muted, audio: nextAudio };
      persistSave(next);
      audio.applySettings(nextAudio);
      music.applySettings(nextAudio);
      if (!nextAudio.muted) audio.click('toggle', 0.85);
      return next;
    });
  }, [audio, music]);

  const runEnded = useCallback((result: RunResult) => {
    // Training Dojo is a sandbox — never overwrite any records
    if (result.mode === 'training') return;
    // A run that started at a later arena / lord is not a record: records only
    // mean something if every qualifying run was played from the top. It is
    // still logged with its entry stage, because an entry run is the cleanest
    // evidence of whether depth comes from the demons or from attrition.
    const eligible = isRecordEligible(result);
    setSave((current) => {
      const logEntry: RunLogEntry = {
        mode: result.mode,
        entry: result.entryStage ?? 1,
        stage: result.stage,
        score: result.score,
        seconds: Math.round(result.stats.clearTime || 0),
        at: Date.now(),
      };
      const evaluated = evaluateRunForMissions(current, {
        mode: result.mode,
        difficulty: current.difficulty,
        char: current.char,
        chapter: result.stage,
        episodePart: selectedEpisodePart,
        victory: result.victory,
        stats: result.stats,
        stageReached: result.stage,
      });
      let nextEquipment = current.equipment ?? emptyEquipSave();
      const addDropToInventory = (tpl: EquipTemplate) => {
        const uid = `eq-${nextEquipment.nextUid}`;
        nextEquipment = {
          ...nextEquipment,
          nextUid: nextEquipment.nextUid + 1,
          inventory: [...nextEquipment.inventory, { uid, templateId: tpl.id, level: 1 }],
        };
      };
      // Mid-run monster drops are collected loot: banked win or lose.
      const collectedDrops: EquipTemplate[] = [...(result.gearDrops ?? [])];
      for (const tpl of collectedDrops) addDropToInventory(tpl);
      if (result.victory && result.mode !== 'training') {
        const dropTpl = rollStageDrop(
          result.stage,
          current.difficulty,
          selectedEpisodePart === 3 || result.mode === 'abyss' || result.mode === 'bossRush',
        );
        if (dropTpl) {
          collectedDrops.push(dropTpl);
          addDropToInventory(dropTpl);
        }
      }
      setLastDrops(collectedDrops);
      const activeSpecs = activeSpecialIds(current.char, current.equipment);
      const bonusEssence = Math.round(evaluated.essenceEarned * equipEssenceBonusPct(activeSpecs));
      const diffMult = current.difficulty === 'hell' ? 1.3 : current.difficulty === 'normal' ? 1.0 : 0.8;
      const completionBonusCoins = (result.mode === 'training' || result.mode === 'arena')
        ? 0
        : Math.round((result.victory ? 120 : 25) * diffMult);
      const coinsEarned = result.runCoins !== undefined
        ? Math.max(0, Math.round(result.runCoins)) + completionBonusCoins
        : computeRunCoinsEarned(
            result.kills,
            result.stats?.bossesSlain ?? 0,
            result.victory,
            current.difficulty,
            result.mode,
          );
      let nextPetsState = current.pets ?? emptyPetSave();
      let overflowCoinsFromFrags = 0;
      let overflowEssenceFromFrags = 0;
      const petFragmentDrops: Array<{ petId: string; name: string; amount: number }> = [];
      if (result.mode !== 'training' && result.mode !== 'arena') {
        const isBoss = (result.stats?.bossesSlain ?? 0) > 0 || result.mode === 'bossRush' || result.mode === 'abyss';
        const fragTarget = targetFragmentPetForHero(current.char, nextPetsState);
        if (fragTarget) {
          const fragAmt = isBoss ? (current.difficulty === 'hell' ? 6 : 4) : (current.difficulty === 'hell' ? 3 : 2);
          const granted = grantPetFragments(nextPetsState, fragTarget, fragAmt);
          nextPetsState = granted.nextPetSave;
          overflowCoinsFromFrags = granted.overflowCoins;
          overflowEssenceFromFrags = granted.overflowEssence;
          const petName = PET_CONFIGS[fragTarget].name;
          if (granted.added > 0) {
            petFragmentDrops.push({ petId: fragTarget, name: petName, amount: granted.added });
            pushToast(`+${granted.added} ${petName} fragments`);
          }
        }
        // Stage-Exclusive Pet fragment drop (Chapters 1–6 Story, Boss Rush, Abyss Stage 7).
        const stageDrop = rollStagePetFragments(
          result.stage || 1,
          current.difficulty,
          isBoss,
          result.mode,
        );
        if (stageDrop && result.victory) {
          const sGrant = grantPetFragments(nextPetsState, stageDrop.petId, stageDrop.amount);
          nextPetsState = sGrant.nextPetSave;
          overflowCoinsFromFrags += sGrant.overflowCoins;
          overflowEssenceFromFrags += sGrant.overflowEssence;
          if (sGrant.added > 0) {
            const stagePetName = PET_CONFIGS[stageDrop.petId].name;
            petFragmentDrops.push({ petId: stageDrop.petId, name: stagePetName, amount: sGrant.added });
            pushToast(`+${sGrant.added} ${stagePetName} fragments`, 'gold');
          }
        }
      }
      const totalExtraEssence = bonusEssence + overflowEssenceFromFrags;
      const totalCoinsEarned = coinsEarned + overflowCoinsFromFrags;
      const totalEssenceEarned = evaluated.essenceEarned + totalExtraEssence;
      setLastRunRewards({ coins: totalCoinsEarned, essence: totalEssenceEarned, petFragments: petFragmentDrops });
      const curHeroLvl = Math.max(1, Math.min(HERO_LEVEL_CAP, Math.floor(current.heroLevels?.[current.char] ?? 1)));
      const curHeroXp = Math.max(0, Math.floor(current.heroXp?.[current.char] ?? 0));
      const maxRosterLvl = maxRosterHeroLevel(current.heroLevels);
      let nextHeroLvl = curHeroLvl;
      let nextHeroXp = curHeroXp;
      if (result.mode === 'abyss' || result.mode === 'arena') {
        const flatXp = applyAltCatchUpXp(
          result.victory ? ENDGAME_MODE_XP_WIN : ENDGAME_MODE_XP_LOSS,
          curHeroLvl,
          maxRosterLvl,
        );
        const granted = grantHeroXp(curHeroLvl, curHeroXp, flatXp);
        nextHeroLvl = granted.level;
        nextHeroXp = granted.xp;
      } else if (result.mode !== 'training') {
        const resLvl = Math.max(1, Math.min(HERO_LEVEL_CAP, Math.floor(result.level ?? curHeroLvl)));
        nextHeroLvl = Math.max(curHeroLvl, resLvl);
        nextHeroXp = nextHeroLvl >= HERO_LEVEL_CAP
          ? 0
          : Math.max(0, Math.floor(result.xp ?? curHeroXp));
      }
      const nextHeroLevels: Partial<Record<CharacterId, number>> = result.mode === 'training'
        ? { ...(current.heroLevels ?? {}) }
        : {
          ...(current.heroLevels ?? {}),
          [current.char]: nextHeroLvl,
        };
      const nextHeroXpMap: Partial<Record<CharacterId, number>> = result.mode === 'training'
        ? { ...(current.heroXp ?? {}) }
        : {
          ...(current.heroXp ?? {}),
          [current.char]: nextHeroXp,
        };
      // True 80% Main / 20% Companion split across XP, Coins, Essence + 50/50 gear draw-lots!
      if (result.mode === 'story' && current.storySupportChar && current.storySupportChar !== current.char) {
        const allyId = current.storySupportChar;
        const rawRunXp = Math.max(0, Math.floor(result.stats?.expGained ?? 0));
        const xpSplit = splitCompanionResources(rawRunXp, 0.2);
        const coinSplit = splitCompanionResources(totalCoinsEarned, 0.2);
        const essenceSplit = splitCompanionResources(totalEssenceEarned, 0.2);

        if (xpSplit.companion > 0) {
          const mainGranted = grantHeroXp(curHeroLvl, curHeroXp, xpSplit.main);
          nextHeroLevels[current.char] = mainGranted.level;
          nextHeroXpMap[current.char] = mainGranted.xp;

          const curAllyLvl = Math.max(1, Math.min(HERO_LEVEL_CAP, Math.floor(nextHeroLevels[allyId] ?? 1)));
          const curAllyXp = Math.max(0, Math.floor(nextHeroXpMap[allyId] ?? 0));
          const grantedAlly = grantHeroXp(curAllyLvl, curAllyXp, xpSplit.companion);
          nextHeroLevels[allyId] = grantedAlly.level;
          nextHeroXpMap[allyId] = grantedAlly.xp;
        }

        const wonGear = collectedDrops.map((item) => ({
          name: item.name,
          winner: drawGearLot(current.char, allyId),
        }));
        setLastCompanionLoot({
          char: allyId,
          xp: xpSplit.companion,
          coins: coinSplit.companion,
          essence: essenceSplit.companion,
          wonGear,
        });
      } else {
        setLastCompanionLoot(null);
      }
      const logged: SaveData = {
        ...current,
        coins: (current.coins ?? 0) + totalCoinsEarned,
        pets: nextPetsState,
        missions: totalExtraEssence > 0
          ? { ...evaluated.nextMissions, essence: evaluated.nextMissions.essence + totalExtraEssence }
          : evaluated.nextMissions,
        equipment: nextEquipment,
        heroLevels: result.mode === 'training' ? current.heroLevels : nextHeroLevels,
        heroXp: result.mode === 'training' ? current.heroXp : nextHeroXpMap,
        runLog: [...(current.runLog ?? []), logEntry].slice(-RUN_LOG_LIMIT),
      };
      if (!eligible) {
        persistSave(logged);
        return logged;
      }
      if (result.mode === 'survival') {
        const nextBestScore = Math.max(logged.survivalBestScore, result.score);
        const nextBestWave = Math.max(logged.survivalBestWave, result.stage);
        if (nextBestScore === logged.survivalBestScore && nextBestWave === logged.survivalBestWave) {
          persistSave(logged);
          return logged;
        }
        const next = { ...logged, survivalBestScore: nextBestScore, survivalBestWave: nextBestWave };
        persistSave(next);
        return next;
      }
      if (result.mode === 'bossRush') {
        if (!result.victory) {
          persistSave(logged);
          return logged;
        }
        const sec = Math.max(1, Math.round(result.stats.clearTime || 0));
        const prev = logged.bossRushBestTime ?? 0;
        if (prev > 0 && sec >= prev) {
          persistSave(logged);
          return logged;
        }
        const next = { ...logged, bossRushBestTime: sec };
        persistSave(next);
        return next;
      }
      if (result.mode === 'lanternDefense') {
        const prevWave = logged.lanternBestWave ?? 0;
        if (result.stage <= prevWave) {
          persistSave(logged);
          return logged;
        }
        const next = { ...logged, lanternBestWave: result.stage };
        persistSave(next);
        return next;
      }
      if (result.mode === 'abyss') {
        if (!result.victory) {
          persistSave(logged);
          return logged;
        }
        const sec = Math.max(1, Math.round(result.stats.clearTime || 0));
        const prev = logged.abyssBestTime ?? 0;
        if (prev > 0 && sec >= prev) {
          persistSave(logged);
          return logged;
        }
        const next = { ...logged, abyssBestTime: sec };
        persistSave(next);
        return next;
      }
      if (result.score <= logged.best) {
        persistSave(logged);
        return logged;
      }
      const next = { ...logged, best: result.score };
      persistSave(next);
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    const next = resetSave();
    setSave(next);
    audio.applySettings(next.audio);
    music.applySettings(next.audio);
    audio.click('danger', 0.9);
  }, [audio, music]);

  const openMenu = useCallback((mode?: GameMode, options?: { stageSelect?: boolean; char?: CharacterId }) => {
    setMenuStageSelectIntent(options?.stageSelect ?? false);
    if (mode) updateSave({ mode });
    music.setScene('menu', options?.char ?? save.char);
    audio.click('toggle', 0.5);
    setScreen('menu');
  }, [audio, music, save.char, updateSave]);

  // Title ENTER: a fresh Story entry with the first hunter (Yuki — head of
  // the roster order) preselected. CONTINUE instead keeps the last played
  // hero + mode, which are already the menu's defaults (save.char/save.mode).
  const enterStory = useCallback(() => {
    updateSave({ mode: 'story', char: 'yuki' });
    openMenu('story', { char: 'yuki' });
  }, [openMenu, updateSave]);

  const openSettings = useCallback((tab: SettingsTab = 'audio') => {
    setSettingsTab(tab);
    setSettingsOpen(true);
  }, []);

  const closeSettings = useCallback(() => {
    setPreviewMusicScene(null);
    setSettingsOpen(false);
    // Hand focus back to the gear that opened the dialog.
    window.setTimeout(() => settingsGearRef.current?.focus(), 0);
  }, []);

  const goHome = useCallback(() => {
    audio.click('toggle', 0.12);
    setScreen('title');
  }, [audio]);

  const start = useCallback((chapter?: number, part?: EpisodePart) => {
    if (typeof chapter === 'number' && Number.isFinite(chapter)) {
      setSelectedChapter(Math.max(1, Math.min(6, Math.floor(chapter))));
    }
    setSelectedEpisodePart(part ?? 3);
    assets.prioritizeHeroVfx(save.char);
    audio.startHunt();
    setScreen('battle');
  }, [assets, audio, save.char]);

  const handleBankCoins = useCallback((amount: number) => {
    const safe = Math.max(0, Math.floor(amount));
    if (safe <= 0) return;
    setSave((current) => {
      const next: SaveData = { ...current, coins: (current.coins ?? 0) + safe };
      persistSave(next);
      return next;
    });
  }, []);

  const exit = useCallback(() => {
    audio.click('toggle', 0.2);
    // The Abyss has no tile of its own: leaving it hands the dossier back to the
    // Story, where Chapter VII is the one door into it.
    if (save.mode === 'abyss') updateSave({ mode: 'story' as GameMode });
    setScreen('menu');
  }, [audio, save.mode, updateSave]);

  // Warm the lazy screen chunks during title idle time (after the boot
  // checklist lifts) so opening the menu / starting a battle never flashes
  // the Suspense fallback. Deferred to idle so first paint and the boot
  // asset downloads keep full priority; on repeat visits the service-worker
  // cache answers these instantly.
  useEffect(() => {
    if (!allArtReady) return undefined;
    const warm = () => {
      void import('./components/MainMenu');
      void import('./components/BattleScreen');
      void import('./components/SettingsOverlay');
    };
    const ric = (window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    }).requestIdleCallback;
    if (ric) {
      const id = ric.call(window, warm, { timeout: 3000 });
      return () => (window as Window & { cancelIdleCallback?: (id: number) => void })
        .cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(warm, 1500);
    return () => window.clearTimeout(timer);
  }, [allArtReady]);

  const isFullSpotlight = screen === 'menu' && allArtReady;
  const isBattleFull = screen === 'battle';
  const hideOuterChrome = screen === 'title' || screen === 'credits' || isFullSpotlight || isBattleFull;
  const appClassName = `${isFullSpotlight
    ? 'is-spotlight-full'
    : isBattleFull
      ? 'is-battle-full'
      : `app-screen-${screen}`}${save.graphics.cinematicGrade !== false ? ' cine-grade' : ''}`;

  useEffect(() => {
    if (!editingTouchLayout) return;
    const onBack = (event: Event) => {
      event.preventDefault();
      event.stopPropagation();
      setSelectedTouchButton(null);
      setEditingTouchLayout(false);
    };
    window.addEventListener(IN_APP_BACK_EVENT, onBack, { capture: true });
    return () => window.removeEventListener(IN_APP_BACK_EVENT, onBack, { capture: true });
  }, [editingTouchLayout]);

  useEffect(() => {
    if (!battleEditingTouchLayout) return;
    const onBack = (event: Event) => {
      event.preventDefault();
      event.stopPropagation();
      closeBattleTouchEditor();
    };
    window.addEventListener(IN_APP_BACK_EVENT, onBack, { capture: true });
    return () => window.removeEventListener(IN_APP_BACK_EVENT, onBack, { capture: true });
  }, [battleEditingTouchLayout, closeBattleTouchEditor]);

  // Hardware/edge-swipe back closes the settings dialog first (the overlay also
  // listens, but this keeps the fallback path from navigating away underneath).
  useEffect(() => {
    if (!settingsOpen) return;
    const onBack = (event: Event) => {
      event.preventDefault();
      event.stopPropagation();
      closeSettings();
    };
    window.addEventListener(IN_APP_BACK_EVENT, onBack, { capture: true });
    return () => window.removeEventListener(IN_APP_BACK_EVENT, onBack, { capture: true });
  }, [settingsOpen, closeSettings]);

  const handleFallbackInAppBack = useCallback(() => {
    if (battleEditingTouchLayout) {
      closeBattleTouchEditor();
      return;
    }
    if (editingTouchLayout) {
      setEditingTouchLayout(false);
      return;
    }
    if (screen === 'credits' || screen === 'menu') {
      goHome();
    }
  }, [battleEditingTouchLayout, closeBattleTouchEditor, editingTouchLayout, goHome, screen]);

  return (
    <div id="app" className={appClassName} data-gfx-preset={save.graphics.preset}>
      <TouchSafeguardHost screen={screen} onFallbackBack={handleFallbackInAppBack} />
      {screen !== 'battle' && screen !== 'menu' && screen !== 'title' && !editingTouchLayout && (
        <SettingsButton buttonRef={settingsGearRef} onClick={() => openSettings('audio')} />
      )}
      {!hideOuterChrome && (
        <header className="topbar">
          <div className="brand"><div className="brand-mark">◇</div><div><div className="brand-name">SHADOW BREATH</div><div className="brand-sub">DEMON HUNTER</div></div></div>
          <button id="muteBtn" className="icon-btn" type="button" data-sfx="custom" aria-label="Toggle sound" onClick={toggleMute}>{save.muted ? '🔇 Sound off' : '🔊 Sound on'}</button>
        </header>
      )}
      {assetNotice && !hideOuterChrome && <div className="asset-warning" role="status">{assetNotice}</div>}
      <main>
        {screen === 'title' ? (
          <TitleScreen
            save={save}
            audio={audio}
            loading={!allArtReady}
            progress={bootDisplayProgress}
            loadingLabel={bootLoadingLabel}
            artProgress={bgArtProgress}
            bootFiles={bootFiles}
            bootRetrying={bootRetrying}
            bootFailures={bootFailureCount}
            onRetryBoot={retryBootFiles}
            onEnter={enterStory}
            onContinue={() => openMenu(save.mode)}
            onSurvival={() => openMenu('survival', { stageSelect: true })}
            onSelectMode={(mode) => openMenu(mode, { stageSelect: mode === 'survival' || mode === 'bossRush' })}
            onOpenArena={() => setArenaOpen(true)}
            onOpenSettings={() => openSettings('audio')}
            settingsGearRef={settingsGearRef}
            onToggleMute={toggleMute}
            onCredits={() => setScreen('credits')}
            onUiCue={handleUiCue}
          />
        ) : screen === 'menu' ? (
          <Suspense fallback={<ScreenLoadingFallback />}>
          <MainMenu
            save={save}
            selectedChapter={selectedChapter}
            assets={assets}
            audio={audio}
            muted={save.muted}
            onToggleMute={toggleMute}
            onOpenSettings={openSettings}
            onOpenStats={() => setStatsOpen(true)}
            onOpenMissions={() => setMissionsOpen(true)}
            onOpenPets={() => setPetsOpen(true)}
            onOpenArmory={() => setArmoryOpen(true)}
            onOpenArena={() => setArenaOpen(true)}
            onOpenSkillTree={() => setSkillTreeOpen(true)}
            onOpenShop={() => setShopOpen(true)}
            unclaimedMissionsCount={unclaimedMissionsCount(save)}
            notifications={menuNotifications}
            onClaimMission={(missionId) => {
              setSave((current) => {
                const next = { ...current, missions: claimMissionById(current, missionId) };
                persistSave(next);
                return next;
              });
            }}
            onBackHome={goHome}
            onSelectChar={selectChar}
            onMarkHeroUpdateSeen={markHeroUpdateSeen}
            onSelectMode={selectMode}
            onSelectDifficulty={selectDifficulty}
            onSelectChapter={setSelectedChapter}
            onStart={start}
            onEnterAbyss={enterAbyss}
            onResetSave={reset}
            startSelectingStage={menuStageSelectIntent}
            onStartSelectingStageConsumed={() => setMenuStageSelectIntent(false)}
            mapJourney={pendingMapJourney}
            onMapJourneyConsumed={() => setPendingMapJourney(null)}
            onSelectStorySupport={(supportChar) => {
              setSave((current) => {
                const next: SaveData = { ...current, storySupportChar: supportChar };
                persistSave(next);
                return next;
              });
            }}
          />
          </Suspense>
        ) : screen === 'credits' ? (
          <section className="credits-screen credits-editorial">
            <TitleBackdropParticles mode={menuAmbientParticlesMode(save.graphics)} />
            <div className="credits-editorial-inner">
              <div className="credits-kicker">The Making of the Frontier</div>
              <h1>Credits</h1>
              <p className="credits-subtitle">Shadow Breath: Demon Hunter</p>

              <dl className="credits-list">
                <div className="credits-row">
                  <dt>Project</dt>
                  <dd>Original Indie Action RPG</dd>
                </div>
                <div className="credits-row">
                  <dt>Roster &amp; Realms</dt>
                  <dd>5 Hunters · 6 Chapters · Endless Survival</dd>
                </div>
                <div className="credits-row">
                  <dt>Art &amp; Motion</dt>
                  <dd>Sprite atlases, animated backdrops &amp; VFX</dd>
                </div>
                <div className="credits-row">
                  <dt>Sound &amp; Score</dt>
                  <dd>Dynamic 5-scene BGM &amp; 30 skill audio cues</dd>
                </div>
              </dl>

              <p className="credits-note">
                Thank you for stepping into the night and hunting with us.
              </p>

              <button
                className="credits-back-link"
                type="button"
                data-sfx="toggle"
                onClick={() => setScreen('title')}
              >
                ← Back to Title
              </button>
            </div>
          </section>
        ) : (
          <Suspense fallback={<ScreenLoadingFallback />}>
          <BattleScreen
            char={save.char}
            mode={save.mode}
            difficulty={save.difficulty}
            initialChapter={selectedChapter}
            episodePart={selectedEpisodePart}
            statAllocation={heroAllocationFor(save.heroAllocations, save.char)}
            assets={assets}
            audio={audio}
            muted={save.muted}
            settingsOpen={settingsOpen}
            onOpenSettings={openSettings}
            graphicsSettings={save.graphics}
            keybindings={save.keybindings}
            touchOverlay={save.touchOverlay}
            showTouchKeyHints={save.showTouchKeyHints}
            touchLayout={effectiveTouchLayout}
            onChangeTouchLayout={updateTouchLayout}
            onEditTouchLayout={openBattleTouchEditor}
            touchEditing={battleEditingTouchLayout}
            selectedTouchCluster={selectedTouchCluster}
            onSelectTouchCluster={setSelectedTouchCluster}
            selectedTouchButton={selectedTouchButton}
            onSelectTouchButton={setSelectedTouchButton}
            onTouchEditDragStart={handleTouchEditDragStart}
            onTouchEditDragEnd={handleTouchEditDragEnd}
            survivalBestScore={save.survivalBestScore}
            survivalBestWave={save.survivalBestWave}
            onToggleMute={toggleMute}
            onExit={exit}
            onExitDungeon={(fromChapter, epPart) => {
              const isBossPart = epPart === 3 || epPart === undefined;
              const unlockedNext = isBossPart && fromChapter < STORY_CHAPTERS;
              const toChapter = unlockedNext ? fromChapter + 1 : fromChapter;
              setSelectedChapter(fromChapter);
              setPendingMapJourney({
                char: save.char,
                fromChapter,
                toChapter,
                episodePart: epPart,
                unlockedNewChapter: unlockedNext,
              });
              setMenuStageSelectIntent(true);
              exit();
            }}
            onRunEnd={runEnded}
            onStoryChapterClear={handleStoryChapterClear}
            onRecordHeroLevel={handleRecordHeroLevel}
            onBankCoins={handleBankCoins}
            onEnterUnlockedDifficulty={enterUnlockedDifficulty}
            onEnterAbyss={enterAbyss}
            onBossMusicChange={handleBossMusicChange}
            levelMission={save.mode === 'story' ? getLevelMissionSnapshot(save, save.difficulty, selectedChapter, selectedEpisodePart) : null}
            onClaimMission={(missionId) => {
              setSave((current) => {
                const next = { ...current, missions: claimMissionById(current, missionId) };
                persistSave(next);
                return next;
              });
            }}
            unspentStatPoints={(() => {
              const alloc = heroAllocationFor(save.heroAllocations, save.char);
              const spent = alloc.hp + alloc.attack + alloc.speed + alloc.crit + alloc.energy;
              return Math.max(0, earnedStatPointsFor(save.chapterStars) - spent);
            })()}
            petOverride={(() => {
              const id = resolveActivePetId(save.char, save.pets, CHARACTERS[save.char].petId as PetId | undefined);
              return { id, rank: id ? petRankFor(save.pets, id) : 1 };
            })()}
            equipBonuses={computeEquipBonuses(save.char, save.equipment)}
            equipSpecials={activeSpecialIds(save.char, save.equipment)}
            arenaRival={activeArenaRival}
            arenaRuleset={save.arena?.ruleset ?? 'equalized'}
            arenaSave={save.arena ?? emptyArenaSave()}
            arenaRanked={activeArenaRanked}
            skillTreeBonuses={computeSkillTreeBonuses(save.char, save.skillTrees)}
            heroProgress={{
              level: save.heroLevels?.[save.char] ?? 1,
              xp: save.heroXp?.[save.char] ?? 0,
              maxRosterLevel: maxRosterHeroLevel(save.heroLevels),
            }}
            onHeroProgress={(lvl, xp) => {
              setSave((current) => {
                const prevLvl = Math.max(1, Math.min(HERO_LEVEL_CAP, Math.floor(current.heroLevels?.[current.char] ?? 1)));
                const nextLvl = Math.max(prevLvl, Math.min(HERO_LEVEL_CAP, Math.floor(lvl)));
                const nextXp = nextLvl >= HERO_LEVEL_CAP ? 0 : Math.max(0, Math.floor(xp));
                const next: SaveData = {
                  ...current,
                  heroLevels: { ...(current.heroLevels ?? {}), [current.char]: nextLvl },
                  heroXp: { ...(current.heroXp ?? {}), [current.char]: nextXp },
                };
                persistSave(next);
                return next;
              });
            }}
            onArenaResult={(won) => {
              const rival = activeArenaRival;
              if (!rival) return;
              setSave((current) => {
                const prev = current.arena ?? emptyArenaSave();
                const ranked = activeArenaRanked && prev.dailyTickets > 0;
                const outcome = computeArenaMatchDelta(
                  won,
                  prev.trophies,
                  prev.rating,
                  rival.trophies,
                  prev.streak,
                  ranked,
                );
                const next = {
                  ...current,
                  arena: {
                    ...prev,
                    trophies: outcome.newTrophies,
                    rating: outcome.newRating,
                    peakTrophies: Math.max(prev.peakTrophies, outcome.newTrophies),
                    marks: prev.marks + outcome.marksEarned,
                    wins: prev.wins + (won ? 1 : 0),
                    losses: prev.losses + (won ? 0 : 1),
                    streak: outcome.newStreak,
                    bestStreak: Math.max(prev.bestStreak, outcome.newStreak),
                    dailyTickets: ranked ? Math.max(0, prev.dailyTickets - 1) : prev.dailyTickets,
                  },
                };
                persistSave(next);
                return next;
              });
            }}
            droppedItems={lastDrops}
            lastRunRewards={lastRunRewards}
            companionLoot={lastCompanionLoot}
            storySupport={
              save.mode === 'story' && save.storySupportChar && save.storySupportChar !== save.char
                ? {
                  char: save.storySupportChar,
                  rosterLevel: save.heroLevels?.[save.storySupportChar] ?? 1,
                }
                : null
            }
          />
          </Suspense>
        )}
      </main>
      <DownloadIndicator assets={assets} inBattle={screen === 'battle'} onUiCue={handleUiCue} />
      {missionsOpen && (
        <MissionsOverlay
          save={save}
          audio={audio}
          onEquipTitle={(titleId) => {
            setSave((current) => {
              const next: SaveData = { ...current, equippedTitle: titleId };
              persistSave(next);
              return next;
            });
          }}
          onEquipMedal={(medalPath) => {
            setSave((current) => {
              const next: SaveData = { ...current, equippedMedal: medalPath };
              persistSave(next);
              return next;
            });
          }}
          onClaim={(missionId) => {
            setSave((current) => {
              const prevClaimed = current.missions?.claimedIds ?? [];
              const nextMissions = claimMissionById(current, missionId);
              let nextPets = current.pets ?? emptyPetSave();
              let extraCoins = 0;
              let extraEssence = 0;
              if (!prevClaimed.includes(missionId) && nextMissions.claimedIds.includes(missionId)) {
                const heroMatch = /^hero-(yuki|ren|zeko|lumi|theo|vexa|hana|jorux|asta|gwyn)-([123])$/.exec(missionId);
                if (heroMatch) {
                  const sigPet = signaturePetForHero(heroMatch[1]);
                  const amt = HERO_MISSION_FRAGMENTS[Number(heroMatch[2]) - 1] ?? 10;
                  if (sigPet) {
                    const granted = grantPetFragments(nextPets, sigPet, amt);
                    nextPets = granted.nextPetSave;
                    extraCoins = granted.overflowCoins;
                    extraEssence = granted.overflowEssence;
                    pushToast(
                      granted.added > 0
                        ? `+${granted.added} ${PET_CONFIGS[sigPet].name} fragments!`
                        : `Overflow: +${extraCoins} Coins, +${extraEssence} Essence`,
                      'gold',
                    );
                  }
                }
              }
              const next = {
                ...current,
                coins: (current.coins ?? 0) + extraCoins,
                pets: nextPets,
                missions: extraEssence > 0
                  ? { ...nextMissions, essence: nextMissions.essence + extraEssence }
                  : nextMissions,
              };
              persistSave(next);
              return next;
            });
          }}
          onClaimAll={() => {
            setSave((current) => {
              const next = { ...current, missions: claimAllReadyMissions(current) };
              persistSave(next);
              return next;
            });
          }}
          onRerollDaily={() => {
            setSave((current) => {
              const next = { ...current, missions: rerollDailyMissions(current) };
              persistSave(next);
              return next;
            });
          }}
          onClose={() => setMissionsOpen(false)}
        />
      )}
      {petsOpen && (
        <PetSanctuaryOverlay
          heroId={save.char}
          petSave={save.pets ?? emptyPetSave()}
          essence={save.missions?.essence ?? 0}
          assets={assets}
          audio={audio}
          onEquip={(heroId, petId) => {
            setSave((current) => {
              const prevPets = current.pets ?? emptyPetSave();
              const nextPets = equipPetExclusive(prevPets, heroId, petId);
              if (nextPets === prevPets) return current;
              const next = {
                ...current,
                pets: nextPets,
              };
              persistSave(next);
              return next;
            });
          }}
          onUpgrade={(petId) => {
            setSave((current) => {
              const prevPets = current.pets ?? emptyPetSave();
              const currentRank = petRankFor(prevPets, petId);
              const cost = petUpgradeCost(currentRank);
              const curEssence = current.missions?.essence ?? 0;
              if (cost === null || curEssence < cost || !current.missions) return current;
              const next = {
                ...current,
                missions: { ...current.missions, essence: curEssence - cost },
                pets: {
                  ...prevPets,
                  ranks: { ...prevPets.ranks, [petId]: currentRank + 1 },
                },
              };
              persistSave(next);
              return next;
            });
          }}
          onSummon={(petId) => {
            setSave((current) => {
              const prevPets = current.pets ?? emptyPetSave();
              const nextPets = summonPet(prevPets, petId);
              if (!nextPets) return current;
              const next = { ...current, pets: nextPets };
              persistSave(next);
              return next;
            });
            pushToast(`${PET_CONFIGS[petId].name} summoned!`, 'gold');
          }}
          onClose={() => setPetsOpen(false)}
        />
      )}
      {arenaOpen && (
        <ArenaOverlay
          heroId={save.char}
          arenaSave={save.arena ?? emptyArenaSave()}
          audio={audio}
          initialDuelCode={initialDuelCode}
          onSetRuleset={(ruleset: ArenaRuleset) => {
            setSave((current) => {
              const prev = current.arena ?? emptyArenaSave();
              const next = { ...current, arena: { ...prev, ruleset } };
              persistSave(next);
              return next;
            });
          }}
          onChallenge={(rival, ranked) => {
            setActiveArenaRival(rival);
            setActiveArenaRanked(ranked);
            setArenaOpen(false);
            setSave((current) => {
              const next = { ...current, mode: 'arena' as GameMode };
              persistSave(next);
              return next;
            });
            setScreen('battle');
          }}
          onClaimTier={(tierId) => {
            setSave((current) => {
              const prev = current.arena ?? emptyArenaSave();
              const tier = ARENA_TIERS.find((t) => t.id === tierId);
              if (!tier || prev.claimedTierRewards.includes(tierId) || prev.trophies < tier.minTrophies) return current;
              const next = {
                ...current,
                missions: current.missions
                  ? { ...current.missions, essence: current.missions.essence + tier.essenceReward }
                  : current.missions,
                arena: {
                  ...prev,
                  marks: prev.marks + tier.marksReward,
                  claimedTierRewards: [...prev.claimedTierRewards, tierId],
                },
              };
              persistSave(next);
              return next;
            });
            pushToast('Arena milestone claimed!', 'gold');
          }}
          onClose={() => setArenaOpen(false)}
        />
      )}
      {skillTreeOpen && (() => {
        const totalMedals = (save.missions?.unlockedMedals?.length ?? 0) + (save.shop?.keystoneSeals ?? 0);
        const spentMedals = (Object.keys(save.skillTrees?.byHero ?? {}) as CharacterId[]).reduce(
          (sum, h) => sum + spentOnHeroTree(save.skillTrees, h).medals,
          0,
        );
        const availableMedals = Math.max(0, totalMedals - spentMedals);
        return (
        <SkillTreeOverlay
          heroId={save.char}
          skillTrees={save.skillTrees ?? emptySkillTreeSave()}
          essence={save.missions?.essence ?? 0}
          medals={availableMedals}
          audio={audio}
          onUnlock={(heroId, nodeId) => {
            setSave((current) => {
              const prevTrees = current.skillTrees ?? emptySkillTreeSave();
              const node = getHeroSkillTree(heroId).find((n) => n.id === nodeId);
              const curEssence = current.missions?.essence ?? 0;
              const curTotalMedals = (current.missions?.unlockedMedals?.length ?? 0) + (current.shop?.keystoneSeals ?? 0);
              const curSpentMedals = (Object.keys(prevTrees.byHero) as CharacterId[]).reduce(
                (sum, h) => sum + spentOnHeroTree(prevTrees, h).medals,
                0,
              );
              const curAvailableMedals = Math.max(0, curTotalMedals - curSpentMedals);
              if (!node || !current.missions || !canUnlockNode(prevTrees, heroId, node, curEssence, curAvailableMedals)) {
                return current;
              }
              const cost = nextNodeCost(prevTrees, heroId, node);
              if (!cost) return current;
              const prevHero = prevTrees.byHero[heroId] ?? emptyHeroSkillTreeSave();
              const nextRank = (prevHero.ranks[nodeId] ?? 0) + 1;
              const nextHero = {
                ranks: { ...prevHero.ranks, [nodeId]: nextRank },
                activeKeystone: node.tier === 3 && !prevHero.activeKeystone ? nodeId : prevHero.activeKeystone,
              };
              const next = {
                ...current,
                missions: {
                  ...current.missions,
                  essence: curEssence - cost.essence,
                },
                skillTrees: {
                  byHero: { ...prevTrees.byHero, [heroId]: nextHero },
                },
              };
              persistSave(next);
              return next;
            });
            pushToast('Skill node unlocked!', 'gold');
          }}
          onEquipKeystone={(heroId, nodeId) => {
            setSave((current) => {
              const prevTrees = current.skillTrees ?? emptySkillTreeSave();
              const prevHero = prevTrees.byHero[heroId];
              if (!prevHero || (prevHero.ranks[nodeId] ?? 0) < 1) return current;
              const next = {
                ...current,
                skillTrees: {
                  byHero: {
                    ...prevTrees.byHero,
                    [heroId]: { ...prevHero, activeKeystone: nodeId },
                  },
                },
              };
              persistSave(next);
              return next;
            });
            pushToast('Keystone equipped');
          }}
          onResetHero={(heroId) => {
            setSave((current) => {
              const prevTrees = current.skillTrees ?? emptySkillTreeSave();
              const spent = spentOnHeroTree(prevTrees, heroId);
              if ((spent.essence === 0 && spent.medals === 0) || !current.missions) return current;
              const nextByHero = { ...prevTrees.byHero };
              delete nextByHero[heroId];
              const next = {
                ...current,
                missions: {
                  ...current.missions,
                  essence: current.missions.essence + spent.essence,
                },
                skillTrees: { byHero: nextByHero },
              };
              persistSave(next);
              return next;
            });
            pushToast('Skill tree reset — Essence refunded');
          }}
          onClose={() => setSkillTreeOpen(false)}
        />
        );
      })()}
      {shopOpen && (
        <ShopOverlay
          coins={save.coins ?? 0}
          essence={save.missions?.essence ?? 0}
          marks={save.arena?.marks ?? 0}
          shop={save.shop ?? emptyShopSave()}
          audio={audio}
          onBuyMarketGear={(offer) => {
            setSave((current) => {
              const curCoins = current.coins ?? 0;
              const prevShop = current.shop ?? emptyShopSave();
              if (curCoins < offer.coinPrice || prevShop.purchasedOfferIds.includes(offer.id)) return current;
              const prevEq = current.equipment ?? emptyEquipSave();
              const uid = `eq-${prevEq.nextUid}`;
              const next: SaveData = {
                ...current,
                coins: curCoins - offer.coinPrice,
                shop: {
                  ...prevShop,
                  purchasedOfferIds: [...prevShop.purchasedOfferIds, offer.id],
                },
                equipment: {
                  ...prevEq,
                  nextUid: prevEq.nextUid + 1,
                  inventory: [...prevEq.inventory, { uid, templateId: offer.templateId, level: 1 }],
                },
              };
              persistSave(next);
              return next;
            });
            pushToast('Gear purchased and sent to Armory!', 'gold');
          }}
          onRerollMarket={() => {
            setSave((current) => {
              const curCoins = current.coins ?? 0;
              const prevShop = current.shop ?? emptyShopSave();
              const cost = marketRerollCost(prevShop.rerollCount);
              if (cost === null || curCoins < cost) return current;
              const next: SaveData = {
                ...current,
                coins: curCoins - cost,
                shop: { ...prevShop, rerollCount: prevShop.rerollCount + 1 },
              };
              persistSave(next);
              return next;
            });
            pushToast('Market stock refreshed');
          }}
          onBuyEssencePouch={() => {
            setSave((current) => {
              const curCoins = current.coins ?? 0;
              if (curCoins < ESSENCE_POUCH_COIN_PRICE || !current.missions) return current;
              const next: SaveData = {
                ...current,
                coins: curCoins - ESSENCE_POUCH_COIN_PRICE,
                missions: {
                  ...current.missions,
                  essence: current.missions.essence + ESSENCE_POUCH_AMOUNT,
                },
              };
              persistSave(next);
              return next;
            });
            pushToast(`+${ESSENCE_POUCH_AMOUNT} Demon Essence`, 'gold');
          }}
          onBuyKeystoneSealCoins={() => {
            setSave((current) => {
              const curCoins = current.coins ?? 0;
              const prevShop = current.shop ?? emptyShopSave();
              const bought = prevShop.weeklyPurchases['market-seal'] ?? 0;
              if (bought >= KEYSTONE_SEAL_WEEKLY_CAP || curCoins < KEYSTONE_SEAL_COIN_PRICE) return current;
              const next: SaveData = {
                ...current,
                coins: curCoins - KEYSTONE_SEAL_COIN_PRICE,
                shop: {
                  ...prevShop,
                  keystoneSeals: prevShop.keystoneSeals + 1,
                  weeklyPurchases: { ...prevShop.weeklyPurchases, 'market-seal': bought + 1 },
                },
              };
              persistSave(next);
              return next;
            });
            pushToast('Keystone Seal acquired!', 'gold');
          }}
          hasLockedPet={PET_IDS.some((id) => !isPetUnlocked(save.pets, id))}
          onBuyPetFragments={() => {
            const previewTarget = targetFragmentPetForHero(save.char, save.pets);
            const boughtBefore = (save.shop ?? emptyShopSave()).weeklyPurchases['market-pet-frag'] ?? 0;
            if (!previewTarget || boughtBefore >= PET_FRAGMENT_BUNDLE_WEEKLY_CAP || (save.coins ?? 0) < PET_FRAGMENT_BUNDLE_COIN_PRICE) {
              return;
            }
            setSave((current) => {
              const curCoins = current.coins ?? 0;
              const prevShop = current.shop ?? emptyShopSave();
              const bought = prevShop.weeklyPurchases['market-pet-frag'] ?? 0;
              const target = targetFragmentPetForHero(current.char, current.pets);
              if (!target || bought >= PET_FRAGMENT_BUNDLE_WEEKLY_CAP || curCoins < PET_FRAGMENT_BUNDLE_COIN_PRICE) {
                return current;
              }
              const granted = grantPetFragments(current.pets, target, PET_FRAGMENT_BUNDLE_AMOUNT);
              const next: SaveData = {
                ...current,
                coins: curCoins - PET_FRAGMENT_BUNDLE_COIN_PRICE + granted.overflowCoins,
                pets: granted.nextPetSave,
                missions:
                  granted.overflowEssence > 0 && current.missions
                    ? { ...current.missions, essence: current.missions.essence + granted.overflowEssence }
                    : current.missions,
                shop: {
                  ...prevShop,
                  weeklyPurchases: { ...prevShop.weeklyPurchases, 'market-pet-frag': bought + 1 },
                },
              };
              persistSave(next);
              return next;
            });
            pushToast(`+${PET_FRAGMENT_BUNDLE_AMOUNT} ${PET_CONFIGS[previewTarget].name} fragments`, 'gold');
          }}
          onBuyGrandEssencePouch={() => {
            setSave((current) => {
              const curCoins = current.coins ?? 0;
              if (curCoins < GRAND_ESSENCE_POUCH_COIN_PRICE || !current.missions) return current;
              const next: SaveData = {
                ...current,
                coins: curCoins - GRAND_ESSENCE_POUCH_COIN_PRICE,
                missions: {
                  ...current.missions,
                  essence: current.missions.essence + GRAND_ESSENCE_POUCH_AMOUNT,
                },
              };
              persistSave(next);
              return next;
            });
            pushToast(`+${GRAND_ESSENCE_POUCH_AMOUNT} Demon Essence`, 'gold');
          }}
          onSellEssence={() => {
            setSave((current) => {
              const curEssence = current.missions?.essence ?? 0;
              if (curEssence < ESSENCE_SELL_AMOUNT || !current.missions) return current;
              const next: SaveData = {
                ...current,
                coins: (current.coins ?? 0) + ESSENCE_SELL_COIN_GAIN,
                missions: {
                  ...current.missions,
                  essence: curEssence - ESSENCE_SELL_AMOUNT,
                },
              };
              persistSave(next);
              return next;
            });
            pushToast(`+${ESSENCE_SELL_COIN_GAIN} Coins`, 'gold');
          }}
          onBuyGearCrate={() => {
            const rolled = rollGearCrateTemplate();
            const boughtBefore = (save.shop ?? emptyShopSave()).weeklyPurchases['market-crate'] ?? 0;
            if (boughtBefore >= GEAR_CRATE_WEEKLY_CAP || (save.coins ?? 0) < GEAR_CRATE_COIN_PRICE) return;
            setSave((current) => {
              const curCoins = current.coins ?? 0;
              const prevShop = current.shop ?? emptyShopSave();
              const bought = prevShop.weeklyPurchases['market-crate'] ?? 0;
              if (bought >= GEAR_CRATE_WEEKLY_CAP || curCoins < GEAR_CRATE_COIN_PRICE) return current;
              const prevEq = current.equipment ?? emptyEquipSave();
              const uid = `eq-${prevEq.nextUid}`;
              const next: SaveData = {
                ...current,
                coins: curCoins - GEAR_CRATE_COIN_PRICE,
                shop: {
                  ...prevShop,
                  weeklyPurchases: { ...prevShop.weeklyPurchases, 'market-crate': bought + 1 },
                },
                equipment: {
                  ...prevEq,
                  nextUid: prevEq.nextUid + 1,
                  inventory: [...prevEq.inventory, { uid, templateId: rolled.id, level: 1 }],
                },
              };
              persistSave(next);
              return next;
            });
            pushToast(`Crate opened: ${rolled.name}!`, 'gold');
          }}
          onBuyHeroTonic={() => {
            const hero = save.char;
            const curLevel = save.heroLevels?.[hero] ?? 1;
            const boughtBefore = (save.shop ?? emptyShopSave()).weeklyPurchases['market-tonic'] ?? 0;
            if (curLevel >= HERO_LEVEL_CAP || boughtBefore >= HERO_TONIC_WEEKLY_CAP || (save.coins ?? 0) < HERO_TONIC_COIN_PRICE) {
              return;
            }
            const preview = grantHeroXp(curLevel, save.heroXp?.[hero] ?? 0, HERO_TONIC_XP);
            setSave((current) => {
              const curCoins = current.coins ?? 0;
              const prevShop = current.shop ?? emptyShopSave();
              const bought = prevShop.weeklyPurchases['market-tonic'] ?? 0;
              const level = current.heroLevels?.[hero] ?? 1;
              if (bought >= HERO_TONIC_WEEKLY_CAP || level >= HERO_LEVEL_CAP || curCoins < HERO_TONIC_COIN_PRICE) return current;
              const granted = grantHeroXp(level, current.heroXp?.[hero] ?? 0, HERO_TONIC_XP);
              const next: SaveData = {
                ...current,
                coins: curCoins - HERO_TONIC_COIN_PRICE,
                heroLevels: { ...(current.heroLevels ?? {}), [hero]: granted.level },
                heroXp: { ...(current.heroXp ?? {}), [hero]: granted.xp },
                shop: {
                  ...prevShop,
                  weeklyPurchases: { ...prevShop.weeklyPurchases, 'market-tonic': bought + 1 },
                },
              };
              persistSave(next);
              return next;
            });
            pushToast(
              preview.levelsGained > 0
                ? `${CHARACTERS[hero].name} reached Lv ${preview.level}!`
                : `+${HERO_TONIC_XP} XP for ${CHARACTERS[hero].name}`,
              'gold',
            );
          }}
          heroAtCap={(save.heroLevels?.[save.char] ?? 1) >= HERO_LEVEL_CAP}
          heroName={CHARACTERS[save.char].name}
          onBuyKeystoneSealEssence={() => {
            setSave((current) => {
              const curEssence = current.missions?.essence ?? 0;
              const prevShop = current.shop ?? emptyShopSave();
              const bought = prevShop.weeklyPurchases['market-seal-essence'] ?? 0;
              if (bought >= KEYSTONE_SEAL_ESSENCE_WEEKLY_CAP || curEssence < KEYSTONE_SEAL_ESSENCE_PRICE || !current.missions) return current;
              const next: SaveData = {
                ...current,
                missions: { ...current.missions, essence: curEssence - KEYSTONE_SEAL_ESSENCE_PRICE },
                shop: {
                  ...prevShop,
                  keystoneSeals: prevShop.keystoneSeals + 1,
                  weeklyPurchases: { ...prevShop.weeklyPurchases, 'market-seal-essence': bought + 1 },
                },
              };
              persistSave(next);
              return next;
            });
            pushToast('Keystone Seal acquired!', 'gold');
          }}
          onBuyCoinTitle={(offer) => {
            setSave((current) => {
              const curCoins = current.coins ?? 0;
              const prevShop = current.shop ?? emptyShopSave();
              if (curCoins < offer.coinPrice || prevShop.unlockedShopTitles.includes(offer.titleId)) return current;
              const next: SaveData = {
                ...current,
                coins: curCoins - offer.coinPrice,
                shop: {
                  ...prevShop,
                  unlockedShopTitles: [...prevShop.unlockedShopTitles, offer.titleId],
                },
              };
              persistSave(next);
              return next;
            });
            pushToast(`Title unlocked: ${offer.label.replace('Title: ', '')}`, 'gold');
          }}
          onBuyArenaOffer={(offer) => {
            setSave((current) => {
              const prevArena = current.arena ?? emptyArenaSave();
              const prevShop = current.shop ?? emptyShopSave();
              if (prevArena.marks < offer.marksCost) return current;
              if (offer.titleId && prevShop.unlockedShopTitles.includes(offer.titleId)) return current;
              const bought = offer.weeklyCap ? (prevShop.weeklyPurchases[offer.id] ?? 0) : 0;
              if (offer.weeklyCap !== undefined && bought >= offer.weeklyCap) return current;
              const fragTarget = offer.fragmentGrant
                ? targetFragmentPetForHero(current.char, current.pets)
                : null;
              if (offer.fragmentGrant && !fragTarget) return current;
              const fragGrant = offer.fragmentGrant && fragTarget
                ? grantPetFragments(current.pets, fragTarget, offer.fragmentGrant)
                : null;
              const essenceDelta = (offer.essenceGrant ?? 0) + (fragGrant?.overflowEssence ?? 0);
              const next: SaveData = {
                ...current,
                coins: (current.coins ?? 0) + (offer.coinGrant ?? 0) + (fragGrant?.overflowCoins ?? 0),
                pets: fragGrant ? fragGrant.nextPetSave : current.pets,
                arena: { ...prevArena, marks: prevArena.marks - offer.marksCost },
                missions:
                  essenceDelta > 0 && current.missions
                    ? { ...current.missions, essence: current.missions.essence + essenceDelta }
                    : current.missions,
                shop: {
                  ...prevShop,
                  keystoneSeals: prevShop.keystoneSeals + (offer.kind === 'seal' ? 1 : 0),
                  unlockedShopTitles:
                    offer.titleId
                      ? [...prevShop.unlockedShopTitles, offer.titleId]
                      : prevShop.unlockedShopTitles,
                  weeklyPurchases:
                    offer.weeklyCap !== undefined
                      ? { ...prevShop.weeklyPurchases, [offer.id]: bought + 1 }
                      : prevShop.weeklyPurchases,
                },
              };
              persistSave(next);
              return next;
            });
            pushToast(`Exchanged: ${offer.label}`, 'gold');
          }}
          onClose={() => setShopOpen(false)}
        />
      )}
      {armoryOpen && (
        <ArmoryOverlay
          heroId={save.char}
          equipSave={save.equipment ?? emptyEquipSave()}
          essence={save.missions?.essence ?? 0}
          audio={audio}
          assets={assets}
          onEquip={(heroId, slot, uid) => {
            setSave((current) => {
              const prev = current.equipment ?? emptyEquipSave();
              const prevHeroSlots = { ...(prev.equippedByHero[heroId] ?? {}) };
              if (uid === null) delete prevHeroSlots[slot];
              else prevHeroSlots[slot] = uid;
              const next = {
                ...current,
                equipment: {
                  ...prev,
                  equippedByHero: { ...prev.equippedByHero, [heroId]: prevHeroSlots },
                },
              };
              persistSave(next);
              return next;
            });
          }}
          onUpgrade={(uid) => {
            setSave((current) => {
              const prev = current.equipment ?? emptyEquipSave();
              const target = prev.inventory.find((i) => i.uid === uid);
              const tpl = target ? getEquipTemplate(target.templateId) : undefined;
              const cost = target && tpl ? equipUpgradeCost(tpl.rarity, target.level) : null;
              const curEssence = current.missions?.essence ?? 0;
              if (!target || cost === null || curEssence < cost || !current.missions) return current;
              const next = {
                ...current,
                missions: { ...current.missions, essence: curEssence - cost },
                equipment: {
                  ...prev,
                  inventory: prev.inventory.map((i) => (i.uid === uid ? { ...i, level: i.level + 1 } : i)),
                },
              };
              persistSave(next);
              return next;
            });
          }}
          onSalvage={(uid) => {
            setSave((current) => {
              const prev = current.equipment ?? emptyEquipSave();
              const target = prev.inventory.find((i) => i.uid === uid);
              const tpl = target ? getEquipTemplate(target.templateId) : undefined;
              if (!target || !tpl || !current.missions) return current;
              const gain = equipSalvageValue(tpl.rarity, target.level);
              const next = {
                ...current,
                missions: { ...current.missions, essence: current.missions.essence + gain },
                equipment: {
                  ...prev,
                  inventory: prev.inventory.filter((i) => i.uid !== uid),
                },
              };
              persistSave(next);
              return next;
            });
          }}
          onSalvageCommons={() => {
            setSave((current) => {
              const prev = current.equipment ?? emptyEquipSave();
              if (!current.missions) return current;
              const equippedSet = new Set<string>();
              for (const slots of Object.values(prev.equippedByHero ?? {})) {
                if (!slots) continue;
                for (const u of Object.values(slots)) if (u) equippedSet.add(u);
              }
              let gain = 0;
              const keep = prev.inventory.filter((item) => {
                const tpl = getEquipTemplate(item.templateId);
                if (tpl?.rarity === 'common' && !equippedSet.has(item.uid)) {
                  gain += equipSalvageValue(tpl.rarity, item.level);
                  return false;
                }
                return true;
              });
              if (gain <= 0) return current;
              const next = {
                ...current,
                missions: { ...current.missions, essence: current.missions.essence + gain },
                equipment: { ...prev, inventory: keep },
              };
              persistSave(next);
              return next;
            });
          }}
          onClose={() => setArmoryOpen(false)}
        />
      )}
      {statsOpen && (
        <Suspense fallback={null}>
        <StatsAllocationOverlay
          char={save.char}
          initial={heroAllocationFor(save.heroAllocations, save.char)}
          totalPoints={earnedStatPointsFor(save.chapterStars)}
          heroLevel={save.heroLevels?.[save.char] ?? 1}
          onConfirm={(next: HeroStatAllocation) => {
            updateSave({
              heroAllocations: {
                ...(save.heroAllocations ?? {}),
                [save.char]: next,
              },
            });
          }}
          onClose={() => setStatsOpen(false)}
          onUiCue={handleUiCue}
        />
        </Suspense>
      )}
      {settingsOpen && (
        <Suspense fallback={null}>
        <SettingsOverlay
          audio={save.audio}
          onUiCue={handleUiCue}
          graphics={save.graphics}
          keybindings={save.keybindings}
          touchOverlay={save.touchOverlay}
          showTouchKeyHints={save.showTouchKeyHints}
          initialTab={settingsTab}
          onClose={closeSettings}
          onChangeAudio={updateAudioSettings}
          onChangeGraphics={updateGraphicsSettings}
          onChangeKeybindings={updateKeybindings}
          onChangeTouchOverlay={updateTouchOverlay}
          onChangeShowTouchKeyHints={updateShowTouchKeyHints}
          autoFullscreen={save.autoFullscreen !== false}
          onChangeAutoFullscreen={(next) => updateSave({ autoFullscreen: next })}
          onResetSave={reset}
          onEditTouchLayout={openTouchLayoutEditor}
          onPreviewSfx={(kind) => audio.previewSfx(kind)}
          onPreviewVoice={() => audio.playVoice('select')}
          activePreviewScene={previewMusicScene}
          onPreviewScene={setPreviewMusicScene}
        />
        </Suspense>
      )}
      {battleEditingTouchLayout && screen === 'battle' && (
        <div className="touch-editor-live-overlay">
          <Suspense fallback={null}>
            <TouchLayoutEditorBar
              layout={effectiveTouchLayout}
              onUiCue={handleUiCue}
              selectedCluster={selectedTouchCluster}
              onSelectCluster={setSelectedTouchCluster}
              selectedButton={selectedTouchButton}
              onSelectButton={setSelectedTouchButton}
              collapsed={touchEditorCollapsed}
              onToggleCollapsed={() => setTouchEditorCollapsed((prev) => !prev)}
              onChangeLayout={updateTouchLayout}
              onDone={closeBattleTouchEditor}
              profiles={save.touchLayoutProfiles}
              activeProfileId={effectiveTouchProfile.id}
              onSwitchProfile={switchTouchProfile}
              onCreateProfile={createTouchProfile}
              onDeleteProfile={deleteTouchProfile}
              onRenameProfile={renameTouchProfile}
              heroLabel={CHARACTERS[save.char]?.name ?? null}
              heroAssigned={save.touchLayoutByHero[save.char] === effectiveTouchProfile.id}
              onToggleHeroAssign={toggleHeroTouchProfile}
            />
          </Suspense>
        </div>
      )}
      {editingTouchLayout && (
        <div
          className="battle-screen show-touch-overlay touch-layout-preview-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Customize touch controls layout"
        >
          <div className="touch-preview-backdrop" />
          <div className="touch-preview-stage">
            <Suspense fallback={null}>
            <TouchLayoutEditorBar
              layout={effectiveTouchLayout}
              onUiCue={handleUiCue}
              selectedCluster={selectedTouchCluster}
              onSelectCluster={setSelectedTouchCluster}
              selectedButton={selectedTouchButton}
              onSelectButton={setSelectedTouchButton}
              collapsed={touchEditorCollapsed}
              onToggleCollapsed={() => setTouchEditorCollapsed((prev) => !prev)}
              onChangeLayout={updateTouchLayout}
              onDone={() => {
                setSelectedTouchButton(null);
                setEditingTouchLayout(false);
                setTouchEditorCollapsed(false);
              }}
              profiles={save.touchLayoutProfiles}
              activeProfileId={effectiveTouchProfile.id}
              onSwitchProfile={switchTouchProfile}
              onCreateProfile={createTouchProfile}
              onDeleteProfile={deleteTouchProfile}
              onRenameProfile={renameTouchProfile}
              heroLabel={CHARACTERS[save.char]?.name ?? null}
              heroAssigned={save.touchLayoutByHero[save.char] === effectiveTouchProfile.id}
              onToggleHeroAssign={toggleHeroTouchProfile}
            />
            <TouchControls
              char={save.char}
              onUiCue={handleUiCue}
              active
              editing
              keybindings={save.keybindings}
              showKeyHints={save.showTouchKeyHints}
              layout={effectiveTouchLayout}
              selectedCluster={selectedTouchCluster}
              onSelectCluster={setSelectedTouchCluster}
              selectedButton={selectedTouchButton}
              onSelectButton={setSelectedTouchButton}
              onChangeLayout={updateTouchLayout}
              onEditDragStart={handleTouchEditDragStart}
              onEditDragEnd={handleTouchEditDragEnd}
            />
            </Suspense>
          </div>
        </div>
      )}
      {transitionSeq > 0 && (
        <div key={`tx-${transitionSeq}`} className="screen-transition-veil" aria-hidden="true" />
      )}
      <LandscapeGate />
      <ToastHost toasts={appToasts} />
    </div>
  );
}
