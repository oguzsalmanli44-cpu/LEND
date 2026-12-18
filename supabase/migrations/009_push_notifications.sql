-- 009: phone notifications (Web Push).
-- Browsers that allow notifications save a subscription here. When something happens
-- (new booking, new message, support reply) the database calls the `push` Edge Function.
--
-- One-time setup outside this file (values are secrets, never commit them):
--   select vault.create_secret('<same value as the PUSH_SECRET function secret>', 'push_secret');
--   Function secrets: PUSH_SECRET, VAPID_PUBLIC_KEY, VAPID_PRIVATE_JWK, VAPID_SUBJECT.

create extension if not exists pg_net;

create table public.push_subscriptions (
  endpoint text primary key check (endpoint like 'https://%' and char_length(endpoint) < 1000),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  p256dh text not null check (char_length(p256dh) < 200),
  auth text not null check (char_length(auth) < 100),
  lang text not null default 'az' check (lang in ('az', 'ru', 'en')),
  created_at timestamptz not null default now()
);
create index on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
create policy "People see their own devices" on public.push_subscriptions for select to authenticated using (user_id = auth.uid());
create policy "People add their own devices" on public.push_subscriptions for insert to authenticated with check (user_id = auth.uid());
create policy "People update their own devices" on public.push_subscriptions for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "People remove their own devices" on public.push_subscriptions for delete to authenticated using (user_id = auth.uid());

-- Sends one event to every device of a person. Never blocks or breaks the action that caused it.
create or replace function public.notify_push(target uuid, kind text, data jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare subs jsonb; secret text;
begin
  select jsonb_agg(jsonb_build_object('endpoint', endpoint, 'p256dh', p256dh, 'auth', auth, 'lang', lang))
    into subs from public.push_subscriptions where user_id = target;
  if subs is null then return; end if;
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'push_secret';
  if secret is null then return; end if;
  perform net.http_post(
    url := 'https://uaqquibyhaufncacbaik.supabase.co/functions/v1/push',
    body := jsonb_build_object('subs', subs, 'kind', kind, 'data', data),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', secret)
  );
exception when others then
  raise warning 'push failed: %', sqlerrm;
end; $$;
revoke all on function public.notify_push(uuid, text, jsonb) from public, anon, authenticated;

create or replace function public.push_on_booking() returns trigger
language plpgsql security definer set search_path = public as $$
declare l public.listings; who text;
begin
  select * into l from public.listings where id = new.listing_id;
  select name into who from public.profiles where id = new.renter_id;
  if l.owner_id <> new.renter_id then
    perform public.notify_push(l.owner_id, 'booking', jsonb_build_object('name', coalesce(who, 'LEND'), 'title', l.title, 'days', new.days, 'url', '/', 'ref', new.id));
  end if;
  return new;
end; $$;
create trigger push_booking after insert on public.bookings for each row execute function public.push_on_booking();

create or replace function public.push_on_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare owner uuid; who text; target uuid;
begin
  select owner_id into owner from public.listings where id = new.listing_id;
  target := case when new.sender_id = new.renter_id then owner else new.renter_id end;
  if target is null or target = new.sender_id then return new; end if;
  select name into who from public.profiles where id = new.sender_id;
  perform public.notify_push(target, 'message', jsonb_build_object('name', coalesce(who, 'LEND'), 'body', new.body, 'url', '/', 'ref', new.listing_id));
  return new;
end; $$;
create trigger push_message after insert on public.messages for each row execute function public.push_on_message();

create or replace function public.push_on_support() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.from_team then
    perform public.notify_push(new.user_id, 'support', jsonb_build_object('body', new.body, 'url', '/#help', 'ref', 'support'));
  end if;
  return new;
end; $$;
create trigger push_support after insert on public.support_messages for each row execute function public.push_on_support();
