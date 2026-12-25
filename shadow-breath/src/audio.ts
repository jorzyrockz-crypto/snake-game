export class AudioManager {
  private context: AudioContext | null = null;
  private muted: boolean;

  constructor(muted: boolean) {
    this.muted = muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  private tone(frequency: number, duration: number, type: OscillatorType = 'sine', volume = 0.035, endFrequency?: number): void {
    if (this.muted) return;
    try {
      const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextConstructor) return;
      if (!this.context) this.context = new AudioContextConstructor();
      if (this.context.state === 'suspended') void this.context.resume().catch(() => undefined);
      const now = this.context.currentTime;
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, now);
      if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, endFrequency), now + duration);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      oscillator.connect(gain);
      gain.connect(this.context.destination);
      oscillator.start(now);
      oscillator.stop(now + duration + 0.02);
    } catch {
      // Audio is optional; gameplay must continue if a browser blocks it.
    }
  }

  click(): void { this.tone(420, 0.06, 'triangle', 0.025, 560); }
  slash(): void { this.tone(260, 0.09, 'sawtooth', 0.025, 620); }
  heavy(): void { this.tone(150, 0.16, 'sawtooth', 0.035, 420); }
  hit(): void { this.tone(120, 0.08, 'square', 0.035, 65); }
  dash(): void { this.tone(180, 0.12, 'sine', 0.025, 480); }
  ultimate(): void {
    this.tone(180, 0.35, 'sawtooth', 0.045, 720);
    window.setTimeout(() => this.tone(620, 0.25, 'triangle', 0.03, 980), 100);
  }
  hurt(): void { this.tone(150, 0.18, 'sawtooth', 0.04, 55); }
  bossRoar(): void {
    this.tone(95, 0.42, 'sawtooth', 0.05, 42);
    window.setTimeout(() => this.tone(170, 0.28, 'square', 0.025, 60), 90);
  }
}

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}
