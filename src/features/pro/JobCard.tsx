import { CalendarClock, ChevronRight, MapPin, Zap } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Icon, PressableScale, Tag, Text } from '@/components/ui';
import type { Booking, BookingStatus, ProService } from '@/data/types';
import { useL10n } from '@/i18n/useL10n';
import { formatClock, formatDay } from '@/lib/format';
import { colors, radii, space } from '@/theme';

type Tone = 'success' | 'primary' | 'neutral' | 'outline' | 'accent';

export const jobStatus: Record<BookingStatus, { key: string; tone: Tone }> = {
  pending: { key: 'proMode.statusPending', tone: 'accent' },
  confirmed: { key: 'proMode.statusConfirmed', tone: 'primary' },
  en_route: { key: 'proMode.statusEnRoute', tone: 'primary' },
  on_site: { key: 'proMode.statusOnSite', tone: 'success' },
  completed: { key: 'proMode.statusCompleted', tone: 'neutral' },
  cancelled: { key: 'proMode.statusCancelled', tone: 'outline' },
};

export function JobCard({ booking, services, onPress }: { booking: Booking; services: ProService[]; onPress: () => void }) {
  const l = useL10n();
  const service = services.find((s) => s.id === booking.serviceId);
  const status = jobStatus[booking.status];
  const scheduled = booking.scheduledAt ? new Date(booking.scheduledAt) : null;
  const amount = booking.finalPrice ?? (booking.priceEstimate ?? 0) + booking.travelFee;
  const highlight = booking.status === 'pending';
  // Pro mode is night-themed: quiet statuses sit on a raised night pill.
  const tagTone = status.tone === 'neutral' || status.tone === 'outline' ? 'night' : status.tone;

  return (
    <PressableScale onPress={onPress} scaleTo={0.985} style={[styles.card, highlight && styles.cardNew]} accessibilityLabel={`${l.tr(service?.name)}, ${l.t(status.key as 'proMode.statusPending')}`}>
      <View style={styles.top}>
        <Tag label={l.t(status.key as 'proMode.statusPending')} tone={tagTone} size="sm" />
        <Text variant="label" color="nightMuted" weight={500} ltr>
          {formatClock(new Date(booking.createdAt))}
        </Text>
      </View>
      <View style={styles.middle}>
        <View style={styles.flex}>
          <Text variant="h3" weight={800} color="white" numberOfLines={1}>
            {l.tr(service?.name)}
          </Text>
          <View style={styles.inline}>
            <Icon icon={scheduled ? CalendarClock : Zap} size={15} color={scheduled ? 'nightMuted' : 'accent'} />
            <Text variant="small" color="nightMuted" numberOfLines={1}>
              {scheduled ? `${formatDay(scheduled, l.lang)} · ${formatClock(scheduled)}` : l.t('proMode.asap')}
            </Text>
          </View>
          <View style={styles.inline}>
            <Icon icon={MapPin} size={15} color="nightMuted" />
            <Text variant="small" color="nightMuted" numberOfLines={1} style={styles.flex}>
              {booking.addressText}
            </Text>
          </View>
        </View>
        <View style={styles.price}>
          <Text variant="h2" color="white">
            {l.price(amount)}
          </Text>
          <Icon icon={ChevronRight} size={20} color="nightMuted" directional />
        </View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 4 },
  card: { backgroundColor: colors.nightCard, borderRadius: radii.card, borderWidth: 1.5, borderColor: colors.nightCard, padding: space.lg + 2, gap: space.md },
  cardNew: { borderColor: colors.accent },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  middle: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  price: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
});
