import { create } from 'zustand';

import { userAreaKey, userLocation } from '@/data/mock/areas';
import type { LatLng } from '@/lib/geo';

/**
 * The user's search position. Phase 1 pins it to Agdal so the Rabat/Témara mock
 * data makes sense wherever you test from; phase 2 reads expo-location and
 * reverse-geocodes the neighbourhood.
 */
type LocationState = {
  coords: LatLng;
  areaKey: string;
  setLocation: (coords: LatLng, areaKey: string) => void;
};

export const useUserLocation = create<LocationState>()((set) => ({
  coords: userLocation,
  areaKey: userAreaKey,
  setLocation: (coords, areaKey) => set({ coords, areaKey }),
}));
