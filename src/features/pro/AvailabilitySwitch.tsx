import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { StarTile } from '@/components/brand/StarTile';
import { Text } from '@/components/ui';
import { useIsRTL } from '@/i18n/direction';
import { colors } from '@/theme';

const HEIGHT = 76;
const KNOB = 60;
const PAD = 8;

/**
 * The pro's big on/off: a mint pill when available, night when paused. The knob is a
 * zellige star that slides across and turns half a revolution.
 */
export function AvailabilitySwitch({
  value,
  onChange,
  title,
  subtitle,
}: {
  value: boolean;
  onChange: (next: boolean) => void;
  title: string;
  subtitle: string;
}) {
  const isRTL = useIsRTL();
  const [width, setWidth] = useState(0);
  const on = useSharedValue(value ? 1 : 0);

  useEffect(() => {
    on.set(withSpring(value ? 1 : 0, { damping: 15, stiffness: 160 }));
  }, [value, on]);

  const travel = Math.max(0, width - KNOB - PAD * 2);
  const dir = isRTL ? -1 : 1;
  const knob = useAnimatedStyle(() => ({
    transform: [{ translateX: on.value * travel * dir }, { rotate: `${on.value * 180}deg` }],
  }));
  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(on.value, [0, 1], [colors.nightRaised, colors.online]),
  }));
  // Text sits on the side the knob isn't on.
  const label = useAnimatedStyle(() => ({
    opacity: withTiming(1),
    transform: [{ translateX: (1 - on.value) * (KNOB + PAD) * dir }],
  }));

  return (
    <Pressable
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        onChange(!value);
      }}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={title}
      accessibilityHint={subtitle}
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
    >
      <Animated.View style={[styles.track, track]}>
        <Animated.View style={[styles.label, label]}>
          <Text variant="h2" color="white" numberOfLines={1}>
            {title}
          </Text>
          <Text variant="caption" weight={500} color="onPrimaryMuted" numberOfLines={1}>
            {subtitle}
          </Text>
        </Animated.View>
        <Animated.View style={[styles.knob, knob]}>
          <View style={styles.knobBg} />
          <StarTile size={42} color={colors.white} />
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: { height: HEIGHT, borderRadius: HEIGHT / 2, justifyContent: 'center', overflow: 'hidden' },
  label: { position: 'absolute', start: 28, end: KNOB + PAD * 2 + 8, gap: 2 },
  knob: { position: 'absolute', start: PAD, width: KNOB, height: KNOB, alignItems: 'center', justifyContent: 'center' },
  knobBg: { position: 'absolute', width: KNOB, height: KNOB, borderRadius: KNOB / 2, backgroundColor: colors.glass },
});
