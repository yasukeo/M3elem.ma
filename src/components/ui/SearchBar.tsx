import { Search } from 'lucide-react-native';
import type { ComponentRef, Ref } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { useIsRTL, useSoftFlip } from '@/i18n/direction';
import { colors, fontFamily, radii, shadows, space } from '@/theme';

import { Icon } from './Icon';

export function SearchBar({
  style,
  inputRef,
  ...props
}: TextInputProps & { inputRef?: Ref<ComponentRef<typeof TextInput>> }) {
  const isRTL = useIsRTL();
  const soft = useSoftFlip();
  return (
    <View style={[styles.wrap, style]}>
      <Icon icon={Search} size={20} color="muted" />
      <TextInput
        ref={inputRef}
        placeholderTextColor={colors.muted}
        returnKeyType="search"
        autoCorrect={false}
        clearButtonMode="while-editing"
        {...props}
        style={[
          styles.input,
          {
            fontFamily: fontFamily(isRTL ? 'arabic' : 'latin', 500),
            textAlign: soft ? (isRTL ? 'right' : 'left') : undefined,
            writingDirection: isRTL ? 'rtl' : 'ltr',
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    height: 56,
    paddingHorizontal: space.lg + 2,
    borderRadius: radii.input,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  input: { flex: 1, height: '100%', fontSize: 15, color: colors.ink, paddingVertical: 0 },
});
