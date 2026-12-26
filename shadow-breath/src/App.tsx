import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioManager } from './audio';
import { DungeonMusicEngine, sceneForMode } from './dungeonMusic';
import { BattleScreen } from './components/BattleScreen';
import { LandscapeGate } from './components/LandscapeGate';
import { MainMenu } from './components/MainMenu';
import { TitleScreen } from './components/TitleScreen';
import { AssetLibrary } from './game/assets';
import type { CharacterId, GameMode, RunResult, SaveData } from './game/types';
import { loadSave, persistSave, resetSave } from './save';

export default function App() {
  const [save, setSave] = useState<SaveData>(loadSave);
  const [screen, setScreen] = useState<'title' | 'menu' | 'battle' | 'credits'>('title');
  const [assetNotice, setAssetNotice] = useState('');
  const [allArtReady, setAllArtReady] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [bossMusic, setBossMusic] = useState<{ active: boolean; phase: 1 | 2 }>({ active: false, phase: 1 });
  const assetsRef = useRef<AssetLibrary | null>(null);
  const audioRef = useRef<AudioManager | null>(null);
  const musicRef = useRef<DungeonMusicEngine | null>(null);
  if (!assetsRef.current) assetsRef.current = new AssetLibrary();
  if (!audioRef.current) audioRef.current = new AudioManager(save.muted);
  if (!musicRef.current) musicRef.current = new DungeonMusicEngine(save.muted);
  const assets = assetsRef.current;
  const audio = audioRef.current;
  const music = musicRef.current;

  useEffect(() => {
    let active = true;
    const startedAt = performance.now();
    assets.setProgressHandler((loaded, total) => {
      if (active && total > 0) setLoadProgress(Math.round((loaded / total) * 100));
    });
    void assets.loadAll().then(() => {
      if (!active) return;
      if (assets.errors.length) setAssetNotice('Some art could not load. The fallback renderer is active.');
      // Let the loading screen land for a beat even on a fast/cached connection.
      const wait = Math.max(0, 1100 - (performance.now() - startedAt));
      window.setTimeout(() => { if (active) setAllArtReady(true); }, wait);
    });
    return () => { active = false; };
  }, [assets]);

  useEffect(() => {
    audio.setMuted(save.muted);
    music.setMuted(save.muted);
  }, [audio, music, save.muted]);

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
  }, [music, screen, allArtReady, save.char, save.mode, bossMusic.active, bossMusic.phase]);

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

  const toggleMute = useCallback(() => {
    setSave((current) => {
      const next = { ...current, muted: !current.muted };
      persistSave(next);
      audio.setMuted(next.muted);
      music.setMuted(next.muted);
      if (!next.muted) audio.click('toggle', 0.85);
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
    audio.setMuted(next.muted);
    music.setMuted(next.muted);
    audio.click('danger', 0.9);
  }, [audio, music]);

  const openMenu = useCallback((mode?: GameMode) => {
    if (mode) updateSave({ mode });
    music.setScene('menu', save.char);
    audio.click('toggle', 0.5);
    setScreen('menu');
  }, [audio, music, save.char, updateSave]);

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
            onCredits={() => setScreen('credits')}
          />
        ) : screen === 'menu' ? (
          <MainMenu
            save={save}
            assets={assets}
            audio={audio}
            muted={save.muted}
            onToggleMute={toggleMute}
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
