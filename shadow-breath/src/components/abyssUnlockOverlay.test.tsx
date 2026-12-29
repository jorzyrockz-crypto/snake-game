// The Abyss now follows Chapter VI on every tier, so the celebration overlay has
// to speak for the tier that was actually cleared. Rendering it keeps the copy
// honest: a stale "Hell Cleared" kicker promised a fight the player had not
// earned on the difficulty they were playing.
import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { AbyssUnlockOverlay } from './AbyssUnlockOverlay';
import { STORY_CHAPTERS } from '../game/config';
import type { DifficultyId } from '../game/difficulty';
import type { AmbientParticlesMode } from '../game/graphicsSettings';

const plain = (html: string) => html.replace(/<!-- -->/g, '');

function overlay(difficulty: DifficultyId, ambientParticles: AmbientParticlesMode = 'full') {
  return plain(renderToString(
    <AbyssUnlockOverlay
      stage={STORY_CHAPTERS}
      difficulty={difficulty}
      ambientParticles={ambientParticles}
      onDismiss={() => {}}
      onEnterAbyss={() => {}}
    />,
  ));
}

describe('Abyss unlock overlay copy', () => {
  it('announces the tier that cleared Chapter VI', () => {
    expect(overlay('easy')).toContain(`Easy Cleared · ${STORY_CHAPTERS} / ${STORY_CHAPTERS} Lords Broken`);
    expect(overlay('normal')).toContain(`Normal Cleared · ${STORY_CHAPTERS} / ${STORY_CHAPTERS} Lords Broken`);
    expect(overlay('hell')).toContain(`Hell Cleared · ${STORY_CHAPTERS} / ${STORY_CHAPTERS} Lords Broken`);
  });

  it('never names a tier other than the one just cleared', () => {
    const easy = overlay('easy');
    expect(easy).not.toContain('Hell Cleared');
    expect(easy).not.toContain('Normal Cleared');
  });

  it('lights only the cleared step of the difficulty trail', () => {
    const easy = overlay('easy');
    // One cleared step (the tier) plus the ABYSS step; the other two tiers dim.
    expect(easy.match(/dunlock-tier-step is-cleared/g)?.length ?? 0).toBe(1);
    expect(easy.match(/dunlock-tier-step is-locked/g)?.length ?? 0).toBe(2);
    expect(easy).toContain('dunlock-tier-step is-unlocked');
  });

  it('always headlines Abyss Mode Unlocked and offers the teleport', () => {
    const html = overlay('normal');
    expect(html).toContain('Abyss Mode Unlocked');
    expect(html).toContain('Enter the Abyss');
  });
});
