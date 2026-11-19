import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft, MapPinOff, MessageSquare, Phone, Share as ShareIcon, ShieldCheck, Star, type LucideIcon } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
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
import { useBooking, useCancelBooking, usePro } from '@/data/queries';
import { useL10n } from '@/i18n/useL10n';
import { formatClock, initials } from '@/lib/format';
import { cumulativeLengths, pointAlong } from '@/lib/geo';
import { colors, radii, screenPadding, shadows, space, type ColorToken } from '@/theme';

/** Demo: the 12-minute trip plays out in ~75 s so you can watch it end to end. */
const DEMO_SECONDS = 75;
const TICK_MS = 500;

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
  const { data: booking, isLoading } = useBooking(id);
  const { data: pro } = usePro(booking?.proId);
  const cancel = useCancelBooking();
  const [progress, setProgress] = useState(0);

  const route = booking?.route ?? [];
  const cumulative = useMemo(() => cumulativeLengths(route), [route]);
  const arrival = useMemo(
    () => (booking ? new Date(new Date(booking.createdAt).getTime() + booking.etaMinutes * 60_000) : new Date()),
    [booking],
  );

  // Simulated drive (phase 2: Supabase Realtime on pro_live_locations).
  useEffect(() => {
    if (!booking || booking.status !== 'en_route') return;
    const step = TICK_MS / (DEMO_SECONDS * 1000);
    const timer = setInterval(() => setProgress((p) => Math.min(1, p + step)), TICK_MS);
    return () => clearInterval(timer);
  }, [booking]);

  const arrived = progress >= 1;
  useEffect(() => {
    if (arrived) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [arrived]);

  if (isLoading) return <View style={styles.root} />;
  if (!booking || !pro || route.length < 2) {
    return (
      <SafeAreaView style={[styles.root, styles.center]}>
        <EmptyState icon={MapPinOff} title={l.t('bookings.emptyTitle')} body={l.t('bookings.emptyBody')} actionLabel={l.t('bookings.findPro')} onAction={() => router.replace('/(tabs)')} />
      </SafeAreaView>
    );
  }

  const { point, index } = pointAlong(route, cumulative, progress);
  const remaining = [point, ...route.slice(index)];
  const destination = route[route.length - 1] ?? booking.destination;
  const eta = Math.max(1, Math.ceil(booking.etaMinutes * (1 - progress)));
  const service = pro.services.find((s) => s.id === booking.serviceId);
  const shortName = l.proShortName(pro);
  const name = l.proName(pro);
  const step = arrived ? 2 : 1;

  const fitRoute = () =>
    mapRef.current?.fitToCoordinates(route, {
      edgePadding: { top: insets.top + 140, bottom: 420, left: 60, right: 60 },
      animated: false,
    });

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

  const onShare = () =>
    void Share.share({
      message: l.t('tracking.shareMessage', { app: appConfig.name, name, service: l.tr(service?.name), time: formatClock(arrival) }),
    });

  return (
    <View style={styles.root}>
      <MapView ref={mapRef} style={StyleSheet.absoluteFill} {...baseMapProps} onMapReady={fitRoute} scrollEnabled zoomEnabled>
        {!arrived ? <Polyline coordinates={remaining} strokeColor={colors.primary} strokeWidth={5} lineCap="round" lineJoin="round" /> : null}
        <Marker coordinate={destination} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false} zIndex={1}>
          <HomePin />
        </Marker>
        <Marker coordinate={point} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false} zIndex={2}>
          <MovingPro initials={initials(pro.firstName, pro.lastName)} seed={pro.id} />
        </Marker>
      </MapView>

      {/* ETA card */}
      <View style={[styles.top, { top: insets.top + space.sm }]}>
        <IconButton icon={ChevronLeft} label={l.t('common.back')} directional shape="rounded" size={60} onPress={() => router.back()} />
        <View style={styles.eta} accessibilityLiveRegion="polite">
          <View style={styles.flex}>
            <Text variant="small" color="muted" numberOfLines={1}>
              {arrived ? l.t('tracking.arrivedSub') : l.t('tracking.onTheWay', { name: shortName })}
            </Text>
            {arrived ? (
              <Text variant="h1" numberOfLines={1}>
                {l.t('tracking.arrivedTitle', { name: shortName })}
              </Text>
            ) : (
              <Text variant="h1" numberOfLines={1}>
                {l.t('tracking.arrivingIn')}{' '}
                <Text variant="h1" color="primary">
                  {l.t('tracking.minutes', { count: eta })}
                </Text>
              </Text>
            )}
          </View>
          {!arrived ? (
            <Text variant="smallStrong" color="muted" ltr>
              ~{formatClock(arrival)}
            </Text>
          ) : null}
        </View>
      </View>

      <BottomSheet index={0} snapPoints={['50%', '82%']}>
        <BottomSheetScrollView contentContainerStyle={[styles.sheet, { paddingBottom: insets.bottom + space.lg }]}>
          <StepProgress
            current={step}
            steps={[l.t('tracking.stepConfirmed'), l.t('tracking.stepEnRoute'), l.t('tracking.stepOnSite'), l.t('tracking.stepDone')]}
          />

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
            <View style={styles.vehicle}>
              <Text variant="label" color="muted" weight={500} numberOfLines={1}>
                {pro.vehicle.model} {l.tr(pro.vehicle.color)}
              </Text>
              <PlateBadge plate={pro.vehicle.plate} />
            </View>
          </View>

          <View style={styles.actions}>
            <ActionTile icon={Phone} label={l.t('tracking.call')} tone="primary" onPress={() => void Linking.openURL(`tel:${pro.phone}`)} />
            <ActionTile icon={MessageSquare} label={l.t('tracking.message')} tone="neutral" onPress={() => showToast(l.t('common.comingSoon'))} />
            <ActionTile icon={ShareIcon} label={l.t('tracking.share')} tone="neutral" onPress={onShare} />
          </View>

          <View style={styles.code} accessible accessibilityLabel={`${l.t('tracking.securityCode')}: ${booking.securityCode.split('').join(' ')}`}>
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

          <Button label={l.t('tracking.cancel')} variant="danger" size="md" onPress={onCancel} loading={cancel.isPending} />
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
