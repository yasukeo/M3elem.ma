import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { useIsRTL } from '@/i18n/direction';
import { colors, radii, shadows, space } from '@/theme';

import { Text } from './Text';

const PAD = 4;

export function SegmentedControl<T extends string>({
  segments,
  value,
  onChange,
}: {
  segments: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const isRTL = useIsRTL();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, segments.findIndex((s) => s.value === value));
  const segW = width > 0 ? (width - PAD * 2) / segments.length : 0;
  const x = useSharedValue(0);

  useEffect(() => {
    // Transforms are never mirrored, so move "towards the end" by hand in RTL.
    x.value = withSpring(index * segW * (isRTL ? -1 : 1), { damping: 20, stiffness: 220 });
  }, [index, segW, isRTL, x]);

  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View
      style={styles.track}
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      accessibilityRole="tablist"
    >
      {segW > 0 ? <Animated.View style={[styles.thumb, { width: segW }, thumb]} /> : null}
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
            <Text variant="smallStrong" weight={700} color={selected ? 'ink' : 'muted'} numberOfLines={1} align="center">
              {s.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    backgroundColor: colors.fillPressed,
    borderRadius: radii.input,
    padding: PAD,
    height: 56,
  },
  thumb: {
    position: 'absolute',
    top: PAD,
    bottom: PAD,
    start: PAD,
    borderRadius: radii.md,
    backgroundColor: colors.card,
    ...shadows.sm,
  },
  segment: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.sm },
});
