import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';

import { demoRoute } from '@/data/mock/route';
import { qk, repo } from '@/data/queries';
import type { Booking, BookingStatus, LiveLocation, NearbyPro } from '@/data/types';
import { cumulativeLengths, distanceKm, pointAlong, type LatLng } from '@/lib/geo';
import { fetchRoute, type Route } from '@/lib/routing';

export type TrackingFeed = {
  status: BookingStatus;
  /** Where to draw the pro; null while we wait for the first live position. */
  position: LatLng | null;
  /** Remaining path to the client (empty when not driving). */
  route: LatLng[];
  etaMinutes: number | null;
  arrival: Date | null;
  /** Realtime connected but no position received yet. */
  locating: boolean;
};

/** Demo: the 12-minute trip plays out in ~75 s so you can watch it end to end. */
const DEMO_SECONDS = 75;
const TICK_MS = 500;
const REROUTE_MS = 25_000;
const OFF_ROUTE_KM = 0.15;

/** Index of the route vertex closest to p, and how far it is (km). */
function nearest(path: LatLng[], p: LatLng): { index: number; km: number } {
  let best = { index: 0, km: Infinity };
  path.forEach((v, i) => {
    const km = distanceKm(v, p);
    if (km < best.km) best = { index: i, km };
  });
  return best;
}

/** Mock mode: drive the recorded Agdal route. */
function useSimulatedFeed(booking: Booking | null | undefined, pro: NearbyPro | null | undefined): TrackingFeed | null {
  const [progress, setProgress] = useState(0);
  const driving = !repo.live && booking?.status === 'en_route';
  const cumulative = useMemo(() => cumulativeLengths(demoRoute), []);

  useEffect(() => {
    if (!driving) return;
    const step = TICK_MS / (DEMO_SECONDS * 1000);
    const timer = setInterval(() => setProgress((p) => Math.min(1, p + step)), TICK_MS);
    return () => clearInterval(timer);
  }, [driving]);

  if (repo.live || !booking || !pro) return null;
  if (!driving) {
    return { status: booking.status, position: pro.location, route: [], etaMinutes: null, arrival: null, locating: false };
  }
  const total = booking.etaMinutes ?? 12;
  const { point, index } = pointAlong(demoRoute, cumulative, progress);
  const arrived = progress >= 1;
  return {
    status: arrived ? 'on_site' : 'en_route',
    position: point,
    route: arrived ? [] : [point, ...demoRoute.slice(index)],
    etaMinutes: arrived ? 0 : Math.max(1, Math.ceil(total * (1 - progress))),
    arrival: new Date(new Date(booking.createdAt).getTime() + total * 60_000),
    locating: false,
  };
}

/** Supabase mode: booking status + pro position over Realtime, route and ETA from OSRM. */
function useLiveFeed(booking: Booking | null | undefined, pro: NearbyPro | null | undefined): TrackingFeed | null {
  const qc = useQueryClient();
  const [position, setPosition] = useState<LiveLocation | null>(null);
  const [route, setRoute] = useState<Route | null>(null);
  const lastRouteAt = useRef(0);
  const bookingId = booking?.id;
  const proId = booking?.proId;
  const status = booking?.status;
  const ongoing = status === 'confirmed' || status === 'en_route' || status === 'on_site';

  // Status changes → refetch the booking.
  useEffect(() => {
    if (!repo.live || !bookingId) return;
    return repo.subscribeBooking(bookingId, () => void qc.invalidateQueries({ queryKey: qk.booking(bookingId) }));
  }, [bookingId, qc]);

  // Live position while the job is ongoing.
  useEffect(() => {
    if (!repo.live || !proId || !ongoing) return;
    let alive = true;
    void repo.getLiveLocation(proId).then((loc) => {
      if (alive && loc) setPosition(loc);
    });
    const unsubscribe = repo.subscribeLiveLocation(proId, (loc) => setPosition(loc));
    return () => {
      alive = false;
      unsubscribe();
    };
  }, [proId, ongoing]);

  // (Re)route when driving: first fix, every 25 s, or when the pro leaves the drawn path.
  const destination = booking?.destination;
  // Positions arrive every few seconds, faster than OSRM may answer: never cancel an
  // in-flight request on a new position, just skip until it lands.
  const inflight = useRef(false);
  useEffect(() => {
    if (!repo.live || status !== 'en_route' || !position || !destination || inflight.current) return;
    const offRoute = !route || nearest(route.path, position).km > OFF_ROUTE_KM;
    if (!offRoute && Date.now() - lastRouteAt.current < REROUTE_MS) return;
    lastRouteAt.current = Date.now();
    inflight.current = true;
    void fetchRoute(position, destination)
      .then((r) => {
        if (r) setRoute(r);
      })
      .finally(() => {
        inflight.current = false;
      });
  }, [position, destination, status, route]);

  if (!repo.live || !booking || !pro || !status) return null;
  const driving = status === 'en_route';
  // Between reroutes, scale the last ETA by how much of the path is left.
  const near = route && position ? nearest(route.path, position) : null;
  const remainingShare = route && near ? 1 - near.index / Math.max(1, route.path.length - 1) : 1;
  const eta = driving
    ? route
      ? Math.max(1, Math.ceil(route.durationMin * remainingShare))
      : booking.etaMinutes
    : status === 'on_site'
      ? 0
      : null;
  return {
    status,
    position: position ?? (driving ? null : pro.location),
    route: driving && position && route && near ? [position, ...route.path.slice(near.index + 1)] : [],
    etaMinutes: eta,
    // Anchored to the last position fix, so rendering stays pure.
    arrival: eta !== null && driving && position ? new Date(Date.parse(position.updatedAt) + eta * 60_000) : null,
    locating: driving && !position,
  };
}

export function useTrackingFeed(booking: Booking | null | undefined, pro: NearbyPro | null | undefined): TrackingFeed | null {
  const simulated = useSimulatedFeed(booking, pro);
  const live = useLiveFeed(booking, pro);
  return repo.live ? live : simulated;
}

export function stepFor(status: BookingStatus): number {
  switch (status) {
    case 'en_route':
      return 1;
    case 'on_site':
      return 2;
    case 'completed':
      return 3;
    default:
      return 0;
  }
}
