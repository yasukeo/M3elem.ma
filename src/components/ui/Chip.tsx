import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radii, space, type ColorToken } from '@/theme';

import { Icon } from './Icon';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

/** Toggleable filter pill (map sheet filters). */
export function FilterChip({
  label,
  selected,
  onPress,
  dot,
  icon,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  dot?: ColorToken;
  icon?: LucideIcon;
}) {
  return (
    <PressableScale
      onPress={onPress}
      haptic
      accessibilityRole="togglebutton"
      accessibilityState={{ checked: !!selected }}
      accessibilityLabel={label}
      style={[styles.filter, selected ? styles.filterOn : styles.filterOff]}
    >
      {dot ? <View style={[styles.dot, { backgroundColor: colors[dot] }]} /> : null}
      {icon ? <Icon icon={icon} size={16} color={selected ? 'white' : 'ink'} /> : null}
      <Text variant="smallStrong" weight={700} color={selected ? 'white' : 'ink'} numberOfLines={1}>
        {label}
      </Text>
    </PressableScale>
  );
}

type Tone = 'success' | 'primary' | 'neutral' | 'outline' | 'accent' | 'night';

const tones: Record<Tone, { bg: ColorToken; fg: ColorToken; border?: ColorToken }> = {
  success: { bg: 'successSoft', fg: 'success' },
  primary: { bg: 'primarySoft', fg: 'primary' },
  neutral: { bg: 'fill', fg: 'ink' },
  outline: { bg: 'card', fg: 'ink', border: 'border' },
  accent: { bg: 'accent', fg: 'onAccent' },
  night: { bg: 'nightRaised', fg: 'white' },
};

/** Static tag / badge pill ("Disponible aujourd'hui", "Dispo", "URGENCE 24/7"). */
export function Tag({
  label,
  tone = 'neutral',
  icon,
  size = 'md',
  style,
  uppercase,
}: {
  label: string;
  tone?: Tone;
  icon?: LucideIcon;
  size?: 'sm' | 'md';
  style?: StyleProp<ViewStyle>;
  uppercase?: boolean;
}) {
  const t = tones[tone];
  return (
    <View
      style={[
        styles.tag,
        size === 'sm' ? styles.tagSm : styles.tagMd,
        { backgroundColor: colors[t.bg], borderColor: t.border ? colors[t.border] : 'transparent', borderWidth: t.border ? 1 : 0 },
        style,
      ]}
    >
      {icon ? <Icon icon={icon} size={size === 'sm' ? 13 : 15} color={t.fg} strokeWidth={2.2} /> : null}
      <Text variant={uppercase ? 'overline' : 'label'} color={t.fg} uppercase={uppercase} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  filter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    height: 44,
    paddingHorizontal: space.lg + 2,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  filterOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  filterOff: { backgroundColor: colors.background, borderColor: colors.background },
  dot: { width: 8, height: 8, borderRadius: 4 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: radii.pill, alignSelf: 'flex-start' },
  tagSm: { paddingHorizontal: 10, paddingVertical: 4 },
  tagMd: { paddingHorizontal: 12, paddingVertical: 6 },
});
