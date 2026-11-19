export type LatLng = { latitude: number; longitude: number };

const R = 6371; // km

/** Great-circle distance in km. */
export function distanceKm(a: LatLng, b: LatLng): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Cumulative distance (km) at each vertex of a polyline. */
export function cumulativeLengths(path: LatLng[]): number[] {
  const out: number[] = [0];
  for (let i = 1; i < path.length; i++) {
    out.push((out[i - 1] ?? 0) + distanceKm(path[i - 1] as LatLng, path[i] as LatLng));
  }
  return out;
}

/** Point at `progress` (0–1) along a polyline, plus the remaining sub-path. */
export function pointAlong(path: LatLng[], cumulative: number[], progress: number): { point: LatLng; index: number } {
  const total = cumulative[cumulative.length - 1] ?? 0;
  const target = Math.min(Math.max(progress, 0), 1) * total;
  for (let i = 1; i < path.length; i++) {
    const end = cumulative[i] ?? 0;
    if (end >= target) {
      const start = cumulative[i - 1] ?? 0;
      const segment = end - start || 1;
      const f = (target - start) / segment;
      const a = path[i - 1] as LatLng;
      const b = path[i] as LatLng;
      return {
        point: {
          latitude: a.latitude + (b.latitude - a.latitude) * f,
          longitude: a.longitude + (b.longitude - a.longitude) * f,
        },
        index: i,
      };
    }
  }
  return { point: path[path.length - 1] as LatLng, index: path.length - 1 };
}

export function regionFor(points: LatLng[], paddingFactor = 1.6) {
  const lats = points.map((p) => p.latitude);
  const lngs = points.map((p) => p.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max((maxLat - minLat) * paddingFactor, 0.01),
    longitudeDelta: Math.max((maxLng - minLng) * paddingFactor, 0.01),
  };
}
