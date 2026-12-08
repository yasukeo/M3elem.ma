import { router } from 'expo-router';
import { BadgeCheck, Clock, ShieldAlert } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { StarTile } from '@/components/brand/StarTile';
import { Button, Icon, Text } from '@/components/ui';
import { useMyVerification } from '@/data/queries';
import { useL10n } from '@/i18n/useL10n';
import { colors, radii, space, zellige } from '@/theme';

/**
 * Pro space prompt for unverified pros: get verified → in review → declined (with the
 * admin's reason and a way to resend). Renders nothing once the pro is verified.
 */
export function VerificationCard({ verified }: { verified: boolean }) {
  const l = useL10n();
  const { data: request, isLoading } = useMyVerification(!verified);
  if (verified || isLoading) return null;

  const state = request?.status ?? 'none';
  if (state === 'approved') return null; // the listing flag catches up on next refetch

  const pending = state === 'pending';
  const rejected = state === 'rejected';
  const open = () => router.push('/verify-identity');

  return (
    <Animated.View entering={FadeInDown.delay(120).duration(500)} style={[styles.card, pending ? styles.pending : rejected ? styles.rejected : styles.todo]}>
      <View style={styles.row}>
        <StarTile size={48} color={pending ? zellige.saffron : rejected ? zellige.rose : colors.white}>
          <Icon icon={pending ? Clock : rejected ? ShieldAlert : BadgeCheck} size={22} color={pending ? 'onAccent' : rejected ? 'white' : 'primary'} />
        </StarTile>
        <View style={styles.text}>
          <Text variant="h3" color="white">
            {l.t(pending ? 'verify.bannerPendingTitle' : rejected ? 'verify.bannerRejectedTitle' : 'verify.bannerNoneTitle')}
          </Text>
          <Text variant="small" color="onPrimaryMuted">
            {pending
              ? l.t('verify.bannerPendingBody')
              : rejected
                ? l.t('verify.bannerRejectedBody', { reason: request?.rejectionReason ?? '' })
                : l.t('verify.bannerNoneBody')}
          </Text>
        </View>
      </View>
      {pending ? null : <Button label={l.t(rejected ? 'verify.bannerRetry' : 'verify.bannerCta')} variant="light" size="md" fullWidth onPress={open} />}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radii.cardLg, padding: space.lg, gap: space.md },
  todo: { backgroundColor: colors.primary },
  pending: { backgroundColor: colors.nightCard },
  rejected: { backgroundColor: colors.nightCard, borderWidth: 2, borderColor: zellige.rose },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  text: { flex: 1, gap: 2 },
});
