import { router } from 'expo-router';
import { CalendarDays, ChevronRight } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ArchFrame } from '@/components/brand/ArchFrame';
import { TAB_BAR_SPACE } from '@/components/FloatingTabBar';
import { EmptyState, Icon, PressableScale, Tag, Text } from '@/components/ui';
import { useBookings, usePro } from '@/data/queries';
import type { Booking } from '@/data/types';
import { useL10n } from '@/i18n/useL10n';
import { initials } from '@/lib/format';
import { colors, radii, screenPadding, shadows, space } from '@/theme';

function BookingRow({ booking, index }: { booking: Booking; index: number }) {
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
    <Animated.View entering={FadeInDown.delay(index * 60).duration(500)}>
    <PressableScale
      onPress={() => router.push({ pathname: '/tracking/[id]', params: { id: booking.id } })}
      style={[styles.row, active && styles.rowActive]}
      accessibilityLabel={`${l.proName(pro)}, ${l.tr(service?.name)}, ${statusLabel}`}
    >
      <ArchFrame width={52} height={62} seed={pro.id} initials={initials(pro.firstName, pro.lastName)} bottomRadius={12} fontSize={16} ring={active ? 2 : undefined} />
      <View style={styles.flex}>
        <Text variant="h3" weight={700} color={active ? 'white' : 'ink'} numberOfLines={1}>
          {l.proName(pro)}
        </Text>
        <Text variant="small" color={active ? 'onPrimaryMuted' : 'muted'} numberOfLines={1}>
          {l.tr(service?.name)}
        </Text>
        <Tag label={statusLabel} tone={active ? 'accent' : 'neutral'} size="sm" style={styles.tag} />
      </View>
      {active ? (
        <View style={styles.go}>
          <Icon icon={ChevronRight} size={20} color="primary" directional />
        </View>
      ) : (
        <Icon icon={ChevronRight} size={20} color="subtle" directional />
      )}
    </PressableScale>
    </Animated.View>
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
        <View style={styles.empty}>
          <EmptyState
            icon={CalendarDays}
            title={l.t('bookings.emptyTitle')}
            body={l.t('bookings.emptyBody')}
            actionLabel={l.t('bookings.findPro')}
            onAction={() => router.push('/results')}
          />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          {[
            { key: 'active', label: l.t('bookings.active'), items: active },
            { key: 'history', label: l.t('bookings.history'), items: history },
          ]
            .filter((g) => g.items.length > 0)
            .map((g) => (
              <View key={g.key} style={styles.group}>
                <Text variant="h2">{g.label}</Text>
                {g.items.map((b, i) => (
                  <BookingRow key={b.id} booking={b} index={i} />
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
  empty: { flex: 1, paddingBottom: TAB_BAR_SPACE },
  flex: { flex: 1, gap: 2 },
  title: { paddingHorizontal: screenPadding, paddingTop: space.lg, paddingBottom: space.sm },
  scroll: { paddingHorizontal: screenPadding, paddingBottom: TAB_BAR_SPACE, gap: space.xl },
  group: { gap: space.md, marginTop: space.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radii.card,
    backgroundColor: colors.card,
  },
  rowActive: { backgroundColor: colors.primary, ...shadows.primary },
  go: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  tag: { marginTop: space.xs },
  placeholder: { height: 92 },
});
