import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { StarTile } from '@/components/brand/StarTile';
import { colors, zellige } from '@/theme';

import { Text } from './ui';

const STAR = 38;

/** Confirmée → En route → Sur place → Terminée, as zellige stars: done = cobalt, now = saffron (beating), next = outlined. */
export function StepProgress({ steps, current }: { steps: string[]; current: number }) {
  const progress = useSharedValue(0);
  const share = steps.length > 1 ? Math.min(1, current / (steps.length - 1)) : 0;

  useEffect(() => {
    progress.set(withTiming(share, { duration: 900, easing: Easing.out(Easing.cubic) }));
  }, [share, progress]);
  const fill = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));

  return (
    <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: steps.length - 1, now: current, text: steps[current] }}>
      <View style={styles.row}>
        {/* Track from the first star's centre to the last one's */}
        <View style={[styles.track, { start: `${50 / steps.length}%`, end: `${50 / steps.length}%` }]}>
          <Animated.View style={[styles.fill, fill]} />
        </View>
        {steps.map((label, i) => (
          <View key={label} style={styles.cell}>
            {i === current ? <BeatingStar /> : <StarTile size={STAR} color={i < current ? zellige.cobalt : colors.white} outline={i > current ? colors.borderStrong : undefined} />}
            <Text
              variant="caption"
              weight={i === current ? 800 : i < current ? 600 : 500}
              color={i <= current ? 'ink' : 'subtle'}
              align="center"
              numberOfLines={1}
            >
              {label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function BeatingStar() {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withRepeat(withTiming(1, { duration: 800, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [t]);
  const beat = useAnimatedStyle(() => ({ transform: [{ scale: 1 + t.value * 0.12 }] }));
  return (
    <Animated.View style={beat}>
      <StarTile size={STAR} color={zellige.saffron} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  cell: { flex: 1, alignItems: 'center', gap: 6 },
  track: { position: 'absolute', top: STAR / 2 - 2, height: 4, borderRadius: 2, backgroundColor: colors.border },
  fill: { height: 4, borderRadius: 2, backgroundColor: colors.primary },
});
