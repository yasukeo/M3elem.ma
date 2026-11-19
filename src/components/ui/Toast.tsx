import { Info } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';

import { colors, radii, screenPadding, shadows, space } from '@/theme';

import { Icon } from './Icon';
import { Text } from './Text';

type ToastState = { message: string | null; id: number };
const useToastStore = create<ToastState>()(() => ({ message: null, id: 0 }));

export function showToast(message: string) {
  useToastStore.setState((s) => ({ message, id: s.id + 1 }));
}

/** Mount once in the root layout. */
export function ToastHost() {
  const { message, id } = useToastStore();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => useToastStore.setState({ message: null }), 2800);
    return () => clearTimeout(timer);
  }, [message, id]);

  if (!message) return null;
  return (
    <Animated.View
      key={id}
      entering={FadeInUp.springify().damping(18)}
      exiting={FadeOutUp.duration(180)}
      style={[styles.toast, { top: insets.top + space.sm }]}
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
    >
      <Icon icon={Info} size={18} color="white" />
      <Text variant="smallStrong" color="white" style={styles.text}>
        {message}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    start: screenPadding,
    end: screenPadding,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.ink,
    borderRadius: radii.button,
    paddingHorizontal: space.lg,
    paddingVertical: space.md + 2,
    ...shadows.lg,
  },
  text: { flex: 1 },
});
