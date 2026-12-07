import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { CheckCircle2, Inbox, ShieldAlert, Star, Wrench } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, Keyframe } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ArchFrame } from '@/components/brand/ArchFrame';
import { TAB_BAR_SPACE } from '@/components/FloatingTabBar';
import { EmptyState, Icon, SegmentedControl, Text } from '@/components/ui';
import { useMyPro, usePro, useProBookings, useSetAvailability } from '@/data/queries';
import type { Booking } from '@/data/types';
import { AvailabilitySwitch } from '@/features/pro/AvailabilitySwitch';
import { JobCard } from '@/features/pro/JobCard';
import { useL10n } from '@/i18n/useL10n';
import { initials } from '@/lib/format';
import { colors, radii, space } from '@/theme';

type Segment = 'new' | 'active' | 'done';

const inSegment: Record<Segment, (b: Booking) => boolean> = {
  new: (b) => b.status === 'pending',
  active: (b) => b.status === 'confirmed' || b.status === 'en_route' || b.status === 'on_site',
  done: (b) => b.status === 'completed' || b.status === 'cancelled',
};

const amountOf = (b: Booking) => b.finalPrice ?? (b.priceEstimate ?? 0) + b.travelFee;

function barEntering(i: number) {
  return new Keyframe({ 0: { transform: [{ scaleY: 0 }] }, 100: { transform: [{ scaleY: 1 }] } }).duration(700).delay(250 + i * 70);
}

export default function ProRequests() {
  const l = useL10n();
  const { data: myPro } = useMyPro();
  const { data: listing } = usePro(myPro?.id);
  const { data: bookings = [], refetch, isRefetching } = useProBookings(myPro?.id);
  const availability = useSetAvailability();
  const [segment, setSegment] = useState<Segment>('new');
  // Period boundaries fixed when the screen opens (keeps render pure).
  const [now] = useState(() => new Date());

  const stats = useMemo(() => {
    const done = bookings.filter((b) => b.status === 'completed');
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const monday = new Date(now);
    monday.setHours(0, 0, 0, 0);
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    const inMonth = done.filter((b) => Date.parse(b.createdAt) >= monthStart);
    const week = Array.from({ length: 7 }, () => 0);
    for (const b of done) {
      const t = Date.parse(b.createdAt);
      const day = (new Date(t).getDay() + 6) % 7;
      if (t >= monday.getTime()) week[day] = (week[day] ?? 0) + amountOf(b);
    }
    return { month: inMonth.reduce((a, b) => a + amountOf(b), 0), monthCount: inMonth.length, week, today: (now.getDay() + 6) % 7 };
  }, [bookings, now]);

  if (!myPro) return null;
  const list = bookings.filter(inSegment[segment]);
  const counts = { new: bookings.filter(inSegment.new).length, active: bookings.filter(inSegment.active).length };
  const maxDay = Math.max(1, ...stats.week);
  const days = l.t('proMode.weekdays').split(',');

  const empty = {
    new: { icon: Inbox, title: l.t('proMode.emptyNew'), body: l.t('proMode.emptyNewBody') },
    active: { icon: Wrench, title: l.t('proMode.emptyActive'), body: l.t('proMode.emptyActiveBody') },
    done: { icon: CheckCircle2, title: l.t('proMode.emptyDone'), body: l.t('proMode.emptyDoneBody') },
  }[segment];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar style="light" />
      <FlatList
        data={list}
        keyExtractor={(b) => b.id}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} tintColor={colors.white} />}
        ItemSeparatorComponent={() => <View style={styles.sep} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <Animated.View entering={FadeInDown.duration(600)} style={styles.hello}>
              <ArchFrame width={48} height={58} seed={myPro.id} initials={initials(myPro.firstName, myPro.lastName)} bottomRadius={12} fontSize={15} />
              <View style={styles.flex}>
                <Text variant="label" weight={500} color="nightMuted" numberOfLines={1}>
                  {l.t('proMode.espacePro')} · {l.categoryName(myPro.categorySlug)}
                </Text>
                <Text variant="h1" color="white" numberOfLines={1}>
                  {l.t('proMode.hello', { name: myPro.firstName })}
                </Text>
              </View>
              {myPro.reviewsCount ? (
                <View style={styles.rating}>
                  <Icon icon={Star} size={13} color="accent" fill="accent" strokeWidth={1.5} />
                  <Text variant="label" weight={800} color="white">
                    {l.rating(myPro.rating)}
                  </Text>
                </View>
              ) : null}
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(80).duration(600)} style={styles.earnings}>
              <View style={styles.earnHead}>
                <Text variant="label" weight={500} color="nightMuted">
                  {l.t('proMode.earnedMonth')}
                </Text>
                <Text variant="label" weight={700} color="successBright">
                  {l.t('proMode.jobs', { count: stats.monthCount })}
                </Text>
              </View>
              <View style={styles.amount}>
                <Text variant="bigNumber" color="white" ltr>
                  {l.int(stats.month)}
                </Text>
                <Text variant="h2" color="nightMuted">
                  DH
                </Text>
              </View>
              <View style={styles.bars} accessible={false} importantForAccessibility="no-hide-descendants">
                {stats.week.map((v, i) => (
                  <View key={i} style={styles.barCol}>
                    <View style={styles.barSlot}>
                      <Animated.View
                        entering={barEntering(i)}
                        style={[styles.bar, { height: Math.max(6, (v / maxDay) * 44), backgroundColor: i === stats.today ? colors.accent : colors.primary }]}
                      />
                    </View>
                    <Text variant="caption" weight={600} color="nightMuted">
                      {days[i] ?? ''}
                    </Text>
                  </View>
                ))}
              </View>
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(160).duration(600)}>
              <AvailabilitySwitch
                value={myPro.isAvailable}
                onChange={(v) => availability.mutate({ proId: myPro.id, available: v })}
                title={l.t(myPro.isAvailable ? 'proMode.availableTitle' : 'proMode.pausedTitle')}
                subtitle={l.t(myPro.isAvailable ? 'proMode.availableSubV2' : 'proMode.pausedSub')}
              />
            </Animated.View>

            {!myPro.verified ? (
              <View style={styles.review}>
                <Icon icon={ShieldAlert} size={18} color="accent" />
                <Text variant="label" color="white" style={styles.flex}>
                  {l.t('proMode.underReview')}
                </Text>
              </View>
            ) : null}

            <SegmentedControl
              tone="night"
              value={segment}
              onChange={setSegment}
              segments={[
                { value: 'new', label: counts.new ? `${l.t('proMode.segmentNew')} · ${counts.new}` : l.t('proMode.segmentNew') },
                { value: 'active', label: counts.active ? `${l.t('proMode.segmentActive')} · ${counts.active}` : l.t('proMode.segmentActive') },
                { value: 'done', label: l.t('proMode.segmentDone') },
              ]}
            />
          </View>
        }
        ListEmptyComponent={<EmptyState tone="night" icon={empty.icon} title={empty.title} body={empty.body} />}
        renderItem={({ item }) => (
          <JobCard booking={item} services={listing?.services ?? []} onPress={() => router.push({ pathname: '/job/[id]', params: { id: item.id } })} />
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.night },
  flex: { flex: 1 },
  content: { paddingHorizontal: 18, paddingBottom: TAB_BAR_SPACE },
  header: { gap: space.lg, paddingTop: space.lg, paddingBottom: space.lg },
  hello: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.nightCard, borderRadius: radii.pill, paddingHorizontal: space.md, paddingVertical: space.sm },
  earnings: { backgroundColor: colors.nightCard, borderRadius: radii.cardLg, padding: space.xl, paddingBottom: space.lg },
  earnHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  amount: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm, marginTop: 2 },
  bars: { flexDirection: 'row', gap: space.sm, marginTop: space.md },
  barCol: { flex: 1, alignItems: 'center', gap: 6 },
  barSlot: { height: 44, width: '100%', justifyContent: 'flex-end' },
  bar: { width: '100%', borderRadius: 8, transformOrigin: 'bottom' },
  review: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, paddingHorizontal: space.lg, borderRadius: radii.pill, backgroundColor: colors.nightCard },
  sep: { height: space.md },
});
