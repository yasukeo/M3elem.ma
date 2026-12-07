import { Image } from 'expo-image';
import { AlertCircle, Check, CheckCheck, Clock } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Icon, Text } from '@/components/ui';
import type { ChatMessage } from '@/data/types';
import { useL10n } from '@/i18n/useL10n';
import { formatClock } from '@/lib/format';
import { colors, radii, space } from '@/theme';

import { chatTones, type ChatTone } from './tone';

const PHOTO = 220;

type Props = {
  message: ChatMessage;
  mine: boolean;
  tone: ChatTone;
  /** Last bubble of a run from the same sender: gets the tail corner and the time. */
  last: boolean;
  /** Other side's name, for screen readers. */
  otherName: string;
  photoUrl?: string;
  animate?: boolean;
  onRetry?: () => void;
  onOpenPhoto?: (uri: string) => void;
};

export function MessageBubble({ message, mine, tone, last, otherName, photoUrl, animate, onRetry, onOpenPhoto }: Props) {
  const l = useL10n();
  const t = chatTones[tone];
  const time = formatClock(new Date(message.createdAt));
  const uri = message.localImageUri ?? photoUrl ?? (message.pending || message.failed ? (message.imagePath ?? undefined) : undefined);
  const fg = mine ? 'white' : t.text;
  const metaColor = mine ? 'onPrimaryMuted' : t.muted;
  const status = message.failed ? null : message.pending ? Clock : message.readAt ? CheckCheck : Check;

  const a11y = [
    mine ? l.t('chat.messageMine', { time }) : l.t('chat.messageFrom', { name: otherName, time }),
    message.imagePath ? l.t('chat.photo') : '',
    message.body ?? '',
    mine && !message.pending && !message.failed ? l.t(message.readAt ? 'chat.read' : 'chat.sent') : '',
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <Animated.View
      entering={animate ? FadeInDown.springify().damping(18).stiffness(180) : undefined}
      style={[styles.row, mine ? styles.rowMine : styles.rowTheirs, last && styles.rowLast]}
    >
      <Pressable
        disabled={!message.failed}
        onPress={onRetry}
        accessible
        accessibilityLabel={a11y}
        accessibilityHint={message.failed ? l.t('chat.failed') : undefined}
        style={[
          styles.bubble,
          { backgroundColor: mine ? colors.primary : colors[t.theirBubble] },
          last && (mine ? styles.tailMine : styles.tailTheirs),
          uri ? styles.bubblePhoto : null,
          message.failed && styles.failed,
        ]}
      >
        {uri ? (
          <Pressable onPress={() => onOpenPhoto?.(uri)} accessibilityRole="imagebutton" accessibilityLabel={l.t('chat.openPhoto')}>
            <Image source={{ uri }} style={styles.photo} contentFit="cover" transition={150} />
          </Pressable>
        ) : message.imagePath ? (
          <View style={[styles.photo, { backgroundColor: colors[mine ? 'primaryPressed' : t.field] }]} />
        ) : null}
        {message.body ? (
          <Text variant="body" color={fg} style={uri ? styles.captionText : undefined}>
            {message.body}
          </Text>
        ) : null}
        {last ? (
          <View style={[styles.meta, uri && !message.body ? styles.metaOnPhoto : null]}>
            <Text variant="caption" weight={500} color={uri && !message.body ? 'white' : metaColor} ltr>
              {time}
            </Text>
            {mine && status ? (
              <Icon icon={status} size={14} color={message.readAt ? 'accent' : uri && !message.body ? 'white' : metaColor} strokeWidth={2.4} />
            ) : null}
          </View>
        ) : null}
      </Pressable>
      {message.failed ? (
        <Pressable onPress={onRetry} style={styles.retry} accessibilityRole="button" accessibilityLabel={l.t('chat.failed')}>
          <Icon icon={AlertCircle} size={14} color="danger" />
          <Text variant="caption" weight={600} color="danger">
            {l.t('chat.failed')}
          </Text>
        </Pressable>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { maxWidth: '82%', marginTop: 3 },
  rowMine: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  rowTheirs: { alignSelf: 'flex-start', alignItems: 'flex-start' },
  rowLast: { marginBottom: space.sm },
  bubble: { borderRadius: 22, paddingHorizontal: space.lg, paddingVertical: space.sm + 2, gap: 4 },
  bubblePhoto: { padding: 4, overflow: 'hidden' },
  // The tail corner points at the sender's side (start/end so it mirrors in RTL).
  tailMine: { borderBottomEndRadius: 6 },
  tailTheirs: { borderBottomStartRadius: 6 },
  failed: { opacity: 0.6 },
  photo: { width: PHOTO, height: PHOTO, borderRadius: 18 },
  captionText: { paddingHorizontal: space.md, paddingBottom: 2 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-end' },
  metaOnPhoto: {
    position: 'absolute',
    bottom: 10,
    end: 10,
    backgroundColor: colors.scrim,
    borderRadius: radii.pill,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
  },
  retry: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
});
