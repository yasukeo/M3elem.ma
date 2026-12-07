-- Hrayfi · 7 · Trigger-only functions are not part of the API (Supabase security advisor 0028/0029).
-- Triggers keep working: EXECUTE is only checked when a trigger is created, not when it fires.
revoke execute on function public.handle_new_user(), public.create_booking_secret(), public.refresh_pro_rating()
  from public, anon, authenticated;
