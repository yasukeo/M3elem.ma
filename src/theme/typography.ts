import { Onest_400Regular } from '@expo-google-fonts/onest/400Regular';
import { Onest_500Medium } from '@expo-google-fonts/onest/500Medium';
import { Onest_600SemiBold } from '@expo-google-fonts/onest/600SemiBold';
import { Onest_700Bold } from '@expo-google-fonts/onest/700Bold';
import { Onest_800ExtraBold } from '@expo-google-fonts/onest/800ExtraBold';
import { ReadexPro_400Regular } from '@expo-google-fonts/readex-pro/400Regular';
import { ReadexPro_500Medium } from '@expo-google-fonts/readex-pro/500Medium';
import { ReadexPro_600SemiBold } from '@expo-google-fonts/readex-pro/600SemiBold';
import { ReadexPro_700Bold } from '@expo-google-fonts/readex-pro/700Bold';
import { Unbounded_600SemiBold } from '@expo-google-fonts/unbounded/600SemiBold';
import { Unbounded_700Bold } from '@expo-google-fonts/unbounded/700Bold';
import { Unbounded_800ExtraBold } from '@expo-google-fonts/unbounded/800ExtraBold';

/**
 * "Zellige Pop" type system:
 *  - Unbounded (display): wide, round; titles and big numbers only.
 *  - Onest (body): everything else in Latin scripts.
 *  - Readex Pro (Arabic): every role in Arabic (Unbounded has no Arabic glyphs).
 */
export const fontAssets = {
  Unbounded_600SemiBold,
  Unbounded_700Bold,
  Unbounded_800ExtraBold,
  Onest_400Regular,
  Onest_500Medium,
  Onest_600SemiBold,
  Onest_700Bold,
  Onest_800ExtraBold,
  ReadexPro_400Regular,
  ReadexPro_500Medium,
  ReadexPro_600SemiBold,
  ReadexPro_700Bold,
};

export type FontWeight = 400 | 500 | 600 | 700 | 800;
export type Script = 'latin' | 'arabic';
export type FontRole = 'display' | 'body';

/** Custom fonts on Android ignore `fontWeight`, so each weight is its own family. */
const body: Record<FontWeight, string> = {
  400: 'Onest_400Regular',
  500: 'Onest_500Medium',
  600: 'Onest_600SemiBold',
  700: 'Onest_700Bold',
  800: 'Onest_800ExtraBold',
};
const display: Record<FontWeight, string> = {
  400: 'Unbounded_600SemiBold',
  500: 'Unbounded_600SemiBold',
  600: 'Unbounded_600SemiBold',
  700: 'Unbounded_700Bold',
  800: 'Unbounded_800ExtraBold',
};
const arabic: Record<FontWeight, string> = {
  400: 'ReadexPro_400Regular',
  500: 'ReadexPro_500Medium',
  600: 'ReadexPro_600SemiBold',
  700: 'ReadexPro_700Bold',
  800: 'ReadexPro_700Bold',
};

export function fontFamily(script: Script, weight: FontWeight, role: FontRole = 'body'): string {
  if (script === 'arabic') return arabic[weight];
  return role === 'display' ? display[weight] : body[weight];
}

const ARABIC_RE = /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/;
export function hasArabic(text: string): boolean {
  return ARABIC_RE.test(text);
}

export type TextVariant =
  | 'hero'
  | 'display'
  | 'title'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'body'
  | 'bodyStrong'
  | 'small'
  | 'smallStrong'
  | 'label'
  | 'caption'
  | 'overline'
  | 'button'
  | 'stat'
  | 'bigNumber'
  | 'code';

type VariantSpec = { size: number; lineHeight: number; weight: FontWeight; tracking: number; role: FontRole };

/** Unbounded is wide: display sizes run smaller than a classic grotesk would, with negative tracking. */
export const variants: Record<TextVariant, VariantSpec> = {
  hero: { size: 27, lineHeight: 33, weight: 800, tracking: -0.6, role: 'display' },
  display: { size: 25, lineHeight: 31, weight: 800, tracking: -0.6, role: 'display' },
  title: { size: 24, lineHeight: 30, weight: 800, tracking: -0.6, role: 'display' },
  h1: { size: 20, lineHeight: 26, weight: 800, tracking: -0.4, role: 'display' },
  h2: { size: 17, lineHeight: 23, weight: 700, tracking: -0.3, role: 'display' },
  h3: { size: 16, lineHeight: 22, weight: 700, tracking: 0, role: 'body' },
  body: { size: 15, lineHeight: 22, weight: 400, tracking: 0, role: 'body' },
  bodyStrong: { size: 15, lineHeight: 22, weight: 600, tracking: 0, role: 'body' },
  small: { size: 13.5, lineHeight: 19, weight: 400, tracking: 0, role: 'body' },
  smallStrong: { size: 14, lineHeight: 20, weight: 600, tracking: 0, role: 'body' },
  label: { size: 13, lineHeight: 18, weight: 600, tracking: 0, role: 'body' },
  caption: { size: 12, lineHeight: 16, weight: 600, tracking: 0, role: 'body' },
  overline: { size: 12, lineHeight: 16, weight: 800, tracking: 0.4, role: 'body' },
  button: { size: 15.5, lineHeight: 21, weight: 700, tracking: 0, role: 'body' },
  stat: { size: 21, lineHeight: 27, weight: 800, tracking: -0.5, role: 'display' },
  bigNumber: { size: 46, lineHeight: 52, weight: 800, tracking: -2, role: 'display' },
  code: { size: 16, lineHeight: 20, weight: 800, tracking: 0, role: 'display' },
};

/** Arabic glyphs need taller lines and must never be letter-spaced (it breaks joining). */
export const ARABIC_LINE_HEIGHT_SCALE = 1.25;
