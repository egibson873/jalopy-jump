import { Track, ThemeId } from './track';
import { G, HARD_V } from './physics';
import { mulberry32, Rng, range } from '../core/rng';

/** Speeds used to size jumps: gaps must be clearable by the slowest car, landings long enough for the fastest. */
export const V_SLOW = 690;
export const V_FAST = HARD_V; // a maxed car with the nitro burning
const D2R = Math.PI / 180;

export function launchSpeed(v: number, rise: number, g = G) {
  return Math.sqrt(Math.max(3600, v * v - 2 * g * rise));
}

/** Horizontal distance flown when launched at speed v and angle lipDeg, landing `drop` px lower. */
export function jumpRange(v: number, lipDeg: number, drop: number, g = G) {
  const a = lipDeg * D2R;
  const vx = v * Math.cos(a), vy = v * Math.sin(a);
  const disc = Math.max(0, vy * vy + 2 * g * drop);
  return (vx * (vy + Math.sqrt(disc))) / g;
}

export class TrackBuilder {
  x = 0;
  y = 0;
  noGapUntil = 0;
  /** Slowest and fastest speeds this track has to work for. Endless tunes these to the player's car. */
  vSlow = V_SLOW;
  vFast = V_FAST;
  constructor(public t: Track) {}

  /** How far a car at speed v flies off a ramp (rise, lip) landing `drop` lower. */
  fly(v: number, rise: number, lip: number, drop: number, k = 1) {
    return jumpRange(launchSpeed(v, rise, this.t.gravity) * k, lip, drop, this.t.gravity);
  }
  launch(rise: number) { return launchSpeed(this.vSlow, rise, this.t.gravity) * 0.96; }

  start(x: number, y: number) { this.t.beginPiece(x, y); this.x = x; this.y = y; return this; }

  /** Lay ground for `len` px; f(u) gives the height offset (down = +) for u in 0..1. */
  path(len: number, f: (u: number) => number, step = 14) {
    const x0 = this.x, y0 = this.y;
    const n = Math.max(1, Math.ceil(len / step));
    for (let i = 1; i <= n; i++) { const u = i / n; this.t.addPoint(x0 + len * u, y0 + f(u)); }
    this.x = x0 + len; this.y = y0 + f(1);
    return this;
  }
  flat(len: number) { return this.path(len, () => 0, 40); }
  slope(len: number, dy: number) { return this.path(len, (u) => dy * u, 40); }
  ease(len: number, dy: number) { return this.path(len, (u) => (dy * (1 - Math.cos(Math.PI * u))) / 2); }
  hills(count: number, wave: number, amp: number) {
    return this.path(count * wave, (u) => (-amp * (1 - Math.cos(2 * Math.PI * count * u))) / 2, 12);
  }
  /** Curved kicker ramp that ends at angle lipDeg. */
  ramp(len: number, rise: number, lipDeg: number) {
    const k = Math.max(1.3, (Math.tan(lipDeg * D2R) * len) / rise);
    return this.path(len, (u) => -rise * Math.pow(u, k), 10);
  }
  /** Downhill that starts steep and flattens out — a soft place to land. */
  landing(len: number, dy: number) { return this.path(len, (u) => dy * (1 - (1 - u) * (1 - u))); }
  gap(width: number, drop: number) {
    this.t.endPiece();
    this.x += width; this.y += drop;
    this.t.beginPiece(this.x, this.y);
    return this;
  }
  sign(text: string, dx = 0) { this.t.signs.push({ x: this.x + dx, text }); return this; }

  coinsOver(x0: number, x1: number, n: number, h = 48) {
    for (let i = 0; i < n; i++) {
      const x = n === 1 ? (x0 + x1) / 2 : x0 + ((x1 - x0) * i) / (n - 1);
      const sy = this.t.surfaceY(x);
      if (sy !== null) this.t.coins.push({ x, y: sy - h, taken: false });
    }
  }
  /** Coins along the flight path of a car leaving a lip at (x0, yLip). */
  coinArc(x0: number, yLip: number, v: number, lipDeg: number, n: number, dx = 65) {
    const a = lipDeg * D2R, vx = v * Math.cos(a), vy = -v * Math.sin(a);
    for (let i = 1; i <= n; i++) {
      const t = (i * dx) / vx;
      const x = x0 + vx * t, y = yLip - 30 + vy * t + 0.5 * this.t.gravity * t * t;
      const sy = this.t.surfaceY(x);
      if (sy !== null && y > sy - 40) break;
      this.t.coins.push({ x, y, taken: false });
    }
  }
  finish(len = 800) {
    this.flat(Math.max(250, this.noGapUntil - this.x));
    this.t.finishX = this.x;
    this.flat(len);
    this.t.endPiece();
  }
}

/** air: lots of big flip jumps. wild: nearly everything is a jump (endless and chase). */
export interface GenStyle { air?: boolean; wild?: boolean }
type Feat = (b: TrackBuilder, r: Rng, d: number, s: GenStyle) => void;

/** Safe ground before a jump. Long stretches get little hills and coins so they aren't boring. */
function runUp(b: TrackBuilder, r: Rng, min: number) {
  const spare = b.noGapUntil - b.x - min;
  if (spare > 500) {
    b.flat(100);
    const n = Math.floor((spare - 100) / 420), x0 = b.x;
    if (n > 0) { b.hills(n, 420, range(r, 14, 26)); b.coinsOver(x0 + 60, b.x - 60, n * 2, 50); }
  }
  b.flat(Math.max(min, b.noGapUntil - b.x));
}

const rolling: Feat = (b, r, d) => {
  const n = 2 + Math.floor(r() * 3);
  const x0 = b.x;
  b.hills(n, range(r, 440, 600), range(r, 15, 32) + d * 16);
  if (r() < 0.65) b.coinsOver(x0 + 60, b.x - 60, n * 3, 50);
};
const climb: Feat = (b, r, d) => {
  const h = range(r, 80, 150 + 120 * d);
  b.ease(range(r, 420, 640), -h);
  const x0 = b.x;
  b.flat(range(r, 160, 300));
  b.coinsOver(x0 + 20, b.x - 20, 4);
  b.ease(range(r, 420, 640), h * range(r, 0.7, 1.2));
};
const bumps: Feat = (b, r, d) => { b.hills(4 + Math.floor(r() * 4), range(r, 130, 170), 6 + 5 * d); };
const stepDown: Feat = (b, r) => { b.ease(range(r, 280, 420), range(r, 90, 220)); b.flat(range(r, 100, 200)); };
const tableTop: Feat = (b, r) => {
  b.flat(180);
  b.ramp(range(r, 220, 260), range(r, 45, 70), range(r, 18, 26));
  const x0 = b.x;
  b.flat(range(r, 220, 340));
  b.coinsOver(x0 + 30, b.x - 30, 3, 44);
  b.ease(range(r, 320, 420), range(r, 60, 140));
};
const valley: Feat = (b, r) => {
  const h = range(r, 90, 190);
  const x0 = b.x;
  b.ease(range(r, 320, 440), h);
  b.ease(range(r, 320, 440), -h * range(r, 0.55, 0.95));
  b.coinsOver(x0 + 100, b.x - 100, 5, 46);
  b.flat(140);
};
const gapJump: Feat = (b, r, d) => {
  runUp(b, r, 260);
  const rise = range(r, 30, 50), lip = range(r, 16, 24);
  b.ramp(range(r, 210, 260), rise, lip);
  const xl = b.x, yl = b.y;
  const drop = range(r, 10, 50 + 110 * d);
  const w = Math.max(70, b.fly(b.vSlow, rise, lip, drop, 0.9) * range(r, 0.3, 0.42 + 0.25 * d));
  b.gap(w, drop);
  const landDy = range(r, 40, 90);
  b.landing(300, landDy);
  b.coinArc(xl, yl, b.launch(rise), lip, 6);
  b.noGapUntil = xl + b.fly(b.vFast, rise, lip, drop + landDy) + 260;
};
/** Shared by the big jumps: a gap, then a long downhill sized so even the fastest car lands on the slope. */
function flyOut(b: TrackBuilder, r: Rng, d: number, rise: number, lip: number, drop: number, steep: number) {
  const xl = b.x, yl = b.y;
  const w = Math.max(60, b.fly(b.vSlow, rise, lip, drop, 0.9) * range(r, 0.22, 0.34 + 0.2 * d));
  b.gap(w, drop);
  const far = b.fly(b.vFast, rise, lip, drop + 200) - w;
  const landLen = Math.min(2300, Math.max(range(r, 600, 760), far + 120));
  const landDy = landLen * range(r, 0.24, 0.3) * steep;
  b.landing(landLen, landDy);
  b.coinArc(xl, yl, b.launch(rise), lip, 8, 70);
  b.noGapUntil = xl + b.fly(b.vFast, rise, lip, drop + landDy) + 260;
}
const bigDrop: Feat = (b, r, d, s) => {
  runUp(b, r, 320);
  const rise = range(r, 50, 75), lip = range(r, 30, 40);
  b.ramp(range(r, 240, 290), rise, lip);
  flyOut(b, r, d, rise, lip, range(r, 280, 420 + 260 * d) * (s.air ? 1.6 : 1), s.air ? 1.3 : 1);
};
/** Dive into a dip, then rocket off a tall steep kicker: the best spot for multi-flips. */
const megaJump: Feat = (b, r, d) => {
  runUp(b, r, 260);
  b.ease(range(r, 340, 440), range(r, 90, 150));
  b.flat(120);
  const rise = range(r, 100, 135), lip = range(r, 40, 47);
  b.ramp(range(r, 360, 420), rise, lip);
  flyOut(b, r, d, rise, lip, range(r, 420, 560 + 240 * d), 1.2);
};
/** Hop, hop, hop down a staircase of platforms. */
const stairs: Feat = (b, r, d) => {
  runUp(b, r, 260);
  const n = 2 + Math.floor(r() * (1 + 2 * Math.min(1, d)));
  for (let i = 0; i < n; i++) {
    const w = range(r, 75, 100 + 30 * d), drop = range(r, 45, 70);
    b.gap(w, drop);
    const x0 = b.x;
    b.flat(Math.max(420, b.fly(b.vFast, 0, 0, drop) - w + 200));
    b.coinsOver(x0 + 120, b.x - 120, 3, 50);
  }
};

const FEATS: [Feat, (d: number, s: GenStyle) => number][] = [
  [rolling, () => 3],
  [climb, () => 2],
  [bumps, (d) => 1 + d],
  [stepDown, () => 1.4],
  [tableTop, () => 1.5],
  [valley, () => 1.4],
  [gapJump, (d, s) => (s.wild ? 5 : 0.8 + 3 * d)],
  [bigDrop, (d, s) => (s.wild ? 7 : s.air ? 6 : 0.7 + 1.6 * d)],
  [megaJump, (d, s) => (s.wild ? 7 : s.air ? 2 : 0.9 * d)],
  [stairs, (d, s) => (s.wild ? 4 : 1.2 * d)],
];

export function addFeature(b: TrackBuilder, r: Rng, d: number, s: GenStyle = {}) {
  const ws = FEATS.map((f) => f[1](d, s));
  let x = r() * ws.reduce((a, c) => a + c, 0);
  for (let i = 0; i < FEATS.length; i++) {
    x -= ws[i];
    if (x <= 0) { FEATS[i][0](b, r, d, s); return FEATS[i][0].name; }
  }
  FEATS[0][0](b, r, d, s);
  return FEATS[0][0].name;
}

export interface CourseSpec { seed: number; difficulty: number; length: number; theme: ThemeId; style?: GenStyle; custom?: (b: TrackBuilder) => void; airCoinsOnly?: boolean }

export function buildCourse(spec: CourseSpec): Track {
  const t = new Track();
  t.theme = spec.theme;
  const b = new TrackBuilder(t);
  b.start(-500, 0).flat(1100);
  if (spec.custom) spec.custom(b);
  else {
    const r = mulberry32(spec.seed);
    const style = spec.style ?? {};
    // "Air" courses guarantee a big flip jump every other feature.
    for (let i = 0; b.x < spec.length; i++) {
      if (style.air && i % 2 === 1) bigDrop(b, r, spec.difficulty, style);
      else addFeature(b, r, spec.difficulty, style);
    }
  }
  b.finish();
  if (spec.airCoinsOnly) t.coins = t.coins.filter((c) => { const sy = t.surfaceY(c.x); return sy === null || sy - c.y > 90; });
  return t;
}

/** Keeps generating track ahead of the car forever, getting harder with distance. */
export class EndlessGenerator {
  private b: TrackBuilder;
  private r: Rng;
  constructor(public track: Track, seed: number, private startDifficulty = 0.1, private style: GenStyle = {}, topSpeed?: number) {
    this.r = mulberry32(seed);
    this.b = new TrackBuilder(track);
    if (topSpeed) {
      // Size the jumps to the car being driven, so endless stays challenging in a fast one.
      this.b.vSlow = Math.max(V_SLOW, topSpeed * 0.95);
      this.b.vFast = Math.min(V_FAST, topSpeed * 1.6);
    }
    this.b.start(-500, 0).flat(1200);
  }
  ensure(x: number) {
    while (this.b.x < x + 3500) {
      const wild = this.style.wild;
      const d = Math.min(wild ? 1.25 : 1, this.startDifficulty + Math.max(0, this.b.x - 1500) / (wild ? 30000 : 45000));
      const x = this.b.x;
      this.log.push({ x, name: addFeature(this.b, this.r, d, this.style) });
    }
  }
  // ---- helpers for tools/terrain.ts ----
  private log: { x: number; name: string }[] = [];
  get endX() { return this.b.x; }
  featureAt(x: number) { let n = 'start'; for (const f of this.log) { if (f.x > x) break; n = f.name; } return n; }
  /** Start of the first feature after x. */
  safeSpot(x: number) { const f = this.log.find((l) => l.x > x && this.track.surfaceY(l.x - 60) !== null && this.track.surfaceY(l.x + 60) !== null); return f ? f.x : x; }
}
