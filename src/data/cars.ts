import type { Ratings } from './stats';

export type CarStyle = 'jalopy' | 'buggy' | 'pickup' | 'van' | 'muscle' | 'rocket' | 'taxi' | 'icecream' | 'police' | 'firetruck' | 'hotrod' | 'monster' | 'dino' | 'ufo';
export interface CarLook { style: CarStyle; color: string; accent: string }
export interface CarDef extends CarLook { id: string; name: string; price: number; desc: string; base: Ratings }

export const MAX_UPGRADE = 5;
export const STAT_NAMES: { key: keyof Ratings; label: string }[] = [
  { key: 'speed', label: 'Top Speed' },
  { key: 'accel', label: 'Acceleration' },
  { key: 'spin', label: 'Flip Speed' },
];

export const CARS: CarDef[] = [
  { id: 'jalopy', name: 'Red Jalopy', price: 0, style: 'jalopy', color: '#d62828', accent: '#8c1717', desc: 'Rusty, trusty and ready to fly.', base: { speed: 3, accel: 3, spin: 3 } },
  { id: 'buggy', name: 'Dune Buggy', price: 900, style: 'buggy', color: '#f77f00', accent: '#9c4f00', desc: 'Light and twitchy. Loves flipping.', base: { speed: 4, accel: 5, spin: 5 } },
  { id: 'taxi', name: 'Checker Taxi', price: 1300, style: 'taxi', color: '#ffbe0b', accent: '#1a1a22', desc: 'Beep beep! Fares paid in flips.', base: { speed: 5, accel: 5, spin: 4 } },
  { id: 'pickup', name: 'Blue Pickup', price: 1800, style: 'pickup', color: '#277da1', accent: '#164e66', desc: 'Tough truck with a big engine.', base: { speed: 6, accel: 4, spin: 3 } },
  { id: 'icecream', name: 'Ice Cream Truck', price: 2400, style: 'icecream', color: '#ffafcc', accent: '#ff5d8f', desc: 'Sweet ride with sprinkles on top.', base: { speed: 6, accel: 5, spin: 5 } },
  { id: 'van', name: 'Groovy Van', price: 3000, style: 'van', color: '#7cc35a', accent: '#f9c74f', desc: 'Peace, love and backflips.', base: { speed: 5, accel: 6, spin: 6 } },
  { id: 'firetruck', name: 'Fire Truck', price: 3900, style: 'firetruck', color: '#e5202b', accent: '#ffd60a', desc: 'Not scared of lava. Well, a little.', base: { speed: 7, accel: 6, spin: 5 } },
  { id: 'muscle', name: 'Purple Muscle', price: 5000, style: 'muscle', color: '#7b2cbf', accent: '#e0aaff', desc: 'Pure speed down the straights.', base: { speed: 8, accel: 7, spin: 4 } },
  { id: 'police', name: 'Police Cruiser', price: 6500, style: 'police', color: '#f8f9fa', accent: '#14213d', desc: 'Lights on, sirens wailing, wheels flying.', base: { speed: 8, accel: 7, spin: 6 } },
  { id: 'hotrod', name: 'Hot Rod', price: 7700, style: 'hotrod', color: '#14213d', accent: '#ff7b00', desc: 'Flames on the side means it goes faster.', base: { speed: 8, accel: 8, spin: 7 } },
  { id: 'rocket', name: 'Rocket Racer', price: 9000, style: 'rocket', color: '#e9ecef', accent: '#ff4d6d', desc: 'Is it a car? Is it a rocket? Yes.', base: { speed: 8, accel: 8, spin: 8 } },
  { id: 'monster', name: 'Monster Truck', price: 13000, style: 'monster', color: '#38b000', accent: '#f72585', desc: 'Giant wheels. Giant jumps. Giant fun.', base: { speed: 8, accel: 10, spin: 9 } },
  { id: 'dino', name: 'Dino Dragster', price: 19000, style: 'dino', color: '#2fa36b', accent: '#ffd166', desc: 'RAAAWR! Chomps up the road.', base: { speed: 9, accel: 9, spin: 10 } },
  { id: 'ufo', name: 'Star Saucer', price: 30000, style: 'ufo', color: '#b8c0ff', accent: '#00f5d4', desc: 'Out-of-this-world flips. Aliens not included.', base: { speed: 10, accel: 10, spin: 10 } },
];
export const MAX_RATING = 15;

export const carById = (id: string) => CARS.find((c) => c.id === id) ?? CARS[0];
/** Better cars cost more to upgrade: 1x for the jalopy up to almost 4x for the Star Saucer. */
export const upgradeMultiplier = (car: CarDef) => 1 + Math.sqrt(car.price) / 60;
export const upgradeCost = (car: CarDef, level: number) => Math.round((120 * Math.pow(level + 1, 1.7) * upgradeMultiplier(car)) / 10) * 10;
