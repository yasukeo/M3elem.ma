import { Children, isValidElement, type ReactNode } from 'react';
import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';

import { useIsRTL, useSoftFlip } from '@/i18n/direction';
import {
  ARABIC_LINE_HEIGHT_SCALE,
  colors,
  fontFamily,
  hasArabic,
  variants,
  type ColorToken,
  type FontRole,
  type FontWeight,
  type TextVariant,
} from '@/theme';

export type TextProps = Omit<RNTextProps, 'role'> & {
  variant?: TextVariant;
  color?: ColorToken;
  weight?: FontWeight;
  align?: 'auto' | 'start' | 'center' | 'end';
  uppercase?: boolean;
  /** LTR content (phone / plate numbers, logo): LTR writing direction and the Latin face. */
  ltr?: boolean;
  /** Override the variant's face: 'display' = Unbounded, 'body' = Onest (Arabic always Readex Pro). */
  face?: FontRole;
};

function plainText(node: ReactNode): string {
  let out = '';
  Children.forEach(node, (child) => {
    if (typeof child === 'string' || typeof child === 'number') out += String(child);
    else if (isValidElement<{ children?: ReactNode }>(child)) out += plainText(child.props.children);
  });
  return out;
}

/**
 * The only Text the app uses. Picks Unbounded / Onest, or Readex Pro for Arabic
 * (per UI language *and* per string, so "العربية" renders right inside a French UI),
 * keeps Arabic un-letter-spaced, and aligns to the logical start in both RTL modes.
 */
export function Text({
  variant = 'body',
  color = 'ink',
  weight,
  align = 'auto',
  uppercase,
  ltr,
  face,
  style,
  children,
  ...rest
}: TextProps) {
  const isRTL = useIsRTL();
  const soft = useSoftFlip();
  const spec = variants[variant];
  // `ltr` content (logo, initials, plates, phone numbers) keeps the Latin face unless it holds Arabic glyphs.
  const arabic = hasArabic(plainText(children)) || (isRTL && !ltr);
  const w = weight ?? spec.weight;

  const rtlText = isRTL && !ltr;
  // Soft mode: native text engine doesn't know we're RTL → align explicitly.
  // Native mode: 'auto' (natural) already follows the layout direction.
  // Prefer aligning containers (alignItems) over align="end" for single lines.
  let textAlign: TextStyle['textAlign'];
  if (align === 'center') textAlign = 'center';
  else if (align === 'end') textAlign = rtlText ? 'left' : 'right';
  else if (soft) textAlign = rtlText ? 'right' : 'left';
  else textAlign = 'auto';

  return (
    <RNText
      allowFontScaling
      maxFontSizeMultiplier={1.4}
      {...rest}
      style={[
        {
          fontFamily: fontFamily(arabic ? 'arabic' : 'latin', w, face ?? spec.role),
          fontSize: spec.size,
          lineHeight: Math.round(spec.lineHeight * (arabic ? ARABIC_LINE_HEIGHT_SCALE : 1)),
          letterSpacing: arabic ? 0 : spec.tracking,
          color: colors[color],
          textAlign,
          writingDirection: ltr ? 'ltr' : isRTL ? 'rtl' : 'ltr',
          textTransform: uppercase && !arabic ? 'uppercase' : 'none',
        },
        style,
      ]}
    >
      {children}
    </RNText>
  );
}
