/** Runs whole game sessions (no graphics) in every mode with the autopilot driving. Run: npx tsx tools/smoke.ts */
import { Session, RunResult, DriverSpec } from '../src/game/session';
import { Track, THEME_IDS, ThemeId } from '../src/game/track';
import { physStats } from '../src/data/stats';
import { buildCourse, EndlessGenerator } from '../src/game/generator';
import { LEVELS, buildLevel } from '../src/data/levels';
import { RACES, RIVALS } from '../src/data/races';
import { CHALLENGES } from '../src/data/challenges';
import { carById } from '../src/data/cars';
import { EFFECTS } from '../src/data/effects';

const me = (r = 3): DriverSpec & { autopilot: boolean } => ({ name: 'You', look: carById('jalopy'), ratings: { speed: r, accel: r, spin: r }, effect: EFFECTS[0], autopilot: true });
function drive(s: Session, maxT = 150) {
  let res: RunResult | null = null, banks = 0;
  s.onEnd = (r) => (res = r);
  s.onBank = (c) => (banks += c);
  for (let t = 0; t < maxT && !res; t += 1 / 60) s.update(1 / 60);
  return { res: res as RunResult | null, banks, attempts: s.attempts, time: s.time };
}
const fmt = (r: RunResult | null) => r ? `${r.outcome} score=${r.score} coins=${r.stats.coins}/${r.totalCoins} flips=${r.stats.flips} perfect=${r.stats.perfects} t=${r.stats.time.toFixed(0)}s dist=${r.stats.distance.toFixed(0)}m${r.place ? ' place=' + r.place : ''}${r.failReason ? ' (' + r.failReason + ')' : ''}` : 'NO RESULT';

for (const l of [LEVELS[0], LEVELS[7], LEVELS[14]]) {
  const o = drive(new Session({ mode: 'level', track: buildLevel(l), player: me(8) }));
  console.log(`level ${l.id}:`, fmt(o.res), `attempts=${o.attempts}`);
}
const wild = (theme: ThemeId, seed: number, rating: number, d: number) => {
  const track = new Track();
  track.theme = theme;
  return { track, endless: new EndlessGenerator(track, seed, d, { wild: true }, physStats({ speed: rating, accel: rating, spin: rating }).topSpeed) };
};
for (const [i, theme] of THEME_IDS.entries()) {
  const r = [3, 8, 15][i % 3];
  console.log(`endless ${theme} r${r}:`, fmt(drive(new Session({ mode: 'endless', ...wild(theme, 42 + i, r, 0.35), player: me(r) }), 400).res));
}
for (const [i, r] of [3, 3, 3, 8, 8, 8, 15, 15, 15].entries()) console.log(`chase r${r}:`, fmt(drive(new Session({ mode: 'chase', chase: true, ...wild('jungle', 100 + i, r, 0.15), player: me(r) }), 400).res));
for (const r of RACES) {
  const opps: DriverSpec[] = RIVALS.slice(0, 4).map((rv, i) => ({ name: rv.name, look: rv, ratings: { speed: r.aiRating, accel: r.aiRating, spin: r.aiRating }, effect: EFFECTS[i + 2], skill: (r.aiSkill[0] + r.aiSkill[1]) / 2 }));
  const o = drive(new Session({ mode: 'race', track: buildCourse(r), player: me(3), opponents: opps, seed: r.seed }));
  console.log(`race ${r.name}:`, fmt(o.res), o.res?.standings?.map((s) => `${s.place}.${s.name}${s.finished ? '' : '(dnf)'}`).join(' '));
}
for (const c of CHALLENGES) {
  let track: Track, endless: EndlessGenerator | undefined;
  if (c.endless) { track = new Track(); track.theme = c.course.theme; endless = new EndlessGenerator(track, c.course.seed, c.course.difficulty, c.course.style); }
  else track = buildCourse(c.course);
  const o = drive(new Session({ mode: 'challenge', track, endless, player: me(13), goal: c.goal, chase: c.chase }), 300);
  console.log(`challenge ${c.name}:`, fmt(o.res));
}
