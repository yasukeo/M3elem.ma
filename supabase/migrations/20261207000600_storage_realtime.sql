-- Hrayfi · 6/6 · Storage buckets and Realtime

-- ── Storage ─────────────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('pro-photos', 'pro-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/heic']),
  ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('booking-photos', 'booking-photos', false, 8388608, array['image/jpeg', 'image/png', 'image/webp', 'image/heic'])
on conflict (id) do nothing;

-- Avatars: {uid}/... — public read, owner writes.
create policy "avatars: owner uploads" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars: owner replaces" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- Pro work photos: {pro_id}/... — public read, the pro writes.
create policy "pro photos: pro uploads" on storage.objects for insert to authenticated
  with check (bucket_id = 'pro-photos' and public.owns_pro(((storage.foldername(name))[1])::uuid));
create policy "pro photos: pro deletes" on storage.objects for delete to authenticated
  using (bucket_id = 'pro-photos' and public.owns_pro(((storage.foldername(name))[1])::uuid));

-- Booking photos: {client_uid}/{file} — private to the client and the booked pro.
create policy "booking photos: client uploads" on storage.objects for insert to authenticated
  with check (bucket_id = 'booking-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "booking photos: client reads" on storage.objects for select to authenticated
  using (bucket_id = 'booking-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "booking photos: pro reads" on storage.objects for select to authenticated
  using (
    bucket_id = 'booking-photos'
    and exists (
      select 1 from public.bookings b
      where name = any (b.photo_paths) and public.owns_pro(b.pro_id)
    )
  );

-- ── Realtime ────────────────────────────────────────────────────────────────
-- Postgres Changes respect RLS, so each client only receives rows it may read.
alter publication supabase_realtime add table public.pro_live_locations, public.bookings, public.messages;
