import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radii, screenPadding, shadows, space } from '@/theme';

import { Button } from './Button';
import { Icon } from './Icon';
import { Text } from './Text';

export function Card({ children, style, elevated }: { children: ReactNode; style?: StyleProp<ViewStyle>; elevated?: boolean }) {
  return <View style={[styles.card, elevated ? shadows.md : null, style]}>{children}</View>;
}

export function Divider({ inset = 0 }: { inset?: number }) {
  return <View style={[styles.divider, { marginStart: inset }]} />;
}

/** "Près de chez vous ········ Voir tout" */
export function SectionHeader({
  title,
  actionLabel,
  onAction,
  padded = true,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  padded?: boolean;
}) {
  return (
    <View style={[styles.sectionHeader, padded && { paddingHorizontal: screenPadding }]}>
      <Text variant="h2" style={styles.flex} numberOfLines={1} accessibilityRole="header">
        {title}
      </Text>
      {actionLabel ? (
        <Pressable onPress={onAction} hitSlop={12} accessibilityRole="link">
          <Text variant="smallStrong" weight={700} color="primary">
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  actionLabel,
  onAction,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Icon icon={icon} size={30} color="primary" />
      </View>
      <Text variant="h2" align="center">
        {title}
      </Text>
      <Text variant="body" color="muted" align="center" style={styles.emptyBody}>
        {body}
      </Text>
      {actionLabel ? <Button label={actionLabel} onPress={onAction} size="md" style={styles.emptyBtn} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  divider: { height: StyleSheet.hairlineWidth * 2, backgroundColor: colors.border },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginBottom: space.md },
  empty: { alignItems: 'center', paddingHorizontal: space.xxxl, paddingVertical: space.huge, gap: space.sm },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: radii.tile,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.sm,
  },
  emptyBody: { maxWidth: 300 },
  emptyBtn: { marginTop: space.lg },
});
