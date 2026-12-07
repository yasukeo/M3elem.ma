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

/** Round everywhere: cards 28, heroes 36–40, controls are pills (height / 2). */
export const radii = {
  xs: 8,
  sm: 14,
  md: 18,
  button: 999,
  input: 999,
  card: 28,
  cardLg: 32,
  tile: 24,
  hero: 36,
  sheet: 40,
  pill: 999,
} as const;

/** Minimum touch target (Apple HIG / Material). */
export const hitTarget = 44;

/** Soft shadows only (cross-platform via boxShadow on the New Architecture). */
export const shadows = {
  none: {} as ViewStyle,
  sm: { boxShadow: '0px 2px 8px rgba(11, 15, 46, 0.05)' } as ViewStyle,
  md: { boxShadow: '0px 10px 24px rgba(11, 15, 46, 0.10)' } as ViewStyle,
  lg: { boxShadow: '0px 18px 40px rgba(11, 15, 46, 0.16)' } as ViewStyle,
  dock: { boxShadow: '0px 18px 40px rgba(11, 15, 46, 0.35)' } as ViewStyle,
  primary: { boxShadow: '0px 14px 32px rgba(35, 64, 240, 0.32)' } as ViewStyle,
} as const;
