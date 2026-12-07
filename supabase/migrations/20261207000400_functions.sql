-- Hrayfi · 4/6 · Public views and RPCs (search, booking lifecycle, live location, reviews)

-- ── Public pro listing (no phone), with plain lat/lng for the app ───────────
create or replace view public.pros_public
with (security_invoker = true)
as
select
  p.id, p.slug, p.first_name, p.last_name, p.full_name_ar, p.category_slug, p.area_key,
  extensions.st_y(p.location::extensions.geometry) as lat,
  extensions.st_x(p.location::extensions.geometry) as lng,
  p.bio, p.years_experience, p.languages, p.verified, p.is_available, p.response_minutes,
  p.travel_fee, p.jobs_done, p.rating_avg, p.reviews_count, p.photos_count,
  p.vehicle_model, p.vehicle_color, p.plate_number, p.plate_letter, p.plate_region,
  (select min(s.price_from) from public.pro_services s where s.pro_id = p.id and s.active) as price_from
from public.pros p;

-- ── Bookings with plain lat/lng (RLS of bookings applies: security_invoker) ──
create or replace view public.bookings_view
with (security_invoker = true)
as
select
  b.id, b.client_id, b.pro_id, b.service_id, b.status, b.problem_description, b.photo_paths,
  b.address_text, b.address_details,
  extensions.st_y(b.location::extensions.geometry) as lat,
  extensions.st_x(b.location::extensions.geometry) as lng,
  b.scheduled_at, b.price_estimate, b.travel_fee, b.eta_minutes, b.created_at, b.updated_at
from public.bookings b;

-- ── nearby_pros: the search behind Home, the map and results ────────────────
-- Output columns are latitude/longitude because lat/lng are the input parameter names.
create or replace function public.nearby_pros(
  lat double precision,
  lng double precision,
  category text default null,
  radius_km double precision default 15
)
returns table (
  id uuid, slug text, first_name text, last_name text, full_name_ar text, category_slug text, area_key text,
  latitude double precision, longitude double precision, bio jsonb, years_experience smallint, languages text[],
  verified boolean, is_available boolean, response_minutes smallint, travel_fee integer, jobs_done integer,
  rating_avg numeric, reviews_count integer, photos_count integer, vehicle_model text, vehicle_color jsonb,
  plate_number text, plate_letter text, plate_region smallint, price_from integer, distance_km double precision
)
language sql
stable
security invoker
set search_path = ''
as $$
  with origin as (
    select extensions.st_setsrid(extensions.st_makepoint(nearby_pros.lng, nearby_pros.lat), 4326)::extensions.geography as g
  )
  select
    v.id, v.slug, v.first_name, v.last_name, v.full_name_ar, v.category_slug, v.area_key,
    v.lat as latitude, v.lng as longitude, v.bio, v.years_experience, v.languages, v.verified, v.is_available, v.response_minutes,
    v.travel_fee, v.jobs_done, v.rating_avg, v.reviews_count, v.photos_count, v.vehicle_model, v.vehicle_color,
    v.plate_number, v.plate_letter, v.plate_region, v.price_from,
    extensions.st_distance(p.location, o.g) / 1000.0 as distance_km
  from public.pros p
  join public.pros_public v on v.id = p.id
  cross join origin o
  where extensions.st_dwithin(p.location, o.g, least(greatest(radius_km, 0.5), 100) * 1000)
    and (nearby_pros.category is null or p.category_slug = nearby_pros.category
         or exists (select 1 from public.pro_categories pc where pc.pro_id = p.id and pc.category_slug = nearby_pros.category))
  order by p.location operator(extensions.<->) o.g
  limit 200
$$;

-- ── Booking lifecycle ───────────────────────────────────────────────────────

-- Client creates a booking. Prices and fees are taken from the database, never from the app.
create or replace function public.create_booking(
  p_pro_id uuid,
  p_service_id uuid,
  p_address_text text,
  p_lat double precision,
  p_lng double precision,
  p_address_details text default null,
  p_problem text default null,
  p_photo_paths text[] default '{}',
  p_scheduled_at timestamptz default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_service public.pro_services;
  v_pro public.pros;
  v_id uuid;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;

  select * into v_pro from public.pros where id = p_pro_id;
  if not found then raise exception 'pro_not_found'; end if;

  select * into v_service from public.pro_services where id = p_service_id and pro_id = p_pro_id and active;
  if not found then raise exception 'service_not_found'; end if;

  if p_scheduled_at is not null and p_scheduled_at < now() - interval '5 minutes' then
    raise exception 'scheduled_in_past';
  end if;

  -- Photos must sit in the client's own folder of the booking-photos bucket.
  if exists (select 1 from unnest(p_photo_paths) path where split_part(path, '/', 1) <> v_uid::text) then
    raise exception 'invalid_photo_path';
  end if;

  insert into public.bookings (
    client_id, pro_id, service_id, status, problem_description, photo_paths,
    address_text, address_details, location, scheduled_at, price_estimate, travel_fee, eta_minutes
  ) values (
    v_uid, p_pro_id, p_service_id,
    -- Phase 2: bookings are auto-confirmed. Phase 3 (pro app) starts them as 'pending'.
    'confirmed',
    nullif(trim(p_problem), ''), coalesce(p_photo_paths, '{}'),
    p_address_text, nullif(trim(p_address_details), ''),
    extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography,
    p_scheduled_at, v_service.price_from, v_pro.travel_fee,
    case when p_scheduled_at is null then greatest(5, least(60, round(
      extensions.st_distance(v_pro.location, extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography) / 1000.0 * 3 + 4
    )))::smallint end
  )
  returning id into v_id;

  return v_id;
end;
$$;

-- The client's own security code.
create or replace function public.my_booking_code(p_booking_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select s.security_code
  from public.booking_secrets s
  join public.bookings b on b.id = s.booking_id
  where s.booking_id = p_booking_id and b.client_id = auth.uid()
$$;

create or replace function public.cancel_booking(p_booking_id uuid, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.bookings
     set status = 'cancelled', cancelled_by = auth.uid(), cancel_reason = nullif(trim(p_reason), '')
   where id = p_booking_id
     and client_id = auth.uid()
     and status in ('pending', 'confirmed', 'en_route');
  if not found then raise exception 'cannot_cancel'; end if;
end;
$$;

-- Pro side (phase 3 app; also used by scripts/simulate-pro.ts through the service role).
create or replace function public.update_booking_status(p_booking_id uuid, p_status public.booking_status)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_current public.booking_status;
  v_verified timestamptz;
begin
  select b.status, s.verified_at into v_current, v_verified
  from public.bookings b
  join public.pros p on p.id = b.pro_id
  left join public.booking_secrets s on s.booking_id = b.id
  where b.id = p_booking_id and (p.profile_id = auth.uid() or auth.role() = 'service_role');
  if not found then raise exception 'not_your_booking'; end if;

  if not (
       (v_current = 'pending' and p_status in ('confirmed', 'cancelled'))
    or (v_current = 'confirmed' and p_status in ('en_route', 'cancelled'))
    or (v_current = 'en_route' and p_status = 'on_site')
    or (v_current = 'on_site' and p_status = 'completed' and v_verified is not null)
  ) then
    raise exception 'invalid_transition % -> %', v_current, p_status;
  end if;

  update public.bookings
     set status = p_status,
         cancelled_by = case when p_status = 'cancelled' then auth.uid() else cancelled_by end
   where id = p_booking_id;

  if p_status = 'completed' then
    update public.pros p set jobs_done = jobs_done + 1 from public.bookings b where b.id = p_booking_id and p.id = b.pro_id;
  end if;
end;
$$;

-- Pro types the code the client gives them on arrival.
create or replace function public.verify_security_code(p_booking_id uuid, p_code text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ok boolean;
begin
  select s.security_code = p_code into v_ok
  from public.booking_secrets s
  join public.bookings b on b.id = s.booking_id
  join public.pros p on p.id = b.pro_id
  where s.booking_id = p_booking_id and b.status = 'on_site'
    and (p.profile_id = auth.uid() or auth.role() = 'service_role');

  if coalesce(v_ok, false) then
    update public.booking_secrets set verified_at = now() where booking_id = p_booking_id;
    return true;
  end if;
  return false;
end;
$$;

-- Pro phone, only for the client of an ongoing booking.
create or replace function public.booking_pro_contact(p_booking_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.phone
  from public.bookings b
  join public.pros p on p.id = b.pro_id
  where b.id = p_booking_id and b.client_id = auth.uid()
    and b.status in ('confirmed', 'en_route', 'on_site')
$$;

-- Pro app pushes its position while en route.
create or replace function public.upsert_live_location(
  p_lat double precision, p_lng double precision, p_heading real default null, p_speed_kmh real default null,
  p_pro_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pro uuid;
begin
  if auth.role() = 'service_role' then
    v_pro := p_pro_id;
  else
    select id into v_pro from public.pros where profile_id = auth.uid();
  end if;
  if v_pro is null then raise exception 'not_a_pro'; end if;

  insert into public.pro_live_locations (pro_id, location, lat, lng, heading, speed_kmh, updated_at)
  values (v_pro, extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography,
          p_lat, p_lng, p_heading, p_speed_kmh, now())
  on conflict (pro_id) do update
    set location = excluded.location, lat = excluded.lat, lng = excluded.lng,
        heading = excluded.heading, speed_kmh = excluded.speed_kmh, updated_at = now();
end;
$$;

-- Client reviews a completed job, once.
create or replace function public.submit_review(p_booking_id uuid, p_rating smallint, p_body text default null, p_language text default 'fr')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_booking public.bookings;
  v_name text;
  v_id uuid;
begin
  select * into v_booking from public.bookings where id = p_booking_id and client_id = auth.uid() and status = 'completed';
  if not found then raise exception 'cannot_review'; end if;

  select coalesce(nullif(trim(first_name), ''), 'Client') || coalesce(' ' || left(nullif(trim(last_name), ''), 1) || '.', '')
    into v_name
  from public.profiles where id = auth.uid();

  insert into public.reviews (booking_id, pro_id, author_id, author_display_name, service_id, rating, body, language)
  values (p_booking_id, v_booking.pro_id, auth.uid(), v_name, v_booking.service_id, p_rating, nullif(trim(p_body), ''), p_language)
  returning id into v_id;
  return v_id;
end;
$$;

-- Only signed-in users may call the write RPCs; search stays public.
revoke execute on function public.create_booking, public.my_booking_code, public.cancel_booking,
  public.update_booking_status, public.verify_security_code, public.booking_pro_contact,
  public.upsert_live_location, public.submit_review from public, anon;
grant execute on function public.create_booking, public.my_booking_code, public.cancel_booking,
  public.update_booking_status, public.verify_security_code, public.booking_pro_contact,
  public.upsert_live_location, public.submit_review to authenticated, service_role;
grant execute on function public.nearby_pros to anon, authenticated;
