import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { AudioManager } from '../audio';
import { assetUrl } from '../game/assets';
import { CHARACTERS } from '../game/config';
import {
  SKILL_BRANCHES,
  canUnlockNode,
  getHeroSkillTree,
  heroSkillTreeSaveFor,
  isPrereqMet,
  nextNodeCost,
  nodeRankFor,
  spentOnHeroTree,
  type SkillNodeDef,
  type SkillTreeSaveState,
} from '../game/skillTree';
import type { CharacterId } from '../game/types';
import '../styles/editorial-skill-tree.css';

interface SkillTreeOverlayProps {
  heroId: CharacterId;
  skillTrees: SkillTreeSaveState;
  essence: number;
  medals: number;
  audio?: AudioManager | null;
  onUnlock: (heroId: CharacterId, nodeId: string) => void;
  onEquipKeystone: (heroId: CharacterId, nodeId: string) => void;
  onResetHero: (heroId: CharacterId) => void;
  onClose: () => void;
}

/** Shrine-medallion art per branch (mission-medal style), rendered as node faces. */
const BRANCH_MEDALS: Record<string, string> = {
  blade: 'ui/skill-tree/blade-medallion.webp',
  step: 'ui/skill-tree/step-medallion.webp',
  spirit: 'ui/skill-tree/spirit-medallion.webp',
};

interface EdgeGeom {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  active: boolean;
  available: boolean;
  accent: string;
}

export function SkillTreeOverlay({
  heroId,
  skillTrees,
  essence,
  medals,
  audio,
  onUnlock,
  onEquipKeystone,
  onResetHero,
  onClose,
}: SkillTreeOverlayProps) {
  const hero = CHARACTERS[heroId];
  const nodes = useMemo(() => getHeroSkillTree(heroId), [heroId]);
  const heroSave = useMemo(() => heroSkillTreeSaveFor(skillTrees, heroId), [skillTrees, heroId]);
  const spent = useMemo(() => spentOnHeroTree(skillTrees, heroId), [skillTrees, heroId]);

  const [selectedId, setSelectedId] = useState<string>(nodes[0].id);
  const selected = useMemo(() => nodes.find((n) => n.id === selectedId) ?? nodes[0], [nodes, selectedId]);

  const boardRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<Record<string, HTMLElement | null>>({});
  const [edges, setEdges] = useState<EdgeGeom[]>([]);

  useEffect(() => {
    const computeEdges = () => {
      const board = boardRef.current;
      if (!board) return;
      const bRect = board.getBoundingClientRect();
      const next: EdgeGeom[] = [];
      for (const node of nodes) {
        if (!node.prereqId) continue;
        const fromEl = nodeRefs.current[node.prereqId];
        const toEl = nodeRefs.current[node.id];
        if (!fromEl || !toEl) continue;
        const r1 = fromEl.getBoundingClientRect();
        const r2 = toEl.getBoundingClientRect();
        const rank = nodeRankFor(skillTrees, heroId, node.id);
        const prereqMet = isPrereqMet(skillTrees, heroId, node);
        next.push({
          id: `${node.prereqId}->${node.id}`,
          x1: r1.left + r1.width / 2 - bRect.left,
          y1: r1.top + r1.height / 2 - bRect.top,
          x2: r2.left + r2.width / 2 - bRect.left,
          y2: r2.top + r2.height / 2 - bRect.top,
          active: rank > 0,
          available: rank === 0 && prereqMet,
          accent: SKILL_BRANCHES.find((b) => b.id === node.branch)?.accent ?? '#7dd3fc',
        });
      }
      setEdges(next);
    };

    computeEdges();
    const ro = new ResizeObserver(computeEdges);
    if (boardRef.current) ro.observe(boardRef.current);
    window.addEventListener('resize', computeEdges);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', computeEdges);
    };
  }, [nodes, skillTrees, heroId]);

  const rank = nodeRankFor(skillTrees, heroId, selected.id);
  const cost = nextNodeCost(skillTrees, heroId, selected);
  const prereqMet = isPrereqMet(skillTrees, heroId, selected);
  const unlockable = canUnlockNode(skillTrees, heroId, selected, essence, medals);
  const isKeystone = selected.tier === 3;
  const isActiveKeystone = isKeystone && heroSave.activeKeystone === selected.id;
  const prereqNode = selected.prereqId ? nodes.find((n) => n.id === selected.prereqId) : undefined;

  const nodeState = (node: SkillNodeDef): 'locked' | 'available' | 'unlocked' | 'maxed' => {
    const r = nodeRankFor(skillTrees, heroId, node.id);
    if (r >= node.maxRank) return 'maxed';
    if (r > 0) return 'unlocked';
    return isPrereqMet(skillTrees, heroId, node) ? 'available' : 'locked';
  };

  return (
    <div className="stree-backdrop" role="dialog" aria-modal="true" aria-label={`${hero.name} Skill Tree`}>
      <div className="stree-shell">
        <header className="stree-header">
          <div>
            <h2 className="stree-title">{hero.name} Mastery Tree</h2>
            <p className="stree-subtitle">{hero.className} · 1 active Keystone</p>
          </div>
          <div className="stree-resources">
            <span className="stree-res-item">
              <strong className="stree-gold">{essence.toLocaleString()}</strong> Essence
            </span>
            <span className="stree-res-item">
              <strong>{medals}</strong> Medal{medals === 1 ? '' : 's'}
            </span>
            {(spent.essence > 0 || spent.medals > 0) && (
              <button
                type="button"
                className="stree-reset-btn"
                onClick={() => {
                  audio?.click('soft');
                  onResetHero(heroId);
                }}
              >
                Reset
              </button>
            )}
            <button
              type="button"
              className="stree-close-btn"
              onClick={onClose}
              aria-label="Close Skill Tree"
            >
              ×
            </button>
          </div>
        </header>

        <div className="stree-body">
          <div className="stree-board" ref={boardRef}>
            <svg className="stree-svg" aria-hidden="true">
              {edges.map((e) => (
                <path
                  key={e.id}
                  d={`M ${e.x1} ${e.y1} L ${e.x2} ${e.y2}`}
                  pathLength={100}
                  className={`stree-edge ${e.active ? 'is-active' : e.available ? 'is-available' : 'is-locked'}`}
                  style={e.available ? { stroke: e.accent } : undefined}
                />
              ))}
            </svg>

            <div className="stree-grid">
              {SKILL_BRANCHES.map((branch) => {
                const branchNodes = nodes
                  .filter((n) => n.branch === branch.id)
                  .sort((a, b) => a.tier - b.tier);
                return (
                  <div
                    key={branch.id}
                    className="stree-col"
                    style={{ '--branch': branch.accent } as CSSProperties}
                  >
                    <div className="stree-col-label" style={{ color: branch.accent }}>
                      <img
                        className="stree-col-chip"
                        src={assetUrl(BRANCH_MEDALS[branch.id])}
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                      />
                      {branch.label}
                    </div>
                    {branchNodes.map((node) => {
                      const state = nodeState(node);
                      const r = nodeRankFor(skillTrees, heroId, node.id);
                      const isSel = selected.id === node.id;
                      const isEq = node.tier === 3 && heroSave.activeKeystone === node.id;
                      return (
                        <button
                          key={node.id}
                          type="button"
                          className={[
                            'stree-node',
                            `is-${state}`,
                            `is-t${node.tier}`,
                            node.tier === 3 ? 'is-keystone' : '',
                            isSel ? 'is-selected' : '',
                            isEq ? 'is-equipped' : '',
                          ].filter(Boolean).join(' ')}
                          aria-pressed={isSel}
                          aria-label={`${node.name}, rank ${r} of ${node.maxRank}, ${state}`}
                          onClick={() => {
                            audio?.click('soft');
                            setSelectedId(node.id);
                          }}
                        >
                          <span
                            className="stree-medal"
                            aria-hidden="true"
                            ref={(el) => {
                              nodeRefs.current[node.id] = el;
                            }}
                          >
                            <img
                              src={assetUrl(BRANCH_MEDALS[node.branch])}
                              alt=""
                              draggable={false}
                            />
                          </span>
                          <span className="stree-node-name">{node.name}</span>
                          {node.tier === 3 ? (
                            <span className="stree-node-rank">
                              {isEq ? 'Active' : r > 0 ? 'Owned' : 'Keystone'}
                            </span>
                          ) : (
                            <span className="stree-pips" aria-hidden="true">
                              {Array.from({ length: node.maxRank }, (_, i) => (
                                <span key={i} className={`stree-pip${i < r ? ' is-on' : ''}`} />
                              ))}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>

          <aside className="stree-inspector" aria-live="polite">
            <div className="stree-insp-meta">
              {SKILL_BRANCHES.find((b) => b.id === selected.branch)?.label} · Tier {selected.tier}
              {isKeystone ? ' · Keystone' : ''}
            </div>
            <h3 className="stree-insp-name">{selected.name}</h3>
            <p className="stree-insp-desc">{selected.description}</p>

            <div className="stree-insp-row">
              <span>Rank</span>
              <strong>{rank} / {selected.maxRank}</strong>
            </div>

            {cost && (
              <div className="stree-insp-row">
                <span>Cost</span>
                <strong className={!unlockable && prereqMet ? 'stree-warn' : 'stree-gold'}>
                  {cost.essence} Essence
                  {cost.medals > 0 && (
                    <>
                      {' · '}
                      <img
                        className="stree-inline-medal"
                        src={assetUrl('ui/medal-shrine-1.webp')}
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                      />
                      {cost.medals} Medal
                    </>
                  )}
                </strong>
              </div>
            )}

            {!prereqMet && prereqNode && (
              <p className="stree-insp-prereq">Requires {prereqNode.name} first.</p>
            )}

            {isKeystone && rank >= 1 ? (
              <button
                type="button"
                className="stree-cta"
                disabled={isActiveKeystone}
                onClick={() => {
                  audio?.click();
                  onEquipKeystone(heroId, selected.id);
                }}
              >
                {isActiveKeystone ? 'Active Keystone' : 'Equip Keystone'}
              </button>
            ) : cost ? (
              <button
                type="button"
                className="stree-cta"
                disabled={!unlockable}
                onClick={() => {
                  audio?.click();
                  onUnlock(heroId, selected.id);
                }}
              >
                {rank === 0 ? 'Unlock Node' : 'Upgrade Rank'}
              </button>
            ) : (
              <button type="button" className="stree-cta" disabled>
                Maxed
              </button>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
