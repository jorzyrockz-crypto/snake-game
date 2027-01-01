import { DEFAULT_AUDIO_SETTINGS, effectiveMusicMultiplier, type AudioSettings } from './game/audioSettings';
import type { CharacterId, GameMode } from './game/types';

export type MusicScene = 'menu' | 'story' | 'survival' | 'boss' | 'bossPhase2';

/**
 * Procedural cinematic dark-fantasy BGM engine (Web Audio API).
 * Zero external audio downloads, seamless infinite loops, shared synthesized
 * cavern reverb, and 5 distinct atmospheric scenes:
 *   - 'menu'       → brooding hunter-reactive dungeon hall (~70 BPM)
 *   - 'story'      → sweeping heroic campaign march (~104 BPM)
 *   - 'survival'   → relentless dark gauntlet pulse (~132 BPM)
 *   - 'boss'       → thundering Demon Lord showdown (~146 BPM)
 *   - 'bossPhase2' → cataclysmic enraged Phase 2 fury (~164 BPM)
 */

// Hunter root frequencies (Hz) for hero-select harmonic shifts
const HUNTER_ROOTS: Record<CharacterId, number> = {
  yuki: 73.42, // D2 — icy crystal cavern
  ren: 65.41, // C2 — ember furnace hall
  zeko: 82.41, // E2 — tempest watchtower
  lumi: 55.0, // A1 — misty spirit shrine
  theo: 61.74, // B1 — ancient stone sanctum
  vexa: 69.3, // C#2 — eclipse blood citadel
  hana: 65.41, // C2 — sakura starlight sanctum
  jorux: 69.3, // C#2 — crimson astral noble court
  asta: 73.42, // D2 — verdant woodland grove
  gwyn: 55.0, // A1 — pale monarch ossuary
};

// Menu: traditional dark Japanese Hirajoshi intervals
const HIRAJOSHI = [0, 2, 3, 7, 8, 12, 14, 15, 19];
const MENU_MOTIFS: number[][] = [
  [0, -1, 2, -1, 3, -1, 4, 2],
  [5, -1, 3, 2, -1, 0, -1, 4],
  [0, 3, -1, 7, -1, 4, 3, -1],
  [2, -1, 5, -1, 4, 3, 2, -1],
];

// Story: heroic dark minor campaign progression (i -> VI -> VII -> v)
const STORY_ROOTS = [73.42, 58.27, 65.41, 55.0]; // D2, Bb1, C2, A1
const STORY_SCALE = [0, 2, 3, 5, 7, 8, 10, 12, 14, 15];
const STORY_OSTINATO: number[][] = [
  [0, 4, 2, 4, 0, 4, 3, 4],
  [0, 4, 3, 4, 2, 4, 5, 4],
];
const STORY_LEAD: number[][] = [
  [7, -1, -1, 5, 4, -1, 2, -1],
  [3, -1, 4, -1, 7, -1, -1, -1],
  [9, -1, 7, -1, 5, -1, 4, 2],
  [3, -1, 2, -1, 0, -1, -1, -1],
];

// Survival: relentless Phrygian-dominant gauntlet groove (tension + adrenaline)
const SURVIVAL_ROOTS = [69.3, 73.42, 69.3, 61.74]; // C#2, D2, C#2, B1
const SURVIVAL_SCALE = [0, 1, 4, 5, 7, 8, 10, 12, 13, 16];
const SURVIVAL_BASS_PATTERN = [0, 0, 7, 0, 1, 0, 7, 4];
const SURVIVAL_LEAD: number[][] = [
  [7, -1, 8, -1, 9, -1, 7, -1],
  [4, -1, 5, 4, -1, 2, -1, 1],
];

// Boss Phase 1 & Phase 2: sinister harmonic-minor orchestral showdown
const BOSS_ROOTS = [55.0, 58.27, 43.65, 41.2]; // A1, Bb1, F1, E1 (doom escalation)
const BOSS_SCALE = [0, 2, 3, 5, 7, 8, 11, 12, 14, 15]; // Harmonic minor
const BOSS_BASS_RIFF = [0, 0, 7, 0, 8, 0, 7, 6];
const BOSS_LEAD_P1: number[][] = [
  [7, -1, 8, 7, -1, 6, -1, 7],
  [9, -1, 8, -1, 7, -1, 5, -1],
];
const BOSS_LEAD_P2: number[][] = [
  [7, 8, 9, 8, 7, 6, 7, 9],
  [9, 8, 7, 5, 6, 7, 8, 6],
];

const SCENE_CONFIG: Record<MusicScene, {
  stepMs: number;
  volume: number;
  reverbSend: number;
  droneFilterHz: number;
  droneGain: number;
  windGain: number;
}> = {
  menu: { stepMs: 428, volume: 0.72, reverbSend: 0.68, droneFilterHz: 210, droneGain: 0.26, windGain: 0.1 },
  story: { stepMs: 288, volume: 0.64, reverbSend: 0.42, droneFilterHz: 290, droneGain: 0.22, windGain: 0.06 },
  survival: { stepMs: 227, volume: 0.62, reverbSend: 0.26, droneFilterHz: 360, droneGain: 0.19, windGain: 0.04 },
  boss: { stepMs: 205, volume: 0.74, reverbSend: 0.3, droneFilterHz: 450, droneGain: 0.24, windGain: 0.05 },
  bossPhase2: { stepMs: 183, volume: 0.82, reverbSend: 0.32, droneFilterHz: 560, droneGain: 0.27, windGain: 0.07 },
};

const CUSTOM_TRACK_BASE = () => `${import.meta.env.BASE_URL}resources/music/`;
const CUSTOM_TRACK_SCENES: readonly MusicScene[] = ['menu', 'story', 'survival', 'boss', 'bossPhase2'];

type CustomTrackSlot = 'unprobed' | 'probing' | 'missing' | HTMLAudioElement;

function semiToHz(rootHz: number, semitones: number): number {
  return rootHz * Math.pow(2, semitones / 12);
}

export class DungeonMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private droneOscs: OscillatorNode[] = [];
  private droneFilter: BiquadFilterNode | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private stepTimer: number | null = null;
  private duckFactor = 1;
  private duckTimer: ReturnType<typeof setTimeout> | null = null;
  private unlockBound = false;

  private running = false;
  private settings: AudioSettings;
  private currentScene: MusicScene = 'menu';
  private currentChar: CharacterId = 'yuki';
  private stepIndex = 0;
  private barIndex = 0;
  private customTracks: Partial<Record<MusicScene, CustomTrackSlot>> = {};
  private manifestPromise: Promise<ReadonlySet<string> | null> | null = null;
  private activeCustomScene: MusicScene | null = null;
  private customFadeTimers: Partial<Record<MusicScene, number>> = {};

  constructor(mutedOrSettings: boolean | AudioSettings) {
    this.settings = typeof mutedOrSettings === 'boolean'
      ? { ...DEFAULT_AUDIO_SETTINGS, muted: mutedOrSettings }
      : { ...mutedOrSettings };
  }

  private isAudible(): boolean {
    return effectiveMusicMultiplier(this.settings) > 0.0005;
  }

  private targetGain(): number {
    return Math.max(0.0001, SCENE_CONFIG[this.currentScene].volume * effectiveMusicMultiplier(this.settings) * this.duckFactor);
  }

  private targetCustomVolume(scene: MusicScene): number {
    if (!this.isAudible()) return 0;
    return Math.max(0, Math.min(1, SCENE_CONFIG[scene].volume * 0.9 * effectiveMusicMultiplier(this.settings) * this.duckFactor));
  }

  /**
   * Preferred audio format for the current platform. AAC/m4a is smaller
   * (96 kbps vs 128 kbps MP3) and is the native format on iOS Safari,
   * which has the strictest mobile audio constraints. Desktop browsers
   * also support AAC universally, so m4a is preferred everywhere.
   */
  private preferredAudioExt(): 'm4a' | 'mp3' {
    return 'm4a';
  }

  /** The alternate format, used as a cross-fallback if the preferred is missing. */
  private fallbackAudioExt(): 'mp3' | 'm4a' {
    return 'mp3';
  }

  private customTrackUrl(scene: MusicScene, ext: 'm4a' | 'mp3' = this.preferredAudioExt()): string {
    return `${CUSTOM_TRACK_BASE()}${scene}.${ext}`;
  }

  private clearCustomFade(scene: MusicScene): void {
    const timer = this.customFadeTimers[scene];
    if (timer !== undefined) {
      window.clearInterval(timer);
      delete this.customFadeTimers[scene];
    }
  }

  private fadeCustomElement(scene: MusicScene, el: HTMLAudioElement, target: number, ms = 750, pauseAtZero = false): void {
    this.clearCustomFade(scene);
    const startVol = el.volume;
    const clampedTarget = Math.max(0, Math.min(1, target));
    if (ms <= 0 || Math.abs(startVol - clampedTarget) < 0.005) {
      el.volume = clampedTarget;
      if (pauseAtZero && clampedTarget <= 0.001) el.pause();
      return;
    }
    const start = performance.now();
    this.customFadeTimers[scene] = window.setInterval(() => {
      const t = Math.min(1, (performance.now() - start) / ms);
      el.volume = Math.max(0, Math.min(1, startVol + (clampedTarget - startVol) * t));
      if (t >= 1) {
        this.clearCustomFade(scene);
        if (pauseAtZero && clampedTarget <= 0.001) el.pause();
      }
    }, 30);
  }

  private activateCustomTrack(scene: MusicScene, el: HTMLAudioElement): void {
    // Fade out any other playing custom track smoothly
    for (const s of CUSTOM_TRACK_SCENES) {
      if (s === scene) continue;
      const other = this.customTracks[s];
      if (other instanceof HTMLAudioElement && !other.paused) {
        this.fadeCustomElement(s, other, 0, 750, true);
      }
    }
    this.activeCustomScene = scene;
    // Quiet procedural score whenever a custom MP3 takes over this scene
    this.fadeTo(0.0001, 0.55);

    if (!this.running || !this.isAudible()) {
      el.volume = 0;
      return;
    }
    el.volume = Math.max(el.volume, 0);
    const playPromise = el.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          if (this.activeCustomScene !== scene || !this.running || !this.isAudible()) {
            el.volume = 0;
            el.pause();
            return;
          }
          this.detachUnlock();
          this.fadeCustomElement(scene, el, this.targetCustomVolume(scene), 750);
        })
        .catch(() => {
          this.attachUnlock();
        });
    } else {
      this.detachUnlock();
      this.fadeCustomElement(scene, el, this.targetCustomVolume(scene), 750);
    }
  }

  private fadeOutAllCustom(ms = 550): void {
    this.activeCustomScene = null;
    for (const s of CUSTOM_TRACK_SCENES) {
      const slot = this.customTracks[s];
      if (slot instanceof HTMLAudioElement && !slot.paused) {
        this.fadeCustomElement(s, slot, 0, ms, true);
      }
    }
  }

  /**
   * The build-generated service-worker manifest lists every shipped file by
   * relative path ("./resources/music/menu.m4a": "<hash>"). One fetch of that
   * small JSON — itself service-worker cached — replaces up to ten HEAD
   * probes (5 scenes x 2 formats) on a metered mobile connection, and on a
   * warm SW cache may not touch the network at all. Returns null when the
   * manifest cannot be read (dev server without a build, offline first
   * visit); callers then fall back to the legacy HEAD-probe chain.
   */
  private loadMusicManifest(): Promise<ReadonlySet<string> | null> {
    if (!this.manifestPromise) {
      this.manifestPromise = (async () => {
        try {
          const res = await fetch(`${import.meta.env.BASE_URL}sw-manifest.json`);
          if (!res.ok || typeof res.json !== 'function') return null;
          const data = (await res.json()) as { assets?: Record<string, unknown> };
          if (!data || typeof data !== 'object' || !data.assets) return null;
          return new Set(Object.keys(data.assets));
        } catch {
          return null;
        }
      })();
    }
    return this.manifestPromise;
  }

  /** Create + register the looping element for a scene/format; plays it if that scene is live. */
  private createCustomTrack(scene: MusicScene, ext: 'm4a' | 'mp3'): HTMLAudioElement {
    const url = this.customTrackUrl(scene, ext);
    const el = new Audio(url);
    el.loop = true;
    el.preload = 'auto';
    el.volume = 0;
    el.onerror = () => {
      this.customTracks[scene] = 'missing';
      if (this.activeCustomScene === scene) {
        this.activeCustomScene = null;
        if (this.running && this.isAudible()) this.fadeTo(this.targetGain(), 0.7);
      }
    };
    this.customTracks[scene] = el;
    if (this.running && this.currentScene === scene) {
      this.activateCustomTrack(scene, el);
    }
    return el;
  }

  /**
   * Checks once whether /resources/music/<scene>.m4a exists. The shipped
   * manifest (loadMusicManifest) answers that without a per-track HEAD
   * request; only when the manifest itself is unreadable does this fall back
   * to probing (ignoring SPA HTML fallbacks), preferred AAC/m4a first, then
   * the alternate MP3 — so the game always finds a track if one is deployed.
   */
  private probeCustomTrack(scene: MusicScene): void {
    if (typeof fetch !== 'function' || typeof Audio === 'undefined') {
      this.customTracks[scene] = 'missing';
      return;
    }
    const existing = this.customTracks[scene];
    if (existing instanceof HTMLAudioElement) {
      this.activateCustomTrack(scene, existing);
      return;
    }
    if (existing === 'missing' || existing === 'probing') return;

    this.customTracks[scene] = 'probing';
    const tryProbe = (ext: 'm4a' | 'mp3'): Promise<boolean> => {
      const url = this.customTrackUrl(scene, ext);
      return fetch(url, { method: 'HEAD' })
        .then((res) => {
          const type = (res.headers.get('content-type') ?? '').toLowerCase();
          if (!res.ok || type.includes('text/html')) {
            return false as const;
          }
          this.createCustomTrack(scene, ext);
          return true as const;
        })
        .catch(() => false as const);
    };

    void (async () => {
      const manifest = await this.loadMusicManifest();
      if (manifest) {
        // Authoritative for this deploy: go straight to the shipped format
        // with no HEAD request at all. (Guarded on 'probing' so a dispose
        // during the fetch cannot resurrect a track.)
        if (this.customTracks[scene] !== 'probing') return;
        if (manifest.has(`./resources/music/${scene}.m4a`)) {
          this.createCustomTrack(scene, 'm4a');
        } else if (manifest.has(`./resources/music/${scene}.mp3`)) {
          this.createCustomTrack(scene, 'mp3');
        } else {
          this.customTracks[scene] = 'missing';
        }
        return;
      }
      // No readable manifest (dev server / offline first visit): HEAD chain.
      const found = await tryProbe(this.preferredAudioExt());
      if (!found && this.customTracks[scene] === 'probing') {
        const altFound = await tryProbe(this.fallbackAudioExt());
        if (!altFound && this.customTracks[scene] === 'probing') {
          this.customTracks[scene] = 'missing';
        }
      }
    })();
  }

  private onFirstGesture = (): void => {
    if (!this.running || !this.isAudible()) return;
    let customPending = false;
    if (this.activeCustomScene) {
      const customEl = this.customTracks[this.activeCustomScene];
      if (customEl instanceof HTMLAudioElement) {
        customPending = customEl.paused;
        const scene = this.activeCustomScene;
        void customEl
          .play()
          .then(() => {
            this.fadeCustomElement(scene, customEl, this.targetCustomVolume(scene), 550);
            if (!this.ctx || this.ctx.state === 'running') this.detachUnlock();
          })
          .catch(() => undefined);
      }
    } else if (this.customTracks[this.currentScene] === 'probing') {
      // Keep gesture listeners attached until the HEAD probe finishes and audio actually starts
      customPending = true;
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx
        .resume()
        .then(() => {
          if (!this.activeCustomScene) this.fadeTo(this.targetGain(), 1.1);
          if (!customPending) this.detachUnlock();
        })
        .catch(() => undefined);
    } else if (!this.ctx) {
      this.bootGraph();
      if (!customPending && this.ctx && (this.ctx as AudioContext).state === 'running') {
        this.detachUnlock();
      }
    } else if (!customPending) {
      this.detachUnlock();
    }
  };

  private attachUnlock(): void {
    if (this.unlockBound) return;
    this.unlockBound = true;
    window.addEventListener('pointerdown', this.onFirstGesture, { passive: true });
    window.addEventListener('touchend', this.onFirstGesture, { passive: true });
    window.addEventListener('click', this.onFirstGesture, { passive: true });
    window.addEventListener('keydown', this.onFirstGesture, { passive: true });
  }

  private detachUnlock(): void {
    if (!this.unlockBound) return;
    this.unlockBound = false;
    window.removeEventListener('pointerdown', this.onFirstGesture);
    window.removeEventListener('touchend', this.onFirstGesture);
    window.removeEventListener('click', this.onFirstGesture);
    window.removeEventListener('keydown', this.onFirstGesture);
  }

  private createImpulseResponse(ctx: AudioContext, seconds = 3.2, decay = 2.6): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < length; i += 1) {
        const env = Math.pow(1 - i / length, decay);
        data[i] = (Math.random() * 2 - 1) * env;
      }
    }
    return buffer;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.max(1, Math.floor(ctx.sampleRate * 4.5));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.01) * 1.4;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private activeRoot(): number {
    if (this.currentScene === 'story') {
      return STORY_ROOTS[Math.floor(this.barIndex / 2) % STORY_ROOTS.length];
    }
    if (this.currentScene === 'survival') {
      return SURVIVAL_ROOTS[Math.floor(this.barIndex / 2) % SURVIVAL_ROOTS.length];
    }
    if (this.currentScene === 'boss' || this.currentScene === 'bossPhase2') {
      return BOSS_ROOTS[Math.floor(this.barIndex / 2) % BOSS_ROOTS.length];
    }
    return HUNTER_ROOTS[this.currentChar];
  }

  private fadeTo(gain: number, seconds = 0.8): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const tc = Math.max(0.04, seconds / 3);
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(Math.max(0.0001, gain), now, tc);
  }

  private retuneDrone(rootHz: number, tc = 0.45): void {
    if (!this.ctx || this.droneOscs.length < 4) return;
    const now = this.ctx.currentTime;
    const ratios = [1, 1, 1.5, 0.5];
    this.droneOscs.forEach((osc, i) => {
      osc.frequency.cancelScheduledValues(now);
      osc.frequency.setTargetAtTime(rootHz * ratios[i], now, tc);
    });
  }

  private applySceneMix(scene: MusicScene): void {
    const cfg = SCENE_CONFIG[scene];
    if (this.ctx) {
      const now = this.ctx.currentTime;
      this.reverbSend?.gain.setTargetAtTime(cfg.reverbSend, now, 0.35);
      this.droneGain?.gain.setTargetAtTime(cfg.droneGain, now, 0.35);
      this.windGain?.gain.setTargetAtTime(cfg.windGain, now, 0.35);
      this.droneFilter?.frequency.setTargetAtTime(cfg.droneFilterHz, now, 0.45);
      this.retuneDrone(this.activeRoot(), 0.35);
    }
    if (this.stepTimer !== null) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.ctx) {
      this.stepTimer = window.setInterval(() => this.tickStep(), cfg.stepMs);
    }
  }

  private bootGraph(): void {
    if (this.ctx) return;
    try {
      const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextCtor) return;
      const ctx = new AudioContextCtor();
      this.ctx = ctx;
      const cfg = SCENE_CONFIG[this.currentScene];

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      // Soft safety compressor/limiter so louder cinematic BGM stays full & punchy without clipping
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.setValueAtTime(-10, ctx.currentTime);
      limiter.knee.setValueAtTime(14, ctx.currentTime);
      limiter.ratio.setValueAtTime(6, ctx.currentTime);
      limiter.attack.setValueAtTime(0.004, ctx.currentTime);
      limiter.release.setValueAtTime(0.18, ctx.currentTime);
      master.connect(limiter);
      limiter.connect(ctx.destination);
      this.masterGain = master;

      // Shared cavern convolution reverb
      const convolver = ctx.createConvolver();
      convolver.buffer = this.createImpulseResponse(ctx, 3.4, 2.5);
      const reverbGain = ctx.createGain();
      reverbGain.gain.setValueAtTime(0.55, ctx.currentTime);
      const reverbFilter = ctx.createBiquadFilter();
      reverbFilter.type = 'lowpass';
      reverbFilter.frequency.setValueAtTime(2200, ctx.currentTime);
      convolver.connect(reverbFilter);
      reverbFilter.connect(reverbGain);
      reverbGain.connect(master);

      const reverbSend = ctx.createGain();
      reverbSend.gain.setValueAtTime(cfg.reverbSend, ctx.currentTime);
      reverbSend.connect(convolver);
      this.reverbSend = reverbSend;

      // Layer 1: Detuned dark drone + breathing low-pass filter
      const root = this.activeRoot();
      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.setValueAtTime(cfg.droneFilterHz, ctx.currentTime);
      droneFilter.Q.setValueAtTime(1.4, ctx.currentTime);
      const droneGain = ctx.createGain();
      droneGain.gain.setValueAtTime(cfg.droneGain, ctx.currentTime);
      droneFilter.connect(droneGain);
      droneGain.connect(master);
      droneGain.connect(reverbSend);
      this.droneFilter = droneFilter;
      this.droneGain = droneGain;

      const droneDefs: Array<{ ratio: number; detune: number; type: OscillatorType; vol: number }> = [
        { ratio: 1, detune: -6, type: 'sawtooth', vol: 0.42 },
        { ratio: 1, detune: 6, type: 'sawtooth', vol: 0.36 },
        { ratio: 1.5, detune: -3, type: 'triangle', vol: 0.32 },
        { ratio: 0.5, detune: 0, type: 'sine', vol: 0.48 },
      ];

      this.droneOscs = droneDefs.map((def) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = def.type;
        osc.frequency.setValueAtTime(root * def.ratio, ctx.currentTime);
        osc.detune.setValueAtTime(def.detune, ctx.currentTime);
        g.gain.setValueAtTime(def.vol, ctx.currentTime);
        osc.connect(g);
        g.connect(droneFilter);
        osc.start();
        return osc;
      });

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.085, ctx.currentTime);
      lfoGain.gain.setValueAtTime(95, ctx.currentTime);
      lfo.connect(lfoGain);
      lfoGain.connect(droneFilter.frequency);
      lfo.start();
      this.lfoOsc = lfo;

      // Layer 2: Distant cavern wind / shrine air
      const noise = ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(ctx);
      noise.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.setValueAtTime(340, ctx.currentTime);
      windFilter.Q.setValueAtTime(0.9, ctx.currentTime);
      const windGain = ctx.createGain();
      windGain.gain.setValueAtTime(cfg.windGain, ctx.currentTime);
      noise.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(master);
      windGain.connect(reverbSend);
      noise.start();
      this.noiseSource = noise;
      this.windGain = windGain;

      this.stepIndex = 0;
      this.barIndex = 0;
      this.stepTimer = window.setInterval(() => this.tickStep(), cfg.stepMs);

      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => undefined);
        this.attachUnlock();
      }
      if (this.isAudible()) {
        this.fadeTo(this.targetGain(), 1.4);
      }
    } catch {
      // Audio is optional if browser blocks Web Audio.
    }
  }

  private playTaiko(accent = 1, tight = false): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || ctx.state !== 'running' || !this.isAudible()) return;
    const now = ctx.currentTime;
    const decay = tight ? 0.24 : 0.56;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime((tight ? 124 : 98) * accent, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + decay * 0.62);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime((tight ? 0.36 : 0.32) * accent, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + decay);
    osc.connect(gain);
    gain.connect(master);
    if (this.reverbSend && !tight) gain.connect(this.reverbSend);
    osc.start(now);
    osc.stop(now + decay + 0.04);
  }

  private playPercClick(freq = 2800, volume = 0.09, duration = 0.05): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || ctx.state !== 'running' || !this.isAudible()) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, now);
    filter.Q.setValueAtTime(2.6, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  private playPluck(freq: number, intensity = 1, sharp = false): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || ctx.state !== 'running' || !this.isAudible()) return;
    const now = ctx.currentTime;
    const dur = sharp ? 0.42 : 1.65;

    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = sharp ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2.005, now);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(sharp ? 0.16 : 0.28, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(4800, freq * (sharp ? 5.2 : 6.5)), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(200, freq * 1.4), now + dur * 0.72);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime((sharp ? 0.16 : 0.19) * intensity, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(filter);
    overtone.connect(overtoneGain);
    overtoneGain.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    if (this.reverbSend) gain.connect(this.reverbSend);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + dur + 0.06);
    overtone.stop(now + dur + 0.06);
  }

  private playPulseBass(freq: number, volume = 0.24): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || ctx.state !== 'running' || !this.isAudible()) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(640, now);
    filter.frequency.exponentialRampToValueAtTime(140, now + 0.18);
    filter.Q.setValueAtTime(2.8, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  private playShimmerChord(rootHz: number, bright = false): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || ctx.state !== 'running' || !this.isAudible()) return;
    const now = ctx.currentTime;
    const intervals = bright ? [0, 3, 7, 12] : [0, 7, 15];
    for (const semi of intervals) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = bright ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(semiToHz(rootHz * 2, semi), now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(bright ? 0.056 : 0.048, now + 0.45);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (bright ? 2.1 : 3.2));
      osc.connect(gain);
      gain.connect(this.reverbSend || master);
      osc.start(now);
      osc.stop(now + (bright ? 2.2 : 3.3));
    }
  }

  private tickMenu(beat: number): void {
    const root = HUNTER_ROOTS[this.currentChar];
    if (beat === 0) this.playTaiko(1.0);
    else if (beat === 3 && this.barIndex % 2 === 1) this.playTaiko(0.6);
    else if (beat === 5) this.playTaiko(0.72);

    if (beat === 0 && this.barIndex % 2 === 0) {
      this.playShimmerChord(root, false);
    }

    const pattern = MENU_MOTIFS[this.barIndex % MENU_MOTIFS.length];
    const degree = pattern[beat];
    if (degree >= 0) {
      const semitones = HIRAJOSHI[degree % HIRAJOSHI.length];
      const octaveMul = degree >= 5 ? 4 : 2;
      this.playPluck(semiToHz(root * octaveMul, semitones), 0.72 + Math.random() * 0.34, false);
    }
  }

  private tickStory(beat: number): void {
    const root = this.activeRoot();
    if (beat === 0) this.retuneDrone(root, 0.35);

    // Sweeping heroic campaign war drums
    if (beat === 0) this.playTaiko(1.08, false);
    else if (beat === 3) this.playTaiko(0.7, false);
    else if (beat === 4) this.playTaiko(0.86, false);
    else if (beat === 6) this.playTaiko(0.62, false);
    if (beat === 2 || beat === 6) this.playPercClick(1650, 0.08, 0.065);

    // Warm heroic brass/shrine chord swell every 2 bars
    if (beat === 0 && this.barIndex % 2 === 0) {
      this.playShimmerChord(root, true);
    }

    // Driving low shamisen/string ostinato
    const ost = STORY_OSTINATO[this.barIndex % STORY_OSTINATO.length];
    const ostDeg = ost[beat];
    this.playPluck(semiToHz(root * 2, STORY_SCALE[ostDeg % STORY_SCALE.length]), beat % 2 === 0 ? 0.62 : 0.44, true);

    // Soaring campaign lead motif
    const lead = STORY_LEAD[this.barIndex % STORY_LEAD.length];
    const leadDeg = lead[beat];
    if (leadDeg >= 0) {
      this.playPluck(semiToHz(root * 4, STORY_SCALE[leadDeg % STORY_SCALE.length]), 0.96, false);
    }
  }

  private tickSurvival(beat: number): void {
    const root = this.activeRoot();
    if (beat === 0) this.retuneDrone(root, 0.25);

    // Relentless double-time gauntlet kick + sharp metallic percussion
    if (beat === 0 || beat === 4) this.playTaiko(1.12, true);
    else if (beat === 2 || beat === 6) this.playTaiko(0.76, true);
    else if (beat === 7 && this.barIndex % 2 === 1) this.playTaiko(0.82, true);

    if (beat % 2 === 1) this.playPercClick(4200, 0.085, 0.036);
    if (beat === 2 || beat === 6) this.playPercClick(2100, 0.11, 0.06);

    // Aggressive pulsing Phrygian bass riff
    const bassDeg = SURVIVAL_BASS_PATTERN[beat];
    this.playPulseBass(semiToHz(root, SURVIVAL_SCALE[bassDeg % SURVIVAL_SCALE.length]), beat % 2 === 0 ? 0.25 : 0.18);

    // Sharp urgent lead stabs over alternating bars
    const lead = SURVIVAL_LEAD[this.barIndex % SURVIVAL_LEAD.length];
    const leadDeg = lead[beat];
    if (leadDeg >= 0) {
      this.playPluck(semiToHz(root * 4, SURVIVAL_SCALE[leadDeg % SURVIVAL_SCALE.length]), 0.85, true);
    }
  }

  private playBrassStab(rootHz: number, enraged = false): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || ctx.state !== 'running' || !this.isAudible()) return;
    const now = ctx.currentTime;
    const freqs = enraged
      ? [rootHz, rootHz * 1.5, semiToHz(rootHz * 2, 1), semiToHz(rootHz * 2, 7)]
      : [rootHz, rootHz * 1.5, rootHz * 2];
    const dur = enraged ? 0.68 : 0.92;
    for (const f of freqs) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.detune.setValueAtTime((Math.random() - 0.5) * 14, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(enraged ? 1850 : 1200, now);
      filter.frequency.exponentialRampToValueAtTime(240, now + dur);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(enraged ? 0.055 : 0.048, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      if (this.reverbSend) gain.connect(this.reverbSend);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    }
  }

  private tickBoss(beat: number, enraged: boolean): void {
    const root = this.activeRoot();
    if (beat === 0) this.retuneDrone(root, 0.2);

    // Thundering double-taiko / war drum barrage
    if (beat === 0 || beat === 4) this.playTaiko(enraged ? 1.24 : 1.16, true);
    else if (beat === 2 || beat === 6) this.playTaiko(enraged ? 0.95 : 0.84, true);
    else if (enraged || beat === 7) this.playTaiko(enraged ? 0.72 : 0.66, true);

    // Sharp metallic snare & hi-hat tension
    if (beat === 2 || beat === 6) this.playPercClick(1850, enraged ? 0.14 : 0.11, 0.075);
    if (enraged || beat % 2 === 1) this.playPercClick(4800, enraged ? 0.095 : 0.07, 0.032);

    // Heavy low power-chord brass hit on bar starts
    if (beat === 0 && (enraged || this.barIndex % 2 === 0)) {
      this.playBrassStab(root, enraged);
    }

    // Relentless driving harmonic-minor bass riff
    const bassDeg = BOSS_BASS_RIFF[beat];
    this.playPulseBass(semiToHz(root, BOSS_SCALE[bassDeg % BOSS_SCALE.length]), enraged ? 0.3 : 0.27);

    // Sinister boss lead (frantic continuous arpeggio in Phase 2!)
    const leads = enraged ? BOSS_LEAD_P2 : BOSS_LEAD_P1;
    const leadDeg = leads[this.barIndex % leads.length][beat];
    if (leadDeg >= 0) {
      this.playPluck(
        semiToHz(root * 4, BOSS_SCALE[leadDeg % BOSS_SCALE.length]),
        enraged ? 1.05 : 0.92,
        true,
      );
    }
  }

  private tickStep(): void {
    if (!this.running || !this.isAudible() || !this.ctx || this.ctx.state !== 'running') return;
    const beat = this.stepIndex % 8;

    if (this.currentScene === 'story') this.tickStory(beat);
    else if (this.currentScene === 'survival') this.tickSurvival(beat);
    else if (this.currentScene === 'boss') this.tickBoss(beat, false);
    else if (this.currentScene === 'bossPhase2') this.tickBoss(beat, true);
    else this.tickMenu(beat);

    this.stepIndex += 1;
    if (this.stepIndex % 8 === 0) {
      this.barIndex += 1;
    }
  }

  /**
   * Duck BGM to a fraction of its target gain for `holdSec`, then recover
   * over `recoverSec` (boss/lord entrances, deaths, phase transitions).
   * Safe before the context boots: the factor is folded into targetGain()
   * and targetCustomVolume(), so scene changes mid-duck stay ducked.
   */
  duck(targetGain: number, holdSec: number, recoverSec: number): void {
    const factor = Math.max(0, Math.min(1, targetGain));
    this.duckFactor = factor;
    if (this.ctx && this.masterGain) {
      this.fadeTo(this.activeCustomScene ? 0.0001 : this.targetGain(), 0.18);
    }
    if (this.activeCustomScene) {
      const scene = this.activeCustomScene;
      const slot = this.customTracks[scene];
      if (slot instanceof HTMLAudioElement && !slot.paused) {
        this.fadeCustomElement(scene, slot, this.targetCustomVolume(scene), 180);
      }
    }
    if (this.duckTimer !== null) clearTimeout(this.duckTimer);
    this.duckTimer = setTimeout(() => {
      this.duckTimer = null;
      this.duckFactor = 1;
      if (this.ctx && this.masterGain) {
        this.fadeTo(this.activeCustomScene ? 0.0001 : this.targetGain(), Math.max(0.05, recoverSec));
      }
      if (this.activeCustomScene) {
        const scene = this.activeCustomScene;
        const slot = this.customTracks[scene];
        if (slot instanceof HTMLAudioElement && !slot.paused) {
          this.fadeCustomElement(scene, slot, this.targetCustomVolume(scene), Math.max(50, recoverSec * 1000));
        }
      }
    }, Math.max(0, holdSec * 1000));
  }

  setScene(scene: MusicScene, characterId: CharacterId): void {
    const sceneChanged = scene !== this.currentScene;
    this.currentScene = scene;
    this.currentChar = characterId;
    this.running = true;

    const customSlot = this.customTracks[scene];
    if (customSlot instanceof HTMLAudioElement) {
      if (!this.ctx) {
        this.bootGraph();
      }
      this.activateCustomTrack(scene, customSlot);
      this.attachUnlock();
      return;
    }

    // Leaving a custom MP3 scene for a procedural/unprobed scene: crossfade out cleanly
    if (sceneChanged && this.activeCustomScene && this.activeCustomScene !== scene) {
      this.fadeOutAllCustom(650);
    }
    // Lazily probe once for /resources/music/<scene>.m4a (preferred AAC); falls back to mp3 if missing
    if (customSlot === undefined || customSlot === 'unprobed') {
      this.probeCustomTrack(scene);
    }

    if (!this.ctx) {
      this.bootGraph();
      this.attachUnlock();
      return;
    }

    if (sceneChanged) {
      this.stepIndex = 0;
      this.barIndex = 0;
      this.applySceneMix(scene);
      if ((scene === 'boss' || scene === 'bossPhase2') && !this.activeCustomScene && this.isAudible() && this.ctx.state === 'running') {
        const enraged = scene === 'bossPhase2';
        this.playTaiko(enraged ? 1.3 : 1.18, false);
        this.playBrassStab(BOSS_ROOTS[0], enraged);
      }
    } else if (scene === 'menu') {
      this.setCharacter(characterId);
    }

    if (this.isAudible() && !this.activeCustomScene) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => undefined);
        this.attachUnlock();
      }
      this.fadeTo(this.targetGain(), sceneChanged ? 0.9 : 0.7);
    }
  }

  start(characterId: CharacterId): void {
    this.setScene('menu', characterId);
  }

  setCharacter(characterId: CharacterId): void {
    this.currentChar = characterId;
    if (this.currentScene !== 'menu' || !this.ctx) return;
    this.retuneDrone(HUNTER_ROOTS[characterId], 0.45);
    if (this.droneFilter) {
      this.droneFilter.frequency.setTargetAtTime(characterId === 'ren' || characterId === 'zeko' ? 250 : 185, this.ctx.currentTime, 0.5);
    }
  }

  setMuted(muted: boolean): void {
    this.applySettings({ ...this.settings, muted });
  }

  applySettings(settings: AudioSettings): void {
    this.settings = { ...settings };
    if (this.activeCustomScene) {
      const customEl = this.customTracks[this.activeCustomScene];
      if (customEl instanceof HTMLAudioElement) {
        if (!this.isAudible()) {
          this.fadeCustomElement(this.activeCustomScene, customEl, 0, 220);
        } else if (this.running) {
          if (customEl.paused) void customEl.play().catch(() => undefined);
          this.fadeCustomElement(this.activeCustomScene, customEl, this.targetCustomVolume(this.activeCustomScene), 220);
        }
      }
      if (this.ctx && this.masterGain) this.fadeTo(0.0001, 0.18);
      return;
    }
    if (!this.ctx || !this.masterGain) return;
    if (!this.isAudible()) {
      this.fadeTo(0.0001, 0.18);
    } else if (this.running) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => undefined);
      }
      this.fadeTo(this.targetGain(), 0.22);
    }
  }

  stop(): void {
    this.running = false;
    this.detachUnlock();
    this.fadeOutAllCustom(450);
    if (this.ctx && this.masterGain) {
      this.fadeTo(0.0001, 0.45);
    }
  }

  dispose(): void {
    this.stop();
    for (const s of CUSTOM_TRACK_SCENES) {
      this.clearCustomFade(s);
      const slot = this.customTracks[s];
      if (slot instanceof HTMLAudioElement) {
        slot.pause();
        slot.src = '';
      }
    }
    this.customTracks = {};
    this.activeCustomScene = null;
    if (this.stepTimer !== null) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    try {
      this.droneOscs.forEach((o) => o.stop());
      this.lfoOsc?.stop();
      this.noiseSource?.stop();
      void this.ctx?.close();
    } catch {
      // Already closed
    }
    this.droneOscs = [];
    this.lfoOsc = null;
    this.noiseSource = null;
    this.noiseBuffer = null;
    this.ctx = null;
    this.masterGain = null;
    this.reverbSend = null;
    this.droneGain = null;
    this.windGain = null;
    this.droneFilter = null;
  }
}

export function sceneForMode(mode: GameMode): MusicScene {
  if (mode === 'bossRush') return 'boss';
  if (mode === 'survival' || mode === 'lanternDefense') return 'survival';
  return 'story';
}
