import type { ViewStyle } from 'react-native';

/** 8-pt rhythm (with 4 for hairline adjustments). */
export const space = {
  0: 0,
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
  giant: 56,
} as const;

export const screenPadding = space.xl;

export const radii = {
  xs: 8,
  sm: 12,
  md: 14,
  button: 16,
  input: 18,
  card: 20,
  cardLg: 22,
  tile: 22,
  hero: 28,
  pill: 999,
} as const;

/** Minimum touch target (Apple HIG / Material). */
export const hitTarget = 44;

/** Soft shadows only (cross-platform via boxShadow on the New Architecture). */
export const shadows = {
  none: {} as ViewStyle,
  sm: { boxShadow: '0px 1px 3px rgba(15, 18, 34, 0.06)' } as ViewStyle,
  md: { boxShadow: '0px 6px 18px rgba(15, 18, 34, 0.08)' } as ViewStyle,
  lg: { boxShadow: '0px 12px 32px rgba(15, 18, 34, 0.14)' } as ViewStyle,
  primary: { boxShadow: '0px 8px 20px rgba(96, 80, 220, 0.28)' } as ViewStyle,
} as const;
