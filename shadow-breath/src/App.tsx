import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioManager } from './audio';
import { DungeonMusicEngine, sceneForMode, type MusicScene } from './dungeonMusic';
import type { AudioSettings } from './game/audioSettings';
import type { GraphicsSettings } from './game/graphicsSettings';
import { BattleScreen } from './components/BattleScreen';
import { BootLoadingScreen } from './components/BootLoadingScreen';
import type { LoadFileEntry } from './components/LoadFileList';
import { DownloadIndicator } from './components/DownloadIndicator';
import { LandscapeGate } from './components/LandscapeGate';
import { MainMenu } from './components/MainMenu';
import { TitleBackdropParticles } from './components/TitleBackdropParticles';
import { TitleScreen } from './components/TitleScreen';
import { AssetLibrary } from './game/assets';
import type { TouchButtonSlotId, TouchClusterId, TouchLayoutConfig, TouchOverlayMode } from './game/controls';
import { isDifficultyUnlocked, recordChapterStars, type DifficultyId } from './game/difficulty';
import type { CharacterId, GameMode, RunResult, SaveData } from './game/types';
import type { Keybindings } from './game/keybindings';
import { TouchControls } from './components/TouchControls';
import { TouchLayoutEditorBar } from './components/TouchLayoutEditorBar';
import { IN_APP_BACK_EVENT, TouchSafeguardHost } from './components/TouchSafeguardHost';
import { loadSave, persistSave, resetSave } from './save';

export default function App() {
  const [save, setSave] = useState<SaveData>(loadSave);
  const [screen, setScreen] = useState<'title' | 'menu' | 'battle' | 'credits'>('title');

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
  const [editingTouchLayout, setEditingTouchLayout] = useState(false);
  const [selectedTouchCluster, setSelectedTouchCluster] = useState<TouchClusterId>('combat');
  const [selectedTouchButton, setSelectedTouchButton] = useState<TouchButtonSlotId | null>(null);
  const assetsRef = useRef<AssetLibrary | null>(null);
  const audioRef = useRef<AudioManager | null>(null);
  const musicRef = useRef<DungeonMusicEngine | null>(null);
  if (!assetsRef.current) assetsRef.current = new AssetLibrary();
  if (!audioRef.current) audioRef.current = new AudioManager(save.audio);
  if (!musicRef.current) musicRef.current = new DungeonMusicEngine(save.audio);
  const assets = assetsRef.current;
  const audio = audioRef.current;
  const music = musicRef.current;
  const [bootFiles, setBootFiles] = useState<LoadFileEntry[]>(() =>
    assets.getBootKeys().map((key) => ({
      key,
      label: assets.fileForKey(key),
      status: assets.get(key) ? ('done' as const) : ('queued' as const),
    })),
  );
  const skipBootRef = useRef<(() => void) | null>(null);
  const handleSkipBoot = useCallback(() => skipBootRef.current?.(), []);

  useEffect(() => {
    let active = true;
    let lifted = false;
    let landingTimer: number | undefined;
    const startedAt = performance.now();
    assets.setProgressHandler((loaded, total) => {
      if (active && total > 0) setLoadProgress(Math.round((loaded / total) * 100));
    });
    // Per-file readout for the boot loading screen (cache hits included).
    assets.setBootFileHandler((key, file, status) => {
      if (!active) return;
      setBootFiles((prev) =>
        prev.map((entry) => (entry.key === key ? { ...entry, label: file, status } : entry)),
      );
    });
    const liftBoot = (fromSafety = false) => {
      if (!active || lifted) return;
      lifted = true;
      if (fromSafety) setLoadProgress(100);
      setAllArtReady(true);
      void assets.startBackgroundPreload();
    };
    // Tapping the finished boot screen skips the landing hold.
    skipBootRef.current = () => {
      if (landingTimer) window.clearTimeout(landingTimer);
      liftBoot();
    };
    // Hard boot safety ceiling (15s) so slow mobile Wi-Fi can never lock out Home forever
    const safetyUnlock = window.setTimeout(() => liftBoot(true), 15_000);
    void assets.loadBootAssets().then(() => {
      window.clearTimeout(safetyUnlock);
      if (!active) return;
      if (assets.errors.length) setAssetNotice('Some art could not load. The fallback renderer is active.');
      // Hold the boot screen ~1.5s so the file readout is actually readable
      // (even when every file came straight from cache), then unlock Home
      // immediately while Stage 1 streams silently in the background.
      const wait = Math.max(0, 1500 - (performance.now() - startedAt));
      landingTimer = window.setTimeout(() => liftBoot(), wait);
    });
    return () => {
      active = false;
      window.clearTimeout(safetyUnlock);
      if (landingTimer) window.clearTimeout(landingTimer);
      assets.setBootFileHandler(undefined);
      skipBootRef.current = null;
    };
  }, [assets]);

  useEffect(() => {
    audio.applySettings(save.audio);
    music.applySettings(save.audio);
  }, [audio, music, save.audio]);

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

  useEffect(() => {
    if (screen !== 'title' && previewMusicScene) setPreviewMusicScene(null);
  }, [screen, previewMusicScene]);

  useEffect(() => {
    return () => music.dispose();
  }, [music]);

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

  const updateSave = useCallback((patch: Partial<SaveData>) => {
    setSave((current) => {
      const next = { ...current, ...patch, version: 1 as const };
      persistSave(next);
      return next;
    });
  }, []);

  const selectChar = useCallback((char: CharacterId) => {
    updateSave({ char });
    audio.selectHunter(char);
  }, [audio, updateSave]);

  const selectMode = useCallback((mode: GameMode) => {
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

  const handleStoryChapterClear = useCallback((difficulty: DifficultyId, chapter: number, stars: number): DifficultyId | null => {
    const { unlocked } = recordChapterStars(save.chapterStars, difficulty, chapter, stars);
    setSave((current) => {
      const recorded = recordChapterStars(current.chapterStars, difficulty, chapter, stars);
      if (!recorded.improved) return current;
      const next = { ...current, chapterStars: recorded.next };
      persistSave(next);
      return next;
    });
    return unlocked;
  }, [save.chapterStars]);

  const updateKeybindings = useCallback((keybindings: Keybindings) => {
    updateSave({ keybindings });
  }, [updateSave]);

  const updateTouchOverlay = useCallback((touchOverlay: TouchOverlayMode) => {
    updateSave({ touchOverlay });
  }, [updateSave]);

  const updateShowTouchKeyHints = useCallback((showTouchKeyHints: boolean) => {
    updateSave({ showTouchKeyHints });
  }, [updateSave]);

  const updateTouchLayout = useCallback((touchLayout: TouchLayoutConfig) => {
    updateSave({ touchLayout });
  }, [updateSave]);

  const openTouchLayoutEditor = useCallback(() => {
    // Automatically enable Touch Overlay so the live panel & buttons appear right away
    setSave((current) => {
      if (current.touchOverlay !== 'off') return current;
      const next = { ...current, touchOverlay: 'on' as TouchOverlayMode };
      persistSave(next);
      return next;
    });
    setEditingTouchLayout(true);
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
    setSave((current) => {
      if (result.mode === 'survival') {
        const nextBestScore = Math.max(current.survivalBestScore, result.score);
        const nextBestWave = Math.max(current.survivalBestWave, result.stage);
        if (nextBestScore === current.survivalBestScore && nextBestWave === current.survivalBestWave) {
          return current;
        }
        const next = {
          ...current,
          survivalBestScore: nextBestScore,
          survivalBestWave: nextBestWave,
        };
        persistSave(next);
        return next;
      }
      if (result.mode === 'bossRush') {
        if (!result.victory) return current;
        const sec = Math.max(1, Math.round(result.stats.clearTime || 0));
        const prev = current.bossRushBestTime ?? 0;
        if (prev > 0 && sec >= prev) return current;
        const next = { ...current, bossRushBestTime: sec };
        persistSave(next);
        return next;
      }
      if (result.mode === 'lanternDefense') {
        const prevWave = current.lanternBestWave ?? 0;
        if (result.stage <= prevWave) return current;
        const next = { ...current, lanternBestWave: result.stage };
        persistSave(next);
        return next;
      }
      if (result.score <= current.best) return current;
      const next = { ...current, best: result.score };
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

  const openMenu = useCallback((mode?: GameMode) => {
    if (mode) updateSave({ mode });
    music.setScene('menu', save.char);
    audio.click('toggle', 0.5);
    setScreen('menu');
  }, [audio, music, save.char, updateSave]);

  const goHome = useCallback(() => {
    audio.click('toggle', 0.12);
    setScreen('title');
  }, [audio]);

  const start = useCallback((chapter?: number) => {
    if (typeof chapter === 'number' && Number.isFinite(chapter)) {
      setSelectedChapter(Math.max(1, Math.min(6, Math.floor(chapter))));
    }
    assets.prioritizeHeroVfx(save.char);
    audio.startHunt();
    setScreen('battle');
  }, [assets, audio, save.char]);

  const exit = useCallback(() => {
    audio.click('toggle', 0.2);
    setScreen('menu');
  }, [audio]);

  const isFullSpotlight = screen === 'menu' && allArtReady;
  const isBattleFull = screen === 'battle';
  const hideOuterChrome = screen === 'title' || screen === 'credits' || isFullSpotlight || isBattleFull;
  const appClassName = isFullSpotlight
    ? 'is-spotlight-full'
    : isBattleFull
      ? 'is-battle-full'
      : `app-screen-${screen}`;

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

  const handleFallbackInAppBack = useCallback(() => {
    if (editingTouchLayout) {
      setEditingTouchLayout(false);
      return;
    }
    if (screen === 'credits' || screen === 'menu') {
      goHome();
    }
  }, [editingTouchLayout, goHome, screen]);

  return (
    <div id="app" className={appClassName} data-gfx-preset={save.graphics.preset}>
      <TouchSafeguardHost screen={screen} onFallbackBack={handleFallbackInAppBack} />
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
            loading={!allArtReady}
            progress={loadProgress}
            onNewGame={() => openMenu('story')}
            onContinue={() => openMenu(save.mode)}
            onSurvival={() => openMenu('survival')}
            onToggleMute={toggleMute}
            onChangeAudio={updateAudioSettings}
            onChangeGraphics={updateGraphicsSettings}
            onPreviewSfx={(kind) => audio.previewSfx(kind)}
            activePreviewScene={previewMusicScene}
            onPreviewScene={setPreviewMusicScene}
            onChangeKeybindings={updateKeybindings}
            onChangeTouchOverlay={updateTouchOverlay}
            onChangeShowTouchKeyHints={updateShowTouchKeyHints}
            onEditTouchLayout={openTouchLayoutEditor}
            onCredits={() => setScreen('credits')}
          />
        ) : screen === 'menu' ? (
          <MainMenu
            save={save}
            selectedChapter={selectedChapter}
            assets={assets}
            audio={audio}
            muted={save.muted}
            onToggleMute={toggleMute}
            onChangeKeybindings={updateKeybindings}
            onChangeTouchOverlay={updateTouchOverlay}
            onChangeShowTouchKeyHints={updateShowTouchKeyHints}
            onEditTouchLayout={openTouchLayoutEditor}
            onBackHome={goHome}
            onSelectChar={selectChar}
            onSelectMode={selectMode}
            onSelectDifficulty={selectDifficulty}
            onSelectChapter={setSelectedChapter}
            onStart={start}
            onResetSave={reset}
          />
        ) : screen === 'credits' ? (
          <section className="credits-screen credits-editorial">
            <TitleBackdropParticles mode={save.graphics.ambientParticles} />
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
          <BattleScreen
            char={save.char}
            mode={save.mode}
            difficulty={save.difficulty}
            initialChapter={selectedChapter}
            assets={assets}
            audio={audio}
            muted={save.muted}
            audioSettings={save.audio}
            onChangeAudio={updateAudioSettings}
            graphicsSettings={save.graphics}
            onChangeGraphics={updateGraphicsSettings}
            keybindings={save.keybindings}
            onChangeKeybindings={updateKeybindings}
            touchOverlay={save.touchOverlay}
            onChangeTouchOverlay={updateTouchOverlay}
            showTouchKeyHints={save.showTouchKeyHints}
            onChangeShowTouchKeyHints={updateShowTouchKeyHints}
            touchLayout={save.touchLayout}
            onChangeTouchLayout={updateTouchLayout}
            onEditTouchLayout={openTouchLayoutEditor}
            survivalBestScore={save.survivalBestScore}
            survivalBestWave={save.survivalBestWave}
            onToggleMute={toggleMute}
            onExit={exit}
            onRunEnd={runEnded}
            onStoryChapterClear={handleStoryChapterClear}
            onBossMusicChange={handleBossMusicChange}
          />
        )}
      </main>
      <DownloadIndicator assets={assets} inBattle={screen === 'battle'} />
      {editingTouchLayout && (
        <div
          className="battle-screen show-touch-overlay touch-layout-preview-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Customize touch controls layout"
        >
          <div className="touch-preview-backdrop" />
          <div className="touch-preview-stage">
            <TouchLayoutEditorBar
              layout={save.touchLayout}
              selectedCluster={selectedTouchCluster}
              onSelectCluster={setSelectedTouchCluster}
              selectedButton={selectedTouchButton}
              onSelectButton={setSelectedTouchButton}
              onChangeLayout={updateTouchLayout}
              onDone={() => {
                setSelectedTouchButton(null);
                setEditingTouchLayout(false);
              }}
            />
            <TouchControls
              char={save.char}
              active
              editing
              keybindings={save.keybindings}
              showKeyHints={save.showTouchKeyHints}
              layout={save.touchLayout}
              selectedCluster={selectedTouchCluster}
              onSelectCluster={setSelectedTouchCluster}
              selectedButton={selectedTouchButton}
              onSelectButton={setSelectedTouchButton}
              onChangeLayout={updateTouchLayout}
            />
          </div>
        </div>
      )}
      <LandscapeGate />
      {!allArtReady && (
        <BootLoadingScreen files={bootFiles} progress={loadProgress} onSkip={handleSkipBoot} />
      )}
    </div>
  );
}
