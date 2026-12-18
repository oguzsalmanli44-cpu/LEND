-- Pickup condition photos: the renter's 3 photos are saved on the booking,
-- so the owner sees them too and they survive a page refresh.
alter table public.bookings add column if not exists pickup_photos text[] not null default '{}';

create or replace function public.set_pickup_photo(bid bigint, slot int, url text) returns void
language plpgsql security definer set search_path = public as $$
declare b public.bookings; arr text[];
begin
  select * into b from public.bookings where id = bid;
  if b.id is null or b.renter_id <> auth.uid() then raise exception 'Not your booking'; end if;
  if b.status not in ('booked', 'active') then raise exception 'This booking is already finished'; end if;
  if slot < 0 or slot > 2 then raise exception 'Bad photo slot'; end if;
  if url not like 'https://uaqquibyhaufncacbaik.supabase.co/storage/v1/object/public/listing-media/' || auth.uid()::text || '/%' then
    raise exception 'Bad photo address';
  end if;
  arr := b.pickup_photos;
  while coalesce(array_length(arr, 1), 0) < 3 loop arr := arr || ''::text; end loop;
  arr[slot + 1] := url;
  update public.bookings set pickup_photos = arr where id = bid;
end; $$;
revoke execute on function public.set_pickup_photo(bigint, int, text) from public, anon;
grant execute on function public.set_pickup_photo(bigint, int, text) to authenticated;
