-- Hrayfi · 11 · Booking guards: input bounds, anti-spam limits, availability; live location only while driving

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
  if not found then raise exception 'pro_not_found'; end if;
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

-- A client sees where the pro is only while the pro is driving to them,
-- not hours before a scheduled job (the pro may be with someone else).
alter policy "live location: client of ongoing booking" on public.pro_live_locations
  using (exists (
    select 1 from public.bookings b
    where b.pro_id = pro_live_locations.pro_id and b.client_id = auth.uid()
      and b.status = 'en_route'
  ));
alter policy "live location: client of ongoing booking" on public.pro_live_locations
  rename to "live location: client while pro is on the way";
