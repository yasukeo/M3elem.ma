import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { appConfig } from '@/config/app';
import { colors } from '@/theme';

import { StarTile } from './StarTile';

/** The khatam star with a hole in its heart. */
export function LogoMark({ size = 30, color = colors.white, holeColor = colors.primary }: { size?: number; color?: string; holeColor?: string }) {
  const hole = size * 0.26;
  return (
    <StarTile size={size} color={color}>
      <View style={{ width: hole, height: hole, borderRadius: hole / 2, backgroundColor: holeColor }} />
    </StarTile>
  );
}

/** Star mark + lowercase wordmark in Unbounded. Always laid out LTR (it's a logo). */
export function Logo({ size = 30, color = colors.white, holeColor = colors.primary }: { size?: number; color?: string; holeColor?: string }) {
  return (
    <View style={styles.row} accessible accessibilityRole="image" accessibilityLabel={appConfig.name}>
      <LogoMark size={size} color={color} holeColor={holeColor} />
      <Text weight={800} ltr face="display" style={{ color, fontSize: size * 0.8, lineHeight: size * 1.05, letterSpacing: -size * 0.02 }}>
        {appConfig.wordmark}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, direction: 'ltr' },
});
