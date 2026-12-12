/** Checks the game rules for lava, power-ups and boosts. Run: npm run rules */
import { Session, RunResult } from '../src/game/session';
import { Track } from '../src/game/track';
import { buildCourse, TrackBuilder } from '../src/game/generator';
import { CarBody, WHEEL_R } from '../src/game/physics';
import { CARS, carById, upgradeCost } from '../src/data/cars';
import { EFFECTS } from '../src/data/effects';
import { physStats } from '../src/data/stats';
import type { PowerId } from '../src/data/powerups';

declare const process: { exitCode?: number };
const check = (name: string, ok: boolean) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); if (!ok) process.exitCode = 1; };
const ratings = { speed: 3, accel: 3, spin: 3 };
const player = (autopilot: boolean) => ({ name: 'You', look: carById('jalopy'), ratings, effect: EFFECTS[0], autopilot });
const step = (s: Session, secs: number) => { for (let t = 0; t < secs; t += 1 / 60) s.update(1 / 60); };

const lavaRun = (shield: boolean) => {
  const track = new Track();
  track.theme = 'lava';
  new TrackBuilder(track).start(-500, 0).flat(1100).gap(900, 0).flat(3000);
  const s = new Session({ mode: 'endless', track, player: player(false) });
  if (shield) s.usePower('shield');
  s.input = true;
  step(s, shield ? 3.2 : 6);
  return s;
};
check('driving into a volcano gap is a lava crash', lavaRun(false).result?.outcome === 'lava');
const saved = lavaRun(true);
check('shield saves you once and is used up', saved.result === null && !saved.powers.has('shield') && !saved.player.dead);

const go = (...powers: PowerId[]): RunResult => {
  const s = new Session({ mode: 'level', track: buildCourse({ seed: 12, difficulty: 0.2, length: 11000, theme: 'desert' }), player: player(true) });
  for (const p of powers) s.usePower(p);
  for (let t = 0; t < 60 && !s.result; t += 1 / 60) s.update(1 / 60);
  return s.result!;
};
const plain = go(), mag = go('magnet'), dbl = go('double');
check(`magnet collects more (${plain.stats.picked} -> ${mag.stats.picked} of ${mag.totalCoins})`, mag.stats.picked > plain.stats.picked);
check('double coins doubles pickups', dbl.stats.picked > 0 && dbl.stats.coins - dbl.stats.flipCoins === 2 * dbl.stats.picked);

const cruise = (rocket: boolean) => {
  const track = new Track();
  new TrackBuilder(track).start(-500, 0).flat(20000);
  const s = new Session({ mode: 'endless', track, player: player(false) });
  s.input = true;
  step(s, 4);
  if (rocket) s.usePower('rocket');
  step(s, 1);
  return s.player.body.vx;
};
check(`rocket boost is faster (${cruise(false).toFixed(0)} -> ${cruise(true).toFixed(0)})`, cruise(true) > cruise(false) * 1.2);

/** Drop the car from high up, tilted and spinning, and see what the landing gives. */
const drop = (tilt: number, turns: number) => {
  const track = new Track();
  new TrackBuilder(track).start(-500, 0).flat(20000);
  const b = new CarBody(100, -WHEEL_R - 900, tilt), air = Math.sqrt((2 * 900) / track.gravity), w = (-turns * Math.PI * 2) / air;
  const c = { x: b.cx, y: b.cy };
  for (const p of b.ps) { p.vx = 300 - w * (p.y - c.y); p.vy = w * (p.x - c.x); }
  const st = { ...physStats(ratings), spinMax: 0, spinAccel: 0 };
  let perfect = false, crashed = false, flips = 0, power = 0;
  for (let t = 0; t < air + 0.4; t += 1 / 240) {
    b.assist = null;
    const ev = b.step(1 / 240, t < air, st, track); // gas with zero spin control: free spin
    perfect ||= !!ev.perfect; crashed ||= !!ev.crashed;
    if (ev.landed?.flips) { flips = ev.landed.flips; power = b.boostT * b.boostPow; }
  }
  return { perfect, crashed, flips, power, boost: b.boostT };
};
const level = drop(0, 0), nose = drop(0.6, 0);
// The body sheds a little spin in the air, so search for the spin that lands exactly n clean flips.
const clean = (n: number) => { for (let t = n; t < n * 4; t += 0.02) { const d = drop(0, t); if (!d.crashed && d.flips === n) return d; } throw new Error(`no clean ${n}-flip landing`); };
const one = clean(1), two = clean(2), three = clean(3);
check('flat landing is perfect and fires the nitro', level.perfect && level.boost > 0);
check('crooked landing is not perfect and gives no boost', !nose.perfect && nose.boost <= 0);
check(`more flips, more boost (${[one, two, three].map((d) => `${d.flips}: ${d.power.toFixed(2)}`).join(', ')})`, one.flips === 1 && two.flips === 2 && three.flips === 3 && one.power < two.power && two.power < three.power);

const costs = CARS.map((c) => upgradeCost(c, 0));
check(`upgrades cost more for better cars (${costs.join(', ')})`, costs.every((c, i) => i === 0 || c > costs[i - 1]));
