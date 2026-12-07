import * as Haptics from 'expo-haptics';
import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/tabs';
import { Inbox, User, Wallet, type LucideIcon } from 'lucide-react-native';
import { useCallback } from 'react';
import { ActivityIndicator, Platform, StyleSheet, View, type ColorValue } from 'react-native';

import { showToast } from '@/components/ui';
import { useMyPro, useProBookingsRealtime } from '@/data/queries';
import { useIsRTL } from '@/i18n/direction';
import { useL10n } from '@/i18n/useL10n';
import { useAuth } from '@/stores/auth';
import { colors, fontFamily } from '@/theme';

function tabIcon(icon: LucideIcon) {
  return function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    const Glyph = icon;
    return <Glyph size={24} color={String(color)} strokeWidth={focused ? 2.3 : 1.9} />;
  };
}

/** Pro mode: only for signed-in accounts that own a listing. */
export default function ProLayout() {
  const { t } = useL10n();
  const isRTL = useIsRTL();
  const authStatus = useAuth((s) => s.status);
  const { data: myPro, isLoading } = useMyPro();

  const onNewRequest = useCallback(() => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    showToast(t('proMode.newRequest'));
  }, [t]);
  useProBookingsRealtime(myPro?.id, onNewRequest);

  if (authStatus !== 'signedIn') return <Redirect href="/(tabs)" />;
  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (!myPro) return <Redirect href="/become-pro" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: styles.bar,
        tabBarLabelStyle: [styles.label, { fontFamily: fontFamily(isRTL ? 'arabic' : 'latin', 600) }],
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('proMode.tabRequests'), tabBarIcon: tabIcon(Inbox) }} />
      <Tabs.Screen name="earnings" options={{ title: t('proMode.tabEarnings'), tabBarIcon: tabIcon(Wallet) }} />
      <Tabs.Screen name="account" options={{ title: t('proMode.tabAccount'), tabBarIcon: tabIcon(User) }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  bar: {
    backgroundColor: colors.card,
    borderTopColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth * 2,
    paddingTop: 6,
    minHeight: Platform.OS === 'android' ? 64 : undefined,
    elevation: 0,
  },
  label: { fontSize: 12, marginTop: 2 },
});
