import { Platform } from 'react-native';
import type { MapStyleElement } from 'react-native-maps';

import { mapColors } from '@/theme';

/**
 * Calm, low-noise basemap so markers carry the color.
 * Android (Google Maps) honours the full style; iOS in Expo Go only has Apple Maps,
 * where we use the built-in "mutedStandard" type and hide POIs instead.
 */
export const googleMapStyle: MapStyleElement[] = [
  { elementType: 'geometry', stylers: [{ color: mapColors.land }] },
  { elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: mapColors.label }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: mapColors.land }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', stylers: [{ visibility: 'on' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: mapColors.park }] },
  { featureType: 'poi.park', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: mapColors.road }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: mapColors.roadStroke }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: mapColors.road }] },
  { featureType: 'road.local', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'administrative', elementType: 'geometry', stylers: [{ visibility: 'off' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: mapColors.water }] },
  { featureType: 'water', elementType: 'labels', stylers: [{ visibility: 'off' }] },
];

/** Props shared by every MapView in the app. */
export const baseMapProps = {
  customMapStyle: Platform.OS === 'android' ? googleMapStyle : undefined,
  mapType: Platform.OS === 'ios' ? ('mutedStandard' as const) : ('standard' as const),
  showsPointsOfInterests: false,
  showsBuildings: false,
  showsCompass: false,
  showsTraffic: false,
  showsIndoors: false,
  toolbarEnabled: false,
  pitchEnabled: false,
  rotateEnabled: false,
  showsMyLocationButton: false,
};
