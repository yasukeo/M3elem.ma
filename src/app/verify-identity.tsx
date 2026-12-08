import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { BadgeCheck, Camera, ChevronLeft, CreditCard, Lock, Sun, Timer, UserRound, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StarTile, starEntering } from '@/components/brand/StarTile';
import { Button, Icon, IconButton, PressableScale, showToast, Text } from '@/components/ui';
import { appConfig } from '@/config/app';
import { useMyPro, useSubmitVerification } from '@/data/queries';
import { useL10n } from '@/i18n/useL10n';
import { isValidCin, normalizeCin } from '@/lib/cin';
import { serverErrorCode } from '@/lib/errors';
import { colors, fontFamily, radii, space, zellige } from '@/theme';

type Shot = 'front' | 'back' | 'selfie';
const STEPS = ['intro', 'cin', 'front', 'back', 'selfie'] as const;

/**
 * Pro identity check: CIN number, both sides of the card and a selfie holding it.
 * Photos go to a private bucket only the pro and admins can read; an admin then
 * approves (public "Vérifié" badge) or declines with a reason.
 */
export default function VerifyIdentity() {
  const l = useL10n();
  const { data: myPro } = useMyPro();
  const submit = useSubmitVerification();
  const [step, setStep] = useState(0);
  const [cin, setCin] = useState('');
  const [shots, setShots] = useState<Partial<Record<Shot, string>>>({});
  const [sent, setSent] = useState(false);

  const cinValue = normalizeCin(cin);
  const cinValid = isValidCin(cinValue);
  const current = STEPS[step] ?? 'intro';

  const take = async (shot: Shot) => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      showToast(l.t('verify.cameraPermission'));
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      cameraType: shot === 'selfie' ? ImagePicker.CameraType.front : ImagePicker.CameraType.back,
    });
    const uri = result.canceled ? undefined : result.assets[0]?.uri;
    if (uri) {
      void Haptics.selectionAsync();
      setShots((s) => ({ ...s, [shot]: uri }));
    }
  };

  const send = async () => {
    if (!myPro || !shots.front || !shots.back || !shots.selfie) return;
    try {
      await submit.mutateAsync({ proId: myPro.id, input: { cin: cinValue, frontUri: shots.front, backUri: shots.back, selfieUri: shots.selfie } });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setSent(true);
    } catch (e) {
      const code = serverErrorCode(e);
      const known: Record<string, string> = {
        already_pending: l.t('verify.errAlreadyPending'),
        rate_limited: l.t('verify.errRateLimited'),
        invalid_cin: l.t('verify.errInvalidCin'),
      };
      showToast(known[code] ?? l.t('verify.errGeneric'));
    }
  };

  const back = () => (step === 0 || sent ? router.back() : setStep((s) => s - 1));
  const canContinue = current === 'intro' ? true : current === 'cin' ? cinValid : !!shots[current];
  const last = step === STEPS.length - 1;

  if (sent) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar style="light" />
        <View style={[styles.flex, styles.center]}>
          <Animated.View entering={starEntering(0)}>
            <StarTile size={110} color={zellige.mint}>
              <BadgeCheck size={46} color={colors.white} strokeWidth={2.2} />
            </StarTile>
          </Animated.View>
          <Animated.View entering={FadeInDown.delay(250).duration(500)} style={styles.sentText}>
            <Text variant="title" color="white" align="center">
              {l.t('verify.sentTitle')}
            </Text>
            <Text variant="body" color="nightMuted" align="center">
              {l.t('verify.sentBody')}
            </Text>
          </Animated.View>
        </View>
        <View style={styles.footer}>
          <Button label={l.t('verify.done')} size="lg" fullWidth onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <View style={styles.header}>
          <IconButton icon={ChevronLeft} label={l.t('common.back')} directional size={46} variant="nightCard" onPress={back} />
          {step > 0 ? (
            <View style={styles.progress} accessibilityRole="progressbar" accessibilityValue={{ min: 1, max: STEPS.length - 1, now: step }}>
              {STEPS.slice(1).map((s, i) => (
                <View key={s} style={[styles.segment, i < step ? styles.segmentOn : null]} />
              ))}
            </View>
          ) : null}
        </View>

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {current === 'intro' ? (
            <Animated.View entering={FadeIn.duration(400)} style={styles.stack}>
              <Animated.View entering={starEntering(0)}>
                <StarTile size={84} color={zellige.cobalt}>
                  <BadgeCheck size={36} color={colors.white} strokeWidth={2.2} />
                </StarTile>
              </Animated.View>
              <Text variant="title" color="white" accessibilityRole="header">
                {l.t('verify.title')}
              </Text>
              <Text variant="body" color="nightMuted">
                {l.t('verify.intro', { app: appConfig.name })}
              </Text>
              <View style={styles.card}>
                <Text variant="h3" color="white">
                  {l.t('verify.needTitle')}
                </Text>
                <Need icon={CreditCard} label={l.t('verify.needCin')} />
                <Need icon={Sun} label={l.t('verify.needLight')} />
                <Need icon={Timer} label={l.t('verify.needTime')} />
              </View>
              <View style={styles.privacy}>
                <Icon icon={Lock} size={18} color="successBright" />
                <Text variant="small" color="nightMuted" style={styles.flex}>
                  {l.t('verify.privacy')}
                </Text>
              </View>
            </Animated.View>
          ) : null}

          {current === 'cin' ? (
            <Animated.View entering={FadeIn.duration(300)} style={styles.stack}>
              <Text variant="title" color="white" accessibilityRole="header">
                {l.t('verify.cinLabel')}
              </Text>
              <TextInput
                value={cin}
                onChangeText={(v) => setCin(v.slice(0, 12))}
                autoCapitalize="characters"
                autoCorrect={false}
                autoFocus
                placeholder="AB123456"
                placeholderTextColor={colors.nightMuted}
                accessibilityLabel={l.t('verify.cinLabel')}
                style={[styles.cinInput, { fontFamily: fontFamily('latin', 700, 'display') }, cin.length > 0 && !cinValid ? styles.cinInvalid : null]}
              />
              <Text variant="small" color={cin.length > 0 && !cinValid ? 'dangerSoft' : 'nightMuted'} accessibilityLiveRegion="polite">
                {cin.length > 0 && !cinValid ? l.t('verify.cinInvalid') : l.t('verify.cinHint')}
              </Text>
            </Animated.View>
          ) : null}

          {current === 'front' || current === 'back' || current === 'selfie' ? (
            <Animated.View key={current} entering={FadeIn.duration(300)} style={styles.stack}>
              <Text variant="title" color="white" accessibilityRole="header">
                {l.t(`verify.${current}Title`)}
              </Text>
              <Text variant="body" color="nightMuted">
                {l.t(`verify.${current}Hint`)}
              </Text>
              <PressableScale
                onPress={() => void take(current)}
                scaleTo={0.98}
                style={[styles.frame, current === 'selfie' ? styles.frameSelfie : styles.frameCard]}
                accessibilityLabel={shots[current] ? l.t('verify.retake') : l.t('verify.takePhoto')}
              >
                {shots[current] ? (
                  <Image source={{ uri: shots[current] }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
                ) : (
                  <View style={styles.frameEmpty}>
                    <StarTile size={64} color={zellige.cobalt}>
                      <Icon icon={current === 'selfie' ? UserRound : CreditCard} size={28} color="white" />
                    </StarTile>
                  </View>
                )}
              </PressableScale>
              <Button
                label={shots[current] ? l.t('verify.retake') : l.t('verify.takePhoto')}
                variant={shots[current] ? 'night' : 'light'}
                iconStart={Camera}
                onPress={() => void take(current)}
                fullWidth
              />
            </Animated.View>
          ) : null}
        </ScrollView>

        <View style={styles.footer}>
          <Button
            label={current === 'intro' ? l.t('verify.start') : last ? (submit.isPending ? l.t('verify.sending') : l.t('verify.submit')) : l.t('verify.next')}
            size="lg"
            fullWidth
            disabled={!canContinue || !myPro}
            loading={submit.isPending}
            onPress={() => (last ? void send() : setStep((s) => s + 1))}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Need({ icon, label }: { icon: LucideIcon; label: string }) {
  return (
    <View style={styles.need}>
      <View style={styles.needIcon}>
        <Icon icon={icon} size={18} color="white" />
      </View>
      <Text variant="body" color="white" style={styles.flex}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.night },
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xxl, gap: space.xl },
  sentText: { gap: space.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.lg, paddingHorizontal: 16, paddingTop: space.sm },
  progress: { flex: 1, flexDirection: 'row', gap: 6 },
  segment: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.nightRaised },
  segmentOn: { backgroundColor: colors.accent },
  scroll: { paddingHorizontal: 20, paddingTop: space.xl, paddingBottom: space.xl },
  stack: { gap: space.lg },
  card: { backgroundColor: colors.nightCard, borderRadius: radii.card, padding: space.xl, gap: space.md },
  need: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  needIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.nightRaised, alignItems: 'center', justifyContent: 'center' },
  privacy: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start', padding: space.lg, borderRadius: radii.tile, backgroundColor: colors.nightCard },
  cinInput: {
    direction: 'ltr',
    height: 72,
    borderRadius: radii.input,
    borderWidth: 2,
    borderColor: colors.accent,
    backgroundColor: colors.nightRaised,
    paddingHorizontal: space.xl,
    fontSize: 26,
    letterSpacing: 3,
    color: colors.white,
    textAlign: 'left',
  },
  cinInvalid: { borderColor: colors.danger },
  frame: { width: '100%', borderRadius: radii.card, overflow: 'hidden', backgroundColor: colors.nightCard, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.nightRaised },
  // ID-1 card ratio (85.6 × 54 mm) and a portrait frame for the selfie.
  frameCard: { aspectRatio: 1.586 },
  frameSelfie: { aspectRatio: 0.8 },
  frameEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingHorizontal: 20, paddingTop: space.md, paddingBottom: space.md },
});
