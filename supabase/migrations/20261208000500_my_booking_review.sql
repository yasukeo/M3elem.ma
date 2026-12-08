-- Hrayfi · 14 · Let a client know whether they already rated a job (review authors stay private)

create or replace function public.my_booking_review(p_booking_id uuid)
returns smallint
language sql
stable
security definer
set search_path = ''
as $$
  select r.rating from public.reviews r
  where r.booking_id = p_booking_id and r.author_id = auth.uid()
$$;

-- Ratings are 1–5 and written in one of the app languages.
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
  if p_rating is null or p_rating not between 1 and 5 then raise exception 'invalid_rating'; end if;
  if p_body is not null and length(p_body) > 1500 then raise exception 'review_too_long'; end if;
  if p_language not in ('fr', 'ar', 'en', 'es') then raise exception 'invalid_language'; end if;

  select * into v_booking from public.bookings where id = p_booking_id and client_id = auth.uid() and status = 'completed';
  if not found then raise exception 'cannot_review'; end if;
  if exists (select 1 from public.reviews where booking_id = p_booking_id) then raise exception 'already_reviewed'; end if;

  select coalesce(nullif(trim(first_name), ''), 'Client') || coalesce(' ' || left(nullif(trim(last_name), ''), 1) || '.', '')
    into v_name
  from public.profiles where id = auth.uid();

  insert into public.reviews (booking_id, pro_id, author_id, author_display_name, service_id, rating, body, language)
  values (p_booking_id, v_booking.pro_id, auth.uid(), v_name, v_booking.service_id, p_rating, nullif(trim(p_body), ''), p_language)
  returning id into v_id;
  return v_id;
end;
$$;

revoke execute on function public.my_booking_review, public.submit_review from public, anon;
grant execute on function public.my_booking_review, public.submit_review to authenticated, service_role;
