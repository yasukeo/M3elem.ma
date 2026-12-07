import * as Haptics from 'expo-haptics';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';

import { Text } from '@/components/ui';
import { colors, shadows, space } from '@/theme';

export const TAB_BAR_SPACE = 112;

/**
 * Floating dark dock. The active tab grows into a cobalt pill with its label; the others
 * are icon-only. Screens leave TAB_BAR_SPACE at the bottom so content scrolls clear of it.
 */
export function FloatingTabBar({ state, descriptors, emitter, navigateToTab, insets, tone = 'ink' }: BottomTabBarProps & { tone?: 'ink' | 'night' }) {
  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrap, { bottom: Math.max(insets.bottom - 6, 14) }]}
    >
      <View style={[styles.dock, { backgroundColor: tone === 'night' ? colors.nightCard : colors.ink }, tone === 'ink' ? shadows.dock : null]} accessibilityRole="tablist">
        {state.routes.map((route, index) => {
          const focused = index === state.index;
          const options = descriptors[route.key]?.options;
          const label = typeof options?.title === 'string' ? options.title : route.name;
          const badge = options?.tabBarBadge;
          const onPress = () => {
            void Haptics.selectionAsync();
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) navigateToTab(route.key);
          };
          const color = focused ? colors.white : colors.nightMuted;
          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={badge ? `${label}, ${String(badge)}` : label}
              hitSlop={4}
              style={styles.slot}
            >
              <Animated.View layout={LinearTransition.springify().damping(16).stiffness(180)} style={[styles.item, focused && styles.itemOn]}>
                <View>
                  {options?.tabBarIcon?.({ focused, color, size: 22 })}
                  {badge ? (
                    <View style={[styles.badge, { borderColor: focused ? colors.primary : tone === 'night' ? colors.nightCard : colors.ink }]}>
                      <Text variant="caption" weight={800} color="onAccent" ltr style={styles.badgeText}>
                        {typeof badge === 'number' && badge > 9 ? '9+' : String(badge)}
                      </Text>
                    </View>
                  ) : null}
                </View>
                {focused ? (
                  <Animated.View entering={FadeIn.duration(220)}>
                    <Text variant="smallStrong" weight={700} color="white" numberOfLines={1}>
                      {label}
                    </Text>
                  </Animated.View>
                ) : null}
              </Animated.View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', start: 16, end: 16 },
  dock: {
    height: 68,
    borderRadius: 34,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
  },
  slot: { minWidth: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  item: { height: 48, minWidth: 48, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm },
  itemOn: { backgroundColor: colors.primary, paddingHorizontal: 18 },
  badge: {
    position: 'absolute',
    top: -7,
    end: -10,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    paddingHorizontal: 4,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 10, lineHeight: 13 },
});
