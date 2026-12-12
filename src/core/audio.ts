import type { Sfx } from '../game/session';

/** Tiny synthesized sound effects: no audio files needed. */
export class Audio implements Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private engOsc: OscillatorNode | null = null;
  private engGain: GainNode | null = null;
  enabled = true;

  /** Browsers (especially iPad Safari) only allow audio after a touch. */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') void this.ctx.resume(); return; }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.enabled ? 0.5 : 0;
    this.master.connect(this.ctx.destination);
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 500;
    const g = this.ctx.createGain();
    g.gain.value = 0;
    osc.connect(filt).connect(g).connect(this.master);
    osc.start();
    this.engOsc = osc;
    this.engGain = g;
  }

  setEnabled(on: boolean) {
    this.enabled = on;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(on ? 0.5 : 0, this.ctx.currentTime, 0.02);
  }

  private tone(freq: number, dur: number, type: OscillatorType = 'square', vol = 0.15, delay = 0, slide?: number) {
    const c = this.ctx;
    if (!c || !this.master) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  coin() { this.tone(988, 0.07, 'square', 0.08); this.tone(1319, 0.14, 'square', 0.08, 0.06); }
  flip(n: number) { [523, 659, 784, 1047, 1319].slice(0, 2 + n).forEach((f, i) => this.tone(f, 0.14, 'triangle', 0.18, i * 0.07)); }
  boost() { this.tone(180, 0.45, 'sawtooth', 0.11, 0, 900); this.tone(90, 0.5, 'square', 0.06, 0, 260); }
  perfect() { [1047, 1568].forEach((f, i) => this.tone(f, 0.12, 'triangle', 0.16, i * 0.06)); }
  power() { [392, 587, 880, 1175].forEach((f, i) => this.tone(f, 0.1, 'square', 0.08, i * 0.05)); }
  chomp() { this.tone(120, 0.35, 'sawtooth', 0.25, 0, 40); this.crash(); }
  beep() { this.tone(440, 0.18, 'square', 0.12); }
  go() { this.tone(880, 0.35, 'square', 0.12); }
  click() { this.tone(660, 0.05, 'triangle', 0.12); }
  finish() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.2, 'triangle', 0.18, i * 0.1)); }
  buy() { [784, 1047, 1568].forEach((f, i) => this.tone(f, 0.12, 'square', 0.08, i * 0.06)); }
  crash() {
    const c = this.ctx;
    if (!c || !this.master) return;
    const len = 0.5;
    const buf = c.createBuffer(1, Math.floor(c.sampleRate * len), c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
    const src = c.createBufferSource();
    src.buffer = buf;
    const g = c.createGain();
    g.gain.value = 0.4;
    src.connect(g).connect(this.master);
    src.start();
    this.tone(160, 0.4, 'sawtooth', 0.15, 0, 50);
  }
  engine(gas: boolean, speed: number, air: boolean) {
    if (!this.ctx || !this.engOsc || !this.engGain) return;
    const t = this.ctx.currentTime;
    const f = 45 + Math.min(speed, 1200) * 0.09 + (gas && air ? 40 : 0);
    this.engOsc.frequency.setTargetAtTime(f, t, 0.08);
    this.engGain.gain.setTargetAtTime(gas ? 0.09 : 0.03, t, 0.1);
  }
  silenceEngine() {
    if (this.ctx && this.engGain) this.engGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
  }
}
