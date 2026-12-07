import { router } from 'expo-router';
import { ArrowRight, Bell, ChevronDown, MapPin } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StarTile } from '@/components/brand/StarTile';
import { CategoryTile } from '@/components/CategoryTile';
import { TAB_BAR_SPACE } from '@/components/FloatingTabBar';
import { ProCard } from '@/components/ProCard';
import { HList, Icon, IconButton, PressableScale, SearchBar, SectionHeader, showToast, Text } from '@/components/ui';
import { appConfig } from '@/config/app';
import { useCategories, useNearbyPros } from '@/data/queries';
import type { Category, CategoryType } from '@/data/types';
import { useL10n } from '@/i18n/useL10n';
import { useUserLocation } from '@/stores/location';
import { colors, radii, screenPadding, space, zellige } from '@/theme';

const COLUMNS = 4;
const GRID_GAP = space.sm;

function entering(delay: number) {
  return FadeInDown.delay(delay).duration(650).springify().damping(18);
}

export default function Home() {
  const l = useL10n();
  const { width } = useWindowDimensions();
  const areaKey = useUserLocation((s) => s.areaKey);
  const [segment, setSegment] = useState<CategoryType>('service');
  const [query, setQuery] = useState('');

  const { data: categories = [] } = useCategories(segment);
  const { data: nearby = [] } = useNearbyPros({ sort: 'rating' });

  const featured = useMemo(
    () =>
      categories
        .filter((c) => c.featuredRank !== undefined)
        .sort((a, b) => (a.featuredRank ?? 0) - (b.featuredRank ?? 0))
        .slice(0, COLUMNS * 2 - 1),
    [categories],
  );
  const tileWidth = Math.floor((width - 16 * 2 - GRID_GAP * (COLUMNS - 1)) / COLUMNS);

  const openCategory = (c: Category) => {
    if (c.type === 'shop') {
      showToast(l.t('home.shopsSoon', { app: appConfig.name }));
      return;
    }
    router.push({ pathname: '/results', params: { category: c.slug } });
  };

  const submitSearch = () => {
    const q = query.trim();
    router.push({ pathname: '/results', params: q ? { q } : {} });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* Where you are + notifications */}
        <Animated.View entering={entering(0)} style={styles.header}>
          <Pressable
            onPress={() => showToast(l.t('common.comingSoon'))}
            accessibilityRole="button"
            accessibilityLabel={`${l.t('home.yourLocation')}: ${l.areaLabel(areaKey)}. ${l.t('home.changeLocation')}`}
            style={styles.shrink}
          >
            <View style={styles.inline}>
              <Icon icon={MapPin} size={14} color="primary" fill="primary" strokeWidth={0} />
              <Text variant="label" color="muted">
                {l.t('home.youAreIn')}
              </Text>
            </View>
            <View style={styles.inline}>
              <Text variant="h1" numberOfLines={1} style={styles.shrink}>
                {l.areaLabel(areaKey)}
              </Text>
              <Icon icon={ChevronDown} size={18} color="ink" strokeWidth={3} />
            </View>
          </Pressable>
          <View>
            <IconButton icon={Bell} label={l.t('home.notifications')} variant="surface" size={50} onPress={() => showToast(l.t('common.comingSoon'))} />
            <View style={styles.bellDot} />
          </View>
        </Animated.View>

        {/* Cobalt hero: the question + search */}
        <Animated.View entering={entering(80)} style={styles.hero}>
          <StarTile size={150} color="transparent" outline={colors.outlineOnPrimary} spin style={styles.heroStar} />
          <StarTile size={30} color={zellige.saffron} style={styles.heroSpark} />
          <Text variant="display" color="white" accessibilityRole="header" style={styles.heroTitle}>
            {l.t('home.title')}
          </Text>
          <SearchBar
            placeholder={l.t('home.searchPlaceholder')}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={submitSearch}
            accessibilityLabel={l.t('home.searchPlaceholder')}
            onFilterPress={() => router.push('/results')}
            filterLabel={l.t('home.filters')}
            style={styles.search}
          />
        </Animated.View>

        {/* Services | Products & shops */}
        <Animated.View entering={entering(160)} style={styles.segments} accessibilityRole="tablist">
          {(['service', 'shop'] as const).map((value) => {
            const on = segment === value;
            return (
              <PressableScale
                key={value}
                onPress={() => setSegment(value)}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                style={[styles.segment, on ? styles.segmentOn : null]}
              >
                <Text variant="smallStrong" weight={700} color={on ? 'white' : 'ink'}>
                  {l.t(value === 'service' ? 'home.segmentServices' : 'home.segmentShops')}
                </Text>
              </PressableScale>
            );
          })}
        </Animated.View>

        {/* Zellige grid — remounts per segment so the tiles fall in again */}
        <View key={segment} style={styles.grid}>
          {featured.map((c, i) => (
            <CategoryTile key={c.slug} index={i} width={tileWidth} label={l.tr(c.name)} icon={c.icon} onPress={() => openCategory(c)} />
          ))}
          <CategoryTile
            index={featured.length}
            width={tileWidth}
            label={l.t('home.seeAllCategories')}
            icon="all"
            onPress={() => router.push({ pathname: '/categories', params: { type: segment } })}
          />
        </View>

        {/* 24/7 lantern card */}
        <Animated.View entering={entering(320)} style={styles.lantern}>
          <StarTile size={130} color="transparent" outline={colors.outlineOnAccent} spin style={styles.lanternStar} />
          <Text variant="bigNumber" style={styles.lanternNumber} ltr>
            24/7
          </Text>
          <View style={styles.flex}>
            <Text variant="bodyStrong" weight={700}>
              {l.t('home.emergencyTitle')}
            </Text>
            <PressableScale
              onPress={() => router.push({ pathname: '/results', params: { urgent: '1' } })}
              style={styles.lanternBtn}
              accessibilityLabel={l.t('home.emergencyCta')}
            >
              <Text variant="smallStrong" weight={700} color="white">
                {l.t('home.emergencyCta')}
              </Text>
              <Icon icon={ArrowRight} size={15} color="white" strokeWidth={2.6} directional />
            </PressableScale>
          </View>
        </Animated.View>

        {/* Best rated nearby */}
        <Animated.View entering={entering(380)} style={styles.nearby}>
          <SectionHeader title={l.t('home.nearby')} actionLabel={l.t('common.seeAll')} onAction={() => router.push('/results')} />
          <HList padding={16}>
            {nearby.slice(0, 8).map((p) => (
              <ProCard key={p.id} pro={p} onPress={() => router.push({ pathname: '/pro/[id]', params: { id: p.id } })} />
            ))}
          </HList>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingTop: space.md, paddingBottom: TAB_BAR_SPACE },
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: screenPadding, gap: space.md },
  bellDot: { position: 'absolute', top: 10, end: 11, width: 12, height: 12, borderRadius: 6, backgroundColor: colors.danger, borderWidth: 2.5, borderColor: colors.white },
  hero: {
    marginTop: space.lg + 2,
    marginHorizontal: 16,
    backgroundColor: colors.primary,
    borderRadius: radii.hero,
    paddingTop: space.xxl,
    paddingHorizontal: space.xl,
    paddingBottom: space.xl,
    overflow: 'hidden',
  },
  heroStar: { position: 'absolute', top: -46, end: -46 },
  heroSpark: { position: 'absolute', top: 92, end: 58 },
  heroTitle: { maxWidth: 270 },
  search: { marginTop: space.lg + 2 },
  segments: { flexDirection: 'row', gap: space.sm, marginTop: space.xl, paddingHorizontal: screenPadding },
  segment: { height: 44, paddingHorizontal: space.xl, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  segmentOn: { backgroundColor: colors.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: GRID_GAP, rowGap: space.lg + 2, marginTop: space.xl + 2, paddingHorizontal: 16 },
  lantern: {
    marginTop: space.xxl + 2,
    marginHorizontal: 16,
    backgroundColor: colors.accent,
    borderRadius: radii.cardLg + 2,
    padding: space.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    overflow: 'hidden',
  },
  lanternStar: { position: 'absolute', start: -30, bottom: -40 },
  lanternNumber: { fontSize: 42, lineHeight: 46 },
  lanternBtn: {
    marginTop: space.sm + 2,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: space.lg,
    borderRadius: 20,
    backgroundColor: colors.ink,
  },
  nearby: { marginTop: space.xxxl - 2 },
});
