import { useId } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, G, Pattern, Polygon, Rect } from 'react-native-svg';

import { colors } from '@/theme';

/** Square + diamond = the 8-point khatam outline, centred in a tile. */
function khatamPoints(cx: number, cy: number, half: number) {
  const r = half * Math.SQRT2;
  const square = `${cx - half},${cy - half} ${cx + half},${cy - half} ${cx + half},${cy + half} ${cx - half},${cy + half}`;
  const diamond = `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;
  return { square, diamond };
}

/**
 * Subtle zellige background: a grid of 8-point star outlines at ~15% opacity.
 * Fills its parent (absolute); put it as the first child of a primary-colored hero.
 */
export function StarPattern({
  tile = 52,
  color = colors.patternOnPrimary,
  opacity = 0.15,
  strokeWidth = 1.2,
  style,
}: {
  tile?: number;
  color?: string;
  opacity?: number;
  strokeWidth?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const id = `khatam-${useId().replace(/:/g, '')}`;
  const c = tile / 2;
  const { square, diamond } = khatamPoints(c, c, tile * 0.22);

  return (
    <Svg style={[StyleSheet.absoluteFill, style]} pointerEvents="none" accessible={false}>
      <Defs>
        <Pattern id={id} patternUnits="userSpaceOnUse" x={0} y={0} width={tile} height={tile}>
          <G stroke={color} strokeWidth={strokeWidth} strokeOpacity={opacity} fill="none" strokeLinejoin="round">
            <Polygon points={square} />
            <Polygon points={diamond} />
          </G>
        </Pattern>
      </Defs>
      <Rect x={0} y={0} width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

/** One big decorative khatam (rounded), used on the hero and the emergency card. */
export function KhatamOutline({
  size = 220,
  color = colors.patternOnInk,
  opacity = 0.14,
  strokeWidth = 14,
  style,
}: {
  size?: number;
  color?: string;
  opacity?: number;
  strokeWidth?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const c = size / 2;
  const side = size * 0.62;
  const o = c - side / 2;
  return (
    <Svg width={size} height={size} style={style} pointerEvents="none" accessible={false}>
      <G stroke={color} strokeOpacity={opacity} strokeWidth={strokeWidth} fill="none">
        <Rect x={o} y={o} width={side} height={side} rx={side * 0.16} />
        <Rect x={o} y={o} width={side} height={side} rx={side * 0.16} transform={`rotate(45 ${c} ${c})`} />
      </G>
    </Svg>
  );
}
