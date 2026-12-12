/** Backdrops and scenery for the jungle, city and galaxy biomes, plus lava pools and the chase monster. */
import type { Monster } from './session';
import { lavaLevel, Track } from './track';
import type { Theme } from './themes';
import { hash01 } from '../core/rng';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

/** Run f for each repeating item of a parallax layer that is on screen. k is a stable id. */
function layer(w: number, off: number, spacing: number, margin: number, f: (x: number, k: number) => void) {
  for (let k = Math.floor((off - margin) / spacing); k <= Math.ceil((off + w + margin) / spacing); k++) f(k * spacing - off, k);
}
function dot(ctx: Ctx, x: number, y: number, r: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}

export function drawBackdrop(ctx: Ctx, th: Theme, camX: number, w: number, h: number, time: number) {
  if (th.scene === 'jungle') jungle(ctx, camX, w, h, time);
  else if (th.scene === 'city') city(ctx, camX, w, h, time);
  else if (th.scene === 'galaxy') galaxy(ctx, camX, w, h, time);
}

// ---------- jungle ----------
function jungle(ctx: Ctx, camX: number, w: number, h: number, time: number) {
  // sunbeams through the canopy
  ctx.fillStyle = 'rgba(255,255,200,0.10)';
  layer(w, camX * 0.05, 260, 300, (x, k) => {
    const s = 40 + hash01(k) * 60;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + s, 0); ctx.lineTo(x + s - 200, h); ctx.lineTo(x - 260, h); ctx.fill();
  });
  // misty trees, far to near
  const rows: [number, number, string, string, number][] = [[0.1, 150, '#7fbf86', '#8fcf8f', 0.7], [0.22, 230, '#3f8f5f', '#4da869', 1]];
  for (const [speed, gap, trunk, leaf, size] of rows) {
    layer(w, camX * speed, gap, 200, (x0, k) => {
      const x = x0 + hash01(k * 3) * gap * 0.5, tw = (14 + hash01(k * 5) * 16) * size, top = h * (0.12 + hash01(k * 7) * 0.22);
      ctx.fillStyle = trunk;
      ctx.beginPath();
      ctx.moveTo(x - tw * 1.6, h); ctx.quadraticCurveTo(x - tw / 2, h * 0.7, x - tw / 2, top);
      ctx.lineTo(x + tw / 2, top); ctx.quadraticCurveTo(x + tw / 2, h * 0.7, x + tw * 1.6, h); ctx.fill();
      ctx.fillStyle = leaf;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const lx = x + (i - 1.5) * 46 * size, ly = top + Math.abs(i - 1.5) * 16 * size;
        ctx.moveTo(lx + 60 * size, ly); ctx.ellipse(lx, ly, 60 * size, 34 * size, 0, 0, TAU);
      }
      ctx.fill();
    });
  }
  // waterfall now and then
  layer(w, camX * 0.16, 1500, 200, (x, k) => {
    const ww = 46 + hash01(k) * 30;
    ctx.fillStyle = 'rgba(214,245,255,0.75)';
    ctx.fillRect(x, h * 0.3, ww, h);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 10; i++) ctx.fillRect(x + hash01(i + k) * (ww - 4), h * 0.3 + ((time * 260 + hash01(i * 9) * h) % (h * 0.7)), 4, 36);
    dot(ctx, x + ww / 2, h * 0.3, ww * 0.62, '#3f8f5f');
  });
  // bushes
  layer(w, camX * 0.34, 90, 120, (x, k) => dot(ctx, x, h * 0.82 + hash01(k) * 50, 70 + hash01(k * 2) * 40, k % 2 ? '#2b7a4b' : '#256d42'));
  // hanging vines and canopy
  layer(w, camX * 0.45, 120, 120, (x, k) => {
    const len = 70 + hash01(k * 11) * 150, sway = Math.sin(time * 0.9 + k) * 12;
    ctx.strokeStyle = '#1c5c36'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.quadraticCurveTo(x, len * 0.6, x + sway, len); ctx.stroke();
    if (k % 3 === 0) dot(ctx, x + sway, len, 8, ['#ff70a6', '#ffd670', '#ff9770'][Math.abs(k / 3) % 3]);
    ctx.fillStyle = '#1c5c36';
    ctx.beginPath(); ctx.ellipse(x, 2, 90, 26 + hash01(k) * 22, 0, 0, TAU); ctx.fill();
  });
  // fireflies
  for (let i = 0; i < 22; i++) {
    const x = (((hash01(i * 5) * w * 1.2 - camX * 0.3 + Math.sin(time + i) * 30) % w) + w) % w;
    const y = h * (0.35 + hash01(i * 7) * 0.5) + Math.cos(time * 1.3 + i) * 20;
    dot(ctx, x, y, 2.5, `rgba(250,255,150,${0.35 + 0.6 * Math.abs(Math.sin(time * 2 + i * 2))})`);
  }
}

// ---------- city ----------
function city(ctx: Ctx, camX: number, w: number, h: number, time: number) {
  const g = ctx.createRadialGradient(w * 0.68, h * 0.5, 20, w * 0.68, h * 0.5, 260);
  g.addColorStop(0, 'rgba(255,225,150,0.9)'); g.addColorStop(0.35, 'rgba(255,170,110,0.5)'); g.addColorStop(1, 'rgba(255,140,100,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  dot(ctx, w * 0.68, h * 0.5, 72, '#ffe1a0');
  const rows: [number, number, string, string, number, number][] = [
    [0.06, 80, '#8a5a9e', '', 0.42, 0.3], [0.14, 110, '#57397f', 'rgba(255,214,140,0.55)', 0.5, 0.34], [0.28, 170, '#2a1f50', 'rgba(255,224,130,0.9)', 0.66, 0.4],
  ];
  for (const [speed, gap, wall, light, base, amp] of rows) {
    layer(w, camX * speed, gap, gap, (x, k) => {
      const bw = gap * (0.72 + hash01(k * 3) * 0.26), top = h * (base - hash01(k * 7) * amp);
      ctx.fillStyle = wall;
      ctx.fillRect(x, top, bw, h - top);
      const roof = Math.floor(hash01(k * 13) * 4);
      if (roof === 1) { ctx.fillRect(x + bw / 2 - 2, top - 44, 4, 44); if (Math.sin(time * 3 + k) > 0) dot(ctx, x + bw / 2, top - 46, 4, '#ff4d6d'); }
      if (roof === 2) { ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + bw / 2, top - 40); ctx.lineTo(x + bw, top); ctx.fill(); }
      if (roof === 3) ctx.fillRect(x + bw * 0.2, top - 18, bw * 0.35, 18);
      if (!light) return;
      ctx.fillStyle = light;
      const sz = gap * 0.07, step = gap * 0.17;
      ctx.beginPath();
      for (let cx = 0; cx * step < bw - step * 1.4; cx++) {
        for (let cy = 0; top + 14 + cy * step * 1.3 < h; cy++) if (hash01(k * 91 + cx * 17 + cy * 5) > 0.5) ctx.rect(x + step * 0.7 + cx * step, top + 14 + cy * step * 1.3, sz, sz * 1.4);
      }
      ctx.fill();
    });
  }
  // blimp
  const span = w + 400;
  const bx = (((w * 0.3 - camX * 0.04 - time * 12) % span) + span) % span - 200, by = h * 0.15 + Math.sin(time * 0.6) * 8;
  ctx.fillStyle = '#f25c8a';
  ctx.beginPath(); ctx.ellipse(bx, by, 74, 26, 0, 0, TAU); ctx.fill();
  ctx.fillRect(bx + 58, by - 26, 20, 52);
  ctx.fillStyle = '#ffd6e2'; ctx.fillRect(bx - 18, by + 23, 36, 11);
  ctx.fillStyle = '#fff'; ctx.font = '900 20px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('JUMP!', bx - 4, by + 1);
}

// ---------- galaxy ----------
function galaxy(ctx: Ctx, camX: number, w: number, h: number, time: number) {
  // glowing nebula clouds
  const cols = ['255,106,213', '88,120,255', '60,220,220', '170,80,255'];
  layer(w, camX * 0.03, 360, 420, (x, k) => {
    const y = h * (0.1 + hash01(k * 3) * 0.6), r = 200 + hash01(k * 5) * 190, c = cols[Math.abs(k) % 4];
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${c},0.34)`); g.addColorStop(1, `rgba(${c},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  });
  // planets, some with rings
  layer(w, camX * 0.06, 620, 400, (x0, k) => {
    const x = x0 + hash01(k * 3) * 200, y = h * (0.14 + hash01(k * 11) * 0.36), r = 36 + hash01(k * 13) * 62;
    const [c1, c2] = [['#ffb86b', '#d9468f'], ['#7df9ff', '#3b5bdb'], ['#b8f27c', '#2b8a6b'], ['#ff9ecf', '#7b2cbf']][Math.abs(k) % 4];
    const ring = hash01(k * 17) > 0.4;
    const halo = (a0: number, a1: number) => {
      ctx.strokeStyle = 'rgba(255,230,190,0.75)'; ctx.lineWidth = r * 0.16;
      ctx.beginPath(); ctx.ellipse(x, y, r * 1.75, r * 0.42, -0.3, a0, a1); ctx.stroke();
    };
    if (ring) halo(Math.PI, TAU);
    const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
    g.addColorStop(0, c1); g.addColorStop(1, c2);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.ellipse(x - r * 0.1, y - r * 0.3, r * 0.75, r * 0.14, -0.3, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.2, r * 0.85, r * 0.1, -0.3, 0, TAU); ctx.fill();
    if (ring) halo(0, Math.PI);
  });
  // shooting star
  const t = (time * 0.35) % 1, n = Math.floor(time * 0.35);
  if (t < 0.35) {
    const sx = w * hash01(n) + t * 900, sy = h * 0.4 * hash01(n + 50) + t * 360;
    ctx.strokeStyle = `rgba(255,255,255,${1 - t / 0.35})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 90, sy - 36); ctx.stroke();
  }
  // drifting asteroids
  layer(w, camX * 0.22 + time * 10, 250, 80, (x, k) => {
    const y = h * (0.45 + hash01(k * 7) * 0.4) + Math.sin(time * 0.7 + k) * 14, r = 12 + hash01(k * 9) * 24;
    ctx.fillStyle = '#4a2f80';
    ctx.beginPath();
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + time * 0.15, rr = r * (0.75 + hash01(k * 20 + i) * 0.35); ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.fill();
    dot(ctx, x - r * 0.2, y - r * 0.1, r * 0.22, '#2f1c57');
  });
}

// ---------- scenery standing on the track ----------
export function drawProps(ctx: Ctx, track: Track, th: Theme, x0: number, x1: number, time: number) {
  if (!th.scene) return;
  const step = th.scene === 'city' ? 330 : 210;
  for (let k = Math.floor(x0 / step) - 1; k <= Math.ceil(x1 / step) + 1; k++) {
    const x = k * step + hash01(k * 3 + 1) * step * 0.6;
    const y = track.surfaceY(x);
    if (y === null || track.surfaceY(x - 45) === null || track.surfaceY(x + 45) === null) continue;
    const h1 = hash01(k * 7 + 2), h2 = hash01(k * 11 + 5);
    ctx.save();
    ctx.translate(x, y + 3);
    if (th.scene === 'jungle') jungleProp(ctx, h1, h2, time + k);
    else if (th.scene === 'city') cityProp(ctx, h1, h2, time + k);
    else galaxyProp(ctx, h1, h2, time + k);
    ctx.restore();
  }
}

function jungleProp(ctx: Ctx, kind: number, size: number, t: number) {
  const s = 0.8 + size * 0.6, sway = Math.sin(t * 1.2) * 0.04;
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  if (kind < 0.35) { // palm tree
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(12, -80, 34, -150); ctx.stroke();
    ctx.translate(34, -150); ctx.rotate(sway);
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI + (i / 6) * Math.PI, ex = Math.cos(a) * 86, ey = Math.sin(a) * 42 + 26;
      ctx.fillStyle = i % 2 ? '#2f9e44' : '#237a36';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(ex * 0.5, ey - 52, ex, ey); ctx.quadraticCurveTo(ex * 0.5, ey - 26, 0, 0); ctx.fill();
    }
    dot(ctx, -6, 6, 7, '#5c3d1e'); dot(ctx, 8, 8, 7, '#6f4a26');
  } else if (kind < 0.75) { // fern
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI * (0.12 + (i / 5) * 0.76) + sway * 2, l = 46 + (i % 2) * 14;
      ctx.strokeStyle = i % 2 ? '#2b9348' : '#55a630'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(Math.cos(a) * l * 0.5, Math.sin(a) * l, Math.cos(a) * l, Math.sin(a) * l * 0.75); ctx.stroke();
    }
  } else if (kind < 0.9) { // flower
    ctx.strokeStyle = '#2b9348'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -38); ctx.stroke();
    for (let i = 0; i < 5; i++) dot(ctx, Math.cos((i / 5) * TAU + t * 0.2) * 11, -44 + Math.sin((i / 5) * TAU + t * 0.2) * 11, 9, size > 0.5 ? '#ff5d8f' : '#ffb703');
    dot(ctx, 0, -44, 7, '#fff3b0');
  } else { // stone idol
    ctx.fillStyle = '#7d8a80'; ctx.beginPath(); ctx.roundRect(-32, -92, 64, 94, 12); ctx.fill();
    ctx.fillStyle = '#55625a'; ctx.fillRect(-23, -70, 17, 10); ctx.fillRect(6, -70, 17, 10); ctx.fillRect(-18, -32, 36, 12); ctx.fillRect(-5, -60, 10, 20);
    ctx.fillStyle = '#4da869'; ctx.beginPath(); ctx.ellipse(0, -92, 36, 8, 0, 0, TAU); ctx.fill();
  }
}

function cityProp(ctx: Ctx, kind: number, size: number, t: number) {
  if (kind < 0.45) { // street light
    const g = ctx.createRadialGradient(40, -140, 4, 40, -140, 90);
    g.addColorStop(0, 'rgba(255,235,160,0.65)'); g.addColorStop(1, 'rgba(255,235,160,0)');
    ctx.fillStyle = g; ctx.fillRect(-50, -230, 180, 180);
    ctx.strokeStyle = '#22273d'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -135); ctx.quadraticCurveTo(2, -154, 34, -150); ctx.stroke();
    ctx.fillStyle = '#fff3b0'; ctx.fillRect(24, -149, 30, 8);
  } else if (kind < 0.65) { // air conditioner with a spinning fan
    ctx.fillStyle = '#8d99ae'; ctx.fillRect(-32, -44, 64, 46);
    dot(ctx, 0, -22, 17, '#4a5269');
    ctx.strokeStyle = '#b8c1d6'; ctx.lineWidth = 5;
    for (let i = 0; i < 3; i++) { const a = t * 6 + (i * Math.PI) / 3; ctx.beginPath(); ctx.moveTo(-Math.cos(a) * 14, -22 - Math.sin(a) * 14); ctx.lineTo(Math.cos(a) * 14, -22 + Math.sin(a) * 14); ctx.stroke(); }
  } else if (kind < 0.85) { // neon billboard
    const i = Math.floor(size * 3.99), col = ['#ff4d9d', '#4cc9f0', '#ffd60a', '#80ed99'][i];
    ctx.fillStyle = '#22273d'; ctx.fillRect(-46, -70, 6, 72); ctx.fillRect(40, -70, 6, 72);
    ctx.fillStyle = '#12152b'; ctx.fillRect(-72, -150, 144, 82);
    ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.strokeRect(-66, -144, 132, 70);
    ctx.fillStyle = col;
    ctx.font = '900 30px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(['FLIP!', 'PIZZA', 'TURBO', 'WOW!'][i], 0, -108);
  } else { // water tower
    ctx.strokeStyle = '#3a2c25'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-28, 0); ctx.lineTo(-20, -70); ctx.moveTo(28, 0); ctx.lineTo(20, -70); ctx.moveTo(-26, -8); ctx.lineTo(22, -62); ctx.stroke();
    ctx.fillStyle = '#8a5a3c'; ctx.fillRect(-34, -134, 68, 66);
    ctx.fillStyle = '#5f3b26'; ctx.fillRect(-34, -118, 68, 5); ctx.fillRect(-34, -88, 68, 5);
    ctx.beginPath(); ctx.moveTo(-40, -134); ctx.lineTo(0, -164); ctx.lineTo(40, -134); ctx.fill();
  }
}

function galaxyProp(ctx: Ctx, kind: number, size: number, t: number) {
  const s = 0.7 + size * 0.7;
  ctx.scale(s, s);
  const col = ['#7df9ff', '#ff6ad5', '#b8f27c', '#c77dff'][Math.floor(size * 3.99)];
  if (kind < 0.55) { // crystal cluster
    for (const [x, w, h, a] of [[-18, 12, 50, -0.35], [16, 11, 44, 0.35], [0, 16, 88, 0.03]]) {
      ctx.save(); ctx.translate(x, 0); ctx.rotate(a);
      ctx.globalAlpha = 0.85; ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(-w, 4); ctx.lineTo(-w, -h * 0.72); ctx.lineTo(0, -h); ctx.lineTo(w, -h * 0.72); ctx.lineTo(w, 4); ctx.fill();
      ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.2 * Math.sin(t * 2)})`;
      ctx.beginPath(); ctx.moveTo(-w, 4); ctx.lineTo(-w, -h * 0.72); ctx.lineTo(0, -h); ctx.lineTo(-w * 0.2, 4); ctx.fill();
      ctx.restore();
    }
  } else if (kind < 0.85) { // glowing alien plant
    ctx.strokeStyle = '#4ce0b3'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (const d of [-1, 0, 1]) {
      const ex = d * 30 + Math.sin(t + d) * 7, ey = -66 - (d === 0 ? 24 : 0);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(d * 6, -44, ex, ey); ctx.stroke();
      dot(ctx, ex, ey, 18, 'rgba(255,255,255,0.15)'); dot(ctx, ex, ey, 10, col);
    }
  } else { // friendly alien waving
    ctx.fillStyle = '#80ed99'; ctx.strokeStyle = '#1a1a22'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, -24, 17, 25, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -60, 25, 20, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(15, -32); ctx.lineTo(36, -56 + Math.sin(t * 7) * 11); ctx.stroke();
    for (const x of [-10, 10]) { ctx.fillStyle = '#1a1a22'; ctx.beginPath(); ctx.ellipse(x, -60, 6, 9, 0, 0, TAU); ctx.fill(); dot(ctx, x + 2, -63, 2.2, '#fff'); }
  }
}

// ---------- city buildings under the road ----------
/** Windows on the front of the buildings you drive across. Drawn inside the ground's clip shape. */
export function drawWindows(ctx: Ctx, track: Track, x0: number, x1: number, y1: number) {
  const cw = 64, ch = 74;
  for (const lit of [true, false]) {
    ctx.fillStyle = lit ? '#ffd97a' : '#252b42';
    ctx.beginPath();
    for (let i = Math.floor(x0 / cw); i <= Math.ceil(x1 / cw); i++) {
      if (i % 6 === 0) continue;
      const x = i * cw + 14;
      const a = track.surfaceY(x - 6), b = track.surfaceY(x + 42);
      if (a === null || b === null) continue;
      for (let j = Math.ceil((Math.max(a, b) + 58) / ch); j * ch < y1; j++) if (hash01(i * 131 + j * 17) > 0.6 === lit) ctx.rect(x, j * ch, 36, 44);
    }
    ctx.fill();
  }
}
export function drawLaneDashes(ctx: Ctx, track: Track, x0: number, x1: number) {
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 4;
  ctx.beginPath();
  for (let i = Math.floor(x0 / 90); i <= Math.ceil(x1 / 90); i++) {
    const a = track.surfaceY(i * 90), b = track.surfaceY(i * 90 + 40);
    if (a !== null && b !== null) { ctx.moveTo(i * 90, a + 9); ctx.lineTo(i * 90 + 40, b + 9); }
  }
  ctx.stroke();
}

// ---------- lava pools ----------
export function drawLava(ctx: Ctx, track: Track, x0: number, x1: number, y1: number, time: number) {
  for (const gap of track.gaps) {
    if (gap.x1 < x0 - 20 || gap.x0 > x1 + 20) continue;
    const y = lavaLevel(gap), w = gap.x1 - gap.x0, bottom = Math.max(y1 + 50, y + 100);
    // heat glow rising off the surface
    const glowTop = Math.max(gap.y0, y - 190);
    const glow = ctx.createLinearGradient(0, glowTop, 0, y);
    glow.addColorStop(0, 'rgba(255,110,20,0)'); glow.addColorStop(1, 'rgba(255,140,30,0.55)');
    ctx.fillStyle = glow;
    ctx.fillRect(gap.x0, glowTop, w, y - glowTop);
    const wave = (x: number) => y + Math.sin(x * 0.045 + time * 2.4) * 5 + Math.sin(x * 0.021 - time * 1.5) * 4;
    const surface = () => { for (let x = gap.x0; x < gap.x1; x += 12) ctx.lineTo(x, wave(x)); ctx.lineTo(gap.x1, wave(gap.x1)); };
    const g = ctx.createLinearGradient(0, y, 0, y + 420);
    g.addColorStop(0, '#ffb703'); g.addColorStop(0.16, '#ff6d00'); g.addColorStop(0.55, '#d00000'); g.addColorStop(1, '#6a040f');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(gap.x0, bottom); surface(); ctx.lineTo(gap.x1, bottom); ctx.closePath(); ctx.fill();
    ctx.save();
    ctx.clip();
    // bright swirls underneath, dark cooling crust drifting on top
    ctx.strokeStyle = 'rgba(255,214,90,0.55)'; ctx.lineWidth = 7;
    for (let r = 0; r < 4; r++) {
      ctx.beginPath();
      for (let x = gap.x0; x <= gap.x1 + 14; x += 14) ctx.lineTo(x, y + 46 + r * 62 + Math.sin(x * 0.03 + time * (1 + r * 0.3) + r * 2) * 13);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(90,10,5,0.55)';
    for (let i = 0; i < Math.ceil(w / 80); i++) {
      const cx = gap.x0 + ((hash01(i + Math.floor(gap.x0)) * w + time * 16) % (w + 60)) - 30;
      ctx.beginPath(); ctx.ellipse(cx, wave(cx) + 8, 24, 6, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
    // glowing skin
    ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = 5; ctx.shadowColor = '#ff5400'; ctx.shadowBlur = 22;
    ctx.beginPath(); surface(); ctx.stroke();
    ctx.shadowBlur = 0;
    // bubbles swelling and popping into drops
    for (let i = 0; i < Math.max(2, Math.floor(w / 70)); i++) {
      const p = (time * (0.5 + hash01(i * 3) * 0.4) + hash01(i * 7 + 1)) % 1;
      const bx = gap.x0 + 16 + hash01(i * 13 + Math.floor(gap.x0)) * Math.max(1, w - 32);
      if (p < 0.6) {
        const r = 5 + p * 18;
        ctx.fillStyle = '#ff8c1a'; ctx.beginPath(); ctx.arc(bx, wave(bx) + 3, r, Math.PI, TAU); ctx.fill();
        dot(ctx, bx - r * 0.3, wave(bx) - r * 0.45, r * 0.18, '#fff3b0');
      } else {
        const q = (p - 0.6) / 0.4;
        for (const d of [-1, 0, 1]) dot(ctx, bx + d * 24 * q, y - 280 * q * (1 - q) * (d ? 0.7 : 1), 5 * (1 - q) + 1, '#ffca3a');
      }
    }
  }
}

// ---------- the chase monster ----------
export function drawMonster(ctx: Ctx, m: Monster, time: number) {
  const open = 0.18 + 0.4 * Math.abs(Math.sin(m.bite)), dizzy = m.stun > 0, R = 175;
  ctx.save();
  ctx.translate(m.x - R * 0.85, m.y + Math.sin(time * 7) * 7 - 10);
  ctx.lineWidth = 7; ctx.strokeStyle = '#24083f'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // stomping feet
  for (const [i, x] of [[0, -70], [1, 40]]) {
    const lift = Math.max(0, Math.sin(time * 11 + i * Math.PI)) * 36;
    ctx.fillStyle = '#5a189a';
    ctx.beginPath(); ctx.ellipse(x, R - 12 - lift, 56, 27, 0, 0, TAU); ctx.fill(); ctx.stroke();
  }
  // horns behind the head
  ctx.lineWidth = 6; ctx.fillStyle = '#ffd166';
  for (const x of [-64, 34]) { ctx.beginPath(); ctx.moveTo(x - 20, -R * 0.82); ctx.lineTo(x - 8, -R * 1.34); ctx.lineTo(x + 22, -R * 0.84); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  // shaggy body with a chomping mouth
  ctx.lineWidth = 7; ctx.fillStyle = '#7b2cbf';
  ctx.beginPath();
  for (let i = 0; i <= 44; i++) {
    const a = open + (i / 44) * (TAU - open * 2), r = R * (i % 2 ? 1.07 : 0.96);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.lineTo(-R * 0.25, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
  for (const [x, y, r] of [[-110, 40, 20], [-80, 95, 14], [-125, -30, 13]]) dot(ctx, x, y, r, '#3c096c');
  // inside of the mouth, tongue and teeth
  ctx.fillStyle = '#3d0014';
  ctx.beginPath(); ctx.moveTo(-R * 0.25, 12); ctx.lineTo(Math.cos(open) * R, -Math.sin(open) * R); ctx.lineTo(Math.cos(open) * R, Math.sin(open) * R); ctx.fill();
  ctx.fillStyle = '#ff5d8f';
  ctx.beginPath(); ctx.ellipse(R * 0.36, Math.sin(open) * R * 0.46, R * 0.34, 15, open * 0.6, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fffbe6'; ctx.lineWidth = 3;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const u0 = 0.32 + i * 0.135, u1 = u0 + 0.125, um = (u0 + u1) / 2;
      const px = (u: number) => -R * 0.25 + (Math.cos(open) * R + R * 0.25) * u, py = (u: number) => 12 + (s * Math.sin(open) * R - 12) * u;
      ctx.beginPath(); ctx.moveTo(px(u0), py(u0)); ctx.lineTo(px(um), py(um) - s * 34); ctx.lineTo(px(u1), py(u1)); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
  // eyes: angry, or dizzy spirals after you land a trick
  ctx.lineWidth = 6;
  for (const x of [-14, 64]) {
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, -R * 0.58, 31, 0, TAU); ctx.fill(); ctx.stroke();
    if (dizzy) {
      ctx.lineWidth = 4; ctx.beginPath();
      for (let a = 0; a < 12; a += 0.4) ctx.lineTo(x + Math.cos(a + time * 9) * a * 2, -R * 0.58 + Math.sin(a + time * 9) * a * 2);
      ctx.stroke(); ctx.lineWidth = 6;
    } else {
      dot(ctx, x + 11, -R * 0.58 + 5, 13, '#d00000'); dot(ctx, x + 14, -R * 0.58 + 3, 5, '#120010');
      ctx.beginPath(); ctx.moveTo(x - 32, -R * 0.83); ctx.lineTo(x + 26, -R * 0.7); ctx.stroke();
    }
  }
  ctx.restore();
}
