// 100% Procedural Web Audio API sound & cozy music box engine.
// Music never plays until the user explicitly toggles audio on.

class MagicalAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private loopTimer: number | null = null;
  private step = 0;

  // Warm dreamy music box chord progression in D Major / F#m / G / A
  private readonly melodyNotes = [
    587.33, 739.99, 880.0, 1174.66, 987.77, 880.0, 739.99, 659.25,
    587.33, 659.25, 739.99, 987.77, 880.0, 739.99, 659.25, 587.33,
    493.88, 587.33, 739.99, 987.77, 880.0, 739.99, 587.33, 659.25,
    440.0, 554.37, 659.25, 880.0, 987.77, 880.0, 739.99, 659.25,
  ];

  private readonly bassNotes = [
    293.66, 220.0, 246.94, 196.0,
    293.66, 220.0, 196.0, 220.0,
  ];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (enabled) {
      this.ensureContext();
      this.startMusicLoop();
      this.playChime(1.1);
    } else {
      this.stopMusicLoop();
    }
  }

  public toggle(): boolean {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  private startMusicLoop(): void {
    this.stopMusicLoop();
    const tick = () => {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (ctx) {
        const now = ctx.currentTime;
        const freq = this.melodyNotes[this.step % this.melodyNotes.length];
        this.playBell(ctx, freq, now, 0.042, 1.35);

        // Occasional warm lower music-box harmony
        if (this.step % 4 === 0) {
          const bassIdx = Math.floor(this.step / 4) % this.bassNotes.length;
          this.playPad(ctx, this.bassNotes[bassIdx], now, 0.025, 2.2);
          this.playPad(ctx, this.bassNotes[bassIdx] * 1.5, now, 0.015, 2.0);
        }
        this.step += 1;
      }
      this.loopTimer = window.setTimeout(tick, 520);
    };
    tick();
  }

  private stopMusicLoop(): void {
    if (this.loopTimer !== null) {
      window.clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
  }

  private playBell(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    volume: number,
    duration: number,
  ): void {
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const gain = ctx.createGain();
    const harmGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    harmGain.gain.setValueAtTime(0.0001, startTime);
    harmGain.gain.exponentialRampToValueAtTime(volume * 0.25, startTime + 0.02);
    harmGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.45);

    osc.connect(gain);
    harmonic.connect(harmGain);
    harmGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    harmonic.start(startTime);
    osc.stop(startTime + duration + 0.05);
    harmonic.stop(startTime + duration + 0.05);
  }

  private playPad(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    volume: number,
    duration: number,
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.28);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  public playChime(pitchMultiplier = 1): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playBell(ctx, 880 * pitchMultiplier, now, 0.06, 0.6);
    this.playBell(ctx, 1318.5 * pitchMultiplier, now + 0.06, 0.045, 0.7);
  }

  public playStarCatch(comboIndex = 0): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const scale = [1, 1.125, 1.25, 1.5, 1.667, 2];
    const mult = scale[comboIndex % scale.length];
    const now = ctx.currentTime;
    this.playBell(ctx, 740 * mult, now, 0.075, 0.55);
    this.playBell(ctx, 1480 * mult, now + 0.045, 0.035, 0.4);
  }

  public playEnvelopeOpen(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = [587.33, 739.99, 880, 1174.66];
    chord.forEach((f, i) => {
      this.playBell(ctx, f, now + i * 0.075, 0.05, 1.4);
    });
  }

  public playFireworkPop(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.28);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2.2);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900 + Math.random() * 600, now);
    filter.Q.setValueAtTime(1.1, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  public playCelebrationFanfare(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [587.33, 739.99, 880, 1174.66, 1479.98];
    notes.forEach((f, idx) => {
      this.playBell(ctx, f, now + idx * 0.085, 0.065, 1.8);
    });
    this.playFireworkPop();
  }

  public dispose(): void {
    this.stopMusicLoop();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const audioEngine = new MagicalAudioEngine();
