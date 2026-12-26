export class AudioManager {
  private context: AudioContext | null = null;
  private muted: boolean;
  private musicGain: GainNode | null = null;
  private musicOscillators: OscillatorNode[] = [];
  private musicTimer: number | null = null;
  private musicStep = 0;

  constructor(muted: boolean) {
    this.muted = muted;
  }

  private getContext(): AudioContext | null {
    try {
      const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextConstructor) return null;
      if (!this.context) this.context = new AudioContextConstructor();
      if (this.context.state === 'suspended') void this.context.resume().catch(() => undefined);
      return this.context;
    } catch {
      return null;
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.musicGain && this.context) {
      const now = this.context.currentTime;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setTargetAtTime(muted ? 0 : 0.72, now, 0.35);
    }
    if (!muted) this.startMusic();
  }

  /** Original procedural ambient score. Starts after the first player interaction (browser autoplay policy). */
  startMusic(): void {
    if (this.muted || this.musicGain) return;
    const context = this.getContext();
    if (!context) return;
    try {
      const master = context.createGain();
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1250;
      master.gain.value = 0.0001;
      filter.connect(master);
      master.connect(context.destination);
      this.musicGain = master;

      // A slow, minor-key drone with a subtle fifth gives the frontier a dark-fantasy atmosphere.
      const pad = [55, 82.41, 110, 164.81];
      this.musicOscillators = pad.map((frequency, index) => {
        const oscillator = context.createOscillator();
        const voice = context.createGain();
        oscillator.type = index === 0 ? 'sine' : 'triangle';
        oscillator.frequency.value = frequency;
        voice.gain.value = index === 0 ? 0.20 : 0.075;
        oscillator.connect(voice);
        voice.connect(filter);
        oscillator.start();
        return oscillator;
      });
      master.gain.setTargetAtTime(0.72, context.currentTime, 2.8);

      const progressions = [
        [55, 82.41, 110, 164.81],
        [49, 73.42, 98, 146.83],
        [65.41, 98, 130.81, 196],
        [58.27, 87.31, 116.54, 174.61],
      ];
      this.musicStep = 0;
      this.musicTimer = window.setInterval(() => {
        if (!this.context || !this.musicOscillators.length) return;
        const chord = progressions[this.musicStep % progressions.length];
        const now = this.context.currentTime;
        this.musicOscillators.forEach((oscillator, index) => {
          oscillator.frequency.setTargetAtTime(chord[index], now, 2.2);
        });
        this.musicStep += 1;
        // A quiet, distant bell tone marks the change of phrase.
        if (this.musicStep % 2 === 0 && !this.muted) this.bellTone(440 + (this.musicStep % 3) * 110);
      }, 8000);
    } catch {
      this.stopMusic();
    }
  }

  private bellTone(frequency: number): void {
    const context = this.context;
    if (!context || this.muted) return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const now = context.currentTime;
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.018, now + 1.1);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 5.5);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + 5.6);
  }

  stopMusic(): void {
    if (this.musicTimer !== null) window.clearInterval(this.musicTimer);
    this.musicTimer = null;
    this.musicOscillators.forEach(oscillator => { try { oscillator.stop(); } catch { /* Already stopped. */ } });
    this.musicOscillators = [];
    this.musicGain?.disconnect();
    this.musicGain = null;
  }

  private tone(frequency: number, duration: number, type: OscillatorType = 'sine', volume = 0.035, endFrequency?: number): void {
    if (this.muted) return;
    const context = this.getContext();
    if (!context) return;
    try {
      const now = context.currentTime;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, now);
      if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, endFrequency), now + duration);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      oscillator.connect(gain);
      gain.connect(context.destination);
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
