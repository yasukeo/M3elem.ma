-- Hrayfi · 1/6 · Extensions and enum types

create extension if not exists postgis with schema extensions;

create type public.user_role as enum ('client', 'pro', 'shop_owner', 'admin');
create type public.category_type as enum ('service', 'shop');
create type public.booking_status as enum ('pending', 'confirmed', 'en_route', 'on_site', 'completed', 'cancelled');

-- A value translated into every UI language: {"fr": "...", "ar": "...", "en": "...", "es": "..."}.
-- French is required; the app falls back to it.
create or replace function public.is_i18n_text(value jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(value) = 'object'
     and value ? 'fr'
     and coalesce(length(value ->> 'fr'), 0) > 0
$$;

-- Keeps updated_at current on any table that has the column.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
