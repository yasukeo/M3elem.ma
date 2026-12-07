-- Hrayfi · 8 · Pro mode: listings created from the app, request accept/decline, completion with final price

-- ── Final price agreed on site (earnings) ───────────────────────────────────
alter table public.bookings add column final_price integer check (final_price >= 0);

-- New columns go at the end so the view can be replaced in place.
create or replace view public.bookings_view
with (security_invoker = true)
as
select
  b.id, b.client_id, b.pro_id, b.service_id, b.status, b.problem_description, b.photo_paths,
  b.address_text, b.address_details,
  extensions.st_y(b.location::extensions.geometry) as lat,
  extensions.st_x(b.location::extensions.geometry) as lng,
  b.scheduled_at, b.price_estimate, b.travel_fee, b.eta_minutes, b.created_at, b.updated_at,
  (b.cancelled_by is not null and b.cancelled_by <> b.client_id) as cancelled_by_pro,
  b.final_price
from public.bookings b;

-- ── Client books: pros with an account must accept; demo listings auto-confirm ─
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
  if v_pro.profile_id = v_uid then raise exception 'own_listing'; end if;

  select * into v_service from public.pro_services where id = p_service_id and pro_id = p_pro_id and active;
  if not found then raise exception 'service_not_found'; end if;

  if p_scheduled_at is not null and p_scheduled_at < now() - interval '5 minutes' then
    raise exception 'scheduled_in_past';
  end if;

  if exists (select 1 from unnest(p_photo_paths) path where split_part(path, '/', 1) <> v_uid::text) then
    raise exception 'invalid_photo_path';
  end if;

  insert into public.bookings (
    client_id, pro_id, service_id, status, problem_description, photo_paths,
    address_text, address_details, location, scheduled_at, price_estimate, travel_fee, eta_minutes
  ) values (
    v_uid, p_pro_id, p_service_id,
    (case when v_pro.profile_id is null then 'confirmed' else 'pending' end)::public.booking_status,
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

-- ── A signed-in user creates their pro listing ──────────────────────────────
-- p_services: [{"name": {"fr": "...", "ar": "...", "en": "...", "es": "..."}, "duration_min": 30, "duration_max": 60, "price_from": 150}, ...]
create or replace function public.become_pro(
  p_first_name text,
  p_last_name text,
  p_category_slug text,
  p_area_key text,
  p_years_experience smallint,
  p_languages text[],
  p_travel_fee integer,
  p_services jsonb,
  p_full_name_ar text default null,
  p_bio text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_center extensions.geography;
  v_phone text;
  v_id uuid;
  v_first text := trim(p_first_name);
  v_last text := trim(p_last_name);
  v_bio text := nullif(trim(p_bio), '');
  v_service jsonb;
  v_sort smallint := 0;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if exists (select 1 from public.pros where profile_id = v_uid) then raise exception 'already_pro'; end if;
  if length(v_first) not between 1 and 40 or length(v_last) not between 1 and 40 then raise exception 'invalid_name'; end if;
  if not exists (select 1 from public.categories where slug = p_category_slug and type = 'service') then raise exception 'invalid_category'; end if;
  select center into v_center from public.areas where key = p_area_key;
  if v_center is null then raise exception 'invalid_area'; end if;
  if p_years_experience not between 0 and 70 or p_travel_fee not between 0 and 1000 then raise exception 'invalid_numbers'; end if;
  if jsonb_typeof(p_services) <> 'array' or jsonb_array_length(p_services) not between 1 and 10 then raise exception 'invalid_services'; end if;
  if v_bio is not null and length(v_bio) > 600 then raise exception 'bio_too_long'; end if;

  select phone into v_phone from public.profiles where id = v_uid;

  insert into public.pros (
    slug, profile_id, first_name, last_name, full_name_ar, category_slug, area_key, location, bio,
    years_experience, languages, verified, is_available, response_minutes, travel_fee, phone
  ) values (
    regexp_replace(lower(v_first || '-' || v_last), '[^a-z0-9]+', '-', 'g') || '-' || substr(md5(v_uid::text), 1, 6),
    v_uid, v_first, v_last, coalesce(nullif(trim(p_full_name_ar), ''), v_first || ' ' || v_last),
    p_category_slug, p_area_key, v_center,
    -- A pro writes their bio once, in their own language; it is shown as is in every UI language.
    case when v_bio is null then null else jsonb_build_object('fr', v_bio, 'ar', v_bio, 'en', v_bio, 'es', v_bio) end,
    p_years_experience, coalesce(p_languages, '{}'), false, true, 30, p_travel_fee,
    case when v_phone is null then null else '+' || ltrim(v_phone, '+') end
  )
  returning id into v_id;

  for v_service in select * from jsonb_array_elements(p_services) loop
    insert into public.pro_services (pro_id, name, duration_min, duration_max, price_from, sort)
    values (
      v_id, v_service -> 'name', (v_service ->> 'duration_min')::smallint, (v_service ->> 'duration_max')::smallint,
      (v_service ->> 'price_from')::integer, v_sort
    );
    v_sort := v_sort + 1;
  end loop;

  update public.profiles set role = 'pro', first_name = v_first, last_name = v_last where id = v_uid;
  return v_id;
end;
$$;

-- ── The pro sees who they're going to (ongoing jobs only) ───────────────────
create or replace function public.booking_client_contact(p_booking_id uuid)
returns table (first_name text, phone text)
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(pr.first_name, ''), case when pr.phone is null then null else '+' || ltrim(pr.phone, '+') end
  from public.bookings b
  join public.profiles pr on pr.id = b.client_id
  join public.pros p on p.id = b.pro_id
  where b.id = p_booking_id
    and p.profile_id = auth.uid()
    and b.status in ('pending', 'confirmed', 'en_route', 'on_site')
$$;

-- ── Finish the job: code verified on site, final price recorded ─────────────
create or replace function public.complete_booking(p_booking_id uuid, p_final_price integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_final_price is null or p_final_price not between 0 and 1000000 then raise exception 'invalid_price'; end if;

  update public.bookings b
     set status = 'completed', final_price = p_final_price
    from public.pros p, public.booking_secrets s
   where b.id = p_booking_id
     and p.id = b.pro_id and s.booking_id = b.id
     and (p.profile_id = auth.uid() or auth.role() = 'service_role')
     and b.status = 'on_site'
     and s.verified_at is not null;
  if not found then raise exception 'cannot_complete'; end if;

  update public.pros p set jobs_done = jobs_done + 1 from public.bookings b where b.id = p_booking_id and p.id = b.pro_id;
end;
$$;

revoke execute on function public.become_pro, public.booking_client_contact, public.complete_booking from public, anon;
grant execute on function public.become_pro, public.booking_client_contact, public.complete_booking to authenticated, service_role;
-- create_booking was replaced: restate its grants.
revoke execute on function public.create_booking from public, anon;
grant execute on function public.create_booking to authenticated, service_role;
