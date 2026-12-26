import { useCallback, useEffect, useRef, useState } from 'react';
import type { AudioManager } from '../audio';
import type { AssetLibrary } from '../game/assets';
import type { AudioSettings } from '../game/audioSettings';
import type { Keybindings } from '../game/keybindings';
import { BASIC_ATTACK_NAMES, CHARACTERS, HERO_SKILL_IDS, SKILL_DEFINITIONS, STORY_CHAPTERS, backdropForStage, goalFor } from '../game/config';
import { createGameState, hudForState } from '../game/simulation';
import { GameRuntime } from '../game/runtime';
import type { CharacterId, GameMode, HudSnapshot, RunResult } from '../game/types';
import { AudioSettingsPanel } from './AudioSettingsPanel';
import { DesktopCanvasHUD } from './DesktopCanvasHUD';
import { KeybindingsPanel } from './KeybindingsPanel';
import { MobileHUD } from './MobileHUD';
import { TouchControls } from './TouchControls';
import { ResultsScreen } from './ResultsScreen';
import { StageLoadingScreen, stageDecodeEntries } from './StageLoadingScreen';
import { useFullscreen } from '../useFullscreen';

interface BattleScreenProps {
  char: CharacterId;
  mode: GameMode;
  assets: AssetLibrary;
  audio: AudioManager;
  muted: boolean;
  audioSettings: AudioSettings;
  onChangeAudio: (next: AudioSettings) => void;
  keybindings: Keybindings;
  onChangeKeybindings: (next: Keybindings) => void;
  survivalBestScore?: number;
  survivalBestWave?: number;
  onToggleMute: () => void;
  onExit: () => void;
  onRunEnd: (result: RunResult) => void;
  onBossMusicChange?: (active: boolean, phase: 1 | 2) => void;
}

function hasTouchInput(): boolean {
  if (typeof window === 'undefined') return false;
  return navigator.maxTouchPoints > 0
    || window.matchMedia('(any-pointer: coarse)').matches
    || window.matchMedia('(pointer: coarse)').matches;
}

function initialSnapshot(char: CharacterId, mode: GameMode): HudSnapshot {
  return hudForState(createGameState(char, mode));
}

export function BattleScreen({
  char,
  mode,
  assets,
  audio,
  muted,
  audioSettings,
  onChangeAudio,
  keybindings,
  onChangeKeybindings,
  survivalBestScore = 0,
  survivalBestWave = 0,
  onToggleMute,
  onExit,
  onRunEnd,
  onBossMusicChange,
}: BattleScreenProps) {
  const shellRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const runtimeRef = useRef<GameRuntime | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { isFullscreen, supported: canFullscreen, toggleFullscreen } = useFullscreen(shellRef, canvasRef);
  const [snapshot, setSnapshot] = useState<HudSnapshot>(() => initialSnapshot(char, mode));
  const [paused, setPaused] = useState(false);
  const [pausePanel, setPausePanel] = useState<'none' | 'audio' | 'controls'>('none');
  const [result, setResult] = useState<RunResult | null>(null);
  const [toast, setToast] = useState('');
  const [touchMode, setTouchMode] = useState(hasTouchInput);
  const touchModeRef = useRef(touchMode);
  const snapshotRef = useRef(snapshot);
  const [pendingStage, setPendingStage] = useState<number | null>(null);
  const prevStageRef = useRef(1);
  const pendingRef = useRef(false);
  const prefetchedStageRef = useRef(0);
  const basicName = BASIC_ATTACK_NAMES[char];
  const ultimateName = CHARACTERS[char].ultimate.replace(' (Shadow Burst)', '');

  const restoreCanvasFocus = useCallback(() => {
    canvasRef.current?.focus({ preventScroll: true });
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), 1700);
  }, []);

  useEffect(() => {
    const coarsePointer = window.matchMedia('(any-pointer: coarse)');
    const updateTouchMode = () => {
      const next = hasTouchInput();
      touchModeRef.current = next;
      setTouchMode(next);
    };
    updateTouchMode();
    coarsePointer.addEventListener('change', updateTouchMode);
    window.addEventListener('touchstart', updateTouchMode, { passive: true });
    return () => {
      coarsePointer.removeEventListener('change', updateTouchMode);
      window.removeEventListener('touchstart', updateTouchMode);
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
          && current.stageCleared === nextSnapshot.stageCleared) return;
        snapshotRef.current = nextSnapshot;
        setSnapshot(nextSnapshot);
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
        setResult(nextResult);
        setPaused(false);
        onRunEnd(nextResult);
      },
      onToast: showToast,
    });
    runtimeRef.current = runtime;
    runtime.setKeybindings(keybindings);
    runtime.start();
    canvas.focus();
    return () => {
      runtime.destroy();
      if (runtimeRef.current === runtime) runtimeRef.current = null;
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [assets, audio, char, mode, onRunEnd, showToast]);

  // Stage loading screen: Story pauses between chapters with the loading
  // card; Endless Survival transitions seamlessly inside the live arena.
  useEffect(() => {
    const previous = prevStageRef.current;
    prevStageRef.current = snapshot.stage;
    if (mode === 'story' && snapshot.stage > previous && !result && !pendingRef.current) {
      pendingRef.current = true;
      setPendingStage(snapshot.stage);
      runtimeRef.current?.setPaused(true);
    }
  }, [mode, snapshot.stage, result]);

  // Prefetch (decode) the next stage's art while this stage's boss is alive,
  // so the transition screen is usually ready the moment the boss falls.
  useEffect(() => {
    const runtime = runtimeRef.current;
    if (!runtime || result || pendingStage !== null) return;
    if (runtime.state.bossSpawned && !runtime.state.bossDefeated && prefetchedStageRef.current !== snapshot.stage) {
      prefetchedStageRef.current = snapshot.stage;
      const entries = stageDecodeEntries(snapshot.stage + 1);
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
    if (!paused) setPausePanel('none');
  }, [paused]);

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
    prevStageRef.current = 1;
    prefetchedStageRef.current = 0;
    pendingRef.current = false;
    setPendingStage(null);
  }, [char, mode]);

  const enterStage = () => {
    pendingRef.current = false;
    setPendingStage(null);
    const runtime = runtimeRef.current;
    if (runtime) {
      runtime.state.bannerTime = 0;
      runtime.setPaused(false);
    }
  };

  // Results-screen actions: replay restarts the current stage in place,
  // Next Stage advances the sim (which then triggers the loading screen).
  const replayStage = () => {
    setResult(null);
    setToast('');
    const runtime = runtimeRef.current;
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
    if (mode === 'story') {
      // Keep the sim paused across the chapter-loading screen until enterStage() runs.
      const next = snapshot.stage + 1;
      pendingRef.current = true;
      prevStageRef.current = next;
      setPendingStage(next);
      runtime.advanceStage(true);
      return;
    }
    runtime.advanceStage(false);
  };

  const stageGoal = snapshot.goal - (snapshot.stage > 1 ? goalFor(mode, snapshot.stage - 1) : 0);

  return (
    <section className={`screen battle-screen${touchMode ? ' touch-mode' : ' has-canvas-hud'}`} id="battleScreen" data-touch-mode={touchMode ? 'true' : 'false'}>
      <div className="canvas-shell" ref={shellRef}>
        <canvas id="game" ref={canvasRef} width={960} height={540} tabIndex={0} aria-label="Shadow Breath battlefield" />
        <div className="canvas-vignette" />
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
            onPause={() => runtimeRef.current?.togglePause()}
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
            onPause={() => runtimeRef.current?.togglePause()}
          />
        )}
        <TouchControls
          char={char}
          active={touchMode}
          runtimeRef={runtimeRef}
          onAction={(action) => runtimeRef.current?.dispatch(action)}
          onTouch={(action, pointerId, active) => runtimeRef.current?.setTouch(action, pointerId, active)}
          onRelease={(pointerId) => runtimeRef.current?.clearTouch(pointerId)}
        />
        <div id="gameToast" className="toast" hidden={!toast}>{toast}</div>
        <div id="pauseOverlay" className="overlay" hidden={!paused || !!result}>
          <div className={`overlay-card${pausePanel !== 'none' ? ' has-keybinds' : ''}`}>
            <div className="overlay-kicker">Take a breath</div><div className="overlay-title">Paused</div>
            <div className="overlay-sub">The hunt will wait. Resume when you are ready.</div>
            {pausePanel === 'audio' && (
              <div className="pause-keybinds-wrap">
                <AudioSettingsPanel
                  settings={audioSettings}
                  onChange={onChangeAudio}
                  onPreviewSfx={(kind) => audio.previewSfx(kind)}
                  compact
                />
              </div>
            )}
            {pausePanel === 'controls' && (
              <div className="pause-keybinds-wrap">
                <KeybindingsPanel
                  keybindings={keybindings}
                  onChange={onChangeKeybindings}
                  onListeningChange={(listening) => runtimeRef.current?.setListeningForKeybind(listening)}
                  compact
                />
              </div>
            )}
            <div className="overlay-actions" style={{ marginTop: 20 }}>
              <button id="resumeBtn" className="primary-btn" type="button" onClick={() => { runtimeRef.current?.togglePause(); restoreCanvasFocus(); }}>Resume</button>
              <button id="pauseAudioBtn" className="secondary-btn" type="button" data-sfx="toggle" onClick={() => setPausePanel((p) => (p === 'audio' ? 'none' : 'audio'))}>
                {pausePanel === 'audio' ? 'Hide Audio' : 'Audio'}
              </button>
              <button id="pauseControlsBtn" className="secondary-btn" type="button" data-sfx="toggle" onClick={() => setPausePanel((p) => (p === 'controls' ? 'none' : 'controls'))}>
                {pausePanel === 'controls' ? 'Hide Controls' : 'Controls'}
              </button>
              <button id="pauseMenuBtn" className="secondary-btn" type="button" onClick={() => { if (isFullscreen) void toggleFullscreen(); onExit(); }}>Main menu</button>
            </div>
          </div>
        </div>
        {/* Victory / defeat report and stage transitions live inside .canvas-shell so they stay visible in fullscreen. */}
        {result && (
          <ResultsScreen
            char={char}
            mode={mode}
            stage={snapshot.stage}
            victory={result.victory}
            finalVictory={result.victory && mode === 'story' && snapshot.stage >= STORY_CHAPTERS}
            stats={result.stats}
            level={result.level}
            maxHp={snapshot.maxHp}
            xp={snapshot.xp}
            nextXp={snapshot.nextXp}
            stageGoal={stageGoal}
            assets={assets}
            onReturnCamp={() => { if (isFullscreen) void toggleFullscreen(); onExit(); }}
            onReplay={replayStage}
            survivalBestScore={survivalBestScore}
            survivalBestWave={survivalBestWave}
          />
        )}
        {!result && snapshot.stageCleared && runtimeRef.current && (
          <ResultsScreen
            char={char}
            mode={mode}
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
            onReturnCamp={() => { if (isFullscreen) void toggleFullscreen(); onExit(); }}
            onReplay={replayStage}
            onNextStage={nextStage}
          />
        )}
        {pendingStage !== null && (
          <StageLoadingScreen stage={pendingStage} mode={mode} char={char} assets={assets} onEnter={enterStage} />
        )}
      </div>
      <div className={`battle-footer${char === 'zeko' ? ' zeko-battle-footer' : ''}`}>
        <div className="status-text"><strong>J</strong> {basicName}{HERO_SKILL_IDS[char].map((skill) => <span key={skill}> · <strong>{SKILL_DEFINITIONS[skill].key}</strong> {SKILL_DEFINITIONS[skill].name}</span>)} · <strong>E / K</strong> {ultimateName}</div>
        <div className="keyboard-help"><span><b>A D</b> move</span><span><b>W S</b> lane</span><span><b>Space</b> jump</span><span><b>J</b> {basicName}</span><span><b>L</b> heavy</span>{HERO_SKILL_IDS[char].map((skill) => <span key={skill}><b>{SKILL_DEFINITIONS[skill].key}</b> {SKILL_DEFINITIONS[skill].name}</span>)}<span><b>E / K</b> {ultimateName}</span><span><b>Shift</b> dash</span></div>
      </div>
    </section>
  );
}
