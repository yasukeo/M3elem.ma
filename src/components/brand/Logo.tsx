import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Text } from '@/components/ui';
import { appConfig } from '@/config/app';
import { colors } from '@/theme';

/** 8-point star polygon with an optional round hole (evenodd), from brand.json geometry. */
function markPath(size: number): string {
  const { points, innerRatio, holeRatio } = appConfig.logo;
  const c = size / 2;
  const R = c * 0.92;
  const r = R * innerRatio;
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const radius = i % 2 === 0 ? R : r;
    const angle = (Math.PI / points) * i - Math.PI / 2;
    const x = c + radius * Math.cos(angle);
    const y = c + radius * Math.sin(angle);
    d += `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)} `;
  }
  d += 'Z';
  if (holeRatio > 0) {
    const h = R * holeRatio;
    d += ` M${c - h},${c} a${h},${h} 0 1,0 ${h * 2},0 a${h},${h} 0 1,0 ${-h * 2},0 Z`;
  }
  return d;
}

export function LogoMark({ size = 32, color = colors.white }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} accessible={false}>
      <Path d={markPath(size)} fill={color} fillRule="evenodd" stroke={color} strokeWidth={size * 0.08} strokeLinejoin="round" />
    </Svg>
  );
}

/** Star mark + lowercase wordmark. Always laid out LTR (it's a logo). */
export function Logo({ size = 30, color = colors.white }: { size?: number; color?: string }) {
  return (
    <View style={styles.row} accessible accessibilityRole="image" accessibilityLabel={appConfig.name}>
      <LogoMark size={size} color={color} />
      <Text
        weight={800}
        ltr
        style={{ color, fontSize: size * 0.95, lineHeight: size * 1.15, letterSpacing: -size * 0.04 }}
      >
        {appConfig.wordmark}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, direction: 'ltr' },
});
