import { Track, ThemeId } from './track';
import { G } from './physics';
import { mulberry32, Rng, range } from '../core/rng';

/** Speeds used to size jumps: gaps must be clearable by the slowest car, landings long enough for the fastest. */
export const V_SLOW = 690;
export const V_FAST = 1150;
const D2R = Math.PI / 180;

export function launchSpeed(v: number, rise: number) {
  return Math.sqrt(Math.max(3600, v * v - 2 * G * rise));
}

/** Horizontal distance flown when launched at speed v and angle lipDeg, landing `drop` px lower. */
export function jumpRange(v: number, lipDeg: number, drop: number) {
  const a = lipDeg * D2R;
  const vx = v * Math.cos(a), vy = v * Math.sin(a);
  const disc = Math.max(0, vy * vy + 2 * G * drop);
  return (vx * (vy + Math.sqrt(disc))) / G;
}

export class TrackBuilder {
  x = 0;
  y = 0;
  noGapUntil = 0;
  constructor(public t: Track) {}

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
      const x = x0 + vx * t, y = yLip - 30 + vy * t + 0.5 * G * t * t;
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

export interface GenStyle { air?: boolean }
type Feat = (b: TrackBuilder, r: Rng, d: number, s: GenStyle) => void;

function runUp(b: TrackBuilder, min: number) { b.flat(Math.max(min, b.noGapUntil - b.x)); }

const rolling: Feat = (b, r, d) => {
  const n = 2 + Math.floor(r() * 3);
  const x0 = b.x;
  b.hills(n, range(r, 380, 560), range(r, 15, 32) + d * 28);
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
const bumps: Feat = (b, r, d) => { b.hills(4 + Math.floor(r() * 4), range(r, 120, 160), 6 + 9 * d); };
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
  runUp(b, 260);
  const rise = range(r, 30, 50), lip = range(r, 16, 24);
  b.ramp(range(r, 210, 260), rise, lip);
  const xl = b.x, yl = b.y;
  const drop = range(r, 10, 50 + 110 * d);
  const w = Math.max(70, jumpRange(launchSpeed(V_SLOW, rise) * 0.9, lip, drop) * range(r, 0.3, 0.42 + 0.25 * d));
  b.gap(w, drop);
  const landDy = range(r, 40, 90);
  b.landing(300, landDy);
  b.coinArc(xl, yl, launchSpeed(V_SLOW, rise) * 0.96, lip, 6);
  b.noGapUntil = xl + jumpRange(launchSpeed(V_FAST, rise), lip, drop + landDy) + 260;
};
const bigDrop: Feat = (b, r, d, s) => {
  runUp(b, 320);
  const rise = range(r, 50, 75), lip = range(r, 30, 40);
  b.ramp(range(r, 240, 290), rise, lip);
  const xl = b.x, yl = b.y;
  const drop = range(r, 280, 420 + 260 * d) * (s.air ? 1.6 : 1);
  const w = Math.max(60, jumpRange(launchSpeed(V_SLOW, rise) * 0.9, lip, drop) * range(r, 0.22, 0.34 + 0.2 * d));
  b.gap(w, drop);
  // Long enough that even the fastest car comes down on the slope, not on flat ground.
  const far = jumpRange(launchSpeed(V_FAST, rise), lip, drop + 200) - w;
  const landLen = Math.min(1700, Math.max(range(r, 600, 760), far + 120));
  const landDy = landLen * range(r, 0.24, 0.3) * (s.air ? 1.3 : 1);
  b.landing(landLen, landDy);
  b.coinArc(xl, yl, launchSpeed(V_SLOW, rise) * 0.96, lip, 8, 70);
  b.noGapUntil = xl + jumpRange(launchSpeed(V_FAST, rise), lip, drop + landDy) + 260;
};

const FEATS: [Feat, (d: number, s: GenStyle) => number][] = [
  [rolling, () => 3],
  [climb, () => 2],
  [bumps, (d) => 1 + d],
  [stepDown, () => 1.4],
  [tableTop, () => 1.5],
  [valley, () => 1.4],
  [gapJump, (d) => 0.8 + 3 * d],
  [bigDrop, (d, s) => (s.air ? 6 : 0.7 + 1.6 * d)],
];

export function addFeature(b: TrackBuilder, r: Rng, d: number, s: GenStyle = {}) {
  const ws = FEATS.map((f) => f[1](d, s));
  let x = r() * ws.reduce((a, c) => a + c, 0);
  for (let i = 0; i < FEATS.length; i++) {
    x -= ws[i];
    if (x <= 0) { FEATS[i][0](b, r, d, s); return; }
  }
  FEATS[0][0](b, r, d, s);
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
  constructor(public track: Track, seed: number, private startDifficulty = 0.1, private style: GenStyle = {}) {
    this.r = mulberry32(seed);
    this.b = new TrackBuilder(track);
    this.b.start(-500, 0).flat(1200);
  }
  ensure(x: number) {
    while (this.b.x < x + 3500) {
      const d = Math.min(1, this.startDifficulty + Math.max(0, this.b.x - 1500) / 45000);
      addFeature(this.b, this.r, d, this.style);
    }
  }
}
