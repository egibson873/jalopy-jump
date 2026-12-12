import type { CarLook } from '../data/cars';

const OUT = '#1a1a22';
const GLASS = '#a8dcff';
const SKIN = '#f2c79b';

function poly(ctx: CanvasRenderingContext2D, pts: number[], fill: string, stroke = true) {
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) ctx.stroke();
}
function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, stroke = false) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) ctx.stroke();
}
function rrect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string, stroke = true) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) ctx.stroke();
}
function driver(ctx: CanvasRenderingContext2D, x: number, y: number) {
  circle(ctx, x, y, 6.5, SKIN, true);
  ctx.fillStyle = '#3d2b1f';
  ctx.beginPath(); ctx.arc(x, y - 1, 6.5, Math.PI, Math.PI * 2); ctx.fill();
  circle(ctx, x + 3, y + 0.5, 1.3, OUT);
}
function fender(ctx: CanvasRenderingContext2D, x: number, color: string) {
  ctx.beginPath();
  ctx.arc(x, -2, 19, Math.PI, 0);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.stroke();
}

export function drawWheel(ctx: CanvasRenderingContext2D, x: number, y: number, spin: number, r = 15) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin);
  circle(ctx, 0, 0, r, '#1d1d21');
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#3c3c44';
  ctx.beginPath(); ctx.arc(0, 0, r - 3, 0, Math.PI * 2); ctx.stroke();
  circle(ctx, 0, 0, r * 0.52, '#cfd3d8');
  ctx.strokeStyle = '#7d828a';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5); ctx.stroke();
  }
  circle(ctx, 0, 0, 2.5, '#555');
  ctx.restore();
}

/** Draw a car in its local frame: origin at the axle centre, wheels at x = ±34, facing right. */
export function drawCar(ctx: CanvasRenderingContext2D, look: CarLook, spin: number, flame = false) {
  const { color, accent } = look;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = OUT;

  switch (look.style) {
    case 'jalopy': {
      poly(ctx, [-31, -25, -26, -46, 12, -46, 23, -25], color);
      poly(ctx, [-25, -27, -21, -42, 9, -42, 16, -27], GLASS, false);
      driver(ctx, -6, -33);
      rrect(ctx, -52, -28, 104, 22, 8, color);
      fender(ctx, -34, accent); fender(ctx, 34, accent);
      circle(ctx, -40, -15, 3, '#8b4a2b'); circle(ctx, 14, -13, 2.5, '#8b4a2b'); circle(ctx, -12, -21, 2, '#8b4a2b');
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-4, -26); ctx.lineTo(-4, -9); ctx.stroke();
      ctx.lineWidth = 2.5;
      circle(ctx, 47, -20, 4.5, '#ffe680', true);
      rrect(ctx, -54, -25, 4, 7, 1, '#ff5555', false);
      rrect(ctx, -60, -12, 9, 4, 2, '#444', false);
      rrect(ctx, 49, -12, 6, 6, 2, '#666');
      break;
    }
    case 'buggy': {
      ctx.lineWidth = 4;
      ctx.strokeStyle = accent;
      ctx.beginPath();
      ctx.moveTo(-30, -22); ctx.lineTo(-22, -47); ctx.lineTo(10, -47); ctx.lineTo(24, -22);
      ctx.moveTo(-6, -47); ctx.lineTo(-10, -22);
      ctx.stroke();
      ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
      driver(ctx, -2, -32);
      poly(ctx, [-50, -26, 26, -26, 52, -14, 48, -6, -46, -6], color);
      circle(ctx, -52, -28, 9, '#222', true);
      rrect(ctx, -18, -51, 22, 5, 2, '#ffd60a');
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-36, -16); ctx.lineTo(30, -16); ctx.stroke();
      break;
    }
    case 'pickup': {
      rrect(ctx, -56, -30, 112, 24, 6, color);
      poly(ctx, [-8, -30, -5, -48, 20, -48, 33, -30], color);
      poly(ctx, [-2, -32, 0, -44, 17, -44, 26, -32], GLASS, false);
      driver(ctx, 9, -37);
      ctx.lineWidth = 4; ctx.strokeStyle = accent;
      ctx.beginPath(); ctx.moveTo(-55, -30); ctx.lineTo(-10, -30); ctx.stroke();
      ctx.lineWidth = 2.5; ctx.strokeStyle = OUT;
      fender(ctx, -34, accent); fender(ctx, 34, accent);
      circle(ctx, 51, -22, 4, '#ffe680', true);
      rrect(ctx, -58, -27, 4, 8, 1, '#ff5555', false);
      break;
    }
    case 'van': {
      rrect(ctx, -54, -50, 106, 44, 11, color);
      rrect(ctx, -46, -44, 20, 14, 4, GLASS, false);
      rrect(ctx, -22, -44, 20, 14, 4, GLASS, false);
      rrect(ctx, 6, -44, 34, 16, 5, GLASS, false);
      driver(ctx, 22, -35);
      ctx.fillStyle = accent;
      ctx.fillRect(-53, -24, 104, 6);
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        circle(ctx, -28 + Math.cos(a) * 5, -13 + Math.sin(a) * 5, 4, '#ff70a6');
      }
      circle(ctx, -28, -13, 3, '#ffd60a');
      circle(ctx, 48, -18, 4, '#ffe680', true);
      break;
    }
    case 'muscle': {
      rrect(ctx, -60, -36, 12, 4, 1, accent);
      ctx.beginPath(); ctx.moveTo(-53, -33); ctx.lineTo(-53, -24); ctx.stroke();
      poly(ctx, [-57, -24, -30, -28, -18, -43, 14, -43, 30, -28, 57, -22, 57, -6, -57, -6], color);
      poly(ctx, [-14, -40, 12, -40, 24, -29, -24, -29], GLASS, false);
      driver(ctx, -2, -33);
      ctx.fillStyle = accent;
      ctx.fillRect(-56, -19, 112, 4);
      ctx.fillRect(30, -26, 24, 3);
      circle(ctx, 52, -16, 3.5, '#ffe680', true);
      rrect(ctx, -63, -11, 9, 4, 2, '#888', false);
      break;
    }
    case 'rocket': {
      if (flame) {
        const f = 18 + Math.random() * 14;
        poly(ctx, [-56, -26, -56 - f, -18, -56, -10], '#ffd166', false);
        poly(ctx, [-56, -23, -56 - f * 0.6, -18, -56, -13], '#ef476f', false);
      }
      poly(ctx, [-56, -30, -64, -52, -42, -30], accent);
      ctx.beginPath();
      ctx.moveTo(-56, -7); ctx.lineTo(-56, -30);
      ctx.quadraticCurveTo(-20, -48, 20, -36);
      ctx.quadraticCurveTo(52, -28, 62, -13);
      ctx.lineTo(56, -6); ctx.closePath();
      ctx.fillStyle = color; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(-2, -36, 16, 9, 0, Math.PI, 0); ctx.fillStyle = GLASS; ctx.fill(); ctx.stroke();
      driver(ctx, -2, -36);
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.moveTo(-50, -20); ctx.lineTo(50, -18); ctx.lineTo(48, -14); ctx.lineTo(-50, -15); ctx.fill();
      break;
    }
    case 'taxi': {
      poly(ctx, [-56, -8, -56, -27, -30, -29, -19, -46, 17, -46, 29, -29, 56, -26, 56, -8], color);
      poly(ctx, [-15, -43, -1, -43, -1, -30, -24, -30], GLASS, false);
      poly(ctx, [3, -43, 14, -43, 23, -30, 3, -30], GLASS, false);
      driver(ctx, 11, -35);
      // roof sign
      rrect(ctx, -12, -54, 22, 8, 2, '#fff3b0');
      ctx.fillStyle = OUT;
      ctx.font = 'bold 6px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TAXI', -1, -48);
      // checker stripe
      for (let i = 0; i < 14; i++) {
        ctx.fillStyle = i % 2 ? accent : '#ffffff';
        ctx.fillRect(-55 + i * 8, -21, 8, 4);
        ctx.fillStyle = i % 2 ? '#ffffff' : accent;
        ctx.fillRect(-55 + i * 8, -17, 8, 4);
      }
      fender(ctx, -34, color); fender(ctx, 34, color);
      circle(ctx, 52, -20, 3.5, '#ffe680', true);
      rrect(ctx, -58, -25, 4, 7, 1, '#ff5555', false);
      break;
    }
    case 'icecream': {
      // cab
      poly(ctx, [30, -6, 30, -40, 44, -40, 58, -22, 58, -6], color);
      poly(ctx, [36, -36, 43, -36, 53, -23, 36, -23], GLASS, false);
      driver(ctx, 42, -28);
      // box
      rrect(ctx, -57, -50, 92, 44, 8, '#fff8f0');
      rrect(ctx, -46, -42, 40, 16, 3, '#5a3e36', false);
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 ? '#ffffff' : accent;
        ctx.fillRect(-48 + i * 8.8, -45, 8.8, 6);
      }
      ctx.fillStyle = color;
      ctx.fillRect(-56, -20, 90, 10);
      const sprinkles = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93'];
      for (let i = 0; i < 9; i++) {
        ctx.fillStyle = sprinkles[i % 5];
        ctx.fillRect(-50 + i * 9.5, -17 + (i % 2) * 3, 4, 1.8);
      }
      // giant cone on the roof
      ctx.lineWidth = 2;
      circle(ctx, 12, -62, 8, color, true);
      poly(ctx, [4, -60, 20, -60, 12, -48], '#e9b872');
      circle(ctx, 12, -71, 2.5, '#e63946', true);
      ctx.lineWidth = 2.5;
      circle(ctx, 54, -14, 3.5, '#ffe680', true);
      break;
    }
    case 'police': {
      poly(ctx, [-57, -8, -57, -26, -30, -29, -18, -44, 14, -44, 28, -29, 57, -24, 57, -8], color);
      ctx.fillStyle = accent;
      ctx.fillRect(-56, -14, 112, 6);
      ctx.fillRect(-26, -27, 50, 19);
      poly(ctx, [-14, -41, -2, -41, -2, -30, -23, -30], GLASS, false);
      poly(ctx, [2, -41, 12, -41, 22, -30, 2, -30], GLASS, false);
      driver(ctx, 8, -34);
      // gold star badge
      ctx.fillStyle = '#ffd60a';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 2.6 : 6;
        ctx.lineTo(-2 + Math.cos(a) * r, -19 + Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill();
      // flashing light bar
      const on = Math.floor(performance.now() / 180) % 2 === 0;
      rrect(ctx, -16, -51, 12, 7, 2, on ? '#ff1f3d' : '#7a1020');
      rrect(ctx, -2, -51, 12, 7, 2, on ? '#1f3a7a' : '#2f8cff');
      fender(ctx, -34, accent); fender(ctx, 34, accent);
      circle(ctx, 53, -18, 3.5, '#ffe680', true);
      rrect(ctx, -59, -24, 4, 7, 1, '#ff5555', false);
      break;
    }
    case 'firetruck': {
      // ladder on top
      ctx.strokeStyle = '#e9ecef'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-56, -49); ctx.lineTo(20, -55); ctx.moveTo(-56, -56); ctx.lineTo(20, -62);
      for (let i = 0; i < 7; i++) { ctx.moveTo(-50 + i * 11, -49.5 - i * 0.9); ctx.lineTo(-50 + i * 11, -56.5 - i * 0.9); }
      ctx.stroke();
      ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
      rrect(ctx, -58, -44, 80, 38, 4, color);
      poly(ctx, [20, -6, 20, -48, 46, -48, 57, -27, 57, -6], color);
      poly(ctx, [25, -44, 44, -44, 52, -28, 25, -28], GLASS, false);
      driver(ctx, 34, -33);
      ctx.fillStyle = accent; ctx.fillRect(-57, -22, 113, 5);
      rrect(ctx, -50, -40, 20, 14, 2, '#adb5bd'); rrect(ctx, -26, -40, 20, 14, 2, '#adb5bd');
      circle(ctx, 8, -32, 8, '#f1faee', true); circle(ctx, 8, -32, 4, color);
      const lit = Math.floor(performance.now() / 160) % 2 === 0;
      rrect(ctx, 26, -55, 14, 7, 3, lit ? '#48cae4' : '#023e8a');
      fender(ctx, -34, '#9d0208'); fender(ctx, 34, '#9d0208');
      circle(ctx, 53, -17, 3.5, '#ffe680', true);
      break;
    }
    case 'hotrod': {
      // open engine with pipes
      rrect(ctx, 14, -38, 24, 14, 2, '#adb5bd');
      for (let i = 0; i < 3; i++) rrect(ctx, 16 + i * 7, -46, 5, 9, 1, '#e9ecef');
      poly(ctx, [-30, -24, -25, -50, 4, -50, 10, -24], color);
      poly(ctx, [-21, -28, -18, -45, 0, -45, 4, -28], GLASS, false);
      driver(ctx, -8, -35);
      poly(ctx, [-56, -27, 8, -27, 58, -22, 60, -9, -56, -9], color);
      // painted flames
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.moveTo(59, -20); ctx.lineTo(20, -23); ctx.lineTo(34, -19); ctx.lineTo(-14, -21); ctx.lineTo(22, -15); ctx.lineTo(-6, -13); ctx.lineTo(59, -10); ctx.fill();
      ctx.fillStyle = '#ffd60a';
      ctx.beginPath(); ctx.moveTo(59, -18); ctx.lineTo(34, -18.5); ctx.lineTo(42, -16); ctx.lineTo(18, -15); ctx.lineTo(59, -12); ctx.fill();
      ctx.strokeStyle = '#ced4da'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(14, -10); ctx.lineTo(-58, -10); ctx.stroke();
      ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
      circle(ctx, 57, -22, 4, '#ffe680', true);
      break;
    }
    case 'monster': {
      ctx.strokeStyle = '#555b66'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-34, -6); ctx.lineTo(-16, -28); ctx.moveTo(34, -6); ctx.lineTo(16, -28); ctx.stroke();
      ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
      poly(ctx, [-56, -28, -58, -44, -14, -46, -8, -62, 20, -62, 32, -46, 58, -42, 58, -28], color);
      poly(ctx, [-5, -47, -2, -58, 17, -58, 25, -47], GLASS, false);
      driver(ctx, 9, -51);
      // zigzag stripe
      ctx.strokeStyle = accent; ctx.lineWidth = 4;
      ctx.beginPath(); for (let i = 0; i < 13; i++) ctx.lineTo(-52 + i * 8.6, i % 2 ? -40 : -33); ctx.stroke();
      ctx.strokeStyle = OUT; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-18, -46); ctx.lineTo(-18, -64); ctx.lineTo(-8, -64); ctx.stroke();
      ctx.lineWidth = 2.5;
      for (const x of [-16, -9]) circle(ctx, x, -67, 3.5, '#ffe680', true);
      circle(ctx, 54, -36, 4, '#ffe680', true);
      // oversized wheels: raised so the bottoms still touch the ground
      drawWheel(ctx, -35, -7, spin * 0.7, 22);
      drawWheel(ctx, 35, -7, spin * 0.7, 22);
      ctx.restore();
      return;
    }
    case 'dino': {
      // spikes, tail, body and a chomping head
      const jaw = flame ? 4 + Math.abs(Math.sin(performance.now() / 90)) * 5 : 3;
      for (let i = 0; i < 5; i++) poly(ctx, [-44 + i * 13, -33 - i * 1.5, -38 + i * 13, -47 - i * 2, -31 + i * 13, -35 - i * 1.5], accent);
      poly(ctx, [-70, -36, -46, -34, 14, -40, 24, -58, 36, -62, 40, -30, 50, -22, 48, -7, -52, -7, -56, -22], color);
      poly(ctx, [34, -42, 62, -42 + jaw, 56, -35 + jaw, 34, -32], color);
      poly(ctx, [28, -62, 58, -58, 66, -46, 32, -42], color);
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(42 + i * 6, -44); ctx.lineTo(45 + i * 6, -38); ctx.lineTo(48 + i * 6, -45); ctx.fill(); }
      circle(ctx, 40, -54, 5, '#fff', true); circle(ctx, 42, -54, 2.2, OUT);
      circle(ctx, 60, -53, 1.5, OUT);
      ctx.beginPath(); ctx.ellipse(-4, -36, 15, 13, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = GLASS; ctx.fill(); ctx.stroke();
      driver(ctx, -4, -38);
      poly(ctx, [-44, -9, -36, -20, 34, -20, 42, -9], '#d8f3a8', false);
      for (const [x, y] of [[-28, -27], [12, -28], [30, -30]]) circle(ctx, x, y, 3.2, '#1f7a4d');
      break;
    }
    case 'ufo': {
      const now = performance.now() / 200;
      // glow under the saucer
      ctx.fillStyle = 'rgba(0,245,212,0.25)';
      ctx.beginPath(); ctx.ellipse(0, -6, 50, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -30, 26, Math.PI, 0); ctx.closePath(); ctx.fillStyle = 'rgba(168,220,255,0.85)'; ctx.fill(); ctx.stroke();
      // little green driver
      circle(ctx, 0, -40, 8, '#80ed99', true);
      ctx.fillStyle = OUT;
      ctx.beginPath(); ctx.ellipse(-2, -41, 2, 3.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(4, -41, 2, 3.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, -22, 62, 14, 0, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, -28, 40, 6, 0, 0, Math.PI * 2); ctx.fillStyle = '#e7ebff'; ctx.fill();
      for (let i = 0; i < 7; i++) circle(ctx, -48 + i * 16, -19 + (i % 6 ? 2 : 0), 3.4, ['#ffd60a', accent, '#ff5d8f'][Math.floor(now + i) % 3]);
      break;
    }
  }
  drawWheel(ctx, -34, 0, spin);
  drawWheel(ctx, 34, 0, spin);
  ctx.restore();
}
