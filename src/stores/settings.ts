import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { isLanguage, type Language } from '@/i18n/languages';

const STORAGE_KEY = 'hrayfi.settings.v1';

type Persisted = {
  language: Language | null;
  hasOnboarded: boolean;
  /** Last direction we asked the native layer to force — avoids reload loops. */
  forcedRTL: boolean | null;
  favorites: string[];
};

type SettingsState = Persisted & {
  hydrated: boolean;
};

const initial: Persisted = {
  language: null,
  hasOnboarded: false,
  forcedRTL: null,
  favorites: [],
};

export const useSettings = create<SettingsState>()(() => ({ ...initial, hydrated: false }));

function snapshot(): Persisted {
  const { language, hasOnboarded, forcedRTL, favorites } = useSettings.getState();
  return { language, hasOnboarded, forcedRTL, favorites };
}

/** Update + persist. Await it before reloading the app so nothing is lost. */
export async function saveSettings(patch: Partial<Persisted>): Promise<void> {
  useSettings.setState(patch);
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot()));
  } catch {
    // Storage can fail on a full disk; the in-memory state is still correct.
  }
}

export async function hydrateSettings(): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Persisted>;
      useSettings.setState({
        language: isLanguage(parsed.language) ? parsed.language : null,
        hasOnboarded: parsed.hasOnboarded === true,
        forcedRTL: typeof parsed.forcedRTL === 'boolean' ? parsed.forcedRTL : null,
        favorites: Array.isArray(parsed.favorites) ? parsed.favorites.filter((x) => typeof x === 'string') : [],
      });
    }
  } catch {
    // Corrupt storage: start fresh.
  } finally {
    useSettings.setState({ hydrated: true });
  }
}

export function toggleFavorite(proId: string): void {
  const { favorites } = useSettings.getState();
  const next = favorites.includes(proId) ? favorites.filter((id) => id !== proId) : [...favorites, proId];
  void saveSettings({ favorites: next });
}
