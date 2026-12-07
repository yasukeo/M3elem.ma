import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft, MapPinOff, MessageSquare, Phone, Share as ShareIcon, ShieldCheck, Star, type LucideIcon } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { Alert, Linking, Share, StyleSheet, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomSheet, BottomSheetScrollView } from '@/components/BottomSheet';
import { baseMapProps } from '@/components/map/mapStyle';
import { HomePin, MovingPro } from '@/components/map/Markers';
import { PlateBadge } from '@/components/PlateBadge';
import { StepProgress } from '@/components/StepProgress';
import { Avatar, Button, EmptyState, Icon, IconButton, PressableScale, showToast, Text } from '@/components/ui';
import { appConfig } from '@/config/app';
import { repo, useBooking, useCancelBooking, usePro } from '@/data/queries';
import { stepFor, useTrackingFeed } from '@/features/tracking/useTrackingFeed';
import { useL10n } from '@/i18n/useL10n';
import { formatClock, formatDay, initials } from '@/lib/format';
import { colors, radii, screenPadding, shadows, space, type ColorToken } from '@/theme';

function ActionTile({ icon, label, onPress, tone }: { icon: LucideIcon; label: string; onPress: () => void; tone: 'primary' | 'neutral' }) {
  const fg: ColorToken = tone === 'primary' ? 'primary' : 'ink';
  return (
    <PressableScale onPress={onPress} haptic accessibilityLabel={label} style={[styles.action, tone === 'primary' ? styles.actionPrimary : styles.actionNeutral]}>
      <Icon icon={icon} size={22} color={fg} />
      <Text variant="smallStrong" weight={700} color={fg} numberOfLines={1}>
        {label}
      </Text>
    </PressableScale>
  );
}

export default function Tracking() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const l = useL10n();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView>(null);
  const fitted = useRef(false);
  const { data: booking, isLoading } = useBooking(id);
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
          await cancel.mutateAsync(booking.id);
          router.replace('/(tabs)/bookings');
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

  // ── Top card copy per status ──
  let topSmall = '';
  let topBig: React.ReactNode = null;
  if (feed.status === 'en_route') {
    topSmall = feed.locating ? l.t('tracking.locating') : l.t('tracking.onTheWay', { name: shortName });
    topBig = (
      <Text variant="h1" numberOfLines={1}>
        {l.t('tracking.arrivingIn')}{' '}
        <Text variant="h1" color="primary">
          {l.t('tracking.minutes', { count: feed.etaMinutes ?? 0 })}
        </Text>
      </Text>
    );
  } else if (feed.status === 'on_site') {
    topSmall = l.t('tracking.arrivedSub');
    topBig = <Text variant="h1">{l.t('tracking.arrivedTitle', { name: shortName })}</Text>;
  } else if (feed.status === 'pending') {
    // Pros with an account accept each request first.
    topSmall = l.t('tracking.pendingSub', { name: shortName });
    topBig = (
      <Text variant="h2" numberOfLines={1}>
        {l.t('tracking.pendingTitle')}
      </Text>
    );
  } else if (feed.status === 'cancelled' && booking.cancelledByPro) {
    topSmall = l.t('tracking.declinedSub');
    topBig = (
      <Text variant="h2" numberOfLines={2}>
        {l.t('tracking.declinedTitle', { name: shortName })}
      </Text>
    );
  } else if (waitingForPro) {
    topSmall = scheduled ? l.t('tracking.scheduledTitle') : l.t('tracking.waitingPro');
    topBig = (
      <Text variant="h2" numberOfLines={1}>
        {scheduled ? l.t('tracking.scheduledFor', { day: formatDay(scheduled, l.lang), time: formatClock(scheduled) }) : l.t('tracking.locating')}
      </Text>
    );
  } else {
    topSmall = l.tr(service?.name);
    topBig = <Text variant="h1">{l.t(feed.status === 'completed' ? 'tracking.doneTitle' : 'tracking.cancelledTitle')}</Text>;
  }

  return (
    <View style={styles.root}>
      <MapView ref={mapRef} style={StyleSheet.absoluteFill} {...baseMapProps} onMapReady={fit}>
        {feed.route.length > 1 ? (
          <Polyline coordinates={feed.route} strokeColor={colors.primary} strokeWidth={5} lineCap="round" lineJoin="round" />
        ) : null}
        <Marker coordinate={booking.destination} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false} zIndex={1}>
          <HomePin />
        </Marker>
        {feed.position && ongoing ? (
          <Marker coordinate={feed.position} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false} zIndex={2}>
            <MovingPro initials={initials(pro.firstName, pro.lastName)} seed={pro.id} />
          </Marker>
        ) : null}
      </MapView>

      <View style={[styles.top, { top: insets.top + space.sm }]}>
        <IconButton icon={ChevronLeft} label={l.t('common.back')} directional shape="rounded" size={60} onPress={() => router.back()} />
        <View style={styles.eta} accessibilityLiveRegion="polite">
          <View style={styles.flex}>
            <Text variant="small" color="muted" numberOfLines={1}>
              {topSmall}
            </Text>
            {topBig}
          </View>
          {feed.status === 'en_route' && feed.arrival ? (
            <Text variant="smallStrong" color="muted" ltr>
              ~{formatClock(feed.arrival)}
            </Text>
          ) : null}
        </View>
      </View>

      <BottomSheet index={0} snapPoints={['50%', '82%']}>
        <BottomSheetScrollView contentContainerStyle={[styles.sheet, { paddingBottom: insets.bottom + space.lg }]}>
          {feed.status !== 'cancelled' ? (
            <StepProgress
              current={stepFor(feed.status)}
              steps={[l.t('tracking.stepConfirmed'), l.t('tracking.stepEnRoute'), l.t('tracking.stepOnSite'), l.t('tracking.stepDone')]}
            />
          ) : null}

          <View style={styles.proRow}>
            <Avatar initials={initials(pro.firstName, pro.lastName)} seed={pro.id} size={64} radius={18} />
            <View style={styles.flex}>
              <Text variant="h3" weight={800} numberOfLines={1}>
                {name}
              </Text>
              <View style={styles.inline}>
                <Icon icon={Star} size={14} color="accent" fill="accent" strokeWidth={1.5} />
                <Text variant="small" color="muted" numberOfLines={2} style={styles.shrink}>
                  {l.rating(pro.rating)} · {l.tr(service?.name)}
                </Text>
              </View>
            </View>
            {pro.vehicle.model ? (
              <View style={styles.vehicle}>
                <Text variant="label" color="muted" weight={500} numberOfLines={1}>
                  {pro.vehicle.model} {l.tr(pro.vehicle.color)}
                </Text>
                {pro.vehicle.plate.number ? <PlateBadge plate={pro.vehicle.plate} /> : null}
              </View>
            ) : null}
          </View>

          {ongoing ? (
            <>
              <View style={styles.actions}>
                <ActionTile icon={Phone} label={l.t('tracking.call')} tone="primary" onPress={() => void onCall()} />
                <ActionTile icon={MessageSquare} label={l.t('tracking.message')} tone="neutral" onPress={() => showToast(l.t('common.comingSoon'))} />
                <ActionTile icon={ShareIcon} label={l.t('tracking.share')} tone="neutral" onPress={onShare} />
              </View>

              {booking.securityCode ? (
                <View
                  style={styles.code}
                  accessible
                  accessibilityLabel={`${l.t('tracking.securityCode')}: ${booking.securityCode.split('').join(' ')}`}
                >
                  <View style={styles.codeIcon}>
                    <Icon icon={ShieldCheck} size={22} color="success" />
                  </View>
                  <View style={styles.flex}>
                    <Text variant="bodyStrong" weight={700}>
                      {l.t('tracking.securityCode')}
                    </Text>
                    <Text variant="label" color="muted" weight={500}>
                      {l.t('tracking.securityHint')}
                    </Text>
                  </View>
                  <Text variant="code" ltr>
                    {booking.securityCode}
                  </Text>
                </View>
              ) : null}

              {feed.status !== 'on_site' ? (
                <Button label={l.t('tracking.cancel')} variant="danger" size="md" onPress={onCancel} loading={cancel.isPending} />
              ) : null}
            </>
          ) : null}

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
  root: { flex: 1, backgroundColor: colors.fill },
  center: { alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  top: { position: 'absolute', start: screenPadding - 4, end: screenPadding - 4, flexDirection: 'row', gap: space.md },
  eta: {
    flex: 1,
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: colors.card,
    borderRadius: radii.card,
    paddingHorizontal: space.lg + 2,
    paddingVertical: space.sm + 2,
    ...shadows.md,
  },
  sheet: { paddingHorizontal: screenPadding, paddingTop: space.sm, gap: space.xl },
  proRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  vehicle: { alignItems: 'flex-end', gap: space.xs, maxWidth: '42%' },
  actions: { flexDirection: 'row', gap: space.md },
  action: { flex: 1, height: 76, borderRadius: radii.input, alignItems: 'center', justifyContent: 'center', gap: space.xs },
  actionPrimary: { backgroundColor: colors.primarySoft },
  actionNeutral: { backgroundColor: colors.fill },
  code: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
  },
  codeIcon: { width: 48, height: 48, borderRadius: radii.md, backgroundColor: colors.successSoft, alignItems: 'center', justifyContent: 'center' },
});
