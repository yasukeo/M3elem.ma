import { Camera } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { ArchFrame } from '@/components/brand/ArchFrame';
import { StarTile } from '@/components/brand/StarTile';
import { Icon, PressableScale, Text } from '@/components/ui';
import { appConfig } from '@/config/app';
import type { Conversation } from '@/data/types';
import { useL10n } from '@/i18n/useL10n';
import { formatClock, formatDay, initials, isSameDay } from '@/lib/format';
import { colors, radii, space, zellige } from '@/theme';

import { chatTones, type ChatTone } from './tone';

/** Who the signed-in user is talking to in this thread. */
export function useOtherName(c: Pick<Conversation, 'asPro' | 'clientFirstName' | 'proFirstName' | 'proLastName'>): string {
  const l = useL10n();
  if (c.asPro) return c.clientFirstName || l.t('proMode.clientFallback', { app: appConfig.name });
  return `${c.proFirstName} ${c.proLastName.charAt(0)}.`;
}

export function ConversationRow({ conversation: c, tone, index, now, onPress }: { conversation: Conversation; tone: ChatTone; index: number; now: Date; onPress: () => void }) {
  const l = useL10n();
  const t = chatTones[tone];
  const name = useOtherName(c);
  const at = new Date(c.lastAt);
  const when = isSameDay(at, now) ? formatClock(at) : formatDay(at, l.lang);
  const unread = c.unread > 0;
  const preview = c.lastHasImage && !c.lastBody ? l.t('chat.photo') : (c.lastBody ?? l.tr(c.serviceName ?? undefined));
  const text = c.lastFromMe ? l.t('chat.youPrefix', { text: preview }) : preview;

  return (
    <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 50).duration(450)}>
      <PressableScale
        onPress={onPress}
        scaleTo={0.98}
        style={[styles.row, { backgroundColor: colors[t.surface] }]}
        accessibilityLabel={[name, l.tr(c.serviceName ?? undefined), text, unread ? l.t('chat.unread', { count: c.unread }) : '', when].filter(Boolean).join(', ')}
      >
        {c.asPro ? (
          <StarTile size={54} color={zellige.turquoise}>
            <Text variant="h3" face="display" color="white" ltr>
              {name.charAt(0).toUpperCase()}
            </Text>
          </StarTile>
        ) : (
          <ArchFrame width={50} height={60} seed={c.proId} initials={initials(c.proFirstName, c.proLastName)} bottomRadius={12} fontSize={15} />
        )}
        <View style={styles.body}>
          <View style={styles.top}>
            <Text variant="h3" color={t.text} numberOfLines={1} style={styles.flex}>
              {name}
            </Text>
            <Text variant="caption" weight={unread ? 700 : 500} color={unread ? (tone === 'night' ? 'accent' : 'primary') : t.muted} ltr>
              {when}
            </Text>
          </View>
          <Text variant="caption" weight={500} color={t.muted} numberOfLines={1}>
            {l.categoryName(c.categorySlug)}
            {c.serviceName ? ` · ${l.tr(c.serviceName)}` : ''}
          </Text>
          <View style={styles.bottom}>
            {c.lastHasImage ? <Icon icon={Camera} size={14} color={t.muted} /> : null}
            <Text variant="small" weight={unread ? 700 : 400} color={unread ? t.text : t.muted} numberOfLines={1} style={styles.flex}>
              {text}
            </Text>
            {unread ? (
              <View style={styles.badge}>
                <Text variant="caption" weight={800} color="onAccent" ltr>
                  {c.unread > 9 ? '9+' : c.unread}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, paddingEnd: space.lg, borderRadius: radii.tile },
  body: { flex: 1, minWidth: 0, gap: 2 },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  bottom: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  flex: { flex: 1 },
  badge: { minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
});
