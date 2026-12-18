-- 007: public numbers about each listing, without exposing private booking details:
-- how many rentals were completed, how many ratings it got and the average.
create or replace function public.listing_stats()
returns table (listing_id bigint, owner_id uuid, rentals int, ratings int, avg_rating numeric)
language sql stable security definer set search_path = public as $$
  select l.id, l.owner_id,
         count(b.id) filter (where b.status = 'closed')::int,
         count(b.rating)::int,
         round(avg(b.rating)::numeric, 1)
  from public.listings l
  join public.bookings b on b.listing_id = l.id
  where l.active
  group by l.id, l.owner_id;
$$;
grant execute on function public.listing_stats() to anon, authenticated;
