import type { LatLng } from './geo';

/**
 * Driving routes from the public OSRM demo server (free, no key).
 * Fine for development and early testing; switch to a hosted OSRM, Mapbox or Google
 * before launch — the demo server has no uptime guarantee and a fair-use limit.
 */
const OSRM = 'https://router.project-osrm.org/route/v1/driving';

export type Route = { path: LatLng[]; durationMin: number; distanceKm: number };

export async function fetchRoute(from: LatLng, to: LatLng, signal?: AbortSignal): Promise<Route | null> {
  const url = `${OSRM}/${from.longitude},${from.latitude};${to.longitude},${to.latitude}?overview=full&geometries=geojson`;
  try {
    const res = await fetch(url, { signal });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      routes?: { duration: number; distance: number; geometry: { coordinates: [number, number][] } }[];
    };
    const route = json.routes?.[0];
    if (!route) return null;
    return {
      path: route.geometry.coordinates.map(([longitude, latitude]) => ({ latitude, longitude })),
      // City traffic in Rabat: OSRM's free-flow estimate is optimistic.
      durationMin: Math.max(1, Math.round((route.duration / 60) * 1.35)),
      distanceKm: route.distance / 1000,
    };
  } catch {
    return null;
  }
}
