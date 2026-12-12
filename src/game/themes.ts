import type { ThemeId } from './track';

export interface Theme {
  name: string;
  sky: [string, string];
  far: string; near: string;
  dirt: string; dirtDark: string; rock: string;
  top: string; topEdge: string;
  clouds: boolean; stars: boolean; glow?: string;
  /** Themes with their own hand-drawn backdrop and scenery (see scenery.ts). */
  scene?: 'jungle' | 'city' | 'galaxy';
}

export const THEMES: Record<ThemeId, Theme> = {
  meadow: { name: 'Meadow', sky: ['#5fb4ee', '#d4efff'], far: '#a5cfa9', near: '#7bb96a', dirt: '#93613a', dirtDark: '#6e4426', rock: '#7d5233', top: '#56b947', topEdge: '#2f8a2c', clouds: true, stars: false },
  desert: { name: 'Desert', sky: ['#f4a75c', '#fde3b8'], far: '#e3b07a', near: '#cf9354', dirt: '#dba765', dirtDark: '#b07a3f', rock: '#c18c4e', top: '#f3cf8a', topEdge: '#c99a52', clouds: true, stars: false },
  snow: { name: 'Snow', sky: ['#8fb8e0', '#eaf3fb'], far: '#cddbea', near: '#a9bfd6', dirt: '#8196ad', dirtDark: '#5b6f86', rock: '#6f839a', top: '#ffffff', topEdge: '#c5d8ea', clouds: true, stars: false },
  night: { name: 'Night', sky: ['#060b24', '#27346a'], far: '#1c2858', near: '#141d45', dirt: '#3b2f55', dirtDark: '#231b36', rock: '#4a3d6a', top: '#9b5de5', topEdge: '#00f5d4', clouds: false, stars: true, glow: '#00f5d4' },
  lava: { name: 'Volcano', sky: ['#2a0707', '#b2401c'], far: '#5a1a12', near: '#3a110c', dirt: '#3b2b2b', dirtDark: '#1f1515', rock: '#523838', top: '#ff7b2e', topEdge: '#ffd166', clouds: false, stars: false, glow: '#ff5400' },
  jungle: { name: 'Jungle', sky: ['#1f7a5c', '#d9f2a5'], far: '#4f9d69', near: '#2b7a4b', dirt: '#6b4a2b', dirtDark: '#4a3019', rock: '#86643f', top: '#3fa34d', topEdge: '#1b6b30', clouds: false, stars: false, scene: 'jungle' },
  city: { name: 'City', sky: ['#2b1a5a', '#ff9e6d'], far: '#5b3f86', near: '#2e2354', dirt: '#3d4663', dirtDark: '#2a3048', rock: '#4c5678', top: '#565b68', topEdge: '#ffd166', clouds: false, stars: false, scene: 'city' },
  galaxy: { name: 'Galaxy', sky: ['#0a0220', '#4a1470'], far: '#3b1a66', near: '#24104a', dirt: '#33246b', dirtDark: '#1d1245', rock: '#7b5cff', top: '#ff6ad5', topEdge: '#9ef6ff', clouds: false, stars: true, glow: '#ff6ad5', scene: 'galaxy' },
};
