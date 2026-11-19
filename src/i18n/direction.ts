/**
 * Layout direction (RTL) handling.
 *
 * Two modes:
 *  - **Native RTL** (dev builds & store builds): `I18nManager.forceRTL()` + app reload. Everything native
 *    (scroll views, navigation gestures, text) flips properly. This is the production path.
 *  - **Soft RTL** (Expo Go, which resets native RTL on every launch): the root view gets `direction: 'rtl'`
 *    so Yoga mirrors every flex row / start / end, and a few components (HList, Text) compensate for
 *    native pieces that don't follow Yoga. Language switches are live, no reload.
 *
 * Components should never read `I18nManager.isRTL` directly — use `useIsRTL()` / `useSoftFlip()`.
 */
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Updates from 'expo-updates';
import { DevSettings, I18nManager, Platform } from 'react-native';

import { saveSettings, useSettings } from '@/stores/settings';

import { detectDeviceLanguage, i18n } from './index';
import { isRTLLanguage, type Language } from './languages';

export const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

/** Native RTL can be toggled (and survives reload) only outside Expo Go and web. */
const canForceNativeRTL = !isExpoGo && Platform.OS !== 'web';

export function useLanguage(): Language {
  return useSettings((s) => s.language) ?? detectDeviceLanguage();
}

export function useIsRTL(): boolean {
  return isRTLLanguage(useLanguage());
}

/** True when the app direction differs from the native one (Soft RTL / Soft LTR in Expo Go). */
export function useSoftFlip(): boolean {
  return useIsRTL() !== I18nManager.isRTL;
}

async function reloadApp(): Promise<void> {
  try {
    if (__DEV__) {
      DevSettings.reload();
      return;
    }
    await Updates.reloadAsync();
  } catch {
    DevSettings.reload();
  }
}

/**
 * Call once at startup (after settings hydration).
 * @returns true if the app is about to reload to apply the native direction.
 */
export async function syncNativeDirection(language: Language): Promise<boolean> {
  const wantRTL = isRTLLanguage(language);
  if (!canForceNativeRTL || wantRTL === I18nManager.isRTL) return false;

  // Already tried to force this direction and it didn't stick (e.g. RTL disabled): stay in soft mode.
  if (useSettings.getState().forcedRTL === wantRTL) return false;

  I18nManager.allowRTL(wantRTL);
  I18nManager.forceRTL(wantRTL);
  await saveSettings({ forcedRTL: wantRTL });
  await reloadApp();
  return true;
}

/**
 * Switch the UI language. Live everywhere, except a direction change in a native build,
 * which persists the choice then reloads the app.
 * @returns 'reload' when a reload was triggered.
 */
export async function changeLanguage(language: Language): Promise<'live' | 'reload'> {
  const wantRTL = isRTLLanguage(language);
  await saveSettings({ language });
  await i18n.changeLanguage(language);

  if (canForceNativeRTL && wantRTL !== I18nManager.isRTL) {
    I18nManager.allowRTL(wantRTL);
    I18nManager.forceRTL(wantRTL);
    await saveSettings({ forcedRTL: wantRTL });
    await reloadApp();
    return 'reload';
  }
  return 'live';
}
