-- ours. 2.0 — "Heute": your little world for the day.
--
-- 1. today_prefs: each of you decides which daily cards show up, or none.
-- 2. compliments: a jar you fill for your partner. One comes out per day,
--    and only then can the recipient read it. Nothing here is generated.
-- 3. affection_pings: hug, kiss, miss you … with a send limit against spam
--    and a receive limit for push notifications that each recipient sets.
-- 4. notification_prefs: quiet hours, a daily cap for affection pushes and
--    the new categories (affection, compliment, pet, drop).
-- 5. today_picks(): which memory and which date idea the day shows.

-- 1. Which daily cards to show ------------------------------------------------
create table if not exists public.today_prefs (
  user_id     uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  enabled     boolean not null default true,
  hidden      text[] not null default '{}'
    check (hidden <@ array['affection', 'compliment', 'question', 'memory', 'challenge', 'pet', 'idea', 'feed']::text[]),
  updated_at  timestamptz not null default now()
);
alter table public.today_prefs enable row level security;
drop policy if exists "today prefs: owner" on public.today_prefs;
create policy "today prefs: owner" on public.today_prefs
  for all to authenticated using (user_id = auth.uid()) with check (public.is_member() and user_id = auth.uid());

-- 2. Compliment jar -----------------------------------------------------------
create table if not exists public.compliments (
  id            uuid primary key default gen_random_uuid(),
  author_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  recipient_id  uuid not null references public.profiles (id) on delete cascade,
  body          text not null check (char_length(btrim(body)) between 1 and 280),
  shown_on      date,
  is_favorite   boolean not null default false,
  created_at    timestamptz not null default now(),
  check (recipient_id <> author_id)
);
alter table public.compliments enable row level security;
create index if not exists compliments_jar on public.compliments (recipient_id, shown_on, created_at);

drop policy if exists "compliments: author or revealed" on public.compliments;
create policy "compliments: author or revealed" on public.compliments
  for select to authenticated
  using (public.is_member() and (author_id = auth.uid() or (recipient_id = auth.uid() and shown_on is not null and shown_on <= public.berlin_today())));
drop policy if exists "compliments: author adds" on public.compliments;
create policy "compliments: author adds" on public.compliments
  for insert to authenticated
  with check (public.is_member() and author_id = auth.uid() and shown_on is null and not is_favorite
    and exists (select 1 from public.profiles p where p.id = recipient_id and p.id <> auth.uid()));
-- The author may take back one that was not read yet.
drop policy if exists "compliments: author removes unread" on public.compliments;
create policy "compliments: author removes unread" on public.compliments
  for delete to authenticated using (author_id = auth.uid() and shown_on is null);
-- The recipient may only mark favorites.
drop policy if exists "compliments: recipient favorites" on public.compliments;
create policy "compliments: recipient favorites" on public.compliments
  for update to authenticated
  using (recipient_id = auth.uid() and shown_on is not null)
  with check (recipient_id = auth.uid());
revoke update on public.compliments from anon, authenticated;
grant update (is_favorite) on public.compliments to authenticated;

-- Today's compliment for me: the one already drawn today, or the oldest one
-- still in the jar. Returns how many are left (the content stays a surprise).
create or replace function public.compliment_today()
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  today date := public.berlin_today();
  c public.compliments;
  left_in_jar int;
  mine_waiting int;
begin
  if me is null or not public.is_member() then raise exception 'not a member' using errcode = '42501'; end if;
  select * into c from public.compliments where recipient_id = me and shown_on = today order by created_at limit 1;
  if c.id is null then
    select * into c from public.compliments where recipient_id = me and shown_on is null order by created_at limit 1 for update skip locked;
    if c.id is not null then
      update public.compliments set shown_on = today where id = c.id returning * into c;
    end if;
  end if;
  select count(*) into left_in_jar from public.compliments where recipient_id = me and shown_on is null;
  select count(*) into mine_waiting from public.compliments where author_id = me and shown_on is null;
  return jsonb_build_object(
    'compliment', case when c.id is null then null else jsonb_build_object('id', c.id, 'body', c.body, 'author_id', c.author_id, 'is_favorite', c.is_favorite, 'created_at', c.created_at) end,
    'left', left_in_jar,
    'mine_waiting', mine_waiting
  );
end;
$$;
revoke execute on function public.compliment_today() from public, anon;
grant execute on function public.compliment_today() to authenticated;

-- 3. Affection pings ----------------------------------------------------------
create table if not exists public.affection_pings (
  id            uuid primary key default gen_random_uuid(),
  sender_id     uuid not null references public.profiles (id) on delete cascade,
  recipient_id  uuid not null references public.profiles (id) on delete cascade,
  kind          text not null check (kind in ('miss', 'hug', 'kiss', 'thinking', 'morning', 'night', 'love')),
  reaction      text check (reaction in ('❤️', '🥰', '🥹', '😘', '🤗')),
  reacted_at    timestamptz,
  created_at    timestamptz not null default now(),
  check (recipient_id <> sender_id)
);
alter table public.affection_pings enable row level security;
create index if not exists affection_pings_recipient on public.affection_pings (recipient_id, created_at desc);
create index if not exists affection_pings_sender on public.affection_pings (sender_id, created_at desc);
drop policy if exists "affection: members read" on public.affection_pings;
create policy "affection: members read" on public.affection_pings
  for select to authenticated using (public.is_member() and (sender_id = auth.uid() or recipient_id = auth.uid()));
revoke insert, update, delete on public.affection_pings from anon, authenticated;

-- Sending: at most one of the same kind every 30 seconds and 60 a day, so a
-- double tap or a stuck finger never floods your partner.
create or replace function public.send_affection(p_kind text)
returns public.affection_pings
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  them uuid;
  r public.affection_pings;
  labels jsonb := '{"miss": "vermisst dich", "hug": "hat dich umarmt", "kiss": "hat dir einen Kuss geschickt", "thinking": "denkt an dich", "morning": "wünscht dir einen guten Morgen", "night": "wünscht dir eine gute Nacht", "love": "schickt dir Liebe"}';
begin
  if me is null or not public.is_member() then raise exception 'not a member' using errcode = '42501'; end if;
  if not labels ? p_kind then raise exception 'Unbekannter Gruß'; end if;
  select id into them from public.profiles where id <> me order by role limit 1;
  if them is null then raise exception 'Dein Schatz ist noch nicht dabei'; end if;
  if exists (select 1 from public.affection_pings where sender_id = me and kind = p_kind and created_at > now() - interval '30 seconds') then
    raise exception 'Gerade erst geschickt. Kurz warten ♡' using errcode = 'P0001';
  end if;
  if (select count(*) from public.affection_pings where sender_id = me and created_at >= (public.berlin_today()::timestamp at time zone 'Europe/Berlin')) >= 60 then
    raise exception 'Für heute sind es genug Grüße. Morgen wieder ♡' using errcode = 'P0001';
  end if;
  insert into public.affection_pings (sender_id, recipient_id, kind) values (me, them, p_kind) returning * into r;
  perform public.log_activity(me, 'affection', r.id::text, labels ->> p_kind);
  return r;
end;
$$;
revoke execute on function public.send_affection(text) from public, anon;
grant execute on function public.send_affection(text) to authenticated;

create or replace function public.react_affection(p_id uuid, p_reaction text default null)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_member() then raise exception 'not a member' using errcode = '42501'; end if;
  if p_reaction is not null and p_reaction not in ('❤️', '🥰', '🥹', '😘', '🤗') then raise exception 'Unbekannte Reaktion'; end if;
  update public.affection_pings set reaction = p_reaction, reacted_at = case when p_reaction is null then null else now() end
  where id = p_id and recipient_id = auth.uid();
  if not found then raise exception 'Diesen Gruß gibt es nicht'; end if;
end;
$$;
revoke execute on function public.react_affection(uuid, text) from public, anon;
grant execute on function public.react_affection(uuid, text) to authenticated;

drop trigger if exists push_affection on public.affection_pings;
create trigger push_affection after insert on public.affection_pings
  for each row execute function public.push_on_insert('affection');

-- Activity feed knows the new kinds.
alter table public.activity_events drop constraint if exists activity_events_kind_check;
alter table public.activity_events add constraint activity_events_kind_check
  check (kind in ('online', 'message', 'memory', 'game', 'diary', 'letter', 'date', 'challenge', 'call', 'pet', 'listen', 'affection'));

-- 4. Notifications ------------------------------------------------------------
alter table public.notification_prefs add column if not exists quiet_from time;
alter table public.notification_prefs add column if not exists quiet_to time;
alter table public.notification_prefs add column if not exists quiet_calls boolean not null default true;
alter table public.notification_prefs add column if not exists affection_max int not null default 10;
alter table public.notification_prefs drop constraint if exists notification_prefs_affection_max_check;
alter table public.notification_prefs add constraint notification_prefs_affection_max_check check (affection_max between 0 and 50);
alter table public.notification_prefs drop constraint if exists notification_prefs_quiet_check;
alter table public.notification_prefs add constraint notification_prefs_quiet_check
  check ((quiet_from is null) = (quiet_to is null) and (quiet_from is null or quiet_from <> quiet_to));

-- 5. Today's picks --------------------------------------------------------------
-- Same answer all day for both of you: a memory from this day in an earlier
-- year if there is one, otherwise a fixed daily shuffle; and one date idea.
create or replace function public.today_picks()
returns jsonb
language plpgsql stable security invoker set search_path = ''
as $$
declare
  today date := public.berlin_today();
  mem record;
  idea uuid;
begin
  if not public.is_member() then raise exception 'not a member' using errcode = '42501'; end if;
  select m.id, (extract(year from today) - extract(year from m.happened_on))::int as years_ago into mem
  from public.memories m
  where m.happened_on is not null and m.happened_on < today
    and extract(month from m.happened_on) = extract(month from today)
    and extract(day from m.happened_on) = extract(day from today)
    and extract(year from m.happened_on) < extract(year from today)
  order by m.happened_on desc
  limit 1;
  if mem.id is null then
    select m.id, null::int as years_ago into mem
    from public.memories m
    order by md5(today::text || m.id::text)
    limit 1;
  end if;
  select d.id into idea from public.date_ideas d where d.status = 'idee' order by md5(today::text || d.id::text) limit 1;
  return jsonb_build_object('memory_id', mem.id, 'years_ago', mem.years_ago, 'idea_id', idea, 'day', today);
end;
$$;
revoke execute on function public.today_picks() from public, anon;
grant execute on function public.today_picks() to authenticated;

-- Realtime: the recipient sees a ping arrive while the app is open.
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'affection_pings') then
    alter publication supabase_realtime add table public.affection_pings;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'compliments') then
    alter publication supabase_realtime add table public.compliments;
  end if;
end;
$$;

-- Same table privileges as everywhere else (see migration 18).
revoke truncate, trigger, references on public.today_prefs, public.compliments, public.affection_pings from anon, authenticated;
