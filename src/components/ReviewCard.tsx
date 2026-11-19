import { StyleSheet, View } from 'react-native';

import type { NearbyPro, Review } from '@/data/types';
import { useL10n } from '@/i18n/useL10n';
import { space } from '@/theme';

import { Avatar, Card, Stars, Text } from './ui';

export function ReviewCard({ review, pro }: { review: Review; pro: NearbyPro }) {
  const l = useL10n();
  const service = pro.services.find((s) => s.id === review.serviceId);
  const author = `${review.authorFirstName} ${review.authorLastInitial}.`;
  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <Avatar initials={`${review.authorFirstName.charAt(0)}${review.authorLastInitial}`} seed={author} size={44} radius={14} />
        <View style={styles.flex}>
          <Text variant="bodyStrong" weight={700} numberOfLines={1}>
            {author}
          </Text>
          <Text variant="label" color="muted" weight={500} numberOfLines={1}>
            {l.tr(service?.name)} · {l.relativeDays(review.daysAgo)}
          </Text>
        </View>
        <Stars value={review.rating} />
      </View>
      <Text variant="body" color="ink">
        {l.tr(review.text)}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: space.lg, gap: space.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  flex: { flex: 1 },
});
