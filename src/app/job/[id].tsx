import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowRight, CalendarClock, Check, ChevronLeft, MessageSquare, Navigation, Phone, Radio, ShieldCheck, User, Zap } from 'lucide-react-native';
import { useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { StarTile } from '@/components/brand/StarTile';

import { baseMapProps } from '@/components/map/mapStyle';
import { HomePin } from '@/components/map/Markers';
import { Button, HList, Icon, IconButton, showToast, Tag, Text } from '@/components/ui';
import { appConfig } from '@/config/app';
import { useBooking, useBookingPhotos, useClientContact, useConversations, useJobAction, useMyPro, usePro } from '@/data/queries';
import { jobStatus } from '@/features/pro/JobCard';
import { useShareLocation } from '@/features/pro/useShareLocation';
import { useL10n } from '@/i18n/useL10n';
import { formatClock, formatDay } from '@/lib/format';
import { serverErrorCode } from '@/lib/errors';
import { formatPhone } from '@/lib/phone';
import { colors, fontFamily, radii, space, zellige } from '@/theme';

function openDirections(lat: number, lng: number) {
  const url = Platform.select({
    ios: `maps://?daddr=${lat},${lng}&dirflg=d`,
    default: `google.navigation:q=${lat},${lng}`,
  });
  Linking.openURL(url).catch(() => void Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`));
}

export default function JobDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const l = useL10n();
  const insets = useSafeAreaInsets();
  const { data: booking, isLoading } = useBooking(id);
  const { data: myPro } = useMyPro();
  const { data: listing } = usePro(myPro?.id);
  const action = useJobAction(id ?? '', myPro?.id);
  const ongoing = !!booking && ['pending', 'confirmed', 'en_route', 'on_site'].includes(booking.status);
  const { data: contact } = useClientContact(booking?.id, ongoing);
  const { data: photoUrls = [] } = useBookingPhotos(booking?.photos ?? []);
  const sharing = useShareLocation(booking?.status === 'en_route');
  const { data: inbox = [] } = useConversations();
  const unread = inbox.find((c) => c.bookingId === id)?.unread ?? 0;

  const codeRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState(false);
  const [verified, setVerified] = useState(false);
  const [finalPrice, setFinalPrice] = useState<string | null>(null);

  if (isLoading || !booking) {
    return (
      <View style={[styles.safe, styles.center]}>
        <ActivityIndicator color={colors.white} />
      </View>
    );
  }

  const service = listing?.services.find((s) => s.id === booking.serviceId);
  const status = jobStatus[booking.status];
  const scheduled = booking.scheduledAt ? new Date(booking.scheduledAt) : null;
  const estimate = (booking.priceEstimate ?? 0) + booking.travelFee;
  const priceValue = finalPrice ?? String(estimate);

  const run = async (a: Parameters<typeof action.mutateAsync>[0]) => {
    try {
      return await action.mutateAsync(a);
    } catch (e) {
      showToast(serverErrorCode(e) === 'code_locked' ? l.t('proMode.codeLocked') : l.t('proMode.actionError'));
      return false;
    }
  };

  const decline = () =>
    Alert.alert(l.t('proMode.declineTitle'), l.t('proMode.declineBody'), [
      { text: l.t('tracking.keep'), style: 'cancel' },
      { text: l.t('proMode.decline'), style: 'destructive', onPress: () => void run({ kind: 'status', status: 'cancelled' }) },
    ]);

  const verify = async (value: string) => {
    const ok = await run({ kind: 'verify', code: value });
    if (ok) {
      setVerified(true);
      setCodeError(false);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      setCodeError(true);
      setCode('');
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const complete = async () => {
    const amount = Number(priceValue);
    if (!Number.isFinite(amount) || amount < 0) return;
    const ok = await run({ kind: 'complete', finalPrice: Math.round(amount) });
    if (ok) {
      showToast(l.t('proMode.completed'));
      router.back();
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={[]}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {/* Map of the job location */}
          <View style={[styles.map, { height: 236 + insets.top }]}>
            <MapView
              style={StyleSheet.absoluteFill}
              {...baseMapProps}
              initialRegion={{ ...booking.destination, latitudeDelta: 0.012, longitudeDelta: 0.012 }}
              scrollEnabled={false}
              zoomEnabled={false}
            >
              <Marker coordinate={booking.destination} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}>
                <HomePin />
              </Marker>
            </MapView>
            <View style={[styles.mapBar, { top: insets.top + space.sm }]}>
              <IconButton icon={ChevronLeft} label={l.t('common.back')} directional size={48} onPress={() => router.back()} />
              <Button
                label={l.t('proMode.directions')}
                variant="dark"
                size="sm"
                iconStart={Navigation}
                onPress={() => openDirections(booking.destination.latitude, booking.destination.longitude)}
              />
            </View>
          </View>

          <Animated.View entering={FadeInDown.duration(500)} style={styles.body}>
            <View style={styles.titleRow}>
              <Tag label={l.t(status.key as 'proMode.statusPending')} tone={status.tone === 'neutral' || status.tone === 'outline' ? 'night' : status.tone} />
              <Text variant="stat" color="white">
                {l.price(booking.finalPrice ?? estimate)}
              </Text>
            </View>
            <Text variant="title" color="white">
              {l.tr(service?.name)}
            </Text>
            <View style={styles.inline}>
              <Icon icon={scheduled ? CalendarClock : Zap} size={16} color={scheduled ? 'nightMuted' : 'accent'} />
              <Text variant="body" color="nightMuted">
                {scheduled ? `${formatDay(scheduled, l.lang)} · ${formatClock(scheduled)}` : l.t('proMode.asap')}
              </Text>
            </View>

            {ongoing ? (
              <View style={[styles.card, styles.client]}>
                <StarTile size={50} color={zellige.turquoise}>
                  <Icon icon={User} size={22} color="white" />
                </StarTile>
                <View style={styles.flex}>
                  <Text variant="label" color="nightMuted">
                    {l.t('proMode.client')}
                  </Text>
                  <Text variant="h3" color="white">
                    {contact?.firstName || l.t('proMode.clientFallback', { app: appConfig.name })}
                  </Text>
                  {contact?.phone ? (
                    <Text variant="small" color="nightMuted" ltr>
                      {formatPhone(contact.phone)}
                    </Text>
                  ) : null}
                </View>
                <IconButton
                  icon={MessageSquare}
                  label={l.t('chat.writeTo', { name: contact?.firstName || l.t('proMode.client') })}
                  variant="nightCard"
                  size={50}
                  iconColor="white"
                  badge={unread > 0}
                  style={styles.raised}
                  onPress={() => router.push({ pathname: '/chat/[bookingId]', params: { bookingId: booking.id, mode: 'pro' } })}
                />
                {contact?.phone ? (
                  <IconButton icon={Phone} label={l.t('proMode.call')} variant="primary" size={50} onPress={() => void Linking.openURL(`tel:${contact.phone}`)} />
                ) : null}
              </View>
            ) : null}

            <View style={[styles.card, styles.block]}>
              <Text variant="label" color="nightMuted">
                {l.t('proMode.address')}
              </Text>
              <Text variant="bodyStrong" weight={600} color="white">
                {booking.addressText}
              </Text>
              {booking.addressDetails ? (
                <Text variant="small" color="nightMuted">
                  {booking.addressDetails}
                </Text>
              ) : null}
            </View>

            <View style={[styles.card, styles.block]}>
              <Text variant="label" color="nightMuted">
                {l.t('proMode.problem')}
              </Text>
              <Text variant="body" color="white">
                {booking.problem ?? l.t('proMode.noProblem')}
              </Text>
              {photoUrls.length ? (
                <HList padding={0} gap={space.sm} style={styles.photos}>
                  {photoUrls.map((uri) => (
                    <Image key={uri} source={{ uri }} style={styles.photo} contentFit="cover" accessibilityLabel={l.t('proMode.photos')} />
                  ))}
                </HList>
              ) : null}
            </View>

            {/* On site: the client's code unlocks the final step */}
            {booking.status === 'on_site' ? (
              <View style={[styles.card, styles.block]}>
                <View style={styles.inline}>
                  <Icon icon={ShieldCheck} size={20} color={verified ? 'successBright' : 'accent'} />
                  <Text variant="h2" color="white">
                    {verified ? l.t('proMode.codeOk') : l.t('proMode.codeTitle')}
                  </Text>
                </View>
                {verified ? (
                  <View style={styles.priceBlock}>
                    <Text variant="label" color="nightMuted">
                      {l.t('proMode.finalPrice')}
                    </Text>
                    <TextInput
                      value={priceValue}
                      onChangeText={(v) => setFinalPrice(v.replace(/\D/g, '').slice(0, 7))}
                      keyboardType="number-pad"
                      accessibilityLabel={l.t('proMode.finalPrice')}
                      style={[styles.priceInput, { fontFamily: fontFamily('latin', 800, 'display') }]}
                    />
                    <Text variant="label" color="nightMuted" weight={500}>
                      {l.t('proMode.finalPriceHint')}
                    </Text>
                  </View>
                ) : (
                  <>
                    <Text variant="small" color="nightMuted">
                      {l.t('proMode.codeHint')}
                    </Text>
                    <Pressable style={styles.codeCells} onPress={() => codeRef.current?.focus()} accessibilityLabel={l.t('proMode.codeTitle')}>
                      {Array.from({ length: 4 }, (_, i) => (
                        <View key={i} style={[styles.codeCell, i === code.length && styles.codeCellActive, codeError && styles.codeCellError]}>
                          <Text variant="code" color="white" ltr style={styles.codeDigit}>
                            {code[i] ?? ''}
                          </Text>
                        </View>
                      ))}
                    </Pressable>
                    <TextInput
                      ref={codeRef}
                      value={code}
                      onChangeText={(v) => {
                        const digits = v.replace(/\D/g, '').slice(0, 4);
                        setCode(digits);
                        setCodeError(false);
                        if (digits.length === 4) void verify(digits);
                      }}
                      keyboardType="number-pad"
                      maxLength={4}
                      style={styles.hidden}
                      accessibilityLabel={l.t('proMode.codeTitle')}
                    />
                    {codeError ? (
                      <Text variant="label" color="danger" accessibilityLiveRegion="polite">
                        {l.t('proMode.codeWrong')}
                      </Text>
                    ) : null}
                  </>
                )}
              </View>
            ) : null}
          </Animated.View>
        </ScrollView>

        {/* One clear next step, pinned to the bottom */}
        {ongoing ? (
          <View style={[styles.footer, { paddingBottom: insets.bottom + space.sm }]}>
            {booking.status === 'en_route' ? (
              <View style={styles.sharing}>
                <Icon icon={Radio} size={16} color={sharing === 'denied' || sharing === 'error' ? 'dangerSoft' : 'successBright'} />
                <Text variant="label" color={sharing === 'denied' || sharing === 'error' ? 'dangerSoft' : 'successBright'} style={styles.flex}>
                  {sharing === 'denied' ? l.t('proMode.locationDenied') : l.t('proMode.sharing')}
                </Text>
              </View>
            ) : null}
            {booking.status === 'confirmed' ? (
              <Text variant="label" color="nightMuted" weight={500}>
                {l.t('proMode.startSub')}
              </Text>
            ) : null}

            {booking.status === 'pending' ? (
              <View style={styles.actions}>
                <Button label={l.t('proMode.decline')} variant="night" onPress={decline} style={styles.flex} disabled={action.isPending} />
                <Button
                  label={l.t('proMode.accept')}
                  iconStart={Check}
                  onPress={() => void run({ kind: 'status', status: 'confirmed' })}
                  loading={action.isPending}
                  style={styles.grow}
                />
              </View>
            ) : null}
            {booking.status === 'confirmed' ? (
              <Button label={l.t('proMode.start')} iconEnd={ArrowRight} onPress={() => void run({ kind: 'status', status: 'en_route' })} loading={action.isPending} fullWidth />
            ) : null}
            {booking.status === 'en_route' ? (
              <Button label={l.t('proMode.arrived')} iconStart={Check} onPress={() => void run({ kind: 'status', status: 'on_site' })} loading={action.isPending} fullWidth />
            ) : null}
            {booking.status === 'on_site' ? (
              verified ? (
                <Button label={l.t('proMode.complete')} iconStart={Check} onPress={() => void complete()} loading={action.isPending} disabled={!priceValue} fullWidth />
              ) : (
                <Button label={l.t('proMode.verify')} onPress={() => void verify(code)} disabled={code.length < 4} loading={action.isPending} fullWidth />
              )
            ) : null}
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.night },
  center: { alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  grow: { flex: 2 },
  scroll: { paddingBottom: space.huge },
  map: { backgroundColor: colors.nightCard, overflow: 'hidden' },
  mapBar: { position: 'absolute', start: 16, end: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  // The night sheet overlaps the map with a big rounded top edge.
  body: {
    marginTop: -40,
    backgroundColor: colors.night,
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    paddingHorizontal: 18,
    paddingTop: space.xxl,
    gap: space.md,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  inline: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  card: { backgroundColor: colors.nightCard, borderRadius: radii.card },
  raised: { backgroundColor: colors.nightRaised },
  client: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, marginTop: space.sm },
  block: { padding: space.lg + 2, gap: space.sm },
  photos: { marginTop: space.sm },
  photo: { width: 120, height: 120, borderRadius: radii.tile, backgroundColor: colors.nightRaised },
  codeCells: { direction: 'ltr', flexDirection: 'row', gap: space.md, marginTop: space.sm },
  codeCell: { width: 62, height: 70, borderRadius: radii.tile, borderWidth: 2, borderColor: colors.nightRaised, backgroundColor: colors.nightRaised, alignItems: 'center', justifyContent: 'center' },
  codeCellActive: { borderColor: colors.accent },
  codeCellError: { borderColor: colors.danger },
  codeDigit: { fontSize: 26, lineHeight: 32 },
  hidden: { position: 'absolute', opacity: 0, width: 1, height: 1 },
  priceBlock: { gap: space.sm },
  priceInput: {
    direction: 'ltr',
    height: 68,
    borderRadius: radii.input,
    borderWidth: 2,
    borderColor: colors.accent,
    backgroundColor: colors.nightRaised,
    paddingHorizontal: space.xl,
    fontSize: 28,
    color: colors.white,
    textAlign: 'left',
  },
  footer: {
    paddingHorizontal: 18,
    paddingTop: space.md,
    gap: space.sm,
    backgroundColor: colors.nightCard,
    borderTopLeftRadius: radii.hero,
    borderTopRightRadius: radii.hero,
  },
  sharing: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  actions: { flexDirection: 'row', gap: space.md },
});
