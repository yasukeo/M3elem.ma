-- Hrayfi · 13 · Pro identity verification: CIN + selfie, reviewed by an admin

create type public.verification_status as enum ('pending', 'approved', 'rejected');

create table public.pro_verifications (
  id uuid primary key default gen_random_uuid(),
  pro_id uuid not null references public.pros (id) on delete cascade,
  status public.verification_status not null default 'pending',
  -- Moroccan CNIE number: 1–2 letters then up to 6 digits (e.g. AB123456).
  cin_number text not null check (cin_number ~ '^[A-Z]{1,2}[0-9]{1,6}$'),
  id_front_path text not null,
  id_back_path text not null,
  selfie_path text not null,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles (id) on delete set null,
  rejection_reason text check (length(rejection_reason) <= 300)
);
create index pro_verifications_pro_idx on public.pro_verifications (pro_id, submitted_at desc);
create unique index pro_verifications_one_pending on public.pro_verifications (pro_id) where status = 'pending';

-- Identity documents never leave the server except through the RPCs below.
alter table public.pro_verifications enable row level security;
revoke all on public.pro_verifications from anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
$$;

-- ── Pro side ────────────────────────────────────────────────────────────────

-- Latest request of the signed-in pro (null when they never applied).
create or replace function public.my_verification()
returns table (status public.verification_status, submitted_at timestamptz, reviewed_at timestamptz, rejection_reason text)
language sql
stable
security definer
set search_path = ''
as $$
  select v.status, v.submitted_at, v.reviewed_at, v.rejection_reason
  from public.pro_verifications v
  join public.pros p on p.id = v.pro_id
  where p.profile_id = auth.uid()
  order by v.submitted_at desc
  limit 1
$$;

create or replace function public.submit_pro_verification(p_cin text, p_front text, p_back text, p_selfie text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pro public.pros;
  v_cin text := upper(regexp_replace(coalesce(p_cin, ''), '[^A-Za-z0-9]', '', 'g'));
  v_id uuid;
begin
  select * into v_pro from public.pros where profile_id = auth.uid();
  if not found then raise exception 'not_a_pro'; end if;
  if v_pro.verified then raise exception 'already_verified'; end if;
  if exists (select 1 from public.pro_verifications where pro_id = v_pro.id and status = 'pending') then
    raise exception 'already_pending';
  end if;
  if (select count(*) from public.pro_verifications where pro_id = v_pro.id and submitted_at > now() - interval '24 hours') >= 3 then
    raise exception 'rate_limited';
  end if;
  if v_cin !~ '^[A-Z]{1,2}[0-9]{1,6}$' then raise exception 'invalid_cin'; end if;
  -- The three photos must sit in this listing's folder of the private bucket.
  if split_part(p_front, '/', 1) <> v_pro.id::text
     or split_part(p_back, '/', 1) <> v_pro.id::text
     or split_part(p_selfie, '/', 1) <> v_pro.id::text
     or p_front = p_back or p_front = p_selfie or p_back = p_selfie then
    raise exception 'invalid_photo_path';
  end if;

  insert into public.pro_verifications (pro_id, cin_number, id_front_path, id_back_path, selfie_path)
  values (v_pro.id, v_cin, p_front, p_back, p_selfie)
  returning id into v_id;
  return v_id;
end;
$$;

-- ── Admin side ──────────────────────────────────────────────────────────────

create or replace function public.admin_list_verifications(p_status public.verification_status default 'pending')
returns table (
  id uuid, pro_id uuid, first_name text, last_name text, full_name_ar text, category_slug text, area_key text,
  phone text, listing_created_at timestamptz, cin_number text, id_front_path text, id_back_path text, selfie_path text,
  status public.verification_status, submitted_at timestamptz, reviewed_at timestamptz, rejection_reason text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  return query
    select v.id, p.id, p.first_name, p.last_name, p.full_name_ar, p.category_slug, p.area_key,
           p.phone, p.created_at, v.cin_number, v.id_front_path, v.id_back_path, v.selfie_path,
           v.status, v.submitted_at, v.reviewed_at, v.rejection_reason
    from public.pro_verifications v
    join public.pros p on p.id = v.pro_id
    where v.status = p_status
    order by v.submitted_at
    limit 100;
end;
$$;

create or replace function public.admin_review_verification(p_id uuid, p_approve boolean, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.pro_verifications;
  v_owner uuid;
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  select * into v_row from public.pro_verifications where id = p_id for update;
  if not found or v_row.status <> 'pending' then raise exception 'not_pending'; end if;
  select profile_id into v_owner from public.pros where id = v_row.pro_id;
  if v_owner = auth.uid() then raise exception 'own_listing'; end if;
  if not p_approve and length(trim(coalesce(p_reason, ''))) < 3 then raise exception 'reason_required'; end if;

  update public.pro_verifications
     set status = case when p_approve then 'approved' else 'rejected' end::public.verification_status,
         reviewed_at = now(),
         reviewed_by = auth.uid(),
         rejection_reason = case when p_approve then null else left(trim(p_reason), 300) end
   where id = p_id;

  if p_approve then
    update public.pros set verified = true where id = v_row.pro_id;
  end if;
end;
$$;

revoke execute on function public.is_admin, public.my_verification, public.submit_pro_verification,
  public.admin_list_verifications, public.admin_review_verification from public, anon;
grant execute on function public.is_admin, public.my_verification, public.submit_pro_verification,
  public.admin_list_verifications, public.admin_review_verification to authenticated, service_role;

-- ── Private bucket: pro-verification/{pro_id}/{file} ────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('pro-verification', 'pro-verification', false, 8388608, array['image/jpeg', 'image/png', 'image/webp', 'image/heic'])
on conflict (id) do nothing;

create policy "verification: pro uploads own" on storage.objects for insert to authenticated
  with check (bucket_id = 'pro-verification' and public.owns_pro_folder((storage.foldername(name))[1]));
create policy "verification: pro or admin reads" on storage.objects for select to authenticated
  using (bucket_id = 'pro-verification' and (public.owns_pro_folder((storage.foldername(name))[1]) or public.is_admin()));
