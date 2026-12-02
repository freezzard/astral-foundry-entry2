// Astral Foundry — forge audio: every sound is synthesized live with WebAudio.
// No audio files ship with the game; the furnace hums, shots crack and the titan
// roars are all oscillators, noise buffers and envelopes built at runtime.
export class FoundryAudio {
  constructor() {
    this.context = null;
    this.masterGain = null;
    this.muted = false;
    this.humNodes = null;
    this.lastShotAt = 0;
  }

  ensureContext() {
    const already = this.context !== null;
    if (already) {
      return this.context;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    const missing = typeof AudioCtor === 'undefined';
    if (missing) {
      const emptyContext = null;
      return emptyContext;
    }
    const created = new AudioCtor();
    this.context = created;
    const gain = created.createGain();
    gain.gain.value = 0.42;
    gain.connect(created.destination);
    this.masterGain = gain;
    this.startFurnaceHum(created, gain);
    return created;
  }

  startFurnaceHum(audioCtx, masterGain) {
    const humOsc = audioCtx.createOscillator();
    humOsc.type = 'sawtooth';
    humOsc.frequency.value = 55;
    const humFilter = audioCtx.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.value = 220;
    const humGain = audioCtx.createGain();
    humGain.gain.value = 0.035;
    humOsc.connect(humFilter);
    humFilter.connect(humGain);
    humGain.connect(masterGain);
    humOsc.start();
    const shimmerOsc = audioCtx.createOscillator();
    shimmerOsc.type = 'sine';
    shimmerOsc.frequency.value = 110.5;
    const shimmerGain = audioCtx.createGain();
    shimmerGain.gain.value = 0.018;
    shimmerOsc.connect(shimmerGain);
    shimmerGain.connect(masterGain);
    shimmerOsc.start();
    this.humNodes = { humOsc, shimmerOsc };
  }

  unlockOnGesture() {
    const ctx = this.ensureContext();
    const silent = ctx === null;
    if (silent) {
      return;
    }
    const suspended = ctx.state === 'suspended';
    if (suspended) {
      ctx.resume();
    }
  }

  toneAt(freqStart, freqEnd, durationMs, waveType, volume) {
    const ctx = this.ensureContext();
    const silent = ctx === null || this.muted;
    if (silent) {
      return;
    }
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = waveType;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + durationMs / 1000);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + durationMs / 1000 + 0.02);
  }

  noiseBurst(durationMs, volume, filterFreq) {
    const ctx = this.ensureContext();
    const silent = ctx === null || this.muted;
    if (silent) {
      return;
    }
    const length = Math.floor(ctx.sampleRate * durationMs / 1000);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      channel[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    source.start();
  }

  playShot() {
    const now = performance.now();
    const throttled = now - this.lastShotAt < 45;
    if (throttled) {
      return;
    }
    this.lastShotAt = now;
    this.toneAt(880, 320, 90, 'square', 0.055);
  }

  playEnemyShot() {
    this.toneAt(340, 150, 140, 'sawtooth', 0.04);
  }

  playExplosion(big) {
    const sized = big ? 420 : 220;
    const loud = big ? 0.32 : 0.18;
    this.noiseBurst(sized, loud, big ? 900 : 1600);
    this.toneAt(big ? 160 : 220, 38, sized, 'sine', loud);
  }

  playHit() {
    this.toneAt(200, 70, 160, 'triangle', 0.16);
    this.noiseBurst(120, 0.12, 2400);
  }

  playPowerup() {
    this.toneAt(523, 523, 90, 'sine', 0.12);
    const delayed = () => this.toneAt(784, 1046, 160, 'sine', 0.12);
    window.setTimeout(delayed, 95);
  }

  playWaveClear() {
    const notes = [392, 523, 659, 784];
    notes.forEach((note, index) => {
      const delayed = () => this.toneAt(note, note, 170, 'triangle', 0.11);
      window.setTimeout(delayed, index * 110);
    });
  }

  playBossRoar() {
    this.toneAt(90, 45, 620, 'sawtooth', 0.22);
    this.noiseBurst(520, 0.2, 500);
  }

  playGameOver() {
    const notes = [330, 262, 196, 131];
    notes.forEach((note, index) => {
      const delayed = () => this.toneAt(note, note * 0.94, 320, 'triangle', 0.13);
      window.setTimeout(delayed, index * 260);
    });
  }

  playComboMilestone(comboCount) {
    const pitched = 500 + comboCount * 18;
    this.toneAt(pitched, pitched * 1.5, 130, 'sine', 0.09);
  }

  toggleMute() {
    this.muted = this.muted === false;
    return this.muted;
  }
}
