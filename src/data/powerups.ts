export type PowerId = 'rocket' | 'shield' | 'magnet' | 'double' | 'gyro' | 'nitro';
export interface PowerDef { id: PowerId; name: string; icon: string; price: number; desc: string; color: string }

/** One-use items. Buy them in the shop, then tap their button during a run to use one. */
export const POWERUPS: PowerDef[] = [
  { id: 'rocket', name: 'Rocket Boost', icon: '🚀', price: 60, desc: 'Instant giant nitro. Use it any time, as often as you like.', color: '#ff7b2e' },
  { id: 'magnet', name: 'Coin Magnet', icon: '🧲', price: 80, desc: 'Pulls in nearby coins for the whole run.', color: '#ef476f' },
  { id: 'gyro', name: 'Gyro Wheels', icon: '🌀', price: 100, desc: 'Let go of the gas in the air and the car levels itself to land.', color: '#4cb3ff' },
  { id: 'nitro', name: 'Super Nitro', icon: '🔥', price: 120, desc: 'Flip and perfect-landing boosts last twice as long.', color: '#f9c74f' },
  { id: 'double', name: 'Double Coins', icon: '💰', price: 150, desc: 'Every coin you pick up counts as two.', color: '#8ac926' },
  { id: 'shield', name: 'Crash Shield', icon: '🛡️', price: 200, desc: 'Saves you from one crash, fall or lava bath.', color: '#9b5de5' },
];
export const powerById = (id: string) => POWERUPS.find((p) => p.id === id);
