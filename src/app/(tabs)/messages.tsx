import { router } from 'expo-router';
import { MessageSquare } from 'lucide-react-native';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { InboxList } from '@/features/chat/InboxList';
import { useL10n } from '@/i18n/useL10n';
import { colors } from '@/theme';

export default function Messages() {
  const l = useL10n();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <InboxList
        asPro={false}
        tone="light"
        title={l.t('messages.title')}
        empty={{
          icon: MessageSquare,
          title: l.t('messages.emptyTitle'),
          body: l.t('messages.emptyBody'),
          actionLabel: l.t('bookings.findPro'),
          onAction: () => router.push('/results'),
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
});
