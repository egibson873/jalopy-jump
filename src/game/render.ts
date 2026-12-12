import type { Session } from './session';
import type { Racer } from './racer';
import type { Piece, Track } from './track';
import { THEMES, Theme } from './themes';
import { drawCar } from './carArt';
import { drawBackdrop, drawLaneDashes, drawLava, drawMonster, drawProps, drawWindows } from './scenery';
import { hash01 } from '../core/rng';

const RAINBOW = ['#ff595e', '#ff924c', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93'];

export class Renderer {
  ctx: CanvasRenderingContext2D;
  w = 0;
  h = 0;
  dpr = 1;
  private time = 0;

  constructor(public canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.canvas.style.width = this.w + 'px';
    this.canvas.style.height = this.h + 'px';
  }

  render(s: Session, dt: number) {
    this.time += dt;
    const { ctx, w, h, dpr } = this;
    const th = THEMES[s.track.theme];
    const cam = s.cam;
    // Show about cam.view world units vertically; on very wide screens keep enough look-ahead.
    const scale = Math.min(h / cam.view, w / (cam.view * 1.25));

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.drawBackground(th, cam.x, w, h);

    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * (w / 2 - cam.x * scale), dpr * (h / 2 - cam.y * scale));
    const x0 = cam.x - w / 2 / scale, x1 = cam.x + w / 2 / scale;
    const y0 = cam.y - h / 2 / scale, y1 = cam.y + h / 2 / scale;

    if (s.track.theme === 'lava') drawLava(ctx, s.track, x0, x1, y1, this.time);
    this.drawTrack(s.track, th, x0, x1, y1);
    drawProps(ctx, s.track, th, x0, x1, this.time);
    this.drawSigns(s.track, x0, x1);
    this.drawFinish(s.track, x0, x1);
    this.drawCoins(s.track, x0, x1, y0, y1);

    for (const p of s.fx.parts) if (p.kind === 'puff') this.drawPart(p);
    for (const rc of s.racers) if (!rc.isPlayer) this.drawRacer(rc, 0.42, true);
    this.drawRacer(s.player, 1, false);
    ctx.globalAlpha = 1;
    if (s.powers.has('shield') && s.player.respawn <= 0) this.drawShield(s.player);
    if (s.monster) drawMonster(ctx, s.monster, this.time);
    for (const p of s.fx.parts) if (p.kind !== 'puff') this.drawPart(p);
    this.drawPopups(s);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.drawBanner(s, w, h);
  }

  // ---------- background ----------
  private drawBackground(th: Theme, camX: number, w: number, h: number) {
    const ctx = this.ctx;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, th.sky[0]);
    g.addColorStop(1, th.sky[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    if (th.stars) {
      for (let i = 0; i < 90; i++) {
        const x = (hash01(i * 3 + 1) * w * 1.5 - camX * 0.02) % (w * 1.5);
        const y = hash01(i * 3 + 2) * h * 0.65;
        const tw = 0.5 + 0.5 * Math.sin(this.time * 2 + i);
        ctx.fillStyle = `rgba(255,255,255,${0.35 + tw * 0.6})`;
        ctx.fillRect((x + w * 1.5) % (w * 1.5), y, 2, 2);
      }
      if (!th.scene) {
        ctx.fillStyle = '#f5f3ce';
        ctx.beginPath(); ctx.arc(w * 0.8, h * 0.18, 34, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = th.sky[0];
        ctx.beginPath(); ctx.arc(w * 0.8 + 14, h * 0.18 - 8, 30, 0, Math.PI * 2); ctx.fill();
      }
    } else if (th.glow) {
      for (let i = 0; i < 26; i++) {
        const x = ((hash01(i * 5) * w * 1.3 - camX * 0.08 - this.time * 20) % w + w) % w;
        const y = h - ((this.time * (30 + hash01(i) * 50) + hash01(i * 7) * h) % h);
        ctx.fillStyle = `rgba(255,${120 + Math.floor(hash01(i * 9) * 100)},40,0.8)`;
        ctx.fillRect(x, y, 3, 3);
      }
    } else if (!th.scene) {
      ctx.fillStyle = 'rgba(255,255,220,0.85)';
      ctx.beginPath(); ctx.arc(w * 0.82, h * 0.16, 40, 0, Math.PI * 2); ctx.fill();
    }

    if (th.clouds) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 6; i++) {
        const span = w + 400;
        const x = (((hash01(i + 40) * span - camX * 0.06 - this.time * 8) % span) + span) % span - 200;
        const y = 40 + hash01(i + 80) * h * 0.3;
        const s = 0.7 + hash01(i + 90) * 0.8;
        ctx.beginPath();
        ctx.ellipse(x, y, 60 * s, 20 * s, 0, 0, Math.PI * 2);
        ctx.ellipse(x + 30 * s, y - 12 * s, 36 * s, 22 * s, 0, 0, Math.PI * 2);
        ctx.ellipse(x - 28 * s, y - 6 * s, 30 * s, 18 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (th.scene) { drawBackdrop(ctx, th, camX, w, h, this.time); return; }
    this.ridge(th.far, camX * 0.12, h * 0.5, h * 0.16, 0.0035, w, h, 1);
    this.ridge(th.near, camX * 0.3, h * 0.66, h * 0.12, 0.006, w, h, 2);
  }

  private ridge(color: string, off: number, base: number, amp: number, freq: number, w: number, h: number, seed: number) {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w + 16; x += 16) {
      const u = (x + off) * freq;
      const y = base - amp * (0.55 * Math.sin(u + seed) + 0.3 * Math.sin(u * 2.3 + seed * 3) + 0.15 * Math.sin(u * 5.1 + seed));
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }

  // ---------- track ----------
  private drawTrack(track: Track, th: Theme, x0: number, x1: number, y1: number) {
    const ctx = this.ctx;
    const bottom = y1 + 200;
    for (const piece of track.pieces) {
      const pts = piece.pts;
      if (pts[pts.length - 1].x < x0 - 50 || pts[0].x > x1 + 50) continue;
      const i0 = Math.max(0, lowerBound(piece, x0 - 60) - 1);
      const i1 = Math.min(pts.length - 1, lowerBound(piece, x1 + 60));
      const leftEdge = i0 === 0, rightEdge = i1 === pts.length - 1 && !piece.open;

      ctx.beginPath();
      ctx.moveTo(pts[i0].x, bottom);
      for (let i = i0; i <= i1; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.lineTo(pts[i1].x, bottom);
      ctx.closePath();
      ctx.fillStyle = th.dirt;
      ctx.fill();

      ctx.save();
      ctx.clip();
      // darker band under the surface
      ctx.beginPath();
      for (let i = i0; i <= i1; i++) (i === i0 ? ctx.moveTo : ctx.lineTo).call(ctx, pts[i].x, pts[i].y + 34);
      ctx.strokeStyle = th.dirtDark;
      ctx.lineWidth = 24;
      ctx.lineJoin = 'round';
      ctx.stroke();
      // pebbles
      ctx.fillStyle = th.rock;
      const startK = Math.floor(Math.max(pts[i0].x, x0) / 90);
      const endK = Math.ceil(Math.min(pts[i1].x, x1) / 90);
      if (th.scene === 'city') drawWindows(ctx, track, Math.max(pts[i0].x, x0 - 60), Math.min(pts[i1].x, x1 + 60), y1 + 20);
      else for (let k = startK; k <= endK; k++) {
        const px = k * 90 + hash01(k) * 60;
        const sy = track.surfaceY(px);
        if (sy === null) continue;
        const py = sy + 60 + hash01(k + 999) * 160;
        ctx.beginPath(); ctx.ellipse(px, py, 7 + hash01(k * 7) * 9, 5 + hash01(k * 3) * 5, 0, 0, Math.PI * 2); ctx.fill();
      }
      // grass / snow / neon top
      ctx.beginPath();
      for (let i = i0; i <= i1; i++) (i === i0 ? ctx.moveTo : ctx.lineTo).call(ctx, pts[i].x, pts[i].y);
      ctx.strokeStyle = th.top;
      ctx.lineWidth = 28;
      ctx.stroke();
      if (th.scene === 'city') drawLaneDashes(ctx, track, Math.max(pts[i0].x, x0), Math.min(pts[i1].x, x1));
      ctx.restore();

      // crisp edge line on top
      ctx.beginPath();
      for (let i = i0; i <= i1; i++) (i === i0 ? ctx.moveTo : ctx.lineTo).call(ctx, pts[i].x, pts[i].y);
      ctx.strokeStyle = th.topEdge;
      ctx.lineWidth = 4;
      if (th.glow) { ctx.shadowColor = th.glow; ctx.shadowBlur = 16; }
      ctx.stroke();
      ctx.shadowBlur = 0;
      // cliff outlines
      ctx.strokeStyle = th.dirtDark;
      ctx.lineWidth = 5;
      if (leftEdge) { ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); ctx.lineTo(pts[0].x, bottom); ctx.stroke(); }
      if (rightEdge) { const l = pts[pts.length - 1]; ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(l.x, bottom); ctx.stroke(); }
    }
  }

  private drawSigns(track: Track, x0: number, x1: number) {
    const ctx = this.ctx;
    for (const s of track.signs) {
      if (s.x < x0 - 300 || s.x > x1 + 300) continue;
      const sy = track.surfaceY(s.x);
      if (sy === null) continue;
      ctx.font = 'bold 24px system-ui, sans-serif';
      const tw = ctx.measureText(s.text).width + 28;
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(s.x - 5, sy - 120, 10, 120);
      ctx.fillStyle = '#c8935a';
      ctx.strokeStyle = '#6b4423';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(s.x - tw / 2, sy - 170, tw, 52, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3b2412';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(s.text, s.x, sy - 144);
    }
  }

  private drawFinish(track: Track, x0: number, x1: number) {
    const fx = track.finishX;
    if (fx === null || fx < x0 - 200 || fx > x1 + 200) return;
    const sy = track.surfaceY(fx);
    if (sy === null) return;
    const ctx = this.ctx;
    ctx.fillStyle = '#eee';
    ctx.fillRect(fx - 4, sy - 260, 8, 260);
    const sz = 14;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 5; c++) {
        ctx.fillStyle = (r + c) % 2 ? '#111' : '#fff';
        const wave = Math.sin(this.time * 6 + c * 0.8) * 3;
        ctx.fillRect(fx + 4 + c * sz, sy - 260 + r * sz + wave, sz, sz);
      }
    }
    // checkered line on the ground
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#111' : '#fff';
      ctx.fillRect(fx - 6, sy + i * 6 - 2, 12, 6);
    }
  }

  private drawCoins(track: Track, x0: number, x1: number, y0: number, y1: number) {
    const ctx = this.ctx;
    for (const c of track.coins) {
      if (c.taken || c.x < x0 - 30 || c.x > x1 + 30 || c.y < y0 - 30 || c.y > y1 + 30) continue;
      const sx = Math.abs(Math.cos(this.time * 3 + c.x * 0.01));
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(Math.max(0.15, sx), 1);
      ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fillStyle = '#ffc300'; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = '#b07d00'; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fillStyle = '#ffe066'; ctx.fill();
      ctx.restore();
    }
  }

  private drawShield(rc: Racer) {
    const ctx = this.ctx, b = rc.body, r = 74 + Math.sin(this.time * 5) * 3;
    const g = ctx.createRadialGradient(b.cx, b.cy, r * 0.5, b.cx, b.cy, r);
    g.addColorStop(0, 'rgba(155,93,229,0)'); g.addColorStop(1, 'rgba(155,93,229,0.45)');
    ctx.fillStyle = g; ctx.strokeStyle = 'rgba(224,200,255,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(b.cx, b.cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  /** Big flickering nitro flame out of the back of the car (drawn in the car's own frame). */
  private drawNitro(rc: Racer) {
    const ctx = this.ctx, fade = Math.min(1, rc.body.boostT / 0.3);
    const len = (55 + rc.body.boostPow * 110 + Math.random() * 26) * fade;
    for (const [k, half, col] of [[1, 15, '#ff5400'], [0.72, 10, '#ffbe0b'], [0.42, 6, '#e0fbfc']] as const) {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(-52, -14 - half);
      ctx.quadraticCurveTo(-60 - len * k * 0.5, -14 - half, -56 - len * k, -14);
      ctx.quadraticCurveTo(-60 - len * k * 0.5, -14 + half, -52, -14 + half); ctx.fill();
    }
  }

  // ---------- cars & effects ----------
  private drawRacer(rc: Racer, alpha: number, label: boolean) {
    if (rc.respawn > 0) return;
    const ctx = this.ctx;
    const b = rc.body;
    if (rc.effect.kind === 'rainbow' && rc.trail.length > 2) {
      ctx.globalAlpha = alpha * 0.85;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      RAINBOW.forEach((col, i) => {
        ctx.beginPath();
        rc.trail.forEach((p, k) => (k ? ctx.lineTo(p.x, p.y + (i - 2.5) * 5) : ctx.moveTo(p.x, p.y + (i - 2.5) * 5)));
        ctx.strokeStyle = col;
        ctx.lineWidth = 5;
        ctx.stroke();
      });
    }
    if (rc.effect.kind === 'neon' && rc.trail.length > 2) {
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      rc.trail.forEach((p, k) => (k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.strokeStyle = '#00f5d4';
      ctx.lineWidth = 6;
      ctx.shadowColor = '#00f5d4';
      ctx.shadowBlur = 20;
      ctx.stroke();
    }
    if (rc.effect.kind === 'lightning' && rc.trail.length > 4) {
      const last = rc.trail.length - 1;
      for (const [col, width, spread] of [['#8338ec', 8, 34], ['#ffe600', 4, 26], ['#ffffff', 2, 16]] as const) {
        ctx.globalAlpha = alpha * 0.9;
        ctx.beginPath();
        rc.trail.forEach((p, k) => { if (k % 3 === 0 || k === last) ctx.lineTo(p.x, p.y + (k === last ? 0 : (Math.random() - 0.5) * spread)); });
        ctx.strokeStyle = col; ctx.lineWidth = width; ctx.stroke();
      }
    }
    if (rc.effect.kind === 'galaxy' && rc.trail.length > 2) {
      ctx.lineCap = 'round';
      const n = rc.trail.length;
      for (let k = 1; k < n; k++) {
        const a = rc.trail[k - 1], c = rc.trail[k], u = k / n;
        ctx.globalAlpha = alpha * u * 0.45;
        ctx.strokeStyle = `hsl(${270 + Math.sin(k * 0.25 + this.time * 3) * 50},85%,62%)`;
        ctx.lineWidth = 8 + u * 34;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); ctx.stroke();
      }
    }
    ctx.globalAlpha = alpha;
    ctx.save();
    ctx.translate(b.axleX, b.axleY);
    ctx.rotate(b.rawAngle);
    if (b.boostT > 0) this.drawNitro(rc);
    if (rc.effect.kind === 'neon') { ctx.shadowColor = '#9b5de5'; ctx.shadowBlur = 28; }
    else ctx.shadowBlur = 0;
    drawCar(ctx, rc.look, b.wheelSpin, rc.gas);
    ctx.restore();
    ctx.shadowBlur = 0;
    if (label) {
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.strokeText(rc.name, b.cx, b.cy - 62);
      ctx.fillStyle = '#fff';
      ctx.fillText(rc.name, b.cx, b.cy - 62);
    }
    ctx.globalAlpha = 1;
  }

  private drawPart(p: { x: number; y: number; size: number; color: string; kind: string; life: number; max: number; rot: number }) {
    const ctx = this.ctx;
    const a = Math.max(0, p.life / p.max);
    ctx.globalAlpha = p.kind === 'puff' ? a * 0.55 : a;
    ctx.fillStyle = p.color;
    switch (p.kind) {
      case 'puff':
      case 'flame':
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (p.kind === 'flame' ? a : 1), 0, Math.PI * 2); ctx.fill();
        break;
      case 'bubble':
        ctx.strokeStyle = p.color; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.stroke();
        ctx.fillRect(p.x - p.size * 0.4, p.y - p.size * 0.5, 2, 2);
        break;
      case 'star':
        star(ctx, p.x, p.y, p.size, p.rot);
        break;
      case 'confetti':
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); ctx.restore();
        break;
      case 'heart':
        ctx.beginPath(); ctx.moveTo(p.x, p.y + p.size);
        ctx.bezierCurveTo(p.x - p.size * 1.6, p.y - p.size * 0.1, p.x - p.size * 0.8, p.y - p.size * 1.2, p.x, p.y - p.size * 0.35);
        ctx.bezierCurveTo(p.x + p.size * 0.8, p.y - p.size * 1.2, p.x + p.size * 1.6, p.y - p.size * 0.1, p.x, p.y + p.size);
        ctx.fill();
        break;
      case 'flake':
        ctx.strokeStyle = p.color; ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 3; i++) {
          const q = p.life + (i * Math.PI) / 3, cx = Math.cos(q) * p.size, cy = Math.sin(q) * p.size;
          ctx.moveTo(p.x - cx, p.y - cy); ctx.lineTo(p.x + cx, p.y + cy);
        }
        ctx.stroke();
        break;
      case 'note':
        ctx.beginPath(); ctx.ellipse(p.x, p.y, p.size * 0.42, p.size * 0.32, -0.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(p.x + p.size * 0.28, p.y - p.size * 1.3, 2.5, p.size * 1.3);
        ctx.fillRect(p.x + p.size * 0.28, p.y - p.size * 1.3, p.size * 0.55, 4);
        break;
      case 'bill':
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.sin(p.rot) * 0.7);
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.strokeStyle = '#1b4332'; ctx.lineWidth = 1.5; ctx.strokeRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.fillStyle = '#d8f3dc'; ctx.beginPath(); ctx.arc(0, 0, p.size * 0.15, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        break;
      default:
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  private drawPopups(s: Session) {
    const ctx = this.ctx;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const q of s.fx.popups) {
      const a = q.t < 1.1 ? 1 : 1 - (q.t - 1.1) / 0.5;
      const pop = q.t < 0.15 ? 0.6 + (q.t / 0.15) * 0.5 : 1.1 - Math.min(0.1, (q.t - 0.15));
      ctx.globalAlpha = Math.max(0, a);
      ctx.font = `900 ${Math.round(q.size * pop)}px system-ui, sans-serif`;
      ctx.lineWidth = 7;
      ctx.strokeStyle = 'rgba(20,20,40,0.85)';
      ctx.strokeText(q.text, q.x, q.y);
      ctx.fillStyle = q.color;
      ctx.fillText(q.text, q.x, q.y);
    }
    ctx.globalAlpha = 1;
  }

  private drawBanner(s: Session, w: number, h: number) {
    const ctx = this.ctx;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let text: string | null = null, color = '#fff', size = 72, sub: string | undefined;
    if (s.phase === 'countdown' && s.mode === 'race') {
      text = String(Math.max(1, Math.ceil(s.countdown)));
      size = 110;
    } else if (s.phase === 'countdown' && s.mode !== 'demo') {
      text = 'READY...';
      size = 64;
    } else if (s.banner) {
      text = s.banner.text; color = s.banner.color; sub = s.banner.sub;
      const t = s.banner.t;
      size = 72 * (t < 0.2 ? 0.5 + t * 2.5 : 1);
      ctx.globalAlpha = t > 1.4 ? Math.max(0, 1 - (t - 1.4) / 0.4) : 1;
    }
    if (!text) return;
    const fs = Math.min(size, w / Math.max(6, text.length) * 1.4);
    ctx.font = `900 ${Math.round(fs)}px system-ui, sans-serif`;
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(20,20,40,0.85)';
    ctx.strokeText(text, w / 2, h * 0.36);
    ctx.fillStyle = color;
    ctx.fillText(text, w / 2, h * 0.36);
    if (sub) {
      ctx.font = '800 26px system-ui, sans-serif';
      ctx.lineWidth = 6;
      ctx.strokeText(sub, w / 2, h * 0.36 + fs * 0.75);
      ctx.fillStyle = '#fff';
      ctx.fillText(sub, w / 2, h * 0.36 + fs * 0.75);
    }
    ctx.globalAlpha = 1;
  }
}

function lowerBound(piece: Piece, x: number) {
  const pts = piece.pts;
  let lo = 0, hi = pts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (pts[mid].x < x) lo = mid + 1; else hi = mid;
  }
  return lo;
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}
