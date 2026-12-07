import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft, MessageSquareText } from 'lucide-react-native';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StarTile, starEntering } from '@/components/brand/StarTile';
import { Button, Icon, IconButton, Text } from '@/components/ui';
import { useL10n } from '@/i18n/useL10n';
import { formatPhone } from '@/lib/phone';
import { DEMO_CODE, isDemoAuth, sendOtp, verifyOtp } from '@/stores/auth';
import { saveSettings } from '@/stores/settings';
import { colors, fontFamily, radii, screenPadding, space } from '@/theme';

const LENGTH = 6;
const RESEND_SECONDS = 30;

export default function OtpScreen() {
  const { phone = '', next } = useLocalSearchParams<{ phone: string; next?: string }>();
  const l = useL10n();
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(RESEND_SECONDS);
  const shake = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);

  const verify = async (value: string) => {
    setBusy(true);
    setError(null);
    const ok = await verifyOtp(phone, value).catch(() => false);
    setBusy(false);
    if (!ok) {
      setError(l.t('auth.otpInvalid'));
      setCode('');
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      shake.set(
        withSequence(
        withTiming(-10, { duration: 50 }),
        withTiming(10, { duration: 50 }),
        withTiming(-6, { duration: 50 }),
          withTiming(0, { duration: 50 }),
        ),
      );
      return;
    }
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await saveSettings({ hasOnboarded: true });
    // Coming from a booking: drop the two auth screens and return to it, state intact.
    if (next === 'back') router.dismiss(2);
    else router.replace('/(tabs)');
  };

  const onChange = (t: string) => {
    const digits = t.replace(/\D/g, '').slice(0, LENGTH);
    setCode(digits);
    if (error) setError(null);
    if (digits.length === LENGTH) void verify(digits);
  };

  const resend = async () => {
    setLeft(RESEND_SECONDS);
    await sendOtp(phone).catch(() => setError(l.t('auth.genericError')));
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <IconButton icon={ChevronLeft} label={l.t('common.back')} directional size={48} onPress={() => router.back()} />
        </View>
        <View style={styles.body}>
          <Animated.View entering={starEntering(0)} style={styles.badge}>
            <StarTile size={68} color={colors.primary}>
              <Icon icon={MessageSquareText} size={28} color="white" />
            </StarTile>
          </Animated.View>
          <Text variant="title" accessibilityRole="header">
            {l.t('auth.otpTitle')}
          </Text>
          <Text variant="body" color="muted">
            {l.t('auth.otpSubtitle', { phone: formatPhone(phone) })}
          </Text>

          <Animated.View style={shakeStyle}>
            <Pressable style={styles.cells} onPress={() => inputRef.current?.focus()} accessibilityLabel={l.t('auth.otpTitle')}>
              {Array.from({ length: LENGTH }, (_, i) => {
                const filled = i < code.length;
                const active = i === code.length && !busy;
                return (
                  <View key={i} style={[styles.cell, filled && styles.cellFilled, active && styles.cellActive, error ? styles.cellError : null]}>
                    <Text variant="h1" ltr>
                      {code[i] ?? ''}
                    </Text>
                  </View>
                );
              })}
            </Pressable>
          </Animated.View>
          {/* One real input behind the boxes: paste + SMS autofill work. */}
          <TextInput
            ref={inputRef}
            value={code}
            onChangeText={onChange}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="sms-otp"
            autoFocus
            maxLength={LENGTH}
            style={styles.hidden}
            accessibilityLabel={l.t('auth.otpTitle')}
          />

          {error ? (
            <Text variant="label" color="danger" accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null}
          {isDemoAuth ? (
            <View style={styles.demo}>
              <Text variant="label" color="primary">
                {l.t('auth.demoHint', { code: DEMO_CODE })}
              </Text>
            </View>
          ) : null}

          <View style={styles.links}>
            {left > 0 ? (
              <Text variant="smallStrong" color="muted">
                {l.t('auth.resendIn', { seconds: left })}
              </Text>
            ) : (
              <Text variant="smallStrong" weight={700} color="primary" onPress={() => void resend()} accessibilityRole="button" suppressHighlighting>
                {l.t('auth.resend')}
              </Text>
            )}
            <Text variant="smallStrong" weight={700} color="primary" onPress={() => router.back()} accessibilityRole="button" suppressHighlighting>
              {l.t('auth.changeNumber')}
            </Text>
          </View>
        </View>

        <View style={styles.footer}>
          <Button label={l.t('auth.verify')} variant="dark" onPress={() => void verify(code)} loading={busy} disabled={code.length < LENGTH} fullWidth />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: { paddingHorizontal: screenPadding - 4, paddingVertical: space.sm },
  body: { paddingHorizontal: screenPadding, gap: space.md, paddingTop: space.lg },
  badge: { alignSelf: 'flex-start', marginBottom: space.sm },
  cells: { direction: 'ltr', flexDirection: 'row', justifyContent: 'space-between', gap: space.sm, marginTop: space.xl },
  cell: {
    flex: 1,
    maxWidth: 56,
    height: 64,
    borderRadius: radii.md,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellFilled: { backgroundColor: colors.primaryTint, borderColor: colors.primaryTint },
  cellActive: { borderColor: colors.primary },
  cellError: { borderColor: colors.danger },
  hidden: { position: 'absolute', opacity: 0, width: 1, height: 1, fontFamily: fontFamily('latin', 400) },
  demo: { alignSelf: 'flex-start', backgroundColor: colors.primarySoft, paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radii.pill },
  links: { flexDirection: 'row', justifyContent: 'space-between', marginTop: space.md },
  footer: { marginTop: 'auto', paddingHorizontal: screenPadding, paddingBottom: space.md },
});
