import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Check, ChevronLeft, ClipboardCheck, Phone, ShieldCheck, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Linking, Modal, Pressable, RefreshControl, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ArchFrame } from '@/components/brand/ArchFrame';
import { Button, EmptyState, IconButton, SegmentedControl, showToast, Text } from '@/components/ui';
import { useIsAdmin, useReviewVerification, useVerificationPhotoUrls, useVerificationRequests } from '@/data/queries';
import type { VerificationRequest, VerificationStatus } from '@/data/types';
import { useIsRTL } from '@/i18n/direction';
import { useL10n } from '@/i18n/useL10n';
import { serverErrorCode } from '@/lib/errors';
import { formatClock, formatDay, initials } from '@/lib/format';
import { colors, fontFamily, radii, space } from '@/theme';

/** Staff tool: compare the CIN photos with the selfie, then approve or decline with a reason. */
export default function AdminVerifications() {
  const l = useL10n();
  const isAdmin = useIsAdmin();
  const [status, setStatus] = useState<VerificationStatus>('pending');
  const { data = [], refetch, isRefetching, isLoading } = useVerificationRequests(status);
  const paths = useMemo(() => data.flatMap((r) => [r.frontPath, r.backPath, r.selfiePath]), [data]);
  const { data: urls = {} } = useVerificationPhotoUrls(paths);
  const [viewer, setViewer] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<VerificationRequest | null>(null);
  const review = useReviewVerification();

  const act = async (r: VerificationRequest, approve: boolean, reason?: string) => {
    try {
      await review.mutateAsync({ id: r.id, approve, reason });
      showToast(l.t(approve ? 'admin.approvedToast' : 'admin.rejectedToast'));
      setRejecting(null);
    } catch (e) {
      const code = serverErrorCode(e);
      showToast(code === 'own_listing' ? l.t('admin.errOwnListing') : code === 'reason_required' ? l.t('admin.errReason') : l.t('admin.errGeneric'));
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <IconButton icon={ChevronLeft} label={l.t('common.back')} directional size={46} onPress={() => router.back()} />
        <Text variant="h1" style={styles.flex} numberOfLines={1} accessibilityRole="header">
          {l.t('admin.title')}
        </Text>
      </View>
      <View style={styles.segments}>
        <SegmentedControl
          value={status}
          onChange={setStatus}
          segments={[
            { value: 'pending', label: l.t('admin.pending') },
            { value: 'approved', label: l.t('admin.approved') },
            { value: 'rejected', label: l.t('admin.rejected') },
          ]}
        />
      </View>
      {!isAdmin && !isLoading ? (
        <EmptyState icon={ShieldCheck} title={l.t('admin.emptyTitle')} body={l.t('admin.errGeneric')} />
      ) : (
        <FlatList
          data={data}
          keyExtractor={(r) => r.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
          ItemSeparatorComponent={() => <View style={styles.sep} />}
          ListEmptyComponent={isLoading ? undefined : <EmptyState icon={ClipboardCheck} title={l.t('admin.emptyTitle')} body={l.t('admin.emptyBody')} />}
          renderItem={({ item, index }) => (
            <RequestCard
              request={item}
              index={index}
              urls={urls}
              busy={review.isPending}
              onOpen={setViewer}
              onApprove={() => void act(item, true)}
              onReject={() => setRejecting(item)}
            />
          )}
        />
      )}

      <RejectSheet request={rejecting} busy={review.isPending} onClose={() => setRejecting(null)} onSend={(reason) => rejecting && void act(rejecting, false, reason)} />

      <Modal visible={!!viewer} transparent animationType="fade" onRequestClose={() => setViewer(null)} statusBarTranslucent>
        <View style={styles.viewer}>
          {viewer ? <Image source={{ uri: viewer }} style={styles.flex} contentFit="contain" /> : null}
          <View style={styles.viewerClose}>
            <IconButton icon={X} label={l.t('common.close')} variant="glass" size={46} onPress={() => setViewer(null)} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function RequestCard({
  request: r,
  index,
  urls,
  busy,
  onOpen,
  onApprove,
  onReject,
}: {
  request: VerificationRequest;
  index: number;
  urls: Record<string, string>;
  busy: boolean;
  onOpen: (uri: string) => void;
  onApprove: () => void;
  onReject: () => void;
}) {
  const l = useL10n();
  const sent = new Date(r.submittedAt);
  const shots: { key: string; label: string; path: string }[] = [
    { key: 'front', label: l.t('admin.front'), path: r.frontPath },
    { key: 'back', label: l.t('admin.back'), path: r.backPath },
    { key: 'selfie', label: l.t('admin.selfie'), path: r.selfiePath },
  ];

  return (
    <Animated.View entering={FadeInDown.delay(Math.min(index, 6) * 60).duration(450)} style={styles.card}>
      <View style={styles.who}>
        <ArchFrame width={48} height={58} seed={r.proId} initials={initials(r.firstName, r.lastName)} bottomRadius={12} fontSize={15} />
        <View style={styles.flex}>
          <Text variant="h3" numberOfLines={1}>
            {r.firstName} {r.lastName}
          </Text>
          <Text variant="small" color="muted" numberOfLines={1}>
            {l.categoryName(r.categorySlug)} · {l.areaLabel(r.areaKey)}
          </Text>
          <Text variant="caption" weight={500} color="subtle">
            {l.t('admin.submitted', { day: formatDay(sent, l.lang), time: formatClock(sent) })}
          </Text>
        </View>
        {r.phone ? <IconButton icon={Phone} label={`${l.t('admin.phone')} ${r.phone}`} variant="soft" size={44} onPress={() => void Linking.openURL(`tel:${r.phone}`)} /> : null}
      </View>

      <View style={styles.cinRow}>
        <Text variant="label" color="muted">
          {l.t('admin.cin')}
        </Text>
        <Text variant="h2" ltr style={styles.cin}>
          {r.cinNumber}
        </Text>
      </View>

      <View style={styles.shots}>
        {shots.map((s) => {
          const uri = urls[s.path];
          return (
            <Pressable key={s.key} style={styles.shot} onPress={() => uri && onOpen(uri)} accessibilityRole="imagebutton" accessibilityLabel={s.label}>
              {uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}
              <View style={styles.shotLabel}>
                <Text variant="caption" weight={700} color="white">
                  {s.label}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {r.status === 'pending' ? (
        <>
          <Text variant="small" color="muted">
            {l.t('admin.checklist')}
          </Text>
          <View style={styles.actions}>
            <Button label={l.t('admin.reject')} variant="outline" iconStart={X} onPress={onReject} disabled={busy} style={styles.flex} />
            <Button label={l.t('admin.approve')} iconStart={Check} onPress={onApprove} loading={busy} style={styles.flex} />
          </View>
        </>
      ) : r.rejectionReason ? (
        <Text variant="small" color="danger">
          {l.t('admin.reason', { reason: r.rejectionReason })}
        </Text>
      ) : null}
    </Animated.View>
  );
}

function RejectSheet({ request, busy, onClose, onSend }: { request: VerificationRequest | null; busy: boolean; onClose: () => void; onSend: (reason: string) => void }) {
  const l = useL10n();
  const isRTL = useIsRTL();
  const insets = useSafeAreaInsets();
  const [reason, setReason] = useState('');
  return (
    <Modal visible={!!request} transparent animationType="slide" onRequestClose={onClose} onShow={() => setReason('')}>
      <KeyboardAvoidingView style={styles.sheetWrap} behavior="padding">
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={l.t('common.close')} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + space.lg }]}>
          <Text variant="h2">{l.t('admin.rejectTitle')}</Text>
          <TextInput
            value={reason}
            onChangeText={setReason}
            placeholder={l.t('admin.rejectPlaceholder')}
            placeholderTextColor={colors.subtle}
            multiline
            maxLength={300}
            autoFocus
            accessibilityLabel={l.t('admin.rejectTitle')}
            style={[styles.reason, { fontFamily: fontFamily(isRTL ? 'arabic' : 'latin', 500), textAlign: isRTL ? 'right' : 'left' }]}
          />
          <Button label={l.t('admin.rejectSend')} variant="dark" fullWidth disabled={reason.trim().length < 3} loading={busy} onPress={() => onSend(reason.trim())} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: 16, paddingTop: space.sm },
  segments: { paddingHorizontal: 18, paddingVertical: space.md },
  list: { paddingHorizontal: 18, paddingBottom: space.huge, flexGrow: 1 },
  sep: { height: space.md },
  card: { backgroundColor: colors.card, borderRadius: radii.card, padding: space.lg, gap: space.md },
  who: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  cinRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', backgroundColor: colors.background, borderRadius: radii.tile, paddingHorizontal: space.lg, paddingVertical: space.md },
  cin: { letterSpacing: 2 },
  shots: { flexDirection: 'row', gap: space.sm },
  shot: { flex: 1, aspectRatio: 0.8, borderRadius: radii.md, overflow: 'hidden', backgroundColor: colors.fill },
  shotLabel: { position: 'absolute', bottom: 6, start: 6, backgroundColor: colors.scrim, borderRadius: radii.pill, paddingHorizontal: space.sm, paddingVertical: 2 },
  actions: { flexDirection: 'row', gap: space.md },
  viewer: { flex: 1, backgroundColor: colors.night },
  viewerClose: { position: 'absolute', top: 56, end: 16 },
  sheetWrap: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.scrim },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: radii.sheet, borderTopRightRadius: radii.sheet, padding: space.xl, gap: space.lg },
  reason: { minHeight: 110, borderRadius: radii.tile, backgroundColor: colors.background, padding: space.lg, fontSize: 16, color: colors.ink, textAlignVertical: 'top' },
});
