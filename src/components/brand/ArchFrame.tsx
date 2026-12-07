import { useId, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Pattern, Rect } from 'react-native-svg';

import { Text } from '@/components/ui/Text';
import { colors, tintFor } from '@/theme';

/**
 * The Moroccan arch (a doorway): round top, soft bottom corners. Frames every pro portrait,
 * with a light dot texture and their initials until real photos arrive.
 */
export function ArchFrame({
  width,
  height,
  seed,
  initials,
  bottomRadius,
  ring,
  fontSize,
  children,
  style,
}: {
  width: number;
  height: number;
  /** Picks the tint (same pro → same colour everywhere). */
  seed: string;
  initials?: string;
  bottomRadius?: number;
  /** White border, for arches that sit on a coloured background. */
  ring?: number;
  fontSize?: number;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const tint = tintFor(seed);
  const id = `arch-${useId().replace(/:/g, '')}`;
  const dot = Math.max(10, Math.round(width / 9));
  return (
    <View
      style={[
        {
          width,
          height,
          borderTopLeftRadius: width / 2,
          borderTopRightRadius: width / 2,
          borderBottomLeftRadius: bottomRadius ?? Math.round(width * 0.24),
          borderBottomRightRadius: bottomRadius ?? Math.round(width * 0.24),
          backgroundColor: tint.bg,
          borderWidth: ring ?? 0,
          borderColor: colors.white,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
      accessible={false}
    >
      <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <Pattern id={id} patternUnits="userSpaceOnUse" width={dot} height={dot}>
            <Circle cx={dot / 2} cy={dot / 2} r={Math.max(1.4, dot / 9)} fill={tint.fg} fillOpacity={0.22} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
      {initials ? (
        <Text
          variant="h1"
          ltr
          face="display"
          style={{ color: tint.fg, fontSize: fontSize ?? Math.round(width * 0.3), lineHeight: Math.round((fontSize ?? width * 0.3) * 1.2), letterSpacing: -1 }}
        >
          {initials}
        </Text>
      ) : null}
      {children}
    </View>
  );
}
