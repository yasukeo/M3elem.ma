import { Tabs } from 'expo-router/tabs';
import { CalendarDays, House, Map, MessageSquare, User, type LucideIcon } from 'lucide-react-native';
import { Platform, StyleSheet, type ColorValue } from 'react-native';

import { useIsRTL } from '@/i18n/direction';
import { useL10n } from '@/i18n/useL10n';
import { colors, fontFamily } from '@/theme';

function tabIcon(icon: LucideIcon) {
  return function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    const Glyph = icon;
    return <Glyph size={24} color={String(color)} strokeWidth={focused ? 2.3 : 1.9} />;
  };
}

export default function TabsLayout() {
  const { t } = useL10n();
  const isRTL = useIsRTL();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: styles.bar,
        tabBarItemStyle: styles.item,
        tabBarLabelStyle: [styles.label, { fontFamily: fontFamily(isRTL ? 'arabic' : 'latin', 600) }],
        sceneStyle: { backgroundColor: colors.background },
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('tabs.home'), tabBarIcon: tabIcon(House) }} />
      <Tabs.Screen name="map" options={{ title: t('tabs.map'), tabBarIcon: tabIcon(Map) }} />
      <Tabs.Screen name="bookings" options={{ title: t('tabs.bookings'), tabBarIcon: tabIcon(CalendarDays) }} />
      <Tabs.Screen name="messages" options={{ title: t('tabs.messages'), tabBarIcon: tabIcon(MessageSquare) }} />
      <Tabs.Screen name="profile" options={{ title: t('tabs.profile'), tabBarIcon: tabIcon(User) }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.card,
    borderTopColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth * 2,
    // Height is left to the navigator so it adds the home-indicator inset itself.
    paddingTop: 6,
    minHeight: Platform.OS === 'android' ? 64 : undefined,
    elevation: 0,
  },
  item: { paddingVertical: 2 },
  label: { fontSize: 12, marginTop: 2 },
});
