import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radii, shadows, space, type ColorToken } from '@/theme';

import { Icon } from './Icon';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

type Variant = 'primary' | 'dark' | 'accent' | 'soft' | 'secondary' | 'outline' | 'ghost' | 'danger';
type Size = 'lg' | 'md' | 'sm';

const palette: Record<Variant, { bg: ColorToken | 'transparent'; fg: ColorToken; border?: ColorToken }> = {
  primary: { bg: 'primary', fg: 'onPrimary' },
  dark: { bg: 'ink', fg: 'white' },
  accent: { bg: 'accent', fg: 'onAccent' },
  soft: { bg: 'primarySoft', fg: 'primary' },
  secondary: { bg: 'fill', fg: 'ink' },
  outline: { bg: 'card', fg: 'ink', border: 'border' },
  ghost: { bg: 'transparent', fg: 'primary' },
  danger: { bg: 'transparent', fg: 'danger' },
};

const sizes: Record<Size, { height: number; radius: number; padX: number; icon: number }> = {
  lg: { height: 58, radius: radii.input, padX: space.xxl, icon: 20 },
  md: { height: 50, radius: radii.button, padX: space.xl, icon: 18 },
  sm: { height: 44, radius: radii.md, padX: space.lg, icon: 16 },
};

export type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  iconStart?: LucideIcon;
  iconEnd?: LucideIcon;
  /** Mirror the end icon in RTL (true for arrows). */
  iconEndDirectional?: boolean;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'lg',
  iconStart,
  iconEnd,
  iconEndDirectional = true,
  loading,
  disabled,
  fullWidth,
  style,
  accessibilityHint,
}: ButtonProps) {
  const p = palette[variant];
  const s = sizes[size];
  const elevated = variant === 'primary' ? shadows.primary : undefined;

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled || loading}
      haptic
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      style={[
        styles.base,
        {
          height: s.height,
          borderRadius: s.radius,
          paddingHorizontal: s.padX,
          backgroundColor: p.bg === 'transparent' ? 'transparent' : colors[p.bg],
          borderWidth: p.border ? 1 : 0,
          borderColor: p.border ? colors[p.border] : undefined,
          opacity: disabled ? 0.5 : 1,
          alignSelf: fullWidth ? 'stretch' : 'auto',
        },
        elevated,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors[p.fg]} />
      ) : (
        <View style={styles.row}>
          {iconStart ? <Icon icon={iconStart} size={s.icon} color={p.fg} strokeWidth={2.2} /> : null}
          <Text variant="button" color={p.fg} numberOfLines={1} style={size === 'sm' ? styles.smLabel : undefined}>
            {label}
          </Text>
          {iconEnd ? <Icon icon={iconEnd} size={s.icon} color={p.fg} strokeWidth={2.2} directional={iconEndDirectional} /> : null}
        </View>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  smLabel: { fontSize: 14 },
});
