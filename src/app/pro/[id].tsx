import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowRight, ChevronLeft, Heart, Image as ImageIcon, Share as ShareIcon, UserX } from 'lucide-react-native';
import { ActivityIndicator, ScrollView, Share, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp, SlideInDown } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ArchFrame } from '@/components/brand/ArchFrame';
import { FloatingStar } from '@/components/brand/FloatingStar';
import { VerifiedBadge } from '@/components/ProCard';
import { ReviewCard } from '@/components/ReviewCard';
import { EmptyState, IconButton, PressableScale, SectionHeader, showToast, Text, Icon } from '@/components/ui';
import { appConfig } from '@/config/app';
import { usePro, useProReviews } from '@/data/queries';
import type { SpokenLanguage } from '@/data/types';
import { LANGUAGE_META } from '@/i18n/languages';
import { useL10n } from '@/i18n/useL10n';
import { initials } from '@/lib/format';
import { toggleFavorite, useSettings } from '@/stores/settings';
import { colors, radii, screenPadding, shadows, space, tints, zellige } from '@/theme';

const HERO = 330;
const ARCH_W = 196;
const ARCH_H = 244;

export default function ProProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const l = useL10n();
  const insets = useSafeAreaInsets();
  const { data: pro, isLoading } = usePro(id);
  const { data: reviews = [] } = useProReviews(id);
  const favorite = useSettings((s) => (id ? s.favorites.includes(id) : false));

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (!pro) {
    return (
      <SafeAreaView style={styles.center}>
        <EmptyState icon={UserX} title={l.t('common.errorTitle')} body={l.t('pro.notFound')} actionLabel={l.t('common.back')} onAction={() => router.back()} />
      </SafeAreaView>
    );
  }

  const name = l.proName(pro);
  const trade = l.categoryName(pro.categorySlug);
  const spoken = (lang: SpokenLanguage) =>
    lang === 'darija' || lang === 'tamazight' ? l.t(`spokenLanguages.${lang}`) : LANGUAGE_META[lang].native;

  const onShare = () =>
    void Share.share({
      message: l.t('pro.shareMessage', { name, trade, area: l.areaLabel(pro.areaKey), app: appConfig.name, url: `${appConfig.support.shareUrl}/pro/${pro.id}` }),
    });

  const onBook = (serviceId?: string) =>
    router.push({ pathname: '/book/[proId]', params: { proId: pro.id, ...(serviceId ? { serviceId } : {}) } });

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ paddingBottom: 120 + insets.bottom }} showsVerticalScrollIndicator={false}>
        {/* Cobalt doorway */}
        <View style={[styles.hero, { height: HERO + insets.top }]}>
          <FloatingStar size={34} color={zellige.saffron} style={{ start: 30, top: insets.top + 150 }} />
          <FloatingStar size={40} color={zellige.rose} delay={1200} style={{ end: 34, top: insets.top + 220 }} />
          <FloatingStar size={26} color="transparent" outline={colors.outlineOnPrimary} delay={2400} style={{ end: 62, top: insets.top + 90 }} />

          <View style={[styles.heroBar, { top: insets.top + space.sm }]}>
            <IconButton icon={ChevronLeft} label={l.t('common.back')} variant="glass" directional size={48} onPress={() => router.back()} />
            <View style={styles.heroActions}>
              <IconButton icon={ShareIcon} label={l.t('pro.share')} variant="glass" size={48} onPress={onShare} />
              <IconButton
                icon={Heart}
                label={l.t(favorite ? 'pro.unfavorite' : 'pro.favorite')}
                variant={favorite ? 'surface' : 'glass'}
                size={48}
                iconColor={favorite ? 'danger' : 'white'}
                iconFill={favorite ? 'danger' : undefined}
                onPress={() => toggleFavorite(pro.id)}
              />
            </View>
          </View>

          <Animated.View entering={FadeInUp.delay(80).duration(700).springify().damping(16)} style={[styles.arch, { top: insets.top + 70 }]}>
            <ArchFrame width={ARCH_W} height={ARCH_H} seed={pro.id} initials={initials(pro.firstName, pro.lastName)} ring={6} bottomRadius={28} fontSize={60}>
              {pro.isAvailable ? (
                <View style={styles.onlinePill}>
                  <View style={styles.onlineDot} />
                  <Text variant="caption" weight={700} color="success">
                    {l.t('pro.online')}
                  </Text>
                </View>
              ) : null}
            </ArchFrame>
          </Animated.View>
        </View>

        {/* White sheet */}
        <View style={styles.sheet}>
          <Animated.View entering={FadeInDown.delay(220).duration(600)} style={styles.identity}>
            <View style={styles.nameRow}>
              <Text variant="display" align="center" accessibilityRole="header" style={styles.shrink}>
                {name}
              </Text>
              {pro.verified ? <VerifiedBadge size={24} /> : null}
            </View>
            <Text variant="body" color="muted" align="center">
              {trade} · {l.areaLabel(pro.areaKey)} · {l.t('pro.respondsIn', { minutes: pro.responseMinutes })}
            </Text>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(300).duration(600)} style={styles.stats}>
            <View style={styles.stat}>
              <Text variant="stat" align="center">
                {l.rating(pro.rating)}
              </Text>
              <Text variant="caption" weight={500} color="muted" align="center" numberOfLines={1}>
                {l.t('pro.reviews', { count: pro.reviewsCount })}
              </Text>
            </View>
            <View style={[styles.stat, styles.statMiddle]}>
              <Text variant="stat" align="center" numberOfLines={1}>
                {l.t('pro.years', { count: pro.yearsExperience })}
              </Text>
              <Text variant="caption" weight={500} color="muted" align="center" numberOfLines={1}>
                {l.t('pro.trade')}
              </Text>
            </View>
            <View style={styles.stat}>
              <Text variant="stat" align="center">
                {l.int(pro.jobsDone)}
              </Text>
              <Text variant="caption" weight={500} color="muted" align="center" numberOfLines={1}>
                {l.t('pro.missions')}
              </Text>
            </View>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(360).duration(600)} style={styles.tags}>
            {pro.verified ? <Pill label={l.t('pro.identityVerified')} bg="primarySoft" fg="primaryPressed" /> : null}
            <Pill
              label={l.t(pro.isAvailable ? 'pro.availableToday' : 'pro.unavailableToday')}
              bg={pro.isAvailable ? 'successSoft' : 'background'}
              fg={pro.isAvailable ? 'success' : 'muted'}
            />
            {pro.languages.map((lang) => (
              <Pill key={lang} label={spoken(lang)} bg="background" fg="ink" />
            ))}
          </Animated.View>

          {pro.bio.fr ? (
            <Text variant="body" color="muted" style={styles.bio}>
              {l.tr(pro.bio)}
            </Text>
          ) : null}

          <View style={styles.section}>
            <Text variant="h2" style={styles.sectionTitle} accessibilityRole="header">
              {l.t('pro.theirServices')}
            </Text>
            <View style={styles.services}>
              {pro.services.map((s) => (
                <PressableScale
                  key={s.id}
                  onPress={() => onBook(s.id)}
                  scaleTo={0.97}
                  style={styles.service}
                  accessibilityLabel={`${l.t('pro.book')}: ${l.tr(s.name)}, ${l.t('common.fromLower')} ${l.price(s.priceFrom)}`}
                >
                  <View style={styles.flex}>
                    <Text variant="bodyStrong" weight={700}>
                      {l.tr(s.name)}
                    </Text>
                    <Text variant="label" weight={500} color="muted">
                      {l.duration(s.durationMin, s.durationMax)}
                    </Text>
                  </View>
                  <View style={styles.servicePrice}>
                    <Text variant="caption" weight={600} color="muted">
                      {l.t('common.fromLower')}
                    </Text>
                    <Text variant="h2" ltr>
                      {l.price(s.priceFrom)}
                    </Text>
                  </View>
                </PressableScale>
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <SectionHeader
              padded={false}
              title={l.t('pro.portfolio')}
              actionLabel={l.t('pro.seeAllCount', { count: pro.photosCount })}
              onAction={() => showToast(l.t('common.comingSoon'))}
            />
            <View style={styles.gallery}>
              {[tints[4], tints[3], tints[1]].map((tint, i) => (
                <View key={i} style={[styles.photo, { backgroundColor: tint.bg }]} accessible accessibilityLabel={l.t('pro.sitePhoto')}>
                  <ImageIcon size={24} color={tint.fg} strokeWidth={1.9} />
                </View>
              ))}
            </View>
          </View>

          {reviews.length ? (
            <View style={styles.section}>
              <SectionHeader padded={false} title={l.t('pro.clientsSay')} actionLabel={l.t('common.seeAll')} onAction={() => showToast(l.t('common.comingSoon'))} />
              <View style={styles.reviews}>
                {reviews.slice(0, 3).map((r) => (
                  <ReviewCard key={r.id} review={r} pro={pro} />
                ))}
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Dark booking dock */}
      <Animated.View
        entering={SlideInDown.delay(450).springify().damping(18)}
        style={[styles.dock, { bottom: Math.max(insets.bottom - 6, 14) }]}
      >
        <View style={styles.flex}>
          <Text variant="caption" weight={500} color="nightMuted" numberOfLines={1}>
            {l.t('pro.travelFee')} · {pro.travelFee > 0 ? l.price(pro.travelFee) : l.t('pro.freeTravel')}
          </Text>
          <Text variant="h2" color="white" numberOfLines={1}>
            {l.t('pro.bookShort')}
          </Text>
        </View>
        <PressableScale onPress={() => onBook()} style={styles.dockCta} accessibilityLabel={l.t('pro.book')} haptic>
          <Text variant="smallStrong" weight={800} color="white" numberOfLines={1}>
            {l.t('pro.fromPrice', { price: l.price(pro.priceFrom) })}
          </Text>
          <Icon icon={ArrowRight} size={18} color="white" strokeWidth={2.6} directional />
        </PressableScale>
      </Animated.View>
    </View>
  );
}

function Pill({ label, bg, fg }: { label: string; bg: 'primarySoft' | 'successSoft' | 'background'; fg: 'primaryPressed' | 'success' | 'muted' | 'ink' }) {
  return (
    <View style={[styles.pill, { backgroundColor: colors[bg] }]}>
      <Text variant="label" weight={700} color={fg}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.card },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  hero: { backgroundColor: colors.primary, overflow: 'hidden' },
  heroBar: { position: 'absolute', start: 16, end: 16, flexDirection: 'row', justifyContent: 'space-between' },
  heroActions: { flexDirection: 'row', gap: space.sm + 2 },
  arch: { position: 'absolute', alignSelf: 'center' },
  onlinePill: {
    position: 'absolute',
    bottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.white,
    borderRadius: radii.pill,
    paddingHorizontal: space.md,
    paddingVertical: 5,
  },
  onlineDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.online },
  sheet: {
    marginTop: -34,
    backgroundColor: colors.card,
    borderTopLeftRadius: radii.hero,
    borderTopRightRadius: radii.hero,
    paddingHorizontal: screenPadding,
    paddingTop: space.xxl + 2,
  },
  identity: { alignItems: 'center', gap: space.sm },
  nameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm },
  stats: { flexDirection: 'row', marginTop: space.xl, backgroundColor: colors.background, borderRadius: radii.card, paddingVertical: space.lg },
  stat: { flex: 1, alignItems: 'center', gap: 2, paddingHorizontal: space.xs },
  statMiddle: { borderStartWidth: 1.5, borderEndWidth: 1.5, borderColor: colors.borderStrong },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.lg },
  pill: { borderRadius: radii.pill, paddingHorizontal: 14, paddingVertical: 8 },
  bio: { marginTop: space.lg },
  section: { marginTop: space.xxl + 2 },
  sectionTitle: { marginBottom: space.md },
  services: { gap: space.sm },
  service: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md + 2, paddingStart: space.lg + 2, paddingEnd: space.lg, borderRadius: radii.tile, backgroundColor: colors.fill },
  servicePrice: { alignItems: 'flex-end' },
  gallery: { flexDirection: 'row', gap: space.sm + 2 },
  photo: { flex: 1, aspectRatio: 1, borderRadius: radii.tile, alignItems: 'center', justifyContent: 'center' },
  reviews: { gap: space.md },
  dock: {
    position: 'absolute',
    start: 16,
    end: 16,
    height: 70,
    borderRadius: 35,
    backgroundColor: colors.ink,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingStart: space.xxl,
    paddingEnd: 8,
    ...shadows.dock,
  },
  dockCta: {
    height: 54,
    borderRadius: 27,
    paddingHorizontal: space.xl,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
});
