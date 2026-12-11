import type { CourseSpec } from '../game/generator';

export type GoalType = 'flipsInJump' | 'totalFlips' | 'coins' | 'airTime' | 'distance' | 'finishUnder' | 'finishNoCoins';
export interface Goal { type: GoalType; value: number }
export interface ChallengeDef { id: string; name: string; desc: string; reward: number; goal: Goal; course: CourseSpec; endless?: boolean }

export const CHALLENGES: ChallengeDef[] = [
  { id: 'c1', name: 'First Flip', desc: 'Land a flip without crashing.', reward: 100, goal: { type: 'totalFlips', value: 1 }, course: { seed: 11, difficulty: 0.2, length: 6000, theme: 'meadow', style: { air: true } } },
  { id: 'c2', name: 'Coin Grabber', desc: 'Collect 30 coins in one run.', reward: 150, goal: { type: 'coins', value: 30 }, course: { seed: 12, difficulty: 0.2, length: 11000, theme: 'desert' } },
  { id: 'c3', name: 'Hang Time', desc: 'Stay in the air for 1.5 seconds and land safely.', reward: 200, goal: { type: 'airTime', value: 1.5 }, course: { seed: 13, difficulty: 0.5, length: 7000, theme: 'snow', style: { air: true } } },
  { id: 'c4', name: 'Speed Run', desc: 'Reach the finish in under 7 seconds. (Upgrades help!)', reward: 250, goal: { type: 'finishUnder', value: 7 }, course: { seed: 14, difficulty: 0.1, length: 4800, theme: 'meadow' } },
  { id: 'c5', name: 'Double Trouble', desc: 'Land a double flip in a single jump.', reward: 300, goal: { type: 'flipsInJump', value: 2 }, course: { seed: 15, difficulty: 0.7, length: 9000, theme: 'night', style: { air: true } } },
  { id: 'c6', name: 'Flip Frenzy', desc: 'Land 5 flips in one run.', reward: 350, goal: { type: 'totalFlips', value: 5 }, course: { seed: 16, difficulty: 0.5, length: 12000, theme: 'desert', style: { air: true } } },
  { id: 'c7', name: 'Long Haul', desc: 'Drive 750 m without crashing.', reward: 300, goal: { type: 'distance', value: 750 }, course: { seed: 17, difficulty: 0.15, length: 0, theme: 'meadow' }, endless: true },
  { id: 'c8', name: 'Coin Dodger', desc: 'Reach the finish without picking up a single coin.', reward: 250, goal: { type: 'finishNoCoins', value: 0 }, course: { seed: 18, difficulty: 0.3, length: 6000, theme: 'snow', style: { air: true }, airCoinsOnly: true } },
  { id: 'c9', name: 'Triple Threat', desc: 'Land a triple flip in a single jump. (Upgrade your flip speed!)', reward: 600, goal: { type: 'flipsInJump', value: 3 }, course: { seed: 19, difficulty: 1, length: 12000, theme: 'lava', style: { air: true } } },
  { id: 'c10', name: 'Marathon', desc: 'Drive 2000 m without crashing.', reward: 800, goal: { type: 'distance', value: 2000 }, course: { seed: 20, difficulty: 0.3, length: 0, theme: 'night' }, endless: true },
];
