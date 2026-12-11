import type { CourseSpec } from '../game/generator';
import type { CarStyle } from './cars';

export interface RaceDef extends CourseSpec { id: string; name: string; aiRating: number; aiSkill: [number, number]; rewards: number[] }

export const RACES: RaceDef[] = [
  { id: 'r1', name: 'Sunday Cruise', theme: 'meadow', seed: 501, difficulty: 0.12, length: 8500, aiRating: 2.5, aiSkill: [0.3, 0.6], rewards: [150, 80, 40, 15] },
  { id: 'r2', name: 'Dune Dash', theme: 'desert', seed: 777, difficulty: 0.32, length: 11000, aiRating: 4, aiSkill: [0.45, 0.7], rewards: [300, 150, 75, 25] },
  { id: 'r3', name: 'Frosty Flight', theme: 'snow', seed: 1337, difficulty: 0.52, length: 12500, aiRating: 5.5, aiSkill: [0.6, 0.85], rewards: [600, 300, 150, 50] },
  { id: 'r4', name: 'Midnight Mayhem', theme: 'night', seed: 4242, difficulty: 0.72, length: 14000, aiRating: 7.5, aiSkill: [0.75, 0.95], rewards: [1000, 500, 250, 80] },
  { id: 'r5', name: 'Volcano Grand Prix', theme: 'lava', seed: 9001, difficulty: 0.92, length: 17000, aiRating: 9.5, aiSkill: [0.85, 1], rewards: [1600, 800, 400, 120] },
];

export interface Rival { name: string; style: CarStyle; color: string; accent: string }
export const RIVALS: Rival[] = [
  { name: 'Rusty', style: 'jalopy', color: '#2a9d8f', accent: '#1d6b62' },
  { name: 'Turbo Tina', style: 'buggy', color: '#e63946', accent: '#8d1e27' },
  { name: 'Big Bob', style: 'pickup', color: '#f4a261', accent: '#9a5f2d' },
  { name: 'Zoom Zoom', style: 'muscle', color: '#3a86ff', accent: '#bde0fe' },
  { name: 'Pip', style: 'van', color: '#ff70a6', accent: '#ffd670' },
  { name: 'Maverick', style: 'rocket', color: '#ffd60a', accent: '#003566' },
  { name: 'Cabbie Carl', style: 'taxi', color: '#fb8500', accent: '#1a1a22' },
  { name: 'Sprinkles', style: 'icecream', color: '#bde0fe', accent: '#5e60ce' },
  { name: 'Officer Dot', style: 'police', color: '#dee2e6', accent: '#6a040f' },
];

export const placeName = (p: number) => (p === 1 ? '1st' : p === 2 ? '2nd' : p === 3 ? '3rd' : `${p}th`);
