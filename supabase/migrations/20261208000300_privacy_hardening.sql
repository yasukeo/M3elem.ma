-- Hrayfi · 12 · Privacy: hide account ids, lock unfinished shop writes, safer storage checks, sane bounds

-- ── Reviews: the public sees the display name, never the author's account or booking ──
revoke select on public.reviews from anon, authenticated;
grant select (id, pro_id, author_display_name, service_id, rating, body, body_i18n, language, created_at)
  on public.reviews to anon, authenticated;

-- ── Pros: which account owns a listing stays private ──
revoke select (profile_id) on public.pros from anon, authenticated;

-- The signed-in user's own listing id (replaces filtering pros by profile_id from the app).
create or replace function public.my_pro_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.pros where profile_id = auth.uid()
$$;
revoke execute on function public.my_pro_id from public, anon;
grant execute on function public.my_pro_id to authenticated, service_role;

-- ── Shops and products: no public writes until the shop owner flow ships ──
revoke insert, update, delete on public.shops, public.products from anon, authenticated;

-- ── Storage: compare folder names as text so a non-uuid folder can never make a policy throw ──
create or replace function public.owns_pro_folder(p_folder text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.pros where id::text = p_folder and profile_id = auth.uid())
$$;
revoke execute on function public.owns_pro_folder from public, anon;
grant execute on function public.owns_pro_folder to authenticated, service_role;

alter policy "pro photos: pro uploads" on storage.objects
  with check (bucket_id = 'pro-photos' and public.owns_pro_folder((storage.foldername(name))[1]));
alter policy "pro photos: pro deletes" on storage.objects
  using (bucket_id = 'pro-photos' and public.owns_pro_folder((storage.foldername(name))[1]));

-- ── Bounds on what a pro can edit on their own listing ──
alter table public.pros
  add constraint pros_travel_fee_max check (travel_fee <= 1000),
  add constraint pros_response_minutes_range check (response_minutes between 1 and 240),
  add constraint pros_bio_size check (bio is null or length(bio::text) <= 4000);
