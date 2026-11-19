import { router } from 'expo-router';
import { ArrowRight, Bell, ChevronDown, MapPin, SlidersHorizontal } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { appConfig } from '@/config/app';
import { KhatamOutline } from '@/components/brand/StarPattern';
import { CategoryTile } from '@/components/CategoryTile';
import { ProCard } from '@/components/ProCard';
import { Button, HList, Icon, IconButton, SearchBar, SectionHeader, SegmentedControl, showToast, Tag, Text } from '@/components/ui';
import { useCategories, useNearbyPros } from '@/data/queries';
import type { Category, CategoryType } from '@/data/types';
import { useL10n } from '@/i18n/useL10n';
import { useUserLocation } from '@/stores/location';
import { colors, radii, screenPadding, space } from '@/theme';

const COLUMNS = 4;
const GRID_GAP = space.md;

export default function Home() {
  const l = useL10n();
  const { width } = useWindowDimensions();
  const areaKey = useUserLocation((s) => s.areaKey);
  const [segment, setSegment] = useState<CategoryType>('service');
  const [query, setQuery] = useState('');

  const { data: categories = [] } = useCategories(segment);
  const { data: nearby = [] } = useNearbyPros({ sort: 'distance' });

  const featured = useMemo(
    () =>
      categories
        .filter((c) => c.featuredRank !== undefined)
        .sort((a, b) => (a.featuredRank ?? 0) - (b.featuredRank ?? 0))
        .slice(0, COLUMNS * 2 - 1),
    [categories],
  );
  const tileWidth = Math.floor((width - screenPadding * 2 - GRID_GAP * (COLUMNS - 1)) / COLUMNS);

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
        {/* Location + notifications */}
        <View style={styles.header}>
          <Pressable
            style={styles.location}
            onPress={() => showToast(l.t('common.comingSoon'))}
            accessibilityRole="button"
            accessibilityLabel={`${l.t('home.yourLocation')}: ${l.areaLabel(areaKey)}. ${l.t('home.changeLocation')}`}
          >
            <View style={styles.pinTile}>
              <Icon icon={MapPin} size={22} color="primary" />
            </View>
            <View style={styles.flexShrink}>
              <Text variant="label" color="muted" weight={500}>
                {l.t('home.yourLocation')}
              </Text>
              <View style={styles.areaRow}>
                <Text variant="h3" weight={800} numberOfLines={1} style={styles.flexShrink}>
                  {l.areaLabel(areaKey)}
                </Text>
                <Icon icon={ChevronDown} size={18} color="ink" strokeWidth={2.4} />
              </View>
            </View>
          </Pressable>
          <IconButton
            icon={Bell}
            label={l.t('home.notifications')}
            variant="outline"
            shape="rounded"
            size={52}
            badge
            onPress={() => showToast(l.t('common.comingSoon'))}
          />
        </View>

        <Animated.View entering={FadeInDown.duration(380)}>
          <Text variant="display" style={styles.title} accessibilityRole="header">
            {l.t('home.title')}
          </Text>
        </Animated.View>

        {/* Search */}
        <View style={styles.searchRow}>
          <SearchBar
            style={styles.flex}
            placeholder={l.t('home.searchPlaceholder')}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={submitSearch}
            accessibilityLabel={l.t('home.searchPlaceholder')}
          />
          <IconButton
            icon={SlidersHorizontal}
            label={l.t('home.filters')}
            variant="primary"
            shape="rounded"
            size={56}
            onPress={() => router.push('/results')}
          />
        </View>

        <View style={styles.segment}>
          <SegmentedControl
            value={segment}
            onChange={setSegment}
            segments={[
              { value: 'service', label: l.t('home.segmentServices') },
              { value: 'shop', label: l.t('home.segmentShops') },
            ]}
          />
        </View>

        {/* Category grid */}
        <Animated.View key={segment} entering={FadeIn.duration(220)} style={styles.grid}>
          {featured.map((c) => (
            <CategoryTile key={c.slug} width={tileWidth} label={l.tr(c.name)} icon={c.icon} onPress={() => openCategory(c)} />
          ))}
          <CategoryTile
            width={tileWidth}
            label={l.t('home.seeAllCategories')}
            icon="all"
            variant="dark"
            onPress={() => router.push({ pathname: '/categories', params: { type: segment } })}
          />
        </Animated.View>

        {/* Emergency */}
        <View style={styles.emergency}>
          <KhatamOutline size={200} opacity={0.12} strokeWidth={14} style={styles.emergencyKhatam} />
          <Tag label={l.t('home.emergencyBadge')} tone="accent" uppercase />
          <Text variant="h1" color="white" style={styles.emergencyTitle}>
            {l.t('home.emergencyTitle')}
          </Text>
          <Text variant="body" color="onInkMuted" style={styles.emergencyBody}>
            {l.t('home.emergencyBody')}
          </Text>
          <Button
            label={l.t('home.emergencyCta')}
            variant="accent"
            size="md"
            iconEnd={ArrowRight}
            style={styles.emergencyBtn}
            onPress={() => router.push({ pathname: '/results', params: { urgent: '1' } })}
          />
        </View>

        {/* Nearby */}
        <View style={styles.nearby}>
          <SectionHeader title={l.t('home.nearby')} actionLabel={l.t('common.seeAll')} onAction={() => router.push('/results')} />
          <HList>
            {nearby.slice(0, 8).map((p) => (
              <ProCard key={p.id} pro={p} onPress={() => router.push({ pathname: '/pro/[id]', params: { id: p.id } })} />
            ))}
          </HList>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingTop: space.md, paddingBottom: space.xxxl },
  flex: { flex: 1 },
  flexShrink: { flexShrink: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: screenPadding,
    gap: space.md,
  },
  location: { flexDirection: 'row', alignItems: 'center', gap: space.md, flexShrink: 1, minHeight: 52 },
  pinTile: {
    width: 52,
    height: 52,
    borderRadius: radii.button,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  areaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  title: { paddingHorizontal: screenPadding, marginTop: space.xxl, marginBottom: space.xl },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: screenPadding },
  segment: { paddingHorizontal: screenPadding, marginTop: space.xl },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: GRID_GAP,
    rowGap: space.lg,
    paddingHorizontal: screenPadding,
    marginTop: space.xl,
  },
  emergency: {
    marginHorizontal: screenPadding,
    marginTop: space.xxl,
    backgroundColor: colors.ink,
    borderRadius: radii.cardLg + 2,
    padding: space.xxl,
    overflow: 'hidden',
  },
  emergencyKhatam: { position: 'absolute', top: -60, end: -50 },
  emergencyTitle: { marginTop: space.md },
  emergencyBody: { marginTop: space.sm, maxWidth: 320 },
  emergencyBtn: { alignSelf: 'flex-start', marginTop: space.xl },
  nearby: { marginTop: space.xxxl },
});
