import { router } from 'expo-router';
import { CheckCircle2, Inbox, ShieldAlert, Wrench } from 'lucide-react-native';
import { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState, Icon, SegmentedControl, Text } from '@/components/ui';
import { useMyPro, usePro, useProBookings, useSetAvailability } from '@/data/queries';
import type { Booking } from '@/data/types';
import { JobCard } from '@/features/pro/JobCard';
import { useL10n } from '@/i18n/useL10n';
import { colors, radii, screenPadding, space } from '@/theme';

type Segment = 'new' | 'active' | 'done';

const inSegment: Record<Segment, (b: Booking) => boolean> = {
  new: (b) => b.status === 'pending',
  active: (b) => b.status === 'confirmed' || b.status === 'en_route' || b.status === 'on_site',
  done: (b) => b.status === 'completed' || b.status === 'cancelled',
};

export default function ProRequests() {
  const l = useL10n();
  const { data: myPro } = useMyPro();
  const { data: listing } = usePro(myPro?.id);
  const { data: bookings = [], refetch, isRefetching } = useProBookings(myPro?.id);
  const availability = useSetAvailability();
  const [segment, setSegment] = useState<Segment>('new');

  if (!myPro) return null;
  const list = bookings.filter(inSegment[segment]);
  const counts = { new: bookings.filter(inSegment.new).length, active: bookings.filter(inSegment.active).length };

  const empty = {
    new: { icon: Inbox, title: l.t('proMode.emptyNew'), body: l.t('proMode.emptyNewBody') },
    active: { icon: Wrench, title: l.t('proMode.emptyActive'), body: l.t('proMode.emptyActiveBody') },
    done: { icon: CheckCircle2, title: l.t('proMode.emptyDone'), body: l.t('proMode.emptyDoneBody') },
  }[segment];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlatList
        data={list}
        keyExtractor={(b) => b.id}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} tintColor={colors.primary} />}
        ItemSeparatorComponent={() => <View style={styles.sep} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text variant="title" accessibilityRole="header">
              {l.t('proMode.tabRequests')}
            </Text>

            <View style={[styles.availability, myPro.isAvailable ? styles.availOn : styles.availOff]}>
              <View style={[styles.dot, { backgroundColor: myPro.isAvailable ? colors.online : colors.subtle }]} />
              <View style={styles.flex}>
                <Text variant="bodyStrong" weight={700}>
                  {l.t('proMode.available')}
                </Text>
                <Text variant="label" color="muted" weight={500}>
                  {myPro.isAvailable ? l.t('proMode.availableSub') : l.t('proMode.unavailableSub')}
                </Text>
              </View>
              <Switch
                value={myPro.isAvailable}
                onValueChange={(v) => availability.mutate({ proId: myPro.id, available: v })}
                trackColor={{ true: colors.primary, false: colors.borderStrong }}
                thumbColor={colors.white}
                ios_backgroundColor={colors.borderStrong}
                accessibilityLabel={l.t('proMode.available')}
              />
            </View>

            {!myPro.verified ? (
              <View style={styles.review}>
                <Icon icon={ShieldAlert} size={18} color="primary" />
                <Text variant="label" color="primary" style={styles.flex}>
                  {l.t('proMode.underReview')}
                </Text>
              </View>
            ) : null}

            <SegmentedControl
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
        ListEmptyComponent={<EmptyState icon={empty.icon} title={empty.title} body={empty.body} />}
        renderItem={({ item }) => (
          <JobCard booking={item} services={listing?.services ?? []} onPress={() => router.push({ pathname: '/job/[id]', params: { id: item.id } })} />
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { paddingHorizontal: screenPadding, paddingBottom: space.huge },
  header: { gap: space.lg, paddingTop: space.lg, paddingBottom: space.lg },
  availability: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radii.card, borderWidth: 1.5 },
  availOn: { backgroundColor: colors.successSoft, borderColor: colors.successSoft },
  availOff: { backgroundColor: colors.card, borderColor: colors.border },
  dot: { width: 12, height: 12, borderRadius: 6 },
  review: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, borderRadius: radii.sm, backgroundColor: colors.primarySoft },
  sep: { height: space.md },
});
