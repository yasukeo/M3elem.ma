import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, tintFor } from '@/theme';

import { Text } from './Text';

export type AvatarProps = {
  initials: string;
  seed: string;
  size?: number;
  /** Corner radius; defaults to a soft squircle (size × 0.3). Pass size/2 for a circle. */
  radius?: number;
  online?: boolean;
  ring?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Initials tile on a soft tint — the brand's stand-in for photos. */
export function Avatar({ initials, seed, size = 56, radius, online, ring, style }: AvatarProps) {
  const tint = tintFor(seed);
  const r = radius ?? Math.round(size * 0.3);
  const dot = Math.max(12, Math.round(size * 0.2));
  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: r,
          backgroundColor: tint.bg,
          borderWidth: ring ? Math.max(3, size * 0.035) : 0,
          borderColor: colors.card,
        },
        styles.center,
        style,
      ]}
      accessible={false}
    >
      <Text
        weight={800}
        style={{ color: tint.fg, fontSize: Math.round(size * 0.34), lineHeight: Math.round(size * 0.42), letterSpacing: -0.3 }}
        ltr
      >
        {initials}
      </Text>
      {online ? (
        <View
          style={[
            styles.online,
            { width: dot, height: dot, borderRadius: dot * 0.32, borderWidth: Math.max(2, dot * 0.16), end: -2, bottom: -2 },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  online: { position: 'absolute', backgroundColor: colors.online, borderColor: colors.card },
});
