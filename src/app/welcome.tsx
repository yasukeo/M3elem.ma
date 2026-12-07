import { router } from 'expo-router';
import { ArrowRight, Droplet, TriangleRight, Wrench, Star, type LucideIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { KhatamOutline, StarPattern } from '@/components/brand/StarPattern';
import { Logo } from '@/components/brand/Logo';
import { LanguageOption } from '@/components/LanguageOption';
import { Button, Icon, Text } from '@/components/ui';
import { LANGUAGES, type Language } from '@/i18n/languages';
import { changeLanguage, useLanguage } from '@/i18n/direction';
import { useL10n } from '@/i18n/useL10n';
import { saveSettings } from '@/stores/settings';
import { colors, radii, screenPadding, shadows, space, tints, type ColorToken } from '@/theme';

/** Floating example "pro" chip on the hero; bobs gently. */
function HeroChip({
  icon: Glyph,
  iconColor,
  tint,
  title,
  subtitle,
  subColor = 'muted',
  star,
  delay,
  style,
}: {
  icon: LucideIcon;
  iconColor: string;
  tint: string;
  title: string;
  subtitle: string;
  subColor?: ColorToken;
  star?: boolean;
  delay: number;
  style: object;
}) {
  const y = useSharedValue(0);
  useEffect(() => {
    y.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(-5, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
      ),
    );
  }, [delay, y]);
  const bob = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));

  return (
    <Animated.View entering={FadeInDown.delay(150 + delay / 2).springify().damping(16)} style={[styles.chip, style]}>
      <Animated.View style={[styles.chipInner, bob]}>
        <View style={[styles.chipIcon, { backgroundColor: tint }]}>
          <Glyph size={22} color={iconColor} strokeWidth={2} />
        </View>
        <View style={styles.chipText}>
          <Text variant="h3" weight={700} numberOfLines={1}>
            {title}
          </Text>
          <View style={styles.chipSubRow}>
            {star ? <Icon icon={Star} size={14} color="accent" fill="accent" strokeWidth={1.5} /> : null}
            <Text variant="small" weight={600} color={subColor} numberOfLines={1}>
              {subtitle}
            </Text>
          </View>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

export default function Welcome() {
  const l = useL10n();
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

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} bounces={false}>
        {/* Hero */}
        <View style={styles.hero}>
          <StarPattern />
          <KhatamOutline size={260} opacity={0.16} strokeWidth={16} style={styles.heroKhatam} />
          <View style={styles.heroLogo}>
            <Logo size={30} />
          </View>
          <HeroChip
            icon={Droplet}
            iconColor={colors.primary}
            tint={colors.primarySoft}
            title={l.categoryName('plombier')}
            subtitle={l.t('welcome.chipPlumberSub')}
            subColor="success"
            delay={0}
            style={styles.chip1}
          />
          <HeroChip
            icon={Wrench}
            iconColor={tints[0].fg}
            tint={tints[0].bg}
            title={l.categoryName('mecanicien')}
            subtitle={l.t('welcome.chipMechanicSub')}
            star
            delay={600}
            style={styles.chip2}
          />
          <HeroChip
            icon={TriangleRight}
            iconColor={tints[1].fg}
            tint={tints[1].bg}
            title={l.categoryName('architecte')}
            subtitle={l.t('welcome.chipArchitectSub')}
            delay={1200}
            style={styles.chip3}
          />
        </View>

        {/* Copy */}
        <View style={styles.body}>
          <Text variant="display" style={styles.title} accessibilityRole="header">
            {l.t('welcome.title')}
          </Text>
          <Text variant="body" color="muted" style={styles.subtitle}>
            {l.t('welcome.subtitle')}
          </Text>

          <Text variant="label" color="muted" style={styles.langLabel}>
            {l.t('welcome.chooseLanguage')}
          </Text>
          <View style={styles.grid} accessibilityRole="radiogroup">
            {[LANGUAGES.slice(0, 2), LANGUAGES.slice(2, 4)].map((row, i) => (
              <View key={i} style={styles.gridRow}>
                {row.map((lang) => (
                  <LanguageOption key={lang} lang={lang} selected={current === lang} onPress={() => void pickLanguage(lang)} />
                ))}
              </View>
            ))}
          </View>
        </View>

        <View style={styles.footer}>
          <Button label={l.t('welcome.start')} variant="dark" iconEnd={ArrowRight} onPress={() => void start()} loading={busy} fullWidth />
          <View style={styles.signInRow}>
            <Text variant="small" color="muted">
              {l.t('welcome.haveAccount')}
            </Text>
            <Text variant="smallStrong" weight={700} color="primary" onPress={() => void signIn()} accessibilityRole="link" suppressHighlighting>
              {l.t('welcome.signIn')}
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1, paddingHorizontal: space.md, paddingTop: space.sm },
  hero: {
    height: 330,
    borderRadius: radii.hero,
    backgroundColor: colors.primary,
    overflow: 'hidden',
  },
  heroKhatam: { position: 'absolute', end: -70, bottom: -80 },
  heroLogo: { position: 'absolute', top: space.xxl, start: space.xxl },
  chip: { position: 'absolute' },
  chip1: { top: 92, start: 22 },
  chip2: { top: 168, end: 20 },
  chip3: { top: 244, start: 40 },
  chipInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.card,
    borderRadius: radii.card,
    paddingVertical: space.md,
    paddingStart: space.md,
    paddingEnd: space.xl,
    ...shadows.lg,
  },
  chipIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  chipText: { gap: 1 },
  chipSubRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  body: { paddingHorizontal: screenPadding - space.md + space.sm, paddingTop: space.xxl + 4 },
  title: { fontSize: 30, lineHeight: 36 },
  subtitle: { marginTop: space.md },
  langLabel: { marginTop: space.xxl, marginBottom: space.md },
  grid: { gap: space.md },
  gridRow: { flexDirection: 'row', gap: space.md },
  footer: { marginTop: 'auto', paddingTop: space.xxl, paddingBottom: space.sm, paddingHorizontal: screenPadding - space.md + space.sm, gap: space.lg },
  signInRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 },
});
