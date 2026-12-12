import { AIR_DAMP, CarBody, PhysStats } from './physics';
import type { Track } from './track';
import type { Rng } from '../core/rng';

const TAU = Math.PI * 2;

export function predictLanding(body: CarBody, track: Track) {
  const cx = body.cx, cy = body.cy, vx = body.vx, vy = body.vy;
  for (let t = 0.02; t < 3; t += 0.02) {
    const x = cx + vx * t, y = cy + vy * t + 0.5 * track.gravity * t * t;
    const sy = track.surfaceY(x);
    if (sy !== null && y + 24 >= sy) return { t, slope: track.slopeAt(x) };
  }
  return { t: 3, slope: 0 };
}

/**
 * Computer-controlled driver. Same single "gas" button as the player: full gas on the
 * ground; in the air it taps gas to rotate so it lands on its wheels, and skilled drivers
 * throw in backflips when there's enough hang time.
 */
export class AIDriver {
  private gas = false;
  private timer = 0;
  private planned = false;
  private plan = 0;
  private base = 0;
  constructor(public skill: number, private rng: Rng, public tricks = true) {}

  decide(dt: number, body: CarBody, st: PhysStats, track: Track): boolean {
    this.timer -= dt;
    if (this.timer > 0) return this.gas;
    this.timer = 1 / 30 + (1 - this.skill) * 0.07 * this.rng();

    if (!body.airborne || body.airTime < 0.1) { this.planned = false; return (this.gas = true); }

    const pred = predictLanding(body, track);
    if (!this.planned) {
      this.planned = true;
      this.plan = 0;
      this.base = Math.round((body.angle - pred.slope) / TAU);
      if (this.tricks) {
        const reach = st.spinMax * pred.t * 0.75;
        if (reach > TAU + 1 && this.rng() < this.skill * 0.9) this.plan = -1;
        if (reach > 2 * TAU + 1 && this.skill > 0.75 && this.rng() < this.skill * 0.7) this.plan = -2;
      }
    }
    // Gas can only rotate us backwards, so pick the most ambitious landing angle we can still reach.
    const coast = body.angle + (body.angVel() * (1 - Math.exp(-AIR_DAMP * pred.t))) / AIR_DAMP;
    const cap = st.spinMax * Math.max(0, pred.t - 0.1) * 0.85;
    // Landing up to ~55° nose-up is survivable, so that counts as reachable without spinning.
    let target = pred.slope + TAU * Math.round((coast - pred.slope) / TAU);
    for (let k = this.base + this.plan; k <= this.base + 1; k++) {
      const tgt = pred.slope + TAU * k;
      if (tgt - coast <= 0.95 && coast - tgt <= cap + 0.3) { target = tgt; break; }
    }
    const sloppy = (1 - this.skill) * 0.35;
    return (this.gas = coast > target + 0.1 + sloppy * (this.rng() - 0.5));
  }
}
