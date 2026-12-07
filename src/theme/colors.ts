/**
 * "Zellige Pop" color tokens. Screens must import from here — never hard-code hex values.
 * Cobalt from the Kasbah des Oudayas walls (Rabat), night ink, saffron lantern light,
 * plus one zellige colour per trade (see `zellige` below).
 */
export const colors = {
  // Brand — Oudaya cobalt
  primary: '#2340F0',
  primaryPressed: '#1A2FB8',
  primarySoft: '#E8ECFF',
  primaryTint: '#F3F5FF',
  onPrimary: '#FFFFFF',
  onPrimaryMuted: 'rgba(255, 255, 255, 0.82)',
  glass: 'rgba(255, 255, 255, 0.18)',

  // Accent — saffron (urgency, stars, the step in progress). Always ink on it.
  accent: '#FFB020',
  accentPressed: '#E89A0A',
  accentSoft: '#FFF3D6',
  accentInk: '#B87700', // star glyphs on light backgrounds
  onAccent: '#0B0F2E',

  // Neutrals
  ink: '#0B0F2E',
  inkPressed: '#1E2350',
  muted: '#555B78',
  subtle: '#7B819C',
  border: '#E4E8F2',
  borderStrong: '#D7DCEA',
  background: '#EEF1F8',
  card: '#FFFFFF',
  fill: '#F6F7FB',
  fillPressed: '#E4E8F2',
  white: '#FFFFFF',

  // Night theme (pro mode)
  night: '#0B0F2E',
  nightCard: '#161B45',
  nightRaised: '#262B57',
  nightMuted: '#A9AECB',

  // Status
  success: '#04704F',
  successSoft: '#D3F2E5',
  successBright: '#5FE3B8',
  online: '#00A67E',
  danger: '#C4234A',
  dangerSoft: '#FCDDE6',

  // Overlays
  scrim: 'rgba(11, 15, 46, 0.45)',
  onInkMuted: 'rgba(255, 255, 255, 0.78)',
  primaryHalo: 'rgba(35, 64, 240, 0.12)',
  primaryWave: 'rgba(35, 64, 240, 0.55)',
  patternOnPrimary: '#FFFFFF',
  patternOnInk: '#FFFFFF',
  outlineOnPrimary: 'rgba(255, 255, 255, 0.3)',
  outlineOnAccent: 'rgba(11, 15, 46, 0.12)',
} as const;

/** One tile colour per trade / shop type, keyed by category icon. Icons are white unless `ink`. */
export const zellige = {
  turquoise: '#12A5C9',
  saffron: '#FFB020',
  ink: '#0B0F2E',
  rose: '#F2557A',
  mint: '#00A67E',
  cedar: '#C77B30',
  cobalt: '#2340F0',
} as const;

/** Soft tinted pairs for arch portraits & initials (bg + AA-contrast fg). */
export const tints = [
  { bg: '#CFEFF7', fg: '#08607A' }, // turquoise
  { bg: '#FFE9BF', fg: '#7A4A00' }, // saffron
  { bg: '#FCDDE6', fg: '#9B1C47' }, // rose
  { bg: '#D3F2E5', fg: '#04704F' }, // mint
  { bg: '#E0E5FF', fg: '#1A2FB8' }, // cobalt
] as const;

export type Tint = (typeof tints)[number];

export function tintFor(seed: string): Tint {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return tints[h % tints.length] as Tint;
}

/** Light, low-noise basemap palette (Android/Google). */
export const mapColors = {
  land: '#E4E8F2',
  road: '#FFFFFF',
  roadStroke: '#D7DCEA',
  water: '#C9D9F2',
  park: '#D3ECDC',
  label: '#7B819C',
} as const;

export type ColorToken = keyof typeof colors;
