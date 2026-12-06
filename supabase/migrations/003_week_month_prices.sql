-- 003: owners set their own weekly and monthly prices (per day).
-- 1–6 days: price. 7+ days: price_week. 28+ days (if monthly is on): price_month.
-- Bookings can be up to 27 days, or up to 90 days when the owner allows monthly rentals.
alter table public.listings
  add column price_week int check (price_week between 1 and 100000),
  add column price_month int check (price_month between 1 and 100000),
  add column monthly boolean not null default false;

create or replace function public.before_booking() returns trigger
language plpgsql security definer set search_path = public as $$
declare l public.listings; d int; rate int; base int;
begin
  if exists (select 1 from public.listing_blocks where listing_id = new.listing_id and day between new.start_date and new.end_date) then
    raise exception 'The owner is not available on those days' using errcode = '23P01';
  end if;
  select * into l from public.listings where id = new.listing_id;
  d := new.end_date - new.start_date + 1;
  if d > (case when l.monthly then 90 else 27 end) then
    raise exception 'TOO_LONG' using errcode = '22023';
  end if;
  rate := case
    when d >= 28 and l.monthly then coalesce(l.price_month, l.price_week, l.price)
    when d >= 7 then coalesce(l.price_week, l.price)
    else l.price end;
  rate := least(rate, l.price);
  base := rate * d;
  new.days := d;
  new.total := base + round(base * 0.1) + case when l.deposit > 0 then 5 else 0 end + case when new.delivery then 10 else 0 end;
  new.status := 'booked'; new.picked_up_at := null; new.returned_at := null; new.rating := null;
  return new;
end; $$;
