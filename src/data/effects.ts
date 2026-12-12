export type EffectKind = 'none' | 'smoke' | 'fire' | 'sparkle' | 'bubbles' | 'rainbow' | 'neon' | 'stars' | 'hearts' | 'snow' | 'music' | 'bluefire' | 'lightning' | 'money' | 'galaxy';
export interface EffectDef { id: string; name: string; price: number; kind: EffectKind; desc: string; swatch: string }

export const EFFECTS: EffectDef[] = [
  { id: 'smoke', name: 'Exhaust Smoke', price: 0, kind: 'smoke', desc: 'Classic jalopy puffs.', swatch: 'linear-gradient(135deg,#bbb,#666)' },
  { id: 'none', name: 'Clean Air', price: 0, kind: 'none', desc: 'No trail at all.', swatch: 'linear-gradient(135deg,#eef,#ccd)' },
  { id: 'fire', name: 'Fire Trail', price: 500, kind: 'fire', desc: 'Leave the road in flames.', swatch: 'linear-gradient(135deg,#ffd166,#ef476f)' },
  { id: 'bubbles', name: 'Bubbles', price: 650, kind: 'bubbles', desc: 'Blub blub blub.', swatch: 'radial-gradient(circle,#e0fbfc,#4cc9f0)' },
  { id: 'hearts', name: 'Love Trail', price: 750, kind: 'hearts', desc: 'Spread the love at top speed.', swatch: 'radial-gradient(circle,#ffc2d1,#ff477e)' },
  { id: 'sparkle', name: 'Sparkles', price: 900, kind: 'sparkle', desc: 'Shiny glitter wherever you go.', swatch: 'linear-gradient(135deg,#fff3b0,#f9c74f)' },
  { id: 'snow', name: 'Snow Flurry', price: 1000, kind: 'snow', desc: 'Snowflakes wherever you drive, even on lava.', swatch: 'linear-gradient(135deg,#ffffff,#90caf9)' },
  { id: 'music', name: 'Music Notes', price: 1200, kind: 'music', desc: 'Drive to the beat.', swatch: 'linear-gradient(135deg,#f72585,#4cc9f0)' },
  { id: 'rainbow', name: 'Rainbow Trail', price: 1400, kind: 'rainbow', desc: 'Taste the rainbow.', swatch: 'linear-gradient(90deg,#ff595e,#ffca3a,#8ac926,#1982c4,#6a4c93)' },
  { id: 'bluefire', name: 'Dragon Fire', price: 1700, kind: 'bluefire', desc: 'Burns so hot it turns blue.', swatch: 'linear-gradient(135deg,#caf0f8,#4361ee,#7209b7)' },
  { id: 'neon', name: 'Neon Glow', price: 1900, kind: 'neon', desc: 'Glow like a night racer.', swatch: 'linear-gradient(135deg,#00f5d4,#9b5de5)' },
  { id: 'lightning', name: 'Lightning', price: 2300, kind: 'lightning', desc: 'Crackling bolts chase your bumper.', swatch: 'linear-gradient(135deg,#fffbe0,#ffe600,#5a189a)' },
  { id: 'stars', name: 'Star Power', price: 2600, kind: 'stars', desc: 'Stars trail and burst on every flip.', swatch: 'radial-gradient(circle,#fff,#ffd60a)' },
  { id: 'money', name: 'Money Maker', price: 3500, kind: 'money', desc: 'So rich you leak cash.', swatch: 'linear-gradient(135deg,#b7e4c7,#2d6a4f)' },
  { id: 'galaxy', name: 'Galaxy Trail', price: 5000, kind: 'galaxy', desc: 'Tow your own Milky Way.', swatch: 'radial-gradient(circle at 30% 40%,#ff8fe0,#5a189a 50%,#10002b)' },
];

export const effectById = (id: string) => EFFECTS.find((e) => e.id === id) ?? EFFECTS[0];
