import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radii, shadows, type ColorToken } from '@/theme';

import { Icon } from './Icon';
import { PressableScale } from './PressableScale';

type Variant = 'surface' | 'primary' | 'dark' | 'outline' | 'soft';

const palette: Record<Variant, { bg: ColorToken; fg: ColorToken; border?: ColorToken; shadow?: ViewStyle }> = {
  surface: { bg: 'card', fg: 'ink', shadow: shadows.md },
  primary: { bg: 'primary', fg: 'onPrimary', shadow: shadows.primary },
  dark: { bg: 'ink', fg: 'white', shadow: shadows.md },
  outline: { bg: 'card', fg: 'ink', border: 'border' },
  soft: { bg: 'primarySoft', fg: 'primary' },
};

export type IconButtonProps = {
  icon: LucideIcon;
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: number;
  shape?: 'circle' | 'rounded';
  directional?: boolean;
  iconColor?: ColorToken;
  iconFill?: ColorToken;
  /** Small saffron dot (unread). */
  badge?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function IconButton({
  icon,
  label,
  onPress,
  variant = 'surface',
  size = 48,
  shape = 'circle',
  directional,
  iconColor,
  iconFill,
  badge,
  style,
}: IconButtonProps) {
  const p = palette[variant];
  return (
    <PressableScale
      onPress={onPress}
      accessibilityLabel={label}
      scaleTo={0.92}
      hitSlop={Math.max(0, (44 - size) / 2)}
      style={[
        styles.base,
        {
          width: size,
          height: size,
          borderRadius: shape === 'circle' ? size / 2 : radii.button,
          backgroundColor: colors[p.bg],
          borderWidth: p.border ? 1 : 0,
          borderColor: p.border ? colors[p.border] : undefined,
        },
        p.shadow,
        style,
      ]}
    >
      <Icon icon={icon} size={Math.round(size * 0.44)} color={iconColor ?? p.fg} directional={directional} fill={iconFill} />
      {badge ? <View style={styles.badge} /> : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: 11,
    end: 11,
    width: 10,
    height: 10,
    borderRadius: 3,
    backgroundColor: colors.accent,
    borderWidth: 1.5,
    borderColor: colors.card,
  },
});
