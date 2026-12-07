import {
  AirVent,
  BrickWall,
  Car,
  Droplet,
  Flame,
  Hammer,
  KeyRound,
  LayoutGrid,
  Lightbulb,
  PaintBucket,
  PaintRoller,
  Plug,
  ShowerHead,
  Sofa,
  Sparkles,
  Sprout,
  TriangleRight,
  Truck,
  Warehouse,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import type { CategoryIconKey } from '@/data/types';
import { StarTile, starEntering } from '@/components/brand/StarTile';
import { colors, zellige } from '@/theme';

import { Icon, PressableScale, Text } from './ui';

export const categoryIcons: Record<CategoryIconKey, LucideIcon> = {
  plumber: Droplet,
  electrician: Zap,
  mechanic: Wrench,
  architect: TriangleRight,
  painter: PaintRoller,
  carpenter: Hammer,
  locksmith: KeyRound,
  cleaner: Sparkles,
  ac: AirVent,
  mason: BrickWall,
  gardener: Sprout,
  mover: Truck,
  welder: Flame,
  hardware: Hammer,
  autoParts: Car,
  materials: Warehouse,
  lighting: Lightbulb,
  furniture: Sofa,
  paintShop: PaintBucket,
  sanitary: ShowerHead,
  electricalSupply: Plug,
};

/** Zellige colour per trade (shops reuse the palette). Saffron tiles carry ink icons. */
const tileColor: Record<CategoryIconKey, string> = {
  plumber: zellige.turquoise,
  electrician: zellige.saffron,
  mechanic: zellige.ink,
  architect: zellige.rose,
  painter: zellige.mint,
  carpenter: zellige.cedar,
  locksmith: zellige.cobalt,
  cleaner: zellige.turquoise,
  ac: zellige.cobalt,
  mason: zellige.cedar,
  gardener: zellige.mint,
  mover: zellige.ink,
  welder: zellige.rose,
  hardware: zellige.ink,
  autoParts: zellige.cobalt,
  materials: zellige.cedar,
  lighting: zellige.saffron,
  furniture: zellige.rose,
  paintShop: zellige.mint,
  sanitary: zellige.turquoise,
  electricalSupply: zellige.saffron,
};

export function categoryColor(icon: CategoryIconKey): string {
  return tileColor[icon];
}

/** A trade as a zellige star: falls into place, tilts 22.5° when pressed. */
export function CategoryTile({
  label,
  icon,
  onPress,
  width,
  index = 0,
}: {
  label: string;
  icon: CategoryIconKey | 'all';
  onPress?: () => void;
  width?: number;
  /** Position in the grid, for the staggered entrance. */
  index?: number;
}) {
  const [pressed, setPressed] = useState(false);
  const all = icon === 'all';
  const glyph = all ? LayoutGrid : categoryIcons[icon];
  const fill = all ? colors.card : tileColor[icon];
  const inkIcon = all || fill === zellige.saffron;
  return (
    <PressableScale
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      haptic
      accessibilityLabel={label}
      style={[styles.wrap, width ? { width } : null]}
      scaleTo={0.94}
    >
      <Animated.View entering={starEntering(120 + index * 55)}>
        <StarTile size={70} color={fill} outline={all ? colors.borderStrong : undefined} tilt={pressed ? 1 : 0}>
          {all ? <View style={styles.allFill} /> : null}
          <Icon icon={glyph} size={26} color={inkIcon ? 'ink' : 'white'} strokeWidth={2.1} />
        </StarTile>
      </Animated.View>
      <Text variant="label" align="center" numberOfLines={2} style={styles.label}>
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 6 },
  allFill: { position: 'absolute', width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card },
  label: { minHeight: 32, fontSize: 12.5 },
});
