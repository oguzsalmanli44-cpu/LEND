-- 002: profile photos, admins, support chat, reports and owner-blocked days.

-- ── Profile photo (from Google) and admin flag ─────────────────────────────
alter table public.profiles add column avatar_url text, add column is_admin boolean not null default false;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name, avatar_url) values (
    new.id,
    coalesce(left(coalesce(new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'full_name'), 80), ''),
    new.raw_user_meta_data->>'avatar_url');
  return new;
end; $$;
update public.profiles p set avatar_url = u.raw_user_meta_data->>'avatar_url' from auth.users u where u.id = p.id and p.avatar_url is null;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;
grant execute on function public.is_admin() to anon, authenticated;

-- Admins can see paused listings and pause/unpause any listing.
create policy "Admins see all listings" on public.listings for select to authenticated using (public.is_admin());
create policy "Admins moderate listings" on public.listings for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ── Support chat between a person and the LEND team ────────────────────────
create table public.support_messages (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles on delete cascade,
  from_team boolean not null default false,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index on public.support_messages (user_id, created_at);
alter table public.support_messages enable row level security;
create policy "People see their own support chat, the team sees all" on public.support_messages for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy "People write as themselves, the team writes as the team" on public.support_messages for insert to authenticated
  with check ((user_id = auth.uid() and not from_team) or (public.is_admin() and from_team));
revoke update, delete on public.support_messages from anon, authenticated;

-- ── Reports about listings ─────────────────────────────────────────────────
create table public.reports (
  id bigint generated always as identity primary key,
  reporter_id uuid not null default auth.uid() references public.profiles on delete cascade,
  listing_id bigint not null references public.listings on delete cascade,
  reason text not null check (char_length(reason) between 2 and 500),
  resolved boolean not null default false,
  created_at timestamptz not null default now(),
  unique (reporter_id, listing_id)
);
alter table public.reports enable row level security;
create policy "People report as themselves" on public.reports for insert to authenticated with check (reporter_id = auth.uid());
create policy "Only the team reads reports" on public.reports for select to authenticated using (public.is_admin());
create policy "Only the team resolves reports" on public.reports for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ── Days the owner marks as unavailable ────────────────────────────────────
create table public.listing_blocks (
  listing_id bigint not null references public.listings on delete cascade,
  day date not null,
  primary key (listing_id, day)
);
alter table public.listing_blocks enable row level security;
create policy "Blocked days are public" on public.listing_blocks for select using (true);
create policy "Owners block their own days" on public.listing_blocks for insert to authenticated
  with check (exists (select 1 from public.listings l where l.id = listing_id and l.owner_id = auth.uid()));
create policy "Owners unblock their own days" on public.listing_blocks for delete to authenticated
  using (exists (select 1 from public.listings l where l.id = listing_id and l.owner_id = auth.uid()));

-- Booked and blocked days together (still without saying who booked).
create or replace function public.booked_ranges(lid bigint) returns table (start_date date, end_date date)
language sql security definer set search_path = public stable as $$
  select start_date, end_date from public.bookings where listing_id = lid and status <> 'cancelled' and end_date >= current_date
  union all
  select day, day from public.listing_blocks where listing_id = lid and day >= current_date;
$$;

-- Bookings cannot include a blocked day.
create or replace function public.before_booking() returns trigger
language plpgsql security definer set search_path = public as $$
declare p int; dep int; d int; base int; disc int;
begin
  if exists (select 1 from public.listing_blocks where listing_id = new.listing_id and day between new.start_date and new.end_date) then
    raise exception 'The owner is not available on those days' using errcode = '23P01';
  end if;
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
