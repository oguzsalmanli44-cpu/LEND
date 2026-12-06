-- LEND database schema. Run once on a fresh Supabase project.
-- Every table has Row Level Security: people can only change their own data.

create extension if not exists btree_gist;

-- ── Profiles (one per account) ─────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null default '' check (char_length(name) <= 80),
  points int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "Profiles are visible to everyone" on public.profiles for select using (true);
create policy "People update their own name" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
-- points can only change through the server functions below
revoke update on public.profiles from anon, authenticated;
grant update (name) on public.profiles to authenticated;

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name) values (new.id, coalesce(left(new.raw_user_meta_data->>'name', 80), ''));
  return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.add_points(uid uuid, n int) returns void
language sql security definer set search_path = public as $$
  update public.profiles set points = points + n where id = uid;
$$;
revoke execute on function public.add_points(uuid, int) from public, anon, authenticated;

-- ── Listings ───────────────────────────────────────────────────────────────
create table public.listings (
  id bigint generated always as identity primary key,
  owner_id uuid not null default auth.uid() references public.profiles on delete cascade,
  title text not null check (char_length(title) between 2 and 120),
  description text not null default '' check (char_length(description) <= 4000),
  cat text not null default 'tech' check (char_length(cat) <= 20),
  city text not null default 'Baku' check (char_length(city) <= 40),
  metro text check (char_length(metro) <= 40),
  price int not null check (price between 1 and 100000),
  deposit int not null default 0 check (deposit between 0 and 1000000),
  retail int check (retail between 0 and 10000000),
  rules text[] not null default '{}',
  photo_url text,
  video_url text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.listings enable row level security;
create policy "Active listings are public" on public.listings for select using (active or owner_id = auth.uid());
create policy "Owners create their listings" on public.listings for insert to authenticated with check (owner_id = auth.uid());
create policy "Owners edit their listings" on public.listings for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "Owners delete their listings" on public.listings for delete to authenticated using (owner_id = auth.uid());

create function public.on_listing_created() returns trigger
language plpgsql security definer set search_path = public as $$
begin perform public.add_points(new.owner_id, 100); return new; end; $$;
create trigger listing_points after insert on public.listings for each row execute function public.on_listing_created();

-- ── Bookings ───────────────────────────────────────────────────────────────
create table public.bookings (
  id bigint generated always as identity primary key,
  listing_id bigint not null references public.listings on delete cascade,
  renter_id uuid not null default auth.uid() references public.profiles on delete cascade,
  start_date date not null,
  end_date date not null,
  delivery boolean not null default false,
  days int not null default 1,
  total int not null default 0,
  status text not null default 'booked' check (status in ('booked','active','closed','cancelled')),
  picked_up_at timestamptz,
  returned_at timestamptz,
  rating int check (rating between 1 and 5),
  created_at timestamptz not null default now(),
  check (end_date >= start_date),
  -- the same item can never be booked twice for the same day
  constraint no_double_booking exclude using gist (listing_id with =, daterange(start_date, end_date, '[]') with &&) where (status <> 'cancelled')
);
alter table public.bookings enable row level security;
create policy "Renter and owner see a booking" on public.bookings for select to authenticated using (
  renter_id = auth.uid() or exists (select 1 from public.listings l where l.id = listing_id and l.owner_id = auth.uid()));
create policy "Renters create bookings" on public.bookings for insert to authenticated with check (
  renter_id = auth.uid() and start_date >= current_date
  and exists (select 1 from public.listings l where l.id = listing_id and l.active and l.owner_id <> auth.uid()));
-- status, rating and times change only through the functions below
revoke update, delete on public.bookings from anon, authenticated;

-- The pickup/return code is visible only to the renter, so the owner must scan it.
create table public.booking_codes (
  booking_id bigint primary key references public.bookings on delete cascade,
  code text not null
);
alter table public.booking_codes enable row level security;
create policy "Only the renter sees the code" on public.booking_codes for select to authenticated using (
  exists (select 1 from public.bookings b where b.id = booking_id and b.renter_id = auth.uid()));
revoke insert, update, delete on public.booking_codes from anon, authenticated;

-- Price is worked out on the server: 10% off from 3 days, 20% from 7, 10% service fee, ₼5 protection fee when there is a deposit, ₼10 delivery.
create function public.before_booking() returns trigger
language plpgsql security definer set search_path = public as $$
declare p int; dep int; d int; base int; disc int;
begin
  select price, deposit into p, dep from public.listings where id = new.listing_id;
  d := new.end_date - new.start_date + 1;
  if d > 60 then raise exception 'Bookings can be at most 60 days'; end if;
  base := p * d;
  disc := round(base * case when d >= 7 then 0.2 when d >= 3 then 0.1 else 0 end);
  new.days := d;
  new.total := base - disc + round((base - disc) * 0.1) + case when dep > 0 then 5 else 0 end + case when new.delivery then 10 else 0 end;
  new.status := 'booked'; new.picked_up_at := null; new.returned_at := null; new.rating := null;
  return new;
end; $$;
create trigger booking_price before insert on public.bookings for each row execute function public.before_booking();

create function public.after_booking() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.booking_codes (booking_id, code) values (new.id, lpad((floor(random() * 1000000))::int::text, 6, '0'));
  perform public.add_points(new.renter_id, new.days * 10);
  return new;
end; $$;
create trigger booking_code after insert on public.bookings for each row execute function public.after_booking();

-- Booked days of a listing, without saying who booked them.
create function public.booked_ranges(lid bigint) returns table (start_date date, end_date date)
language sql security definer set search_path = public stable as $$
  select start_date, end_date from public.bookings where listing_id = lid and status <> 'cancelled' and end_date >= current_date;
$$;
grant execute on function public.booked_ranges(bigint) to anon, authenticated;

-- Owner enters (or scans) the renter's code: first time starts the rental, second time ends it.
create function public.confirm_handover(bid bigint, entered text) returns text
language plpgsql security definer set search_path = public as $$
declare b public.bookings; ok boolean;
begin
  select * into b from public.bookings where id = bid;
  if b.id is null or not exists (select 1 from public.listings l where l.id = b.listing_id and l.owner_id = auth.uid()) then
    raise exception 'Not your booking';
  end if;
  select exists (select 1 from public.booking_codes c where c.booking_id = bid and c.code = regexp_replace(entered, '\D', '', 'g')) into ok;
  if not ok then raise exception 'Wrong code'; end if;
  if b.status = 'booked' then
    update public.bookings set status = 'active', picked_up_at = now() where id = bid; return 'active';
  elsif b.status = 'active' then
    update public.bookings set status = 'closed', returned_at = now() where id = bid;
    if current_date <= b.end_date then perform public.add_points(b.renter_id, 50); end if;
    return 'closed';
  end if;
  raise exception 'This booking is already finished';
end; $$;
grant execute on function public.confirm_handover(bigint, text) to authenticated;

create function public.cancel_booking(bid bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.bookings set status = 'cancelled' where id = bid and status = 'booked'
    and (renter_id = auth.uid() or exists (select 1 from public.listings l where l.id = listing_id and l.owner_id = auth.uid()));
  if not found then raise exception 'Cannot cancel this booking'; end if;
end; $$;
grant execute on function public.cancel_booking(bigint) to authenticated;

create function public.rate_booking(bid bigint, stars int) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.bookings set rating = greatest(1, least(5, stars)) where id = bid and renter_id = auth.uid() and status = 'closed';
  if not found then raise exception 'You can rate after the return'; end if;
end; $$;
grant execute on function public.rate_booking(bigint, int) to authenticated;

-- ── Messages (live chat between renter and owner about one listing) ────────
create table public.messages (
  id bigint generated always as identity primary key,
  listing_id bigint not null references public.listings on delete cascade,
  renter_id uuid not null references public.profiles on delete cascade,
  sender_id uuid not null default auth.uid() references public.profiles on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index on public.messages (listing_id, renter_id, created_at);
alter table public.messages enable row level security;
create policy "Both sides read the conversation" on public.messages for select to authenticated using (
  renter_id = auth.uid() or exists (select 1 from public.listings l where l.id = listing_id and l.owner_id = auth.uid()));
create policy "Both sides write in the conversation" on public.messages for insert to authenticated with check (
  sender_id = auth.uid() and (
    (renter_id = auth.uid() and exists (select 1 from public.listings l where l.id = listing_id and l.owner_id <> auth.uid()))
    or exists (select 1 from public.listings l where l.id = listing_id and l.owner_id = auth.uid())));
revoke update, delete on public.messages from anon, authenticated;
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.bookings;

-- ── Ask Baku: requests and offers ──────────────────────────────────────────
create table public.requests (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  what text not null check (char_length(what) between 2 and 200),
  when_key text not null default 'This weekend' check (when_key in ('Today','Tomorrow','This weekend','Next week')),
  metro text check (char_length(metro) <= 40),
  budget int not null default 0 check (budget between 0 and 100000),
  created_at timestamptz not null default now()
);
alter table public.requests enable row level security;
create policy "Requests are public" on public.requests for select using (true);
create policy "People post their own requests" on public.requests for insert to authenticated with check (user_id = auth.uid());
create policy "People delete their own requests" on public.requests for delete to authenticated using (user_id = auth.uid());

create table public.offers (
  request_id bigint not null references public.requests on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (request_id, user_id)
);
alter table public.offers enable row level security;
create policy "Offers are public" on public.offers for select using (true);
create policy "People offer as themselves" on public.offers for insert to authenticated with check (
  user_id = auth.uid() and not exists (select 1 from public.requests r where r.id = request_id and r.user_id = auth.uid()));

-- ── Photo and video storage ────────────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-media', 'listing-media', true, 52428800, array['image/jpeg','image/png','image/webp','image/heic','video/mp4','video/quicktime','video/webm']);
create policy "People upload into their own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "People delete their own files" on storage.objects for delete to authenticated
  using (bucket_id = 'listing-media' and (storage.foldername(name))[1] = auth.uid()::text);
