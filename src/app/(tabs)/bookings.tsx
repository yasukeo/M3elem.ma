import { router } from 'expo-router';
import { CalendarDays, ChevronRight } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar, EmptyState, Icon, PressableScale, Tag, Text } from '@/components/ui';
import { useBookings, usePro } from '@/data/queries';
import type { Booking } from '@/data/types';
import { useL10n } from '@/i18n/useL10n';
import { initials } from '@/lib/format';
import { colors, radii, screenPadding, space } from '@/theme';

function BookingRow({ booking }: { booking: Booking }) {
  const l = useL10n();
  const { data: pro } = usePro(booking.proId);
  if (!pro) return <View style={[styles.row, styles.placeholder]} />;
  const service = pro.services.find((s) => s.id === booking.serviceId);
  const active = booking.status === 'en_route' || booking.status === 'confirmed' || booking.status === 'on_site';
  const statusLabel = l.t(
    booking.status === 'en_route' || booking.status === 'on_site'
      ? 'bookings.statusEnRoute'
      : booking.status === 'confirmed'
        ? 'bookings.statusScheduled'
        : booking.status === 'pending'
          ? 'bookings.statusPending'
          : booking.status === 'cancelled'
            ? 'bookings.statusCancelled'
            : 'bookings.statusDone',
  );

  return (
    <PressableScale
      onPress={active ? () => router.push({ pathname: '/tracking/[id]', params: { id: booking.id } }) : undefined}
      disabled={!active}
      style={[styles.row, active && styles.rowActive]}
      accessibilityLabel={`${l.proName(pro)}, ${l.tr(service?.name)}, ${statusLabel}`}
    >
      <Avatar initials={initials(pro.firstName, pro.lastName)} seed={pro.id} size={52} radius={16} />
      <View style={styles.flex}>
        <Text variant="bodyStrong" weight={700} numberOfLines={1}>
          {l.proName(pro)}
        </Text>
        <Text variant="small" color="muted" numberOfLines={1}>
          {l.tr(service?.name)}
        </Text>
        <Tag label={statusLabel} tone={active ? 'primary' : 'neutral'} size="sm" style={styles.tag} />
      </View>
      {active ? <Icon icon={ChevronRight} size={22} color="muted" directional /> : null}
    </PressableScale>
  );
}

export default function Bookings() {
  const l = useL10n();
  const { data: bookings = [] } = useBookings();
  const isOngoing = (s: string) => s === 'pending' || s === 'confirmed' || s === 'en_route' || s === 'on_site';
  const active = bookings.filter((b) => isOngoing(b.status));
  const history = bookings.filter((b) => !isOngoing(b.status));

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Text variant="title" style={styles.title} accessibilityRole="header">
        {l.t('bookings.title')}
      </Text>
      {bookings.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={l.t('bookings.emptyTitle')}
          body={l.t('bookings.emptyBody')}
          actionLabel={l.t('bookings.findPro')}
          onAction={() => router.push('/results')}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          {[
            { key: 'active', label: l.t('bookings.active'), items: active },
            { key: 'history', label: l.t('bookings.history'), items: history },
          ]
            .filter((g) => g.items.length > 0)
            .map((g) => (
              <View key={g.key} style={styles.group}>
                <Text variant="label" color="muted" uppercase>
                  {g.label}
                </Text>
                {g.items.map((b) => (
                  <BookingRow key={b.id} booking={b} />
                ))}
              </View>
            ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1, gap: 2 },
  title: { paddingHorizontal: screenPadding, paddingTop: space.lg, paddingBottom: space.sm },
  scroll: { paddingHorizontal: screenPadding, paddingBottom: space.huge, gap: space.xxl },
  group: { gap: space.md, marginTop: space.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radii.card,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowActive: { borderColor: colors.primary, backgroundColor: colors.primaryTint },
  tag: { marginTop: space.xs },
  placeholder: { height: 92 },
});
