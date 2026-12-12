import type { Racer } from './racer';
import { hash01 } from '../core/rng';

export type PartKind = 'puff' | 'flame' | 'spark' | 'star' | 'bubble' | 'confetti' | 'heart' | 'flake' | 'note' | 'bill';
export interface Part { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; kind: PartKind; grav: number; rot: number }
export interface Popup { text: string; x: number; y: number; t: number; color: string; size: number }

const CONFETTI = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93', '#ff70a6'];

export class FX {
  parts: Part[] = [];
  popups: Popup[] = [];
  private n = 0;

  spawn(p: Partial<Part> & { x: number; y: number }) {
    if (this.parts.length > 700) this.parts.shift();
    this.parts.push({ vx: 0, vy: 0, life: 1, max: 1, size: 6, color: '#fff', kind: 'puff', grav: 0, rot: 0, ...p });
  }

  popup(text: string, x: number, y: number, color = '#fff', size = 34) {
    this.popups.push({ text, x, y, t: 0, color, size });
  }

  burst(x: number, y: number, n: number, kind: PartKind, colors: string[], speed = 380) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = speed * (0.3 + Math.random() * 0.7);
      const life = 0.6 + Math.random() * 0.6;
      this.spawn({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 150, life, max: life, size: 4 + Math.random() * 6, color: colors[i % colors.length], kind, grav: 700, rot: Math.random() * 6 });
    }
  }
  confetti(x: number, y: number) { this.burst(x, y, 40, 'confetti', CONFETTI, 520); }

  update(dt: number) {
    for (const p of this.parts) {
      p.life -= dt;
      p.vy += p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.rot += dt * 4;
      if (p.kind === 'puff') { p.size += dt * 18; p.vx *= 0.97; }
      if (p.kind === 'flake' || p.kind === 'note' || p.kind === 'heart') { p.rot -= dt * 4; p.vx += Math.sin(p.life * 6) * 4; }
      if (p.kind === 'bubble') p.vx += Math.sin(p.life * 8) * 6;
    }
    this.parts = this.parts.filter((p) => p.life > 0);
    for (const q of this.popups) { q.t += dt; q.y -= dt * 60; }
    this.popups = this.popups.filter((q) => q.t < 1.6);
  }

  private nitroAcc = new WeakMap<Racer, number>();
  /** Flames blasting out of the back while a speed boost is burning. */
  private nitro(rc: Racer, dt: number) {
    const b = rc.body, a = b.rawAngle, c = Math.cos(a), s = Math.sin(a);
    let acc = (this.nitroAcc.get(rc) ?? 0) + (rc.isPlayer ? 130 : 45) * dt;
    while (acc >= 1) {
      acc -= 1;
      const h = Math.random(), j = (Math.random() - 0.5) * 12;
      this.spawn({
        x: b.axleX - 60 * c + (14 + j) * s, y: b.axleY - 60 * s - (14 + j) * c,
        vx: b.vx * 0.45 - (220 + h * 260) * c, vy: b.vy * 0.45 - (220 + h * 260) * s + (Math.random() - 0.5) * 120,
        life: 0.4, max: 0.4, size: 7 + h * 8, color: h < 0.3 ? '#fff3b0' : h < 0.6 ? '#ff9e00' : h < 0.85 ? '#ff5400' : '#48cae4', kind: 'flame',
      });
    }
    this.nitroAcc.set(rc, acc);
  }

  /** Per-frame trail emission for a racer according to its equipped effect. */
  emit(rc: Racer, dt: number) {
    const b = rc.body;
    const a = b.rawAngle, c = Math.cos(a), s = Math.sin(a);
    const ex = b.axleX + -52 * c - -12 * s, ey = b.axleY + -52 * s + -12 * c; // exhaust pipe
    const kind = rc.effect.kind;
    const speed = Math.hypot(b.vx, b.vy);
    if (kind === 'rainbow' || kind === 'neon' || kind === 'lightning' || kind === 'galaxy') {
      const last = rc.trail[rc.trail.length - 1];
      if (!last || Math.hypot(last.x - b.cx, last.y - b.cy) > 8) rc.trail.push({ x: b.cx, y: b.cy });
      if (rc.trail.length > 40) rc.trail.shift();
    }
    if (b.boostT > 0) this.nitro(rc, dt);
    let rate = 0;
    switch (kind) {
      case 'smoke': rate = rc.gas ? 22 : 4; break;
      case 'fire': rate = rc.gas ? 70 : 12; break;
      case 'sparkle': rate = speed > 50 ? 30 : 0; break;
      case 'bubbles': rate = speed > 50 ? 16 : 3; break;
      case 'stars': rate = speed > 50 ? 14 : 0; break;
      case 'rainbow': rate = speed > 50 ? 8 : 0; break;
      case 'neon': rate = 0; break;
      case 'hearts': rate = speed > 50 ? 14 : 2; break;
      case 'snow': rate = speed > 50 ? 26 : 4; break;
      case 'music': rate = speed > 50 ? 10 : 2; break;
      case 'bluefire': rate = rc.gas ? 75 : 14; break;
      case 'lightning': rate = speed > 50 ? 22 : 0; break;
      case 'money': rate = speed > 50 ? 13 : 1; break;
      case 'galaxy': rate = speed > 50 ? 26 : 4; break;
    }
    if (!rc.isPlayer) rate *= 0.5;
    rc.emitAcc += rate * dt;
    while (rc.emitAcc >= 1) {
      rc.emitAcc -= 1;
      const h = hash01(this.n++);
      const jx = (h - 0.5) * 6, jy = (hash01(this.n++) - 0.5) * 6;
      switch (kind) {
        case 'smoke': this.spawn({ x: ex + jx, y: ey + jy, vx: -60 - h * 40, vy: -30 - h * 30, life: 0.9, max: 0.9, size: 5, color: rc.gas ? '#7a7a80' : '#b0b0b5', kind: 'puff' }); break;
        case 'fire': this.spawn({ x: ex + jx, y: ey + jy, vx: -140 * c - h * 60, vy: -140 * s - 40 * h, life: 0.45, max: 0.45, size: 7 + h * 5, color: h < 0.33 ? '#ffd166' : h < 0.66 ? '#f77f00' : '#ef476f', kind: 'flame' }); break;
        case 'sparkle': this.spawn({ x: b.cx + jx * 6, y: b.cy + jy * 5, vx: (h - 0.5) * 80, vy: -40 - h * 60, life: 0.7, max: 0.7, size: 3 + h * 3, color: h < 0.5 ? '#fff6c2' : '#ffd60a', kind: 'spark', grav: 120 }); break;
        case 'bubbles': this.spawn({ x: ex + jx, y: ey + jy, vx: -40, vy: -50 - h * 50, life: 1.4, max: 1.4, size: 4 + h * 6, color: '#bdf3ff', kind: 'bubble' }); break;
        case 'stars': this.spawn({ x: b.cx + jx * 4, y: b.cy + jy * 4, vx: -60, vy: -30 - h * 50, life: 0.9, max: 0.9, size: 5 + h * 4, color: h < 0.5 ? '#ffd60a' : '#ffffff', kind: 'star', grav: 80 }); break;
        case 'hearts': this.spawn({ x: ex + jx * 2, y: ey + jy * 2, vx: -40, vy: -50 - h * 50, life: 1.2, max: 1.2, size: 7 + h * 6, color: h < 0.5 ? '#ff477e' : '#ffc2d1', kind: 'heart' }); break;
        case 'snow': this.spawn({ x: b.cx + jx * 8, y: b.cy + jy * 7, vx: (h - 0.5) * 70, vy: -20 - h * 30, life: 1.4, max: 1.4, size: 5 + h * 4, color: '#f1faff', kind: 'flake', grav: 60 }); break;
        case 'music': this.spawn({ x: ex + jx, y: ey + jy, vx: -30, vy: -70 - h * 50, life: 1.3, max: 1.3, size: 10 + h * 5, color: ['#f72585', '#4cc9f0', '#ffd60a', '#80ed99'][Math.floor(h * 4)], kind: 'note' }); break;
        case 'bluefire': this.spawn({ x: ex + jx, y: ey + jy, vx: -150 * c - h * 60, vy: -150 * s - 40 * h, life: 0.5, max: 0.5, size: 8 + h * 6, color: h < 0.33 ? '#caf0f8' : h < 0.66 ? '#4895ef' : '#7209b7', kind: 'flame' }); break;
        case 'lightning': this.spawn({ x: b.cx + jx * 7, y: b.cy + jy * 6, vx: (h - 0.5) * 300, vy: (hash01(this.n) - 0.5) * 300, life: 0.25, max: 0.25, size: 4, color: h < 0.5 ? '#ffffff' : '#ffe600', kind: 'spark' }); break;
        case 'money': this.spawn({ x: ex + jx * 2, y: ey + jy * 2, vx: -70, vy: -80 - h * 80, life: 1.5, max: 1.5, size: 16 + h * 5, color: '#52b788', kind: 'bill', grav: 150, rot: h * 6 }); break;
        case 'galaxy': this.spawn({ x: b.cx - 20 + jx * 7, y: b.cy + jy * 6, vx: -30, vy: (h - 0.5) * 50, life: 1.1, max: 1.1, size: 2 + h * 6, color: ['#ffffff', '#ff8fe0', '#9ef6ff', '#c77dff'][Math.floor(h * 4)], kind: h < 0.3 ? 'star' : 'spark' }); break;
        case 'rainbow': this.spawn({ x: b.cx + jx * 4, y: b.cy + jy * 4, vx: -30, vy: -20, life: 0.6, max: 0.6, size: 3, color: CONFETTI[Math.floor(h * 6)], kind: 'spark' }); break;
      }
    }
  }
}
