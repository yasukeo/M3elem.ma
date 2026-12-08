-- Hrayfi · 15 · Account deletion (App Store / Play Store requirement)
-- The app calls the delete-account Edge Function, which runs prepare_account_deletion()
-- as the user, removes their files from Storage, then deletes the auth user.

-- A deleted pro's listing stays (clients keep their history) but is anonymised and unlisted.
alter table public.pros add column deleted_at timestamptz;
-- Search (security invoker) filters on it, so the public may read it.
grant select (deleted_at) on public.pros to anon, authenticated;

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
  where p.deleted_at is null
    and extensions.st_dwithin(p.location, o.g, least(greatest(radius_km, 0.5), 100) * 1000)
    and (nearby_pros.category is null or p.category_slug = nearby_pros.category
         or exists (select 1 from public.pro_categories pc where pc.pro_id = p.id and pc.category_slug = nearby_pros.category))
  order by p.location operator(extensions.<->) o.g
  limit 200
$$;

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
  v_point extensions.geography;
  v_id uuid;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;

  -- ── Input bounds ──
  if p_address_text is null or length(trim(p_address_text)) not between 3 and 300 then raise exception 'invalid_address'; end if;
  if p_address_details is not null and length(p_address_details) > 300 then raise exception 'invalid_address'; end if;
  if p_problem is not null and length(p_problem) > 2000 then raise exception 'problem_too_long'; end if;
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then raise exception 'invalid_location'; end if;
  if coalesce(cardinality(p_photo_paths), 0) > 6 then raise exception 'too_many_photos'; end if;
  if p_scheduled_at is not null and p_scheduled_at < now() - interval '5 minutes' then raise exception 'scheduled_in_past'; end if;
  if p_scheduled_at is not null and p_scheduled_at > now() + interval '30 days' then raise exception 'scheduled_too_far'; end if;
  if exists (select 1 from unnest(p_photo_paths) path where split_part(path, '/', 1) <> v_uid::text) then
    raise exception 'invalid_photo_path';
  end if;

  -- ── Pro and service ──
  select * into v_pro from public.pros where id = p_pro_id;
  if not found or v_pro.deleted_at is not null then raise exception 'pro_not_found'; end if;
  if v_pro.profile_id = v_uid then raise exception 'own_listing'; end if;
  -- "As soon as possible" needs a pro who is on duty; scheduled jobs can wait for them.
  if p_scheduled_at is null and not v_pro.is_available then raise exception 'pro_unavailable'; end if;

  select * into v_service from public.pro_services where id = p_service_id and pro_id = p_pro_id and active;
  if not found then raise exception 'service_not_found'; end if;

  v_point := extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography;
  if extensions.st_distance(v_pro.location, v_point) > 150000 then raise exception 'too_far'; end if;

  -- ── Anti-spam: a few open jobs at once, a capped number per day ──
  if (select count(*) from public.bookings b
       where b.client_id = v_uid and b.status in ('pending', 'confirmed', 'en_route', 'on_site')) >= 3 then
    raise exception 'too_many_active';
  end if;
  if (select count(*) from public.bookings b
       where b.client_id = v_uid and b.created_at > now() - interval '24 hours') >= 10 then
    raise exception 'rate_limited';
  end if;

  insert into public.bookings (
    client_id, pro_id, service_id, status, problem_description, photo_paths,
    address_text, address_details, location, scheduled_at, price_estimate, travel_fee, eta_minutes
  ) values (
    v_uid, p_pro_id, p_service_id,
    (case when v_pro.profile_id is null then 'confirmed' else 'pending' end)::public.booking_status,
    nullif(trim(p_problem), ''), coalesce(p_photo_paths, '{}'),
    trim(p_address_text), nullif(trim(p_address_details), ''),
    v_point,
    p_scheduled_at, v_service.price_from, v_pro.travel_fee,
    case when p_scheduled_at is null then greatest(5, least(60, round(
      extensions.st_distance(v_pro.location, v_point) / 1000.0 * 3 + 4
    )))::smallint end
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke execute on function public.create_booking from public, anon;
grant execute on function public.create_booking to authenticated, service_role;

-- Runs as the user who is leaving. Refuses while a job is open; anonymises their
-- pro listing and drops identity documents rows. Returns what Storage must clean.
create or replace function public.prepare_account_deletion()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_pro uuid;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  select id into v_pro from public.pros where profile_id = v_uid;

  if exists (
    select 1 from public.bookings b
    where (b.client_id = v_uid or (v_pro is not null and b.pro_id = v_pro))
      and b.status in ('confirmed', 'en_route', 'on_site')
  ) then
    raise exception 'active_jobs';
  end if;

  -- bookings.cancelled_by has no ON DELETE rule: let go of the user's id there.
  update public.bookings set cancelled_by = null where cancelled_by = v_uid;

  -- Requests nobody accepted yet are simply cancelled.
  update public.bookings set status = 'cancelled', cancel_reason = 'account_deleted'
   where status = 'pending' and (client_id = v_uid or (v_pro is not null and pro_id = v_pro));

  if v_pro is not null then
    update public.pros
       set deleted_at = now(), is_available = false, verified = false,
           first_name = 'Compte', last_name = 'supprimé', full_name_ar = 'حساب محذوف',
           bio = null, phone = null, vehicle_model = null, vehicle_color = null,
           plate_number = null, plate_letter = null, plate_region = null
     where id = v_pro;
    delete from public.pro_verifications where pro_id = v_pro;
    delete from public.pro_live_locations where pro_id = v_pro;
    update public.pro_services set active = false where pro_id = v_pro;
  end if;

  return jsonb_build_object(
    'user_id', v_uid,
    'pro_id', v_pro,
    'client_booking_ids', coalesce((select jsonb_agg(b.id) from public.bookings b where b.client_id = v_uid), '[]'::jsonb)
  );
end;
$$;

revoke execute on function public.prepare_account_deletion from public, anon;
grant execute on function public.prepare_account_deletion to authenticated, service_role;
