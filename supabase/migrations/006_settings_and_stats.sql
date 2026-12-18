-- 006: a launch switch for the LEND team, and private visit counts.

-- Settings everyone can read and only admins can change.
create table public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.app_settings enable row level security;
create policy "Anyone can read settings" on public.app_settings for select using (true);
create policy "Admins change settings" on public.app_settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
insert into public.app_settings (key, value) values ('show_samples', 'true');

-- Visit counting without cookies, IP addresses or names: only what happened and when.
create table public.events (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('visit', 'view')),
  created_at timestamptz not null default now()
);
alter table public.events enable row level security;
create policy "Anyone can add a visit" on public.events for insert to anon, authenticated
  with check (kind in ('visit', 'view') and created_at > now() - interval '1 minute');
create index events_kind_time on public.events (kind, created_at);

-- Numbers for the admin page. Only admins get an answer.
create or replace function public.admin_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'visits',   jsonb_build_object('d1', count(*) filter (where kind='visit' and created_at > now() - interval '1 day'),
                                   'd7', count(*) filter (where kind='visit' and created_at > now() - interval '7 days'),
                                   'd30', count(*) filter (where kind='visit' and created_at > now() - interval '30 days')),
    'views',    jsonb_build_object('d7', count(*) filter (where kind='view' and created_at > now() - interval '7 days')),
    'users',    (select jsonb_build_object('all', count(*), 'd7', count(*) filter (where created_at > now() - interval '7 days')) from public.profiles),
    'listings', (select jsonb_build_object('all', count(*), 'd7', count(*) filter (where created_at > now() - interval '7 days')) from public.listings),
    'bookings', (select jsonb_build_object('all', count(*), 'd7', count(*) filter (where created_at > now() - interval '7 days')) from public.bookings),
    'requests', (select jsonb_build_object('all', count(*)) from public.requests),
    'daily',    (select coalesce(jsonb_agg(jsonb_build_object('day', d, 'n', n) order by d), '[]') from (
                   select (created_at at time zone 'Asia/Baku')::date d, count(*) n from public.events
                   where kind='visit' and created_at > now() - interval '14 days' group by 1) x)
  ) into r from public.events;
  return r;
end; $$;
revoke all on function public.admin_stats() from public, anon;
grant execute on function public.admin_stats() to authenticated;
