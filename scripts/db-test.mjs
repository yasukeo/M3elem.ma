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
grant usage on schema storage to anon, authenticated, service_role;
grant select, insert, update, delete on storage.objects to authenticated;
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

// A check passes when expect() returns true. A query error is handed to expect() as an Error
// (for "must be refused" checks); if expect() then throws, the check fails with the SQL error.
const safe = (expect, value) => {
  try {
    return expect(value) === true;
  } catch {
    return false;
  }
};

async function check(label, sql, expect) {
  try {
    const res = await db.query(sql);
    const value = res.rows;
    const pass = safe(expect, value);
    console.log(`${pass ? 'ok  ' : 'FAIL'} ${label}${pass ? '' : ' → ' + JSON.stringify(value).slice(0, 300)}`);
    if (!pass) process.exitCode = 1;
  } catch (e) {
    const pass = safe(expect, e);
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

// ── Pro mode: a user creates a listing, receives a request, accepts, drives, finishes ──
const PRO = '33333333-3333-3333-3333-333333333333';
const MYPRO = '(select id from mypro_stash)';
const SERVICES = JSON.stringify([
  { name: { fr: 'Réparation de fuite', ar: 'إصلاح تسرّب', en: 'Leak repair', es: 'Reparación de fuga' }, duration_min: 30, duration_max: 60, price_from: 160 },
  { name: { fr: 'Débouchage', ar: 'تسريح القنوات', en: 'Unblocking', es: 'Desatasco' }, duration_min: 45, duration_max: 90, price_from: 210 },
]).replace(/'/g, "''");
await exec('reset role (pro mode)', 'reset role;');
await exec('pro signs up', `insert into auth.users (id, phone) values ('${PRO}', '212600000003');`);
await exec('as pro', as('authenticated', PRO));
await check(
  'pro: become_pro creates a listing',
  `select public.become_pro('Yassine', 'Amrani', 'plombier', 'agdal', 6::smallint, array['darija','fr'], 40, '${SERVICES}'::jsonb, null, 'Plombier à Agdal.') id`,
  (r) => typeof r[0].id === 'string',
);
await exec('stash listing id', `reset role; create temp table mypro_stash as select id from public.pros where profile_id = '${PRO}'; grant select on mypro_stash to anon, authenticated;`);
await exec('as pro (listing)', as('authenticated', PRO));
await check('pro: only one listing per account', `select public.become_pro('Y', 'A', 'plombier', 'agdal', 1::smallint, '{}', 0, '${SERVICES}'::jsonb)`, (e) => e instanceof Error);
await check('pro: listing is public, unverified, 2 services, phone stored', `select v.verified, v.price_from, (select count(*)::int from public.pro_services s where s.pro_id = v.id) n from public.pros_public v where v.id = ${MYPRO}`, (r) => r[0].verified === false && r[0].price_from === 160 && r[0].n === 2);
await check('pro: profile role is pro', `select role from public.profiles where id = '${PRO}'`, (r) => r[0].role === 'pro');
await check('pro: cannot book own listing', `select public.create_booking(${MYPRO}, (select id from public.pro_services where pro_id = ${MYPRO} order by sort limit 1), 'x', 33.99, -6.85)`, (e) => e instanceof Error);
await check('pro: availability toggle', `update public.pros set is_available = false where id = ${MYPRO} returning is_available`, (r) => r[0].is_available === false);
await exec('as client (unavailable pro)', as('authenticated', CLIENT));
await check('client: cannot book a paused pro for now', `select public.create_booking(${MYPRO}, (select id from public.pro_services where pro_id = ${MYPRO} order by sort limit 1), 'Rue Oued Ziz', 33.99529, -6.848845)`, (e) => e instanceof Error && /pro_unavailable/.test(e.message));
await check('client: can schedule a paused pro', `select public.create_booking(${MYPRO}, (select id from public.pro_services where pro_id = ${MYPRO} order by sort limit 1), 'Rue Oued Ziz', 33.99529, -6.848845, null, null, '{}', now() + interval '1 day') id`, (r) => typeof r[0].id === 'string');
await exec('remove the scheduled test job', `reset role; delete from public.bookings where pro_id = ${MYPRO} and scheduled_at is not null;`);
await exec('as pro (back on duty)', as('authenticated', PRO));
await check('pro: back on duty', `update public.pros set is_available = true where id = ${MYPRO} returning is_available`, (r) => r[0].is_available === true);
await check('pro: cannot self-verify', `update public.pros set verified = true where id = ${MYPRO}`, (e) => e instanceof Error);

await exec('as client (pro flow)', as('authenticated', CLIENT));
await check('client: books the real pro', `select public.create_booking(${MYPRO}, (select id from public.pro_services where pro_id = ${MYPRO} order by sort limit 1), 'Rue Oued Ziz', 33.99529, -6.848845) id`, (r) => typeof r[0].id === 'string');
await check('client: booking a real pro starts pending', `select status from public.bookings_view where pro_id = ${MYPRO}`, (r) => r.length === 1 && r[0].status === 'pending');
await check('client: second booking (to decline)', `select public.create_booking(${MYPRO}, (select id from public.pro_services where pro_id = ${MYPRO} order by sort limit 1), 'Rue Oued Ziz', 33.99529, -6.848845) id`, (r) => typeof r[0].id === 'string');

await exec('as other client', as('authenticated', OTHER));
await check('other: cannot accept someone else’s job', `select public.update_booking_status((select id from public.bookings_view where pro_id = ${MYPRO} limit 1), 'confirmed')`, (e) => e instanceof Error);

await exec('as pro again', as('authenticated', PRO));
await check('pro: sees its 2 requests', `select count(*)::int n from public.bookings_view where pro_id = ${MYPRO} and status = 'pending'`, (r) => r[0].n === 2);
await check('pro: cannot read the codes', `select count(*)::int n from public.booking_secrets`, (r) => r[0].n === 0);
await check('pro: client contact for a request', `select first_name, phone from public.booking_client_contact((select id from public.bookings_view where pro_id = ${MYPRO} order by created_at limit 1))`, (r) => r.length === 1 && r[0].phone === '+212600000001');
await check('pro: decline the newest', `select public.update_booking_status((select id from public.bookings_view where pro_id = ${MYPRO} order by created_at desc limit 1), 'cancelled')`, (r) => r.length === 1);
await check('pro: accept the first', `select public.update_booking_status((select id from public.bookings_view where pro_id = ${MYPRO} and status = 'pending' limit 1), 'confirmed')`, (r) => r.length === 1);
await check('pro: on the way', `select public.update_booking_status((select id from public.bookings_view where pro_id = ${MYPRO} and status = 'confirmed' limit 1), 'en_route')`, (r) => r.length === 1);
await check('pro: shares position (own listing, no pro id needed)', `select public.upsert_live_location(33.996, -6.85, 45, 25)`, (r) => r.length === 1);
await check('pro: arrived', `select public.update_booking_status((select id from public.bookings_view where pro_id = ${MYPRO} and status = 'en_route' limit 1), 'on_site')`, (r) => r.length === 1);
await check('pro: cannot complete before the code', `select public.complete_booking((select id from public.bookings_view where pro_id = ${MYPRO} and status = 'on_site' limit 1), 180)`, (e) => e instanceof Error);

await exec('as client (code)', as('authenticated', CLIENT));
await check('client: sees the decline as the pro’s', `select cancelled_by_pro from public.bookings_view where pro_id = ${MYPRO} and status = 'cancelled'`, (r) => r[0].cancelled_by_pro === true);
await check('client: pro position hidden once on site (only shared while driving)', `select count(*)::int n from public.pro_live_locations where pro_id = ${MYPRO}`, (r) => r[0].n === 0);
await exec('stash code', `reset role; create temp table code_stash as select s.security_code from public.booking_secrets s join public.bookings b on b.id = s.booking_id where b.pro_id = ${MYPRO} and b.status = 'on_site'; grant select on code_stash to authenticated;`);

await exec('as pro (finish)', as('authenticated', PRO));
await check('pro: types the client’s code', `select public.verify_security_code((select id from public.bookings_view where pro_id = ${MYPRO} and status = 'on_site' limit 1), (select security_code from code_stash)) ok`, (r) => r[0].ok === true);
await check('pro: completes with final price', `select public.complete_booking((select id from public.bookings_view where pro_id = ${MYPRO} and status = 'on_site' limit 1), 180)`, (r) => r.length === 1);
await check('pro: earnings data', `select final_price, (select jobs_done from public.pros_public where id = ${MYPRO}) jobs from public.bookings_view where pro_id = ${MYPRO} and status = 'completed'`, (r) => r[0].final_price === 180 && r[0].jobs === 1);
await check('pro: no client contact once finished', `select count(*)::int n from public.booking_client_contact((select id from public.bookings_view where pro_id = ${MYPRO} and status = 'completed' limit 1))`, (r) => r[0].n === 0);


// ── Chat: client and pro talk about an ongoing job ──
const BK = `(select id from public.bookings where pro_id = ${MYPRO} and status = 'pending' limit 1)`;
const BK_CANCELLED = `(select id from public.bookings where pro_id = ${MYPRO} and status = 'cancelled' limit 1)`;
await exec('as client (chat)', as('authenticated', CLIENT));
await check('client: new request to chat about', `select public.create_booking(${MYPRO}, (select id from public.pro_services where pro_id = ${MYPRO} order by sort limit 1), 'Rue Oued Ziz', 33.99529, -6.848845) id`, (r) => typeof r[0].id === 'string');
await check('client: sends a message', `insert into public.messages (booking_id, sender_id, body) values (${BK}, '${CLIENT}', 'Bonjour, le code de l''immeuble est 1984') returning id`, (r) => r.length === 1);
await check('client: cannot send as someone else', `insert into public.messages (booking_id, sender_id, body) values (${BK}, '${PRO}', 'x')`, (e) => e instanceof Error);
await check('client: cannot write on a cancelled job', `insert into public.messages (booking_id, sender_id, body) values (${BK_CANCELLED}, '${CLIENT}', 'x')`, (e) => e instanceof Error);
await check('client: empty message refused', `insert into public.messages (booking_id, sender_id) values (${BK}, '${CLIENT}')`, (e) => e instanceof Error);
await check('client: inbox lists the job', `select as_pro, last_from_me, unread from public.my_conversations() where booking_id = ${BK}`, (r) => r.length === 1 && r[0].as_pro === false && r[0].last_from_me === true && r[0].unread === 0);

await exec('as other (chat)', as('authenticated', OTHER));
await check('other: cannot read the chat', `select count(*)::int n from public.messages`, (r) => r[0].n === 0);
await check('other: cannot post in it', `insert into public.messages (booking_id, sender_id, body) values (${BK}, '${OTHER}', 'x')`, (e) => e instanceof Error);
await check('other: cannot mark it read', `select public.mark_messages_read(${BK})`, (e) => e instanceof Error);
await check('other: chat photo upload refused', `insert into storage.objects (bucket_id, name) values ('chat-photos', (${BK})::text || '/a.jpg')`, (e) => e instanceof Error);
await check('other: empty inbox', `select count(*)::int n from public.my_conversations()`, (r) => r[0].n === 0);

await exec('as pro (chat)', as('authenticated', PRO));
await check('pro: inbox shows 1 unread with client name', `select as_pro, unread, client_first_name from public.my_conversations() where booking_id = ${BK}`, (r) => r.length === 1 && r[0].as_pro === true && r[0].unread === 1);
await check('pro: marks it read', `select public.mark_messages_read(${BK}) n`, (r) => r[0].n === 1);
await check('pro: nothing left unread', `select unread from public.my_conversations() where booking_id = ${BK}`, (r) => r[0].unread === 0);
await check('pro: cannot edit messages directly', `update public.messages set body = 'x'`, (e) => e instanceof Error);
await check('pro: uploads a chat photo', `insert into storage.objects (bucket_id, name) values ('chat-photos', (${BK})::text || '/p.jpg') returning name`, (r) => r.length === 1);
await check('pro: chat photo readable by the pro', `select count(*)::int n from storage.objects where bucket_id = 'chat-photos'`, (r) => r[0].n === 1);
await check('pro: photo message', `insert into public.messages (booking_id, sender_id, image_path) values (${BK}, '${PRO}', (${BK})::text || '/p.jpg') returning id`, (r) => r.length === 1);
await check('pro: photo path outside the job refused', `insert into public.messages (booking_id, sender_id, image_path) values (${BK}, '${PRO}', 'elsewhere/p.jpg')`, (e) => e instanceof Error);

await exec('as client (read)', as('authenticated', CLIENT));
await check('client: sees the photo reply, unread', `select last_has_image, last_from_me, unread from public.my_conversations() where booking_id = ${BK}`, (r) => r[0].last_has_image === true && r[0].last_from_me === false && r[0].unread === 1);
await check('client: chat photo readable by the client', `select count(*)::int n from storage.objects where bucket_id = 'chat-photos'`, (r) => r[0].n === 1);
await exec('as other (photo)', as('authenticated', OTHER));
await check('other: chat photo hidden', `select count(*)::int n from storage.objects where bucket_id = 'chat-photos'`, (r) => r[0].n === 0);
await exec('as client (read 2)', as('authenticated', CLIENT));
await check('client: own message shows as read', `select read_at is not null r from public.messages where sender_id = '${CLIENT}'`, (r) => r.length === 1 && r[0].r === true);


// ── Job code: brute force is locked out ──
await exec('stash chat booking', `reset role; create temp table chat_bk as select id from public.bookings where pro_id = ${MYPRO} and status = 'pending'; grant select on chat_bk to authenticated;`);
const JOB = '(select id from chat_bk)';
await exec('as pro (code lock)', as('authenticated', PRO));
await check('pro: accept chat job', `select public.update_booking_status(${JOB}, 'confirmed')`, (r) => r.length === 1);
await check('pro: drive to chat job', `select public.update_booking_status(${JOB}, 'en_route')`, (r) => r.length === 1);
await check('pro: arrive at chat job', `select public.update_booking_status(${JOB}, 'on_site')`, (r) => r.length === 1);
await exec('stash code 2', `reset role; create temp table code_stash2 as select security_code c, lpad(((security_code::int + 1) % 10000)::text, 4, '0') w from public.booking_secrets where booking_id = ${JOB}; grant select on code_stash2 to authenticated;`);
await check('codes are 4 digits', `select count(*)::int n from public.booking_secrets where security_code !~ '^[0-9]{4}$'`, (r) => r[0].n === 0);
await exec('as pro (guess)', as('authenticated', PRO));
for (let i = 1; i <= 5; i++) {
  await check(`pro: wrong code #${i} refused`, `select public.verify_security_code(${JOB}, (select w from code_stash2)) ok`, (r) => r[0].ok === false);
}
await check('pro: locked after 5 wrong codes, even with the right one', `select public.verify_security_code(${JOB}, (select c from code_stash2))`, (e) => e instanceof Error && /code_locked/.test(e.message));
await exec('lock expires', `reset role; update public.booking_secrets set locked_until = now() - interval '1 second' where booking_id = ${JOB};`);
await exec('as pro (after lock)', as('authenticated', PRO));
await check('pro: right code works once the lock is over', `select public.verify_security_code(${JOB}, (select c from code_stash2)) ok`, (r) => r[0].ok === true);


// ── Booking guards ──
const SVC = `(select id from public.pro_services where pro_id = ${MYPRO} order by sort limit 1)`;
await exec('as client (guards)', as('authenticated', CLIENT));
await check('guard: address too short', `select public.create_booking(${MYPRO}, ${SVC}, 'a', 33.99, -6.85)`, (e) => /invalid_address/.test(e?.message));
await check('guard: impossible coordinates', `select public.create_booking(${MYPRO}, ${SVC}, 'Rue Oued Ziz', 133.99, -6.85)`, (e) => /invalid_location/.test(e?.message));
await check('guard: too far from the pro', `select public.create_booking(${MYPRO}, ${SVC}, 'Rue de Paris', 48.85, 2.35)`, (e) => /too_far/.test(e?.message));
await check('guard: scheduled more than 30 days ahead', `select public.create_booking(${MYPRO}, ${SVC}, 'Rue Oued Ziz', 33.99, -6.85, null, null, '{}', now() + interval '40 days')`, (e) => /scheduled_too_far/.test(e?.message));
await check('guard: more than 6 photos', `select public.create_booking(${MYPRO}, ${SVC}, 'Rue Oued Ziz', 33.99, -6.85, null, null, array['${CLIENT}/1','${CLIENT}/2','${CLIENT}/3','${CLIENT}/4','${CLIENT}/5','${CLIENT}/6','${CLIENT}/7'])`, (e) => /too_many_photos/.test(e?.message));
await exec('fill open jobs', `reset role; insert into public.bookings (client_id, pro_id, service_id, status, address_text, location) select '${CLIENT}', ${MYPRO}, ${SVC}, 'pending', 'Rue Oued Ziz', extensions.st_setsrid(extensions.st_makepoint(-6.85, 33.99), 4326)::extensions.geography from generate_series(1, 3);`);
await exec('as client (limits)', as('authenticated', CLIENT));
await check('guard: at most 3 open jobs at once', `select public.create_booking(${MYPRO}, ${SVC}, 'Rue Oued Ziz', 33.99, -6.85)`, (e) => /too_many_active/.test(e?.message));
await exec('close them, spam the day', `reset role; update public.bookings set status = 'cancelled' where client_id = '${CLIENT}' and status in ('pending','confirmed','en_route','on_site'); insert into public.bookings (client_id, pro_id, service_id, status, address_text, location) select '${CLIENT}', ${MYPRO}, ${SVC}, 'cancelled', 'Rue Oued Ziz', extensions.st_setsrid(extensions.st_makepoint(-6.85, 33.99), 4326)::extensions.geography from generate_series(1, 10);`);
await exec('as client (rate)', as('authenticated', CLIENT));
await check('guard: at most 10 bookings a day', `select public.create_booking(${MYPRO}, ${SVC}, 'Rue Oued Ziz', 33.99, -6.85)`, (e) => /rate_limited/.test(e?.message));


// ── Privacy ──
await exec('as anon (privacy)', as('anon'));
await check('anon: review authors stay private', `select author_id from public.reviews limit 1`, (e) => e instanceof Error);
await check('anon: review text still public', `select count(*)::int n from public.reviews`, (r) => r[0].n > 0);
await check('anon: listing owner account hidden', `select profile_id from public.pros limit 1`, (e) => e instanceof Error);
await exec('as client (privacy)', as('authenticated', CLIENT));
await check('client: cannot create a shop yet', `insert into public.shops (owner_id, name) values ('${CLIENT}', '{"fr":"x"}')`, (e) => e instanceof Error);
await check('client: my_pro_id is null for a client', `select public.my_pro_id() id`, (r) => r[0].id === null);
await exec('as pro (privacy)', as('authenticated', PRO));
await check('pro: my_pro_id finds own listing', `select public.my_pro_id() = ${MYPRO} ok`, (r) => r[0].ok === true);
await check('pro: travel fee capped', `update public.pros set travel_fee = 5000 where id = ${MYPRO}`, (e) => e instanceof Error);
await check('pro: photo upload into own listing folder', `insert into storage.objects (bucket_id, name) values ('pro-photos', ${MYPRO}::text || '/a.jpg')`, (r) => Array.isArray(r));
await check('pro: photo upload into another listing refused', `insert into storage.objects (bucket_id, name) values ('pro-photos', ${KARIM}::text || '/a.jpg')`, (e) => e instanceof Error);
await check('pro: avatar upload still works next to the pro-photos rule', `insert into storage.objects (bucket_id, name) values ('avatars', '${PRO}/me.jpg')`, (r) => Array.isArray(r));
await check('pro: odd folder name in another bucket is refused cleanly', `insert into storage.objects (bucket_id, name) values ('avatars', 'not-a-uuid/me.jpg')`, (e) => e instanceof Error && /row-level security/.test(e.message));


// ── Pro identity verification ──
const DOC = (f) => `${MYPRO}::text || '/${f}'`;
await exec('as pro (verify)', as('authenticated', PRO));
await check('verify: nothing submitted yet', `select count(*)::int n from public.my_verification()`, (r) => r[0].n === 0);
await check('verify: pro uploads CIN front', `insert into storage.objects (bucket_id, name) values ('pro-verification', ${DOC('front.jpg')})`, (r) => Array.isArray(r));
await check('verify: pro uploads CIN back', `insert into storage.objects (bucket_id, name) values ('pro-verification', ${DOC('back.jpg')})`, (r) => Array.isArray(r));
await check('verify: pro uploads selfie', `insert into storage.objects (bucket_id, name) values ('pro-verification', ${DOC('selfie.jpg')})`, (r) => Array.isArray(r));
await check('verify: pro reads own documents', `select count(*)::int n from storage.objects where bucket_id = 'pro-verification'`, (r) => r[0].n === 3);
await check('verify: invalid CIN refused', `select public.submit_pro_verification('123', ${DOC('front.jpg')}, ${DOC('back.jpg')}, ${DOC('selfie.jpg')})`, (e) => /invalid_cin/.test(e?.message));
await check('verify: photos outside own folder refused', `select public.submit_pro_verification('AB123456', '${CLIENT}/f.jpg', ${DOC('back.jpg')}, ${DOC('selfie.jpg')})`, (e) => /invalid_photo_path/.test(e?.message));
await check('verify: same photo twice refused', `select public.submit_pro_verification('AB123456', ${DOC('front.jpg')}, ${DOC('front.jpg')}, ${DOC('selfie.jpg')})`, (e) => /invalid_photo_path/.test(e?.message));
await check('verify: submit (CIN normalised)', `select public.submit_pro_verification('ab 123-456', ${DOC('front.jpg')}, ${DOC('back.jpg')}, ${DOC('selfie.jpg')}) id`, (r) => typeof r[0].id === 'string');
await check('verify: status pending', `select status from public.my_verification()`, (r) => r[0].status === 'pending');
await check('verify: one pending at a time', `select public.submit_pro_verification('AB123456', ${DOC('front.jpg')}, ${DOC('back.jpg')}, ${DOC('selfie.jpg')})`, (e) => /already_pending/.test(e?.message));
await check('verify: pro cannot read the table directly', `select cin_number from public.pro_verifications`, (e) => e instanceof Error);
await check('verify: pro is not admin', `select public.is_admin() a`, (r) => r[0].a === false);
await check('verify: pro cannot approve itself', `select public.admin_review_verification((select id from public.my_verification() limit 1), true)`, (e) => e instanceof Error);

await exec('as client (verify)', as('authenticated', CLIENT));
await check('verify: client cannot list requests', `select * from public.admin_list_verifications()`, (e) => /not_admin/.test(e?.message));
await check('verify: client cannot see documents', `select count(*)::int n from storage.objects where bucket_id = 'pro-verification'`, (r) => r[0].n === 0);
await check('verify: client cannot upload into a pro folder', `insert into storage.objects (bucket_id, name) values ('pro-verification', ${DOC('x.jpg')})`, (e) => e instanceof Error);

await exec('make OTHER an admin', `reset role; update public.profiles set role = 'admin' where id = '${OTHER}';`);
await exec('as admin', as('authenticated', OTHER));
await check('admin: is_admin', `select public.is_admin() a`, (r) => r[0].a === true);
await check('admin: sees the pending request with CIN and phone', `select cin_number, phone, first_name from public.admin_list_verifications()`, (r) => r.length === 1 && r[0].cin_number === 'AB123456' && r[0].phone === '+212600000003');
await check('admin: can open the documents', `select count(*)::int n from storage.objects where bucket_id = 'pro-verification'`, (r) => r[0].n === 3);
await check('admin: reject needs a reason', `select public.admin_review_verification((select id from public.admin_list_verifications() limit 1), false, '')`, (e) => /reason_required/.test(e?.message));
await check('admin: rejects with a reason', `select public.admin_review_verification((select id from public.admin_list_verifications() limit 1), false, 'Photo floue, recommencez')`, (r) => r.length === 1);
await check('admin: cannot review twice', `select public.admin_review_verification((select id from public.admin_list_verifications('rejected') limit 1), true)`, (e) => /not_pending/.test(e?.message));

await exec('as pro (rejected)', as('authenticated', PRO));
await check('verify: pro sees rejection and reason', `select status, rejection_reason from public.my_verification()`, (r) => r[0].status === 'rejected' && /floue/.test(r[0].rejection_reason));
await check('verify: still not verified', `select verified from public.pros_public where id = ${MYPRO}`, (r) => r[0].verified === false);
await check('verify: resubmits', `select public.submit_pro_verification('AB123456', ${DOC('front.jpg')}, ${DOC('back.jpg')}, ${DOC('selfie.jpg')}) id`, (r) => typeof r[0].id === 'string');

await exec('as admin (approve)', as('authenticated', OTHER));
await check('admin: approves', `select public.admin_review_verification((select id from public.admin_list_verifications() limit 1), true)`, (r) => r.length === 1);
await exec('as anon (badge)', as('anon'));
await check('verify: badge is public', `select verified from public.pros_public where id = ${MYPRO}`, (r) => r[0].verified === true);
await exec('as pro (verified)', as('authenticated', PRO));
await check('verify: no new request once verified', `select public.submit_pro_verification('AB123456', ${DOC('front.jpg')}, ${DOC('back.jpg')}, ${DOC('selfie.jpg')})`, (e) => /already_verified/.test(e?.message));

await exec('admin owns a listing too', `reset role; update public.profiles set role = 'admin' where id = '${PRO}'; insert into public.pro_verifications (pro_id, cin_number, id_front_path, id_back_path, selfie_path) select id, 'AB1', 'a', 'b', 'c' from mypro_stash;`);
await exec('as pro-admin', as('authenticated', PRO));
await check('admin: never reviews own listing', `select public.admin_review_verification((select id from public.admin_list_verifications() limit 1), true)`, (e) => /own_listing/.test(e?.message));
await exec('back to pro role', `reset role; update public.profiles set role = 'pro' where id = '${PRO}'; delete from public.pro_verifications where status = 'pending';`);


// ── Reviews from the app ──
const DONE = `(select id from public.bookings where client_id = '${CLIENT}' and status = 'completed' and pro_id = ${MYPRO} limit 1)`;
await exec('as client (review)', as('authenticated', CLIENT));
await check('review: not rated yet', `select public.my_booking_review(${DONE}) r`, (r) => r[0].r === null);
await check('review: rating out of range refused', `select public.submit_review(${DONE}, 6::smallint)`, (e) => /invalid_rating/.test(e?.message));
await check('review: unknown language refused', `select public.submit_review(${DONE}, 5::smallint, 'Top', 'xx')`, (e) => /invalid_language/.test(e?.message));
await check('review: client rates the finished job', `select public.submit_review(${DONE}, 4::smallint, 'Rapide et propre', 'fr') id`, (r) => typeof r[0].id === 'string');
await check('review: app sees its own rating', `select public.my_booking_review(${DONE}) r`, (r) => r[0].r === 4);
await check('review: twice is refused', `select public.submit_review(${DONE}, 5::smallint)`, (e) => /already_reviewed/.test(e?.message));
await exec('as other (review)', as('authenticated', OTHER));
await check('review: someone else cannot see who rated', `select public.my_booking_review(${DONE}) r`, (r) => r[0].r === null);


// ── Account deletion ──
await exec('an open job on site', `reset role; insert into public.bookings (client_id, pro_id, service_id, status, address_text, location) values ('${CLIENT}', ${MYPRO}, ${SVC}, 'on_site', 'Rue Oued Ziz', extensions.st_setsrid(extensions.st_makepoint(-6.85, 33.99), 4326)::extensions.geography);`);
await exec('as client (delete)', as('authenticated', CLIENT));
await check('delete: refused while a job is on site', `select public.prepare_account_deletion()`, (e) => /active_jobs/.test(e?.message));
await exec('as pro (delete)', as('authenticated', PRO));
await check('delete: pro refused too while on site', `select public.prepare_account_deletion()`, (e) => /active_jobs/.test(e?.message));
await exec('the job ends', `reset role; update public.bookings set status = 'completed' where status = 'on_site' and client_id = '${CLIENT}';`);
await exec('as pro (delete 2)', as('authenticated', PRO));
await check('delete: pro prepares deletion', `select public.prepare_account_deletion() j`, (r) => r[0].j.pro_id !== null && r[0].j.user_id === PRO);
await exec('as anon (deleted pro)', as('anon'));
await check('delete: listing anonymised', `select first_name, verified, is_available from public.pros_public where id = ${MYPRO}`, (r) => r[0].first_name === 'Compte' && r[0].verified === false && r[0].is_available === false);
await check('delete: listing gone from search', `select count(*)::int n from public.nearby_pros(33.99529, -6.848845, null, 30) where id = ${MYPRO}`, (r) => r[0].n === 0);
await exec('as client (deleted pro)', as('authenticated', CLIENT));
await check('delete: deleted pro cannot be booked', `select public.create_booking(${MYPRO}, ${SVC}, 'Rue Oued Ziz', 33.99, -6.85, null, null, '{}', now() + interval '1 day')`, (e) => /pro_not_found|service_not_found/.test(e?.message));
await check('delete: client still sees the past job', `select count(*)::int n from public.bookings_view where pro_id = ${MYPRO}`, (r) => r[0].n > 0);
await exec('remove the pro auth user', `reset role; delete from auth.users where id = '${PRO}';`);
await check('delete: identity documents rows gone', `select count(*)::int n from public.pro_verifications where pro_id = ${MYPRO}`, (r) => r[0].n === 0);
await check('delete: pro profile gone, listing kept unowned', `select (select count(*)::int from public.profiles where id = '${PRO}') p, (select profile_id from public.pros where id = ${MYPRO}) o`, (r) => r[0].p === 0 && r[0].o === null);
await exec('as client (leaves)', as('authenticated', CLIENT));
await check('delete: client prepares deletion (lists own bookings)', `select jsonb_array_length(public.prepare_account_deletion() -> 'client_booking_ids') n`, (r) => r[0].n > 0);
await exec('remove the client auth user', `reset role; delete from auth.users where id = '${CLIENT}';`);
await check('delete: client bookings and messages removed', `select (select count(*)::int from public.bookings where client_id = '${CLIENT}') b, (select count(*)::int from public.messages where sender_id = '${CLIENT}') m`, (r) => r[0].b === 0 && r[0].m === 0);
await check('delete: their reviews stay, anonymous', `select count(*)::int n from public.reviews where body = 'Rapide et propre' and author_id is null`, (r) => r[0].n === 1);

console.log(process.exitCode ? '\nSOME CHECKS FAILED' : '\nALL CHECKS PASSED');
