import GorhomSheet, { type BottomSheetProps } from '@gorhom/bottom-sheet';
import { forwardRef, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';

import { colors, radii, shadows } from '@/theme';

export { BottomSheetFlatList, BottomSheetScrollView, BottomSheetView } from '@gorhom/bottom-sheet';
export type BottomSheetRef = GorhomSheet;

/** Brand-styled persistent bottom sheet (map results, live tracking). */
export const BottomSheet = forwardRef<GorhomSheet, Omit<BottomSheetProps, 'children'> & { children: ReactNode }>(
  function BottomSheet({ children, backgroundStyle, handleIndicatorStyle, style, ...props }, ref) {
    return (
      <GorhomSheet
        ref={ref}
        enableDynamicSizing={false}
        backgroundStyle={[styles.background, backgroundStyle]}
        handleIndicatorStyle={[styles.handle, handleIndicatorStyle]}
        style={[styles.sheet, style]}
        {...props}
      >
        {children}
      </GorhomSheet>
    );
  },
);

const styles = StyleSheet.create({
  sheet: { ...shadows.lg, borderTopLeftRadius: radii.sheet, borderTopRightRadius: radii.sheet },
  background: { backgroundColor: colors.card, borderTopLeftRadius: radii.sheet, borderTopRightRadius: radii.sheet },
  handle: { backgroundColor: colors.borderStrong, width: 44, height: 5 },
});
