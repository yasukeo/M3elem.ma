import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { ArrowRight } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Logo } from '@/components/brand/Logo';
import { ZelligeMosaic } from '@/components/brand/ZelligeMosaic';
import { Button, SegmentedControl, Text } from '@/components/ui';
import { changeLanguage, useLanguage } from '@/i18n/direction';
import { LANGUAGES, LANGUAGE_META, type Language } from '@/i18n/languages';
import { useL10n } from '@/i18n/useL10n';
import { saveSettings } from '@/stores/settings';
import { colors, radii, space } from '@/theme';

const SHEET_DELAY = 850;

export default function Welcome() {
  const l = useL10n();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const current = useLanguage();
  const [busy, setBusy] = useState(false);

  const pickLanguage = async (lang: Language) => {
    if (lang === current) return;
    await changeLanguage(lang);
  };

  const start = async () => {
    setBusy(true);
    await saveSettings({ hasOnboarded: true, language: current });
    router.replace('/(tabs)');
  };

  const signIn = async () => {
    await saveSettings({ language: current });
    router.push('/auth/phone');
  };

  // The mosaic fills what the sheet leaves visible (a bit more, it slides under).
  const sheetHeight = Math.min(430, height * 0.52) + insets.bottom;

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ZelligeMosaic width={width} height={height - sheetHeight + 60} />

      <Animated.View entering={FadeInDown.delay(200).duration(600)} style={[styles.logo, { top: insets.top + space.md }]}>
        <Logo size={28} />
      </Animated.View>

      <Animated.View
        entering={SlideInDown.delay(SHEET_DELAY).springify().damping(20).stiffness(140)}
        style={[styles.sheet, { minHeight: sheetHeight, paddingBottom: insets.bottom + space.lg }]}
      >
        <Animated.View entering={FadeInDown.delay(SHEET_DELAY + 200).duration(600)}>
          <Text variant="hero" accessibilityRole="header">
            {l.t('welcome.titleLead')}
            <Text variant="hero" color="primary">
              {l.t('welcome.titleAccent')}
            </Text>
          </Text>
          <Text variant="body" color="muted" style={styles.subtitle}>
            {l.t('welcome.subtitle')}
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(SHEET_DELAY + 320).duration(600)} style={styles.languages}>
          <SegmentedControl
            tone="cobalt"
            value={current}
            onChange={(v) => void pickLanguage(v)}
            segments={LANGUAGES.map((lang) => ({ value: lang, label: lang === 'ar' ? LANGUAGE_META.ar.native : LANGUAGE_META[lang].code }))}
          />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(SHEET_DELAY + 440).duration(600)} style={styles.footer}>
          <Button label={l.t('welcome.start')} variant="dark" iconEnd={ArrowRight} iconEndCircle onPress={() => void start()} loading={busy} fullWidth />
          <Text variant="smallStrong" color="muted" align="center" onPress={() => void signIn()} accessibilityRole="link" suppressHighlighting>
            {l.t('welcome.haveAccount')}{' '}
            <Text variant="smallStrong" weight={700} color="primary">
              {l.t('welcome.signIn')}
            </Text>
          </Text>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.primary },
  logo: { position: 'absolute', start: 22 },
  sheet: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
    backgroundColor: colors.card,
    borderTopLeftRadius: radii.sheet + 4,
    borderTopRightRadius: radii.sheet + 4,
    paddingHorizontal: space.xxl,
    paddingTop: space.xxxl - 2,
    gap: space.xl,
  },
  subtitle: { marginTop: space.md },
  languages: {},
  footer: { marginTop: 'auto', gap: space.lg },
});
