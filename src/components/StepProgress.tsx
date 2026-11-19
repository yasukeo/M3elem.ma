import { Check } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { colors, space } from '@/theme';

import { Icon, Text } from './ui';

const DOT = 30;

/** Confirmée → En route → Sur place → Terminée */
export function StepProgress({ steps, current }: { steps: string[]; current: number }) {
  return (
    <View style={styles.wrap} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: steps.length - 1, now: current, text: steps[current] }}>
      <View style={styles.track}>
        {steps.map((_, i) => {
          const done = i < current;
          const active = i === current;
          return (
            <View key={i} style={[styles.cell, i === steps.length - 1 && styles.last]}>
              <View style={[styles.dot, done ? styles.dotDone : active ? styles.dotActive : styles.dotTodo]}>
                {done ? <Icon icon={Check} size={16} color="white" strokeWidth={3} /> : null}
                {active ? <View style={styles.inner} /> : null}
              </View>
              {i < steps.length - 1 ? <View style={[styles.line, done ? styles.lineDone : styles.lineTodo]} /> : null}
            </View>
          );
        })}
      </View>
      <View style={styles.labels}>
        {steps.map((label, i) => (
          <Text
            key={label}
            variant="label"
            weight={i === current ? 700 : 500}
            color={i === current ? 'primary' : i < current ? 'ink' : 'muted'}
            align="center"
            numberOfLines={1}
            style={styles.label}
          >
            {label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  // Dots sit at the centre of equal columns so they line up with their labels.
  track: { flexDirection: 'row', alignItems: 'center' },
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  last: {},
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  dotDone: { backgroundColor: colors.primary },
  dotActive: { backgroundColor: colors.card, borderWidth: 3, borderColor: colors.primary },
  dotTodo: { backgroundColor: colors.card, borderWidth: 2.5, borderColor: colors.borderStrong },
  inner: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
  // From this dot's centre to the next one's (one column width), mirrored in RTL via `start`.
  line: { position: 'absolute', height: 3, start: '50%', width: '100%', borderRadius: 2 },
  lineDone: { backgroundColor: colors.primary },
  lineTodo: { backgroundColor: colors.border },
  labels: { flexDirection: 'row' },
  label: { flex: 1 },
});
