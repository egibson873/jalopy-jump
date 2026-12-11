export type EffectKind = 'none' | 'smoke' | 'fire' | 'sparkle' | 'bubbles' | 'rainbow' | 'neon' | 'stars';
export interface EffectDef { id: string; name: string; price: number; kind: EffectKind; desc: string; swatch: string }

export const EFFECTS: EffectDef[] = [
  { id: 'smoke', name: 'Exhaust Smoke', price: 0, kind: 'smoke', desc: 'Classic jalopy puffs.', swatch: 'linear-gradient(135deg,#bbb,#666)' },
  { id: 'none', name: 'Clean Air', price: 0, kind: 'none', desc: 'No trail at all.', swatch: 'linear-gradient(135deg,#eef,#ccd)' },
  { id: 'fire', name: 'Fire Trail', price: 500, kind: 'fire', desc: 'Leave the road in flames.', swatch: 'linear-gradient(135deg,#ffd166,#ef476f)' },
  { id: 'bubbles', name: 'Bubbles', price: 650, kind: 'bubbles', desc: 'Blub blub blub.', swatch: 'radial-gradient(circle,#e0fbfc,#4cc9f0)' },
  { id: 'sparkle', name: 'Sparkles', price: 900, kind: 'sparkle', desc: 'Shiny glitter wherever you go.', swatch: 'linear-gradient(135deg,#fff3b0,#f9c74f)' },
  { id: 'rainbow', name: 'Rainbow Trail', price: 1400, kind: 'rainbow', desc: 'Taste the rainbow.', swatch: 'linear-gradient(90deg,#ff595e,#ffca3a,#8ac926,#1982c4,#6a4c93)' },
  { id: 'neon', name: 'Neon Glow', price: 1900, kind: 'neon', desc: 'Glow like a night racer.', swatch: 'linear-gradient(135deg,#00f5d4,#9b5de5)' },
  { id: 'stars', name: 'Star Power', price: 2600, kind: 'stars', desc: 'Stars trail and burst on every flip.', swatch: 'radial-gradient(circle,#fff,#ffd60a)' },
];

export const effectById = (id: string) => EFFECTS.find((e) => e.id === id) ?? EFFECTS[0];
