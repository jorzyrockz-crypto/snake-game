import { useCallback, useEffect, useRef, useState } from 'react';
import type { AudioManager } from '../audio';
import { assetUrl, isLowMemoryDevice, type AssetLibrary } from '../game/assets';
import { IN_APP_BACK_EVENT } from './TouchSafeguardHost';
import { buildHeroControls, resolveTouchOverlay, touchCapableDevice, type TouchButtonSlotId, type TouchClusterId, type TouchLayoutConfig, type TouchOverlayMode } from '../game/controls';
import { menuAmbientParticlesMode, type GraphicsSettings } from '../game/graphicsSettings';
import { formatKeyLabel, type Keybindings } from '../game/keybindings';
import { ABYSS_WAVE_COUNT, BOSS_ATLASES, BOSS_RUSH_FIGHTS, CHARACTERS, DEATH_ANIM_MS, HERO_SKILL_IDS, STORY_CHAPTERS, backdropForStage, bossForBossRush, goalFor, stageContentFor } from '../game/config';
import { DIFFICULTY_CONFIG, rankFor, type DifficultyId } from '../game/difficulty';
import { createGameState, hudForState, resultForState, stageForState } from '../game/simulation';
import { GameRuntime, type RuntimePerfStats } from '../game/runtime';
import { drawCharacterPreview } from '../game/renderer';
import type { HeroStatAllocation } from '../game/statUpgrades';
import type { EpisodePart } from '../game/episodes';
import type { MissionSnapshot } from '../game/missions';
import type { PetId } from '../game/pets';
import type { EquipStatBonuses, EquipTemplate } from '../game/equipment';
import { emptyArenaSave, type ArenaRivalProfile, type ArenaRuleset, type ArenaSaveState } from '../game/arena';
import { arenaDecodeEntries } from '../game/arenaDecode';
import type { SkillTreeBonuses } from '../game/skillTree';
import type { CharacterId, GameMode, HudSnapshot, RunResult } from '../game/types';
import { SettingsButton } from './SettingsButton';
import { DesktopCanvasHUD } from './DesktopCanvasHUD';
import { MobileHUD } from './MobileHUD';
import { TouchControls } from './TouchControls';
import { DifficultyUnlockOverlay, type UnlockableDifficulty } from './DifficultyUnlockOverlay';
import { AbyssUnlockOverlay } from './AbyssUnlockOverlay';
import { ResultsScreen } from './ResultsScreen';
import { StageLoadingScreen, stageDecodeEntries } from './StageLoadingScreen';
import { ArenaVsLoadingScreen } from './ArenaVsLoadingScreen';
import '../styles/editorial-pause.css';
import { useFullscreen } from '../useFullscreen';

function HeroFace({ id, assets }: { id: CharacterId; assets: AssetLibrary }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    drawCharacterPreview(ctx, id, assets, 0, 'bust');
  }, [id, assets]);
  return (
    <canvas
      ref={ref}
      width={120}
      height={120}
      aria-hidden
      style={{
        width: '30px',
        height: '30px',
        borderRadius: '50%',
        flexShrink: 0,
        background: 'rgba(255, 255, 255, 0.06)',
        boxShadow: 'inset 0 0 0 1px rgba(255, 255, 255, 0.14)',
      }}
    />
  );
}

interface BattleScreenProps {
  char: CharacterId;
  mode: GameMode;
  difficulty: DifficultyId;
  initialChapter?: number;
  episodePart?: EpisodePart;
  statAllocation?: HeroStatAllocation;
  assets: AssetLibrary;
  audio: AudioManager;
  muted: boolean;
  /** The app-wide settings dialog is open on top of this battle. */
  settingsOpen: boolean;
  onOpenSettings: (tab?: 'audio' | 'graphics' | 'controls') => void;
  graphicsSettings: GraphicsSettings;
  keybindings: Keybindings;
  touchOverlay: TouchOverlayMode;
  showTouchKeyHints: boolean;
  touchLayout: TouchLayoutConfig;
  onChangeTouchLayout: (next: TouchLayoutConfig) => void;
  onEditTouchLayout: () => void;
  /** Live in-battle layout editing (editor bar overlaid by the app shell). */
  touchEditing?: boolean;
  selectedTouchCluster?: TouchClusterId;
  onSelectTouchCluster?: (id: TouchClusterId) => void;
  selectedTouchButton?: TouchButtonSlotId | null;
  onSelectTouchButton?: (slot: TouchButtonSlotId | null) => void;
  onTouchEditDragStart?: () => void;
  onTouchEditDragEnd?: () => void;
  survivalBestScore?: number;
  survivalBestWave?: number;
  onToggleMute: () => void;
  onExit: () => void;
  onRunEnd: (result: RunResult) => void;
  onRecordHeroLevel?: (char: CharacterId, level: number) => void;
  /** Banks collected mid-run Sakura Mon coins when leaving early or replaying. */
  onBankCoins?: (coins: number) => void;
  onStoryChapterClear?: (
    difficulty: DifficultyId,
    chapter: number,
    stars: number,
    episodePart?: EpisodePart,
  ) => { unlocked: DifficultyId | null; abyssUnlocked: boolean };
  onEnterUnlockedDifficulty?: (difficulty: UnlockableDifficulty) => void;
  onEnterAbyss?: () => void;
  onBossMusicChange?: (active: boolean, phase: 1 | 2) => void;
  levelMission?: MissionSnapshot | null;
  onClaimMission?: (missionId: string) => void;
  unspentStatPoints?: number;
  petOverride?: { id: PetId | null; rank: number };
  equipBonuses?: EquipStatBonuses;
  equipSpecials?: string[];
  droppedItems?: EquipTemplate[];
  /** Exact total rewards banked at run end (incl. equipment bonuses & overflow). */
  lastRunRewards?: { coins: number; essence: number } | null;
  companionLoot?: {
    char: CharacterId;
    xp: number;
    coins: number;
    essence: number;
    wonGear: Array<{ name: string; winner: CharacterId }>;
  } | null;
  /** Optional offline AI companion hero fighting alongside the player in Story mode. */
  storySupport?: { char: CharacterId; rosterLevel?: number } | null;
  arenaRival?: ArenaRivalProfile | null;
  arenaRuleset?: ArenaRuleset;
  arenaSave?: ArenaSaveState;
  arenaRanked?: boolean;
  onArenaResult?: (won: boolean) => void;
  skillTreeBonuses?: SkillTreeBonuses;
  heroProgress?: { level?: number; xp?: number; maxRosterLevel?: number };
  onHeroProgress?: (level: number, xp: number) => void;
  onExitDungeon?: (fromChapter: number, episodePart?: EpisodePart) => void;
}

/**
 * Latches true once any real touch input is observed during this session so
 * hybrid devices (tablet + keyboard case, phone + Bluetooth keyboard, ChromeOS)
 * keep touch controls mounted across battles even when a keyboard/mouse is used.
 */
let sessionTouchSeen = false;

function hasTouchInput(): boolean {
  if (typeof window === 'undefined') return false;
  if (sessionTouchSeen) return true;
  // Any touch capability counts, not just a coarse primary pointer: a phone
  // with a Bluetooth keyboard or a touchscreen laptop reports a fine primary
  // pointer, and must still mount the touch overlay under the default
  // `auto` setting. Once real touch input occurs, sessionTouchSeen latches
  // touch mode on for the rest of the session — mouse/keyboard never unset
  // it, so the overlay cannot vanish mid-battle on hybrid devices.
  return touchCapableDevice(
    window.matchMedia('(pointer: coarse)').matches,
    typeof navigator === 'undefined' ? 0 : navigator.maxTouchPoints,
  );
}

function initialSnapshot(char: CharacterId, mode: GameMode, difficulty: DifficultyId, initialChapter = 1): HudSnapshot {
  return hudForState(createGameState(char, mode, difficulty, true, initialChapter));
}

/**
 * The modes that enter the game through their own menu panel — Survival's arena
 * ladder and Boss Rush's gauntlet rail — hold that entry's decode before the run
 * starts. They must therefore not then sit behind the entrance card, and must not
 * start paused: the arena is already ready to play.
 */
export function entryArrivesDecoded(mode: GameMode): boolean {
  return mode === 'survival' || mode === 'bossRush';
}

export function BattleScreen({
  char,
  mode,
  difficulty,
  initialChapter = 1,
  episodePart,
  statAllocation,
  assets,
  audio,
  muted,
  settingsOpen,
  onOpenSettings,
  graphicsSettings,
  keybindings,
  touchOverlay,
  showTouchKeyHints,
  touchLayout,
  onChangeTouchLayout,
  onEditTouchLayout,
  touchEditing = false,
  selectedTouchCluster,
  onSelectTouchCluster,
  selectedTouchButton,
  onSelectTouchButton,
  onTouchEditDragStart,
  onTouchEditDragEnd,
  survivalBestScore = 0,
  survivalBestWave = 0,
  onToggleMute,
  onExit,
  onRunEnd,
  onStoryChapterClear,
  onRecordHeroLevel,
  onBankCoins,
  onEnterUnlockedDifficulty,
  onEnterAbyss,
  onBossMusicChange,
  levelMission = null,
  onClaimMission,
  unspentStatPoints = 0,
  petOverride,
  equipBonuses,
  equipSpecials,
  droppedItems = [],
  lastRunRewards = null,
  companionLoot = null,
  storySupport = null,
  arenaRival = null,
  arenaRuleset,
  arenaSave,
  arenaRanked = true,
  onArenaResult,
  skillTreeBonuses,
  heroProgress,
  onHeroProgress,
  onExitDungeon,
}: BattleScreenProps) {
  const arenaReportedRef = useRef(false);
  const shellRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const runtimeRef = useRef<GameRuntime | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recordedChapterRef = useRef<string>('');
  /** Pending hand-off from the death row to the results overlay. */
  const resultTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const stageClearBankedRef = useRef(false);
  /** True while the death row is playing and the report has not taken over. */
  const [dying, setDying] = useState(false);
  const { isFullscreen, supported: canFullscreen, toggleFullscreen } = useFullscreen(shellRef, canvasRef);
  const [snapshot, setSnapshot] = useState<HudSnapshot>(() => initialSnapshot(char, mode, difficulty, initialChapter));
  const [paused, setPaused] = useState(false);
  const [fps, setFps] = useState<number | null>(null);
  const [frameCost, setFrameCost] = useState<{ simMs: number; drawMs: number } | null>(null);
  // Deep-perf panel writes straight to the DOM (no React state): the panel
  // must not perturb the frame budget it measures, and BattleScreen
  // re-renders are not free on low-tier phones. Same pattern as HUD fast values.
  const perfPanelRef = useRef<HTMLDivElement>(null);
  const formatPerfStats = (s: RuntimePerfStats): string =>
    `preset ${s.preset} · degrade L${s.degradeLevel} · cap ${s.frameCap}fps\nbacking ${s.backingW}×${s.backingH} · scale ${s.renderScale}× dpr≤${s.dprCap}${s.glowEnabled ? ' · glow on' : ''}\n${s.enemies} foes · ${s.particles} particles · ${s.effects} fx · ${s.texts} texts\nframe p95 ${s.p95Ms.toFixed(0)}ms · worst ${s.worstMs.toFixed(0)}ms · other ≈${s.otherMs.toFixed(0)}ms\nassets ${s.assetsLoaded} loaded · ${s.assetsInflight} loading · ${s.elapsedSec.toFixed(0)}s`;
  // Rolling perf log (4 samples/s while Show FPS is on) so a dip can be
  // captured and shared with one tap instead of a mid-fight screenshot.
  const perfLogRef = useRef<string[]>([]);
  const formatPerfLogLine = (s: RuntimePerfStats): string =>
    `t=${s.elapsedSec.toFixed(1)}s preset=${s.preset} L${s.degradeLevel} cap${s.frameCap} backing=${s.backingW}x${s.backingH} sim=${s.simMs.toFixed(1)} draw=${s.drawMs.toFixed(1)} other=${s.otherMs.toFixed(0)} p95=${s.p95Ms.toFixed(0)} worst=${s.worstMs.toFixed(0)} foes=${s.enemies} parts=${s.particles} fx=${s.effects} texts=${s.texts} assets=${s.assetsLoaded}/${s.assetsInflight}`;
  const buildPerfReport = () => {
    const now = runtimeRef.current?.getPerfStats() ?? null;
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { effectiveType?: string; saveData?: boolean } };
    const runtime = runtimeRef.current;
    return {
      report: 'Shadow Breath Low-End Device Performance Report',
      schemaVersion: 1,
      capturedAt: new Date().toISOString(),
      device: {
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        language: navigator.language,
        hardwareConcurrency: navigator.hardwareConcurrency ?? null,
        deviceMemoryGb: nav.deviceMemory ?? null,
        connectionType: nav.connection?.effectiveType ?? null,
        saveData: nav.connection?.saveData ?? null,
        screen: { width: window.screen.width, height: window.screen.height, pixelRatio: window.devicePixelRatio },
        viewport: { width: window.innerWidth, height: window.innerHeight },
        touchPoints: navigator.maxTouchPoints,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      },
      session: {
        mode,
        chapter: runtime?.state.chapter ?? null,
        wave: runtime?.state.wave ?? null,
        bossSpawned: runtime?.state.bossSpawned ?? false,
        bossDefeated: runtime?.state.bossDefeated ?? false,
        sampleIntervalMs: 250,
        sampleCount: perfLogRef.current.length,
        sampleWindowSeconds: perfLogRef.current.length / 4,
      },
      current: now,
      samples: [...perfLogRef.current],
      notes: [
        'Samples are collected at 4 per second while Show FPS is enabled.',
        'The browser may hide the exact GPU model.',
        'Capture separate reports during normal combat and a boss ultimate for workload comparison.',
      ],
    };
  };
  const buildPerfLogText = (): string => {
    const report = buildPerfReport();
    return [
      report.report,
      'captured: ' + report.capturedAt,
      'device: ' + report.device.userAgent,
      'platform: ' + report.device.platform + ' · RAM hint: ' + (report.device.deviceMemoryGb ?? 'unknown') + 'GB · CPU threads: ' + (report.device.hardwareConcurrency ?? 'unknown'),
      'screen: ' + report.device.screen.width + 'x' + report.device.screen.height + ' dpr=' + report.device.screen.pixelRatio + ' · viewport: ' + report.device.viewport.width + 'x' + report.device.viewport.height + ' · touch=' + report.device.touchPoints,
      'scenario: mode=' + report.session.mode + ' chapter=' + (report.session.chapter ?? '?') + ' wave=' + (report.session.wave ?? '?') + ' bossSpawned=' + report.session.bossSpawned + ' bossDefeated=' + report.session.bossDefeated,
      report.current
        ? 'current: preset=' + report.current.preset + ' backing=' + report.current.backingW + 'x' + report.current.backingH + ' degrade=L' + report.current.degradeLevel + ' cap=' + report.current.frameCap + 'fps scale=' + report.current.renderScale + ' dprCap=' + report.current.dprCap + ' glow=' + report.current.glowEnabled
        : 'current: (runtime unavailable)',
      'samples: ' + report.session.sampleCount + ' at 4/s (~' + report.session.sampleWindowSeconds.toFixed(1) + 's retained; max ~3 min)',
      '---',
      ...report.samples,
    ].join('\n');
  };
  const downloadPerfReportJson = (event: { currentTarget: HTMLButtonElement }) => {
    const blob = new Blob([JSON.stringify(buildPerfReport(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'shadow-breath-performance-report.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    flashButton(event.currentTarget, 'JSON saved ✓');
  };
  const flashButton = (button: HTMLButtonElement, text: string) => {
    const restore = button.textContent;
    button.textContent = text;
    window.setTimeout(() => {
      button.textContent = restore;
    }, 1600);
  };
  const copyPerfLog = async (event: { currentTarget: HTMLButtonElement }) => {
    try {
      await navigator.clipboard.writeText(buildPerfLogText());
      flashButton(event.currentTarget, 'Copied ✓');
    } catch {
      flashButton(event.currentTarget, 'Copy failed');
    }
  };
  const downloadPerfLog = (event: { currentTarget: HTMLButtonElement }) => {
    const blob = new Blob([buildPerfLogText()], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'shadow-breath-perf-log.txt';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    flashButton(event.currentTarget, 'Saved ✓');
  };
  const perfLogButtonStyle = {
    padding: '6px 10px',
    borderRadius: 999,
    border: '1px solid rgba(255,255,255,0.2)',
    background: 'rgba(8,12,24,0.85)',
    color: '#8de7ff',
    fontSize: 11,
    fontWeight: 700,
    cursor: 'pointer',
  };
  useEffect(() => {
    if (mode !== 'arena' || !snapshot.dojoDuelResult || arenaReportedRef.current) return;
    arenaReportedRef.current = true;
    onArenaResult?.(snapshot.dojoDuelResult === 'win');
  }, [mode, snapshot.dojoDuelResult, onArenaResult]);
  const [result, setResult] = useState<RunResult | null>(null);
  const [unlockedDifficulty, setUnlockedDifficulty] = useState<DifficultyId | null>(null);
  const [unlockOverlayVisible, setUnlockOverlayVisible] = useState(false);
  const [unlockOverlayDismissed, setUnlockOverlayDismissed] = useState(false);
  // The Abyss is the Story's last step: it is queued by the sixth Hell clear, not
  // by Hell unlocking, and it waits for the Hell overlay if both are on screen.
  const [abyssOverlayVisible, setAbyssOverlayVisible] = useState(false);
  const [abyssOverlayDismissed, setAbyssOverlayDismissed] = useState(false);
  const [abyssQueued, setAbyssQueued] = useState(false);
  const [toast, setToast] = useState('');
  // Dojo toggle buttons read runtime state during render, but onHud suppresses
  // re-renders outside stage transitions — bump this on dojo clicks so the
  // active (gold) highlight updates immediately instead of looking dead.
  const [, setDojoTick] = useState(0);
  const [dojoHeroPickerOpen, setDojoHeroPickerOpen] = useState(false);
  const [dojoOpponentPickerOpen, setDojoOpponentPickerOpen] = useState(false);
  // Collapsed = header strip only (DOJO ▸), controls hidden — the full card
  // covers a large chunk of the arena on small screens.
  const [dojoCollapsed, setDojoCollapsed] = useState(false);
  const [dojoTop, setDojoTop] = useState<number | null>(null);
  const [showLayoutHint, setShowLayoutHint] = useState(false);
  const [touchMode, setTouchMode] = useState(hasTouchInput);
  const touchModeRef = useRef(touchMode);
  const snapshotRef = useRef(snapshot);
  const [pendingStage, setPendingStage] = useState<number | null>(
    entryArrivesDecoded(mode) ? null : initialChapter,
  );
  const [fightFlashKey, setFightFlashKey] = useState(0);
  const [showFightFlash, setShowFightFlash] = useState(false);
  // The loading hold pauses the sim internally (runtime.setPaused) — that is
  // NOT a user pause. The pause overlay sits at z-index 65, above the loading
  // card's 60, so raw `paused` must never drive user-facing pause UI while
  // the loading card is up or it covers (hijacks) the loading screen.
  const userPaused = paused && pendingStage === null;
  const prevStageRef = useRef(initialChapter);
  const pendingRef = useRef(true);
  const prefetchedStageRef = useRef(0);

  const restoreCanvasFocus = useCallback(() => {
    canvasRef.current?.focus({ preventScroll: true });
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), 1700);
  }, []);

  // Park the Dojo card directly below the hero plate instead of a fixed
  // 88px offset: plate height grows with viewport-width clamps (ultrawide)
  // and differs between desktop/mobile HUDs, so a fixed top let the
  // collapsed DOJO pill cover the portrait + name. Measured in shell CSS px
  // (rect / shell scale) so transforms/zoom can't skew it.
  useEffect(() => {
    if (mode !== 'training') return undefined;
    const shell = shellRef.current;
    if (!shell) return undefined;
    const measure = () => {
      const hero = shell.querySelector<HTMLElement>('.desktop-hero-card, .mobile-hero-hud');
      if (!hero) return;
      const shellRect = shell.getBoundingClientRect();
      const scale = shell.offsetWidth > 0 ? shellRect.width / shell.offsetWidth : 1;
      const top = (hero.getBoundingClientRect().bottom - shellRect.top) / Math.max(scale, 0.01) + 10;
      setDojoTop((prev) => {
        const next = Math.round(top);
        return prev === next ? prev : next;
      });
    };
    measure();
    const hero = shell.querySelector<HTMLElement>('.desktop-hero-card, .mobile-hero-hud');
    const observer = hero ? new ResizeObserver(measure) : null;
    if (hero && observer) observer.observe(hero);
    window.addEventListener('resize', measure);
  return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [mode, touchMode]);

  // One-time editor discoverability hint: first time a touch player pauses.
  useEffect(() => {
    if (!userPaused || !touchMode) return;
    let seen: boolean;
    try {
      seen = window.localStorage.getItem('sb.touchLayoutHintSeen') === '1';
    } catch {
      seen = true;
    }
    if (seen) {
      setShowLayoutHint(false);
      return;
    }
    setShowLayoutHint(true);
    try {
      window.localStorage.setItem('sb.touchLayoutHintSeen', '1');
    } catch {
      // Storage unavailable — hint simply reappears next pause.
    }
  }, [userPaused, touchMode]);

  useEffect(() => {
    const primaryPointer = window.matchMedia('(pointer: coarse)');
    const applyTouchMode = (next: boolean) => {
      touchModeRef.current = next;
      setTouchMode(next);
    };
    const updateTouchMode = () => {
      applyTouchMode(hasTouchInput());
    };
    const latchTouch = () => {
      sessionTouchSeen = true;
      if (!touchModeRef.current) applyTouchMode(true);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'touch') latchTouch();
    };
    updateTouchMode();
    primaryPointer.addEventListener('change', updateTouchMode);
    window.addEventListener('touchstart', latchTouch, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
  return () => {
      primaryPointer.removeEventListener('change', updateTouchMode);
      window.removeEventListener('touchstart', latchTouch);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  useEffect(() => {
    const app = document.getElementById('app');
    app?.classList.toggle('battle-touch-mode', touchMode);
    document.body.classList.toggle('battle-touch-active', touchMode);
  return () => {
      app?.classList.remove('battle-touch-mode');
      document.body.classList.remove('battle-touch-active');
    };
  }, [touchMode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const runtime = new GameRuntime(canvas, char, mode, assets, audio, {
      onHud: (nextSnapshot) => {
        // Both DesktopCanvasHUD and MobileHUD update fast-changing values via
        // rAF refs/CSS vars. Only trigger React state updates on stage or clear transitions.
        const current = snapshotRef.current;
        if (current.char === nextSnapshot.char
          && current.mode === nextSnapshot.mode
          && current.stage === nextSnapshot.stage
          && current.stageCleared === nextSnapshot.stageCleared
          && current.dojoDuelResult === nextSnapshot.dojoDuelResult
          && current.dojoCountdownActive === nextSnapshot.dojoCountdownActive
          && (current.ally?.downed ?? false) === (nextSnapshot.ally?.downed ?? false)
          && Math.round(current.ally?.hp ?? 0) === Math.round(nextSnapshot.ally?.hp ?? 0)
          && Math.ceil(current.ally?.assistCd ?? 0) === Math.ceil(nextSnapshot.ally?.assistCd ?? 0)
          && current.ally?.stance === nextSnapshot.ally?.stance
          && current.ally?.autoAssist === nextSnapshot.ally?.autoAssist) return;
        snapshotRef.current = nextSnapshot;
        setSnapshot(nextSnapshot);
        // A duel intro/count-in just started: close the hero selection
        // panels so the camera pan and the count stay unobstructed.
        if (nextSnapshot.dojoCountdownActive && !current.dojoCountdownActive) {
          setDojoCollapsed(true);
          setDojoOpponentPickerOpen(false);
          setDojoHeroPickerOpen(false);
        }
      },
      onPause: setPaused,
      onResult: (nextResult) => {
        // Capture the final values for the results report before the runtime
        // continues its slow HUD notifications.
        if (runtimeRef.current) {
          const finalSnapshot = hudForState(runtimeRef.current.state);
          snapshotRef.current = finalSnapshot;
          setSnapshot(finalSnapshot);
        }
        setPaused(false);
        onRunEnd(nextResult);
        // Defeat: let the death row play out on the canvas before the results
        // overlay covers it (the runtime keeps painting for exactly this long).
        // A cleared stage goes straight to its report.
        if (nextResult.victory) {
          setResult(nextResult);
        } else {
          if (resultTimerRef.current !== undefined) clearTimeout(resultTimerRef.current);
          setDying(true);
          resultTimerRef.current = window.setTimeout(() => {
            resultTimerRef.current = undefined;
            setDying(false);
            setResult(nextResult);
          }, DEATH_ANIM_MS);
        }
      },
      onToast: showToast,
      onFps: (value, detail) => {
        setFps(value);
        if (detail) setFrameCost(detail);
      },
    }, difficulty, initialChapter, statAllocation, episodePart, petOverride, equipBonuses, equipSpecials, arenaRival ?? undefined, arenaRuleset, skillTreeBonuses, heroProgress, mode === 'story' ? storySupport : null);
    runtimeRef.current = runtime;
    // Optional per-hero state sheet (hurt / knockback / jump / death). Loaded on
    // demand so it never competes with the boot block, and only for the hero
    // actually being played.
    void assets.ensureHeroStateAtlas(char);
    if (mode === 'story' && storySupport && storySupport.char !== char) {
      void assets.ensureHeroStateAtlas(storySupport.char);
    }
    // Low-memory devices: a fight only draws this hero, so drop the other
    // six heroes' atlases (~17 MB decoded each at 2048²) before the stage
    // art decodes. No-op on desktop. The menu's portrait self-heal and the
    // Dojo clone draws re-request from the SW cache when needed again.
    assets.releaseInactiveHeroAtlases(
      mode === 'story' && storySupport && storySupport.char !== char
        ? [char, storySupport.char]
        : char,
    );
    // The opening lord's body sheet (and the Awakened Form, for the sovereign) is
    // requested before the first frame. Otherwise a fight starts on the procedural
    // stand-in until the first draw's self-heal lands, and on low-memory devices
    // that is every lord after Chapter 1.
    const openingLord = mode === 'bossRush' ? bossForBossRush(1) : stageContentFor(initialChapter).boss;
    const openingAtlas = BOSS_ATLASES[openingLord];
    void assets.ensureLoaded(openingAtlas.asset);
    if (openingAtlas.phase3) void assets.ensureLoaded(openingAtlas.phase3.asset);
    runtime.setKeybindings(keybindings);
    runtime.setGraphicsSettings(graphicsSettings);
    runtime.start();
    setDojoTick((tick) => tick + 1);
    canvas.focus();
  return () => {
      if (resultTimerRef.current !== undefined) {
        clearTimeout(resultTimerRef.current);
        resultTimerRef.current = undefined;
      }
      setDying(false);
      runtime.destroy();
      if (runtimeRef.current === runtime) runtimeRef.current = null;
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [assets, audio, char, difficulty, initialChapter, mode, onRunEnd, showToast]);

  // The state sheet is ~16.8 MB of decoded RGBA and nothing outside this battle
  // reads it, so it is held for exactly as long as this screen is mounted. Its
  // own effect with only [assets, char] as dependencies: the creation effect
  // above re-runs when its callbacks change identity, and releasing the art
  // mid-fight would drop the hero back to the base sheet. Battle-only sheets
  // (boss/enemy/VFX/backdrop art) go with it on mobile-class devices:
  // unloadBattleAssets closes their ImageBitmaps so the menu does not inherit
  // a stage's worth of decoded RGBA. It is a no-op on desktop.
  useEffect(() => () => {
    assets.releaseHeroStateAtlas(char);
    assets.unloadBattleAssets();
  }, [assets, char]);

  // Hold the AssetLibrary foreground gate for the whole fight so background
  // preload (later stages' waves) parks during combat instead of decoding
  // into the frame budget. Its own [assets]-only effect for the same reason
  // as the state-sheet hold above: the runtime creation effect can re-run
  // when its callbacks change identity, and the gate must stay held (and
  // balanced) across the fight regardless.
  useEffect(() => {
    assets.acquireForeground();
    return () => assets.releaseForeground();
  }, [assets]);

  // Edge swipe-right / Android Back toggles Pause safely instead of closing the run
  useEffect(() => {
    const onInAppBack = (event: Event) => {
      event.preventDefault();
      if (result) return;
      if (pendingStage !== null) {
        onExit();
        return;
      }
      if (touchEditing) return;
      runtimeRef.current?.togglePause();
    };
    window.addEventListener(IN_APP_BACK_EVENT, onInAppBack);
  return () => window.removeEventListener(IN_APP_BACK_EVENT, onInAppBack);
  }, [onExit, pendingStage, result, touchEditing]);

  // First frame of a run: the loading card can give up on a cold cache (two
  // attempts, then it lets you in rather than stranding you), and a file that
  // failed stays failed for the whole fight unless someone asks again. Ask now,
  // in the first frame, so the fallback slabs are replaced as soon as the bytes
  // land instead of lasting the chapter. On a warm cache this resolves instantly.
  useEffect(() => {
    if (mode === 'arena' && arenaRival) {
      void assets.ensureDecoded(arenaDecodeEntries(initialChapter, char, arenaRival.heroId, mode));
      return;
    }
    void assets.ensureDecoded(stageDecodeEntries(initialChapter, mode));
  }, [assets, initialChapter, mode, char, arenaRival]);

  // Stage loading screen: Story pauses between chapters and Boss Rush pauses
  // between bosses with the loading card (which decodes the next stage's
  // art); Endless Survival/Lantern waves transition seamlessly in-arena.
  useEffect(() => {
    const previous = prevStageRef.current;
    prevStageRef.current = snapshot.stage;
    if (snapshot.stage !== previous) {
      // Self-heal: if any of this stage's art failed/timed out during the
      // loading screen (cold mobile cache), re-ensure it now so fallback
      // slabs pop into real sprites instead of lasting all chapter.
      void assets.ensureDecoded(stageDecodeEntries(snapshot.stage, mode));
    }
    if ((mode === 'story' || mode === 'bossRush') && snapshot.stage > previous && !result && !pendingRef.current) {
      pendingRef.current = true;
      setPendingStage(snapshot.stage);
      runtimeRef.current?.setPaused(true);
    }
  }, [assets, mode, snapshot.stage, result]);

  // Prefetch (decode) the next stage's art while this stage's boss is alive,
  // so the transition screen is usually ready the moment the boss falls.
  useEffect(() => {
    const runtime = runtimeRef.current;
    if (!runtime || result || pendingStage !== null) return;
    if (runtime.state.bossSpawned && !runtime.state.bossDefeated && prefetchedStageRef.current !== snapshot.stage) {
      prefetchedStageRef.current = snapshot.stage;
      // On constrained Android/mobile devices, skip eager next-stage prefetch and evict old chapters
      if (isLowMemoryDevice()) {
        if (mode === 'story') {
          assets.releaseOtherStages(snapshot.stage);
          // No decoded-RAM prefetch on mobile — but DO warm the next stage's
          // bytes into the persistent SW cache during this boss fight so the
          // chapter transition is instant (the "background download").
          void assets.warmStageDisk(snapshot.stage + 1);
        }
        return;
      }
      const entries = stageDecodeEntries(snapshot.stage + 1, mode);
      if (mode === 'survival') {
        entries.push({ key: backdropForStage(snapshot.stage + 1, 'survival').asset, weight: 40 });
      }
      void assets.ensureDecoded(entries);
    }
  }, [assets, mode, pendingStage, result, snapshot]);

  useEffect(() => {
    runtimeRef.current?.setKeybindings(keybindings);
  }, [keybindings]);

  useEffect(() => {
    runtimeRef.current?.setGraphicsSettings(graphicsSettings);
    if (!graphicsSettings.showFps) {
      setFps(null);
      setFrameCost(null);
    }
  }, [graphicsSettings]);

  // Deep-perf panel: while Show FPS is on, sample the runtime's profiler
  // snapshot 4×/s (backing size, degrade level, entity counts, frame
  // percentiles, between-frame "other" time, asset load state).
  useEffect(() => {
    if (!graphicsSettings.showFps) {
      runtimeRef.current?.setPerfEnabled(false);
      return;
    }
    runtimeRef.current?.setPerfEnabled(true);
    const poll = () => {
      const runtime = runtimeRef.current;
      const panel = perfPanelRef.current;
      if (runtime && panel) {
        const stats = runtime.getPerfStats();
        panel.textContent = formatPerfStats(stats);
        const log = perfLogRef.current;
        log.push(formatPerfLogLine(stats));
        if (log.length > 720) log.shift();
      }
    };
    poll();
    const id = window.setInterval(poll, 250);
    return () => window.clearInterval(id);
  }, [graphicsSettings.showFps]);

  const lastBossMusicRef = useRef<string>('off');

  // Notify parent BGM engine only when boss presence or phase actually changes
  useEffect(() => {
    if (!onBossMusicChange) return;
    const runtime = runtimeRef.current;
    const bossEnemy = runtime && !result && pendingStage === null && runtime.state.bossSpawned && !runtime.state.bossDefeated
      ? runtime.state.enemies.find((enemy) => (enemy.kind === 'boss' || Boolean(enemy.bossId)) && enemy.hp > 0)
      : undefined;
    const active = Boolean(bossEnemy);
    const phase: 1 | 2 = bossEnemy?.bossPhase === 2 ? 2 : 1;
    const key = active ? `p${phase}` : 'off';
    if (lastBossMusicRef.current !== key) {
      lastBossMusicRef.current = key;
      onBossMusicChange(active, phase);
    }
  }, [onBossMusicChange, pendingStage, result, snapshot]);

  useEffect(() => {
  return () => {
      if (onBossMusicChange && lastBossMusicRef.current !== 'off') {
        lastBossMusicRef.current = 'off';
        onBossMusicChange(false, 1);
      }
    };
  }, [onBossMusicChange]);

  useEffect(() => {
    prevStageRef.current = initialChapter;
    prefetchedStageRef.current = 0;
    recordedChapterRef.current = '';
    const preloaded = entryArrivesDecoded(mode);
    pendingRef.current = !preloaded;
    setPendingStage(preloaded ? null : initialChapter);
    // Survival and Boss Rush arrive already loaded: their menu panel held the
    // decode, so there is no loading card to sit behind and nothing to pause for.
    // Pausing here raised the pause overlay over an arena that was ready to play.
    runtimeRef.current?.setPaused(!preloaded);
    setUnlockedDifficulty(null);
    setUnlockOverlayVisible(false);
    setUnlockOverlayDismissed(false);
    setAbyssOverlayVisible(false);
    setAbyssOverlayDismissed(false);
    setAbyssQueued(false);
  }, [char, mode, difficulty, initialChapter]);

  // Delay the celebration overlay briefly so the 3rd victory star stamps in cleanly first.
  useEffect(() => {
    if (!unlockedDifficulty || unlockOverlayDismissed) {
      setUnlockOverlayVisible(false);
      return;
    }
    const reduced = typeof window !== 'undefined'
      && typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => setUnlockOverlayVisible(true), reduced ? 0 : 1550);
  return () => window.clearTimeout(timer);
  }, [unlockedDifficulty, unlockOverlayDismissed]);

  useEffect(() => {
    if (!abyssQueued || abyssOverlayDismissed) {
      setAbyssOverlayVisible(false);
      return;
    }
    // If the Hell overlay is up, let it finish first.
    if (unlockOverlayVisible) {
      setAbyssOverlayVisible(false);
      return;
    }
    const reduced = typeof window !== 'undefined'
      && typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => setAbyssOverlayVisible(true), reduced ? 0 : 700);
  return () => window.clearTimeout(timer);
  }, [abyssQueued, abyssOverlayDismissed, unlockOverlayVisible]);

  // Record Story chapter star rating as soon as a chapter is cleared (mid-campaign
  // or final Victory) and capture any newly unlocked harder difficulty.
  useEffect(() => {
    if (mode !== 'story' || !onStoryChapterClear) return;
    const clearedMid = !result && snapshot.stageCleared && Boolean(runtimeRef.current);
    const clearedFinal = Boolean(result?.victory);
    if (!clearedMid && !clearedFinal) {
      if (recordedChapterRef.current !== '' && !snapshot.stageCleared) recordedChapterRef.current = '';
      return;
    }
    const chapter = snapshot.stage;
    const part = runtimeRef.current?.state.episodePart ?? snapshot.episodePart ?? episodePart ?? 3;
    const recordKey = `${chapter}-${part}`;
    if (recordedChapterRef.current === recordKey) return;
    recordedChapterRef.current = recordKey;
    const stats = clearedFinal && result ? result.stats : runtimeRef.current!.state.stats;
    const { stars } = rankFor(stats, snapshot.stageGoal || goalFor(mode, chapter), snapshot.maxHp);
    // Guarantee every Story Victory records at least 1 star so sequential chapter unlocking never softlocks
    const earnedStars = Math.max(1, stars);
    if (clearedMid && onRecordHeroLevel) {
      onRecordHeroLevel(snapshot.char, snapshot.level);
    }
    const cleared = onStoryChapterClear(difficulty, chapter, earnedStars, part);
    if (cleared.unlocked) setUnlockedDifficulty(cleared.unlocked);
    if (cleared.abyssUnlocked) setAbyssQueued(true);
  }, [difficulty, episodePart, mode, onRecordHeroLevel, onStoryChapterClear, result, snapshot.char, snapshot.episodePart, snapshot.goal, snapshot.level, snapshot.maxHp, snapshot.stage, snapshot.stageCleared]);

  const enterStage = () => {
    pendingRef.current = false;
    setPendingStage(null);
    const runtime = runtimeRef.current;
    if (runtime) {
      runtime.state.bannerTime = 0;
      // While the touch-layout editor is open over the frozen frame, dismissing
      // the stage intro must not unpause the fight behind the editor bar.
      if (!touchEditing) runtime.setPaused(false);
    }
    setFightFlashKey((k) => k + 1);
    setShowFightFlash(true);
  };

  useEffect(() => {
    if (!showFightFlash) return undefined;
    const timer = window.setTimeout(() => setShowFightFlash(false), 780);
  return () => window.clearTimeout(timer);
  }, [fightFlashKey, showFightFlash]);

  // Results-screen actions: replay restarts the current stage in place,
  // Next Stage advances the sim (which then triggers the loading screen).
  const replayStage = () => {
    const runtime = runtimeRef.current;
    // If replaying from a cleared stage (or mid-run before onRunEnd), bank any
    // collected Sakura Mon coins before restartStage() resets runCoins to 0.
    if (
      runtime
      && !result
      && !stageClearBankedRef.current
      && runtime.state.runCoins > 0
      && mode !== 'training'
      && mode !== 'arena'
    ) {
      onBankCoins?.(runtime.state.runCoins);
      runtime.state.runCoins = 0;
    }
    stageClearBankedRef.current = false;
    setResult(null);
    setToast('');
    setUnlockOverlayVisible(false);
    setUnlockOverlayDismissed(false);
    setUnlockedDifficulty(null);
    setAbyssOverlayVisible(false);
    setAbyssOverlayDismissed(false);
    setAbyssQueued(false);
    runtime?.restartStage();
    if (runtime) {
      // A defeat retry has the same stage/clear flags as the finished run,
      // so refresh the report snapshot explicitly.
      const nextSnapshot = hudForState(runtime.state);
      snapshotRef.current = nextSnapshot;
      setSnapshot(nextSnapshot);
    }
  };

  const nextStage = () => {
    const runtime = runtimeRef.current;
    if (!runtime) return;
    setUnlockOverlayVisible(false);
    setUnlockOverlayDismissed(false);
    setUnlockedDifficulty(null);
    if (mode === 'story') {
      const part = runtime.state.episodePart;
      const stayingInChapter = part === 1 || part === 2;
      // Only show the next chapter's loading screen when leaving part 3 (Boss Finale).
      const next = stayingInChapter ? stageForState(runtime.state) : stageForState(runtime.state) + 1;
      pendingRef.current = true;
      prevStageRef.current = next;
      setPendingStage(next);
      runtime.advanceStage(true);
      return;
    }
    runtime.advanceStage(false);
  };

  // Per-stage kill quota (incl. boss) from the HUD snapshot. NB: snapshot.goal
  // is a per-stage pre-boss total in hard-wave mode but cumulative otherwise;
  // differencing it against the previous cumulative goal (the old derivation)
  // went negative on later chapters and corrupted Pace/Power/rank scaling.
  const stageGoal = snapshot.stageGoal;
  const showTouchOverlay = resolveTouchOverlay(touchOverlay, touchMode);
  const heroControls = buildHeroControls(char, keybindings);
  const moveLeftKey = formatKeyLabel(keybindings.moveLeft);
  const moveRightKey = formatKeyLabel(keybindings.moveRight);
  const moveUpKey = formatKeyLabel(keybindings.moveUp);
  const moveDownKey = formatKeyLabel(keybindings.moveDown);

  const handleExitToCamp = () => {
    const rt = runtimeRef.current;
    if (rt && mode !== 'training' && mode !== 'arena') {
      onHeroProgress?.(rt.state.player.level, rt.state.player.xp);
      if (!result && !stageClearBankedRef.current && rt.state.runCoins > 0) {
        onBankCoins?.(rt.state.runCoins);
        rt.state.runCoins = 0;
      }
    }
    onExit();
  };

  return (
    <section
      className={`screen battle-screen${touchMode ? ' touch-mode' : ' has-canvas-hud'}${showTouchOverlay ? ' show-touch-overlay' : ''}`}
      id="battleScreen"
      data-touch-mode={touchMode ? 'true' : 'false'}
      data-touch-overlay={showTouchOverlay ? 'true' : 'false'}
    >
      <div className="canvas-shell" ref={shellRef}>
        <canvas id="game" ref={canvasRef} width={960} height={540} tabIndex={0} aria-label="Shadow Breath battlefield" />
        <div className="canvas-vignette" />
      {snapshot.ally && !result && (() => {
        const a = snapshot.ally;
        const acfg = CHARACTERS[a.char];
        const hpPct = Math.max(0, Math.min(100, Math.round((a.hp / Math.max(1, a.maxHp)) * 100)));
        const cdPct = a.assistMaxCd > 0 ? Math.max(0, Math.min(100, (1 - a.assistCd / a.assistMaxCd) * 100)) : 100;
        const ringColor = a.downed ? '#64748b' : a.assistCd <= 0 ? acfg.color : '#38bdf8';
        return (
          <div
            className="ally-assist-dock"
            style={{
              position: 'absolute',
              left: touchMode ? '14px' : '20px',
              top: touchMode ? '74px' : '112px',
              zIndex: 18,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <button
              type="button"
              className={`ally-assist-chip${a.downed ? ' is-downed' : a.assistCd <= 0 ? ' is-ready' : ''}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '4px 11px 4px 4px',
                borderRadius: '999px',
                border: `1px solid ${a.downed ? 'rgba(248,113,113,0.45)' : a.assistCd <= 0 ? acfg.color : 'rgba(255,255,255,0.18)'}`,
                background: 'rgba(7, 13, 24, 0.84)',
                color: '#f1f5f9',
                backdropFilter: 'blur(8px)',
                cursor: a.downed || a.assistCd > 0 ? 'default' : 'pointer',
                boxShadow: a.assistCd <= 0 && !a.downed ? `0 0 16px ${acfg.color}55` : 'none',
              }}
              data-sfx="toggle"
              title={`${acfg.name} Assist (Q)`}
              onClick={() => runtimeRef.current?.triggerAllyAssist()}
            >
              <span
                style={{
                  position: 'relative',
                  width: '34px',
                  height: '34px',
                  borderRadius: '50%',
                  padding: '2px',
                  background: `conic-gradient(${ringColor} ${cdPct}%, rgba(255,255,255,0.12) ${cdPct}%)`,
                  display: 'grid',
                  placeItems: 'center',
                  filter: a.downed ? 'grayscale(0.85)' : 'none',
                }}
              >
                <span
                  style={{
                    position: 'relative',
                    width: '100%',
                    height: '100%',
                    borderRadius: '50%',
                    overflow: 'hidden',
                    backgroundColor: '#0b1424',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: '10px',
                    fontWeight: 900,
                    color: '#fff',
                    textShadow: '0 1px 4px rgba(0,0,0,0.95)',
                  }}
                >
                  <HeroFace id={a.char} assets={assets} />
                  {(a.downed || a.assistCd > 0) && (
                    <span
                      style={{
                        position: 'absolute',
                        inset: 0,
                        display: 'grid',
                        placeItems: 'center',
                        background: 'rgba(6,12,24,0.62)',
                      }}
                    >
                      {a.downed ? '✕' : Math.ceil(a.assistCd)}
                    </span>
                  )}
                </span>
              </span>
              <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '2px', minWidth: '64px' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px', lineHeight: 1 }}>
                  <strong style={{ fontSize: '11px' }}>{acfg.name}</strong>
                  {!a.downed && a.assistCd <= 0 && <small style={{ fontSize: '9px', fontWeight: 900, color: acfg.color }}>Q</small>}
                </span>
                <span style={{ width: '100%', height: '4px', borderRadius: '999px', background: 'rgba(255,255,255,0.14)', overflow: 'hidden' }}>
                  <span style={{ display: 'block', width: `${hpPct}%`, height: '100%', background: a.downed ? '#ef4444' : hpPct < 35 ? '#f59e0b' : acfg.color }} />
                </span>
                <small style={{ fontSize: '8.5px', color: a.downed ? '#fca5a5' : a.assistCd <= 0 ? '#a7f3d0' : '#94a3b8', fontWeight: 800, letterSpacing: '0.03em' }}>
                  {a.downed ? 'FALLEN' : a.assistCd <= 0 ? 'ASSIST READY' : 'COOLING'}
                </small>
              </span>
            </button>
            <button
              type="button"
              data-sfx="toggle"
              onClick={() => runtimeRef.current?.setAllyAutoAssist(!(a.autoAssist ?? true))}
              title="Toggle Auto-Assist"
              style={{
                padding: '4px 7px',
                borderRadius: '999px',
                border: `1px solid ${a.autoAssist !== false ? 'rgba(74,222,128,0.5)' : 'rgba(255,255,255,0.16)'}`,
                background: 'rgba(7,13,24,0.8)',
                color: a.autoAssist !== false ? '#86efac' : '#94a3b8',
                fontSize: '9px',
                fontWeight: 900,
                cursor: 'pointer',
              }}
            >
              {a.autoAssist !== false ? 'AUTO' : 'MAN'}
            </button>
            <button
              type="button"
              data-sfx="toggle"
              onClick={() => runtimeRef.current?.setAllyStance(a.stance === 'protect' ? 'balanced' : 'protect')}
              title="Toggle Companion Stance"
              style={{
                padding: '4px 7px',
                borderRadius: '999px',
                border: `1px solid ${a.stance === 'protect' ? 'rgba(125,211,252,0.5)' : 'rgba(255,255,255,0.16)'}`,
                background: 'rgba(7,13,24,0.8)',
                color: a.stance === 'protect' ? '#7dd3fc' : '#cbd5e1',
                fontSize: '9px',
                fontWeight: 900,
                cursor: 'pointer',
              }}
            >
              {a.stance === 'protect' ? 'PROT' : 'BAL'}
            </button>
          </div>
        );
      })()}
        {!touchMode && (
          <DesktopCanvasHUD
            snapshot={snapshot}
            assets={assets}
            runtimeRef={runtimeRef}
            paused={paused}
            disabled={!!result || snapshot.stageCleared}
            muted={muted}
            keybindings={keybindings}
            onToggleMute={onToggleMute}
            isFullscreen={isFullscreen}
            canFullscreen={canFullscreen}
            onToggleFullscreen={() => { void toggleFullscreen(); }}
            onPause={() => { if (!touchEditing) runtimeRef.current?.togglePause(); }}
            onRestoreFocus={restoreCanvasFocus}
            survivalBestWave={survivalBestWave}
          />
        )}
        {touchMode && (
          <MobileHUD
            snapshot={snapshot}
            assets={assets}
            runtimeRef={runtimeRef}
            paused={paused}
            disabled={!!result || snapshot.stageCleared}
            onPause={() => { if (!touchEditing) runtimeRef.current?.togglePause(); }}
          />
        )}
        <TouchControls
          char={snapshot.char}
          onUiCue={(cue, value) => audio.uiCue(cue, value)}
          active={showTouchOverlay || touchEditing}
          paused={paused}
          editing={touchEditing}
          selectedCluster={selectedTouchCluster}
          onSelectCluster={onSelectTouchCluster}
          selectedButton={selectedTouchButton}
          onSelectButton={onSelectTouchButton}
          onEditDragStart={onTouchEditDragStart}
          onEditDragEnd={onTouchEditDragEnd}
          keybindings={keybindings}
          showKeyHints={showTouchKeyHints}
          layout={touchLayout}
          onChangeLayout={onChangeTouchLayout}
          runtimeRef={runtimeRef}
          touchDevice={touchMode}
          onAction={(action) => runtimeRef.current?.dispatch(action)}
          onTouch={(action, pointerId, active) => runtimeRef.current?.setTouch(action, pointerId, active)}
          onRelease={(pointerId) => runtimeRef.current?.clearTouch(pointerId)}
        />
        <div id="gameToast" className="toast" hidden={!toast}>{toast}</div>
        {/* The mode pills below intentionally use opaque dark glass with NO
            backdrop-filter blur: over the live 60fps canvas a blur forces a
            readback/filter pass every frame. */}
        {mode === 'bossRush' && !paused && !result && (
          <div
            aria-label="Boss Rush progress"
            style={{
              position: 'absolute',
              top: 'max(10px, env(safe-area-inset-top))',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 28,
              pointerEvents: 'none',
              padding: '4px 12px',
              borderRadius: '999px',
              background: 'rgba(18, 13, 28, 0.88)',
              border: '1px solid rgba(251, 191, 36, 0.55)',
              color: '#fde68a',
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}
          >
            ⚔ Boss Rush · {snapshot.stage} / {BOSS_RUSH_FIGHTS}
          </div>
        )}
        {mode === 'lanternDefense' && !paused && !result && runtimeRef.current?.state.lanternHp !== undefined && (
          <div
            aria-label="Spirit Lantern health"
            style={{
              position: 'absolute',
              top: 'max(10px, env(safe-area-inset-top))',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 28,
              pointerEvents: 'none',
              padding: '4px 12px',
              borderRadius: '999px',
              background: 'rgba(18, 13, 28, 0.88)',
              border: '1px solid rgba(251, 191, 36, 0.65)',
              color: '#fef3c7',
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '0.05em',
            }}
          >
            Lantern {Math.ceil(runtimeRef.current.state.lanternHp)} / {runtimeRef.current.state.lanternMaxHp ?? 220} · W{snapshot.stage}
          </div>
        )}
        {/* Dojo card: a 3-column grid parked under the player plate (left
            inset matches the desktop HUD's 16px padding) in the empty sky
            strip below the ~74px-tall HUD cards — as a centered strip at
            54px it covered the center card's wave/enemy line. */}
        {mode === 'training' && !paused && !result && (
          <div
            aria-label="Training Dojo controls"
            style={{
              position: 'absolute',
              top: dojoTop ? `${dojoTop}px` : 'max(88px, calc(env(safe-area-inset-top) + 80px))',
              left: '16px',
              zIndex: 32,
              padding: '8px',
              borderRadius: '14px',
              background: 'rgba(16, 12, 26, 0.88)',
              border: '1px solid rgba(212, 175, 55, 0.42)',
              width: dojoCollapsed ? 'auto' : 'min(348px, calc(100vw - 32px))',
              minWidth: dojoCollapsed ? '132px' : undefined,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <span style={{ fontSize: '11px', fontWeight: 800, letterSpacing: '0.14em', color: '#fde68a' }}>DOJO</span>
              <button
                type="button"
                aria-label={dojoCollapsed ? 'Expand Dojo controls' : 'Collapse Dojo controls'}
                aria-expanded={!dojoCollapsed}
                title={dojoCollapsed ? 'Expand Dojo controls' : 'Collapse Dojo controls'}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!dojoCollapsed) {
                    setDojoOpponentPickerOpen(false);
                    setDojoHeroPickerOpen(false);
                  }
                  setDojoCollapsed((collapsed) => !collapsed);
                  e.currentTarget.blur();
                  restoreCanvasFocus();
                }}
                style={{
                  padding: '4px 10px',
                  minHeight: '38px',
                  minWidth: '38px',
                  touchAction: 'manipulation',
                  borderRadius: '8px',
                  border: '1px solid rgba(212, 175, 55, 0.42)',
                  background: 'rgba(255, 255, 255, 0.08)',
                  color: '#fde68a',
                  fontSize: '13px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  lineHeight: 1,
                }}
              >
                {dojoCollapsed ? '▸' : '▾'}
              </button>
            </div>
            {!dojoCollapsed && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px', marginTop: '6px' }}>
            {([
              ['dummy', '+ Dummy', false],
              ['caster', '+ Caster', false],
              ['boss', 'Boss 1–6', false],
              ['energy', '∞ Energy', Boolean(runtimeRef.current?.state.dojoInfiniteEnergy)],
              ['cooldowns', 'Fast CD', Boolean(runtimeRef.current?.state.dojoFastCooldowns)],
              ['clear', 'Clear', false],
            ] as const).map(([action, label, active]) => (
              <button
                key={action}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  runtimeRef.current?.dojoAction(action);
                  setDojoTick((tick) => tick + 1);
                }}
                style={{
                  padding: '8px 6px',
                  minHeight: '38px',
                  touchAction: 'manipulation',
                  borderRadius: '8px',
                  border: active ? '1px solid rgba(251, 191, 36, 0.9)' : '1px solid rgba(255, 255, 255, 0.2)',
                  background: active ? 'rgba(251, 191, 36, 0.24)' : 'rgba(255, 255, 255, 0.08)',
                  color: active ? '#fde68a' : '#f3f4f6',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              aria-label="Summon a hero opponent"
              aria-expanded={dojoOpponentPickerOpen}
              onClick={(e) => {
                e.stopPropagation();
                setDojoOpponentPickerOpen((open) => !open);
                setDojoHeroPickerOpen(false);
              }}
              style={{
                padding: '8px 6px',
                minHeight: '38px',
                touchAction: 'manipulation',
                borderRadius: '8px',
                border: dojoOpponentPickerOpen ? '1px solid rgba(251, 191, 36, 0.9)' : '1px solid rgba(255, 255, 255, 0.2)',
                background: dojoOpponentPickerOpen ? 'rgba(251, 191, 36, 0.24)' : 'rgba(255, 255, 255, 0.08)',
                color: dojoOpponentPickerOpen ? '#fde68a' : '#f3f4f6',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              + Hero
            </button>
            <button
              type="button"
              aria-label="Change hero"
              aria-expanded={dojoHeroPickerOpen}
              onClick={(e) => {
                e.stopPropagation();
                setDojoHeroPickerOpen((open) => !open);
                setDojoOpponentPickerOpen(false);
              }}
              style={{
                padding: '8px 6px',
                minHeight: '38px',
                touchAction: 'manipulation',
                borderRadius: '8px',
                border: dojoHeroPickerOpen ? '1px solid rgba(251, 191, 36, 0.9)' : '1px solid rgba(255, 255, 255, 0.2)',
                background: dojoHeroPickerOpen ? 'rgba(251, 191, 36, 0.24)' : 'rgba(255, 255, 255, 0.08)',
                color: dojoHeroPickerOpen ? '#fde68a' : '#f3f4f6',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              Swap Hero
            </button>
            {dojoHeroPickerOpen && (
              <div style={{ gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px', paddingTop: '2px' }}>
                {(Object.keys(CHARACTERS) as CharacterId[]).map((id) => {
                  const hero = CHARACTERS[id];
                  const current = runtimeRef.current?.state.char === id;
  return (
                    <button
                      key={id}
                      type="button"
                      disabled={current}
                      aria-label={`Train as ${hero.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        runtimeRef.current?.dojoChangeHero(id);
                        setDojoHeroPickerOpen(false);
                        setDojoTick((tick) => tick + 1);
                      }}
                      style={{
                        padding: '5px 4px',
                        minHeight: '38px',
                        touchAction: 'manipulation',
                        borderRadius: '8px',
                        border: current ? '1px solid rgba(251, 191, 36, 0.9)' : '1px solid rgba(255, 255, 255, 0.2)',
                        background: current ? 'rgba(251, 191, 36, 0.24)' : 'rgba(255, 255, 255, 0.08)',
                        color: current ? '#fde68a' : '#f3f4f6',
                        fontSize: '11px',
                        fontWeight: 700,
                        cursor: current ? 'default' : 'pointer',
                        whiteSpace: 'nowrap',
                        opacity: current ? 0.75 : 1,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        textAlign: 'left',
                      }}
                    >
                      <HeroFace id={id} assets={assets} />
                      <span>{hero.name}{current ? ' ✓' : ''}</span>
                    </button>
                  );
                })}
              </div>
            )}
            {dojoOpponentPickerOpen && (
              <div style={{ gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px', paddingTop: '2px' }}>
                {(Object.keys(CHARACTERS) as CharacterId[]).map((id) => {
                  const hero = CHARACTERS[id];
  return (
                    <button
                      key={id}
                      type="button"
                      aria-label={`Summon ${hero.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        runtimeRef.current?.dojoSummonHero(id);
                        setDojoTick((tick) => tick + 1);
                      }}
                      style={{
                        padding: '5px 4px',
                        minHeight: '38px',
                        touchAction: 'manipulation',
                        borderRadius: '8px',
                        border: '1px solid rgba(255, 255, 255, 0.2)',
                        background: 'rgba(255, 255, 255, 0.08)',
                        color: '#f3f4f6',
                        fontSize: '11px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        textAlign: 'left',
                      }}
                    >
                      <HeroFace id={id} assets={assets} />
                      <span>{hero.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
            <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '6px', alignItems: 'center', paddingTop: '2px' }}>
              <span style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.08em', color: 'rgba(243,244,246,0.7)' }}>OPPONENT</span>
              {(['easy', 'normal', 'hard'] as const).map((level) => {
                const active = (runtimeRef.current?.state.dojoHeroDifficulty ?? 'normal') === level;
  return (
                  <button
                    key={level}
                    type="button"
                    aria-label={`Opponent difficulty ${level}`}
                    aria-pressed={active}
                    onClick={(e) => {
                      e.stopPropagation();
                      runtimeRef.current?.dojoSetHeroDifficulty(level);
                      setDojoTick((tick) => tick + 1);
                    }}
                    style={{
                      flex: 1,
                      padding: '6px 8px',
                      minHeight: '34px',
                      touchAction: 'manipulation',
                      borderRadius: '8px',
                      border: active ? '1px solid rgba(251, 191, 36, 0.9)' : '1px solid rgba(255, 255, 255, 0.2)',
                      background: active ? 'rgba(251, 191, 36, 0.24)' : 'rgba(255, 255, 255, 0.08)',
                      color: active ? '#fde68a' : '#f3f4f6',
                      fontSize: '11px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      textTransform: 'capitalize',
                    }}
                  >
                    {level}
                  </button>
                );
              })}
            </div>
            </div>
            )}
          </div>
        )}
        {(mode === 'training' || mode === 'arena') && snapshot.dojoDuelResult && !paused && !result && (
          <div
            aria-live="polite"
            style={{
              position: 'absolute', inset: 0, zIndex: 30, pointerEvents: mode === 'arena' ? 'auto' : 'none',
              display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px',
            }}
          >
            <div className="dojo-duel-result" style={{ textAlign: 'center', maxWidth: 'min(420px, 86vw)' }}>
              <img
                src={assetUrl(snapshot.dojoDuelResult === 'win' ? 'duel-win-alpha.webp' : 'duel-lose-alpha.webp')}
                alt=""
                draggable={false}
                style={{
                  width: 'min(300px, 62vw)', height: 'auto', display: 'block', margin: '0 auto',
                  filter: snapshot.dojoDuelResult === 'win'
                    ? 'drop-shadow(0 0 26px rgba(245,197,66,.45)) drop-shadow(0 16px 34px rgba(0,0,0,.55))'
                    : 'drop-shadow(0 0 26px rgba(239,68,68,.5)) drop-shadow(0 16px 34px rgba(0,0,0,.55))',
                }}
              />
              <div style={{
                marginTop: '14px', fontFamily: 'Georgia, serif', fontWeight: 800,
                fontSize: 'clamp(34px, 6vw, 54px)', letterSpacing: '0.08em', lineHeight: 1.05,
                color: snapshot.dojoDuelResult === 'win' ? '#f6d58a' : '#f87171',
                textShadow: '0 3px 0 rgba(0,0,0,.55), 0 0 26px rgba(0,0,0,.45)',
              }}>
                {snapshot.dojoDuelResult === 'win' ? 'YOU WIN' : 'YOU LOSE'}
              </div>
              <div style={{ marginTop: '6px', fontSize: '13px', fontWeight: 700, color: 'rgba(243,244,246,.88)', textShadow: '0 1px 6px rgba(0,0,0,.85)' }}>
                {snapshot.dojoDuelResult === 'win'
                  ? 'Opponent defeated — summon another hero to run it back'
                  : 'Your hunter has fallen — summon a hero to run it back'}
              </div>
              {snapshot.dojoDuelStats && (
                <div style={{ marginTop: '10px', display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
                  {([
                    ['TIME', `${snapshot.dojoDuelStats.timeSec.toFixed(1)}s`],
                    ['DEALT', `${snapshot.dojoDuelStats.dealt}`],
                    ['TAKEN', `${snapshot.dojoDuelStats.taken}`],
                  ] as const).map(([label, value]) => (
                    <span
                      key={label}
                      style={{
                        padding: '4px 10px', borderRadius: '999px', background: 'rgba(10,6,20,.55)',
                        border: '1px solid rgba(255,255,255,.18)', fontSize: '11px', fontWeight: 800,
                        letterSpacing: '0.08em', color: '#e7e5e4',
                      }}
                    >
                      {label} <span style={{ color: '#fde68a' }}>{value}</span>
                    </span>
                  ))}
                </div>
              )}
              {mode === 'arena' && (
                <div style={{ marginTop: '18px', display: 'flex', justifyContent: 'center', gap: '10px' }}>
                  <button
                    type="button"
                    className="action-btn primary"
                    onClick={onExit}
                    style={{ padding: '10px 22px', cursor: 'pointer' }}
                  >
                    Return to Arena
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
        {graphicsSettings.showFps && fps !== null && (
          <div className="battle-fps-badge" aria-live="off">
            <span>{fps}</span>
            <em>FPS</em>
            {frameCost && (
              <small>
                draw {Math.round(frameCost.drawMs)}ms · sim {frameCost.simMs.toFixed(1)}ms
              </small>
            )}
          </div>
        )}
        {graphicsSettings.showFps && (
          <div style={{ position: 'absolute', top: 44, left: 12, zIndex: 40, display: 'flex', flexDirection: 'column', gap: 6, pointerEvents: 'none', maxWidth: 'calc(100vw - 24px)' }}>
            <div
              ref={perfPanelRef}
              className="battle-fps-badge"
              aria-live="off"
              style={{ position: 'static', display: 'block', whiteSpace: 'pre-line', lineHeight: 1.55, fontSize: 9.5 }}
            />
            <div style={{ display: 'flex', gap: 6, pointerEvents: 'auto' }}>
              <button type="button" onClick={(e) => void copyPerfLog(e)} style={perfLogButtonStyle}>
                Copy perf log
              </button>
              <button type="button" onClick={downloadPerfLog} style={perfLogButtonStyle}>
                Download log
              </button>
              <button type="button" onClick={downloadPerfReportJson} style={perfLogButtonStyle}>
                Export JSON
              </button>
            </div>
          </div>
        )}
        <SettingsButton
          variant="battle"
          /* Present once the fight is live and on the victory/defeat report
             (players often want the audio tab after a run); parked during the
             stage-loading splash, while paused, and under the dialog itself. */
          hidden={settingsOpen || userPaused || dying || pendingStage !== null}
          onClick={() => {
            runtimeRef.current?.setPaused(true);
            onOpenSettings('audio');
          }}
        />
        <div id="pauseOverlay" className="pause-gfd-backdrop" hidden={!userPaused || !!result || settingsOpen || touchEditing}>
          <div className="pause-gfd-rail">
            <h1 className="pause-gfd-title">Paused</h1>
            <p className="pause-gfd-context">
              <span style={{ color: DIFFICULTY_CONFIG[difficulty].color }}>
                {mode === 'arena' ? 'Shadow Arena' : DIFFICULTY_CONFIG[difficulty].label}
              </span>
              <span aria-hidden="true"> · </span>
              <span>
                {mode === 'arena'
                  ? `${arenaRival?.label ?? 'Shadow Rival'} · ${arenaRuleset === 'softCapped' ? 'Soft-Capped' : 'Equalized'}`
                  : mode === 'survival'
                    ? `Endless Survival · Wave ${snapshot.stage}`
                    : mode === 'bossRush'
                      ? `Boss Rush · ${snapshot.stage} / ${BOSS_RUSH_FIGHTS}`
                      : mode === 'lanternDefense'
                        ? `Lantern Defense · Wave ${snapshot.stage}`
                        : mode === 'training'
                          ? 'Training Dojo · Sandbox'
                          : mode === 'abyss'
                            ? `Abyss · Wave ${snapshot.stage} / ${ABYSS_WAVE_COUNT}`
                            : `Chapter ${snapshot.stage} · ${stageContentFor(snapshot.stage).name}`}
              </span>
            </p>
            <p className="pause-gfd-pulse">
              {`HP ${Math.max(0, Math.round(snapshot.hp))}/${Math.round(snapshot.maxHp)}`}
              {' · '}
              {`${Math.floor(snapshot.elapsed / 60)}:${String(Math.floor(snapshot.elapsed % 60)).padStart(2, '0')}`}
              {mode !== 'arena' && mode !== 'training' ? ` · ${snapshot.score.toLocaleString()} pts` : ''}
            </p>
            {showLayoutHint && (
              <button
                type="button"
                className="pause-gfd-hint"
                onClick={() => onOpenSettings('controls')}
              >
                Adjust touch controls in Settings
              </button>
            )}
            <div className="pause-gfd-actions">
              <button
                id="resumeBtn"
                className="pause-gfd-resume"
                type="button"
                onClick={() => { runtimeRef.current?.togglePause(); restoreCanvasFocus(); }}
              >
                Resume
              </button>
              <div className="pause-gfd-links">
                <button
                  id="pauseSettingsBtn"
                  className="pause-gfd-link"
                  type="button"
                  data-sfx="toggle"
                  onClick={() => onOpenSettings('audio')}
                >
                  Settings
                </button>
                {touchMode && (
                  <button
                    id="pauseMoveResizeBtn"
                    className="pause-gfd-link"
                    type="button"
                    data-sfx="toggle"
                    onClick={() => {
                      runtimeRef.current?.setPaused(true);
                      onEditTouchLayout();
                    }}
                  >
                    Move / Resize
                  </button>
                )}
                <button
                  id="pauseMenuBtn"
                  className="pause-gfd-link is-quiet"
                  type="button"
                  onClick={() => {
                    if (mode !== 'training' && mode !== 'arena') {
                      onRecordHeroLevel?.(snapshot.char, runtimeRef.current?.state.player.level ?? snapshot.level);
                    }
                    if (isFullscreen) void toggleFullscreen();
                    onExit();
                  }}
                >
                  {mode === 'arena' ? 'Leave Arena' : 'Main Menu'}
                </button>
              </div>
            </div>
          </div>
        </div>
        {showFightFlash && (
          <div key={fightFlashKey} className="battle-fight-flash" aria-hidden="true">
            <span>Fight!</span>
          </div>
        )}
        {/* Victory / defeat report and stage transitions live inside .canvas-shell so they stay visible in fullscreen. */}
        {result && (
          <ResultsScreen
            char={snapshot.char}
            companionChar={mode === 'story' && storySupport && storySupport.char !== snapshot.char ? storySupport.char : null}
            companionLoot={companionLoot}
            mode={mode}
            difficulty={difficulty}
            stage={snapshot.stage}
            victory={result.victory}
            finalVictory={
              result.victory &&
              ((mode === 'story' && snapshot.stage >= STORY_CHAPTERS) || mode === 'bossRush' || mode === 'abyss')
            }
            stats={result.stats}
            level={result.level}
            maxHp={snapshot.maxHp}
            xp={snapshot.xp}
            nextXp={snapshot.nextXp}
            stageGoal={stageGoal}
            assets={assets}
            audio={audio}
            ambientParticles={graphicsSettings.ambientParticles}
            onReturnCamp={() => { if (isFullscreen) void toggleFullscreen(); handleExitToCamp(); }}
            onReplay={replayStage}
            survivalBestScore={survivalBestScore}
            survivalBestWave={survivalBestWave}
            entryStage={result.entryStage}
            unlockedDifficulty={unlockedDifficulty}
            suppressEnterShortcut={Boolean(unlockOverlayVisible && unlockedDifficulty && !unlockOverlayDismissed)}
            levelMission={levelMission}
            onClaimMission={onClaimMission}
            unspentStatPoints={unspentStatPoints}
            droppedItems={droppedItems}
            coinsCollected={result.runCoins}
            coinsEarnedOverride={lastRunRewards?.coins}
            essenceEarnedOverride={lastRunRewards?.essence}
            onExitDungeon={mode === 'story' && result.victory && onExitDungeon && (runtimeRef.current?.state.episodePart === 3 || (runtimeRef.current?.state.episodePart ?? episodePart) === undefined) ? () => {
              if (isFullscreen) void toggleFullscreen();
              const rt = runtimeRef.current;
              if (rt) onHeroProgress?.(rt.state.player.level, rt.state.player.xp);
              onExitDungeon(rt?.state.chapter ?? result.stage, rt?.state.episodePart ?? episodePart);
            } : undefined}
          />
        )}
        {!result && snapshot.stageCleared && runtimeRef.current && (
          <ResultsScreen
            char={snapshot.char}
            companionChar={mode === 'story' && storySupport && storySupport.char !== snapshot.char ? storySupport.char : null}
            companionLoot={companionLoot}
            mode={mode}
            difficulty={difficulty}
            stage={snapshot.stage}
            victory
            finalVictory={false}
            stats={runtimeRef.current.state.stats}
            level={snapshot.level}
            maxHp={snapshot.maxHp}
            xp={snapshot.xp}
            nextXp={snapshot.nextXp}
            stageGoal={stageGoal}
            assets={assets}
            audio={audio}
            ambientParticles={graphicsSettings.ambientParticles}
            onReturnCamp={() => {
              const rt = runtimeRef.current;
              if (rt && mode !== 'training' && mode !== 'arena' && !stageClearBankedRef.current) {
                stageClearBankedRef.current = true;
                onRunEnd({ ...resultForState(rt.state), victory: true });
                rt.state.runCoins = 0;
              } else if (mode !== 'training' && mode !== 'arena') {
                onRecordHeroLevel?.(snapshot.char, rt?.state.player.level ?? snapshot.level);
              }
              if (isFullscreen) void toggleFullscreen();
              onExit();
            }}
            onReplay={replayStage}
            onNextStage={nextStage}
            onExitDungeon={mode === 'story' && onExitDungeon && ((runtimeRef.current?.state.episodePart ?? episodePart) === 3 || (runtimeRef.current?.state.episodePart ?? episodePart) === undefined) ? () => {
              const rt = runtimeRef.current;
              if (rt && !stageClearBankedRef.current) {
                stageClearBankedRef.current = true;
                onRunEnd({ ...resultForState(rt.state), victory: true });
                rt.state.runCoins = 0;
              } else if (rt) {
                onHeroProgress?.(rt.state.player.level, rt.state.player.xp);
              }
              if (isFullscreen) void toggleFullscreen();
              onExitDungeon(rt?.state.chapter ?? snapshot.stage, rt?.state.episodePart ?? episodePart);
            } : undefined}
            unlockedDifficulty={unlockedDifficulty}
            suppressEnterShortcut={Boolean(unlockOverlayVisible && unlockedDifficulty && !unlockOverlayDismissed)}
            levelMission={levelMission}
            onClaimMission={onClaimMission}
            unspentStatPoints={unspentStatPoints}
            droppedItems={droppedItems}
            coinsCollected={snapshot.runCoins}
          />
        )}
        {unlockOverlayVisible
          && !unlockOverlayDismissed
          && (unlockedDifficulty === 'normal' || unlockedDifficulty === 'hell') && (
            <DifficultyUnlockOverlay
              unlockedDifficulty={unlockedDifficulty}
              stage={snapshot.stage}
              audio={audio}
              ambientParticles={menuAmbientParticlesMode(graphicsSettings)}
              onDismiss={() => setUnlockOverlayDismissed(true)}
              onEnterDifficulty={(tier) => {
                if (isFullscreen) void toggleFullscreen();
                if (onEnterUnlockedDifficulty) onEnterUnlockedDifficulty(tier);
                else onExit();
              }}
            />
          )}
        {abyssOverlayVisible
          && !abyssOverlayDismissed
          && unlockOverlayDismissed && (
            <AbyssUnlockOverlay
              stage={snapshot.stage}
              difficulty={difficulty}
              audio={audio}
              ambientParticles={menuAmbientParticlesMode(graphicsSettings)}
              onDismiss={() => setAbyssOverlayDismissed(true)}
              onEnterAbyss={() => {
                if (isFullscreen) void toggleFullscreen();
                if (onEnterAbyss) onEnterAbyss();
                else onExit();
              }}
            />
          )}
        {pendingStage !== null && mode === 'arena' && arenaRival ? (
          <ArenaVsLoadingScreen
            playerChar={char}
            rival={arenaRival}
            arenaSave={arenaSave ?? emptyArenaSave()}
            ranked={arenaRanked}
            stage={pendingStage}
            assets={assets}
            audio={audio}
            onEnter={enterStage}
          />
        ) : pendingStage !== null && (
          // Story and Boss Rush pause between chapters/bosses behind this card.
          // Survival has no entrance screen any more: the menu's arena ladder is
          // its loading screen, and it only starts a run once that wave's art has
          // decoded, so there is nothing left to wait for here.
          <StageLoadingScreen
            stage={pendingStage}
            episodePart={episodePart}
            mode={mode}
            difficulty={difficulty}
            char={char}
            companionChar={mode === 'story' && storySupport && storySupport.char !== char ? storySupport.char : null}
            assets={assets}
            audio={audio}
            keybindings={keybindings}
            touchMode={touchMode}
            ambientParticles={graphicsSettings.ambientParticles}
            onEnter={enterStage}
            onCancel={() => onExit()}
          />
        )}
      </div>
      <div className={`battle-footer${char === 'zeko' ? ' zeko-battle-footer' : ''}`}>
        <div className="status-text">
          {heroControls.filter((c) => c.action === 'slash' || c.action === 'ultimate' || HERO_SKILL_IDS[char].includes(c.action as never)).map((ctrl, idx) => (
            <span key={ctrl.action}>{idx > 0 ? ' · ' : ''}<strong>{ctrl.keyLabel}</strong> {ctrl.label}</span>
          ))}
        </div>
        <div className="keyboard-help">
          <span><b>{moveLeftKey} {moveRightKey}</b> move</span>
          <span><b>{moveUpKey} {moveDownKey}</b> lane</span>
          {heroControls.map((ctrl) => (
            <span key={ctrl.action}><b>{ctrl.keyLabel}</b> {ctrl.label}</span>
          ))}
        </div>
      </div>
    </section>
  );
}
