import { AudioManager } from '../audio';
import { bossForStage, GAME_HEIGHT, GAME_WIDTH, HERO_SKILL_IDS, SKILL_DEFINITIONS, stageFor } from './config';
import { AssetLibrary } from './assets';
import { DEFAULT_GRAPHICS_SETTINGS, type GraphicsSettings } from './graphicsSettings';
import { DEFAULT_KEYBINDINGS, isKeyBound, normalizeKey, type Keybindings } from './keybindings';
import { drawGame } from './renderer';
import { BossBackdropParticles } from './vfx/BossBackdropParticles';
import {
  advanceStage as advanceStageState,
  createGameState,
  finishRun,
  hudForState,
  resultForState,
  restartStage as restartStageState,
  skipBossIntro,
  startAttack,
  startDash,
  startJump,
  startSkill,
  startUltimate,
  skillCooldown,
  updateGame,
} from './simulation';
import type { BossId, CharacterId, GameMode, GameState, HudSnapshot, InputState, RunResult, SkillId } from './types';
import type { DifficultyId } from './difficulty';

export type GameAction = 'jump' | 'slash' | 'heavy' | 'ultimate' | 'dash' | SkillId;
export type DirectionAction = 'left' | 'right' | 'up' | 'down';

interface RuntimeCallbacks {
  onHud: (snapshot: HudSnapshot) => void;
  onPause: (paused: boolean) => void;
  onResult: (result: RunResult) => void;
  onToast: (message: string) => void;
  onFps?: (fps: number) => void;
}

const MOVEMENT_KEYS = new Set(['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' ', 'shift']);

export class GameRuntime {
  readonly state: GameState;
  readonly backdropParticles = new BossBackdropParticles();
  private readonly canvas: HTMLCanvasElement;
  private readonly context: CanvasRenderingContext2D;
  private readonly assets: AssetLibrary;
  private readonly audio: AudioManager;
  private readonly callbacks: RuntimeCallbacks;
  private readonly keyboard = new Set<string>();
  private keybindings: Keybindings = { ...DEFAULT_KEYBINDINGS };
  private graphics: GraphicsSettings = { ...DEFAULT_GRAPHICS_SETTINGS };
  private listeningForKeybind = false;
  private readonly touch = new Map<number, DirectionAction>();
  private readonly input: InputState = { left: false, right: false, up: false, down: false };
  private animationFrame = 0;
  private lastTime = 0;
  private lastHud = 0;
  private fpsFrames = 0;
  private fpsWindowStart = 0;
  private previousHp: number;
  private previousSamuraiPhase: 1 | 2 = 1;
  private previousSamuraiAttack: string | undefined;
  private bossIntroAudioPlayed = false;
  private bossDeathAudioPlayed = false;
  private lastWaveBannerSeq = 0;
  private currentBackdropBoss: BossId;
  private resultSent = false;
  private disposed = false;

  constructor(
    canvas: HTMLCanvasElement,
    char: CharacterId,
    mode: GameMode,
    assets: AssetLibrary,
    audio: AudioManager,
    callbacks: RuntimeCallbacks,
    difficulty: DifficultyId = 'easy',
    initialChapter = 1,
  ) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D is not available in this browser.');
    this.canvas = canvas;
    this.context = context;
    this.assets = assets;
    this.audio = audio;
    this.callbacks = callbacks;
    this.state = createGameState(char, mode, difficulty, true, initialChapter);
    this.lastWaveBannerSeq = this.state.waveBannerSeq ?? 0;
    this.previousHp = this.state.player.hp;
    this.currentBackdropBoss = bossForStage(stageFor(this.state.mode, this.state.chapter, this.state.wave));
    this.backdropParticles.setStage(this.currentBackdropBoss);
  }

  start(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.callbacks.onHud(hudForState(this.state));
    this.animationFrame = requestAnimationFrame(this.frame);
  }

  destroy(): void {
    this.disposed = true;
    cancelAnimationFrame(this.animationFrame);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.keyboard.clear();
    this.touch.clear();
  }

  togglePause(): void {
    if (this.state.over || this.state.stageCleared) return;
    this.state.paused = !this.state.paused;
    this.clearInput();
    this.callbacks.onPause(this.state.paused);
    if (!this.state.paused) this.canvas.focus();
    this.audio.click();
  }

  /** Pause/resume without UI click feedback (used by the stage loading screen). */
  setPaused(paused: boolean): void {
    if (this.state.over || this.state.paused === paused) return;
    this.state.paused = paused;
    this.clearInput();
    this.callbacks.onPause(paused);
    if (!paused) this.canvas.focus();
  }

  /** Move to the next stage after the results screen's Next Stage button. */
  advanceStage(pauseAfter = false): void {
    advanceStageState(this.state);
    this.syncBackdropParticles(true);
    this.state.paused = pauseAfter;
    this.clearInput();
    this.callbacks.onPause(pauseAfter);
    this.callbacks.onHud(hudForState(this.state));
    this.audio.click();
  }

  /** Restart the current stage in place (results screen Replay / Retry). */
  restartStage(): void {
    restartStageState(this.state);
    this.syncBackdropParticles(true);
    this.resultSent = false;
    this.previousHp = this.state.player.hp;
    this.clearInput();
    this.callbacks.onPause(false);
    this.callbacks.onHud(hudForState(this.state));
    this.canvas.focus();
  }

  dispatch(action: GameAction): void {
    if (this.state.paused || this.state.over) return;
    if (action === 'jump') {
      startJump(this.state);
      return;
    }
    if (action === 'dash') {
      if (startDash(this.state, this.input)) this.audio.dash();
      return;
    }
    if (action === 'slash') {
      if (startAttack(this.state, 'light')) this.audio.playBasic(this.state.char);
      return;
    }
    if (action === 'heavy') {
      if (this.state.player.heavyCd > 0 && !this.state.player.attack) {
        this.callbacks.onToast('Heavy strike recharging');
        return;
      }
      if (startAttack(this.state, 'heavy')) this.audio.heavy();
      return;
    }
    if (!['jump', 'slash', 'heavy', 'ultimate', 'dash'].includes(action)) {
      const skill = action as SkillId;
      const remaining = skillCooldown(this.state, skill);
      if (remaining > 0) {
        this.callbacks.onToast(`${SKILL_DEFINITIONS[skill].name} recharging · ${remaining.toFixed(1)}s`);
        return;
      }
      if (this.state.player.attack) {
        this.callbacks.onToast('Finish the current strike first');
        return;
      }
      if (startSkill(this.state, skill)) {
        this.audio.playSkill(skill);
      }
      return;
    }
    if (action === 'ultimate') {
      if (this.state.player.energy < 100) {
        this.callbacks.onToast(this.state.char === 'yuki'
          ? 'Glacial Nova charging · land Katana Slash hits to build Shadow Art'
          : this.state.char === 'zeko'
            ? 'Tempest Fang Overdrive charging · land hits to build energy'
            : this.state.char === 'lumi'
              ? 'Celestial Soul Weaver charging · land hits to build energy'
              : this.state.char === 'theo'
                ? 'Colossal Golem Awakening charging · land hits to build energy'
                : this.state.char === 'vexa'
                  ? 'Phantom Eclipse charging · hex demons with bolts to build energy'
                  : 'Solar Inferno charging · land hits to build energy');
        return;
      }
      if (this.state.player.attack) {
        this.callbacks.onToast('Finish the current strike first');
        return;
      }
      if (startUltimate(this.state)) this.audio.playUltimate(this.state.char);
    }
  }

  setTouch(action: DirectionAction, pointerId: number, active: boolean): void {
    if (active) this.touch.set(pointerId, action);
    else this.touch.delete(pointerId);
    this.syncInput();
  }

  clearTouch(pointerId: number): void {
    this.touch.delete(pointerId);
    this.syncInput();
  }

  setKeybindings(next: Keybindings): void {
    this.keybindings = { ...next };
    this.syncInput();
  }

  setListeningForKeybind(listening: boolean): void {
    this.listeningForKeybind = listening;
  }

  private syncInput(): void {
    const kb = this.keybindings;
    const hasKeyboard = (...keys: string[]) => keys.some((key) => this.keyboard.has(key));
    const hasTouch = (action: DirectionAction) => [...this.touch.values()].includes(action);
    this.input.left = hasKeyboard(kb.moveLeft, ...(isKeyBound(kb, 'arrowleft') ? [] : ['arrowleft'])) || hasTouch('left');
    this.input.right = hasKeyboard(kb.moveRight, ...(isKeyBound(kb, 'arrowright') ? [] : ['arrowright'])) || hasTouch('right');
    this.input.up = hasKeyboard(kb.moveUp, ...(isKeyBound(kb, 'arrowup') ? [] : ['arrowup'])) || hasTouch('up');
    this.input.down = hasKeyboard(kb.moveDown, ...(isKeyBound(kb, 'arrowdown') ? [] : ['arrowdown'])) || hasTouch('down');
  }

  private clearInput(): void {
    this.keyboard.clear();
    this.touch.clear();
    this.syncInput();
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (this.listeningForKeybind) return;
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
    const key = normalizeKey(event.key);
    const kb = this.keybindings;
    if (key === kb.pause || key === 'escape') {
      event.preventDefault();
      this.togglePause();
      return;
    }
    if (this.state.paused || this.state.over) return;
    // Allow Space / Enter after Act 1 arrival (0.85s) to skip straight to FIGHT!
    if (this.state.bossIntro && (key === ' ' || key === 'enter')) {
      event.preventDefault();
      skipBossIntro(this.state);
      return;
    }
    if (
      MOVEMENT_KEYS.has(key)
      || key === kb.moveLeft
      || key === kb.moveRight
      || key === kb.moveUp
      || key === kb.moveDown
      || key === kb.jump
      || key === kb.dash
    ) {
      event.preventDefault();
    }
    if (
      key === kb.moveLeft
      || key === kb.moveRight
      || key === kb.moveUp
      || key === kb.moveDown
      || (!isKeyBound(kb, key) && ['arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(key))
    ) {
      this.keyboard.add(key);
      this.syncInput();
    }
    if (event.repeat) return;
    if (key === kb.slash) {
      event.preventDefault();
      this.dispatch('slash');
    } else if (key === kb.heavy) {
      event.preventDefault();
      this.dispatch('heavy');
    } else if (key === kb.skill1 || (key === '1' && !isKeyBound(kb, '1'))) {
      event.preventDefault();
      this.dispatch(HERO_SKILL_IDS[this.state.char][0]);
    } else if (key === kb.skill2 || (key === '2' && !isKeyBound(kb, '2'))) {
      event.preventDefault();
      this.dispatch(HERO_SKILL_IDS[this.state.char][1]);
    } else if (key === kb.skill3 || (key === '3' && !isKeyBound(kb, '3'))) {
      event.preventDefault();
      this.dispatch(HERO_SKILL_IDS[this.state.char][2]);
    } else if (key === kb.ultimate || (key === 'k' && !isKeyBound(kb, 'k'))) {
      event.preventDefault();
      this.dispatch('ultimate');
    } else if (key === kb.dash) {
      event.preventDefault();
      this.dispatch('dash');
    } else if (key === kb.jump) {
      event.preventDefault();
      this.dispatch('jump');
    }
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.keyboard.delete(normalizeKey(event.key));
    this.syncInput();
  };

  private readonly onBlur = (): void => {
    this.clearInput();
    if (!this.state.paused && !this.state.over) this.togglePause();
  };

  private readonly onVisibilityChange = (): void => {
    if (document.hidden && !this.state.paused && !this.state.over) this.togglePause();
  };

  private syncBossAudio(): void {
    // Ascending chime whenever a new pre-boss wave starts
    const seq = this.state.waveBannerSeq ?? 0;
    if (seq !== this.lastWaveBannerSeq) {
      this.lastWaveBannerSeq = seq;
      this.audio.playWaveAdvance();
    }
    // Trigger bespoke 3-act boss intro cue exactly once when bossIntro starts
    if (this.state.bossIntro) {
      if (!this.bossIntroAudioPlayed) {
        this.bossIntroAudioPlayed = true;
        this.audio.playBossIntro(this.state.bossIntro.bossId);
      }
      return;
    }
    this.bossIntroAudioPlayed = false;
    // Trigger bespoke 3-act boss defeat sound exactly once when bossDeath starts
    if (this.state.bossDeath) {
      if (!this.bossDeathAudioPlayed) {
        this.bossDeathAudioPlayed = true;
        this.audio.playBossDeath(this.state.bossDeath.bossId);
      }
      return;
    }
    this.bossDeathAudioPlayed = false;
    const boss = this.state.enemies.find((enemy) => enemy.kind === 'boss' && enemy.bossId === 'samurai' && !enemy.dead);
    const phase = boss?.bossPhase ?? 1;
    if (phase === 2 && this.previousSamuraiPhase === 1) this.audio.bossRoar();
    const attack = boss?.bossAttack?.kind;
    if (attack && attack !== this.previousSamuraiAttack) {
      if (attack === 'corruptedCharge') this.audio.bossRoar();
      else if (attack === 'cataclysmicShatter') this.audio.ultimate();
      else this.audio.heavy();
    }
    this.previousSamuraiPhase = phase;
    this.previousSamuraiAttack = attack;
  }

  setGraphicsSettings(next: GraphicsSettings): void {
    this.graphics = next;
    if (!next.showFps) {
      this.fpsFrames = 0;
      this.fpsWindowStart = 0;
    }
    this.syncCanvasResolution();
  }

  private syncCanvasResolution(): void {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, this.graphics.dprCap);
    // Match backing bitmap to rendered CSS size * DPR * renderScale (clamped 640x360 .. 2560x1440)
    const rawW = (rect.width || GAME_WIDTH) * dpr * this.graphics.renderScale;
    const targetW = Math.round(Math.min(2560, Math.max(640, rawW)));
    const targetH = Math.round(targetW * (GAME_HEIGHT / GAME_WIDTH));
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
    this.context.setTransform(targetW / GAME_WIDTH, 0, 0, targetH / GAME_HEIGHT, 0, 0);
  }

  private syncBackdropParticles(forceReset: boolean): void {
    const bossId = bossForStage(stageFor(this.state.mode, this.state.chapter, this.state.wave));
    if (forceReset || bossId !== this.currentBackdropBoss) {
      this.currentBackdropBoss = bossId;
      this.backdropParticles.setStage(bossId);
    }
    const activeBoss = this.state.enemies.find((enemy) => enemy.kind === 'boss' && !enemy.dead);
    if (activeBoss) {
      const escalated = activeBoss.hp < activeBoss.maxHp * 0.5 || (activeBoss.bossPhase ?? 1) === 2;
      this.backdropParticles.setBossPhase(escalated ? 2 : 1);
    } else if (forceReset) {
      this.backdropParticles.setBossPhase(1);
    }
  }

  private readonly frame = (timestamp: number): void => {
    if (this.disposed) return;
    const dt = this.lastTime ? Math.min(0.033, (timestamp - this.lastTime) / 1000) : 0;
    this.lastTime = timestamp;
    if (!this.state.paused && !this.state.over) {
      updateGame(this.state, dt, this.input);
      if (this.graphics.ambientParticles !== 'off') {
        this.syncBackdropParticles(false);
        this.backdropParticles.update(dt);
      }
    }
    this.syncBossAudio();
    this.syncCanvasResolution();
    drawGame(this.context, this.state, this.assets, this.backdropParticles, this.graphics);

    if (this.graphics.showFps && this.callbacks.onFps) {
      if (this.fpsWindowStart === 0) this.fpsWindowStart = timestamp;
      this.fpsFrames += 1;
      const elapsed = timestamp - this.fpsWindowStart;
      if (elapsed >= 500) {
        this.callbacks.onFps(Math.round((this.fpsFrames * 1000) / elapsed));
        this.fpsFrames = 0;
        this.fpsWindowStart = timestamp;
      }
    }

    if (this.state.player.hp < this.previousHp) this.audio.hurt();
    this.previousHp = this.state.player.hp;
    if (this.state.over && !this.resultSent) {
      this.resultSent = true;
      this.callbacks.onResult(resultForState(this.state));
    }
    if (timestamp - this.lastHud > 100) {
      this.callbacks.onHud(hudForState(this.state));
      this.lastHud = timestamp;
    }
    this.animationFrame = requestAnimationFrame(this.frame);
  };
}

export { finishRun };
