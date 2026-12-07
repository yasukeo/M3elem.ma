import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  Keyframe,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

/**
 * The signature shape of "Zellige Pop": a rounded 8-point khatam star, drawn as two
 * rounded squares (one turned 45°). Used for trade tiles, progress steps, the security
 * code digits, the availability knob and the welcome mosaic.
 */
export function StarTile({
  size,
  color,
  outline,
  children,
  style,
  spin,
  tilt,
}: {
  size: number;
  color: string;
  /** Draw only the outline, in this colour. */
  outline?: string;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Slow back-and-forth turn, for decoration. */
  spin?: boolean;
  /** 0 → 1: turns the star 22.5° (press feedback). */
  tilt?: number;
}) {
  const side = size * 0.68;
  const offset = (size - side) / 2;
  const radius = side * 0.28;
  const turn = useSharedValue(0);

  useEffect(() => {
    if (spin) turn.set(withRepeat(withTiming(45, { duration: 6000, easing: Easing.inOut(Easing.cubic) }), -1, true));
  }, [spin, turn]);
  useEffect(() => {
    if (tilt !== undefined) turn.set(withSpring(tilt * 22.5, { damping: 12, stiffness: 220 }));
  }, [tilt, turn]);

  const rotating = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value}deg` }] }));
  const square: ViewStyle = {
    position: 'absolute',
    left: offset,
    top: offset,
    width: side,
    height: side,
    borderRadius: radius,
    ...(outline ? { borderWidth: Math.max(2, size * 0.04), borderColor: outline } : { backgroundColor: color }),
  };

  return (
    <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}>
      <Animated.View style={[StyleSheet.absoluteFill, rotating]} pointerEvents="none">
        <View style={square} />
        <View style={[square, styles.turned]} />
      </Animated.View>
      {children}
    </View>
  );
}

/** Tiles "fall" into place: spin in from -90°, overshoot, settle. */
export function starEntering(delayMs: number) {
  return new Keyframe({
    0: { opacity: 0, transform: [{ scale: 0.3 }, { rotate: '-90deg' }] },
    70: { opacity: 1, transform: [{ scale: 1.08 }, { rotate: '6deg' }], easing: Easing.out(Easing.cubic) },
    100: { opacity: 1, transform: [{ scale: 1 }, { rotate: '0deg' }] },
  })
    .duration(760)
    .delay(delayMs);
}

const styles = StyleSheet.create({
  turned: { transform: [{ rotate: '45deg' }] },
});
