import type { PhysStats } from '../game/physics';

export interface Ratings { speed: number; accel: number; spin: number }

/** Turn friendly 1..15 ratings into physics numbers. */
export function physStats(r: Ratings): PhysStats {
  const spinMax = 5 + 0.75 * r.spin;
  return {
    topSpeed: 560 + 45 * r.speed,
    accel: 450 + 110 * r.accel,
    spinMax,
    spinAccel: spinMax * 3.5,
  };
}
