import { House } from 'lucide-react-native';
import { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';

import { Icon, Text } from '@/components/ui';
import { useL10n } from '@/i18n/useL10n';
import { colors, shadows, tintFor } from '@/theme';

/**
 * Pro on the map: a little arch (doorway) in the pro's tint with their initials and a saffron
 * rating badge. The selected pin turns ink and grows.
 * Custom marker views are snapshotted on Android, so no animation lives inside them.
 */
export const ProPin = memo(function ProPin({
  initials,
  seed,
  rating,
  selected,
}: {
  initials: string;
  seed: string;
  rating: number;
  selected?: boolean;
}) {
  const l = useL10n();
  const tint = tintFor(seed);
  const scale = selected ? 1.18 : 1;
  return (
    <View style={styles.pinWrap}>
      <View
        style={[
          styles.arch,
          { backgroundColor: selected ? colors.ink : tint.bg, width: 48 * scale, height: 56 * scale, borderTopLeftRadius: 26 * scale, borderTopRightRadius: 26 * scale, borderBottomEndRadius: 26 * scale },
        ]}
      >
        <Text variant="caption" weight={800} face="display" ltr style={{ color: selected ? colors.white : tint.fg, fontSize: 13 * scale }}>
          {initials}
        </Text>
      </View>
      <View style={styles.badge}>
        <Text variant="caption" weight={800} ltr style={styles.badgeText}>
          {l.rating(rating)}
        </Text>
      </View>
    </View>
  );
});

/** "You are here": a cobalt dot with two waves rolling out. */
export function UserDot() {
  return (
    <View style={styles.userWrap}>
      <Wave delay={0} />
      <Wave delay={1300} />
      <View style={styles.dot} />
    </View>
  );
}

function Wave({ delay }: { delay: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withDelay(delay, withRepeat(withTiming(1, { duration: 2600, easing: Easing.out(Easing.quad) }), -1, false)));
  }, [delay, t]);
  const style = useAnimatedStyle(() => ({ opacity: 0.55 * (1 - t.value), transform: [{ scale: 0.25 + t.value * 0.75 }] }));
  return <Animated.View style={[styles.wave, style]} />;
}

/** The pro driving to you (tracking). */
export function MovingPro({ initials, seed }: { initials: string; seed: string }) {
  const tint = tintFor(seed);
  return (
    <View style={styles.pinWrap}>
      <View style={[styles.arch, styles.moving, { backgroundColor: tint.bg }]}>
        <Text variant="caption" weight={800} face="display" ltr style={{ color: tint.fg, fontSize: 13 }}>
          {initials}
        </Text>
      </View>
    </View>
  );
}

/** Destination (tracking). */
export function HomePin() {
  return (
    <View style={styles.pinWrap}>
      <View style={styles.home}>
        <Icon icon={House} size={20} color="white" strokeWidth={2.3} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Padding gives the shadow and badge room — custom marker views are clipped to their bounds.
  pinWrap: { paddingTop: 14, paddingHorizontal: 20, paddingBottom: 10 },
  arch: {
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomStartRadius: 8,
    borderWidth: 3,
    borderColor: colors.white,
    ...shadows.md,
  },
  moving: { width: 46, height: 56, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderBottomEndRadius: 24 },
  badge: {
    position: 'absolute',
    top: 4,
    end: 4,
    backgroundColor: colors.accent,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: colors.white,
    paddingHorizontal: 5,
  },
  badgeText: { fontSize: 11, lineHeight: 14, color: colors.onAccent },
  userWrap: { width: 200, height: 200, alignItems: 'center', justifyContent: 'center' },
  wave: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 2,
    borderColor: colors.primaryWave,
    backgroundColor: colors.primaryHalo,
  },
  dot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.primary,
    borderWidth: 4,
    borderColor: colors.white,
    ...shadows.primary,
  },
  home: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.md,
  },
});
