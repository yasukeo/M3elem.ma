-- Hrayfi · 3/6 · Bookings, security codes, reviews, messages, live locations

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles (id) on delete cascade,
  pro_id uuid not null references public.pros (id),
  service_id uuid references public.pro_services (id) on delete set null,
  status public.booking_status not null default 'pending',
  problem_description text check (length(problem_description) <= 2000),
  photo_paths text[] not null default '{}',
  address_text text not null,
  address_details text,
  location extensions.geography(point, 4326) not null,
  scheduled_at timestamptz, -- null = as soon as possible
  price_estimate integer,
  travel_fee integer not null default 0,
  eta_minutes smallint,
  cancelled_by uuid references public.profiles (id),
  cancel_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index bookings_client_idx on public.bookings (client_id, created_at desc);
create index bookings_pro_idx on public.bookings (pro_id, created_at desc);
create trigger bookings_touch before update on public.bookings
  for each row execute function public.touch_updated_at();

-- The 4-digit code lives apart from the booking so the pro can never read it:
-- the client shows it, the pro types it in, verify_security_code() checks it.
create table public.booking_secrets (
  booking_id uuid primary key references public.bookings (id) on delete cascade,
  security_code text not null default lpad((floor(random() * 10000))::int::text, 4, '0'),
  verified_at timestamptz
);

create or replace function public.create_booking_secret()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.booking_secrets (booking_id) values (new.id);
  return new;
end;
$$;
create trigger bookings_create_secret after insert on public.bookings
  for each row execute function public.create_booking_secret();

-- ── Reviews ─────────────────────────────────────────────────────────────────
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid unique references public.bookings (id) on delete set null,
  pro_id uuid not null references public.pros (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  author_display_name text not null, -- "Salma R." — set at insert, so client profiles stay private
  service_id uuid references public.pro_services (id) on delete set null,
  rating smallint not null check (rating between 1 and 5),
  body text check (length(body) <= 1500),
  -- Seeded reviews carry a translation per language; real ones have body + language.
  body_i18n jsonb check (body_i18n is null or public.is_i18n_text(body_i18n)),
  language text,
  created_at timestamptz not null default now()
);
create index reviews_pro_idx on public.reviews (pro_id, created_at desc);

-- Keep pros.rating_avg / reviews_count in step with the reviews table.
create or replace function public.refresh_pro_rating()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target uuid := coalesce(new.pro_id, old.pro_id);
begin
  update public.pros p
     set rating_avg = coalesce((select round(avg(r.rating)::numeric, 1) from public.reviews r where r.pro_id = target), 0),
         reviews_count = (select count(*) from public.reviews r where r.pro_id = target)
   where p.id = target;
  return null;
end;
$$;
create trigger reviews_refresh_rating after insert or update or delete on public.reviews
  for each row execute function public.refresh_pro_rating();

-- ── Messages (chat per booking, phase 3 UI) ─────────────────────────────────
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (length(body) between 1 and 2000),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index messages_booking_idx on public.messages (booking_id, created_at);

-- ── Live location of a pro on the move (Realtime) ───────────────────────────
create table public.pro_live_locations (
  pro_id uuid primary key references public.pros (id) on delete cascade,
  location extensions.geography(point, 4326) not null,
  -- Plain lat/lng copies so Realtime payloads are readable without decoding PostGIS.
  lat double precision not null,
  lng double precision not null,
  heading real,
  speed_kmh real,
  updated_at timestamptz not null default now()
);
