// Applies the Hrayfi migrations + seed to PGlite (with PostGIS) behind a minimal
// stand-in for Supabase's auth/storage schemas, then exercises RLS and the RPCs.
import { PGlite } from '@electric-sql/pglite';
import { postgis } from '@electric-sql/pglite-postgis';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2] ?? process.cwd();
const db = await PGlite.create({ extensions: { postgis } });

const prelude = `
create schema if not exists extensions;
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
grant usage on schema public, extensions to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
create schema auth;
create table auth.users (id uuid primary key, phone text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create function auth.role() returns text language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), current_user::text) $$;
grant usage on schema auth to anon, authenticated, service_role;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
create publication supabase_realtime;
`;

async function exec(label, sql) {
  try {
    await db.exec(sql);
    console.log(`ok   ${label}`);
  } catch (e) {
    console.log(`FAIL ${label}: ${e.message}`);
    process.exitCode = 1;
  }
}

async function check(label, sql, expect) {
  try {
    const res = await db.query(sql);
    const value = res.rows;
    const pass = expect(value);
    console.log(`${pass ? 'ok  ' : 'FAIL'} ${label}${pass ? '' : ' → ' + JSON.stringify(value).slice(0, 300)}`);
    if (!pass) process.exitCode = 1;
  } catch (e) {
    const pass = expect(e);
    console.log(`${pass ? 'ok  ' : 'FAIL'} ${label}${pass ? ' (refused as expected)' : ': ' + e.message}`);
    if (!pass) process.exitCode = 1;
  }
}

const as = (role, uid) =>
  `reset role; select set_config('request.jwt.claim.sub', '${uid ?? ''}', false), set_config('request.jwt.claim.role', '${role}', false); set role ${role};`;

await exec('stub supabase schemas', prelude);
const dir = join(root, 'supabase', 'migrations');
for (const f of readdirSync(dir).sort()) await exec(f, readFileSync(join(dir, f), 'utf8'));
await exec('seed.sql', readFileSync(join(root, 'supabase', 'seed.sql'), 'utf8'));

const CLIENT = '11111111-1111-1111-1111-111111111111';
const OTHER = '22222222-2222-2222-2222-222222222222';
const KARIM = "md5('karim-benali')::uuid";
await exec('sign up two clients', `insert into auth.users (id, phone) values ('${CLIENT}', '+212600000001'), ('${OTHER}', '+212600000002');`);
await check('profiles created by trigger', `select count(*)::int n from public.profiles`, (r) => r[0].n === 2);

// Catalog as a guest
await exec('as anon', as('anon'));
await check('anon: nearby plumbers around Agdal (5)', `select slug, round(distance_km::numeric, 2) km from public.nearby_pros(33.99529, -6.848845, 'plombier', 15)`, (r) => r.length === 5 && r[0].slug === 'karim-benali');
await check('anon: nearby all within 30 km (26)', `select count(*)::int n from public.nearby_pros(33.99529, -6.848845, null, 30)`, (r) => r[0].n === 26);
await check('anon: pros_public has lat/lng + price_from', `select lat, lng, price_from, rating_avg::float r from public.pros_public where slug = 'karim-benali'`, (r) => Math.abs(r[0].lat - 34.0045) < 1e-6 && r[0].price_from === 150 && r[0].r === 4.9);
await check('anon: pros.phone is private', `select phone from public.pros limit 1`, (e) => e instanceof Error);
await check('anon: cannot create booking', `select public.create_booking(${KARIM}, md5('karim-benali:fuite')::uuid, 'x', 33.99, -6.85)`, (e) => e instanceof Error);
await check('seed: reviews match the app mock rule', `select author_display_name a, service_id = md5('karim-benali:fuite')::uuid same_service from public.reviews where id = md5('karim-benali:r0')::uuid`, (r) => r[0].a === 'Sara E.' && r[0].same_service === true);
await check('anon: reviews readable', `select count(*)::int n from public.reviews`, (r) => r[0].n === 104);

// Client books
await exec('as client', as('authenticated', CLIENT));
await check('client: reads own profile only', `select count(*)::int n from public.profiles`, (r) => r[0].n === 1);
await check('client: cannot make self admin', `update public.profiles set role = 'admin' where id = '${CLIENT}'`, (e) => e instanceof Error);
await check(
  'client: create_booking',
  `select public.create_booking(${KARIM}, md5('karim-benali:fuite')::uuid, '14 rue Oued Ziz, Agdal', 33.99529, -6.848845, 'Appt 3', 'Fuite sous l''évier', array['${CLIENT}/a.jpg']) id`,
  (r) => typeof r[0].id === 'string',
);
await check('client: booking is confirmed with price + eta', `select status, price_estimate, travel_fee, eta_minutes from public.bookings`, (r) => r.length === 1 && r[0].status === 'confirmed' && r[0].price_estimate === 150 && r[0].travel_fee === 50 && r[0].eta_minutes > 0);
await check('client: reads security code', `select public.my_booking_code(id) code from public.bookings`, (r) => /^\d{4}$/.test(r[0].code));
await check('client: photo outside own folder refused', `select public.create_booking(${KARIM}, md5('karim-benali:fuite')::uuid, 'x', 33.99, -6.85, null, null, array['${OTHER}/a.jpg'])`, (e) => e instanceof Error);
await check('client: cannot insert booking directly', `insert into public.bookings (client_id, pro_id, address_text, location) values ('${CLIENT}', ${KARIM}, 'x', extensions.st_makepoint(0,0)::extensions.geography)`, (e) => e instanceof Error);
await check('client: cannot change status directly', `update public.bookings set status = 'completed'`, (e) => e instanceof Error);
await check('client: bookings_view gives lat/lng', `select lat, lng from public.bookings_view`, (r) => r.length === 1 && Math.abs(r[0].lat - 33.99529) < 1e-6);
await check('client: pro phone via contact RPC', `select public.booking_pro_contact(id) phone from public.bookings`, (r) => r[0].phone === '+212661234501');

// Another client sees nothing
await exec('as other client', as('authenticated', OTHER));
await check('other: no bookings visible', `select count(*)::int n from public.bookings`, (r) => r[0].n === 0);
await check('other: bookings_view empty', `select count(*)::int n from public.bookings_view`, (r) => r[0].n === 0);
await check('other: no codes visible', `select count(*)::int n from public.booking_secrets`, (r) => r[0].n === 0);
await check('other: code RPC returns null', `select public.my_booking_code((select id from public.bookings limit 1)) code`, (r) => r[0].code === null);

// Pro side through the service role (what scripts/simulate-pro.ts does)
await exec('as service role', as('service_role'));
await check('pro: en_route', `select public.update_booking_status((select id from public.bookings limit 1), 'en_route')`, (r) => r.length === 1);
await check('pro: live location upsert', `select public.upsert_live_location(33.999, -6.852, 90, 30, ${KARIM})`, (r) => r.length === 1);
await exec('peek as client', as('authenticated', CLIENT));
await check('client: sees live location while en route', `select lat, lng from public.pro_live_locations`, (r) => r.length === 1 && r[0].lat === 33.999);
await exec('back to other', as('authenticated', OTHER));
await check('other: live location hidden', `select count(*)::int n from public.pro_live_locations`, (r) => r[0].n === 0);
await exec('back to service role', as('service_role'));
await check('pro: cannot complete before on_site', `select public.update_booking_status((select id from public.bookings limit 1), 'completed')`, (e) => e instanceof Error);
await check('pro: on_site', `select public.update_booking_status((select id from public.bookings limit 1), 'on_site')`, (r) => r.length === 1);
await check('pro: wrong code refused', `select public.verify_security_code((select id from public.bookings limit 1), '0000') ok`, (r) => r[0].ok === false);
await check('pro: right code verified', `select public.verify_security_code(b.id, s.security_code) ok from public.bookings b join public.booking_secrets s on s.booking_id = b.id`, (r) => r[0].ok === true);
await check('pro: completed', `select public.update_booking_status((select id from public.bookings limit 1), 'completed')`, (r) => r.length === 1);

// Client sees the live location while ongoing, reviews once completed
await exec('as client again', as('authenticated', CLIENT));
await check('client: cannot cancel a completed job', `select public.cancel_booking((select id from public.bookings limit 1))`, (e) => e instanceof Error);
await check('client: live location hidden once job completed', `select count(*)::int n from public.pro_live_locations`, (r) => r[0].n === 0);
await check('client: submit review', `select public.submit_review((select id from public.bookings limit 1), 5::smallint, 'Parfait', 'fr') id`, (r) => typeof r[0].id === 'string');
await check('client: second review refused', `select public.submit_review((select id from public.bookings limit 1), 4::smallint)`, (e) => e instanceof Error);
await check('rating recomputed from reviews', `select reviews_count from public.pros_public where slug = 'karim-benali'`, (r) => r[0].reviews_count === 5);

console.log(process.exitCode ? '\nSOME CHECKS FAILED' : '\nALL CHECKS PASSED');
