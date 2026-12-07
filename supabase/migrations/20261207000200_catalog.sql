-- Hrayfi · 2/6 · Accounts and the public catalog (areas, categories, pros, services, shops, products)

-- ── Profiles: one per auth user ─────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'client',
  first_name text,
  last_name text,
  full_name_ar text,
  phone text,
  avatar_path text,
  preferred_language text not null default 'fr' check (preferred_language in ('fr', 'ar', 'en', 'es')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- Create the profile when someone signs up with their phone.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, phone)
  values (new.id, new.phone)
  on conflict (id) do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── Areas (neighbourhoods) ──────────────────────────────────────────────────
create table public.areas (
  key text primary key,
  name jsonb not null check (public.is_i18n_text(name)),
  city jsonb not null check (public.is_i18n_text(city)),
  center extensions.geography(point, 4326) not null
);

-- ── Categories (trades and shop types) ──────────────────────────────────────
create table public.categories (
  slug text primary key,
  type public.category_type not null,
  icon text not null,
  name jsonb not null check (public.is_i18n_text(name)),
  plural jsonb not null check (public.is_i18n_text(plural)),
  featured_rank smallint,
  sort smallint not null default 100
);

-- ── Pros ────────────────────────────────────────────────────────────────────
-- A pro is a public listing. profile_id links it to the pro's account once they
-- sign in to the pro app (phase 3); seeded listings have none yet.
create table public.pros (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  profile_id uuid unique references public.profiles (id) on delete set null,
  first_name text not null,
  last_name text not null,
  full_name_ar text not null,
  category_slug text not null references public.categories (slug),
  area_key text references public.areas (key),
  location extensions.geography(point, 4326) not null,
  bio jsonb check (bio is null or public.is_i18n_text(bio)),
  years_experience smallint not null default 0 check (years_experience between 0 and 70),
  languages text[] not null default '{}',
  verified boolean not null default false,
  is_available boolean not null default true,
  response_minutes smallint not null default 30,
  travel_fee integer not null default 0 check (travel_fee >= 0),
  jobs_done integer not null default 0,
  rating_avg numeric(2, 1) not null default 0,
  reviews_count integer not null default 0,
  photos_count integer not null default 0,
  vehicle_model text,
  vehicle_color jsonb,
  plate_number text,
  plate_letter text,
  plate_region smallint,
  phone text, -- private: only readable through booking_pro_contact()
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index pros_location_idx on public.pros using gist (location);
create index pros_category_idx on public.pros (category_slug);
create trigger pros_touch before update on public.pros
  for each row execute function public.touch_updated_at();

-- Extra trades a pro also covers (the main one is pros.category_slug).
create table public.pro_categories (
  pro_id uuid not null references public.pros (id) on delete cascade,
  category_slug text not null references public.categories (slug),
  primary key (pro_id, category_slug)
);

create table public.pro_services (
  id uuid primary key default gen_random_uuid(),
  pro_id uuid not null references public.pros (id) on delete cascade,
  name jsonb not null check (public.is_i18n_text(name)),
  duration_min smallint not null check (duration_min > 0),
  duration_max smallint not null check (duration_max >= duration_min),
  price_from integer not null check (price_from >= 0),
  sort smallint not null default 0,
  active boolean not null default true
);
create index pro_services_pro_idx on public.pro_services (pro_id);

create table public.pro_photos (
  id uuid primary key default gen_random_uuid(),
  pro_id uuid not null references public.pros (id) on delete cascade,
  storage_path text not null,
  caption jsonb,
  sort smallint not null default 0,
  created_at timestamptz not null default now()
);
create index pro_photos_pro_idx on public.pro_photos (pro_id);

-- ── Shops & products (Produits & commerces tab) ─────────────────────────────
create table public.shops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles (id) on delete set null,
  name text not null,
  category_slug text not null references public.categories (slug),
  area_key text references public.areas (key),
  location extensions.geography(point, 4326) not null,
  address jsonb,
  description jsonb,
  phone text,
  opening_hours jsonb, -- {"mon": [["08:30","13:00"],["15:00","19:30"]], ...}
  verified boolean not null default false,
  rating_avg numeric(2, 1) not null default 0,
  reviews_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index shops_location_idx on public.shops using gist (location);
create trigger shops_touch before update on public.shops
  for each row execute function public.touch_updated_at();

create table public.products (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  name jsonb not null check (public.is_i18n_text(name)),
  price integer check (price >= 0),
  unit text,
  in_stock boolean not null default true,
  photo_path text,
  created_at timestamptz not null default now()
);
create index products_shop_idx on public.products (shop_id);
