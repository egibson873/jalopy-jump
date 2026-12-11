import { buildCourse, CourseSpec, jumpRange, launchSpeed, TrackBuilder, V_FAST, V_SLOW } from '../game/generator';
import type { ThemeId } from '../game/track';

export interface LevelDef extends CourseSpec { id: number; name: string; flipTarget: number }

const NAMES = [
  'First Drive', 'Rolling Hills', 'Leap Frog',
  'Dusty Dunes', 'Cactus Canyon', 'Sandstorm Skip',
  'Frosty Road', 'Ice Jumper', 'Avalanche',
  'Neon Nights', 'Moon Hopper', 'Starlight Sprint',
  'Hot Rocks', 'Lava Leap', 'Volcano Run',
];
const THEMES: ThemeId[] = ['meadow', 'desert', 'snow', 'night', 'lava'];

/** Hand-made first level that teaches the controls with signs. */
function tutorial(b: TrackBuilder) {
  b.sign('Hold to drive →', -700);
  b.sign('Let go to slow down', -150);
  let x0 = b.x;
  b.hills(2, 400, 45);
  b.coinsOver(x0 + 80, b.x - 80, 6, 50);
  b.flat(300).sign('Jump!', -150);
  b.ramp(230, 40, 20);
  let xl = b.x, yl = b.y;
  b.gap(110, 30).landing(300, 50);
  b.coinArc(xl, yl, launchSpeed(V_SLOW, 40) * 0.96, 20, 5);
  b.flat(Math.max(400, xl + jumpRange(launchSpeed(V_FAST, 40), 20, 80) + 200 - b.x));
  b.sign('In the air, hold to flip!', -250);
  b.sign('Land on your wheels!', 40);
  b.flat(200);
  b.ramp(270, 70, 36);
  xl = b.x; yl = b.y;
  b.gap(90, 420).landing(700, 200);
  b.coinArc(xl, yl, launchSpeed(V_SLOW, 70) * 0.96, 36, 8, 70);
  b.flat(Math.max(300, xl + jumpRange(launchSpeed(V_FAST, 70), 36, 620) + 200 - b.x));
  x0 = b.x;
  b.hills(3, 340, 35);
  b.coinsOver(x0 + 60, b.x - 60, 8, 50);
}

export const LEVELS: LevelDef[] = NAMES.map((name, i) => ({
  id: i + 1,
  name,
  theme: THEMES[Math.floor(i / 3)],
  seed: 1000 + i * 97,
  difficulty: Math.min(1, 0.05 + i * 0.068),
  length: 6500 + i * 800,
  flipTarget: 1 + Math.floor(i / 3),
  custom: i === 0 ? tutorial : undefined,
}));

export const buildLevel = (l: LevelDef) => buildCourse(l);
