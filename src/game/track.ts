import { G } from './physics';

/**
 * The track is a set of "pieces". Each piece is a solid chunk of ground whose top
 * surface is a left-to-right polyline. Gaps between pieces are holes you can fall into.
 */
export interface Vec { x: number; y: number }
export interface Seg { ax: number; ay: number; bx: number; by: number; nx: number; ny: number; wall: boolean }
export interface Coin { x: number; y: number; taken: boolean }
export interface Sign { x: number; text: string }
export interface Gap { x0: number; x1: number; y0: number; y1: number }
export interface Piece { pts: Vec[]; open: boolean }
export type ThemeId = 'meadow' | 'desert' | 'snow' | 'night' | 'lava' | 'jungle' | 'city' | 'galaxy';
export const THEME_IDS: ThemeId[] = ['meadow', 'desert', 'snow', 'night', 'lava', 'jungle', 'city', 'galaxy'];

const BUCKET = 256;
const PAD = 48; // larger than any collision radius
const WALL = 6000; // depth of the cliff walls at piece ends
const EMPTY: Seg[] = [];

/** Lava sits a little below the lower lip of the gap. */
export const lavaLevel = (g: Gap) => Math.max(g.y0, g.y1) + 46;

export class Track {
  pieces: Piece[] = [];
  gaps: Gap[] = [];
  coins: Coin[] = [];
  signs: Sign[] = [];
  finishX: number | null = null;
  startX = 100;
  theme: ThemeId = 'meadow';
  endX = 0;
  /** Space has weaker gravity, so jumps are longer and flips are bigger. */
  get gravity() { return this.theme === 'galaxy' ? G * 0.7 : G; }
  private buckets = new Map<number, Seg[]>();
  private bucketMaxY = new Map<number, number>();
  private globalMaxY = -Infinity;
  private cur: Piece | null = null;

  beginPiece(x: number, y: number) {
    this.endPiece();
    const prev = this.pieces[this.pieces.length - 1];
    if (prev) { const l = prev.pts[prev.pts.length - 1]; this.gaps.push({ x0: l.x, x1: x, y0: l.y, y1: y }); }
    const p: Piece = { pts: [{ x, y }], open: true };
    this.pieces.push(p);
    this.cur = p;
    this.addSeg(x, y + WALL, x, y, true); // left cliff wall
    this.noteY(x, y);
  }

  addPoint(x: number, y: number) {
    const c = this.cur;
    if (!c) throw new Error('addPoint with no open piece');
    const last = c.pts[c.pts.length - 1];
    if (x <= last.x + 0.001) return;
    c.pts.push({ x, y });
    this.addSeg(last.x, last.y, x, y, false);
    this.noteY(x, y);
  }

  endPiece() {
    const c = this.cur;
    if (!c) return;
    const l = c.pts[c.pts.length - 1];
    this.addSeg(l.x, l.y, l.x, l.y + WALL, true); // right cliff wall
    c.open = false;
    this.cur = null;
  }

  private noteY(x: number, y: number) {
    const b = Math.floor(x / BUCKET);
    const m = this.bucketMaxY.get(b);
    if (m === undefined || y > m) this.bucketMaxY.set(b, y);
    if (y > this.globalMaxY) this.globalMaxY = y;
    if (x > this.endX) this.endX = x;
  }

  private addSeg(ax: number, ay: number, bx: number, by: number, wall: boolean) {
    const dx = bx - ax, dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    const tx = dx / len, ty = dy / len;
    // Normal points "out" of the ground (up for floor, outward for walls).
    const s: Seg = { ax, ay, bx, by, nx: ty, ny: -tx, wall };
    const b0 = Math.floor((Math.min(ax, bx) - PAD) / BUCKET);
    const b1 = Math.floor((Math.max(ax, bx) + PAD) / BUCKET);
    for (let b = b0; b <= b1; b++) {
      let arr = this.buckets.get(b);
      if (!arr) this.buckets.set(b, (arr = []));
      arr.push(s);
    }
  }

  segsAt(x: number): Seg[] {
    return this.buckets.get(Math.floor(x / BUCKET)) ?? EMPTY;
  }

  private topSegAt(x: number): Seg | null {
    let best: Seg | null = null;
    let bestY = Infinity;
    for (const s of this.segsAt(x)) {
      if (s.wall || x < s.ax || x > s.bx) continue;
      const y = s.ay + ((x - s.ax) / (s.bx - s.ax)) * (s.by - s.ay);
      if (y < bestY) { bestY = y; best = s; }
    }
    return best;
  }

  /** Height of the ground surface at x, or null if x is over a gap. */
  surfaceY(x: number): number | null {
    const s = this.topSegAt(x);
    if (!s) return null;
    return s.ay + ((x - s.ax) / (s.bx - s.ax)) * (s.by - s.ay);
  }

  /** Angle of the ground at x (same convention as the car angle: positive = downhill to the right). */
  slopeAt(x: number): number {
    const s = this.topSegAt(x);
    return s ? Math.atan2(s.by - s.ay, s.bx - s.ax) : 0;
  }

  gapAt(x: number): Gap | null {
    const g = this.gaps;
    let lo = 0, hi = g.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (g[m].x1 < x) lo = m + 1; else hi = m; }
    return lo < g.length && x >= g[lo].x0 ? g[lo] : null;
  }

  /** On volcano tracks every gap is a lava pool: height of its surface at x, or null. */
  lavaY(x: number): number | null {
    if (this.theme !== 'lava') return null;
    const g = this.gapAt(x);
    return g && lavaLevel(g);
  }

  /** Below this y the car is considered to have fallen off the track. */
  deathY(x: number): number {
    const b = Math.floor(x / BUCKET);
    let m = -Infinity;
    for (let k = b - 5; k <= b + 5; k++) {
      const v = this.bucketMaxY.get(k);
      if (v !== undefined && v > m) m = v;
    }
    if (m === -Infinity) m = this.globalMaxY;
    return m + 700;
  }

  resetCoins() { for (const c of this.coins) c.taken = false; }
  pruneBefore(x: number) {
    if (this.coins.length && this.coins[0].x < x) this.coins = this.coins.filter((c) => c.x >= x);
  }
}
