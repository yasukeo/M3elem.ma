import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { colors, zellige } from '@/theme';

import { StarTile, starEntering } from './StarTile';

const FILLS: (string | 'outline')[] = [
  zellige.turquoise, zellige.saffron, zellige.rose, zellige.mint, colors.white,
  'outline', zellige.ink, zellige.cedar, 'outline', colors.white,
];

/**
 * Welcome screen backdrop: a staggered field of zellige stars that assembles itself,
 * a few of them turning slowly. Purely decorative.
 */
export const ZelligeMosaic = memo(function ZelligeMosaic({ width, height }: { width: number; height: number }) {
  const size = 58;
  const tiles: { x: number; y: number; fill: string | 'outline'; delay: number; spin: boolean }[] = [];
  let n = 0;
  for (let r = 0; r * 66 + 66 < height; r++) {
    for (let c = 0; c * 70 - 14 < width; c++) {
      tiles.push({
        x: c * 70 - 14 + (r % 2 ? 35 : 0),
        y: r * 66 + 66,
        fill: FILLS[(r * 7 + c * 3) % FILLS.length] ?? colors.white,
        delay: 50 + ((r + c) % 7) * 70 + r * 30,
        spin: n % 5 === 2,
      });
      n++;
    }
  }
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants">
      {tiles.map((t, i) => (
        <Animated.View key={i} entering={starEntering(t.delay)} style={{ position: 'absolute', left: t.x, top: t.y }}>
          <StarTile
            size={size}
            color={t.fill === 'outline' ? 'transparent' : t.fill}
            outline={t.fill === 'outline' ? colors.outlineOnPrimary : undefined}
            spin={t.spin}
          />
        </Animated.View>
      ))}
    </View>
  );
});
