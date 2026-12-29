/**
 * Zero-dependency Web Audio API sound effects generator.
 * Strictly respects the user's Sound Effects toggle and Master Volume setting.
 */
class SoundFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.volume = 0.8;
  }

  configure({ sfx, volume }) {
    if (typeof sfx === "boolean") this.enabled = sfx;
    if (typeof volume === "number") this.volume = Math.max(0, Math.min(1, volume / 100));
  }

  _ensureContext() {
    if (!this.enabled || this.volume <= 0) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _tone(freq, endFreq, duration, type = "sine", gainLevel = 0.25, delay = 0) {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    const peak = Math.max(0.001, gainLevel * this.volume);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this._tone(620, 420, 0.055, "triangle", 0.14);
  }

  playPickup() {
    this._tone(260, 420, 0.09, "sine", 0.2);
  }

  playDrop() {
    this._tone(190, 95, 0.11, "triangle", 0.28);
  }

  playBalance() {
    this._tone(523.25, 523.25, 0.16, "sine", 0.18, 0);
    this._tone(659.25, 659.25, 0.24, "sine", 0.18, 0.08);
  }

  playVictory() {
    this._tone(523.25, 523.25, 0.18, "triangle", 0.2, 0);
    this._tone(659.25, 659.25, 0.18, "triangle", 0.2, 0.1);
    this._tone(783.99, 783.99, 0.22, "triangle", 0.2, 0.2);
    this._tone(1046.5, 1046.5, 0.42, "sine", 0.22, 0.31);
  }

  playGameOver() {
    this._tone(340, 260, 0.24, "sawtooth", 0.12, 0);
    this._tone(250, 155, 0.42, "triangle", 0.18, 0.2);
  }
}

window.soundFX = new SoundFX();
