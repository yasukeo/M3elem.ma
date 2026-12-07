import type { Href } from 'expo-router';

/**
 * Pro mode home (src/app/espace-pro/index.tsx). Expo Router serves it at /espace-pro,
 * but the typed-routes generator only lists "/espace-pro/index", hence the cast.
 */
export const PRO_HOME = '/espace-pro' as Href;
