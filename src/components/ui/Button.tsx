import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, shadows, space, type ColorToken } from '@/theme';

import { Icon } from './Icon';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

type Variant = 'primary' | 'dark' | 'accent' | 'soft' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'light' | 'night';
type Size = 'lg' | 'md' | 'sm';

const palette: Record<Variant, { bg: ColorToken | 'transparent'; fg: ColorToken; border?: ColorToken; circle: ColorToken }> = {
  primary: { bg: 'primary', fg: 'onPrimary', circle: 'ink' },
  dark: { bg: 'ink', fg: 'white', circle: 'primary' },
  accent: { bg: 'accent', fg: 'onAccent', circle: 'ink' },
  soft: { bg: 'primarySoft', fg: 'primary', circle: 'primary' },
  secondary: { bg: 'background', fg: 'ink', circle: 'ink' },
  outline: { bg: 'card', fg: 'ink', border: 'borderStrong', circle: 'ink' },
  ghost: { bg: 'transparent', fg: 'primary', circle: 'primary' },
  danger: { bg: 'transparent', fg: 'danger', circle: 'danger' },
  light: { bg: 'white', fg: 'ink', circle: 'primary' },
  /** Secondary action on the pro night theme. */
  night: { bg: 'nightRaised', fg: 'white', circle: 'primary' },
};

const sizes: Record<Size, { height: number; padX: number; icon: number }> = {
  lg: { height: 60, padX: space.xxl, icon: 20 },
  md: { height: 52, padX: space.xl, icon: 18 },
  sm: { height: 44, padX: space.lg, icon: 16 },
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
  /** Put the end icon in a round chip at the far end (the "Zellige Pop" CTA). */
  iconEndCircle?: boolean;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
};

/** Pill buttons. Large primary actions use the display face. */
export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'lg',
  iconStart,
  iconEnd,
  iconEndDirectional = true,
  iconEndCircle,
  loading,
  disabled,
  fullWidth,
  style,
  accessibilityHint,
}: ButtonProps) {
  const p = palette[variant];
  const s = sizes[size];
  const circle = iconEnd && iconEndCircle;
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
          borderRadius: s.height / 2,
          paddingStart: s.padX,
          paddingEnd: circle ? (s.height - 46) / 2 + 2 : s.padX,
          backgroundColor: p.bg === 'transparent' ? 'transparent' : colors[p.bg],
          borderWidth: p.border ? 1.5 : 0,
          borderColor: p.border ? colors[p.border] : undefined,
          opacity: disabled ? 0.45 : 1,
          alignSelf: fullWidth ? 'stretch' : 'auto',
          justifyContent: circle ? 'space-between' : 'center',
        },
        elevated,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors[p.fg]} />
      ) : (
        <>
          <View style={styles.row}>
            {iconStart ? <Icon icon={iconStart} size={s.icon} color={p.fg} strokeWidth={2.3} /> : null}
            <Text variant="button" face={size === 'lg' ? 'display' : 'body'} color={p.fg} numberOfLines={1} style={size === 'sm' ? styles.smLabel : undefined}>
              {label}
            </Text>
            {iconEnd && !circle ? <Icon icon={iconEnd} size={s.icon} color={p.fg} strokeWidth={2.4} directional={iconEndDirectional} /> : null}
          </View>
          {circle ? (
            <View style={[styles.circle, { width: s.height - 14, height: s.height - 14, borderRadius: (s.height - 14) / 2, backgroundColor: colors[p.circle] }]}>
              <Icon icon={iconEnd} size={s.icon} color="white" strokeWidth={2.6} directional={iconEndDirectional} />
            </View>
          ) : null}
        </>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  circle: { alignItems: 'center', justifyContent: 'center' },
  smLabel: { fontSize: 14 },
});
