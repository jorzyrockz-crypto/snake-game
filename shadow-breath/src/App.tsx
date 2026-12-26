import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioManager } from './audio';
import { BattleScreen } from './components/BattleScreen';
import { MainMenu } from './components/MainMenu';
import { TitleScreen } from './components/TitleScreen';
import { AssetLibrary } from './game/assets';
import type { CharacterId, GameMode, RunResult, SaveData } from './game/types';
import { loadSave, persistSave, resetSave } from './save';

type Screen = 'title' | 'menu' | 'battle' | 'credits';

export default function App() {
  const [save, setSave] = useState<SaveData>(loadSave);
  const [screen, setScreen] = useState<Screen>('title');
  const [assetNotice, setAssetNotice] = useState('');
  const [allArtReady, setAllArtReady] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const assetsRef = useRef<AssetLibrary | null>(null);
  const audioRef = useRef<AudioManager | null>(null);
  if (!assetsRef.current) assetsRef.current = new AssetLibrary();
  if (!audioRef.current) audioRef.current = new AudioManager(save.muted);
  const assets = assetsRef.current;
  const audio = audioRef.current;

  useEffect(() => {
    let active = true;
    const startedAt = performance.now();
    assets.setProgressHandler((loaded, total) => { if (active && total > 0) setLoadProgress(Math.round((loaded / total) * 100)); });
    void assets.loadCharacters().then(() => {
      if (!active) return;
      if (assets.errors.length) setAssetNotice('Some art could not load. The fallback renderer is active.');
      const wait = Math.max(0, 1100 - (performance.now() - startedAt));
      window.setTimeout(() => { if (active) setAllArtReady(true); }, wait);
    });
    return () => { active = false; };
  }, [assets]);

  useEffect(() => {
    let active = true;
    let checking = false;
    const checkForUpdate = async () => {
      if (checking) return;
      checking = true;
      try {
        const response = await fetch(import.meta.env.BASE_URL + 'version.json?check=' + Date.now(), { cache: 'no-store' });
        if (!response.ok) return;
        const remote = await response.json() as { version?: string };
        if (active && remote.version && remote.version !== __APP_VERSION__) setUpdateAvailable(true);
      } catch { /* Offline or temporarily unavailable: keep the game playable. */ }
      finally { checking = false; }
    };
    void checkForUpdate();
    const interval = window.setInterval(checkForUpdate, 60_000);
    window.addEventListener('focus', checkForUpdate);
    return () => { active = false; window.clearInterval(interval); window.removeEventListener('focus', checkForUpdate); };
  }, []);

  const applyUpdate = useCallback(() => {
    const url = new URL(window.location.href);
    url.searchParams.set('update', String(Date.now()));
    window.location.replace(url.toString());
  }, []);

  useEffect(() => audio.setMuted(save.muted), [audio, save.muted]);
  const updateSave = useCallback((patch: Partial<SaveData>) => {
    setSave(current => { const next = { ...current, ...patch, version: 1 as const }; persistSave(next); return next; });
  }, []);
  const selectChar = useCallback((char: CharacterId) => { updateSave({ char }); audio.click(); }, [audio, updateSave]);
  const selectMode = useCallback((mode: GameMode) => { updateSave({ mode }); audio.click(); }, [audio, updateSave]);
  const toggleMute = useCallback(() => {
    setSave(current => { const next = { ...current, muted: !current.muted }; persistSave(next); return next; });
  }, []);
  const runEnded = useCallback((result: RunResult) => {
    setSave(current => { if (result.score <= current.best) return current; const next = { ...current, best: result.score }; persistSave(next); return next; });
  }, []);
  const reset = useCallback(() => { const next = resetSave(); setSave(next); audio.setMuted(next.muted); }, [audio]);
  const start = useCallback(() => { audio.startMusic(); audio.click(); setScreen('battle'); }, [audio]);
  const openMenu = useCallback((mode?: GameMode) => { if (mode) updateSave({ mode }); audio.startMusic(); audio.click(); setScreen('menu'); void assets.loadAll(); }, [assets, audio, updateSave]);
  const exit = useCallback(() => { audio.click(); setScreen('title'); }, [audio]);

  return (
    <div id="app" className={`app-screen-${screen}`}>
      {screen !== 'battle' && screen !== 'credits' && <header className="topbar title-appbar">
        <div className="brand"><div className="brand-mark">◇</div><div><div className="brand-name">SHADOW BREATH</div><div className="brand-sub">DEMON HUNTER</div></div></div>
        <button id="muteBtn" className="icon-btn" type="button" aria-label="Toggle sound" onClick={toggleMute}>{save.muted ? 'Sound off' : 'Sound on'}</button>
      </header>}
      {assetNotice && <div className="asset-warning" role="status">{assetNotice}</div>}
      <main>
        {screen === 'title' ? <TitleScreen save={save} loading={!allArtReady} progress={loadProgress} onNewGame={() => openMenu('story')} onContinue={() => openMenu(save.mode)} onSurvival={() => openMenu('survival')} onToggleMute={toggleMute} onCredits={() => setScreen('credits')} updateAvailable={updateAvailable} onApplyUpdate={applyUpdate} /> :
          screen === 'menu' ? <MainMenu save={save} assets={assets} onSelectChar={selectChar} onSelectMode={selectMode} onStart={start} onBack={() => setScreen('title')} onResetSave={reset} /> :
          screen === 'credits' ? <section className="credits-screen"><div className="title-eyebrow">THE MAKING OF THE FRONTIER</div><h1>Credits</h1><p>Shadow Breath: Demon Hunter</p><p>Created as an original indie game project.</p><button className="title-primary" onClick={() => setScreen('title')}>BACK TO TITLE</button></section> :
          <BattleScreen char={save.char} mode={save.mode} assets={assets} audio={audio} muted={save.muted} onToggleMute={toggleMute} onExit={exit} onRunEnd={runEnded} />}
      </main>
    </div>
  );
}
