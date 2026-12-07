import { StyleSheet, View } from 'react-native';

import type { NearbyPro, Review } from '@/data/types';
import { useL10n } from '@/i18n/useL10n';
import { colors, radii, space } from '@/theme';

import { Stars, Text } from './ui';

/** A client's words, set large on saffron, signed underneath. */
export function ReviewCard({ review, pro }: { review: Review; pro: NearbyPro }) {
  const l = useL10n();
  const service = pro.services.find((s) => s.id === review.serviceId);
  const author = `${review.authorFirstName} ${review.authorLastInitial}.`;
  return (
    <View style={styles.card}>
      <Text variant="body" weight={500} style={styles.quote}>
        « {l.tr(review.text)} »
      </Text>
      <View style={styles.foot}>
        <View style={styles.flex}>
          <Text variant="smallStrong" weight={700} numberOfLines={1}>
            {author}
          </Text>
          <Text variant="caption" weight={500} color="muted" numberOfLines={1}>
            {l.tr(service?.name)} · {l.relativeDays(review.daysAgo)}
          </Text>
        </View>
        <Stars value={review.rating} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.accentSoft, borderRadius: radii.card, padding: space.xl, gap: space.md },
  quote: { fontSize: 16, lineHeight: 24 },
  foot: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  flex: { flex: 1 },
});
