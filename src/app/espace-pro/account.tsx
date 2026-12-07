import { router } from 'expo-router';
import { BadgeCheck, ChevronRight, Eye, LogOut, Repeat, ShieldAlert, Star, type LucideIcon } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar, Card, Divider, Icon, PressableScale, Tag, Text } from '@/components/ui';
import { useMyPro } from '@/data/queries';
import { useL10n } from '@/i18n/useL10n';
import { initials } from '@/lib/format';
import { formatPhone } from '@/lib/phone';
import { signOut, useAuth } from '@/stores/auth';
import { saveSettings } from '@/stores/settings';
import { colors, radii, screenPadding, space } from '@/theme';

function Row({ icon, label, onPress, danger }: { icon: LucideIcon; label: string; onPress: () => void; danger?: boolean }) {
  return (
    <PressableScale onPress={onPress} scaleTo={0.99} style={styles.row} accessibilityLabel={label}>
      <View style={[styles.rowIcon, danger && styles.rowIconDanger]}>
        <Icon icon={icon} size={20} color={danger ? 'danger' : 'primary'} />
      </View>
      <Text variant="bodyStrong" weight={600} color={danger ? 'danger' : 'ink'} style={styles.flex} numberOfLines={1}>
        {label}
      </Text>
      {danger ? null : <Icon icon={ChevronRight} size={20} color="muted" directional />}
    </PressableScale>
  );
}

export default function ProAccount() {
  const l = useL10n();
  const { data: myPro } = useMyPro();
  const phone = useAuth((s) => s.phone);
  if (!myPro) return null;

  const toClient = async () => {
    await saveSettings({ mode: 'client' });
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="title" accessibilityRole="header">
          {l.t('proMode.accountTitle')}
        </Text>

        <Card style={styles.listing}>
          <Avatar initials={initials(myPro.firstName, myPro.lastName)} seed={myPro.id} size={64} radius={18} />
          <View style={styles.flex}>
            <Text variant="h3" weight={800}>
              {myPro.firstName} {myPro.lastName}
            </Text>
            <Text variant="small" color="muted">
              {l.categoryName(myPro.categorySlug)} · {l.areaLabel(myPro.areaKey)}
            </Text>
            <View style={styles.tags}>
              {myPro.verified ? (
                <Tag label={l.t('proMode.verified')} tone="primary" icon={BadgeCheck} size="sm" />
              ) : (
                <Tag label={l.t('proMode.unverified')} tone="outline" icon={ShieldAlert} size="sm" />
              )}
              {myPro.reviewsCount ? <Tag label={`${l.rating(myPro.rating)} ★`} tone="neutral" icon={Star} size="sm" /> : null}
            </View>
          </View>
        </Card>
        {phone ? (
          <Text variant="label" color="muted" weight={500}>
            {l.t('auth.signedInAs', { phone: formatPhone(phone) })}
          </Text>
        ) : null}

        <Card>
          <Row icon={Eye} label={l.t('proMode.viewListing')} onPress={() => router.push({ pathname: '/pro/[id]', params: { id: myPro.id } })} />
          <Divider inset={68} />
          <Row icon={Repeat} label={l.t('proMode.toClient')} onPress={() => void toClient()} />
          <Divider inset={68} />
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
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1, gap: 2 },
  content: { paddingHorizontal: screenPadding, paddingTop: space.lg, paddingBottom: space.huge, gap: space.xl },
  listing: { flexDirection: 'row', alignItems: 'center', gap: space.lg, padding: space.lg },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, minHeight: 64 },
  rowIcon: { width: 40, height: 40, borderRadius: radii.sm, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  rowIconDanger: { backgroundColor: colors.dangerSoft },
});
