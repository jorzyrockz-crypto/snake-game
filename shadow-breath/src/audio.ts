import type { CharacterId } from './game/types';

export type ClickVariant = 'soft' | 'toggle' | 'cta' | 'danger' | 'canvas';
export type SkillSfxSlot = 'basic' | 'skill1' | 'skill2' | 'skill3' | 'ult';

interface ElementVoice {
  baseFreq: number;
  endFreq: number;
  harmonicFreq: number;
  type: OscillatorType;
  noiseFreq: number;
  volume: number;
}

const HUNTER_VOICES: Record<CharacterId, ElementVoice> = {
  yuki: { baseFreq: 980, endFreq: 1480, harmonicFreq: 1960, type: 'sine', noiseFreq: 4200, volume: 0.042 },
  ren: { baseFreq: 250, endFreq: 660, harmonicFreq: 520, type: 'sawtooth', noiseFreq: 1400, volume: 0.036 },
  zeko: { baseFreq: 680, endFreq: 1380, harmonicFreq: 2040, type: 'square', noiseFreq: 3400, volume: 0.024 },
  lumi: { baseFreq: 784, endFreq: 1175, harmonicFreq: 1568, type: 'triangle', noiseFreq: 3600, volume: 0.042 },
  theo: { baseFreq: 138, endFreq: 74, harmonicFreq: 276, type: 'triangle', noiseFreq: 620, volume: 0.055 },
  vexa: { baseFreq: 340, endFreq: 185, harmonicFreq: 680, type: 'sawtooth', noiseFreq: 2100, volume: 0.03 },
};

export class AudioManager {
  private context: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted: boolean;
  private lastClickAt = 0;
  private lastHoverAt = 0;

  constructor(muted: boolean) {
    this.muted = muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    try {
      const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextConstructor) return null;
      if (!this.context) this.context = new AudioContextConstructor();
      if (this.context.state === 'suspended') {
        void this.context.resume().catch(() => undefined);
      }
      return this.context;
    } catch {
      return null;
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.max(1, Math.floor(ctx.sampleRate * 0.25));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private jitter(spread = 0.07): number {
    return 1 + (Math.random() * 2 - 1) * spread;
  }

  private tone(
    frequency: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.035,
    endFrequency?: number,
    delay = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(Math.max(24, frequency), now);
      if (endFrequency !== undefined) {
        oscillator.frequency.exponentialRampToValueAtTime(Math.max(24, endFrequency), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.006, duration * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start(now);
      oscillator.stop(now + duration + 0.025);
    } catch {
      // Audio is optional; gameplay must continue if a browser blocks it.
    }
  }

  private noiseBurst(
    duration: number,
    centerFreq: number,
    q = 1.6,
    volume = 0.02,
    delay = 0,
    endFreq?: number,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const source = ctx.createBufferSource();
      source.buffer = this.getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(Math.max(80, centerFreq), now);
      if (endFreq !== undefined) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq), now + duration);
      }
      filter.Q.setValueAtTime(q, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start(now);
      source.stop(now + duration + 0.02);
    } catch {
      // Ignore blocked audio.
    }
  }

  /**
   * Dynamic tactile click with organic pitch jitter, optional horizontal pan-pitch
   * shift (`panHint` in 0..1), and crisp filtered micro-transient.
   */
  click(variant: ClickVariant = 'soft', panHint = 0.5): void {
    const nowMs = performance.now();
    if (nowMs - this.lastClickAt < 28) return;
    this.lastClickAt = nowMs;

    const pitchBias = 0.92 + Math.max(0, Math.min(1, panHint)) * 0.16;
    const j = this.jitter(0.045) * pitchBias;

    if (variant === 'toggle') {
      this.tone(520 * j, 0.048, 'triangle', 0.032, 760 * j);
      this.noiseBurst(0.024, 2900 * j, 2.2, 0.014);
      return;
    }
    if (variant === 'cta') {
      this.startHunt();
      return;
    }
    if (variant === 'danger') {
      this.tone(240 * j, 0.075, 'triangle', 0.034, 150 * j);
      this.tone(180 * j, 0.085, 'sine', 0.026, 110 * j, 0.055);
      this.noiseBurst(0.03, 950, 1.4, 0.012);
      return;
    }
    if (variant === 'canvas') {
      this.tone(360 * j, 0.032, 'sine', 0.014, 260 * j);
      this.noiseBurst(0.018, 2200 * j, 3.0, 0.008);
      return;
    }

    // Default crisp UI button click: mechanical transient + warm tonal tick
    this.tone(440 * j, 0.055, 'triangle', 0.028, 610 * j);
    this.tone(880 * j, 0.032, 'sine', 0.014, 1080 * j);
    this.noiseBurst(0.022, 3200 * j, 2.4, 0.013);
  }

  hover(panHint = 0.5): void {
    const nowMs = performance.now();
    if (nowMs - this.lastHoverAt < 58) return;
    this.lastHoverAt = nowMs;
    const j = this.jitter(0.04) * (0.94 + Math.max(0, Math.min(1, panHint)) * 0.14);
    this.noiseBurst(0.018, 3800 * j, 3.5, 0.006);
    this.tone(760 * j, 0.024, 'sine', 0.006, 940 * j);
  }

  selectHunter(characterId: CharacterId): void {
    const v = HUNTER_VOICES[characterId];
    const j = this.jitter(0.035);
    this.noiseBurst(0.05, v.noiseFreq * j, 1.8, 0.018, 0, v.noiseFreq * 1.45 * j);
    this.tone(v.baseFreq * j, 0.14, v.type, v.volume, v.endFreq * j);
    this.tone(v.harmonicFreq * j, 0.16, 'sine', v.volume * 0.45, v.harmonicFreq * 1.12 * j, 0.03);
  }

  skillPreview(slot: SkillSfxSlot, characterId: CharacterId): void {
    const v = HUNTER_VOICES[characterId];
    const j = this.jitter(0.04);

    if (slot === 'basic') {
      this.noiseBurst(0.09, v.noiseFreq * j, 1.4, 0.026, 0, v.noiseFreq * 0.55 * j);
      this.tone(v.baseFreq * 1.1 * j, 0.1, v.type, v.volume * 0.9, v.endFreq * 0.85 * j);
      return;
    }

    if (slot === 'ult') {
      this.noiseBurst(0.28, v.noiseFreq * 0.85 * j, 1.1, 0.032, 0, v.noiseFreq * 1.8 * j);
      this.tone(110 * j, 0.34, 'sine', 0.052, 58 * j);
      this.tone(v.baseFreq * 0.78 * j, 0.36, v.type, v.volume * 1.05, v.endFreq * 1.25 * j);
      this.tone(v.harmonicFreq * j, 0.32, 'triangle', 0.028, v.harmonicFreq * 1.5 * j, 0.09);
      this.tone(1320 * j, 0.28, 'sine', 0.022, 1760 * j, 0.14);
      return;
    }

    const slotBoost = slot === 'skill1' ? 1 : slot === 'skill2' ? 1.14 : 1.28;
    this.noiseBurst(0.16, v.noiseFreq * slotBoost * j, 1.3, 0.028, 0, v.noiseFreq * 1.4 * slotBoost * j);
    this.tone(v.baseFreq * slotBoost * j, 0.19, v.type, v.volume, v.endFreq * slotBoost * j);
    this.tone(v.harmonicFreq * 0.92 * slotBoost * j, 0.16, 'sine', v.volume * 0.42, v.harmonicFreq * slotBoost * j, 0.045);
  }

  startHunt(): void {
    const j = this.jitter(0.02);
    // Steel blade unsheathe shimmer + crisp sub impact
    this.noiseBurst(0.22, 2400 * j, 1.3, 0.032, 0, 5200 * j);
    this.tone(128 * j, 0.28, 'triangle', 0.055, 62 * j);
    this.tone(392 * j, 0.24, 'sawtooth', 0.028, 784 * j, 0.03);
    this.tone(1175 * j, 0.26, 'sine', 0.024, 1568 * j, 0.06);
  }

  slash(): void {
    const j = this.jitter(0.08);
    this.noiseBurst(0.075, 2200 * j, 1.3, 0.018, 0, 950 * j);
    this.tone(260 * j, 0.09, 'sawtooth', 0.025, 620 * j);
  }

  heavy(): void {
    const j = this.jitter(0.07);
    this.noiseBurst(0.14, 1300 * j, 1.1, 0.028, 0, 480 * j);
    this.tone(150 * j, 0.16, 'sawtooth', 0.035, 420 * j);
  }

  hit(): void {
    const j = this.jitter(0.09);
    this.noiseBurst(0.05, 900 * j, 1.5, 0.022);
    this.tone(120 * j, 0.08, 'square', 0.032, 65 * j);
  }

  dash(): void {
    const j = this.jitter(0.06);
    this.noiseBurst(0.11, 1800 * j, 1.5, 0.016, 0, 3400 * j);
    this.tone(180 * j, 0.12, 'sine', 0.025, 480 * j);
  }

  ultimate(): void {
    this.noiseBurst(0.32, 1600, 1.1, 0.03, 0, 4200);
    this.tone(180, 0.35, 'sawtooth', 0.045, 720);
    window.setTimeout(() => this.tone(620, 0.25, 'triangle', 0.03, 980), 100);
  }

  hurt(): void {
    const j = this.jitter(0.06);
    this.tone(150 * j, 0.18, 'sawtooth', 0.04, 55 * j);
  }

  bossRoar(): void {
    this.noiseBurst(0.38, 420, 0.9, 0.032, 0, 180);
    this.tone(95, 0.42, 'sawtooth', 0.05, 42);
    window.setTimeout(() => this.tone(170, 0.28, 'square', 0.025, 60), 90);
  }
}

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}
