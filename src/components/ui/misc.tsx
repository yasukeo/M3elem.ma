import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { StarTile } from '@/components/brand/StarTile';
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
  tone = 'light',
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
  /** On the pro mode night background. */
  tone?: 'light' | 'night';
}) {
  const night = tone === 'night';
  return (
    <View style={styles.empty}>
      <StarTile size={84} color={night ? colors.nightCard : colors.primarySoft} style={styles.emptyIcon} spin>
        <Icon icon={icon} size={30} color={night ? 'white' : 'primary'} />
      </StarTile>
      <Text variant="h2" align="center" color={night ? 'white' : 'ink'}>
        {title}
      </Text>
      <Text variant="body" color={night ? 'nightMuted' : 'muted'} align="center" style={styles.emptyBody}>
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
  },
  divider: { height: StyleSheet.hairlineWidth * 2, backgroundColor: colors.border },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginBottom: space.md },
  empty: { alignItems: 'center', paddingHorizontal: space.xxxl, paddingVertical: space.huge, gap: space.sm },
  emptyIcon: { marginBottom: space.sm },
  emptyBody: { maxWidth: 300 },
  emptyBtn: { marginTop: space.lg },
});
