import type { CourseSpec } from '../game/generator';
import type { CarStyle } from './cars';

export interface RaceDef extends CourseSpec { id: string; name: string; aiRating: number; aiSkill: [number, number]; rewards: number[] }

export const RACES: RaceDef[] = [
  { id: 'r1', name: 'Sunday Cruise', theme: 'meadow', seed: 501, difficulty: 0.12, length: 8500, aiRating: 2.5, aiSkill: [0.3, 0.6], rewards: [150, 80, 40, 15] },
  { id: 'r2', name: 'Dune Dash', theme: 'desert', seed: 777, difficulty: 0.32, length: 11000, aiRating: 4, aiSkill: [0.45, 0.7], rewards: [300, 150, 75, 25] },
  { id: 'r6', name: 'Jungle Rumble', theme: 'jungle', seed: 2601, difficulty: 0.42, length: 13000, aiRating: 4.8, aiSkill: [0.5, 0.75], rewards: [450, 220, 110, 35] },
  { id: 'r7', name: 'Meadow Marathon', theme: 'meadow', seed: 2703, difficulty: 0.35, length: 32000, aiRating: 5, aiSkill: [0.55, 0.8], rewards: [700, 350, 175, 60] },
  { id: 'r3', name: 'Frosty Flight', theme: 'snow', seed: 1337, difficulty: 0.52, length: 12500, aiRating: 5.5, aiSkill: [0.6, 0.85], rewards: [600, 300, 150, 50] },
  { id: 'r8', name: 'Rooftop Rally', theme: 'city', seed: 2803, difficulty: 0.62, length: 15000, aiRating: 6.5, aiSkill: [0.7, 0.9], rewards: [800, 400, 200, 60] },
  { id: 'r9', name: 'Desert Crossing', theme: 'desert', seed: 2904, difficulty: 0.6, length: 38000, aiRating: 7, aiSkill: [0.7, 0.9], rewards: [1200, 600, 300, 90] },
  { id: 'r4', name: 'Midnight Mayhem', theme: 'night', seed: 4242, difficulty: 0.72, length: 14000, aiRating: 7.5, aiSkill: [0.75, 0.95], rewards: [1000, 500, 250, 80] },
  { id: 'r10', name: 'Galaxy Gallop', theme: 'galaxy', seed: 3007, difficulty: 0.75, length: 22000, aiRating: 8.5, aiSkill: [0.8, 0.95], rewards: [1300, 650, 325, 100] },
  { id: 'r5', name: 'Volcano Grand Prix', theme: 'lava', seed: 9001, difficulty: 0.92, length: 17000, aiRating: 9.5, aiSkill: [0.85, 1], rewards: [1600, 800, 400, 120] },
  { id: 'r11', name: 'Jungle Expedition', theme: 'jungle', seed: 3106, difficulty: 0.8, length: 42000, aiRating: 10, aiSkill: [0.85, 1], rewards: [2200, 1100, 550, 160] },
  { id: 'r12', name: 'City Never Sleeps', theme: 'city', seed: 3207, difficulty: 0.95, length: 46000, aiRating: 11, aiSkill: [0.9, 1], rewards: [2800, 1400, 700, 200] },
  { id: 'r13', name: 'Edge of the Universe', theme: 'galaxy', seed: 3330, difficulty: 1, length: 62000, aiRating: 12.5, aiSkill: [0.95, 1], rewards: [4000, 2000, 1000, 300] },
];
export const raceLengthTag = (len: number) => (len >= 40000 ? 'EPIC' : len >= 20000 ? 'LONG' : 'SPRINT');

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
  { name: 'Chief Blaze', style: 'firetruck', color: '#c1121f', accent: '#ffffff' },
  { name: 'Hot Rod Rita', style: 'hotrod', color: '#7209b7', accent: '#f72585' },
  { name: 'Crusher', style: 'monster', color: '#4361ee', accent: '#ffd60a' },
  { name: 'Rexy', style: 'dino', color: '#f3722c', accent: '#fff3b0' },
  { name: 'Zorp', style: 'ufo', color: '#80ed99', accent: '#f72585' },
  { name: 'Officer Dot', style: 'police', color: '#dee2e6', accent: '#6a040f' },
];

export const placeName = (p: number) => (p === 1 ? '1st' : p === 2 ? '2nd' : p === 3 ? '3rd' : `${p}th`);
