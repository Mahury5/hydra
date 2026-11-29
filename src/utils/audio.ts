// Synthesized Web Audio foley sound effects, final-5s heartbeat & subtle mobile haptics

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public haptic(pattern: number | number[]): void {
    if (this.muted || typeof navigator === 'undefined' || !navigator.vibrate) return;
    try {
      navigator.vibrate(pattern);
    } catch {
      // Haptics unavailable
    }
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0,
    endFreq?: number
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noiseBurst(duration: number, filterFreq: number, volume = 0.04, delay = 0): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const sampleCount = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(1.4, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);
  }

  public playFlip(): void {
    // Crisp cardstock slide + snap foley
    this.noiseBurst(0.11, 2100, 0.055, 0);
    this.tone(260, 0.14, 'triangle', 0.05, 0.02, 460);
    this.haptic(15);
  }

  public playTap(): void {
    // Subtle wooden table tap when marking a seat
    this.tone(175, 0.07, 'triangle', 0.06, 0, 95);
    this.noiseBurst(0.04, 900, 0.025, 0);
    this.haptic(10);
  }

  public playNightChime(): void {
    this.tone(293.66, 0.5, 'sine', 0.07, 0);
    this.tone(220.0, 0.72, 'sine', 0.06, 0.16);
    this.haptic([20, 40, 20]);
  }

  public playDawnBell(): void {
    // Morning Gazette paper rustle + warm brass chime
    this.noiseBurst(0.18, 1600, 0.04, 0);
    this.tone(523.25, 0.42, 'triangle', 0.065, 0.06);
    this.tone(659.25, 0.58, 'sine', 0.065, 0.18);
    this.haptic(25);
  }

  public playHeartbeat(): void {
    // Final-5s low double-thump heartbeat
    this.tone(64, 0.11, 'sine', 0.11, 0, 44);
    this.tone(54, 0.14, 'sine', 0.08, 0.16, 38);
    this.haptic(18);
  }

  public playShield(): void {
    this.tone(440, 0.25, 'sine', 0.07, 0, 660);
    this.tone(660, 0.3, 'triangle', 0.05, 0.1);
  }

  public playGavel(): void {
    this.tone(140, 0.14, 'square', 0.07, 0, 72);
    this.tone(110, 0.18, 'triangle', 0.08, 0.16, 60);
    this.noiseBurst(0.06, 600, 0.05, 0.16);
    this.haptic([35, 45, 35]);
  }

  public playElimination(): void {
    this.tone(190, 0.55, 'sawtooth', 0.05, 0, 75);
    this.haptic([60, 40, 80]);
  }

  public playArrow(): void {
    this.noiseBurst(0.12, 2800, 0.045, 0);
    this.tone(680, 0.18, 'triangle', 0.065, 0, 210);
    this.haptic(30);
  }

  public playWin(): void {
    this.tone(523.25, 0.22, 'triangle', 0.07, 0);
    this.tone(659.25, 0.22, 'triangle', 0.07, 0.12);
    this.tone(783.99, 0.48, 'sine', 0.08, 0.24);
    this.haptic([25, 35, 55]);
  }
}

export const soundEngine = new SoundEngine();
