import type { LucideIcon } from 'lucide-react-native';

import { useIsRTL } from '@/i18n/direction';
import { colors, type ColorToken } from '@/theme';

export type IconProps = {
  icon: LucideIcon;
  size?: number;
  color?: ColorToken;
  strokeWidth?: number;
  /** Mirror in RTL (arrows, chevrons, "send"…). */
  directional?: boolean;
  fill?: ColorToken;
};

export function Icon({ icon: Glyph, size = 22, color = 'ink', strokeWidth = 2, directional, fill }: IconProps) {
  const isRTL = useIsRTL();
  return (
    <Glyph
      size={size}
      color={colors[color]}
      strokeWidth={strokeWidth}
      fill={fill ? colors[fill] : 'none'}
      style={directional && isRTL ? { transform: [{ scaleX: -1 }] } : undefined}
    />
  );
}
