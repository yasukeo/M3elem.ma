import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft, MapPinOff, MessageSquare, Phone, Share as ShareIcon } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { Alert, Linking, Share, StyleSheet, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomSheet, BottomSheetScrollView } from '@/components/BottomSheet';
import { ArchFrame } from '@/components/brand/ArchFrame';
import { StarTile, starEntering } from '@/components/brand/StarTile';
import { baseMapProps } from '@/components/map/mapStyle';
import { HomePin, MovingPro } from '@/components/map/Markers';
import { PlateBadge } from '@/components/PlateBadge';
import { StepProgress } from '@/components/StepProgress';
import { Button, EmptyState, IconButton, showToast, Text } from '@/components/ui';
import { appConfig } from '@/config/app';
import { repo, useBooking, useCancelBooking, useConversations, usePro } from '@/data/queries';
import { ReviewPrompt } from '@/features/tracking/ReviewPrompt';
import { stepFor, useTrackingFeed } from '@/features/tracking/useTrackingFeed';
import { useL10n } from '@/i18n/useL10n';
import { formatClock, formatDay, initials } from '@/lib/format';
import { colors, radii, shadows, space, zellige } from '@/theme';

export default function Tracking() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const l = useL10n();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView>(null);
  const fitted = useRef(false);
  const { data: booking, isLoading } = useBooking(id);
  const { data: inbox = [] } = useConversations();
  const unread = inbox.find((c) => c.bookingId === id)?.unread ?? 0;
  const { data: pro } = usePro(booking?.proId);
  const cancel = useCancelBooking();
  const feed = useTrackingFeed(booking, pro);

  const status = feed?.status;
  useEffect(() => {
    if (status === 'on_site') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [status]);

  // Frame the trip once we know both ends (and again when the first route arrives).
  const routeReady = (feed?.route.length ?? 0) > 1;
  const fit = () => {
    if (!booking || !feed) return;
    const points = routeReady ? feed.route : [booking.destination, ...(feed.position ? [feed.position] : [])];
    if (points.length < 2) {
      mapRef.current?.animateToRegion({ ...booking.destination, latitudeDelta: 0.02, longitudeDelta: 0.02 }, 0);
      return;
    }
    mapRef.current?.fitToCoordinates(points, { edgePadding: { top: insets.top + 140, bottom: 440, left: 60, right: 60 }, animated: fitted.current });
    fitted.current = true;
  };
  useEffect(() => {
    if (routeReady) fit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeReady]);

  if (isLoading || (booking && !pro)) return <View style={styles.root} />;
  if (!booking || !pro || !feed) {
    return (
      <SafeAreaView style={[styles.root, styles.center]}>
        <EmptyState
          icon={MapPinOff}
          title={l.t('bookings.emptyTitle')}
          body={l.t('bookings.emptyBody')}
          actionLabel={l.t('bookings.findPro')}
          onAction={() => router.replace('/(tabs)')}
        />
      </SafeAreaView>
    );
  }

  const service = pro.services.find((s) => s.id === booking.serviceId);
  const shortName = l.proShortName(pro);
  const name = l.proName(pro);
  const ongoing = feed.status === 'pending' || feed.status === 'confirmed' || feed.status === 'en_route' || feed.status === 'on_site';
  const scheduled = booking.scheduledAt ? new Date(booking.scheduledAt) : null;
  const waitingForPro = feed.status === 'confirmed' || feed.status === 'pending';

  const onCancel = () =>
    Alert.alert(l.t('tracking.cancelTitle'), l.t('tracking.cancelBody', { name: shortName }), [
      { text: l.t('tracking.keep'), style: 'cancel' },
      {
        text: l.t('tracking.confirmCancel'),
        style: 'destructive',
        onPress: async () => {
          try {
            await cancel.mutateAsync(booking.id);
            router.replace('/(tabs)/bookings');
          } catch {
            // Usually the pro has just arrived: the job can no longer be cancelled here.
            showToast(l.t('tracking.cancelFailed'));
          }
        },
      },
    ]);

  const onCall = async () => {
    const phone = await repo.getProContact(booking.id).catch(() => null);
    if (phone) void Linking.openURL(`tel:${phone}`);
    else showToast(l.t('common.errorBody'));
  };

  const onShare = () =>
    void Share.share({
      message: l.t('tracking.shareMessage', {
        app: appConfig.name,
        name,
        service: l.tr(service?.name),
        time: feed.arrival ? formatClock(feed.arrival) : scheduled ? formatClock(scheduled) : '',
      }),
    });

  // ── Status card copy ──
  let eyebrow = '';
  let headline = '';
  if (feed.status === 'on_site') {
    eyebrow = l.t('tracking.arrivedSub');
    headline = l.t('tracking.arrivedTitle', { name: shortName });
  } else if (feed.status === 'pending') {
    eyebrow = l.t('tracking.pendingSub', { name: shortName });
    headline = l.t('tracking.pendingTitle');
  } else if (feed.status === 'cancelled' && booking.cancelledByPro) {
    eyebrow = l.t('tracking.declinedSub');
    headline = l.t('tracking.declinedTitle', { name: shortName });
  } else if (waitingForPro) {
    eyebrow = scheduled ? l.t('tracking.scheduledTitle') : l.t('tracking.waitingPro');
    headline = scheduled ? l.t('tracking.scheduledFor', { day: formatDay(scheduled, l.lang), time: formatClock(scheduled) }) : l.t('tracking.locating');
  } else if (feed.status !== 'en_route') {
    eyebrow = l.tr(service?.name);
    headline = l.t(feed.status === 'completed' ? 'tracking.doneTitle' : 'tracking.cancelledTitle');
  }
  const driving = feed.status === 'en_route';

  return (
    <View style={styles.root}>
      <MapView ref={mapRef} style={StyleSheet.absoluteFill} {...baseMapProps} onMapReady={fit}>
        {feed.route.length > 1 ? (
          <Polyline coordinates={feed.route} strokeColor={colors.primary} strokeWidth={6} lineCap="round" lineJoin="round" />
        ) : null}
        <Marker coordinate={booking.destination} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false} zIndex={1}>
          <HomePin />
        </Marker>
        {feed.position && ongoing ? (
          <Marker coordinate={feed.position} anchor={{ x: 0.5, y: 0.8 }} tracksViewChanges={false} zIndex={2}>
            <MovingPro initials={initials(pro.firstName, pro.lastName)} seed={pro.id} />
          </Marker>
        ) : null}
      </MapView>

      {/* Back + cobalt status card with the giant ETA */}
      <Animated.View entering={FadeInDown.duration(600).springify().damping(18)} style={[styles.top, { top: insets.top + space.sm }]}>
        <IconButton icon={ChevronLeft} label={l.t('common.back')} directional size={54} onPress={() => router.back()} />
        <View style={styles.status} accessibilityLiveRegion="polite" accessibilityRole="summary">
          {driving ? (
            <>
              <Text variant="bigNumber" color="white" ltr style={styles.eta}>
                {feed.etaMinutes ?? '–'}
              </Text>
              <View style={styles.flex}>
                <Text variant="h2" color="white">
                  {l.t('tracking.minUnit')}
                </Text>
                <Text variant="label" weight={500} color="onPrimaryMuted" numberOfLines={2}>
                  {feed.locating
                    ? l.t('tracking.locating')
                    : feed.arrival
                      ? l.t('tracking.arrivesAt', { name: shortName, time: formatClock(feed.arrival) })
                      : l.t('tracking.onTheWay', { name: shortName })}
                </Text>
              </View>
            </>
          ) : (
            <View style={styles.flex}>
              <Text variant="label" weight={500} color="onPrimaryMuted" numberOfLines={2}>
                {eyebrow}
              </Text>
              <Text variant="h2" color="white" numberOfLines={2}>
                {headline}
              </Text>
            </View>
          )}
        </View>
      </Animated.View>

      <BottomSheet index={0} snapPoints={['46%', '82%']}>
        <BottomSheetScrollView contentContainerStyle={[styles.sheet, { paddingBottom: insets.bottom + space.lg }]}>
          {feed.status !== 'cancelled' ? (
            <StepProgress
              current={stepFor(feed.status)}
              steps={[l.t('tracking.stepConfirmed'), l.t('tracking.stepEnRoute'), l.t('tracking.stepOnSite'), l.t('tracking.stepDone')]}
            />
          ) : null}

          <View style={styles.proRow}>
            <ArchFrame width={50} height={60} seed={pro.id} initials={initials(pro.firstName, pro.lastName)} bottomRadius={12} fontSize={15} />
            <View style={styles.proText}>
              <Text variant="h3" numberOfLines={1}>
                {name}
              </Text>
              <Text variant="label" weight={500} color="muted" numberOfLines={1}>
                ★ {l.rating(pro.rating)} · {pro.vehicle.model || l.tr(service?.name)}
              </Text>
              {pro.vehicle.plate.number ? <PlateBadge plate={pro.vehicle.plate} /> : null}
            </View>
            {ongoing ? (
              <View style={styles.actions}>
                {feed.status !== 'pending' ? <IconButton icon={Phone} label={l.t('tracking.call')} variant="primary" size={44} onPress={() => void onCall()} /> : null}
                <IconButton icon={ShareIcon} label={l.t('tracking.share')} variant="fill" size={44} onPress={onShare} />
                <IconButton
                  icon={MessageSquare}
                  label={l.t('chat.writeTo', { name: shortName })}
                  variant="fill"
                  size={44}
                  badge={unread > 0}
                  onPress={() => router.push({ pathname: '/chat/[bookingId]', params: { bookingId: booking.id, mode: 'client' } })}
                />
              </View>
            ) : null}
          </View>

          {ongoing && booking.securityCode ? (
            <View style={styles.code} accessible accessibilityLabel={`${l.t('tracking.securityCode')}: ${booking.securityCode.split('').join(' ')}`}>
              <View style={styles.flex}>
                <Text variant="label" face="display" weight={700} color="white">
                  {l.t('tracking.securityCode')}
                </Text>
                <Text variant="caption" weight={500} color="nightMuted" style={styles.codeHint}>
                  {l.t('tracking.codeFor', { name: shortName })}
                </Text>
              </View>
              <View style={styles.digits}>
                {booking.securityCode.split('').map((d, i) => (
                  <Animated.View key={i} entering={starEntering(500 + i * 120)}>
                    <StarTile size={40} color={zellige.saffron}>
                      <Text variant="code" ltr color="onAccent">
                        {d}
                      </Text>
                    </StarTile>
                  </Animated.View>
                ))}
              </View>
            </View>
          ) : null}

          {ongoing && feed.status !== 'on_site' ? (
            <Button label={l.t('tracking.cancel')} variant="danger" size="md" onPress={onCancel} loading={cancel.isPending} />
          ) : null}

          {feed.status === 'completed' && repo.live ? <ReviewPrompt bookingId={booking.id} proId={pro.id} proName={shortName} /> : null}

          {feed.status === 'cancelled' && booking.cancelledByPro ? (
            <Button
              label={l.t('tracking.findAnother')}
              onPress={() => router.replace({ pathname: '/results', params: { category: pro.categorySlug } })}
              fullWidth
            />
          ) : null}
        </BottomSheetScrollView>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  center: { alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  top: { position: 'absolute', start: 16, end: 16, flexDirection: 'row', alignItems: 'flex-start', gap: space.sm + 2 },
  status: {
    flex: 1,
    minHeight: 84,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.primary,
    borderRadius: radii.cardLg,
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
    ...shadows.primary,
  },
  eta: { fontSize: 54, lineHeight: 58 },
  sheet: { paddingHorizontal: 18, paddingTop: space.sm, gap: space.lg + 2 },
  proRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 2 },
  proText: { flex: 1, minWidth: 0, gap: 3, alignItems: 'flex-start' },
  actions: { flexDirection: 'row', gap: 6 },
  code: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.ink, borderRadius: radii.card + 2, padding: space.lg },
  codeHint: { marginTop: 3 },
  digits: { flexDirection: 'row', gap: 2, direction: 'ltr' },
});
