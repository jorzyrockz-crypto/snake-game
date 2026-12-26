import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioManager } from './audio';
import { DungeonMusicEngine, sceneForMode, type MusicScene } from './dungeonMusic';
import type { AudioSettings } from './game/audioSettings';
import { BattleScreen } from './components/BattleScreen';
import { LandscapeGate } from './components/LandscapeGate';
import { MainMenu } from './components/MainMenu';
import { TitleScreen } from './components/TitleScreen';
import { AssetLibrary } from './game/assets';
import type { CharacterId, GameMode, RunResult, SaveData } from './game/types';
import type { Keybindings } from './game/keybindings';
import { loadSave, persistSave, resetSave } from './save';

export default function App() {
  const [save, setSave] = useState<SaveData>(loadSave);
  const [screen, setScreen] = useState<'title' | 'menu' | 'battle' | 'credits'>('title');
  const [assetNotice, setAssetNotice] = useState('');
  const [allArtReady, setAllArtReady] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [bossMusic, setBossMusic] = useState<{ active: boolean; phase: 1 | 2 }>({ active: false, phase: 1 });
  const [previewMusicScene, setPreviewMusicScene] = useState<MusicScene | null>(null);
  const assetsRef = useRef<AssetLibrary | null>(null);
  const audioRef = useRef<AudioManager | null>(null);
  const musicRef = useRef<DungeonMusicEngine | null>(null);
  if (!assetsRef.current) assetsRef.current = new AssetLibrary();
  if (!audioRef.current) audioRef.current = new AudioManager(save.audio);
  if (!musicRef.current) musicRef.current = new DungeonMusicEngine(save.audio);
  const assets = assetsRef.current;
  const audio = audioRef.current;
  const music = musicRef.current;

  useEffect(() => {
    let active = true;
    const startedAt = performance.now();
    assets.setProgressHandler((loaded, total) => {
      if (active && total > 0) setLoadProgress(Math.round((loaded / total) * 100));
    });
    void assets.loadBootAssets().then(() => {
      if (!active) return;
      if (assets.errors.length) setAssetNotice('Some art could not load. The fallback renderer is active.');
      // Let the loading bar land for a crisp beat, then unlock Home immediately
      // while skill VFX, Stage 1, and Stages 2–6 stream silently in the background.
      const wait = Math.max(0, 650 - (performance.now() - startedAt));
      window.setTimeout(() => {
        if (!active) return;
        setAllArtReady(true);
        void assets.startBackgroundPreload();
      }, wait);
    });
    return () => { active = false; };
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

  const updateKeybindings = useCallback((keybindings: Keybindings) => {
    updateSave({ keybindings });
  }, [updateSave]);

  const updateAudioSettings = useCallback((nextAudio: AudioSettings) => {
    audio.applySettings(nextAudio);
    music.applySettings(nextAudio);
    updateSave({ audio: nextAudio, muted: nextAudio.muted });
  }, [audio, music, updateSave]);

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

  const start = useCallback(() => {
    audio.startHunt();
    setScreen('battle');
  }, [audio]);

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

  return (
    <div id="app" className={appClassName}>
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
            onPreviewSfx={(kind) => audio.previewSfx(kind)}
            activePreviewScene={previewMusicScene}
            onPreviewScene={setPreviewMusicScene}
            onChangeKeybindings={updateKeybindings}
            onCredits={() => setScreen('credits')}
          />
        ) : screen === 'menu' ? (
          <MainMenu
            save={save}
            assets={assets}
            audio={audio}
            muted={save.muted}
            onToggleMute={toggleMute}
            onChangeKeybindings={updateKeybindings}
            onBackHome={goHome}
            onSelectChar={selectChar}
            onSelectMode={selectMode}
            onStart={start}
            onResetSave={reset}
          />
        ) : screen === 'credits' ? (
          <section className="credits-screen">
            <div className="title-eyebrow">THE MAKING OF THE FRONTIER</div>
            <h1>Credits</h1>
            <p>Shadow Breath: Demon Hunter</p>
            <p>Created as an original indie game project.</p>
            <button className="title-primary" type="button" onClick={() => setScreen('title')}>BACK TO TITLE</button>
          </section>
        ) : (
          <BattleScreen
            char={save.char}
            mode={save.mode}
            assets={assets}
            audio={audio}
            muted={save.muted}
            audioSettings={save.audio}
            onChangeAudio={updateAudioSettings}
            keybindings={save.keybindings}
            onChangeKeybindings={updateKeybindings}
            survivalBestScore={save.survivalBestScore}
            survivalBestWave={save.survivalBestWave}
            onToggleMute={toggleMute}
            onExit={exit}
            onRunEnd={runEnded}
            onBossMusicChange={handleBossMusicChange}
          />
        )}
      </main>
      <LandscapeGate />
    </div>
  );
}
