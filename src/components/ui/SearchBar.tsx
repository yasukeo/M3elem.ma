import { Search, SlidersHorizontal } from 'lucide-react-native';
import type { ComponentRef, Ref } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { useIsRTL, useSoftFlip } from '@/i18n/direction';
import { colors, fontFamily, space } from '@/theme';

import { Icon } from './Icon';
import { PressableScale } from './PressableScale';

/** White pill search field, with an optional round filter button at the end. */
export function SearchBar({
  style,
  inputRef,
  onFilterPress,
  filterLabel,
  ...props
}: TextInputProps & {
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
  onFilterPress?: () => void;
  filterLabel?: string;
}) {
  const isRTL = useIsRTL();
  const soft = useSoftFlip();
  return (
    <View style={[styles.wrap, style]}>
      <Icon icon={Search} size={20} color="muted" strokeWidth={2.3} />
      <TextInput
        ref={inputRef}
        placeholderTextColor={colors.subtle}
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
      {onFilterPress ? (
        <PressableScale onPress={onFilterPress} accessibilityLabel={filterLabel} scaleTo={0.9} style={styles.filter}>
          <Icon icon={SlidersHorizontal} size={19} color="white" strokeWidth={2.3} />
        </PressableScale>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    height: 58,
    paddingStart: space.lg + 2,
    paddingEnd: 6,
    borderRadius: 29,
    backgroundColor: colors.card,
  },
  input: { flex: 1, height: '100%', fontSize: 15, color: colors.ink, paddingVertical: 0 },
  filter: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
});
