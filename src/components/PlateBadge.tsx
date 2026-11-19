import { StyleSheet, View } from 'react-native';

import type { Vehicle } from '@/data/types';
import { colors, space } from '@/theme';

import { Text } from './ui';

/**
 * Moroccan licence plate: 12345 | أ | 6 (serial | Arabic letter | prefecture code).
 * Always laid out left-to-right, as on the physical plate, in every UI language.
 */
export function PlateBadge({ plate }: { plate: Vehicle['plate'] }) {
  const label = `${plate.number} ${plate.letter} ${plate.region}`;
  return (
    <View style={styles.plate} accessible accessibilityLabel={label}>
      <Text variant="smallStrong" weight={800} ltr>
        {plate.number}
      </Text>
      <View style={styles.sep} />
      <Text variant="smallStrong" weight={700} ltr style={styles.letter}>
        {plate.letter}
      </Text>
      <View style={styles.sep} />
      <Text variant="smallStrong" weight={800} ltr>
        {plate.region}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  plate: {
    direction: 'ltr',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderWidth: 1.5,
    borderColor: colors.ink,
    borderRadius: 8,
    paddingHorizontal: space.sm + 2,
    height: 30,
    backgroundColor: colors.card,
  },
  sep: { width: 1.5, height: 16, backgroundColor: colors.ink },
  letter: { lineHeight: 20 },
});
