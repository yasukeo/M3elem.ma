-- Hrayfi · 10 · The 4-digit job code: strong randomness and a brute-force limit

-- Codes come from gen_random_uuid() (pg_strong_random) instead of random().
alter table public.booking_secrets
  alter column security_code set default lpad((abs(hashtextextended(gen_random_uuid()::text, 0)) % 10000)::text, 4, '0');

-- 5 wrong tries lock the code for 15 minutes: 10 000 codes would take ~500 hours to sweep.
alter table public.booking_secrets
  add column failed_attempts smallint not null default 0,
  add column locked_until timestamptz;

create or replace function public.verify_security_code(p_booking_id uuid, p_code text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_secret public.booking_secrets;
begin
  select s.* into v_secret
  from public.booking_secrets s
  join public.bookings b on b.id = s.booking_id
  join public.pros p on p.id = b.pro_id
  where s.booking_id = p_booking_id and b.status = 'on_site'
    and (p.profile_id = auth.uid() or auth.role() = 'service_role')
  for update of s;
  if not found then return false; end if;

  if v_secret.locked_until is not null and v_secret.locked_until > now() then
    raise exception 'code_locked';
  end if;

  if v_secret.security_code = p_code then
    update public.booking_secrets
       set verified_at = now(), failed_attempts = 0, locked_until = null
     where booking_id = p_booking_id;
    return true;
  end if;

  update public.booking_secrets
     set failed_attempts = case when failed_attempts + 1 >= 5 then 0 else failed_attempts + 1 end,
         locked_until = case when failed_attempts + 1 >= 5 then now() + interval '15 minutes' else null end
   where booking_id = p_booking_id;
  return false;
end;
$$;

revoke execute on function public.verify_security_code from public, anon;
grant execute on function public.verify_security_code to authenticated, service_role;
