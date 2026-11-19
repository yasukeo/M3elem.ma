/**
 * Color tokens. Screens must import from here — never hard-code hex values.
 */
export const colors = {
  // Brand — Majorelle blue
  primary: '#6050DC',
  primaryPressed: '#4A3BC4',
  primarySoft: '#EEEBFC',
  primaryTint: '#F8F7FE',
  onPrimary: '#FFFFFF',

  // Accent — saffron (emergency, stars). Always dark text on it.
  accent: '#F2A516',
  accentPressed: '#D98F0A',
  accentSoft: '#FDF1D8',
  onAccent: '#0F1222',

  // Neutrals
  ink: '#0F1222',
  inkPressed: '#262A3D',
  muted: '#5B6175',
  subtle: '#8A90A2',
  border: '#E6E8F0',
  borderStrong: '#D5D8E3',
  background: '#F5F6FA',
  card: '#FFFFFF',
  fill: '#EEF0F5',
  fillPressed: '#E2E5EE',
  white: '#FFFFFF',

  // Status
  success: '#0B7A52',
  successSoft: '#E3F5EC',
  online: '#12B76A',
  danger: '#B42318',
  dangerSoft: '#FDECEA',

  // Overlays
  scrim: 'rgba(15, 18, 34, 0.45)',
  onInkMuted: 'rgba(255, 255, 255, 0.78)',
  primaryHalo: 'rgba(96, 80, 220, 0.18)',
  patternOnPrimary: '#FFFFFF',
  patternOnInk: '#FFFFFF',
} as const;

/** Soft tinted pairs for initials avatars & photo placeholders (bg + AA-contrast fg). */
export const tints = [
  { bg: '#FDEBC8', fg: '#7A4A00' }, // saffron
  { bg: '#DDF3E8', fg: '#0B5E40' }, // mint
  { bg: '#E3E4FB', fg: '#3B33A8' }, // majorelle
  { bg: '#FBE3E3', fg: '#9B1C1C' }, // rose
  { bg: '#DCEEFB', fg: '#0E4F7A' }, // sky
] as const;

export type Tint = (typeof tints)[number];

export function tintFor(seed: string): Tint {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return tints[h % tints.length] as Tint;
}

/** Light, low-noise basemap palette (Android/Google). */
export const mapColors = {
  land: '#EEF0F5',
  road: '#FFFFFF',
  roadStroke: '#E2E5EE',
  water: '#D6E4F5',
  park: '#DDF0E1',
  label: '#8A90A2',
} as const;

export type ColorToken = keyof typeof colors;
