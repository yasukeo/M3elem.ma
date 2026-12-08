import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { LocaleProvider, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ToastHost } from '@/components/ui';
import { useChatRealtime } from '@/data/queries';
import { detectDeviceLanguage, initI18n } from '@/i18n';
import { syncNativeDirection, useIsRTL } from '@/i18n/direction';
import { initAuth, useAuth } from '@/stores/auth';
import { hydrateSettings, useSettings } from '@/stores/settings';
import { colors, fontAssets } from '@/theme';

void SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 60_000 } },
});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const [booted, setBooted] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.all([hydrateSettings(), initAuth()]);
      const language = useSettings.getState().language ?? detectDeviceLanguage();
      initI18n(language);
      const reloading = await syncNativeDirection(language);
      if (!reloading && !cancelled) setBooted(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const ready = booted && (fontsLoaded || !!fontError);

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;
  return <App />;
}

function App() {
  const isRTL = useIsRTL();
  const direction = isRTL ? 'rtl' : 'ltr';

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          {/* Root `direction` = soft RTL in Expo Go; matches native RTL in real builds. */}
          <ChatRealtime />
          <AccountCacheReset />
          <View style={[styles.root, { direction }]}>
            <LocaleProvider direction={direction}>
              <StatusBar style="dark" />
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: colors.background },
                  animation: 'default',
                }}
              >
                <Stack.Screen name="index" options={{ animation: 'none' }} />
                <Stack.Screen name="welcome" options={{ animation: 'fade' }} />
                <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
                <Stack.Screen name="results" />
                <Stack.Screen name="categories" />
                <Stack.Screen name="pro/[id]" />
                <Stack.Screen name="tracking/[id]" options={{ gestureEnabled: false }} />
                <Stack.Screen name="book/[proId]" options={{ gestureEnabled: false }} />
                <Stack.Screen name="auth/phone" options={{ animation: 'slide_from_bottom' }} />
                <Stack.Screen name="auth/otp" />
                <Stack.Screen name="become-pro" options={{ animation: 'slide_from_bottom' }} />
                <Stack.Screen name="espace-pro" options={{ animation: 'fade' }} />
                <Stack.Screen name="job/[id]" />
                <Stack.Screen name="chat/[bookingId]" />
                <Stack.Screen name="admin/verifications" />
                <Stack.Screen name="verify-identity" options={{ animation: 'slide_from_bottom', contentStyle: { backgroundColor: colors.night } }} />
              </Stack>
            </LocaleProvider>
            <ToastHost />
          </View>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/** Drops every cached query when the signed-in account changes, so nothing of the previous user lingers. */
function AccountCacheReset() {
  const qc = useQueryClient();
  const userId = useAuth((s) => s.userId);
  const previous = useRef(userId);
  useEffect(() => {
    if (previous.current !== userId) qc.clear();
    previous.current = userId;
  }, [userId, qc]);
  return null;
}

/** Keeps every chat thread and the inbox live while the app is open. */
function ChatRealtime() {
  useChatRealtime();
  return null;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
});
