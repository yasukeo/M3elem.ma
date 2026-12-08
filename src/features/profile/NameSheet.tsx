import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, showToast, Text, TextField } from '@/components/ui';
import { useUpdateMyProfile } from '@/data/queries';
import { useL10n } from '@/i18n/useL10n';
import { colors, radii, space } from '@/theme';

/** Bottom sheet to set the first and last name shown to pros and on reviews. */
export function NameSheet({ visible, initial, onClose }: { visible: boolean; initial: { firstName: string; lastName: string }; onClose: () => void }) {
  const l = useL10n();
  const insets = useSafeAreaInsets();
  const update = useUpdateMyProfile();
  const [first, setFirst] = useState(initial.firstName);
  const [last, setLast] = useState(initial.lastName);

  const save = async () => {
    try {
      await update.mutateAsync({ firstName: first, lastName: last });
      showToast(l.t('profile.saved'));
      onClose();
    } catch {
      showToast(l.t('profile.saveError'));
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      onShow={() => {
        setFirst(initial.firstName);
        setLast(initial.lastName);
      }}
    >
      <KeyboardAvoidingView style={styles.wrap} behavior="padding">
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={l.t('common.close')} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + space.lg }]}>
          <Text variant="h2">{l.t('profile.nameTitle')}</Text>
          <Text variant="small" color="muted">
            {l.t('profile.nameBody')}
          </Text>
          <TextField label={l.t('profile.firstName')} value={first} onChangeText={setFirst} maxLength={40} />
          <TextField label={l.t('profile.lastName')} value={last} onChangeText={setLast} maxLength={40} />
          <Button label={l.t('profile.save')} fullWidth disabled={first.trim().length === 0} loading={update.isPending} onPress={() => void save()} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.scrim },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: radii.sheet, borderTopRightRadius: radii.sheet, padding: space.xl, gap: space.md },
});
