import { CARS, carById } from './data/cars';
import type { Ratings } from './data/stats';
import type { PowerId } from './data/powerups';
import { EARLY_WORLD_FROM } from './data/levels';

const KEY = 'jalopy-jump-save-v1';

export interface LevelRecord { stars: number; best: number }
export interface SaveData {
  coins: number;
  cars: string[];
  car: string;
  upgrades: Record<string, Ratings>;
  effects: string[];
  effect: string;
  levels: Record<number, LevelRecord>;
  races: Record<string, number>; // best place
  challenges: string[];
  endlessBest: number;
  endlessBestScore: number;
  chaseBest: number;
  powerups: Partial<Record<PowerId, number>>;
  sound: boolean;
  totalFlips: number;
}

const defaults = (): SaveData => ({
  coins: 0,
  cars: ['jalopy'],
  car: 'jalopy',
  upgrades: {},
  effects: ['smoke', 'none'],
  effect: 'smoke',
  levels: {},
  races: {},
  challenges: [],
  endlessBest: 0,
  endlessBestScore: 0,
  chaseBest: 0,
  powerups: {},
  sound: true,
  totalFlips: 0,
});

function load(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...defaults(), ...JSON.parse(raw) };
  } catch { /* corrupted or unavailable storage: start fresh */ }
  return defaults();
}

export const save = load();

export function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* storage full or private mode */ }
}

export function upgradesFor(carId: string): Ratings {
  return save.upgrades[carId] ?? { speed: 0, accel: 0, spin: 0 };
}

export function ratingsFor(carId: string): Ratings {
  const b = carById(carId).base, u = upgradesFor(carId);
  return { speed: b.speed + u.speed, accel: b.accel + u.accel, spin: b.spin + u.spin };
}

export function addCoins(n: number) {
  save.coins += Math.max(0, Math.round(n));
  persist();
}

export function levelUnlocked(id: number) {
  const firstOfNewWorld = id >= EARLY_WORLD_FROM && (id - 1) % 3 === 0;
  return id === 1 || !!save.levels[id] || !!save.levels[id - 1] || (firstOfNewWorld && !!save.levels[3]);
}

export function ownedCars() { return CARS.filter((c) => save.cars.includes(c.id)); }

export function resetSave() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}
