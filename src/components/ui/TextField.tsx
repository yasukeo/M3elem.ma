import { StyleSheet, TextInput, View, type KeyboardTypeOptions } from 'react-native';

import { useIsRTL } from '@/i18n/direction';
import { colors, fontFamily, radii, space } from '@/theme';

import { Text } from './Text';

/** Labelled input that follows the UI language's script and direction. */
export function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  multiline,
  maxLength,
  keyboardType,
  ltr,
  error,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  multiline?: boolean;
  maxLength?: number;
  keyboardType?: KeyboardTypeOptions;
  /** Numbers, phone numbers: always typed left-to-right. */
  ltr?: boolean;
  error?: boolean;
}) {
  const isRTL = useIsRTL();
  const rtl = isRTL && !ltr;
  return (
    <View style={styles.field}>
      <Text variant="label" color="muted">
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.subtle}
        multiline={multiline}
        maxLength={maxLength}
        keyboardType={keyboardType}
        accessibilityLabel={label}
        textAlignVertical={multiline ? 'top' : 'center'}
        style={[
          styles.input,
          multiline ? styles.multi : null,
          error ? styles.error : null,
          {
            fontFamily: fontFamily(isRTL && !ltr ? 'arabic' : 'latin', 500),
            textAlign: rtl ? 'right' : 'left',
            writingDirection: rtl ? 'rtl' : 'ltr',
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: space.sm },
  input: {
    minHeight: 56,
    borderRadius: radii.input,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    fontSize: 15,
    color: colors.ink,
  },
  multi: { minHeight: 140 },
  error: { borderColor: colors.danger },
});
