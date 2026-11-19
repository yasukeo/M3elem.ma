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
import { StyleSheet, View } from 'react-native';

import type { CategoryIconKey } from '@/data/types';
import { colors, radii, space } from '@/theme';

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

export function CategoryTile({
  label,
  icon,
  onPress,
  variant = 'default',
  width,
}: {
  label: string;
  icon: CategoryIconKey | 'all';
  onPress?: () => void;
  variant?: 'default' | 'dark';
  width?: number;
}) {
  const dark = variant === 'dark';
  const glyph = icon === 'all' ? LayoutGrid : categoryIcons[icon];
  return (
    <PressableScale onPress={onPress} haptic accessibilityLabel={label} style={[styles.wrap, width ? { width } : null]} scaleTo={0.94}>
      <View style={[styles.tile, dark ? styles.tileDark : styles.tileLight]}>
        <Icon icon={glyph} size={26} color={dark ? 'white' : 'primary'} strokeWidth={1.9} />
      </View>
      <Text variant="label" align="center" numberOfLines={2} style={styles.label}>
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: space.sm },
  tile: {
    width: '100%',
    aspectRatio: 1,
    maxWidth: 84,
    borderRadius: radii.tile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLight: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  tileDark: { backgroundColor: colors.ink },
  label: { minHeight: 36 },
});
