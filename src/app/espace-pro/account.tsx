import { router } from 'expo-router';
import { BadgeCheck, ChevronRight, Eye, LogOut, Repeat, ShieldAlert, Star, Trash2, type LucideIcon } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ArchFrame } from '@/components/brand/ArchFrame';
import { TAB_BAR_SPACE } from '@/components/FloatingTabBar';
import { Button, Icon, PressableScale, Tag, Text } from '@/components/ui';
import { useMyPro } from '@/data/queries';
import { useDeleteAccount } from '@/features/profile/useDeleteAccount';
import { useL10n } from '@/i18n/useL10n';
import { initials } from '@/lib/format';
import { formatPhone } from '@/lib/phone';
import { signOut, useAuth } from '@/stores/auth';
import { saveSettings } from '@/stores/settings';
import { colors, radii, space } from '@/theme';

function Row({ icon, label, onPress, danger }: { icon: LucideIcon; label: string; onPress: () => void; danger?: boolean }) {
  return (
    <PressableScale onPress={onPress} scaleTo={0.99} style={styles.row} accessibilityLabel={label}>
      <View style={[styles.rowIcon, danger && styles.rowIconDanger]}>
        <Icon icon={icon} size={20} color={danger ? 'danger' : 'white'} />
      </View>
      <Text variant="bodyStrong" weight={600} color={danger ? 'dangerSoft' : 'white'} style={styles.flex} numberOfLines={1}>
        {label}
      </Text>
      {danger ? null : <Icon icon={ChevronRight} size={20} color="nightMuted" directional />}
    </PressableScale>
  );
}

export default function ProAccount() {
  const l = useL10n();
  const { data: myPro } = useMyPro();
  const phone = useAuth((s) => s.phone);
  const deletion = useDeleteAccount();
  if (!myPro) return null;

  const toClient = async () => {
    await saveSettings({ mode: 'client' });
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="title" color="white" accessibilityRole="header">
          {l.t('proMode.accountTitle')}
        </Text>

        <Animated.View entering={FadeInDown.duration(600)} style={styles.listing}>
          <ArchFrame width={72} height={88} seed={myPro.id} initials={initials(myPro.firstName, myPro.lastName)} bottomRadius={18} fontSize={22} />
          <View style={styles.flex}>
            <Text variant="h2" color="white" numberOfLines={1}>
              {myPro.firstName} {myPro.lastName}
            </Text>
            <Text variant="small" color="nightMuted" numberOfLines={1}>
              {l.categoryName(myPro.categorySlug)} · {l.areaLabel(myPro.areaKey)}
            </Text>
            <View style={styles.tags}>
              {myPro.verified ? (
                <Tag label={l.t('proMode.verified')} tone="primary" icon={BadgeCheck} size="sm" />
              ) : (
                <PressableScale onPress={() => router.push('/verify-identity')} accessibilityLabel={l.t('verify.bannerCta')}>
                  <Tag label={l.t('verify.bannerCta')} tone="accent" icon={ShieldAlert} size="sm" />
                </PressableScale>
              )}
              {myPro.reviewsCount ? <Tag label={l.rating(myPro.rating)} tone="accent" icon={Star} size="sm" /> : null}
            </View>
          </View>
        </Animated.View>
        {phone ? (
          <Text variant="label" color="nightMuted" weight={500}>
            {l.t('auth.signedInAs', { phone: formatPhone(phone) })}
          </Text>
        ) : null}

        <Animated.View entering={FadeInDown.delay(90).duration(600)} style={styles.group}>
          <Row icon={Eye} label={l.t('proMode.viewListing')} onPress={() => router.push({ pathname: '/pro/[id]', params: { id: myPro.id } })} />
          <View style={styles.divider} />
          <Row icon={Repeat} label={l.t('proMode.toClient')} onPress={() => void toClient()} />
          <View style={styles.divider} />
          <Row
            icon={LogOut}
            label={l.t('auth.signOut')}
            danger
            onPress={async () => {
              await saveSettings({ mode: 'client' });
              await signOut();
              router.replace('/(tabs)');
            }}
          />
        </Animated.View>

        <Button label={l.t('account.delete')} variant="danger" size="md" iconStart={Trash2} loading={deletion.busy} onPress={deletion.ask} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.night },
  flex: { flex: 1, gap: 2 },
  content: { paddingHorizontal: 18, paddingTop: space.lg, paddingBottom: TAB_BAR_SPACE, gap: space.xl },
  listing: { flexDirection: 'row', alignItems: 'center', gap: space.lg, padding: space.lg, backgroundColor: colors.nightCard, borderRadius: radii.cardLg },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.xs },
  group: { backgroundColor: colors.nightCard, borderRadius: radii.card, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, minHeight: 66 },
  rowIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.nightRaised, alignItems: 'center', justifyContent: 'center' },
  rowIconDanger: { backgroundColor: colors.dangerSoft },
  divider: { height: StyleSheet.hairlineWidth * 2, backgroundColor: colors.nightRaised, marginStart: 70 },
});
