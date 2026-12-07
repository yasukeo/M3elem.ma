import { Tabs } from 'expo-router/tabs';
import { CalendarDays, House, Map, MessageSquare, User, type LucideIcon } from 'lucide-react-native';
import type { ColorValue } from 'react-native';

import { FloatingTabBar } from '@/components/FloatingTabBar';
import { useUnreadCount } from '@/data/queries';
import { useL10n } from '@/i18n/useL10n';
import { colors } from '@/theme';

function tabIcon(icon: LucideIcon) {
  return function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    const Glyph = icon;
    return <Glyph size={22} color={String(color)} strokeWidth={focused ? 2.4 : 2} />;
  };
}

export default function TabsLayout() {
  const { t } = useL10n();
  const unread = useUnreadCount(false);

  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} tone="ink" />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('tabs.home'), tabBarIcon: tabIcon(House) }} />
      <Tabs.Screen name="map" options={{ title: t('tabs.map'), tabBarIcon: tabIcon(Map) }} />
      <Tabs.Screen name="bookings" options={{ title: t('tabs.bookings'), tabBarIcon: tabIcon(CalendarDays) }} />
      <Tabs.Screen name="messages" options={{ title: t('tabs.messages'), tabBarIcon: tabIcon(MessageSquare), tabBarBadge: unread || undefined }} />
      <Tabs.Screen name="profile" options={{ title: t('tabs.profile'), tabBarIcon: tabIcon(User) }} />
    </Tabs>
  );
}
