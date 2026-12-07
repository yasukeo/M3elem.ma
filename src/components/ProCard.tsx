import { BadgeCheck, Star } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { ArchFrame } from '@/components/brand/ArchFrame';
import type { NearbyPro } from '@/data/types';
import { useL10n } from '@/i18n/useL10n';
import { initials } from '@/lib/format';
import { colors, radii, space } from '@/theme';

import { Icon, PressableScale, Text } from './ui';

export function VerifiedBadge({ size = 18 }: { size?: number }) {
  return <Icon icon={BadgeCheck} size={size} color="white" fill="primary" strokeWidth={2} />;
}

/** Saffron pill: ★ 4,9 (128) */
export function RatingPill({ rating, count }: { rating: number; count?: number }) {
  const l = useL10n();
  return (
    <View style={styles.ratingPill} accessibilityLabel={`${l.rating(rating)} / 5`}>
      <Icon icon={Star} size={12} color="accentInk" fill="accentInk" strokeWidth={1.5} />
      <Text variant="caption" weight={800}>
        {l.rating(rating)}
      </Text>
      {count !== undefined ? (
        <Text variant="caption" weight={500} color="muted">
          ({l.int(count)})
        </Text>
      ) : null}
    </View>
  );
}

/** Home rail: the pro in an arch, name, trade · distance, rating. */
export function ProCard({ pro, onPress, width = 172 }: { pro: NearbyPro; onPress?: () => void; width?: number }) {
  const l = useL10n();
  const trade = l.categoryName(pro.categorySlug);
  return (
    <PressableScale
      onPress={onPress}
      style={[styles.card, { width }]}
      accessibilityLabel={`${l.proName(pro)}, ${trade}, ${l.rating(pro.rating)}, ${l.distance(pro.distanceKm)}`}
    >
      <ArchFrame width={width - 24} height={150} seed={pro.id} initials={initials(pro.firstName, pro.lastName)} bottomRadius={20} fontSize={34}>
        {pro.isAvailable ? <View style={styles.onlineDot} /> : null}
      </ArchFrame>
      <View style={styles.nameRow}>
        <Text variant="h3" numberOfLines={1} style={styles.shrink}>
          {l.proCompactName(pro)}
        </Text>
        {pro.verified ? <VerifiedBadge size={16} /> : null}
      </View>
      <View style={styles.metaRow}>
        <Text variant="label" weight={500} color="muted" numberOfLines={1} style={styles.shrink}>
          {trade} · {l.distance(pro.distanceKm)}
        </Text>
        <View style={styles.inline}>
          <Icon icon={Star} size={13} color="accent" fill="accent" strokeWidth={1.5} />
          <Text variant="label" weight={800}>
            {l.rating(pro.rating)}
          </Text>
        </View>
      </View>
    </PressableScale>
  );
}

/** Results sheet row: arch, name, experience · distance, rating pill, "dès / 150 / DH". */
export function ProListItem({ pro, selected, onPress }: { pro: NearbyPro; selected?: boolean; onPress?: () => void }) {
  const l = useL10n();
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.97}
      style={[styles.row, { backgroundColor: selected ? colors.primarySoft : colors.fill }]}
      accessibilityLabel={`${l.proName(pro)}, ${l.rating(pro.rating)}, ${l.distance(pro.distanceKm)}, ${l.t('common.from')} ${l.price(pro.priceFrom)}`}
    >
      <ArchFrame width={58} height={70} seed={pro.id} initials={initials(pro.firstName, pro.lastName)} bottomRadius={14} fontSize={17} />
      <View style={styles.flex}>
        <View style={styles.nameRow}>
          <Text variant="h3" numberOfLines={1} style={styles.shrink}>
            {l.proName(pro)}
          </Text>
          {pro.verified ? <VerifiedBadge size={16} /> : null}
        </View>
        <Text variant="label" weight={500} color="muted" numberOfLines={1}>
          {l.t('pro.years', { count: pro.yearsExperience })} · {l.distance(pro.distanceKm)}
        </Text>
        <View style={styles.badges}>
          <RatingPill rating={pro.rating} count={pro.reviewsCount} />
          {pro.isAvailable ? (
            <View style={styles.inline}>
              <View style={styles.dot} />
              <Text variant="caption" weight={700} color="success">
                {l.t('common.availableShort')}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
      <View style={styles.price}>
        <Text variant="caption" weight={600} color="muted">
          {l.t('common.fromLower')}
        </Text>
        <Text variant="stat" ltr style={styles.priceValue}>
          {l.int(pro.priceFrom)}
        </Text>
        <Text variant="caption" weight={600} color="muted">
          DH
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 3 },
  shrink: { flexShrink: 1 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  card: { backgroundColor: colors.card, borderRadius: radii.card + 2, padding: space.md, paddingBottom: space.lg, gap: space.sm + 2 },
  onlineDot: { position: 'absolute', top: 12, end: 14, width: 13, height: 13, borderRadius: 7, backgroundColor: colors.online, borderWidth: 2.5, borderColor: colors.white },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm, marginTop: -4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md + 2, padding: space.md, paddingEnd: space.lg, borderRadius: radii.card },
  badges: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: 2 },
  ratingPill: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.accentSoft, borderRadius: radii.pill, paddingHorizontal: 9, paddingVertical: 3 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.online },
  price: { alignItems: 'flex-end' },
  priceValue: { fontSize: 19, lineHeight: 24 },
});
