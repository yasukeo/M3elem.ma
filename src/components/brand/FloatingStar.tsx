import { useEffect } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';

import { StarTile } from './StarTile';

/** A small zellige star that bobs and turns in place — decoration around heroes. */
export function FloatingStar({
  size,
  color,
  outline,
  delay = 0,
  style,
}: {
  size: number;
  color: string;
  outline?: string;
  delay?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withDelay(delay, withRepeat(withTiming(1, { duration: 2500, easing: Easing.inOut(Easing.sin) }), -1, true)));
  }, [delay, t]);
  const anim = useAnimatedStyle(() => ({ transform: [{ translateY: -10 * t.value }, { rotate: `${45 * t.value}deg` }] }));
  return (
    <Animated.View style={[{ position: 'absolute' }, style, anim]} pointerEvents="none" accessible={false}>
      <StarTile size={size} color={color} outline={outline} />
    </Animated.View>
  );
}
