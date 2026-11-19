import type { ReactNode } from 'react';
import { ScrollView, type StyleProp, type ViewStyle } from 'react-native';

import { screenPadding } from '@/theme';

/**
 * Horizontal scroller. On the New Architecture both iOS and Android native scroll
 * views take their direction from Yoga's resolved layout direction, so this starts
 * at the logical start edge in native RTL *and* in soft RTL (Expo Go) — no mirroring hacks.
 */
export function HList({
  children,
  gap = 12,
  padding = screenPadding,
  style,
  contentStyle,
}: {
  children: ReactNode;
  gap?: number;
  padding?: number;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={style}
      contentContainerStyle={[{ paddingHorizontal: padding, gap }, contentStyle]}
    >
      {children}
    </ScrollView>
  );
}
