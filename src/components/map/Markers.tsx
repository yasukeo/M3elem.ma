import { House } from 'lucide-react-native';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Avatar, Icon, Text } from '@/components/ui';
import { useL10n } from '@/i18n/useL10n';
import { colors, radii, shadows } from '@/theme';

/** Pill marker: initials + rating. Dark when selected. */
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
  return (
    <View style={styles.pinWrap}>
      <View style={[styles.pin, selected ? styles.pinOn : styles.pinOff]}>
        <Avatar initials={initials} seed={seed} size={30} radius={15} />
        <Text variant="smallStrong" weight={800} color={selected ? 'white' : 'ink'} ltr>
          {l.rating(rating)}
        </Text>
      </View>
    </View>
  );
});

/** "You are here" — halo + dot. */
export function UserDot() {
  return (
    <View style={styles.halo}>
      <View style={styles.dot} />
    </View>
  );
}

/** Pro on the move (tracking). */
export function MovingPro({ initials, seed }: { initials: string; seed: string }) {
  return (
    <View style={styles.movingWrap}>
      <Avatar initials={initials} seed={seed} size={52} radius={26} ring />
    </View>
  );
}

/** Destination (tracking). */
export function HomePin() {
  return (
    <View style={styles.pinWrap}>
      <View style={styles.home}>
        <Icon icon={House} size={22} color="white" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Padding gives the shadow room — custom marker views are clipped to their bounds.
  pinWrap: { padding: 8 },
  pin: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
    paddingStart: 4,
    paddingEnd: 12,
    borderRadius: radii.pill,
    direction: 'ltr',
    ...shadows.md,
  },
  pinOff: { backgroundColor: colors.card },
  pinOn: { backgroundColor: colors.ink },
  halo: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(96, 80, 220, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primary,
    borderWidth: 3,
    borderColor: colors.white,
    ...shadows.sm,
  },
  movingWrap: { padding: 8, ...shadows.md },
  home: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.md,
  },
});
