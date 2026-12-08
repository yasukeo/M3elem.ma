import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowRight, CalendarClock, Camera, Check, ChevronLeft, LocateFixed, Plus, X, Zap, type LucideIcon } from 'lucide-react-native';
import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import MapView, { type Region } from 'react-native-maps';
import Animated, { FadeIn, FadeInRight, FadeInLeft, LinearTransition } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { baseMapProps } from '@/components/map/mapStyle';
import { HomePin } from '@/components/map/Markers';
import type { LatLng } from '@/lib/geo';
import { ArchFrame } from '@/components/brand/ArchFrame';
import { Button, Card, Divider, HList, Icon, IconButton, PressableScale, showToast, Text, TextField } from '@/components/ui';
import { useCreateBooking, usePro } from '@/data/queries';
import type { NearbyPro } from '@/data/types';
import { useIsRTL } from '@/i18n/direction';
import { useL10n } from '@/i18n/useL10n';
import { formatClock, formatDay, initials, isSameDay, weekdayShort } from '@/lib/format';
import { serverErrorCode } from '@/lib/errors';
import { useAuth } from '@/stores/auth';
import { useUserLocation } from '@/stores/location';
import { colors, radii, screenPadding, shadows, space } from '@/theme';

const STEPS = 5;
const MAX_PHOTOS = 4;
const SLOT_HOURS = [8, 9, 10, 11, 12, 14, 15, 16, 17, 18, 19];

type When = { mode: 'now' } | { mode: 'later'; day: number; hour: number | null };

function days(count: number): Date[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Array.from({ length: count }, (_, i) => new Date(today.getTime() + i * 86_400_000));
}

function slotsFor(day: Date): number[] {
  const now = new Date();
  // Same-day slots need at least an hour's notice.
  return SLOT_HOURS.filter((h) => !isSameDay(day, now) || h > now.getHours() + 1);
}

/* ── Small building blocks ─────────────────────────────────────────────── */

function ChoiceCard({
  selected,
  onPress,
  title,
  subtitle,
  trailing,
  icon,
}: {
  selected: boolean;
  onPress: () => void;
  title: string;
  subtitle?: string;
  trailing?: string;
  icon?: LucideIcon;
}) {
  return (
    <PressableScale
      onPress={onPress}
      haptic
      scaleTo={0.985}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={[title, subtitle, trailing].filter(Boolean).join(', ')}
      style={[styles.choice, selected ? styles.choiceOn : null]}
    >
      {icon ? (
        <View style={[styles.choiceIcon, selected ? styles.choiceIconOn : null]}>
          <Icon icon={icon} size={22} color={selected ? 'white' : 'primary'} />
        </View>
      ) : null}
      <View style={styles.flex}>
        <Text variant="bodyStrong" weight={700}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="label" color="muted" weight={500}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing ? (
        <Text variant="bodyStrong" weight={800}>
          {trailing}
        </Text>
      ) : null}
      <View style={[styles.radio, selected ? styles.radioOn : null]}>{selected ? <Icon icon={Check} size={14} color="white" strokeWidth={3} /> : null}</View>
    </PressableScale>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryRow}>
      <Text variant="label" color="muted" weight={500}>
        {label}
      </Text>
      <Text variant="bodyStrong" weight={600}>
        {value}
      </Text>
    </View>
  );
}

/* ── Screen ────────────────────────────────────────────────────────────── */

export default function BookingFlow() {
  const { proId, serviceId: initialService } = useLocalSearchParams<{ proId: string; serviceId?: string }>();
  const l = useL10n();
  const isRTL = useIsRTL();
  const { data: pro } = usePro(proId);
  const coords = useUserLocation((s) => s.coords);
  const areaKey = useUserLocation((s) => s.areaKey);
  const signedIn = useAuth((s) => s.status === 'signedIn');
  const create = useCreateBooking();

  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [serviceId, setServiceId] = useState<string | null>(initialService ?? null);
  const [problem, setProblem] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [address, setAddress] = useState('');
  const [addressDetails, setAddressDetails] = useState('');
  // Where the pro must go: starts at the device position, the client moves the map to their door.
  const [pin, setPin] = useState<LatLng>(coords);
  const addressTyped = useRef(false);
  const mapRef = useRef<MapView>(null);
  const [locating, setLocating] = useState(false);
  const [when, setWhen] = useState<When>({ mode: 'now' });

  const dayList = useMemo(() => days(7), []);
  const service = pro?.services.find((s) => s.id === (serviceId ?? pro.services[0]?.id));
  const etaNow = pro ? Math.max(5, Math.round(pro.distanceKm * 3 + 4)) : 15;

  const scheduledAt = useMemo(() => {
    if (when.mode === 'now' || when.hour === null) return null;
    const d = new Date(dayList[when.day] ?? new Date());
    d.setHours(when.hour, 0, 0, 0);
    return d;
  }, [when, dayList]);

  if (!pro || !service) {
    return (
      <View style={[styles.safe, styles.center]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  const valid = [true, true, address.trim().length >= 5, when.mode === 'now' || scheduledAt !== null, true][step] ?? true;

  const go = (delta: 1 | -1) => {
    if (delta === -1 && step === 0) {
      router.back();
      return;
    }
    setDirection(delta);
    setStep((s) => Math.min(STEPS - 1, Math.max(0, s + delta)));
  };

  const pickPhotos = async (source: 'camera' | 'library') => {
    const remaining = MAX_PHOTOS - photos.length;
    if (remaining <= 0) return;
    const perm = source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showToast(l.t('booking.photoPermission'));
      return;
    }
    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsMultipleSelection: true, selectionLimit: remaining });
    if (!result.canceled) setPhotos((p) => [...p, ...result.assets.map((a) => a.uri)].slice(0, MAX_PHOTOS));
  };

  const askPhotoSource = () =>
    Alert.alert(l.t('booking.addPhotos'), undefined, [
      { text: l.t('booking.takePhoto'), onPress: () => void pickPhotos('camera') },
      { text: l.t('booking.fromLibrary'), onPress: () => void pickPhotos('library') },
      { text: l.t('common.close'), style: 'cancel' },
    ]);

  /** Fills the address field from a point on the map. */
  const describe = async (point: LatLng) => {
    setLocating(true);
    try {
      const [place] = await Location.reverseGeocodeAsync(point);
      const street = [place?.streetNumber, place?.street].filter(Boolean).join(' ');
      const parts = [street, place?.district ?? l.areaName(areaKey), place?.city ?? ''].filter(Boolean);
      setAddress(parts.join(isRTL ? '، ' : ', ') || l.areaLabel(areaKey));
    } catch {
      setAddress(l.areaLabel(areaKey));
    } finally {
      setLocating(false);
    }
  };

  const fillFromLocation = async () => {
    addressTyped.current = false;
    setPin(coords);
    mapRef.current?.animateToRegion({ ...coords, latitudeDelta: 0.004, longitudeDelta: 0.004 }, 400);
    await describe(coords);
  };

  // The map moved under the fixed pin: that is the new destination.
  const onPinMoved = (r: Region) => {
    const next = { latitude: r.latitude, longitude: r.longitude };
    setPin(next);
    if (!addressTyped.current) void describe(next);
  };

  const confirm = async () => {
    if (!signedIn) {
      showToast(l.t('auth.required'));
      router.push({ pathname: '/auth/phone', params: { next: 'back' } });
      return;
    }
    try {
      const booking = await create.mutateAsync({
        proId: pro.id,
        serviceId: service.id,
        problem,
        photoUris: photos,
        addressText: address.trim(),
        addressDetails,
        destination: pin,
        scheduledAt: scheduledAt?.toISOString() ?? null,
      });
      showToast(l.t('booking.confirmedToast'));
      router.replace({ pathname: '/tracking/[id]', params: { id: booking.id } });
    } catch (e) {
      const code = serverErrorCode(e);
      const known: Record<string, string> = {
        own_listing: l.t('booking.ownListing'),
        pro_unavailable: l.t('booking.errProUnavailable'),
        too_many_active: l.t('booking.errTooManyActive'),
        rate_limited: l.t('booking.errRateLimited'),
        too_far: l.t('booking.errTooFar'),
        invalid_address: l.t('booking.errAddress'),
      };
      showToast(known[code] ?? l.t('booking.error'));
    }
  };

  const whenLabel =
    when.mode === 'now' || !scheduledAt
      ? l.t('booking.now')
      : l.t('tracking.scheduledFor', { day: formatDay(scheduledAt, l.lang), time: formatClock(scheduledAt) });
  const total = service.priceFrom + pro.travelFee;
  // Steps slide in from the reading direction.
  const entering = (direction === 1) !== isRTL ? FadeInRight.duration(260) : FadeInLeft.duration(260);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        {/* Header + progress */}
        <View style={styles.header}>
          <IconButton icon={ChevronLeft} label={l.t('common.back')} directional size={48} onPress={() => go(-1)} />
          <View style={styles.headerText}>
            <Text variant="bodyStrong" weight={700} numberOfLines={1}>
              {l.t('booking.title', { name: l.proShortName(pro) })}
            </Text>
            <Text variant="label" color="muted" weight={500}>
              {l.t('booking.stepOf', { step: step + 1, total: STEPS })}
            </Text>
          </View>
          <ArchFrame width={44} height={54} seed={pro.id} initials={initials(pro.firstName, pro.lastName)} bottomRadius={10} fontSize={14} />
        </View>
        <View style={styles.progress} accessibilityRole="progressbar" accessibilityValue={{ min: 1, max: STEPS, now: step + 1 }}>
          {Array.from({ length: STEPS }, (_, i) => (
            <Animated.View key={i} layout={LinearTransition} style={[styles.segment, i <= step ? styles.segmentOn : null]} />
          ))}
        </View>

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Animated.View key={step} entering={entering} style={styles.stepBody}>
            {step === 0 ? (
              <>
                <Text variant="title" accessibilityRole="header">
                  {l.t('booking.serviceTitle')}
                </Text>
                <View style={styles.list} accessibilityRole="radiogroup">
                  {pro.services.map((s) => (
                    <ChoiceCard
                      key={s.id}
                      selected={s.id === service.id}
                      onPress={() => setServiceId(s.id)}
                      title={l.tr(s.name)}
                      subtitle={l.duration(s.durationMin, s.durationMax)}
                      trailing={`${l.t('common.fromLower')} ${l.price(s.priceFrom)}`}
                    />
                  ))}
                </View>
              </>
            ) : null}

            {step === 1 ? (
              <>
                <Text variant="title" accessibilityRole="header">
                  {l.t('booking.detailsTitle')}
                </Text>
                <Text variant="body" color="muted">
                  {l.t('booking.detailsHint')}
                </Text>
                <TextField label={l.t('booking.summaryProblem')} value={problem} onChangeText={setProblem} placeholder={l.t('booking.detailsPlaceholder')} multiline maxLength={2000} />
                <View style={styles.photoHead}>
                  <Text variant="bodyStrong" weight={700}>
                    {l.t('booking.addPhotos')}
                  </Text>
                  <Text variant="label" color="muted" weight={500}>
                    {l.t('booking.photosHint', { count: MAX_PHOTOS })}
                  </Text>
                </View>
                <HList padding={0} gap={space.md}>
                  {photos.map((uri) => (
                    <Animated.View key={uri} entering={FadeIn} style={styles.photo}>
                      <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityIgnoresInvertColors />
                      <IconButton
                        icon={X}
                        label={l.t('booking.removePhoto')}
                        variant="dark"
                        size={30}
                        style={styles.photoRemove}
                        onPress={() => setPhotos((p) => p.filter((x) => x !== uri))}
                      />
                    </Animated.View>
                  ))}
                  {photos.length < MAX_PHOTOS ? (
                    <PressableScale onPress={askPhotoSource} style={[styles.photo, styles.photoAdd]} accessibilityLabel={l.t('booking.addPhotos')}>
                      <Icon icon={photos.length ? Plus : Camera} size={26} color="primary" />
                    </PressableScale>
                  ) : null}
                </HList>
              </>
            ) : null}

            {step === 2 ? (
              <>
                <Text variant="title" accessibilityRole="header">
                  {l.t('booking.addressTitle')}
                </Text>
                <View style={styles.mapCard}>
                  <MapView
                    ref={mapRef}
                    style={StyleSheet.absoluteFill}
                    {...baseMapProps}
                    rotateEnabled={false}
                    pitchEnabled={false}
                    initialRegion={{ ...pin, latitudeDelta: 0.004, longitudeDelta: 0.004 }}
                    onRegionChangeComplete={onPinMoved}
                    accessibilityLabel={l.t('booking.pinHint')}
                  />
                  {/* Fixed pin: its tip marks the centre of the map. */}
                  <View style={styles.pin} pointerEvents="none">
                    <HomePin />
                  </View>
                  <View style={styles.pinHint} pointerEvents="none">
                    <Text variant="caption" weight={600} color="white" numberOfLines={1}>
                      {l.t('booking.pinHint')}
                    </Text>
                  </View>
                </View>
                <Button
                  label={l.t('booking.useMyPosition')}
                  variant="soft"
                  size="sm"
                  iconStart={LocateFixed}
                  onPress={() => void fillFromLocation()}
                  loading={locating}
                  style={styles.locate}
                />
                <TextField
                  label={l.t('booking.addressLabel')}
                  value={address}
                  onChangeText={(v) => {
                    addressTyped.current = true;
                    setAddress(v);
                  }}
                  placeholder={l.t('booking.addressPlaceholder')}
                  maxLength={200}
                />
                <TextField
                  label={l.t('booking.addressDetailsLabel')}
                  value={addressDetails}
                  onChangeText={setAddressDetails}
                  placeholder={l.t('booking.addressDetailsPlaceholder')}
                  maxLength={200}
                />
              </>
            ) : null}

            {step === 3 ? (
              <>
                <Text variant="title" accessibilityRole="header">
                  {l.t('booking.whenTitle')}
                </Text>
                <View style={styles.list} accessibilityRole="radiogroup">
                  <ChoiceCard
                    icon={Zap}
                    selected={when.mode === 'now'}
                    onPress={() => setWhen({ mode: 'now' })}
                    title={l.t('booking.now')}
                    subtitle={l.t('booking.nowSub', { minutes: etaNow })}
                  />
                  <ChoiceCard
                    icon={CalendarClock}
                    selected={when.mode === 'later'}
                    onPress={() => setWhen((w) => (w.mode === 'later' ? w : { mode: 'later', day: 0, hour: null }))}
                    title={l.t('booking.schedule')}
                    subtitle={l.t('booking.scheduleSub')}
                  />
                </View>
                {when.mode === 'later' ? (
                  <Animated.View entering={FadeIn.duration(200)} style={styles.schedule}>
                    <HList padding={0} gap={space.sm}>
                      {dayList.map((d, i) => {
                        const selected = when.day === i;
                        const label = i === 0 ? l.t('booking.today') : i === 1 ? l.t('booking.tomorrow') : weekdayShort(d, l.lang);
                        return (
                          <PressableScale
                            key={i}
                            onPress={() => setWhen({ mode: 'later', day: i, hour: null })}
                            accessibilityRole="radio"
                            accessibilityState={{ selected }}
                            accessibilityLabel={formatDay(d, l.lang)}
                            style={[styles.day, selected ? styles.dayOn : null]}
                          >
                            <Text variant="label" color={selected ? 'white' : 'muted'} numberOfLines={1}>
                              {label}
                            </Text>
                            <Text variant="h2" color={selected ? 'white' : 'ink'} ltr>
                              {d.getDate()}
                            </Text>
                          </PressableScale>
                        );
                      })}
                    </HList>
                    {(() => {
                      const day = dayList[when.day] ?? new Date();
                      const slots = slotsFor(day);
                      if (slots.length === 0)
                        return (
                          <Text variant="small" color="muted">
                            {l.t('booking.noSlots')}
                          </Text>
                        );
                      return (
                        <View style={styles.slots}>
                          {slots.map((h) => {
                            const selected = when.hour === h;
                            const d = new Date(day);
                            d.setHours(h, 0, 0, 0);
                            return (
                              <PressableScale
                                key={h}
                                onPress={() => setWhen({ mode: 'later', day: when.day, hour: h })}
                                haptic
                                accessibilityRole="radio"
                                accessibilityState={{ selected }}
                                style={[styles.slot, selected ? styles.slotOn : null]}
                              >
                                <Text variant="smallStrong" weight={700} color={selected ? 'white' : 'ink'} ltr>
                                  {formatClock(d)}
                                </Text>
                              </PressableScale>
                            );
                          })}
                        </View>
                      );
                    })()}
                  </Animated.View>
                ) : null}
              </>
            ) : null}

            {step === 4 ? (
              <>
                <Text variant="title" accessibilityRole="header">
                  {l.t('booking.confirmTitle')}
                </Text>
                <Card style={styles.summary}>
                  <ProLine pro={pro} />
                  <Divider />
                  <SummaryRow label={l.t('booking.summaryService')} value={l.tr(service.name)} />
                  <SummaryRow label={l.t('booking.summaryWhen')} value={whenLabel} />
                  <SummaryRow label={l.t('booking.summaryAddress')} value={[address.trim(), addressDetails.trim()].filter(Boolean).join(' · ')} />
                  {problem.trim() || photos.length ? (
                    <SummaryRow
                      label={l.t('booking.summaryProblem')}
                      value={[problem.trim(), photos.length ? l.t('booking.photosCount', { count: photos.length }) : ''].filter(Boolean).join(' · ')}
                    />
                  ) : null}
                </Card>
                <Card style={styles.summary}>
                  <View style={styles.priceRow}>
                    <Text variant="body" color="muted" style={styles.flex}>
                      {l.t('booking.priceFrom')}
                    </Text>
                    <Text variant="bodyStrong" weight={700}>
                      {l.price(service.priceFrom)}
                    </Text>
                  </View>
                  <View style={styles.priceRow}>
                    <Text variant="body" color="muted" style={styles.flex}>
                      {l.t('booking.travelFee')}
                    </Text>
                    <Text variant="bodyStrong" weight={700}>
                      {pro.travelFee > 0 ? l.price(pro.travelFee) : l.t('pro.freeTravel')}
                    </Text>
                  </View>
                  <Divider />
                  <View style={styles.priceRow}>
                    <Text variant="h3" weight={800} style={styles.flex}>
                      {l.t('booking.estimate')}
                    </Text>
                    <Text variant="h2" weight={800}>
                      {l.t('common.fromLower')} {l.price(total)}
                    </Text>
                  </View>
                  <Text variant="label" color="muted" weight={500}>
                    {l.t('booking.estimateNote')}
                  </Text>
                </Card>
              </>
            ) : null}
          </Animated.View>
        </ScrollView>

        <View style={styles.footer}>
          {step < STEPS - 1 ? (
            <Button label={l.t('booking.continue')} iconEnd={ArrowRight} onPress={() => go(1)} disabled={!valid} fullWidth />
          ) : (
            <Button label={l.t('booking.confirm')} iconEnd={ArrowRight} onPress={() => void confirm()} loading={create.isPending} fullWidth />
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function ProLine({ pro }: { pro: NearbyPro }) {
  const l = useL10n();
  return (
    <View style={styles.proLine}>
      <ArchFrame width={48} height={58} seed={pro.id} initials={initials(pro.firstName, pro.lastName)} bottomRadius={12} fontSize={15} />
      <View style={styles.flex}>
        <Text variant="bodyStrong" weight={800}>
          {l.proName(pro)}
        </Text>
        <Text variant="label" color="muted" weight={500}>
          {l.categoryName(pro.categorySlug)} · {l.areaLabel(pro.areaKey)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  center: { alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: screenPadding - 4, paddingTop: space.sm },
  headerText: { flex: 1 },
  progress: { flexDirection: 'row', gap: 6, paddingHorizontal: screenPadding, marginTop: space.md },
  segment: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.borderStrong },
  segmentOn: { backgroundColor: colors.primary },
  scroll: { paddingHorizontal: screenPadding, paddingTop: space.xl, paddingBottom: space.xxxl },
  stepBody: { gap: space.lg },
  list: { gap: space.md },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radii.tile,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.card,
    minHeight: 76,
  },
  choiceOn: { borderColor: colors.primary, backgroundColor: colors.primaryTint },
  choiceIcon: { width: 46, height: 46, borderRadius: radii.pill, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  choiceIconOn: { backgroundColor: colors.primary },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  radioOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  photoHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: space.sm },
  photo: { width: 96, height: 96, borderRadius: radii.tile, overflow: 'hidden', backgroundColor: colors.fill },
  photoAdd: { alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.primary, backgroundColor: colors.primaryTint },
  photoRemove: { position: 'absolute', top: 6, end: 6 },
  mapCard: { height: 220, borderRadius: radii.card, overflow: 'hidden', backgroundColor: colors.fill, ...shadows.sm },
  // HomePin: a 44 px square inside 20/14/10 px padding; shift so the square's centre is the map centre.
  pin: { position: 'absolute', top: '50%', left: '50%', transform: [{ translateX: -42 }, { translateY: -36 }] },
  pinHint: { position: 'absolute', bottom: 10, alignSelf: 'center', backgroundColor: colors.scrim, borderRadius: radii.pill, paddingHorizontal: space.md, paddingVertical: 4 },
  locate: { alignSelf: 'flex-start' },
  schedule: { gap: space.lg },
  day: {
    width: 68,
    paddingVertical: space.md,
    borderRadius: radii.tile,
    alignItems: 'center',
    gap: 2,
    backgroundColor: colors.card,
  },
  dayOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  slot: {
    width: '23%',
    flexGrow: 1,
    height: 48,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  slotOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  summary: { padding: space.lg, gap: space.md },
  summaryRow: { gap: 2 },
  proLine: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  footer: { paddingHorizontal: screenPadding, paddingTop: space.lg, paddingBottom: space.sm, borderTopLeftRadius: radii.hero, borderTopRightRadius: radii.hero, backgroundColor: colors.card, ...shadows.dock },
});
