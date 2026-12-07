import { router } from 'expo-router';
import { MessageSquare } from 'lucide-react-native';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TAB_BAR_SPACE } from '@/components/FloatingTabBar';
import { EmptyState, Text } from '@/components/ui';
import { useL10n } from '@/i18n/useL10n';
import { colors, screenPadding, space } from '@/theme';

export default function Messages() {
  const l = useL10n();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Text variant="title" style={styles.title} accessibilityRole="header">
        {l.t('messages.title')}
      </Text>
      <EmptyState
        icon={MessageSquare}
        title={l.t('messages.emptyTitle')}
        body={l.t('messages.emptyBody')}
        actionLabel={l.t('bookings.findPro')}
        onAction={() => router.push('/results')}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background, paddingBottom: TAB_BAR_SPACE },
  title: { paddingHorizontal: screenPadding, paddingTop: space.lg, paddingBottom: space.sm },
});
