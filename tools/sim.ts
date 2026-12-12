/**
 * Headless check: drive every level/race/challenge track with the computer driver using the
 * starter car and a maxed car, and report whether each can be finished without crashing.
 * Run: npm run sim
 */
import { CarBody, WHEEL_R } from '../src/game/physics';
import { AIDriver } from '../src/game/ai';
import { buildCourse, CourseSpec } from '../src/game/generator';
import { LEVELS } from '../src/data/levels';
import { RACES } from '../src/data/races';
import { CHALLENGES } from '../src/data/challenges';
import { physStats, Ratings } from '../src/data/stats';
import { MAX_RATING } from '../src/data/cars';
import { mulberry32 } from '../src/core/rng';

declare const process: { argv: string[]; exit(): never };
const DT = 1 / 240;
function run(spec: CourseSpec, ratings: Ratings, tricks: boolean, seed = 1) {
  const track = buildCourse(spec);
  const st = physStats(ratings);
  const x0 = track.startX;
  const body = new CarBody(x0, (track.surfaceY(x0) ?? 0) - WHEEL_R - 1);
  const ai = new AIDriver(1, mulberry32(seed), tricks);
  let t = 0, flips = 0, maxAir = 0, bestJump = 0;
  while (t < 120) {
    const gas = ai.decide(DT, body, st, track);
    const ev = body.step(DT, gas, st, track);
    t += DT;
    if (ev.landed && !ev.landed.bad) { flips += ev.landed.flips; bestJump = Math.max(bestJump, ev.landed.flips); maxAir = Math.max(maxAir, ev.landed.air); }
    const lava = track.lavaY(body.cx);
    if (lava !== null && body.cy + 12 > lava) return { ok: false, why: `lava@${Math.round(body.cx)}`, t, flips, maxAir, bestJump };
    if (ev.crashed) return { ok: false, why: `crash@${Math.round(body.cx)}`, t, flips, maxAir, bestJump };
    if (body.cy > track.deathY(body.cx)) return { ok: false, why: `fell@${Math.round(body.cx)}`, t, flips, maxAir, bestJump };
    if (track.finishX !== null && body.cx >= track.finishX) return { ok: true, why: 'finish', t, flips, maxAir, bestJump };
  }
  return { ok: false, why: `timeout@${Math.round(body.cx)}`, t, flips, maxAir, bestJump };
}

const START: Ratings = { speed: 3, accel: 3, spin: 3 };
const MAX: Ratings = { speed: MAX_RATING, accel: MAX_RATING, spin: MAX_RATING };
const specs: [string, CourseSpec][] = [
  ...LEVELS.map((l) => [`L${l.id} ${l.name}`, l] as [string, CourseSpec]),
  ...RACES.map((r) => [`R ${r.name}`, r] as [string, CourseSpec]),
  ...CHALLENGES.filter((c) => !c.endless).map((c) => [`C ${c.name}`, c.course] as [string, CourseSpec]),
];
let fails = 0;
if (process.argv.includes('--reseed')) {
  // Suggest a replacement seed for every track that some car can't finish.
  const clean = (s: CourseSpec) => [START, MAX].every((r) => [1, 2, 3].every((k) => run(s, r, true, k).ok) && run(s, r, false).ok);
  for (const [name, spec] of specs) {
    if (clean(spec)) continue;
    let seed = spec.seed;
    do seed++; while (!clean({ ...spec, seed }) && seed < spec.seed + 400);
    console.log(`${name}: ${spec.seed} -> ${seed}`);
  }
  process.exit();
}
for (const [name, spec] of specs) {
  const cells: string[] = [];
  for (const [label, r] of [['start', START], ['max', MAX]] as const) {
    for (const tricks of [false, true]) {
      const res = run(spec, r, tricks);
      if (!res.ok) fails++;
      cells.push(`${label}${tricks ? '+flip' : ''}: ${res.ok ? 'OK ' + res.t.toFixed(1) + 's' : 'FAIL ' + res.why} f${res.flips}/b${res.bestJump} air${res.maxAir.toFixed(2)}`);
    }
  }
  console.log(name.padEnd(26), cells.join(' | '));
}
console.log(`\n${fails} failed runs`);
