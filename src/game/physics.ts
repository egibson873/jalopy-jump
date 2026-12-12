import type { Track } from './track';

/**
 * Car physics: the car is 3 particles (rear wheel, front wheel, roof) held rigid by
 * distance constraints, solved with position-based dynamics. Simple, stable, and cheap
 * enough to run many cars at 240 Hz on a tablet.
 */
export const G = 1400; // gravity, px/s^2
export const WHEEL_R = 15;
export const ROOF_R = 11;
export const WHEEL_X = 34;
export const ROOF = { x: -2, y: -34 };
export const AIR_DAMP = 2.5; // how fast air spin dies away when you let go
const COAST_DECEL = 280; // slowing down when off the gas
const ITER = 6;
/** Nothing on wheels goes faster than this, boosted or not. Tracks are built so this speed is still safe. */
export const HARD_V = 1450;
const PERFECT_ANGLE = 0.24; // how parallel to the ground (radians) a landing must be to count as perfect
const PERFECT_MIN_AIR = 0.4; // little hops don't count
const TAU = Math.PI * 2;

export interface PhysStats { topSpeed: number; accel: number; spinMax: number; spinAccel: number }

interface P { x: number; y: number; vx: number; vy: number; ox: number; oy: number; w: number; r: number }

export interface Landing { air: number; rot: number; flips: number; bad: boolean }
export interface StepEvents { landed?: Landing; crashed?: boolean; tookOff?: boolean; perfect?: boolean }

export class CarBody {
  ps: P[] = [];
  private cons: [number, number, number][] = [];
  contact = [false, false];
  since = [1, 1];
  private gn = [{ x: 0, y: -1 }, { x: 0, y: -1 }];
  angle = 0; // unwrapped (keeps counting past 2π so flips can be measured)
  private raw = 0;
  airTime = 0;
  airRot = 0;
  airborne = false;
  crashed = false;
  wheelSpin = 0;
  private landT = 0;
  private perfT = 0;
  /** Seconds of nitro left, and how strong it is (0.2 = 20% more top speed). */
  boostT = 0;
  boostPow = 0;
  /** Super Nitro power-up makes every boost last longer. */
  boostScale = 1;
  private kick = 0;
  /** Gyro power-up: ground angle to level out to while off the gas in the air. */
  assist: number | null = null;

  constructor(x: number, y: number, ang = 0) {
    this.reset(x, y, ang);
  }

  /** Place the car with its axle centre at (x, y). */
  reset(x: number, y: number, ang = 0) {
    const c = Math.cos(ang), s = Math.sin(ang);
    const local = [{ x: -WHEEL_X, y: 0 }, { x: WHEEL_X, y: 0 }, ROOF];
    this.ps = local.map((l, i) => ({
      x: x + l.x * c - l.y * s,
      y: y + l.x * s + l.y * c,
      vx: 0, vy: 0, ox: 0, oy: 0,
      w: i < 2 ? 1 : 1.4,
      r: i < 2 ? WHEEL_R : ROOF_R,
    }));
    const d = (a: number, b: number) => Math.hypot(local[a].x - local[b].x, local[a].y - local[b].y);
    this.cons = [[0, 1, d(0, 1)], [0, 2, d(0, 2)], [1, 2, d(1, 2)]];
    this.angle = ang; this.raw = ang;
    this.airTime = 0; this.airRot = 0; this.airborne = false; this.crashed = false;
    this.contact = [false, false]; this.since = [1, 1]; this.landT = 0;
    this.perfT = 0; this.boostT = 0; this.boostPow = 0; this.kick = 0; this.assist = null;
  }

  /** Fire the nitro. Boosts earned while one is still burning add together. */
  addBoost(time: number, pow: number) {
    this.boostPow = Math.min(0.6, (this.boostT > 0 ? this.boostPow : 0) + pow);
    this.boostT = Math.min(5, this.boostT + time * this.boostScale);
    this.kick = Math.max(this.kick, 450 * pow);
  }

  get cx() { return (this.ps[0].x + this.ps[1].x + this.ps[2].x) / 3; }
  get cy() { return (this.ps[0].y + this.ps[1].y + this.ps[2].y) / 3; }
  get vx() { return (this.ps[0].vx + this.ps[1].vx + this.ps[2].vx) / 3; }
  get vy() { return (this.ps[0].vy + this.ps[1].vy + this.ps[2].vy) / 3; }
  get axleX() { return (this.ps[0].x + this.ps[1].x) / 2; }
  get axleY() { return (this.ps[0].y + this.ps[1].y) / 2; }
  get rawAngle() { return Math.atan2(this.ps[1].y - this.ps[0].y, this.ps[1].x - this.ps[0].x); }
  get grounded() { return this.since[0] < 0.05 || this.since[1] < 0.05; }

  private com() {
    let mx = 0, my = 0, m = 0;
    for (const p of this.ps) { const pm = 1 / p.w; mx += p.x * pm; my += p.y * pm; m += pm; }
    return { x: mx / m, y: my / m };
  }

  /** Angular velocity (rad/s, positive = clockwise on screen = nose down). */
  angVel(): number {
    const c = this.com();
    let num = 0, den = 0;
    for (const p of this.ps) {
      const m = 1 / p.w, rx = p.x - c.x, ry = p.y - c.y;
      num += m * (rx * p.vy - ry * p.vx);
      den += m * (rx * rx + ry * ry);
    }
    return num / den;
  }

  step(dt: number, gas: boolean, st: PhysStats, track: Track): StepEvents {
    const ev: StepEvents = {};
    const ps = this.ps;
    for (const p of ps) p.vy += track.gravity * dt;
    const boosting = this.boostT > 0;
    if (boosting) this.boostT -= this.grounded ? dt : dt * 0.35;

    if (this.grounded) {
      // Drive along the ground tangent.
      let tx = 0, ty = 0;
      for (let i = 0; i < 2; i++) if (this.since[i] < 0.05) { tx += -this.gn[i].y; ty += this.gn[i].x; }
      const tl = Math.hypot(tx, ty) || 1;
      tx /= tl; ty /= tl;
      const vt = this.vx * tx + this.vy * ty;
      let dv = 0;
      const top = boosting ? Math.max(st.topSpeed, Math.min(HARD_V, st.topSpeed * (1 + this.boostPow))) : st.topSpeed;
      const accel = boosting ? st.accel * (1.4 + this.boostPow) : st.accel;
      if (this.kick > 0) { dv = Math.max(0, Math.min(this.kick, top - vt)); this.kick = 0; }
      if (gas) {
        if (vt + dv < top) dv += Math.min(accel * dt, top - vt - dv);
      } else {
        const dec = COAST_DECEL * dt;
        dv += vt > 0 ? -Math.min(dec, vt) : Math.min(dec, -vt);
      }
      const cap = Math.min(HARD_V, top * 1.2);
      if (vt > cap) dv -= (vt - cap) * 2 * dt;
      for (const p of ps) { p.vx += tx * dv; p.vy += ty * dv; }
    } else {
      // In the air: holding gas spins the car backwards (nose up).
      const w = this.angVel();
      let w2 = w;
      // Spin control only kicks in after a moment of real air, so tiny hops over bumps don't flip you.
      if (gas && this.airTime > 0.1) { if (w > -st.spinMax) w2 = Math.max(w - st.spinAccel * dt, -st.spinMax); }
      else if (this.assist !== null && this.airTime > 0.1) {
        const want = Math.max(-9, Math.min(9, wrap(this.assist - this.raw) * 7));
        w2 = w + (want - w) * Math.min(1, dt * 12);
      } else w2 = w * Math.exp(-AIR_DAMP * dt);
      const dw = w2 - w;
      if (dw !== 0) {
        const c = this.com();
        for (const p of ps) { const rx = p.x - c.x, ry = p.y - c.y; p.vx += -dw * ry; p.vy += dw * rx; }
      }
    }

    for (const p of ps) { p.ox = p.x; p.oy = p.y; p.x += p.vx * dt; p.y += p.vy * dt; }

    const hit = [false, false];
    const nacc = [{ x: 0, y: 0 }, { x: 0, y: 0 }];
    let roof = false;
    for (let it = 0; it < ITER; it++) {
      for (const [i, j, rest] of this.cons) {
        const a = ps[i], b = ps[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 1e-6;
        const k = (d - rest) / d / (a.w + b.w);
        a.x += dx * k * a.w; a.y += dy * k * a.w;
        b.x -= dx * k * b.w; b.y -= dy * k * b.w;
      }
      for (let i = 0; i < 3; i++) {
        const n = collide(ps[i], track);
        if (!n) continue;
        if (i === 2) roof = true;
        else if (n.y < -0.35 * Math.hypot(n.x, n.y)) { hit[i] = true; nacc[i].x += n.x; nacc[i].y += n.y; }
      }
    }
    for (const p of ps) { p.vx = (p.x - p.ox) / dt; p.vy = (p.y - p.oy) / dt; }

    for (let i = 0; i < 2; i++) {
      this.contact[i] = hit[i];
      if (hit[i]) {
        this.since[i] = 0;
        const l = Math.hypot(nacc[i].x, nacc[i].y) || 1;
        this.gn[i] = { x: nacc[i].x / l, y: nacc[i].y / l };
      } else this.since[i] += dt;
    }

    const r = this.rawAngle;
    let d = r - this.raw;
    if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU;
    this.angle += d;
    this.raw = r;

    const anyHit = hit[0] || hit[1];
    // Suspension: soak up the spin a hard landing would cause.
    if (anyHit && this.airborne) this.landT = 0.25;
    if (this.landT > 0) {
      this.landT -= dt;
      if (anyHit) {
        const w = this.angVel();
        const dw = w * (Math.exp(-16 * dt) - 1);
        const c = this.com();
        for (const p of ps) { const rx = p.x - c.x, ry = p.y - c.y; p.vx += -dw * ry; p.vy += dw * rx; }
      }
    }
    if (roof && !this.crashed) { this.crashed = true; ev.crashed = true; }
    if (!anyHit) {
      this.airTime += dt;
      this.airRot += d;
      if (!this.airborne && this.airTime > 0.08) { this.airborne = true; ev.tookOff = true; }
    } else {
      if (this.airborne) {
        const flips = Math.floor((Math.abs(this.airRot) + 0.75) / TAU);
        // Is the roof side facing away from the ground we landed on?
        const ux = Math.sin(r), uy = -Math.cos(r);
        const gi = hit[0] ? 0 : 1;
        const dot = ux * this.gn[gi].x + uy * this.gn[gi].y;
        const bad = dot < -0.1; // more than ~95° off: you landed on your roof or side
        ev.landed = { air: this.airTime, rot: this.airRot, flips, bad };
        if (!bad && !this.crashed) {
          if (flips > 0) this.addBoost(0.9 + 0.6 * flips, 0.12 + 0.08 * flips);
          const ground = Math.atan2(this.gn[gi].x, -this.gn[gi].y);
          if (this.airTime > PERFECT_MIN_AIR && Math.abs(wrap(r - ground)) < PERFECT_ANGLE) this.perfT = 0.15;
        }
        if (bad && !this.crashed) { this.crashed = true; ev.crashed = true; }
      }
      this.airborne = false; this.airTime = 0; this.airRot = 0;
    }

    // Perfect landing: level with the ground and every wheel down at (almost) the same moment.
    if (this.perfT > 0) {
      this.perfT -= dt;
      if (this.crashed) this.perfT = 0;
      else if (this.since[0] < 0.03 && this.since[1] < 0.03) { this.perfT = 0; ev.perfect = true; this.addBoost(1.2, 0.18); }
    }

    const hx = Math.cos(r), hy = Math.sin(r);
    const vAlong = this.vx * hx + this.vy * hy;
    if (anyHit) this.wheelSpin += (vAlong / WHEEL_R) * dt;
    else if (gas) this.wheelSpin += 30 * dt;
    return ev;
  }
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Push a particle out of the track. Returns the summed push direction, or null if no contact. */
function collide(p: P, track: Track): { x: number; y: number } | null {
  const segs = track.segsAt(p.x);
  let nx = 0, ny = 0, any = false;
  for (const s of segs) {
    const ex = s.bx - s.ax, ey = s.by - s.ay;
    const l2 = ex * ex + ey * ey;
    let t = ((p.x - s.ax) * ex + (p.y - s.ay) * ey) / l2;
    if (t < 0) t = 0; else if (t > 1) t = 1;
    const qx = s.ax + ex * t, qy = s.ay + ey * t;
    const dx = p.x - qx, dy = p.y - qy;
    const side = dx * s.nx + dy * s.ny;
    if (side < 0) {
      // Centre slipped just behind the surface: push straight out along the normal.
      if (t > 0 && t < 1 && -side < p.r) {
        const push = p.r - side;
        p.x += s.nx * push; p.y += s.ny * push;
        nx += s.nx; ny += s.ny; any = true;
      }
      continue;
    }
    const d2 = dx * dx + dy * dy;
    if (d2 >= p.r * p.r) continue;
    const d = Math.sqrt(d2);
    const ux = d > 1e-6 ? dx / d : s.nx, uy = d > 1e-6 ? dy / d : s.ny;
    p.x += ux * (p.r - d); p.y += uy * (p.r - d);
    nx += ux; ny += uy; any = true;
  }
  return any ? { x: nx, y: ny } : null;
}
