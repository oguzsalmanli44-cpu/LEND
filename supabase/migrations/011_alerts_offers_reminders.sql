-- 1) Ask Baku: an offer can point at one of the helper's listings, and the asker gets a phone alert.
alter table public.offers add column if not exists listing_id bigint references public.listings on delete set null;
drop policy if exists "People offer as themselves" on public.offers;
create policy "People offer as themselves" on public.offers for insert to authenticated with check (
  user_id = auth.uid()
  and not exists (select 1 from public.requests r where r.id = request_id and r.user_id = auth.uid())
  and (listing_id is null or exists (select 1 from public.listings l where l.id = listing_id and l.owner_id = auth.uid() and l.active)));

create or replace function public.push_on_offer() returns trigger
language plpgsql security definer set search_path = public as $$
declare r public.requests; who text; item text;
begin
  select * into r from public.requests where id = new.request_id;
  select name into who from public.profiles where id = new.user_id;
  select title into item from public.listings where id = new.listing_id;
  perform public.notify_push(r.user_id, 'offer', jsonb_build_object('name', coalesce(who, 'LEND'), 'what', r.what,
    'title', coalesce(item, r.what), 'url', case when new.listing_id is null then '/' else '/#item-' || (100000 + new.listing_id) end, 'ref', r.id));
  return new;
end; $$;
drop trigger if exists push_offer on public.offers;
create trigger push_offer after insert on public.offers for each row execute function public.push_on_offer();

-- 2) "Notify me when it's listed": saved searches.
create table if not exists public.search_alerts (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  query text not null default '' check (char_length(query) <= 60),
  cat text,
  created_at timestamptz not null default now(),
  unique (user_id, query, cat)
);
alter table public.search_alerts enable row level security;
create policy "See own alerts" on public.search_alerts for select to authenticated using (user_id = auth.uid());
create policy "Add own alerts" on public.search_alerts for insert to authenticated with check (
  user_id = auth.uid() and (query <> '' or cat is not null)
  and (select count(*) from public.search_alerts a where a.user_id = auth.uid()) < 10);
create policy "Remove own alerts" on public.search_alerts for delete to authenticated using (user_id = auth.uid());
create trigger guard_alerts before insert on public.search_alerts for each row execute function public.guard_insert('user_id', '30', '1 day');

create or replace function public.push_on_listing() returns trigger
language plpgsql security definer set search_path = public as $$
declare a record; hay text;
begin
  if not new.active then return new; end if;
  hay := lower(new.title || ' ' || coalesce(new.description, ''));
  for a in
    select distinct on (s.user_id) s.user_id, s.query from public.search_alerts s
    join public.profiles p on p.id = s.user_id
    where s.user_id <> new.owner_id and not coalesce(p.banned, false)
      and (s.cat is null or s.cat = new.cat)
      and (s.query = '' or hay like '%' || lower(s.query) || '%')
  loop
    perform public.notify_push(a.user_id, 'alert', jsonb_build_object('title', new.title, 'query', coalesce(nullif(a.query, ''), new.cat),
      'price', new.price, 'url', '/#item-' || (100000 + new.id), 'ref', new.id));
  end loop;
  return new;
end; $$;
drop trigger if exists push_listing on public.listings;
create trigger push_listing after insert on public.listings for each row execute function public.push_on_listing();

-- 3) Rental reminders every morning at 09:00 Baku time (05:00 UTC).
create extension if not exists pg_cron;
create or replace function public.send_rental_reminders() returns int
language plpgsql security definer set search_path = public as $$
declare b record; today date := (now() at time zone 'Asia/Baku')::date; n int := 0;
begin
  for b in
    select bk.id, bk.renter_id, bk.status, bk.start_date, bk.end_date, l.owner_id, l.title,
      (select name from public.profiles where id = bk.renter_id) renter_name,
      (select name from public.profiles where id = l.owner_id) owner_name
    from public.bookings bk join public.listings l on l.id = bk.listing_id
    where (bk.status = 'booked' and bk.start_date = today) or (bk.status = 'active' and bk.end_date = today + 1)
  loop
    if b.status = 'booked' then
      perform public.notify_push(b.renter_id, 'pickup_renter', jsonb_build_object('title', b.title, 'name', coalesce(b.owner_name, 'LEND'), 'url', '/', 'ref', b.id));
      perform public.notify_push(b.owner_id, 'pickup_owner', jsonb_build_object('title', b.title, 'name', coalesce(b.renter_name, 'LEND'), 'url', '/', 'ref', b.id));
    else
      perform public.notify_push(b.renter_id, 'return_renter', jsonb_build_object('title', b.title, 'name', coalesce(b.owner_name, 'LEND'), 'url', '/', 'ref', b.id));
      perform public.notify_push(b.owner_id, 'return_owner', jsonb_build_object('title', b.title, 'name', coalesce(b.renter_name, 'LEND'), 'url', '/', 'ref', b.id));
    end if;
    n := n + 1;
  end loop;
  return n;
end; $$;
revoke all on function public.send_rental_reminders() from public, anon, authenticated;
select cron.unschedule(jobid) from cron.job where jobname = 'rental-reminders';
select cron.schedule('rental-reminders', '0 5 * * *', 'select public.send_rental_reminders()');
