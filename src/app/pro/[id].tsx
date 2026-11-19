import { router, useLocalSearchParams } from 'expo-router';
import { ArrowRight, ChevronLeft, Clock, Heart, Image as ImageIcon, MessageSquare, Share as ShareIcon, ShieldCheck, Star, UserX } from 'lucide-react-native';
import { ActivityIndicator, ScrollView, Share, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { StarPattern } from '@/components/brand/StarPattern';
import { VerifiedBadge } from '@/components/ProCard';
import { ReviewCard } from '@/components/ReviewCard';
import { Avatar, Button, Card, Divider, EmptyState, Icon, IconButton, SectionHeader, showToast, Tag, Text } from '@/components/ui';
import { appConfig } from '@/config/app';
import { useCreateBooking, usePro, useProReviews } from '@/data/queries';
import type { SpokenLanguage } from '@/data/types';
import { LANGUAGE_META } from '@/i18n/languages';
import { useL10n } from '@/i18n/useL10n';
import { initials } from '@/lib/format';
import { toggleFavorite, useSettings } from '@/stores/settings';
import { colors, radii, screenPadding, space, tints } from '@/theme';

const COVER = 150;
const AVATAR = 116;

export default function ProProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const l = useL10n();
  const insets = useSafeAreaInsets();
  const { data: pro, isLoading } = usePro(id);
  const { data: reviews = [] } = useProReviews(id);
  const favorite = useSettings((s) => (id ? s.favorites.includes(id) : false));
  const book = useCreateBooking();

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

  const onBook = async () => {
    const firstService = pro.services[0];
    if (!firstService) return;
    // Phase 1: jump straight to live tracking. Phase 2 inserts the booking flow here.
    const booking = await book.mutateAsync({ proId: pro.id, serviceId: firstService.id });
    router.push({ pathname: '/tracking/[id]', params: { id: booking.id } });
  };

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 + insets.bottom }} showsVerticalScrollIndicator={false}>
        {/* Cover */}
        <View style={[styles.cover, { height: COVER + insets.top }]}>
          <StarPattern />
          <View style={[styles.coverBar, { top: insets.top + space.sm }]}>
            <IconButton icon={ChevronLeft} label={l.t('common.back')} directional size={48} onPress={() => router.back()} />
            <View style={styles.coverActions}>
              <IconButton icon={ShareIcon} label={l.t('pro.share')} size={48} onPress={onShare} />
              <IconButton
                icon={Heart}
                label={l.t(favorite ? 'pro.unfavorite' : 'pro.favorite')}
                size={48}
                iconColor="danger"
                iconFill={favorite ? 'danger' : undefined}
                onPress={() => toggleFavorite(pro.id)}
              />
            </View>
          </View>
        </View>

        <View style={styles.body}>
          <Avatar initials={initials(pro.firstName, pro.lastName)} seed={pro.id} size={AVATAR} radius={30} ring online={pro.isAvailable} style={styles.avatar} />

          <Animated.View entering={FadeInDown.duration(320)} style={styles.identity}>
            <View style={styles.nameRow}>
              <Text variant="title" style={styles.shrink} accessibilityRole="header">
                {name}
              </Text>
              {pro.verified ? <VerifiedBadge size={26} /> : null}
            </View>
            <Text variant="body" color="muted">
              {trade} · {l.areaLabel(pro.areaKey)}
            </Text>
            <View style={styles.tags}>
              <Tag label={l.t(pro.isAvailable ? 'pro.availableToday' : 'pro.unavailableToday')} tone={pro.isAvailable ? 'success' : 'neutral'} />
              {pro.verified ? <Tag label={l.t('pro.identityVerified')} tone="primary" icon={ShieldCheck} /> : null}
              <Tag label={l.t('pro.respondsIn', { minutes: pro.responseMinutes })} tone="outline" icon={Clock} />
            </View>
          </Animated.View>

          {/* Stats */}
          <View style={styles.stats}>
            <Card style={styles.stat}>
              <View style={styles.statValueRow}>
                <Text variant="stat">{l.rating(pro.rating)}</Text>
                <Icon icon={Star} size={18} color="accent" fill="accent" strokeWidth={1.5} />
              </View>
              <Text variant="label" color="muted" weight={500} numberOfLines={1}>
                {l.t('pro.reviews', { count: pro.reviewsCount })}
              </Text>
            </Card>
            <Card style={styles.stat}>
              <Text variant="stat" numberOfLines={1}>
                {l.t('pro.years', { count: pro.yearsExperience })}
              </Text>
              <Text variant="label" color="muted" weight={500} numberOfLines={1}>
                {l.t('pro.experienceLabel')}
              </Text>
            </Card>
            <Card style={styles.stat}>
              <Text variant="stat">{l.int(pro.jobsDone)}</Text>
              <Text variant="label" color="muted" weight={500} numberOfLines={1}>
                {l.t('pro.missions')}
              </Text>
            </Card>
          </View>

          {/* About */}
          <Section title={l.t('pro.about')}>
            <Text variant="body" color="muted">
              {l.tr(pro.bio)}
            </Text>
          </Section>

          {/* Languages */}
          <Section title={l.t('pro.languagesSpoken')}>
            <View style={styles.langs}>
              {pro.languages.map((lang) => (
                <View key={lang} style={styles.lang}>
                  <Text variant="smallStrong" weight={600}>
                    {spoken(lang)}
                  </Text>
                </View>
              ))}
            </View>
          </Section>

          {/* Services */}
          <Section title={l.t('pro.servicesPrices')}>
            <Card>
              {pro.services.map((s, i) => (
                <View key={s.id}>
                  {i > 0 ? <Divider /> : null}
                  <View style={styles.service}>
                    <View style={styles.flex}>
                      <Text variant="bodyStrong" weight={700}>
                        {l.tr(s.name)}
                      </Text>
                      <Text variant="label" color="muted" weight={500}>
                        {l.duration(s.durationMin, s.durationMax)}
                      </Text>
                    </View>
                    <Text variant="bodyStrong" weight={800}>
                      {l.t('common.fromLower')} {l.price(s.priceFrom)}
                    </Text>
                  </View>
                </View>
              ))}
            </Card>
          </Section>

          {/* Portfolio */}
          <View style={styles.section}>
            <SectionHeader
              padded={false}
              title={l.t('pro.portfolio')}
              actionLabel={l.t('pro.seeAllCount', { count: pro.photosCount })}
              onAction={() => showToast(l.t('common.comingSoon'))}
            />
            <View style={styles.gallery}>
              {[tints[2], tints[1], tints[0]].map((tint, i) => (
                <View key={i} style={[styles.photo, { backgroundColor: tint.bg }]} accessible accessibilityLabel={l.t('pro.sitePhoto')}>
                  <ImageIcon size={24} color={tint.fg} strokeWidth={1.9} />
                  <Text variant="caption" style={{ color: tint.fg }} align="center">
                    {l.t('pro.sitePhoto')}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {/* Reviews */}
          <View style={styles.section}>
            <SectionHeader padded={false} title={l.t('pro.reviewsTitle')} actionLabel={l.t('common.seeAll')} onAction={() => showToast(l.t('common.comingSoon'))} />
            <View style={styles.reviews}>
              {reviews.slice(0, 3).map((r) => (
                <ReviewCard key={r.id} review={r} pro={pro} />
              ))}
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Sticky booking bar */}
      <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, space.lg) }]}>
        <View style={styles.flex}>
          <Text variant="label" color="muted" weight={500} numberOfLines={1}>
            {l.t('pro.travelFee')}
          </Text>
          <Text variant="h2" weight={800}>
            {pro.travelFee > 0 ? l.price(pro.travelFee) : l.t('pro.freeTravel')}
          </Text>
        </View>
        <IconButton icon={MessageSquare} label={l.t('pro.sendMessage')} variant="outline" shape="rounded" size={56} onPress={() => showToast(l.t('common.comingSoon'))} />
        <Button label={l.t('pro.book')} iconEnd={ArrowRight} onPress={() => void onBook()} loading={book.isPending} style={styles.bookBtn} />
      </View>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text variant="h2" style={styles.sectionTitle} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  cover: { backgroundColor: colors.primary, overflow: 'hidden' },
  coverBar: { position: 'absolute', start: screenPadding - 4, end: screenPadding - 4, flexDirection: 'row', justifyContent: 'space-between' },
  coverActions: { flexDirection: 'row', gap: space.md },
  body: { paddingHorizontal: screenPadding },
  avatar: { marginTop: -AVATAR / 2 },
  identity: { marginTop: space.lg, gap: space.xs },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.md },
  stats: { flexDirection: 'row', gap: space.md, marginTop: space.xl },
  stat: { flex: 1, paddingVertical: space.md + 2, paddingHorizontal: space.lg, gap: 2 },
  statValueRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  section: { marginTop: space.xxl + 4 },
  sectionTitle: { marginBottom: space.md },
  langs: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  lang: {
    paddingHorizontal: space.lg,
    paddingVertical: space.sm + 2,
    borderRadius: radii.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  service: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.xl, paddingVertical: space.lg + 2 },
  gallery: { flexDirection: 'row', gap: space.md },
  photo: { flex: 1, aspectRatio: 1, borderRadius: radii.button + 2, alignItems: 'center', justifyContent: 'center', gap: space.sm, padding: space.sm },
  reviews: { gap: space.md },
  bar: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: screenPadding,
    paddingTop: space.lg,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  bookBtn: { minWidth: 170 },
});
