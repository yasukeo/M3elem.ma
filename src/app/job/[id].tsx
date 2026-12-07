import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowRight, CalendarClock, Check, ChevronLeft, Navigation, Phone, Radio, ShieldCheck, User, Zap } from 'lucide-react-native';
import { useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { baseMapProps } from '@/components/map/mapStyle';
import { HomePin } from '@/components/map/Markers';
import { Button, Card, HList, Icon, IconButton, showToast, Tag, Text } from '@/components/ui';
import { appConfig } from '@/config/app';
import { useBooking, useBookingPhotos, useClientContact, useJobAction, useMyPro, usePro } from '@/data/queries';
import { jobStatus } from '@/features/pro/JobCard';
import { useShareLocation } from '@/features/pro/useShareLocation';
import { useL10n } from '@/i18n/useL10n';
import { formatClock, formatDay } from '@/lib/format';
import { formatPhone } from '@/lib/phone';
import { colors, fontFamily, radii, screenPadding, shadows, space } from '@/theme';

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

  const codeRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState(false);
  const [verified, setVerified] = useState(false);
  const [finalPrice, setFinalPrice] = useState<string | null>(null);

  if (isLoading || !booking) {
    return (
      <View style={[styles.safe, styles.center]}>
        <ActivityIndicator color={colors.primary} />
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
    } catch {
      showToast(l.t('proMode.actionError'));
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
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {/* Map of the job location */}
          <View style={[styles.map, { height: 200 + insets.top }]}>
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

          <View style={styles.body}>
            <View style={styles.titleRow}>
              <Tag label={l.t(status.key as 'proMode.statusPending')} tone={status.tone} />
              <Text variant="h2" weight={800}>
                {l.price(booking.finalPrice ?? estimate)}
              </Text>
            </View>
            <Text variant="title">{l.tr(service?.name)}</Text>
            <View style={styles.inline}>
              <Icon icon={scheduled ? CalendarClock : Zap} size={16} color={scheduled ? 'muted' : 'accent'} />
              <Text variant="body" color="muted">
                {scheduled ? `${formatDay(scheduled, l.lang)} · ${formatClock(scheduled)}` : l.t('proMode.asap')}
              </Text>
            </View>

            {ongoing ? (
              <Card style={styles.client}>
                <View style={styles.clientIcon}>
                  <Icon icon={User} size={22} color="primary" />
                </View>
                <View style={styles.flex}>
                  <Text variant="label" color="muted">
                    {l.t('proMode.client')}
                  </Text>
                  <Text variant="bodyStrong" weight={700}>
                    {contact?.firstName || l.t('proMode.clientFallback', { app: appConfig.name })}
                  </Text>
                  {contact?.phone ? (
                    <Text variant="small" color="muted" ltr>
                      {formatPhone(contact.phone)}
                    </Text>
                  ) : null}
                </View>
                {contact?.phone ? (
                  <IconButton icon={Phone} label={l.t('proMode.call')} variant="soft" size={48} onPress={() => void Linking.openURL(`tel:${contact.phone}`)} />
                ) : null}
              </Card>
            ) : null}

            <Card style={styles.block}>
              <Text variant="label" color="muted">
                {l.t('proMode.address')}
              </Text>
              <Text variant="bodyStrong" weight={600}>
                {booking.addressText}
              </Text>
              {booking.addressDetails ? (
                <Text variant="small" color="muted">
                  {booking.addressDetails}
                </Text>
              ) : null}
            </Card>

            <Card style={styles.block}>
              <Text variant="label" color="muted">
                {l.t('proMode.problem')}
              </Text>
              <Text variant="body">{booking.problem ?? l.t('proMode.noProblem')}</Text>
              {photoUrls.length ? (
                <HList padding={0} gap={space.sm} style={styles.photos}>
                  {photoUrls.map((uri) => (
                    <Image key={uri} source={{ uri }} style={styles.photo} contentFit="cover" accessibilityLabel={l.t('proMode.photos')} />
                  ))}
                </HList>
              ) : null}
            </Card>

            {/* On site: the client's code unlocks the final step */}
            {booking.status === 'on_site' ? (
              <Card style={styles.block}>
                <View style={styles.inline}>
                  <Icon icon={ShieldCheck} size={20} color={verified ? 'success' : 'primary'} />
                  <Text variant="h3" weight={800}>
                    {verified ? l.t('proMode.codeOk') : l.t('proMode.codeTitle')}
                  </Text>
                </View>
                {verified ? (
                  <View style={styles.priceBlock}>
                    <Text variant="label" color="muted">
                      {l.t('proMode.finalPrice')}
                    </Text>
                    <TextInput
                      value={priceValue}
                      onChangeText={(v) => setFinalPrice(v.replace(/\D/g, '').slice(0, 7))}
                      keyboardType="number-pad"
                      accessibilityLabel={l.t('proMode.finalPrice')}
                      style={[styles.priceInput, { fontFamily: fontFamily('latin', 800) }]}
                    />
                    <Text variant="label" color="muted" weight={500}>
                      {l.t('proMode.finalPriceHint')}
                    </Text>
                  </View>
                ) : (
                  <>
                    <Text variant="small" color="muted">
                      {l.t('proMode.codeHint')}
                    </Text>
                    <Pressable style={styles.codeCells} onPress={() => codeRef.current?.focus()} accessibilityLabel={l.t('proMode.codeTitle')}>
                      {Array.from({ length: 4 }, (_, i) => (
                        <View key={i} style={[styles.codeCell, i === code.length && styles.codeCellActive, codeError && styles.codeCellError]}>
                          <Text variant="h1" ltr>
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
              </Card>
            ) : null}
          </View>
        </ScrollView>

        {/* One clear next step, pinned to the bottom */}
        {ongoing ? (
          <View style={styles.footer}>
            {booking.status === 'en_route' ? (
              <View style={styles.sharing}>
                <Icon icon={Radio} size={16} color={sharing === 'denied' || sharing === 'error' ? 'danger' : 'success'} />
                <Text variant="label" color={sharing === 'denied' || sharing === 'error' ? 'danger' : 'success'} style={styles.flex}>
                  {sharing === 'denied' ? l.t('proMode.locationDenied') : l.t('proMode.sharing')}
                </Text>
              </View>
            ) : null}
            {booking.status === 'confirmed' ? (
              <Text variant="label" color="muted" weight={500}>
                {l.t('proMode.startSub')}
              </Text>
            ) : null}

            {booking.status === 'pending' ? (
              <View style={styles.actions}>
                <Button label={l.t('proMode.decline')} variant="outline" onPress={decline} style={styles.flex} disabled={action.isPending} />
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
  safe: { flex: 1, backgroundColor: colors.background },
  center: { alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  grow: { flex: 2 },
  scroll: { paddingBottom: space.xxxl },
  map: { backgroundColor: colors.fill, overflow: 'hidden' },
  mapBar: { position: 'absolute', start: screenPadding - 4, end: screenPadding - 4, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  body: { paddingHorizontal: screenPadding, paddingTop: space.xl, gap: space.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  inline: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  client: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, marginTop: space.sm },
  clientIcon: { width: 48, height: 48, borderRadius: radii.md, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  block: { padding: space.lg, gap: space.sm },
  photos: { marginTop: space.sm },
  photo: { width: 120, height: 120, borderRadius: radii.button, backgroundColor: colors.fill },
  codeCells: { direction: 'ltr', flexDirection: 'row', gap: space.md, marginTop: space.sm },
  codeCell: { width: 60, height: 68, borderRadius: radii.button, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  codeCellActive: { borderColor: colors.primary, borderWidth: 2 },
  codeCellError: { borderColor: colors.danger },
  hidden: { position: 'absolute', opacity: 0, width: 1, height: 1 },
  priceBlock: { gap: space.sm },
  priceInput: {
    direction: 'ltr',
    height: 64,
    borderRadius: radii.input,
    borderWidth: 1.5,
    borderColor: colors.primary,
    paddingHorizontal: space.lg,
    fontSize: 28,
    color: colors.ink,
    textAlign: 'left',
  },
  footer: {
    paddingHorizontal: screenPadding,
    paddingTop: space.md,
    paddingBottom: space.sm,
    gap: space.sm,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    ...shadows.sm,
  },
  sharing: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  actions: { flexDirection: 'row', gap: space.md },
});
