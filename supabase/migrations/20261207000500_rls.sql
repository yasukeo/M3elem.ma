-- Hrayfi · 5/6 · Row Level Security on every table, plus column privileges

alter table public.profiles enable row level security;
alter table public.areas enable row level security;
alter table public.categories enable row level security;
alter table public.pros enable row level security;
alter table public.pro_categories enable row level security;
alter table public.pro_services enable row level security;
alter table public.pro_photos enable row level security;
alter table public.shops enable row level security;
alter table public.products enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_secrets enable row level security;
alter table public.reviews enable row level security;
alter table public.messages enable row level security;
alter table public.pro_live_locations enable row level security;

-- Helper: is the signed-in user the owner of this pro listing?
create or replace function public.owns_pro(p_pro_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.pros where id = p_pro_id and profile_id = auth.uid())
$$;

-- ── Public catalog: readable by everyone (guests browse before signing in) ──
create policy "catalog: read areas" on public.areas for select to anon, authenticated using (true);
create policy "catalog: read categories" on public.categories for select to anon, authenticated using (true);
create policy "catalog: read pros" on public.pros for select to anon, authenticated using (true);
create policy "catalog: read pro categories" on public.pro_categories for select to anon, authenticated using (true);
create policy "catalog: read active services" on public.pro_services for select to anon, authenticated
  using (active or public.owns_pro(pro_id));
create policy "catalog: read pro photos" on public.pro_photos for select to anon, authenticated using (true);
create policy "catalog: read shops" on public.shops for select to anon, authenticated using (true);
create policy "catalog: read products" on public.products for select to anon, authenticated using (true);
create policy "catalog: read reviews" on public.reviews for select to anon, authenticated using (true);

-- pros.phone is private: grant every other column.
revoke select, insert, update, delete on public.pros from anon, authenticated;
grant select (
  id, slug, profile_id, first_name, last_name, full_name_ar, category_slug, area_key, location, bio,
  years_experience, languages, verified, is_available, response_minutes, travel_fee, jobs_done,
  rating_avg, reviews_count, photos_count, vehicle_model, vehicle_color, plate_number, plate_letter,
  plate_region, created_at, updated_at
) on public.pros to anon, authenticated;
grant select on public.pros_public to anon, authenticated;

-- Pros edit their own listing (not verification, rating or counters).
grant update (bio, languages, is_available, response_minutes, travel_fee, vehicle_model, vehicle_color,
  plate_number, plate_letter, plate_region) on public.pros to authenticated;
create policy "pros: owner updates listing" on public.pros for update to authenticated
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());

create policy "pro services: owner manages" on public.pro_services for all to authenticated
  using (public.owns_pro(pro_id)) with check (public.owns_pro(pro_id));
create policy "pro photos: owner manages" on public.pro_photos for all to authenticated
  using (public.owns_pro(pro_id)) with check (public.owns_pro(pro_id));
create policy "pro categories: owner manages" on public.pro_categories for all to authenticated
  using (public.owns_pro(pro_id)) with check (public.owns_pro(pro_id));

create policy "shops: owner manages" on public.shops for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "products: shop owner manages" on public.products for all to authenticated
  using (exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid()));

-- ── Profiles: private to their owner; role is not self-editable ─────────────
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (first_name, last_name, full_name_ar, avatar_path, preferred_language) on public.profiles to authenticated;
create policy "profiles: read own" on public.profiles for select to authenticated using (id = auth.uid());
create policy "profiles: update own" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- ── Bookings: visible to their client and to the pro; writes go through RPCs ─
revoke insert, update, delete on public.bookings from anon, authenticated;
create policy "bookings: client reads own" on public.bookings for select to authenticated using (client_id = auth.uid());
grant select on public.bookings_view to authenticated;
create policy "bookings: pro reads assigned" on public.bookings for select to authenticated using (public.owns_pro(pro_id));

-- Security codes: the client only (pros verify through verify_security_code()).
revoke all on public.booking_secrets from anon, authenticated;
grant select on public.booking_secrets to authenticated;
create policy "secrets: client reads own" on public.booking_secrets for select to authenticated
  using (exists (select 1 from public.bookings b where b.id = booking_id and b.client_id = auth.uid()));

-- Reviews are written only by submit_review().
revoke insert, update, delete on public.reviews from anon, authenticated;

-- ── Messages: booking participants only ─────────────────────────────────────
revoke update, delete on public.messages from anon, authenticated;
create policy "messages: participants read" on public.messages for select to authenticated
  using (exists (
    select 1 from public.bookings b
    where b.id = booking_id and (b.client_id = auth.uid() or public.owns_pro(b.pro_id))
  ));
create policy "messages: participants send" on public.messages for insert to authenticated
  with check (
    sender_id = auth.uid()
    and exists (
      select 1 from public.bookings b
      where b.id = booking_id and b.status <> 'cancelled'
        and (b.client_id = auth.uid() or public.owns_pro(b.pro_id))
    )
  );

-- ── Live locations: the pro, and clients with an ongoing booking with them ──
revoke insert, update, delete on public.pro_live_locations from anon, authenticated;
create policy "live location: pro reads own" on public.pro_live_locations for select to authenticated
  using (public.owns_pro(pro_id));
create policy "live location: client of ongoing booking" on public.pro_live_locations for select to authenticated
  using (exists (
    select 1 from public.bookings b
    where b.pro_id = pro_live_locations.pro_id and b.client_id = auth.uid()
      and b.status in ('confirmed', 'en_route', 'on_site')
  ));
