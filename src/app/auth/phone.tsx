import { router, useLocalSearchParams } from 'expo-router';
import { ArrowRight, ChevronLeft, Smartphone } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StarTile, starEntering } from '@/components/brand/StarTile';
import { Button, Icon, IconButton, Text } from '@/components/ui';
import { useL10n } from '@/i18n/useL10n';
import { formatLocalInput, toE164 } from '@/lib/phone';
import { sendOtp } from '@/stores/auth';
import { colors, fontFamily, radii, screenPadding, space } from '@/theme';

export default function PhoneSignIn() {
  const { next } = useLocalSearchParams<{ next?: string }>();
  const l = useL10n();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const e164 = toE164(value);

  const submit = async () => {
    if (!e164) {
      setError(l.t('auth.phoneInvalid'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await sendOtp(e164);
      router.push({ pathname: '/auth/otp', params: { phone: e164, ...(next ? { next } : {}) } });
    } catch {
      setError(l.t('auth.genericError'));
    } finally {
      setBusy(false);
    }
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
              <Icon icon={Smartphone} size={28} color="white" />
            </StarTile>
          </Animated.View>
          <Text variant="title" accessibilityRole="header">
            {l.t('auth.phoneTitle')}
          </Text>
          <Text variant="body" color="muted">
            {l.t('auth.phoneSubtitle')}
          </Text>

          <Text variant="label" color="muted" style={styles.label}>
            {l.t('auth.phoneLabel')}
          </Text>
          {/* The number itself is always typed left-to-right, even in Arabic. */}
          <View style={[styles.field, error ? styles.fieldError : null]}>
            <View style={styles.prefix}>
              <Text variant="bodyStrong" weight={700} ltr>
                +212
              </Text>
            </View>
            <TextInput
              value={value}
              onChangeText={(t) => {
                setValue(formatLocalInput(t));
                if (error) setError(null);
              }}
              placeholder={l.t('auth.phonePlaceholder')}
              placeholderTextColor={colors.subtle}
              keyboardType="phone-pad"
              textContentType="telephoneNumber"
              autoComplete="tel"
              autoFocus
              maxLength={13}
              returnKeyType="done"
              onSubmitEditing={() => void submit()}
              accessibilityLabel={l.t('auth.phoneLabel')}
              style={[styles.input, { fontFamily: fontFamily('latin', 600), textAlign: 'left', writingDirection: 'ltr' }]}
            />
          </View>
          {error ? (
            <Text variant="label" color="danger" accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null}
        </View>

        <View style={styles.footer}>
          <Button label={l.t('auth.sendCode')} iconEnd={ArrowRight} variant="dark" onPress={() => void submit()} loading={busy} disabled={!e164} fullWidth />
          <Text variant="caption" color="muted" weight={500} align="center">
            {l.t('auth.terms')}
          </Text>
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
  label: { marginTop: space.xl },
  field: {
    direction: 'ltr',
    flexDirection: 'row',
    alignItems: 'center',
    height: 60,
    borderRadius: radii.input,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.card,
    overflow: 'hidden',
  },
  fieldError: { borderColor: colors.danger },
  prefix: { height: '100%', justifyContent: 'center', paddingStart: space.xl, paddingEnd: space.md, backgroundColor: colors.primarySoft },
  input: { flex: 1, height: '100%', paddingHorizontal: space.lg, fontSize: 18, letterSpacing: 1, color: colors.ink },
  footer: { marginTop: 'auto', paddingHorizontal: screenPadding, paddingBottom: space.md, gap: space.md },
});
