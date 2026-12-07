import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ChevronLeft, MessageCircle, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Keyboard, KeyboardAvoidingView, Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ArchFrame } from '@/components/brand/ArchFrame';
import { StarTile } from '@/components/brand/StarTile';
import { IconButton, showToast, Text } from '@/components/ui';
import { useBooking, useChatPhotoUrls, useConversations, useMarkRead, useMessages, usePro, useSendMessage, repo } from '@/data/queries';
import type { ChatMessage, Conversation } from '@/data/types';
import { Composer } from '@/features/chat/Composer';
import { useOtherName } from '@/features/chat/ConversationRow';
import { MessageBubble } from '@/features/chat/MessageBubble';
import { chatTones, type ChatTone } from '@/features/chat/tone';
import { useKeyboardVisible } from '@/features/chat/useKeyboardVisible';
import { useL10n } from '@/i18n/useL10n';
import { formatDay, initials, isSameDay } from '@/lib/format';
import { colors, radii, space, zellige } from '@/theme';

type Item = { kind: 'message'; message: ChatMessage; last: boolean; animate: boolean } | { kind: 'day'; key: string; label: string };

const GROUP_GAP_MS = 3 * 60_000;
let localSeq = 0;
/** Id for an optimistic bubble until the server answers. */
const newLocalId = () => `local-${Date.now().toString(36)}-${(localSeq++).toString(36)}`;

/**
 * One thread per booking. Client side is light, pro side (mode=pro) is night.
 * The list is inverted: newest message at the bottom, next to the composer.
 */
export default function ChatScreen() {
  const { bookingId, mode } = useLocalSearchParams<{ bookingId: string; mode?: string }>();
  const l = useL10n();
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();

  const { data: inbox = [] } = useConversations();
  const fromInbox = inbox.find((c) => c.bookingId === bookingId);
  const asPro = fromInbox?.asPro ?? mode === 'pro';
  const tone: ChatTone = asPro ? 'night' : 'light';
  const t = chatTones[tone];

  // Header details when the thread isn't in the inbox yet (client side).
  const { data: booking } = useBooking(fromInbox ? undefined : bookingId);
  const { data: pro } = usePro(fromInbox ? undefined : booking?.proId);
  const info: Pick<Conversation, 'asPro' | 'clientFirstName' | 'proFirstName' | 'proLastName' | 'proId' | 'status'> | null = fromInbox
    ? fromInbox
    : pro && booking
      ? { asPro: false, clientFirstName: '', proFirstName: pro.firstName, proLastName: pro.lastName, proId: pro.id, status: booking.status }
      : null;
  const name = useOtherName(info ?? { asPro, clientFirstName: '', proFirstName: '', proLastName: '' });
  const serviceName = fromInbox?.serviceName ?? pro?.services.find((s) => s.id === booking?.serviceId)?.name;
  const serviceLabel = serviceName ? l.tr(serviceName) : '';
  const closed = info?.status === 'cancelled';

  const { data: messages, isLoading } = useMessages(bookingId);
  useMarkRead(bookingId, messages);
  const send = useSendMessage(bookingId ?? '');
  const me = repo.currentUserId();

  // Mount time: only bubbles that arrive after it animate in.
  const [openedAt] = useState(() => Date.now());
  const [viewer, setViewer] = useState<string | null>(null);

  const remotePaths = useMemo(
    () => (messages ?? []).filter((m) => m.imagePath && !m.pending && !m.failed && !m.localImageUri).map((m) => m.imagePath as string),
    [messages],
  );
  const { data: photoUrls = {} } = useChatPhotoUrls(remotePaths);

  const items = useMemo<Item[]>(() => {
    const list = messages ?? [];
    const out: Item[] = [];
    list.forEach((m, i) => {
      const newer = list[i - 1];
      const older = list[i + 1];
      const at = new Date(m.createdAt);
      const last = !newer || newer.senderId !== m.senderId || new Date(newer.createdAt).getTime() - at.getTime() > GROUP_GAP_MS;
      // Drafts pop in once; the server copy that replaces them doesn't animate again.
      const incoming = m.senderId !== me && at.getTime() > openedAt;
      out.push({ kind: 'message', message: m, last, animate: !!m.pending || incoming });
      if (!older || !isSameDay(new Date(older.createdAt), at)) {
        out.push({ kind: 'day', key: `day-${m.id}`, label: dayLabel(at) });
      }
    });
    return out;
    function dayLabel(d: Date) {
      const today = new Date(openedAt);
      const yesterday = new Date(openedAt - 86_400_000);
      const raw = isSameDay(d, today) ? l.t('time.today') : isSameDay(d, yesterday) ? l.t('time.yesterday') : formatDay(d, l.lang);
      return raw.charAt(0).toUpperCase() + raw.slice(1);
    }
  }, [messages, openedAt, l, me]);

  const sendMessage = (message: { body?: string; imageUri?: string }, localId?: string) => send.mutate({ message, localId: localId ?? newLocalId() });

  const retry = (m: ChatMessage) => sendMessage({ body: m.body ?? undefined, imageUri: m.imagePath ?? undefined }, m.id);

  const pickPhoto = async (source: 'camera' | 'library') => {
    const perm = source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showToast(l.t('booking.photoPermission'));
      return;
    }
    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    const uri = result.canceled ? undefined : result.assets[0]?.uri;
    if (uri) sendMessage({ imageUri: uri });
  };

  const askPhoto = () => {
    Keyboard.dismiss();
    Alert.alert(l.t('chat.addPhoto'), undefined, [
      { text: l.t('booking.takePhoto'), onPress: () => void pickPhoto('camera') },
      { text: l.t('booking.fromLibrary'), onPress: () => void pickPhoto('library') },
      { text: l.t('common.close'), style: 'cancel' },
    ]);
  };

  const quickReplies = asPro
    ? [l.t('chat.quickPro1'), l.t('chat.quickPro2'), l.t('chat.quickPro3')]
    : [l.t('chat.quickClient1'), l.t('chat.quickClient2'), l.t('chat.quickClient3')];

  const openDetails = () => {
    if (!bookingId) return;
    if (asPro) router.push({ pathname: '/job/[id]', params: { id: bookingId } });
    else router.push({ pathname: '/tracking/[id]', params: { id: bookingId } });
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors[t.bg] }]} edges={['top']}>
      <StatusBar style={tone === 'night' ? 'light' : 'dark'} />
      {/* Header */}
      <View style={styles.header}>
        <IconButton icon={ChevronLeft} label={l.t('common.back')} directional size={46} variant={tone === 'night' ? 'nightCard' : 'surface'} onPress={() => router.back()} />
        <Pressable onPress={openDetails} style={styles.who} accessibilityRole="button" accessibilityLabel={[name, serviceLabel].filter(Boolean).join(', ')}>
          {asPro ? (
            <StarTile size={44} color={zellige.turquoise}>
              <Text variant="label" face="display" weight={700} color="white" ltr>
                {name.charAt(0).toUpperCase()}
              </Text>
            </StarTile>
          ) : info ? (
            <ArchFrame width={40} height={48} seed={info.proId} initials={initials(info.proFirstName, info.proLastName)} bottomRadius={10} fontSize={13} />
          ) : null}
          <View style={styles.whoText}>
            <Text variant="h3" color={t.text} numberOfLines={1}>
              {info ? name : ''}
            </Text>
            {serviceLabel ? (
              <Text variant="caption" weight={500} color={t.muted} numberOfLines={1}>
                {serviceLabel}
              </Text>
            ) : null}
          </View>
        </Pressable>
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        {isLoading ? (
          <View style={[styles.flex, styles.center]}>
            <ActivityIndicator color={colors[tone === 'night' ? 'white' : 'primary']} />
          </View>
        ) : items.length === 0 ? (
          <View style={[styles.flex, styles.center, styles.empty]}>
            <StarTile size={76} color={colors.primary} spin>
              <MessageCircle size={30} color={colors.white} strokeWidth={2.2} />
            </StarTile>
            <Text variant="h2" color={t.text} align="center">
              {l.t('chat.emptyTitle', { name: info ? name : '' })}
            </Text>
            <Text variant="small" color={t.muted} align="center">
              {asPro ? l.t('chat.emptyBodyPro') : l.t('chat.emptyBodyClient')}
            </Text>
          </View>
        ) : (
          <FlatList
            inverted
            data={items}
            keyExtractor={(it) => (it.kind === 'day' ? it.key : it.message.id)}
            contentContainerStyle={styles.list}
            keyboardDismissMode="interactive"
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) =>
              item.kind === 'day' ? (
                <View style={[styles.day, { backgroundColor: colors[t.surface] }]}>
                  <Text variant="caption" weight={600} color={t.muted}>
                    {item.label}
                  </Text>
                </View>
              ) : (
                <MessageBubble
                  message={item.message}
                  mine={item.message.senderId === me}
                  tone={tone}
                  last={item.last}
                  animate={item.animate}
                  otherName={name}
                  photoUrl={item.message.imagePath ? photoUrls[item.message.imagePath] : undefined}
                  onRetry={() => retry(item.message)}
                  onOpenPhoto={setViewer}
                />
              )
            }
          />
        )}

        {closed ? (
          <View style={[styles.closed, { backgroundColor: colors[t.surface], paddingBottom: insets.bottom + space.md }]}>
            <Text variant="label" weight={500} color={t.muted} align="center">
              {l.t('chat.closed')}
            </Text>
          </View>
        ) : (
          <Composer
            tone={tone}
            quickReplies={quickReplies}
            showQuickReplies={(messages?.length ?? 0) < 6}
            bottomInset={keyboardVisible ? space.md : insets.bottom + space.sm}
            onSend={(text) => sendMessage({ body: text })}
            onPhoto={askPhoto}
          />
        )}
      </KeyboardAvoidingView>

      <Modal visible={!!viewer} transparent animationType="fade" onRequestClose={() => setViewer(null)} statusBarTranslucent>
        <View style={styles.viewer}>
          {viewer ? <Image source={{ uri: viewer }} style={styles.viewerImage} contentFit="contain" accessibilityLabel={l.t('chat.photo')} /> : null}
          <View style={[styles.viewerClose, { top: insets.top + space.sm }]}>
            <IconButton icon={X} label={l.t('common.close')} variant="glass" size={46} onPress={() => setViewer(null)} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: 16, paddingTop: space.sm, paddingBottom: space.md },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48 },
  whoText: { flex: 1, minWidth: 0, gap: 1 },
  list: { paddingHorizontal: 16, paddingVertical: space.md },
  day: { alignSelf: 'center', paddingHorizontal: space.md, paddingVertical: 5, borderRadius: radii.pill, marginVertical: space.md },
  empty: { paddingHorizontal: space.xxl, gap: space.md },
  closed: { paddingTop: space.lg, paddingHorizontal: space.xl, borderTopLeftRadius: radii.hero, borderTopRightRadius: radii.hero },
  viewer: { flex: 1, backgroundColor: colors.night },
  viewerImage: { flex: 1 },
  viewerClose: { position: 'absolute', end: 16 },
});
