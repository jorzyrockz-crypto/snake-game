import { useEffect, useRef } from 'react';
import { BASIC_ATTACK_NAMES, CHARACTERS, HERO_SKILL_IDS, SKILL_DEFINITIONS, STORY_CHAPTERS } from '../game/config';
import type { CharacterId, GameMode, SaveData } from '../game/types';
import { CharacterCard } from './CharacterCard';
import { drawCharacterPreview } from '../game/renderer';
import type { AssetLibrary } from '../game/assets';

interface MainMenuProps {
  save: SaveData;
  assets: AssetLibrary;
  onSelectChar: (id: CharacterId) => void;
  onSelectMode: (mode: GameMode) => void;
  onStart: () => void;
  onBack: () => void;
  onResetSave: () => void;
}

export function MainMenu({ save, assets, onSelectChar, onSelectMode, onStart, onBack, onResetSave }: MainMenuProps) {
  const hunterCount = Object.keys(CHARACTERS).length;
  const selectedHunter = CHARACTERS[save.char];
  const portraitRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = portraitRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    let frame = 0;
    const draw = (timestamp: number) => {
      drawCharacterPreview(context, save.char, assets, timestamp);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [assets, save.char]);

  const stats = [
    { label: 'Attack', value: selectedHunter.damage, max: 100 },
    { label: 'Defense', value: selectedHunter.hp, max: 240 },
    { label: 'Mobility', value: selectedHunter.speed, max: 10 },
    { label: 'Reach', value: selectedHunter.range, max: 220 },
  ];

  return (
    <section className="screen menu-screen dossier-screen" id="menuScreen">
      <div className="selection-topbar"><button className="back-home-btn" onClick={onBack}>← MAIN MENU</button><span>HUNTER SELECTION / {save.mode === 'story' ? 'STORY CAMPAIGN' : 'ENDLESS SURVIVAL'}</span></div>
      <header className="hunter-select-heading">
        <div><div className="eyebrow">THE WISTERIA FRONTIER · SIX WARRIORS</div><h1>Choose your <span>Hunter</span></h1><p>Select your fighter. Study their signature style. Enter the hunt.</p></div>
        <div className="hunter-select-count"><strong>{String(hunterCount).padStart(2, '0')}</strong><span>HUNTERS AVAILABLE</span></div>
      </header>

      <div className="dossier-layout">
        <section className="dossier-portrait-panel" aria-label={selectedHunter.name + ' character portrait'}>
          <div className="dossier-portrait-glow" style={{ background: selectedHunter.color }} />
          <canvas className="dossier-portrait" ref={portraitRef} width={420} height={520} aria-label={selectedHunter.name + ' animated preview'} />
          <div className="dossier-portrait-caption"><span>SELECTED HUNTER</span><strong>{selectedHunter.name}</strong><small>{selectedHunter.className}</small></div>
        </section>

        <section className="dossier-info-panel">
          <div className="dossier-kicker">HUNTER DOSSIER / {selectedHunter.id.toUpperCase()}</div>
          <div className="dossier-role">{selectedHunter.id === 'yuki' ? 'CONTROL · DEFENSE' : selectedHunter.id === 'ren' ? 'AGGRESSION · BURN' : selectedHunter.id === 'lumi' ? 'RANGE · SPIRIT THREADS' : selectedHunter.id === 'theo' ? 'GUARD · COMPANION' : selectedHunter.id === 'vexa' ? 'ILLUSION · SHADOW HEX' : 'MOBILITY · CHAIN LIGHTNING'}</div>
          <h2>{selectedHunter.name}</h2>
          <h3>{selectedHunter.className}</h3>
          <p className="dossier-description">{selectedHunter.description}</p>

          <div className="dossier-stats" aria-label="Hunter attributes">
            {stats.map(stat => <div className="dossier-stat" key={stat.label}>
              <div><span>{stat.label}</span><strong>{stat.value}</strong></div>
              <div className="dossier-stat-track"><i style={{ width: Math.max(8, Math.min(100, stat.value / stat.max * 100)) + '%' }} /></div>
            </div>)}
          </div>

          <div className="dossier-skill">
            <span>SIGNATURE ABILITY · SHADOW BURST</span>
            <strong>{selectedHunter.ultimate}</strong>
            <p>{selectedHunter.skillDescription}</p>
          </div>
          <div className="dossier-controls">
            <span><b>J</b> {BASIC_ATTACK_NAMES[save.char]}</span>
            {HERO_SKILL_IDS[save.char].map(skill => <span key={skill}><b>{SKILL_DEFINITIONS[skill].key}</b> {SKILL_DEFINITIONS[skill].name}</span>)}
            <span><b>E / K</b> Ultimate</span>
          </div>
        </section>

        <aside className="dossier-mission-panel" aria-label="Mission briefing">
          <div className="mission-topline"><span className="mission-seal">✦</span><span>MISSION BRIEFING</span></div>
          <div className="mode-switch" aria-label="Game mode">
            <button className={`mode-btn${save.mode === 'story' ? ' active' : ''}`} type="button" aria-pressed={save.mode === 'story'} onClick={() => onSelectMode('story')}>✧ Story</button>
            <button className={`mode-btn${save.mode === 'survival' ? ' active' : ''}`} type="button" aria-pressed={save.mode === 'survival'} onClick={() => onSelectMode('survival')}>∞ Survival</button>
          </div>
          <div className="mission-kicker">{save.mode === 'story' ? 'THE MAIN CAMPAIGN' : 'SURVIVE THE NIGHT'}</div>
          <h3>{save.mode === 'story' ? 'The Wisteria Frontier' : 'Endless Night'}</h3>
          <p>{save.mode === 'story' ? 'A corrupted shrine. A growing demon army. Fight through six chapters and face the darkness waiting at the end.' : 'The demon ranks never stop. Hold your ground, build your score, and see how long your hunter can endure.'}</p>
          <div className="mission-facts">
            <div><span>CAMPAIGN LENGTH</span><strong>{save.mode === 'story' ? `${STORY_CHAPTERS} chapters` : 'Unlimited waves'}</strong></div>
            <div><span>LOCAL BEST</span><strong>{save.best ? save.best.toLocaleString() : '—'}</strong></div>
          </div>
          <button className="primary-btn" type="button" id="startBtn" onClick={onStart}><span><small>YOUR NEXT CHAPTER BEGINS</small>Enter the hunt</span><b aria-hidden="true">↗</b></button>
          <div className="mission-foot"><span className="mission-dot" /> Progress and best score are saved locally.</div>
        </aside>
      </div>

      <section className="dossier-roster-panel">
        <div className="dossier-roster-heading"><span>CHOOSE YOUR HUNTER</span><small>{selectedHunter.name} SELECTED · {hunterCount} AVAILABLE</small></div>
        <div className="dossier-roster" id="roster">{Object.values(CHARACTERS).map(character => <CharacterCard key={character.id} character={character} selected={save.char === character.id} assets={assets} onSelect={onSelectChar} />)}</div>
      </section>
      <div className="menu-footer"><span>SHADOW BREATH <i>·</i> A hunter's resolve is stronger than the night.</span><button type="button" className="reset-btn" onClick={onResetSave}>Reset local save</button></div>
    </section>
  );
}
