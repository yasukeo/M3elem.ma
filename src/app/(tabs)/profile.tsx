import { router } from 'expo-router';
import { Briefcase, ChevronRight, CircleHelp, LogOut, MapPin, Pencil, RotateCcw, ShieldCheck, Trash2, User, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StarTile } from '@/components/brand/StarTile';
import { TAB_BAR_SPACE } from '@/components/FloatingTabBar';
import { LanguageOption } from '@/components/LanguageOption';
import { Button, Card, Divider, Icon, IconButton, PressableScale, showToast, Text } from '@/components/ui';
import { appConfig } from '@/config/app';
import { changeLanguage, isExpoGo, useLanguage } from '@/i18n/direction';
import { LANGUAGES, isRTLLanguage, type Language } from '@/i18n/languages';
import { isLiveBackend, useIsAdmin, useMyPro, useMyProfile } from '@/data/queries';
import { NameSheet } from '@/features/profile/NameSheet';
import { useDeleteAccount } from '@/features/profile/useDeleteAccount';
import { useL10n } from '@/i18n/useL10n';
import { formatPhone } from '@/lib/phone';
import { signOut, useAuth } from '@/stores/auth';
import { useUserLocation } from '@/stores/location';
import { saveSettings } from '@/stores/settings';
import { colors, radii, screenPadding, space } from '@/theme';
import { PRO_HOME } from '@/lib/routes';

function Row({ icon, label, value, onPress }: { icon: LucideIcon; label: string; value?: string; onPress: () => void }) {
  return (
    <PressableScale onPress={onPress} scaleTo={0.99} style={styles.row} accessibilityLabel={value ? `${label}, ${value}` : label}>
      <View style={styles.rowIcon}>
        <Icon icon={icon} size={20} color="primary" />
      </View>
      <Text variant="bodyStrong" weight={600} style={styles.flex} numberOfLines={1}>
        {label}
      </Text>
      {value ? (
        <Text variant="small" color="muted" numberOfLines={1}>
          {value}
        </Text>
      ) : null}
      <Icon icon={ChevronRight} size={20} color="muted" directional />
    </PressableScale>
  );
}

export default function Profile() {
  const l = useL10n();
  const current = useLanguage();
  const areaKey = useUserLocation((s) => s.areaKey);
  const auth = useAuth();
  const { data: myPro } = useMyPro();
  const isAdmin = useIsAdmin();
  const { data: me } = useMyProfile();
  const fullName = [me?.firstName, me?.lastName].filter(Boolean).join(' ');
  const [editing, setEditing] = useState(false);
  const deletion = useDeleteAccount();

  const toPro = async () => {
    await saveSettings({ mode: 'pro' });
    router.replace(PRO_HOME);
  };

  const pick = async (lang: Language) => {
    if (lang === current) return;
    if (!isExpoGo && isRTLLanguage(lang) !== isRTLLanguage(current)) showToast(l.t('profile.restartNote'));
    await changeLanguage(lang);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text variant="title" accessibilityRole="header">
          {l.t('profile.title')}
        </Text>

        <Card style={styles.guest}>
          <StarTile size={60} color={colors.primary}>
            <Icon icon={User} size={26} color="white" />
          </StarTile>
          <View style={styles.flex}>
            {auth.status === 'signedIn' ? (
              <>
                <Text variant="h3" weight={800} numberOfLines={1}>
                  {fullName || l.t('profile.addName')}
                </Text>
                {auth.phone ? (
                  <Text variant="small" color="muted" ltr>
                    {formatPhone(auth.phone)}
                  </Text>
                ) : null}
              </>
            ) : (
              <>
                <Text variant="h3" weight={800}>
                  {l.t('profile.guest')}
                </Text>
                <Text variant="small" color="muted">
                  {l.t('profile.guestSub')}
                </Text>
              </>
            )}
          </View>
          {auth.status === 'signedIn' ? (
            <IconButton icon={Pencil} label={l.t('profile.editName')} variant="soft" size={42} onPress={() => setEditing(true)} />
          ) : null}
        </Card>
        {auth.status === 'signedIn' ? (
          <Button label={l.t('auth.signOut')} variant="outline" size="md" iconStart={LogOut} onPress={() => void signOut()} />
        ) : (
          <Button label={l.t('profile.signIn')} variant="dark" size="md" onPress={() => router.push('/auth/phone')} />
        )}

        <View>
          <Text variant="h2" style={styles.sectionLabel}>
            {l.t('profile.language')}
          </Text>
          <View style={styles.grid} accessibilityRole="radiogroup">
            {[LANGUAGES.slice(0, 2), LANGUAGES.slice(2, 4)].map((row, i) => (
              <View key={i} style={styles.gridRow}>
                {row.map((lang) => (
                  <LanguageOption key={lang} lang={lang} selected={current === lang} onPress={() => void pick(lang)} />
                ))}
              </View>
            ))}
          </View>
        </View>

        <Card>
          <Row icon={MapPin} label={l.t('profile.location')} value={l.areaLabel(areaKey)} onPress={() => showToast(l.t('common.comingSoon'))} />
          <Divider inset={68} />
          {myPro ? (
            <Row icon={Briefcase} label={l.t('proMode.toPro')} value={l.t('proMode.espacePro')} onPress={() => void toPro()} />
          ) : (
            <Row
              icon={Briefcase}
              label={l.t('profile.becomePro', { app: appConfig.name })}
              onPress={() => (isLiveBackend ? router.push('/become-pro') : showToast(l.t('common.comingSoon')))}
            />
          )}
          <Divider inset={68} />
          {isAdmin ? (
            <>
              <Row icon={ShieldCheck} label={l.t('admin.title')} onPress={() => router.push('/admin/verifications')} />
              <Divider inset={68} />
            </>
          ) : null}
          <Row icon={CircleHelp} label={l.t('profile.help')} onPress={() => void Linking.openURL(`tel:${appConfig.support.phone}`)} />
          <Divider inset={68} />
          <Row
            icon={RotateCcw}
            label={l.t('profile.replayOnboarding')}
            onPress={async () => {
              await saveSettings({ hasOnboarded: false });
              router.replace('/welcome');
            }}
          />
        </Card>

        {auth.status === 'signedIn' ? (
          <Button label={l.t('account.delete')} variant="danger" size="md" iconStart={Trash2} loading={deletion.busy} onPress={deletion.ask} />
        ) : null}

        <NameSheet visible={editing} initial={me ?? { firstName: '', lastName: '' }} onClose={() => setEditing(false)} />

        <Text variant="caption" color="muted" align="center" weight={500}>
          {appConfig.name} · {l.t('profile.version', { version: appConfig.version })}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  scroll: { paddingHorizontal: screenPadding, paddingTop: space.lg, paddingBottom: TAB_BAR_SPACE, gap: space.xl },
  guest: { flexDirection: 'row', alignItems: 'center', gap: space.lg, padding: space.lg },
  sectionLabel: { marginBottom: space.md },
  grid: { gap: space.md },
  gridRow: { flexDirection: 'row', gap: space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, minHeight: 64 },
  rowIcon: { width: 42, height: 42, borderRadius: radii.pill, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
});
