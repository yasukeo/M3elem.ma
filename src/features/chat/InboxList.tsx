import { router } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { TAB_BAR_SPACE } from '@/components/FloatingTabBar';
import { EmptyState, Text } from '@/components/ui';
import { useConversations } from '@/data/queries';
import { useL10n } from '@/i18n/useL10n';
import { colors, space } from '@/theme';

import { ConversationRow } from './ConversationRow';
import { chatTones, type ChatTone } from './tone';

type Empty = { icon: LucideIcon; title: string; body: string; actionLabel?: string; onAction?: () => void };

/** Inbox for one side: client threads (light) or pro threads (night). */
export function InboxList({ asPro, tone, title, empty }: { asPro: boolean; tone: ChatTone; title: string; empty: Empty }) {
  const l = useL10n();
  const t = chatTones[tone];
  const { data = [], refetch, isRefetching, isLoading } = useConversations();
  const list = data.filter((c) => c.asPro === asPro);
  // "Today" boundary fixed when the screen opens (keeps render pure).
  const [now] = useState(() => new Date());
  const unread = list.reduce((n, c) => n + c.unread, 0);

  return (
    <FlatList
      data={list}
      keyExtractor={(c) => c.bookingId}
      contentContainerStyle={[styles.content, list.length === 0 && styles.grow]}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} tintColor={colors[tone === 'night' ? 'white' : 'primary']} />}
      ItemSeparatorComponent={() => <View style={styles.sep} />}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text variant="title" color={t.text} accessibilityRole="header">
            {title}
          </Text>
          {unread ? (
            <Text variant="label" weight={600} color={tone === 'night' ? 'accent' : 'primary'}>
              {l.t('chat.unread', { count: unread })}
            </Text>
          ) : null}
        </View>
      }
      ListEmptyComponent={isLoading ? undefined : <EmptyState tone={tone} {...empty} />}
      renderItem={({ item, index }) => (
        <ConversationRow
          conversation={item}
          tone={tone}
          index={index}
          now={now}
          onPress={() => router.push({ pathname: '/chat/[bookingId]', params: { bookingId: item.bookingId, mode: asPro ? 'pro' : 'client' } })}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 18, paddingBottom: TAB_BAR_SPACE },
  grow: { flexGrow: 1 },
  header: { paddingTop: space.lg, paddingBottom: space.lg, gap: 2 },
  sep: { height: space.sm + 2 },
});
