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
  }
  drawWheel(ctx, -34, 0, spin);
  drawWheel(ctx, 34, 0, spin);
  ctx.restore();
}
