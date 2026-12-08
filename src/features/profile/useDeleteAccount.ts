import { router } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { showToast } from '@/components/ui';
import { repo } from '@/data/queries';
import { useL10n } from '@/i18n/useL10n';
import { serverErrorCode } from '@/lib/errors';
import { signOut } from '@/stores/auth';
import { saveSettings } from '@/stores/settings';

/** Asks twice, then deletes the account and everything it owns (server side). */
export function useDeleteAccount() {
  const l = useL10n();
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      await repo.deleteAccount();
      await saveSettings({ mode: 'client' });
      await signOut();
      showToast(l.t('account.deleted'));
      router.replace('/(tabs)');
    } catch (e) {
      showToast(serverErrorCode(e) === 'active_jobs' ? l.t('account.errActiveJobs') : l.t('account.errDelete'));
    } finally {
      setBusy(false);
    }
  };

  const ask = () =>
    Alert.alert(l.t('account.deleteTitle'), l.t('account.deleteBody'), [
      { text: l.t('tracking.keep'), style: 'cancel' },
      { text: l.t('account.deleteConfirm'), style: 'destructive', onPress: () => void run() },
    ]);

  return { ask, busy };
}
