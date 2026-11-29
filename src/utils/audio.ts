// Procedural Noir Mafia Poker Sound Engine & Crossfading Day/Night Ambience

export type AmbienceMode = 'silent' | 'noir' | 'day' | 'night';

interface AmbientChannelNodes {
  gain: GainNode;
  cleanup: () => void;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbReturn: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private unlocked = false;
  private currentAmbience: AmbienceMode = 'silent';

  private channels: Partial<Record<Exclude<AmbienceMode, 'silent'>, AmbientChannelNodes>> = {};
  private schedulerTimer: ReturnType<typeof setInterval> | null = null;
  private nextJazzStepTime = 0;
  private jazzStepIndex = 0;
  private nextCreakTime = 0;
  private nextNoirPluckTime = 0;

  public unlock(): void {
    this.unlocked = true;
    const ctx = this.ensureGraph();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (this.currentAmbience !== 'silent' && !this.muted) {
      this.applyAmbienceTargets();
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    const ctx = this.ctx;
    if (ctx && this.masterGain) {
      const now = ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 1, now, 0.06);
    }
    if (!muted && this.unlocked && this.currentAmbience !== 'silent') {
      this.ensureGraph();
      this.applyAmbienceTargets();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setAmbience(mode: AmbienceMode): void {
    if (this.currentAmbience === mode) return;
    this.currentAmbience = mode;
    if (this.unlocked && !this.muted) {
      this.ensureGraph();
      this.applyAmbienceTargets();
    } else if (this.ctx) {
      this.applyAmbienceTargets();
    }
  }

  private ensureGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-14, ctx.currentTime);
      compressor.knee.setValueAtTime(16, ctx.currentTime);
      compressor.ratio.setValueAtTime(4, ctx.currentTime);
      compressor.attack.setValueAtTime(0.005, ctx.currentTime);
      compressor.release.setValueAtTime(0.2, ctx.currentTime);

      const master = ctx.createGain();
      master.gain.setValueAtTime(this.muted ? 0 : 1, ctx.currentTime);

      const sfx = ctx.createGain();
      sfx.gain.setValueAtTime(0.95, ctx.currentTime);

      // Warm damped parlor impulse response (~1.35s)
      const reverb = ctx.createConvolver();
      reverb.buffer = this.createParlorImpulse(ctx, 1.35, 2.8);
      const reverbReturn = ctx.createGain();
      reverbReturn.gain.setValueAtTime(0.32, ctx.currentTime);

      sfx.connect(compressor);
      sfx.connect(reverb);
      reverb.connect(reverbReturn);
      reverbReturn.connect(compressor);

      compressor.connect(master);
      master.connect(ctx.destination);

      this.masterGain = master;
      this.sfxBus = sfx;
      this.reverbNode = reverb;
      this.reverbReturn = reverbReturn;
      this.noiseBuffer = this.createLoopNoiseBuffer(ctx, 4.0);
    }

    if (this.ctx.state === 'suspended' && this.unlocked && !this.muted) {
      this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  private getSfxContext(): { ctx: AudioContext; bus: GainNode; reverb: ConvolverNode } | null {
    if (this.muted) return null;
    this.unlocked = true;
    const ctx = this.ensureGraph();
    if (!ctx || !this.sfxBus || !this.reverbNode) return null;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return { ctx, bus: this.sfxBus, reverb: this.reverbNode };
  }

  private createParlorImpulse(ctx: AudioContext, duration: number, decay: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * duration);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = Math.pow(1 - t, decay);
        const raw = (Math.random() * 2 - 1) * env;
        // Soft lowpass damping to emulate wood & velvet walls
        lp = lp * 0.72 + raw * 0.28;
        data[i] = lp;
      }
    }
    return impulse;
  }

  private createLoopNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Warm pink/brown-leaning noise for room air & wind
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.02) * 0.75;
    }
    return buffer;
  }

  // ==================== AMBIENT BEDS & CROSSFADING ====================

  private applyAmbienceTargets(): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;

    if (this.currentAmbience !== 'silent') {
      this.ensureChannel(this.currentAmbience);
      this.ensureScheduler();
    }

    const now = ctx.currentTime;
    const targets: Record<Exclude<AmbienceMode, 'silent'>, number> = {
      noir: this.currentAmbience === 'noir' ? 0.24 : 0,
      day: this.currentAmbience === 'day' ? 0.42 : 0,
      night: this.currentAmbience === 'night' ? 0.46 : 0,
    };

    (['noir', 'day', 'night'] as const).forEach((key) => {
      const ch = this.channels[key];
      if (!ch) return;
      ch.gain.gain.cancelScheduledValues(now);
      // Smooth ~1.35s crossfade matching AtmosphereSky visual transition
      ch.gain.gain.setTargetAtTime(targets[key], now, 0.42);
    });
  }

  private ensureChannel(mode: Exclude<AmbienceMode, 'silent'>): AmbientChannelNodes | null {
    if (this.channels[mode]) return this.channels[mode]!;
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || !this.noiseBuffer) return null;

    const channelGain = ctx.createGain();
    channelGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    channelGain.connect(this.masterGain);

    const stopCallbacks: Array<() => void> = [];

    if (mode === 'day') {
      // Distant smoky lounge room air + warm vinyl hum
      const airSrc = ctx.createBufferSource();
      airSrc.buffer = this.noiseBuffer;
      airSrc.loop = true;

      const airFilter = ctx.createBiquadFilter();
      airFilter.type = 'bandpass';
      airFilter.frequency.setValueAtTime(340, ctx.currentTime);
      airFilter.Q.setValueAtTime(0.8, ctx.currentTime);

      const airGain = ctx.createGain();
      airGain.gain.setValueAtTime(0.09, ctx.currentTime);

      airSrc.connect(airFilter);
      airFilter.connect(airGain);
      airGain.connect(channelGain);
      airSrc.start();
      stopCallbacks.push(() => {
        try {
          airSrc.stop();
        } catch {
          // ignore
        }
      });

      this.nextJazzStepTime = ctx.currentTime + 0.15;
    } else if (mode === 'night') {
      // Low eerie sub-bass tension pad + cold alley wind + creaking timber
      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.setValueAtTime(145, ctx.currentTime);
      droneFilter.connect(channelGain);

      const droneOsc1 = ctx.createOscillator();
      droneOsc1.type = 'sawtooth';
      droneOsc1.frequency.setValueAtTime(55, ctx.currentTime); // A1

      const droneOsc2 = ctx.createOscillator();
      droneOsc2.type = 'triangle';
      droneOsc2.frequency.setValueAtTime(82.41, ctx.currentTime); // E2 fifth

      const droneOsc3 = ctx.createOscillator();
      droneOsc3.type = 'sine';
      droneOsc3.frequency.setValueAtTime(55.35, ctx.currentTime); // Slow beat

      const droneGain = ctx.createGain();
      droneGain.gain.setValueAtTime(0.085, ctx.currentTime);

      droneOsc1.connect(droneGain);
      droneOsc2.connect(droneGain);
      droneOsc3.connect(droneGain);
      droneGain.connect(droneFilter);

      droneOsc1.start();
      droneOsc2.start();
      droneOsc3.start();

      // Cold wind draft with slow LFO filter sweep
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = this.noiseBuffer;
      windSrc.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.setValueAtTime(240, ctx.currentTime);
      windFilter.Q.setValueAtTime(2.6, ctx.currentTime);

      const windLfo = ctx.createOscillator();
      windLfo.type = 'sine';
      windLfo.frequency.setValueAtTime(0.11, ctx.currentTime);
      const windLfoGain = ctx.createGain();
      windLfoGain.gain.setValueAtTime(135, ctx.currentTime);
      windLfo.connect(windLfoGain);
      windLfoGain.connect(windFilter.frequency);

      const windGain = ctx.createGain();
      windGain.gain.setValueAtTime(0.18, ctx.currentTime);

      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(channelGain);

      windSrc.start();
      windLfo.start();

      stopCallbacks.push(() => {
        try {
          droneOsc1.stop();
          droneOsc2.stop();
          droneOsc3.stop();
          windSrc.stop();
          windLfo.stop();
        } catch {
          // ignore
        }
      });

      this.nextCreakTime = ctx.currentTime + 1.1;
    } else if (mode === 'noir') {
      // Quiet smoky speakeasy parlor hum
      const airSrc = ctx.createBufferSource();
      airSrc.buffer = this.noiseBuffer;
      airSrc.loop = true;

      const airFilter = ctx.createBiquadFilter();
      airFilter.type = 'lowpass';
      airFilter.frequency.setValueAtTime(280, ctx.currentTime);

      const airGain = ctx.createGain();
      airGain.gain.setValueAtTime(0.11, ctx.currentTime);

      airSrc.connect(airFilter);
      airFilter.connect(airGain);
      airGain.connect(channelGain);
      airSrc.start();
      stopCallbacks.push(() => {
        try {
          airSrc.stop();
        } catch {
          // ignore
        }
      });

      this.nextNoirPluckTime = ctx.currentTime + 0.8;
    }

    const node: AmbientChannelNodes = {
      gain: channelGain,
      cleanup: () => {
        stopCallbacks.forEach((fn) => fn());
        channelGain.disconnect();
      },
    };
    this.channels[mode] = node;
    return node;
  }

  private ensureScheduler(): void {
    if (this.schedulerTimer) return;
    this.schedulerTimer = setInterval(() => {
      this.tickAmbientScheduler();
    }, 450);
  }

  private tickAmbientScheduler(): void {
    const ctx = this.ctx;
    if (!ctx || this.muted || !this.unlocked || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const lookahead = now + 0.9;

    // 1) DAY: Distant smoky jazz piano progression (Dm9 -> Gm7 -> Bbmaj7 -> A7b9)
    if (this.currentAmbience === 'day' && this.channels.day) {
      const chords: Array<{ bass: number; keys: number[] }> = [
        { bass: 73.42, keys: [293.66, 349.23, 440.0, 523.25, 659.25] }, // Dm9
        { bass: 98.0, keys: [349.23, 392.0, 466.16, 587.33] }, // Gm7
        { bass: 58.27, keys: [293.66, 349.23, 440.0, 466.16] }, // Bbmaj7
        { bass: 55.0, keys: [277.18, 329.63, 392.0, 466.16] }, // A7b9
      ];
      const melodyPool = [587.33, 659.25, 698.46, 523.25, 440.0, 554.37, 466.16];

      if (this.nextJazzStepTime < now - 0.5) {
        this.nextJazzStepTime = now + 0.1;
      }

      while (this.nextJazzStepTime < lookahead) {
        const barStep = this.jazzStepIndex % 8;
        const chordIdx = Math.floor(this.jazzStepIndex / 8) % chords.length;
        const chord = chords[chordIdx];

        if (barStep === 0) {
          this.triggerDistantBass(this.nextJazzStepTime, chord.bass, 2.2, this.channels.day.gain);
          // Rolled distant jazz piano voicing
          chord.keys.forEach((freq, idx) => {
            this.triggerDistantPianoNote(
              this.nextJazzStepTime + idx * 0.055,
              freq,
              2.3,
              0.042,
              this.channels.day!.gain
            );
          });
        } else if (barStep === 3 || barStep === 6) {
          // Sparse smoky right-hand jazz motif
          if (Math.random() < 0.72) {
            const note = melodyPool[(this.jazzStepIndex + chordIdx) % melodyPool.length];
            this.triggerDistantPianoNote(
              this.nextJazzStepTime,
              note,
              1.4,
              0.032,
              this.channels.day.gain
            );
          }
        } else if (barStep === 4) {
          // Soft walking bass fifth
          this.triggerDistantBass(
            this.nextJazzStepTime,
            chord.bass * 1.498,
            1.3,
            this.channels.day.gain
          );
        }

        this.jazzStepIndex += 1;
        this.nextJazzStepTime += 0.78; // Relaxed late-night ballad tempo (~77 BPM)
      }
    }

    // 2) NIGHT: Low creaking wood floorboards & distant hollow knock
    if (this.currentAmbience === 'night' && this.channels.night) {
      if (this.nextCreakTime < now - 0.5) {
        this.nextCreakTime = now + 0.8;
      }
      while (this.nextCreakTime < lookahead) {
        this.triggerWoodCreak(this.nextCreakTime, this.channels.night.gain);
        this.nextCreakTime += 3.2 + Math.random() * 4.4;
      }
    }

    // 3) NOIR LOBBY: Sparse upright bass & velvet chord whisper
    if (this.currentAmbience === 'noir' && this.channels.noir) {
      if (this.nextNoirPluckTime < now - 0.5) {
        this.nextNoirPluckTime = now + 0.4;
      }
      while (this.nextNoirPluckTime < lookahead) {
        const notes = [73.42, 87.31, 82.41, 65.41];
        const pick = notes[Math.floor(Math.random() * notes.length)];
        this.triggerDistantBass(this.nextNoirPluckTime, pick, 2.6, this.channels.noir.gain);
        this.nextNoirPluckTime += 4.2 + Math.random() * 2.5;
      }
    }
  }

  private triggerDistantPianoNote(
    when: number,
    freq: number,
    duration: number,
    volume: number,
    dest: AudioNode
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(980, when); // Muffled "across the parlor" warmth
    filter.frequency.exponentialRampToValueAtTime(420, when + duration);

    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, when);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2.002, when); // Warm piano shimmer

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(volume, when + 0.025);
    env.gain.exponentialRampToValueAtTime(volume * 0.35, when + 0.35);
    env.gain.exponentialRampToValueAtTime(0.0001, when + duration);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(env);
    env.connect(dest);
    if (this.reverbNode) {
      env.connect(this.reverbNode);
    }

    osc1.start(when);
    osc2.start(when);
    osc1.stop(when + duration + 0.05);
    osc2.stop(when + duration + 0.05);
  }

  private triggerDistantBass(
    when: number,
    freq: number,
    duration: number,
    dest: AudioNode
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, when);
    filter.frequency.exponentialRampToValueAtTime(140, when + duration);

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 1.015, when);
    osc.frequency.exponentialRampToValueAtTime(freq, when + 0.09);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(0.085, when + 0.03);
    env.gain.exponentialRampToValueAtTime(0.0001, when + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(dest);

    osc.start(when);
    osc.stop(when + duration + 0.04);
  }

  private triggerWoodCreak(when: number, dest: AudioNode): void {
    const ctx = this.ctx;
    if (!ctx) return;

    // Resonant low-mid bowed timber groan with subtle stick-slip FM wobble
    const duration = 0.85 + Math.random() * 0.75;
    const baseFreq = 78 + Math.random() * 65;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(baseFreq * 2.1, when);
    filter.frequency.linearRampToValueAtTime(baseFreq * 1.4, when + duration);
    filter.Q.setValueAtTime(5.2, when);

    const carrier = ctx.createOscillator();
    carrier.type = 'sawtooth';
    carrier.frequency.setValueAtTime(baseFreq, when);
    carrier.frequency.linearRampToValueAtTime(baseFreq * (0.82 + Math.random() * 0.14), when + duration);

    // Slow stick-slip rate modulation
    const mod = ctx.createOscillator();
    mod.type = 'sine';
    mod.frequency.setValueAtTime(9 + Math.random() * 14, when);
    mod.frequency.linearRampToValueAtTime(4, when + duration);
    const modGain = ctx.createGain();
    modGain.gain.setValueAtTime(14, when);
    mod.connect(modGain);
    modGain.connect(carrier.frequency);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(0.045, when + duration * 0.25);
    env.gain.linearRampToValueAtTime(0.018, when + duration * 0.6);
    env.gain.exponentialRampToValueAtTime(0.0001, when + duration);

    carrier.connect(filter);
    filter.connect(env);
    env.connect(dest);
    if (this.reverbNode) {
      env.connect(this.reverbNode);
    }

    carrier.start(when);
    mod.start(when);
    carrier.stop(when + duration + 0.05);
    mod.stop(when + duration + 0.05);
  }

  // ==================== HAPTICS & FOLEY PRIMITIVES ====================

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
    endFreq?: number,
    cutoff = 3600,
    reverbSend = 0.3
  ): void {
    const g = this.getSfxContext();
    if (!g) return;
    const { ctx, bus, reverb } = g;
    const now = ctx.currentTime + delay;

    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(bus);

    if (reverbSend > 0) {
      const send = ctx.createGain();
      send.gain.setValueAtTime(reverbSend, now);
      gain.connect(send);
      send.connect(reverb);
    }

    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  private noiseBurst(
    duration: number,
    filterFreq: number,
    volume = 0.05,
    delay = 0,
    q = 1.6,
    filterType: BiquadFilterType = 'bandpass',
    reverbSend = 0.2
  ): void {
    const g = this.getSfxContext();
    if (!g) return;
    const { ctx, bus, reverb } = g;
    const now = ctx.currentTime + delay;

    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / sampleCount, 1.3);
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(q, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(bus);

    if (reverbSend > 0) {
      const send = ctx.createGain();
      send.gain.setValueAtTime(reverbSend, now);
      gain.connect(send);
      send.connect(reverb);
    }

    source.start(now);
  }

  // ==================== MAFIA POKER SOUND DESIGN (SFX) ====================

  public playFlip(): void {
    // Crisp linen playing-card riffle + felt snap
    this.noiseBurst(0.065, 2900, 0.065, 0, 1.8, 'bandpass', 0.12);
    this.noiseBurst(0.08, 1350, 0.05, 0.035, 1.2, 'bandpass', 0.15);
    this.tone(195, 0.09, 'triangle', 0.055, 0.025, 310, 1400, 0.18);
    this.haptic(14);
  }

  public playTap(): void {
    // Solid mahogany wood tap + muted clay chip touch
    this.tone(145, 0.075, 'triangle', 0.075, 0, 72, 900, 0.15);
    this.noiseBurst(0.032, 1650, 0.035, 0, 2.2, 'bandpass', 0.1);
    this.haptic(10);
  }

  public playChipPlace(): void {
    // Crisp clay poker chip stack clink onto felt
    this.tone(2420, 0.055, 'sine', 0.04, 0, 2280, 5000, 0.25);
    this.tone(3860, 0.045, 'triangle', 0.028, 0.012, 3550, 6000, 0.22);
    this.tone(130, 0.07, 'triangle', 0.065, 0, 75, 700, 0.15);
    this.noiseBurst(0.035, 2100, 0.03, 0, 2.5, 'bandpass', 0.1);
    this.haptic(16);
  }

  public playNightChime(): void {
    // Ominous grandfather clock strike + dark cello fifth
    this.tone(146.83, 1.45, 'triangle', 0.085, 0, 145.5, 950, 0.55); // D3 strike
    this.tone(220.0, 1.1, 'sine', 0.055, 0.02, 218, 1200, 0.5); // A3 overtone
    this.tone(73.42, 1.8, 'sawtooth', 0.05, 0.12, 72.5, 320, 0.6); // D2 sub swell
    this.noiseBurst(0.09, 950, 0.04, 0, 2.0, 'bandpass', 0.35);
    this.haptic([22, 45, 22]);
  }

  public playDawnBell(): void {
    // Morning Gazette paper snap + warm distant brass/piano chord
    this.noiseBurst(0.14, 1950, 0.045, 0, 1.3, 'bandpass', 0.2);
    this.tone(293.66, 0.75, 'triangle', 0.055, 0.06, undefined, 1400, 0.45); // D4
    this.tone(369.99, 0.8, 'sine', 0.048, 0.14, undefined, 1600, 0.45); // F#4
    this.tone(440.0, 0.95, 'triangle', 0.055, 0.22, undefined, 1800, 0.5); // A4
    this.haptic(24);
  }

  public playHeartbeat(): void {
    // Deep cinematic sub-thump lub-dub for final 5 seconds
    this.tone(62, 0.13, 'sine', 0.13, 0, 38, 220, 0.22);
    this.tone(52, 0.16, 'sine', 0.095, 0.17, 34, 190, 0.25);
    this.noiseBurst(0.045, 180, 0.03, 0, 1.1, 'lowpass', 0.12);
    this.haptic([18, 50, 14]);
  }

  public playShield(): void {
    // Warm protective resonance (Doctor / Bodyguard ward)
    this.tone(329.63, 0.36, 'sine', 0.06, 0, 440, 1800, 0.45);
    this.tone(493.88, 0.45, 'triangle', 0.055, 0.08, 659.25, 2200, 0.5);
    this.tone(220, 0.32, 'sine', 0.05, 0.02, undefined, 800, 0.35);
  }

  public playLens(): void {
    // Mysterious noir vibraphone inspection cluster
    this.tone(493.88, 0.32, 'sine', 0.055, 0, undefined, 2400, 0.5);
    this.tone(622.25, 0.38, 'sine', 0.05, 0.09, undefined, 2600, 0.55);
    this.tone(739.99, 0.48, 'triangle', 0.045, 0.18, undefined, 2800, 0.55);
  }

  public playStop(): void {
    // Escort velvet door-latch / lock-bolt click
    this.noiseBurst(0.04, 2400, 0.05, 0, 3.0, 'bandpass', 0.2);
    this.tone(210, 0.09, 'triangle', 0.06, 0.04, 120, 1100, 0.25);
    this.tone(160, 0.11, 'sine', 0.06, 0.1, 95, 800, 0.25);
  }

  public playGavel(): void {
    // Heavy courtroom mahogany gavel double-strike
    this.tone(148, 0.13, 'triangle', 0.095, 0, 68, 850, 0.35);
    this.noiseBurst(0.05, 1150, 0.065, 0, 1.5, 'bandpass', 0.3);
    this.tone(132, 0.16, 'triangle', 0.105, 0.18, 60, 780, 0.42);
    this.noiseBurst(0.06, 980, 0.075, 0.18, 1.5, 'bandpass', 0.38);
    this.haptic([35, 45, 35]);
  }

  public playElimination(): void {
    // Muffled syndicate hit + grim minor brass drop
    this.tone(86, 0.24, 'sine', 0.14, 0, 36, 260, 0.4);
    this.noiseBurst(0.18, 720, 0.095, 0, 0.9, 'lowpass', 0.5);
    this.tone(196.0, 0.85, 'sawtooth', 0.045, 0.06, 130.81, 520, 0.6);
    this.tone(146.83, 0.95, 'triangle', 0.06, 0.1, 110.0, 460, 0.65);
    this.haptic([60, 40, 80]);
  }

  public playArrow(): void {
    // Crisp revolver hammer click + suppressed shot + casing ping
    this.noiseBurst(0.03, 3400, 0.05, 0, 2.4, 'bandpass', 0.15);
    this.tone(110, 0.14, 'sine', 0.11, 0.04, 42, 400, 0.35);
    this.noiseBurst(0.12, 1600, 0.08, 0.04, 1.1, 'bandpass', 0.45);
    this.tone(2950, 0.16, 'sine', 0.025, 0.22, 2850, 5000, 0.35);
    this.haptic(32);
  }

  public playMayorReveal(): void {
    // Authoritative brass chord + gold badge clink
    this.tone(293.66, 0.35, 'triangle', 0.06, 0, undefined, 1600, 0.45);
    this.tone(440.0, 0.42, 'triangle', 0.06, 0.07, undefined, 1900, 0.45);
    this.tone(587.33, 0.55, 'sine', 0.065, 0.14, undefined, 2200, 0.5);
    this.haptic([20, 30, 35]);
  }

  public playWin(): void {
    // Smoky speakeasy brass & piano Dm -> Dmaj9 resolution
    this.tone(293.66, 0.35, 'triangle', 0.065, 0, undefined, 1600, 0.5);
    this.tone(369.99, 0.35, 'triangle', 0.065, 0.11, undefined, 1800, 0.5);
    this.tone(440.0, 0.48, 'triangle', 0.07, 0.22, undefined, 2000, 0.55);
    this.tone(659.25, 0.72, 'sine', 0.075, 0.34, undefined, 2200, 0.6);
    this.haptic([25, 35, 55]);
  }
}

export const soundEngine = new SoundEngine();
