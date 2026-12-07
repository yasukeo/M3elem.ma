-- Hrayfi · 9 · Chat between a client and their pro: photos, read receipts, inbox

-- ── Messages can carry a photo (text optional when there is one) ────────────
alter table public.messages alter column body drop not null;
alter table public.messages drop constraint if exists messages_body_check;
alter table public.messages add column image_path text;
alter table public.messages add constraint messages_content_check check (
  (body is null or length(body) between 1 and 2000)
  and (body is not null or image_path is not null)
);

-- Client of the booking, or owner of the booked listing.
create or replace function public.is_booking_participant(p_booking_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.bookings b
    where b.id = p_booking_id
      and (b.client_id = auth.uid() or public.owns_pro(b.pro_id))
  )
$$;

-- Sending: participants only, not on cancelled jobs; a photo must live in the booking's folder.
drop policy "messages: participants send" on public.messages;
create policy "messages: participants send" on public.messages for insert to authenticated
  with check (
    sender_id = auth.uid()
    and (image_path is null or image_path like booking_id::text || '/%')
    and exists (
      select 1 from public.bookings b
      where b.id = booking_id and b.status <> 'cancelled'
        and (b.client_id = auth.uid() or public.owns_pro(b.pro_id))
    )
  );

-- ── Read receipts: mark the other side's messages as read ───────────────────
create or replace function public.mark_messages_read(p_booking_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  if not public.is_booking_participant(p_booking_id) then
    raise exception 'not_participant';
  end if;
  update public.messages m
     set read_at = now()
   where m.booking_id = p_booking_id
     and m.sender_id <> auth.uid()
     and m.read_at is null;
  get diagnostics n = row_count;
  return n;
end;
$$;

-- ── Inbox: one row per booking with messages (or still ongoing) ─────────────
create or replace function public.my_conversations()
returns table (
  booking_id uuid,
  as_pro boolean,
  pro_id uuid,
  pro_first_name text,
  pro_last_name text,
  category_slug text,
  client_first_name text,
  service_name jsonb,
  status public.booking_status,
  last_body text,
  last_has_image boolean,
  last_at timestamptz,
  last_from_me boolean,
  unread integer
)
language sql
stable
security definer
set search_path = ''
as $$
  with mine as (
    select b.id, b.client_id, b.pro_id, b.service_id, b.status, b.created_at,
           (b.client_id <> auth.uid()) as as_pro
    from public.bookings b
    where b.client_id = auth.uid() or public.owns_pro(b.pro_id)
  ),
  last_msg as (
    select distinct on (m.booking_id) m.booking_id, m.body, m.image_path, m.created_at, m.sender_id
    from public.messages m
    join mine on mine.id = m.booking_id
    order by m.booking_id, m.created_at desc
  ),
  unread_msg as (
    select m.booking_id, count(*)::integer as n
    from public.messages m
    join mine on mine.id = m.booking_id
    where m.sender_id <> auth.uid() and m.read_at is null
    group by m.booking_id
  )
  select
    mine.id,
    mine.as_pro,
    mine.pro_id,
    p.first_name,
    p.last_name,
    p.category_slug,
    coalesce(cp.first_name, ''),
    s.name,
    mine.status,
    l.body,
    l.image_path is not null,
    coalesce(l.created_at, mine.created_at),
    coalesce(l.sender_id = auth.uid(), false),
    coalesce(u.n, 0)
  from mine
  join public.pros p on p.id = mine.pro_id
  left join public.profiles cp on cp.id = mine.client_id
  left join public.pro_services s on s.id = mine.service_id
  left join last_msg l on l.booking_id = mine.id
  left join unread_msg u on u.booking_id = mine.id
  where l.booking_id is not null or mine.status in ('pending', 'confirmed', 'en_route', 'on_site')
  order by coalesce(l.created_at, mine.created_at) desc
  limit 100
$$;

revoke execute on function public.is_booking_participant, public.mark_messages_read, public.my_conversations from public, anon;
grant execute on function public.is_booking_participant, public.mark_messages_read, public.my_conversations to authenticated, service_role;

-- ── Chat photos: chat-photos/{booking_id}/{file}, private to both sides ─────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('chat-photos', 'chat-photos', false, 8388608, array['image/jpeg', 'image/png', 'image/webp', 'image/heic'])
on conflict (id) do nothing;

-- Compares as text so a non-uuid folder name can never make the policy throw.
create or replace function public.is_chat_folder_participant(p_folder text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.bookings b
    where b.id::text = p_folder
      and (b.client_id = auth.uid() or public.owns_pro(b.pro_id))
  )
$$;
revoke execute on function public.is_chat_folder_participant from public, anon;
grant execute on function public.is_chat_folder_participant to authenticated, service_role;

create policy "chat photos: participants upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'chat-photos' and public.is_chat_folder_participant((storage.foldername(name))[1]));
create policy "chat photos: participants read" on storage.objects for select to authenticated
  using (bucket_id = 'chat-photos' and public.is_chat_folder_participant((storage.foldername(name))[1]));
