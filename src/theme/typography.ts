import { IBMPlexSansArabic_400Regular } from '@expo-google-fonts/ibm-plex-sans-arabic/400Regular';
import { IBMPlexSansArabic_500Medium } from '@expo-google-fonts/ibm-plex-sans-arabic/500Medium';
import { IBMPlexSansArabic_600SemiBold } from '@expo-google-fonts/ibm-plex-sans-arabic/600SemiBold';
import { IBMPlexSansArabic_700Bold } from '@expo-google-fonts/ibm-plex-sans-arabic/700Bold';
import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans/800ExtraBold';

/** Passed to useFonts() in the root layout. */
export const fontAssets = {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  IBMPlexSansArabic_400Regular,
  IBMPlexSansArabic_500Medium,
  IBMPlexSansArabic_600SemiBold,
  IBMPlexSansArabic_700Bold,
};

export type FontWeight = 400 | 500 | 600 | 700 | 800;
export type Script = 'latin' | 'arabic';

/**
 * Custom fonts on Android ignore `fontWeight`, so each weight is its own family.
 * IBM Plex Sans Arabic has no 800 — we fall back to 700.
 */
const families: Record<Script, Record<FontWeight, string>> = {
  latin: {
    400: 'PlusJakartaSans_400Regular',
    500: 'PlusJakartaSans_500Medium',
    600: 'PlusJakartaSans_600SemiBold',
    700: 'PlusJakartaSans_700Bold',
    800: 'PlusJakartaSans_800ExtraBold',
  },
  arabic: {
    400: 'IBMPlexSansArabic_400Regular',
    500: 'IBMPlexSansArabic_500Medium',
    600: 'IBMPlexSansArabic_600SemiBold',
    700: 'IBMPlexSansArabic_700Bold',
    800: 'IBMPlexSansArabic_700Bold',
  },
};

export function fontFamily(script: Script, weight: FontWeight): string {
  return families[script][weight];
}

const ARABIC_RE = /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/;
export function hasArabic(text: string): boolean {
  return ARABIC_RE.test(text);
}

export type TextVariant =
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
  | 'code';

type VariantSpec = { size: number; lineHeight: number; weight: FontWeight; tracking: number };

/** Titles 26–28 / 800 / tight · body 14–15 · labels 12–13 / 600 */
export const variants: Record<TextVariant, VariantSpec> = {
  display: { size: 28, lineHeight: 34, weight: 800, tracking: -0.8 },
  title: { size: 26, lineHeight: 32, weight: 800, tracking: -0.6 },
  h1: { size: 22, lineHeight: 28, weight: 800, tracking: -0.4 },
  h2: { size: 19, lineHeight: 25, weight: 800, tracking: -0.3 },
  h3: { size: 16, lineHeight: 22, weight: 700, tracking: -0.2 },
  body: { size: 15, lineHeight: 22, weight: 400, tracking: 0 },
  bodyStrong: { size: 15, lineHeight: 22, weight: 600, tracking: 0 },
  small: { size: 14, lineHeight: 20, weight: 400, tracking: 0 },
  smallStrong: { size: 14, lineHeight: 20, weight: 600, tracking: 0 },
  label: { size: 13, lineHeight: 18, weight: 600, tracking: 0 },
  caption: { size: 12, lineHeight: 16, weight: 600, tracking: 0 },
  overline: { size: 12, lineHeight: 16, weight: 800, tracking: 0.6 },
  button: { size: 16, lineHeight: 22, weight: 700, tracking: -0.1 },
  stat: { size: 22, lineHeight: 28, weight: 800, tracking: -0.4 },
  code: { size: 32, lineHeight: 38, weight: 800, tracking: 6 },
};

/** Arabic glyphs need taller lines and must never be letter-spaced (it breaks joining). */
export const ARABIC_LINE_HEIGHT_SCALE = 1.22;
