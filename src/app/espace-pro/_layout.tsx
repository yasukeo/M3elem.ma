import * as Haptics from 'expo-haptics';
import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/tabs';
import { Inbox, MessageSquare, User, Wallet, type LucideIcon } from 'lucide-react-native';
import { useCallback } from 'react';
import { ActivityIndicator, StyleSheet, View, type ColorValue } from 'react-native';

import { FloatingTabBar } from '@/components/FloatingTabBar';
import { showToast } from '@/components/ui';
import { useMyPro, useProBookingsRealtime, useUnreadCount } from '@/data/queries';
import { useL10n } from '@/i18n/useL10n';
import { useAuth } from '@/stores/auth';
import { colors } from '@/theme';

function tabIcon(icon: LucideIcon) {
  return function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    const Glyph = icon;
    return <Glyph size={22} color={String(color)} strokeWidth={focused ? 2.4 : 2} />;
  };
}

/** Pro mode: only for signed-in accounts that own a listing. Night theme throughout. */
export default function ProLayout() {
  const { t } = useL10n();
  const authStatus = useAuth((s) => s.status);
  const { data: myPro, isLoading } = useMyPro();
  const unread = useUnreadCount(true);

  const onNewRequest = useCallback(() => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    showToast(t('proMode.newRequest'));
  }, [t]);
  useProBookingsRealtime(myPro?.id, onNewRequest);

  if (authStatus !== 'signedIn') return <Redirect href="/(tabs)" />;
  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.white} />
      </View>
    );
  }
  if (!myPro) return <Redirect href="/become-pro" />;

  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} tone="night" />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.night },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('proMode.tabRequests'), tabBarIcon: tabIcon(Inbox) }} />
      <Tabs.Screen name="messages" options={{ title: t('proMode.tabMessages'), tabBarIcon: tabIcon(MessageSquare), tabBarBadge: unread || undefined }} />
      <Tabs.Screen name="earnings" options={{ title: t('proMode.tabEarnings'), tabBarIcon: tabIcon(Wallet) }} />
      <Tabs.Screen name="account" options={{ title: t('proMode.tabAccount'), tabBarIcon: tabIcon(User) }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.night },
});
