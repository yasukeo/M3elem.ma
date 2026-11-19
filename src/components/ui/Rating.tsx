import { Star } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { useL10n } from '@/i18n/useL10n';
import { space } from '@/theme';

import { Icon } from './Icon';
import { Text } from './Text';

/** ★ 4,9 (128) · 1,2 km */
export function RatingLine({ rating, count, distanceKm, size = 'md' }: { rating: number; count?: number; distanceKm?: number; size?: 'sm' | 'md' }) {
  const l = useL10n();
  const variant = size === 'sm' ? 'label' : 'small';
  return (
    <View style={styles.row} accessibilityLabel={`${l.rating(rating)} / 5`}>
      <Icon icon={Star} size={size === 'sm' ? 14 : 16} color="accent" fill="accent" strokeWidth={1.5} />
      <Text variant={variant} weight={800}>
        {l.rating(rating)}
      </Text>
      {count !== undefined ? (
        <Text variant={variant} color="muted">
          ({l.int(count)})
        </Text>
      ) : null}
      {distanceKm !== undefined ? (
        <Text variant={variant} color="muted" numberOfLines={1}>
          · {l.distance(distanceKm)}
        </Text>
      ) : null}
    </View>
  );
}

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <View style={styles.stars} accessibilityLabel={`${value} / 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Icon key={i} icon={Star} size={size} color={i < Math.round(value) ? 'accent' : 'border'} fill={i < Math.round(value) ? 'accent' : 'border'} strokeWidth={1.5} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  stars: { flexDirection: 'row', gap: 2 },
});
