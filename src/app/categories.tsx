import { router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CategoryTile } from '@/components/CategoryTile';
import { IconButton, showToast, Text } from '@/components/ui';
import { appConfig } from '@/config/app';
import { pros } from '@/data/mock/pros';
import { isLiveBackend, useCategories } from '@/data/queries';
import type { Category } from '@/data/types';
import { useL10n } from '@/i18n/useL10n';
import { colors, screenPadding, space } from '@/theme';

const COLUMNS = 4;
const GAP = space.md;

export default function Categories() {
  const { type } = useLocalSearchParams<{ type?: string }>();
  const l = useL10n();
  const { width } = useWindowDimensions();
  const { data: all = [] } = useCategories();
  const tileWidth = Math.floor((width - screenPadding * 2 - GAP * (COLUMNS - 1)) / COLUMNS);

  const groups = useMemo(() => {
    const ordered = [
      { key: 'service', title: l.t('categories.services'), items: all.filter((c) => c.type === 'service') },
      { key: 'shop', title: l.t('categories.shops'), items: all.filter((c) => c.type === 'shop') },
    ];
    return type === 'shop' ? ordered.reverse() : ordered;
  }, [all, type, l]);

  const open = (c: Category) => {
    if (c.type === 'shop') showToast(l.t('home.shopsSoon', { app: appConfig.name }));
    else router.push({ pathname: '/results', params: { category: c.slug } });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <IconButton icon={ChevronLeft} label={l.t('common.back')} directional size={48} onPress={() => router.back()} />
        <Text variant="h1" accessibilityRole="header" style={styles.flex} numberOfLines={1}>
          {l.t('categories.title')}
        </Text>
      </View>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {groups.map((g) => (
          <View key={g.key} style={styles.group}>
            <Text variant="h2" style={styles.groupTitle}>
              {g.title}
            </Text>
            <View style={styles.grid}>
              {g.items.map((c, i) => {
                const count = pros.filter((p) => p.categorySlug === c.slug).length;
                return (
                  <View key={c.slug} style={{ width: tileWidth }}>
                    <CategoryTile width={tileWidth} index={i} label={l.tr(c.name)} icon={c.icon} onPress={() => open(c)} />
                    {c.type === 'service' && !isLiveBackend ? (
                      <Text variant="caption" color="muted" weight={500} align="center">
                        {l.t('categories.prosCount', { count })}
                      </Text>
                    ) : null}
                  </View>
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: screenPadding - 4, paddingVertical: space.sm },
  scroll: { paddingHorizontal: screenPadding, paddingBottom: space.huge },
  group: { marginTop: space.xl },
  groupTitle: { marginBottom: space.lg },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: GAP, rowGap: space.lg },
});
