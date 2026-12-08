import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';

import { StarTile } from '@/components/brand/StarTile';
import { Button, PressableScale, showToast, Text } from '@/components/ui';
import { useMyReview, useSubmitReview } from '@/data/queries';
import { useIsRTL } from '@/i18n/direction';
import { useL10n } from '@/i18n/useL10n';
import { serverErrorCode } from '@/lib/errors';
import { colors, fontFamily, radii, space, zellige } from '@/theme';

const STARS = [1, 2, 3, 4, 5] as const;

/** After a completed job: five zellige stars, an optional comment, one review per job. */
export function ReviewPrompt({ bookingId, proId, proName }: { bookingId: string; proId: string; proName: string }) {
  const l = useL10n();
  const isRTL = useIsRTL();
  const { data: existing, isLoading } = useMyReview(bookingId, true);
  const submit = useSubmitReview(bookingId, proId);
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState('');

  if (isLoading) return null;

  if (existing) {
    return (
      <Animated.View entering={FadeIn.duration(300)} style={[styles.card, styles.done]}>
        <Row value={existing} size={26} />
        <Text variant="smallStrong" color="success">
          {l.t('review.thanks')}
        </Text>
      </Animated.View>
    );
  }

  const send = async () => {
    try {
      await submit.mutateAsync({ rating, body, language: l.lang });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      showToast(serverErrorCode(e) === 'already_reviewed' ? l.t('review.already') : l.t('review.error'));
    }
  };

  return (
    <Animated.View entering={FadeInDown.duration(450)} style={styles.card}>
      <Text variant="h2">{l.t('review.title', { name: proName })}</Text>
      <View style={styles.stars} accessibilityRole="adjustable" accessibilityLabel={l.t('review.a11y', { value: rating })}>
        {STARS.map((n) => (
          <PressableScale
            key={n}
            onPress={() => {
              void Haptics.selectionAsync();
              setRating(n);
            }}
            scaleTo={0.85}
            accessibilityRole="button"
            accessibilityLabel={l.t('review.a11y', { value: n })}
            accessibilityState={{ selected: n <= rating }}
          >
            {n <= rating ? (
              <Animated.View key={`on-${n}-${rating}`} entering={ZoomIn.springify().damping(12)}>
                <StarTile size={44} color={zellige.saffron} />
              </Animated.View>
            ) : (
              <StarTile size={44} color="transparent" outline={colors.borderStrong} />
            )}
          </PressableScale>
        ))}
      </View>
      {rating > 0 ? (
        <Animated.View entering={FadeIn.duration(250)} style={styles.more}>
          <Text variant="smallStrong" color="muted">
            {l.t(`review.level${rating as 1 | 2 | 3 | 4 | 5}`)}
          </Text>
          <TextInput
            value={body}
            onChangeText={setBody}
            placeholder={l.t('review.placeholder')}
            placeholderTextColor={colors.subtle}
            multiline
            maxLength={1500}
            accessibilityLabel={l.t('review.placeholder')}
            style={[styles.input, { fontFamily: fontFamily(isRTL ? 'arabic' : 'latin', 400), textAlign: isRTL ? 'right' : 'left' }]}
          />
          <Button label={l.t('review.send')} onPress={() => void send()} loading={submit.isPending} fullWidth />
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

function Row({ value, size }: { value: number; size: number }) {
  return (
    <View style={styles.stars}>
      {STARS.map((n) => (
        <StarTile key={n} size={size} color={n <= value ? zellige.saffron : 'transparent'} outline={n <= value ? undefined : colors.borderStrong} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.background, borderRadius: radii.card, padding: space.lg, gap: space.md },
  done: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.successSoft },
  stars: { flexDirection: 'row', gap: space.sm, direction: 'ltr' },
  more: { gap: space.md },
  input: { minHeight: 90, borderRadius: radii.tile, backgroundColor: colors.card, padding: space.lg, fontSize: 16, color: colors.ink, textAlignVertical: 'top' },
});
