import { router } from 'expo-router';
import { Star, Wallet } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState, Icon, Text } from '@/components/ui';
import { useMyPro, usePro, useProBookings } from '@/data/queries';
import type { Booking } from '@/data/types';
import { JobCard } from '@/features/pro/JobCard';
import { useL10n } from '@/i18n/useL10n';
import { colors, radii, screenPadding, space } from '@/theme';

const amountOf = (b: Booking) => b.finalPrice ?? (b.priceEstimate ?? 0) + b.travelFee;

function startOfWeek(now: Date): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // Monday
  return d.getTime();
}

function startOfMonth(now: Date): number {
  return new Date(now.getFullYear(), now.getMonth(), 1).getTime();
}

export default function ProEarnings() {
  const l = useL10n();
  const { data: myPro } = useMyPro();
  const { data: listing } = usePro(myPro?.id);
  const { data: bookings = [] } = useProBookings(myPro?.id);
  // Period boundaries are fixed when the screen opens.
  const [now] = useState(() => new Date());

  const stats = useMemo(() => {
    const done = bookings.filter((b) => b.status === 'completed');
    const week = startOfWeek(now);
    const month = startOfMonth(now);
    const sum = (list: Booking[]) => list.reduce((acc, b) => acc + amountOf(b), 0);
    const inWeek = done.filter((b) => Date.parse(b.createdAt) >= week);
    const inMonth = done.filter((b) => Date.parse(b.createdAt) >= month);
    return {
      done,
      week: { amount: sum(inWeek), count: inWeek.length },
      month: { amount: sum(inMonth), count: inMonth.length },
      total: { amount: sum(done), count: done.length },
    };
  }, [bookings, now]);

  if (!myPro) return null;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="title" accessibilityRole="header">
          {l.t('proMode.earningsTitle')}
        </Text>

        <View style={styles.hero}>
          <Text variant="label" color="onInkMuted">
            {l.t('proMode.month')}
          </Text>
          <Text variant="display" color="white" style={styles.heroAmount}>
            {l.price(stats.month.amount)}
          </Text>
          <Text variant="small" color="onInkMuted">
            {l.t('proMode.jobs', { count: stats.month.count })}
          </Text>
        </View>

        <View style={styles.grid}>
          <View style={styles.tile}>
            <Text variant="label" color="muted">
              {l.t('proMode.week')}
            </Text>
            <Text variant="stat">{l.price(stats.week.amount)}</Text>
            <Text variant="label" color="muted" weight={500}>
              {l.t('proMode.jobs', { count: stats.week.count })}
            </Text>
          </View>
          <View style={styles.tile}>
            <Text variant="label" color="muted">
              {l.t('proMode.total')}
            </Text>
            <Text variant="stat">{l.price(stats.total.amount)}</Text>
            <View style={styles.inline}>
              <Icon icon={Star} size={14} color="accent" fill="accent" strokeWidth={1.5} />
              <Text variant="label" color="muted" weight={500}>
                {myPro.reviewsCount ? `${l.rating(myPro.rating)} · ${l.t('pro.reviews', { count: myPro.reviewsCount })}` : l.t('proMode.jobs', { count: stats.total.count })}
              </Text>
            </View>
          </View>
        </View>

        <Text variant="label" color="muted" weight={500}>
          {l.t('proMode.earningsNote')}
        </Text>

        <Text variant="h2" style={styles.recent}>
          {l.t('proMode.recent')}
        </Text>
        {stats.done.length === 0 ? (
          <EmptyState icon={Wallet} title={l.t('proMode.earningsTitle')} body={l.t('proMode.earningsEmpty')} />
        ) : (
          <View style={styles.list}>
            {stats.done.slice(0, 20).map((b) => (
              <JobCard key={b.id} booking={b} services={listing?.services ?? []} onPress={() => router.push({ pathname: '/job/[id]', params: { id: b.id } })} />
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: screenPadding, paddingTop: space.lg, paddingBottom: space.huge, gap: space.lg },
  hero: { backgroundColor: colors.ink, borderRadius: radii.cardLg, padding: space.xxl, gap: space.xs },
  heroAmount: { fontSize: 34, lineHeight: 40 },
  grid: { flexDirection: 'row', gap: space.md },
  tile: { flex: 1, backgroundColor: colors.card, borderRadius: radii.card, borderWidth: 1, borderColor: colors.border, padding: space.lg, gap: 2 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  recent: { marginTop: space.md },
  list: { gap: space.md },
});
