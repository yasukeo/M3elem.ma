import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { useIsRTL } from '@/i18n/direction';
import { colors, shadows, space, type ColorToken } from '@/theme';

import { Text } from './Text';

const PAD = 4;

type Tone = 'light' | 'cobalt' | 'night';

const tones: Record<Tone, { track: ColorToken; thumb: ColorToken; on: ColorToken; off: ColorToken }> = {
  /** White pill sliding on porcelain. */
  light: { track: 'fillPressed', thumb: 'card', on: 'ink', off: 'muted' },
  /** Cobalt pill with white label (language picker). */
  cobalt: { track: 'background', thumb: 'primary', on: 'white', off: 'ink' },
  /** Pro mode. */
  night: { track: 'nightCard', thumb: 'primary', on: 'white', off: 'nightMuted' },
};

/** Pill segmented control whose thumb springs between options. */
export function SegmentedControl<T extends string>({
  segments,
  value,
  onChange,
  tone = 'light',
  height = 52,
}: {
  segments: { value: T; label: string; face?: 'arabic' }[];
  value: T;
  onChange: (value: T) => void;
  tone?: Tone;
  height?: number;
}) {
  const isRTL = useIsRTL();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, segments.findIndex((s) => s.value === value));
  const segW = width > 0 ? (width - PAD * 2) / segments.length : 0;
  const x = useSharedValue(0);
  const t = tones[tone];

  useEffect(() => {
    // Transforms are never mirrored, so move "towards the end" by hand in RTL.
    x.set(withSpring(index * segW * (isRTL ? -1 : 1), { damping: 16, stiffness: 200, mass: 0.9 }));
  }, [index, segW, isRTL, x]);

  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View
      style={[styles.track, { height, borderRadius: height / 2, backgroundColor: colors[t.track] }]}
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      accessibilityRole="tablist"
    >
      {segW > 0 ? (
        <Animated.View
          style={[
            styles.thumb,
            { width: segW, borderRadius: (height - PAD * 2) / 2, backgroundColor: colors[t.thumb] },
            tone === 'cobalt' ? shadows.primary : shadows.sm,
            thumb,
          ]}
        />
      ) : null}
      {segments.map((s) => {
        const selected = s.value === value;
        return (
          <Pressable
            key={s.value}
            onPress={() => onChange(s.value)}
            style={styles.segment}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={s.label}
          >
            <Text variant="smallStrong" weight={700} color={selected ? t.on : t.off} numberOfLines={1} align="center">
              {s.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', padding: PAD },
  thumb: { position: 'absolute', top: PAD, bottom: PAD, start: PAD },
  segment: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xs },
});
