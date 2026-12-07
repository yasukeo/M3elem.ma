import { router } from 'expo-router';
import { ChevronLeft, SearchX, SlidersHorizontal } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import MapView, { Marker, type Region } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomSheet, BottomSheetFlatList, type BottomSheetRef } from '@/components/BottomSheet';
import { baseMapProps } from '@/components/map/mapStyle';
import { ProPin, UserDot } from '@/components/map/Markers';
import { ProListItem } from '@/components/ProCard';
import { TAB_BAR_SPACE } from '@/components/FloatingTabBar';
import { EmptyState, FilterChip, HList, Icon, IconButton, PressableScale, Text } from '@/components/ui';
import { useNearbyPros } from '@/data/queries';
import type { NearbyPro, ProFilters } from '@/data/types';
import { useL10n } from '@/i18n/useL10n';
import { initials } from '@/lib/format';
import { useUserLocation } from '@/stores/location';
import { colors, radii, screenPadding, shadows, space } from '@/theme';

type Toggles = { available: boolean; topRated: boolean; verified: boolean; price: boolean };

/** Android renders custom marker views once; let them re-snapshot briefly after a change. */
function useTracksViewChanges(dep: string): boolean {
  // Tracking is on until the timer marks this dep as settled.
  const [settled, setSettled] = useState<string | null>(null);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const id = setTimeout(() => setSettled(dep), 600);
    return () => clearTimeout(id);
  }, [dep]);
  return Platform.OS === 'android' && settled !== dep;
}

export function MapResults({
  category,
  query,
  urgent,
  showBack,
}: {
  category?: string;
  query?: string;
  urgent?: boolean;
  showBack?: boolean;
}) {
  const l = useL10n();
  const insets = useSafeAreaInsets();
  const user = useUserLocation((s) => s.coords);
  const areaKey = useUserLocation((s) => s.areaKey);
  const mapRef = useRef<MapView>(null);
  const sheetRef = useRef<BottomSheetRef>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [toggles, setToggles] = useState<Toggles>({ available: !!urgent, topRated: false, verified: false, price: false });

  const sort: ProFilters['sort'] = toggles.price ? 'price' : toggles.topRated ? 'rating' : 'distance';
  const filters: ProFilters = {
    categorySlug: category,
    query,
    availableNow: toggles.available,
    verifiedOnly: toggles.verified,
    minRating: toggles.topRated ? 4.8 : undefined,
    sort,
  };
  const { data: pros = [], isFetching } = useNearbyPros(filters);

  // Selected pro floats to the top of the sheet list (as in the design).
  const list = useMemo(() => {
    if (!selectedId) return pros;
    const sel = pros.find((p) => p.id === selectedId);
    return sel ? [sel, ...pros.filter((p) => p.id !== selectedId)] : pros;
  }, [pros, selectedId]);

  const tracks = useTracksViewChanges(`${selectedId}-${pros.length}-${l.lang}`);

  const initialRegion: Region = useMemo(
    () => ({ latitude: user.latitude + 0.006, longitude: user.longitude, latitudeDelta: 0.045, longitudeDelta: 0.045 }),
    [user],
  );

  const select = (p: NearbyPro) => {
    setSelectedId(p.id);
    mapRef.current?.animateToRegion(
      { latitude: p.location.latitude - 0.008, longitude: p.location.longitude, latitudeDelta: 0.035, longitudeDelta: 0.035 },
      350,
    );
    sheetRef.current?.snapToIndex(0);
  };

  const toggle = (key: keyof Toggles) => {
    setSelectedId(null);
    setToggles((t) => {
      const next = { ...t, [key]: !t[key] };
      // Sorting chips are mutually exclusive.
      if (key === 'price' && next.price) next.topRated = false;
      if (key === 'topRated' && next.topRated) next.price = false;
      return next;
    });
  };

  const title = category
    ? l.t('results.titleCategory', { category: l.categoryPlural(category) })
    : urgent
      ? l.t('results.titleUrgent')
      : l.t('results.titleAll');
  const subtitle = l.t(sort === 'price' ? 'results.sortedByPrice' : sort === 'rating' ? 'results.sortedByRating' : 'results.sortedByDistance');
  const searchLabel = category ? l.categoryName(category) : query ? query : l.t('results.searchAll');

  return (
    <View style={styles.root}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={initialRegion}
        {...baseMapProps}
        onPress={() => setSelectedId(null)}
        mapPadding={{ top: insets.top + 64, right: 0, bottom: 0, left: 0 }}
      >
        {/* The waves animate inside the marker, so it must keep tracking view changes on Android. */}
        <Marker coordinate={user} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges zIndex={1}>
          <UserDot />
        </Marker>
        {pros.map((p) => (
          <Marker
            key={p.id}
            coordinate={p.location}
            anchor={{ x: 0.5, y: 0.5 }}
            onPress={(e) => {
              e.stopPropagation();
              select(p);
            }}
            tracksViewChanges={tracks}
            zIndex={p.id === selectedId ? 10 : 2}
            accessibilityLabel={l.proName(p)}
          >
            <ProPin initials={initials(p.firstName, p.lastName)} seed={p.id} rating={p.rating} selected={p.id === selectedId} />
          </Marker>
        ))}
      </MapView>

      {/* Floating top bar */}
      <View style={[styles.topBar, { top: insets.top + space.sm }]} pointerEvents="box-none">
        {showBack ? (
          <IconButton icon={ChevronLeft} label={l.t('common.back')} directional size={54} onPress={() => router.back()} />
        ) : null}
        <Pressable
          style={styles.searchPill}
          onPress={() => (showBack ? router.back() : router.push('/(tabs)'))}
          accessibilityRole="search"
          accessibilityLabel={`${searchLabel}, ${l.areaLabel(areaKey)}`}
        >
          <View style={styles.pillText}>
            <Text variant="label" face="display" weight={700} numberOfLines={1}>
              {searchLabel}
            </Text>
            <Text variant="caption" weight={500} color="muted" numberOfLines={1}>
              {l.areaLabel(areaKey)}
            </Text>
          </View>
          <PressableScale onPress={() => sheetRef.current?.snapToIndex(1)} accessibilityLabel={l.t('home.filters')} scaleTo={0.9} style={styles.pillFilter}>
            <Icon icon={SlidersHorizontal} size={17} color="white" strokeWidth={2.4} />
          </PressableScale>
        </Pressable>
      </View>

      <BottomSheet ref={sheetRef} index={0} snapPoints={['46%', '88%']} topInset={insets.top + 72}>
        <BottomSheetFlatList
          data={list}
          keyExtractor={(p: NearbyPro) => p.id}
          contentContainerStyle={[styles.listContent, { paddingBottom: showBack ? space.huge : TAB_BAR_SPACE }]}
          ItemSeparatorComponent={Separator}
          ListHeaderComponent={
            <View style={styles.sheetHeader}>
              <View style={styles.headerText}>
                <Text variant="h1" accessibilityRole="header">
                  {title}
                </Text>
                <Text variant="small" color="muted">
                  {isFetching ? l.t('common.loading') : `${subtitle} · ${l.t('results.resultsCount', { count: pros.length })}`}
                </Text>
              </View>
              <HList gap={space.sm} contentStyle={styles.chips}>
                <FilterChip label={l.t('results.filterAvailable')} dot="online" selected={toggles.available} onPress={() => toggle('available')} />
                <FilterChip label={l.t('results.filterTopRated')} selected={toggles.topRated} onPress={() => toggle('topRated')} />
                <FilterChip label={l.t('results.filterVerified')} selected={toggles.verified} onPress={() => toggle('verified')} />
                <FilterChip label={l.t('results.filterPrice')} selected={toggles.price} onPress={() => toggle('price')} />
              </HList>
            </View>
          }
          ListEmptyComponent={
            isFetching ? undefined : (
              <EmptyState
                icon={SearchX}
                title={l.t('results.emptyTitle')}
                body={l.t('results.emptyBody')}
                actionLabel={l.t('results.resetFilters')}
                onAction={() => setToggles({ available: false, topRated: false, verified: false, price: false })}
              />
            )
          }
          renderItem={({ item }: { item: NearbyPro }) => (
            <View style={styles.itemWrap}>
              <ProListItem
                pro={item}
                selected={item.id === selectedId}
                onPress={() => router.push({ pathname: '/pro/[id]', params: { id: item.id } })}
              />
            </View>
          )}
        />
      </BottomSheet>
    </View>
  );
}

function Separator() {
  return <View style={styles.sep} />;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.fill },
  topBar: {
    position: 'absolute',
    start: screenPadding - 4,
    end: screenPadding - 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm + 2,
  },
  searchPill: {
    flex: 1,
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingStart: space.lg + 2,
    paddingEnd: 6,
    backgroundColor: colors.card,
    borderRadius: radii.pill,
    ...shadows.md,
  },
  pillText: { flex: 1, minWidth: 0 },
  pillFilter: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  sheetHeader: { paddingTop: space.xs, paddingBottom: space.lg, gap: space.lg },
  headerText: { paddingHorizontal: screenPadding, gap: 2 },
  chips: { paddingVertical: 2 },
  listContent: {},
  itemWrap: { paddingHorizontal: 16 },
  sep: { height: space.md },
});
