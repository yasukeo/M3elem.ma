import { StatusBar } from 'expo-status-bar';
import { MessageSquare } from 'lucide-react-native';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { InboxList } from '@/features/chat/InboxList';
import { useL10n } from '@/i18n/useL10n';
import { colors } from '@/theme';

export default function ProMessages() {
  const l = useL10n();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar style="light" />
      <InboxList
        asPro
        tone="night"
        title={l.t('proMode.tabMessages')}
        empty={{ icon: MessageSquare, title: l.t('chat.emptyProTitle'), body: l.t('chat.emptyProBody') }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.night },
});
