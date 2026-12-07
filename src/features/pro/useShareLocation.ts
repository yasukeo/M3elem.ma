import * as Location from 'expo-location';
import { useEffect, useState } from 'react';

import { repo } from '@/data/queries';

export type ShareState = 'off' | 'starting' | 'sharing' | 'denied' | 'error';

/**
 * While `active`, sends the pro's position to Supabase (pro_live_locations → Realtime → client map).
 * Foreground only: Expo Go can't track in the background. That needs a dev build + the
 * background location permission, planned with push notifications.
 */
export function useShareLocation(active: boolean): ShareState {
  const [state, setState] = useState<ShareState>('off');

  useEffect(() => {
    if (!active) return;
    let subscription: Location.LocationSubscription | null = null;
    let cancelled = false;

    (async () => {
      setState('starting');
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (cancelled) return;
      if (!granted) {
        setState('denied');
        return;
      }
      try {
        subscription = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.High, timeInterval: 4000, distanceInterval: 15 },
          (pos) => {
            const speed = pos.coords.speed;
            void repo
              .shareLocation(
                { latitude: pos.coords.latitude, longitude: pos.coords.longitude },
                pos.coords.heading ?? null,
                speed !== null && speed >= 0 ? Math.round(speed * 3.6) : null,
              )
              .then(() => setState('sharing'))
              .catch(() => setState('error'));
          },
        );
        if (cancelled) subscription.remove();
      } catch {
        if (!cancelled) setState('error');
      }
    })();

    return () => {
      cancelled = true;
      subscription?.remove();
      setState('off');
    };
  }, [active]);

  return active ? state : 'off';
}
