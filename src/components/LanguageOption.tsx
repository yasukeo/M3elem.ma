import { Check } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { LANGUAGE_META, type Language } from '@/i18n/languages';
import { colors, radii, space } from '@/theme';

import { Icon, PressableScale, Text } from './ui';

export function LanguageOption({ lang, selected, onPress }: { lang: Language; selected: boolean; onPress: () => void }) {
  const meta = LANGUAGE_META[lang];
  return (
    <PressableScale
      onPress={onPress}
      haptic
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={meta.native}
      style={[styles.card, selected ? styles.on : styles.off]}
    >
      <View style={styles.flex}>
        <Text variant="h3" weight={700}>
          {meta.native}
        </Text>
        <Text variant="label" color="muted" weight={600} ltr>
          {meta.code}
        </Text>
      </View>
      {selected ? <Icon icon={Check} size={22} color="primary" strokeWidth={2.6} /> : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.lg + 2,
    paddingVertical: space.md,
    borderRadius: radii.card,
  },
  on: { backgroundColor: colors.primarySoft, borderWidth: 2, borderColor: colors.primary },
  off: { backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.border },
  flex: { flex: 1, gap: 2 },
});
