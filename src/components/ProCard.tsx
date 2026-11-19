import { BadgeCheck } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import type { NearbyPro } from '@/data/types';
import { useL10n } from '@/i18n/useL10n';
import { initials } from '@/lib/format';
import { colors, radii, space } from '@/theme';

import { Avatar, Icon, PressableScale, RatingLine, Tag, Text } from './ui';

export function VerifiedBadge({ size = 18 }: { size?: number }) {
  return <Icon icon={BadgeCheck} size={size} color="white" fill="primary" strokeWidth={2} />;
}

/** Compact card for Home's horizontal "Près de chez vous" rail. */
export function ProCard({ pro, onPress, width = 280 }: { pro: NearbyPro; onPress?: () => void; width?: number }) {
  const l = useL10n();
  const trade = l.categoryName(pro.categorySlug);
  return (
    <PressableScale
      onPress={onPress}
      style={[styles.card, { width }]}
      accessibilityLabel={`${l.proName(pro)}, ${trade}, ${l.rating(pro.rating)}, ${l.distance(pro.distanceKm)}`}
    >
      <View style={styles.top}>
        <Avatar initials={initials(pro.firstName, pro.lastName)} seed={pro.id} size={56} />
        <View style={styles.flex}>
          <View style={styles.nameRow}>
            <Text variant="h3" weight={800} numberOfLines={1} style={styles.shrink}>
              {l.proCompactName(pro)}
            </Text>
            {pro.verified ? <VerifiedBadge /> : null}
          </View>
          <Text variant="small" color="muted" numberOfLines={1}>
            {trade} · {l.t('pro.years', { count: pro.yearsExperience })}
          </Text>
        </View>
      </View>
      <View style={styles.bottom}>
        <RatingLine rating={pro.rating} count={pro.reviewsCount} distanceKm={pro.distanceKm} />
        {pro.isAvailable ? <Tag label={l.t('common.availableShort')} tone="success" size="sm" /> : null}
      </View>
    </PressableScale>
  );
}

/** Row card for the results bottom sheet. */
export function ProListItem({ pro, selected, onPress }: { pro: NearbyPro; selected?: boolean; onPress?: () => void }) {
  const l = useL10n();
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.985}
      style={[styles.row, selected ? styles.rowSelected : null]}
      accessibilityLabel={`${l.proName(pro)}, ${l.rating(pro.rating)}, ${l.distance(pro.distanceKm)}, ${l.t('common.from')} ${l.price(pro.priceFrom)}`}
    >
      <Avatar initials={initials(pro.firstName, pro.lastName)} seed={pro.id} size={64} radius={18} online={pro.isAvailable} />
      <View style={styles.flex}>
        <View style={styles.nameRow}>
          <Text variant="h3" weight={700} numberOfLines={1} style={styles.shrink}>
            {l.proName(pro)}
          </Text>
          {pro.verified ? <VerifiedBadge /> : null}
        </View>
        <Text variant="small" color="muted" numberOfLines={1}>
          {l.t('pro.yearsExperience', { count: pro.yearsExperience })}
        </Text>
        <RatingLine rating={pro.rating} count={pro.reviewsCount} distanceKm={pro.distanceKm} />
      </View>
      <View style={styles.price}>
        <Text variant="label" color="muted" weight={500}>
          {l.t('common.from')}
        </Text>
        <Text variant="h2" weight={800} numberOfLines={1}>
          {l.price(pro.priceFrom)}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  shrink: { flexShrink: 1 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
    gap: space.lg,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md + 2,
    backgroundColor: colors.card,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
  },
  rowSelected: { borderColor: colors.primary, backgroundColor: colors.primaryTint, borderWidth: 1.5 },
  price: { alignItems: 'flex-end', gap: 0 },
});
