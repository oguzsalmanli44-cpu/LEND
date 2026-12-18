-- 008: protection against spam and bad actors.
-- Banned accounts cannot list, book, message, post requests, make offers or report.
-- Everyone has generous limits per time window, so one account cannot flood LEND. Admins are exempt.

alter table public.profiles add column banned boolean not null default false;

-- Admins ban or unban an account. Bans also pause that person's listings.
create or replace function public.set_banned(target uuid, value boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  if target = auth.uid() then raise exception 'You cannot ban yourself' using errcode = '22023'; end if;
  update public.profiles set banned = value where id = target;
  if value then update public.listings set active = false where owner_id = target; end if;
end; $$;
revoke all on function public.set_banned(uuid, boolean) from public, anon;
grant execute on function public.set_banned(uuid, boolean) to authenticated;

-- People must not be able to unban themselves through a normal profile update.
create or replace function public.protect_banned() returns trigger
language plpgsql as $$
begin
  if new.banned is distinct from old.banned and not public.is_admin() then
    new.banned := old.banned;
  end if;
  return new;
end; $$;
create trigger profiles_protect_banned before update on public.profiles
  for each row execute function public.protect_banned();

-- Generic guard: trigger arguments are the column holding the user id, the limit and the time window.
create or replace function public.guard_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare uid uuid; n int; lim int := TG_ARGV[1]::int; win interval := TG_ARGV[2]::interval;
begin
  uid := (to_jsonb(new) ->> TG_ARGV[0])::uuid;
  if uid is null or public.is_admin() then return new; end if;
  if TG_TABLE_NAME <> 'support_messages' and exists (select 1 from public.profiles where id = uid and banned) then
    raise exception 'BANNED' using errcode = '42501';
  end if;
  execute format('select count(*) from public.%I where %I = $1 and created_at > now() - $2', TG_TABLE_NAME, TG_ARGV[0])
    into n using uid, win;
  if n >= lim then
    raise exception 'RATE_LIMIT' using errcode = '54000';
  end if;
  return new;
end; $$;

create trigger guard_listings before insert on public.listings for each row execute function public.guard_insert('owner_id', '10', '1 day');
create trigger guard_bookings before insert on public.bookings for each row execute function public.guard_insert('renter_id', '15', '1 day');
create trigger guard_messages before insert on public.messages for each row execute function public.guard_insert('sender_id', '20', '1 minute');
create trigger guard_messages_day before insert on public.messages for each row execute function public.guard_insert('sender_id', '400', '1 day');
create trigger guard_requests before insert on public.requests for each row execute function public.guard_insert('user_id', '5', '1 day');
create trigger guard_offers before insert on public.offers for each row execute function public.guard_insert('user_id', '30', '1 day');
create trigger guard_reports before insert on public.reports for each row execute function public.guard_insert('reporter_id', '10', '1 day');
create trigger guard_support before insert on public.support_messages for each row execute function public.guard_insert('user_id', '20', '1 hour');
