import type { Racer } from './racer';
import { hash01 } from '../core/rng';

export type PartKind = 'puff' | 'flame' | 'spark' | 'star' | 'bubble' | 'confetti';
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
      if (p.kind === 'bubble') p.vx += Math.sin(p.life * 8) * 6;
    }
    this.parts = this.parts.filter((p) => p.life > 0);
    for (const q of this.popups) { q.t += dt; q.y -= dt * 60; }
    this.popups = this.popups.filter((q) => q.t < 1.6);
  }

  /** Per-frame trail emission for a racer according to its equipped effect. */
  emit(rc: Racer, dt: number) {
    const b = rc.body;
    const a = b.rawAngle, c = Math.cos(a), s = Math.sin(a);
    const ex = b.axleX + -52 * c - -12 * s, ey = b.axleY + -52 * s + -12 * c; // exhaust pipe
    const kind = rc.effect.kind;
    const speed = Math.hypot(b.vx, b.vy);
    if (kind === 'rainbow' || kind === 'neon') {
      const last = rc.trail[rc.trail.length - 1];
      if (!last || Math.hypot(last.x - b.cx, last.y - b.cy) > 8) rc.trail.push({ x: b.cx, y: b.cy });
      if (rc.trail.length > 40) rc.trail.shift();
    }
    let rate = 0;
    switch (kind) {
      case 'smoke': rate = rc.gas ? 22 : 4; break;
      case 'fire': rate = rc.gas ? 70 : 12; break;
      case 'sparkle': rate = speed > 50 ? 30 : 0; break;
      case 'bubbles': rate = speed > 50 ? 16 : 3; break;
      case 'stars': rate = speed > 50 ? 14 : 0; break;
      case 'rainbow': rate = speed > 50 ? 8 : 0; break;
      case 'neon': rate = 0; break;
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
        case 'rainbow': this.spawn({ x: b.cx + jx * 4, y: b.cy + jy * 4, vx: -30, vy: -20, life: 0.6, max: 0.6, size: 3, color: CONFETTI[Math.floor(h * 6)], kind: 'spark' }); break;
      }
    }
  }
}
