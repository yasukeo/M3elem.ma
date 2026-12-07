import { ArrowUp, Camera } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Icon, PressableScale, Text } from '@/components/ui';
import { useIsRTL } from '@/i18n/direction';
import { useL10n } from '@/i18n/useL10n';
import { colors, fontFamily, radii, space } from '@/theme';

import { chatTones, type ChatTone } from './tone';

type Props = {
  tone: ChatTone;
  quickReplies: string[];
  /** Show the quick replies (e.g. only while the thread is young). */
  showQuickReplies: boolean;
  bottomInset: number;
  onSend: (text: string) => void;
  onPhoto: () => void;
};

/** Pill input with a camera button and a cobalt send button that pops in when there is text. */
export function Composer({ tone, quickReplies, showQuickReplies, bottomInset, onSend, onPhoto }: Props) {
  const l = useL10n();
  const isRTL = useIsRTL();
  const t = chatTones[tone];
  const [text, setText] = useState('');
  const ready = text.trim().length > 0;

  const pop = useSharedValue(0);
  useEffect(() => {
    pop.set(withSpring(ready ? 1 : 0, { damping: 14, stiffness: 220 }));
  }, [ready, pop]);
  const sendStyle = useAnimatedStyle(() => ({
    opacity: 0.35 + pop.value * 0.65,
    transform: [{ scale: 0.85 + pop.value * 0.15 }, { rotate: `${(1 - pop.value) * -45}deg` }],
  }));

  const send = () => {
    if (!ready) return;
    onSend(text.trim());
    setText('');
  };

  return (
    <View style={[styles.wrap, { backgroundColor: colors[t.surface], paddingBottom: bottomInset }]}>
      {showQuickReplies && !ready ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} keyboardShouldPersistTaps="handled">
          {quickReplies.map((q) => (
            <PressableScale key={q} onPress={() => onSend(q)} haptic style={[styles.chip, { backgroundColor: colors[t.chip] }]} accessibilityLabel={q}>
              <Text variant="smallStrong" color={tone === 'night' ? 'white' : 'primary'} numberOfLines={1}>
                {q}
              </Text>
            </PressableScale>
          ))}
        </ScrollView>
      ) : null}
      <View style={styles.row}>
        <PressableScale onPress={onPhoto} haptic style={[styles.round, { backgroundColor: colors[t.field] }]} accessibilityLabel={l.t('chat.addPhoto')}>
          <Icon icon={Camera} size={21} color={t.text} />
        </PressableScale>
        <View style={[styles.field, { backgroundColor: colors[t.field] }]}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={l.t('chat.placeholder')}
            placeholderTextColor={colors[t.muted]}
            multiline
            maxLength={2000}
            accessibilityLabel={l.t('chat.placeholder')}
            style={[
              styles.input,
              {
                color: colors[t.text],
                fontFamily: fontFamily(l.lang === 'ar' ? 'arabic' : 'latin', 400),
                textAlign: isRTL ? 'right' : 'left',
              },
            ]}
          />
        </View>
        <PressableScale onPress={send} disabled={!ready} haptic style={styles.sendWrap} accessibilityLabel={l.t('chat.send')} accessibilityState={{ disabled: !ready }}>
          <Animated.View style={[styles.round, styles.send, sendStyle]}>
            <Icon icon={ArrowUp} size={22} color="white" strokeWidth={2.6} />
          </Animated.View>
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderTopLeftRadius: radii.hero, borderTopRightRadius: radii.hero, paddingTop: space.md, gap: space.sm },
  chips: { paddingHorizontal: space.lg, gap: space.sm },
  chip: { height: 38, paddingHorizontal: space.lg, borderRadius: radii.pill, justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, paddingHorizontal: space.md },
  round: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  field: { flex: 1, minHeight: 46, borderRadius: 23, justifyContent: 'center', paddingHorizontal: space.lg },
  input: { fontSize: 16, lineHeight: 21, maxHeight: 120, paddingTop: 12, paddingBottom: 12 },
  sendWrap: { borderRadius: 23 },
  send: { backgroundColor: colors.primary },
});
