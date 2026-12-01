// VOID HARVEST — synthesised sound. One job: every blip, boom and chime
// is built here with WebAudio oscillators and filtered noise, so the game
// ships no audio files and makes no network request. The context is only
// created on a real user gesture; until then every call is a silent no-op.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  // Call from a user gesture (key down / click). Safe to call any time.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.32;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.32;
    return this.muted;
  }

  _tone(freq, endFreq, seconds, type, gain, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), t0 + seconds);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  _noise(seconds, gain, filterFreq, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t0);
  }

  shoot() {
    this._tone(880, 320, 0.09, 'square', 0.10);
  }

  enemyShoot() {
    this._tone(220, 140, 0.16, 'sawtooth', 0.06);
  }

  kill() {
    this._noise(0.22, 0.22, 1400);
    this._tone(320, 60, 0.18, 'triangle', 0.16);
  }

  bigBoom() {
    this._noise(0.7, 0.4, 900);
    this._tone(160, 30, 0.6, 'sine', 0.3);
  }

  pickup(comboStep) {
    const base = 620 + Math.min(comboStep, 24) * 22;
    this._tone(base, base * 1.5, 0.09, 'sine', 0.14);
    this._tone(base * 1.5, base * 2, 0.1, 'sine', 0.1, 0.05);
  }

  graze() {
    this._tone(1500, 1900, 0.05, 'sine', 0.07);
  }

  hurt() {
    this._noise(0.4, 0.3, 700);
    this._tone(220, 50, 0.35, 'sawtooth', 0.2);
  }

  powerup() {
    [523, 659, 784, 1047].forEach((f, i) => this._tone(f, f, 0.12, 'triangle', 0.12, i * 0.07));
  }

  waveHorn() {
    this._tone(196, 196, 0.28, 'triangle', 0.16);
    this._tone(294, 294, 0.34, 'triangle', 0.14, 0.12);
  }

  gameOver() {
    [392, 311, 233, 175].forEach((f, i) => this._tone(f, f * 0.94, 0.32, 'triangle', 0.16, i * 0.22));
  }

  click() {
    this._tone(700, 900, 0.06, 'sine', 0.1);
  }
}
