/**
 * Plays the pro's side of a booking against Supabase, so live tracking can be tested
 * before the pro app exists (phase 3). Runs on your computer with the service role key.
 *
 *   npx tsx scripts/simulate-pro.ts            # latest "as soon as possible" booking
 *   npx tsx scripts/simulate-pro.ts <booking>  # a specific booking id
 *   add --complete to also verify the code and finish the job
 *
 * Needs EXPO_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local.
 */
import { createClient } from '@supabase/supabase-js';

try {
  process.loadEnvFile('.env.local');
} catch {
  // Variables may already be in the environment.
}

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error('Set EXPO_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local');
  process.exit(1);
}

const args = process.argv.slice(2);
const complete = args.includes('--complete');
const bookingArg = args.find((a) => !a.startsWith('--'));
const DRIVE_SECONDS = 90;
const TICK_SECONDS = 2;

const sb = createClient(url, serviceKey, { auth: { persistSession: false } });
const sleep = (s: number) => new Promise((r) => setTimeout(r, s * 1000));

type Point = { lat: number; lng: number };

async function route(from: Point, to: Point): Promise<Point[]> {
  const res = await fetch(
    `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`,
  );
  const json = (await res.json()) as { routes?: { geometry: { coordinates: [number, number][] } }[] };
  const coords = json.routes?.[0]?.geometry.coordinates;
  if (!coords?.length) return [from, to];
  return coords.map(([lng, lat]) => ({ lat, lng }));
}

function heading(a: Point, b: Point): number {
  const deg = (Math.atan2(b.lng - a.lng, b.lat - a.lat) * 180) / Math.PI;
  return (deg + 360) % 360;
}

async function main() {
  let query = sb.from('bookings_view').select('id, pro_id, status, lat, lng, scheduled_at').order('created_at', { ascending: false }).limit(1);
  query = bookingArg ? query.eq('id', bookingArg) : query.eq('status', 'confirmed').is('scheduled_at', null);
  const { data: bookings, error } = await query;
  if (error) throw error;
  const booking = bookings?.[0];
  if (!booking) {
    console.error('No matching booking. Book "as soon as possible" in the app first.');
    process.exit(1);
  }

  const { data: pro, error: proError } = await sb.from('pros_public').select('id, first_name, lat, lng').eq('id', booking.pro_id).single();
  if (proError) throw proError;

  console.log(`Booking ${booking.id} — ${pro.first_name} drives to (${booking.lat.toFixed(5)}, ${booking.lng.toFixed(5)})`);
  const path = await route({ lat: pro.lat, lng: pro.lng }, { lat: booking.lat, lng: booking.lng });

  if (booking.status === 'confirmed') {
    const { error: e } = await sb.rpc('update_booking_status', { p_booking_id: booking.id, p_status: 'en_route' });
    if (e) throw e;
    console.log('→ en_route');
  }

  const steps = Math.max(2, Math.round(DRIVE_SECONDS / TICK_SECONDS));
  for (let i = 0; i <= steps; i++) {
    const idx = Math.min(path.length - 1, Math.round((i / steps) * (path.length - 1)));
    const p = path[idx] as Point;
    const next = path[Math.min(path.length - 1, idx + 1)] as Point;
    const { error: e } = await sb.rpc('upsert_live_location', {
      p_lat: p.lat,
      p_lng: p.lng,
      p_heading: heading(p, next),
      p_speed_kmh: 30,
      p_pro_id: pro.id,
    });
    if (e) throw e;
    process.stdout.write(`\r  position ${i}/${steps}`);
    await sleep(TICK_SECONDS);
  }
  process.stdout.write('\n');

  const { error: e2 } = await sb.rpc('update_booking_status', { p_booking_id: booking.id, p_status: 'on_site' });
  if (e2) throw e2;
  const { data: secret } = await sb.from('booking_secrets').select('security_code').eq('booking_id', booking.id).single();
  console.log(`→ on_site (the client's code is ${secret?.security_code})`);

  if (complete && secret) {
    await sleep(15);
    const { data: ok } = await sb.rpc('verify_security_code', { p_booking_id: booking.id, p_code: secret.security_code });
    console.log(`→ code verified: ${ok}`);
    const { error: e3 } = await sb.rpc('update_booking_status', { p_booking_id: booking.id, p_status: 'completed' });
    if (e3) throw e3;
    console.log('→ completed');
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
