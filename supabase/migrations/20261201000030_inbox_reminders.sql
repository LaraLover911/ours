-- ours. 3 — "Neuigkeiten": every new thing your partner adds lands in your inbox,
-- with a counter per area of the app, a bell and (where nothing else pushes yet)
-- a push notification. Plus gentle reminders with a daily cap and quiet hours.
--
-- Only the database writes inbox rows (triggers), only for the partner of the
-- person who acted, and never with private content (secrets, studio pops and
-- private diary entries stay out).

create table if not exists public.inbox (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  actor_id    uuid references public.profiles (id) on delete set null,
  area        text not null check (area in ('home', 'chat', 'memories', 'clips', 'photo', 'voice', 'play', 'challenge', 'watchlist',
                'moodboard', 'surprises', 'secrets', 'letters', 'diary', 'notes', 'love', 'questions', 'calendar', 'dates', 'map',
                'wishlist', 'goals', 'pet', 'admin')),
  kind        text not null default 'new' check (kind in ('new', 'comment', 'reminder', 'admin')),
  ref_id      text check (char_length(ref_id) <= 120),
  title       text not null check (char_length(title) between 1 and 200),
  body        text check (char_length(body) <= 300),
  url         text not null default '/' check (char_length(url) <= 200 and url ~ '^/[A-Za-z0-9/_?=&%.-]*$'),
  push        boolean not null default false,
  dedupe_key  text unique check (char_length(dedupe_key) <= 200),
  created_at  timestamptz not null default now(),
  seen_at     timestamptz
);
alter table public.inbox enable row level security;
create index if not exists inbox_user_unseen on public.inbox (user_id, area) where seen_at is null;
create index if not exists inbox_user_created on public.inbox (user_id, created_at desc);

drop policy if exists "inbox: own" on public.inbox;
create policy "inbox: own" on public.inbox for select to authenticated using (user_id = auth.uid());
drop policy if exists "inbox: mark own seen" on public.inbox;
create policy "inbox: mark own seen" on public.inbox for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "inbox: delete own" on public.inbox;
create policy "inbox: delete own" on public.inbox for delete to authenticated using (user_id = auth.uid());
revoke insert, update on public.inbox from anon, authenticated;
grant update (seen_at) on public.inbox to authenticated;

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'inbox') then
    alter publication supabase_realtime add table public.inbox;
  end if;
end $$;

-- Internal: add one row (never callable by clients).
create or replace function public.inbox_add(p_user uuid, p_actor uuid, p_area text, p_kind text, p_ref text, p_title text,
  p_url text, p_push boolean, p_dedupe text default null, p_body text default null)
returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if p_user is null or (p_actor is not null and p_user = p_actor) then return false; end if;
  -- One unseen row per thing is enough (an edit or a second trigger adds nothing).
  if p_ref is not null and exists (select 1 from public.inbox where user_id = p_user and area = p_area and kind = p_kind and ref_id = p_ref and seen_at is null) then
    return false;
  end if;
  insert into public.inbox (user_id, actor_id, area, kind, ref_id, title, body, url, push, dedupe_key)
  values (p_user, p_actor, p_area, p_kind, left(p_ref, 120), left(p_title, 200), left(p_body, 300), coalesce(p_url, '/'), p_push, p_dedupe)
  on conflict (dedupe_key) do nothing;
  return found;
end;
$$;
revoke execute on function public.inbox_add(uuid, uuid, text, text, text, text, text, boolean, text, text) from public, anon, authenticated;

-- One trigger for every area. tg_argv[0] = area, tg_argv[1] = 'push' when no
-- other push exists for this table yet.
create or replace function public.inbox_from_row()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_area  text := tg_argv[0];
  v_push  boolean := coalesce(tg_argv[1], '') = 'push';
  v_actor uuid;
  v_to    uuid;
  v_kind  text := 'new';
  v_ref   text;
  v_title text;
  v_url   text := '/' || tg_argv[0];
  v_name  text;
begin
  case tg_table_name
    when 'memories' then
      v_actor := new.created_by; v_ref := new.id::text; v_title := 'hat eine Erinnerung hinzugefügt: ' || new.title;
    when 'memory_comments' then
      v_actor := new.author_id; v_ref := new.memory_id::text; v_kind := 'comment';
      v_title := 'hat eine Erinnerung kommentiert: ' || left(new.body, 80);
    when 'clips' then
      v_actor := new.author_id; v_ref := new.id::text; v_title := 'hat einen neuen Clip gepostet' || coalesce(': ' || nullif(new.caption, ''), '');
    when 'daily_photos' then
      v_actor := new.user_id; v_ref := new.id::text; v_title := 'hat das Foto des Tages geteilt';
    when 'voice_notes' then
      if new.recipient_id is null then return new; end if;
      v_actor := new.author_id; v_to := new.recipient_id; v_ref := new.id::text; v_title := 'hat dir eine Sprach-Postkarte geschickt';
    when 'game_rooms' then
      v_actor := new.created_by; v_ref := new.id::text; v_title := 'möchte mit dir spielen: ' || new.game;
    when 'challenge_done' then
      v_actor := new.user_id; v_ref := new.day::text || ':' || new.user_id::text; v_title := 'hat die Challenge von heute geschafft';
    when 'watch_items' then
      v_actor := new.created_by; v_ref := new.id::text; v_title := 'hat etwas auf die Watchlist gesetzt: ' || new.title;
    when 'moodboard_items' then
      v_actor := new.created_by; v_ref := new.id::text; v_title := 'hat etwas aufs Moodboard gepinnt';
    when 'surprises' then
      v_actor := new.author_id; v_to := new.recipient_id; v_ref := new.id::text;
      v_title := case when new.reveal_at > now() + interval '1 minute' then 'hat dir einen Daily Drop mit Timer geschickt' else 'hat dir einen Daily Drop geschickt' end;
      if new.kind = 'hidden' then v_url := '/'; end if;
    when 'secrets' then
      v_actor := new.author_id; v_to := new.recipient_id; v_ref := new.id::text; v_title := 'hat etwas für dich verschlossen';
    when 'love_letters' then
      v_actor := new.author_id; v_to := new.recipient_id; v_ref := new.id::text;
      v_title := case when new.open_at is not null and new.open_at > now() then 'hat dir einen Brief für später geschrieben' else 'hat dir einen Brief geschrieben' end;
    when 'diary_entries' then
      if new.visibility is distinct from 'ours' then return new; end if;
      v_actor := new.author_id; v_ref := new.id::text; v_title := 'hat ins gemeinsame Tagebuch geschrieben';
    when 'diary_comments' then
      v_actor := new.author_id; v_ref := new.entry_id::text; v_kind := 'comment'; v_title := 'hat einen Tagebuch-Eintrag kommentiert';
    when 'shared_notes' then
      v_actor := new.created_by; v_ref := new.id::text; v_title := 'hat eine Notiz angelegt: ' || new.title;
    when 'love_prefs' then
      if not new.shared then return new; end if;
      v_actor := new.user_id; v_ref := new.id::text; v_title := 'hat etwas zu seiner Love Language ergänzt: ' || new.body;
    when 'question_answers' then
      v_actor := new.user_id; v_ref := new.day::text; v_title := 'hat die Frage des Tages beantwortet';
    when 'calendar_events' then
      v_actor := new.created_by; v_ref := new.id::text; v_title := 'hat einen Termin eingetragen: ' || new.title;
    when 'date_ideas' then
      v_actor := new.created_by; v_ref := new.id::text; v_title := 'hat eine Date-Idee: ' || new.title;
    when 'places' then
      v_actor := new.created_by; v_ref := new.id::text; v_title := 'hat einen Ort auf eure Karte gesetzt: ' || new.name;
    when 'wishlist_items' then
      v_actor := new.owner_id; v_ref := new.id::text; v_title := 'hat einen Wunsch notiert: ' || new.title;
    when 'goals' then
      v_actor := new.created_by; v_ref := new.id::text; v_title := 'hat ein neues Ziel: ' || new.title;
    when 'compliments' then
      v_actor := new.author_id; v_to := new.recipient_id; v_ref := new.id::text; v_title := 'hat ein Kompliment für dich ins Glas gelegt'; v_url := '/';
    else
      return new;
  end case;

  if v_actor is null then return new; end if;
  if v_to is null then
    select p.id into v_to from public.profiles p where p.id <> v_actor limit 1;
  end if;
  select display_name into v_name from public.profiles where id = v_actor;
  perform public.inbox_add(v_to, v_actor, v_area, v_kind, v_ref, coalesce(v_name, 'Dein Schatz') || ' ' || v_title, v_url, v_push);
  return new;
exception when others then
  raise warning 'inbox_from_row failed on %: %', tg_table_name, sqlerrm;
  return new;
end;
$$;
revoke execute on function public.inbox_from_row() from public, anon, authenticated;

do $$
declare
  r record;
begin
  -- table, area, push? ('push' only where no push trigger exists yet)
  for r in select * from (values
    ('memories', 'memories', ''), ('memory_comments', 'memories', 'push'), ('clips', 'clips', 'push'),
    ('daily_photos', 'photo', ''), ('voice_notes', 'voice', ''), ('game_rooms', 'play', ''),
    ('challenge_done', 'challenge', 'push'), ('watch_items', 'watchlist', 'push'), ('moodboard_items', 'moodboard', 'push'),
    ('surprises', 'surprises', ''), ('secrets', 'secrets', ''), ('love_letters', 'letters', ''),
    ('diary_entries', 'diary', 'push'), ('diary_comments', 'diary', 'push'), ('shared_notes', 'notes', 'push'),
    ('love_prefs', 'love', 'push'), ('question_answers', 'questions', ''), ('calendar_events', 'calendar', ''),
    ('date_ideas', 'dates', ''), ('places', 'map', 'push'), ('wishlist_items', 'wishlist', 'push'),
    ('goals', 'goals', 'push'), ('compliments', 'home', 'push')
  ) as t(tbl, area, push) loop
    if to_regclass('public.' || r.tbl) is not null then
      execute format('drop trigger if exists inbox_new on public.%I', r.tbl);
      execute format('create trigger inbox_new after insert on public.%I for each row execute function public.inbox_from_row(%L, %L)', r.tbl, r.area, r.push);
    end if;
  end loop;
end $$;

-- A push for inbox rows that ask for one.
drop trigger if exists push_inbox on public.inbox;
create trigger push_inbox after insert on public.inbox
  for each row when (new.push) execute function public.push_on_insert('inbox');

-- Counters ---------------------------------------------------------------------
create or replace function public.inbox_counts()
returns table (area text, unseen bigint)
language sql stable security invoker set search_path = ''
as $$
  select i.area, count(*) from public.inbox i where i.user_id = auth.uid() and i.seen_at is null group by i.area;
$$;

create or replace function public.inbox_seen(p_area text default null)
returns int
language plpgsql security invoker set search_path = ''
as $$
declare
  n int;
begin
  update public.inbox set seen_at = now()
  where user_id = auth.uid() and seen_at is null and (p_area is null or area = p_area);
  get diagnostics n = row_count;
  return n;
end;
$$;
do $$
declare f text;
begin
  foreach f in array array['inbox_counts()', 'inbox_seen(text)'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- Reminders --------------------------------------------------------------------
-- Each of you picks which reminders you want and how many a day (0 = none).
alter table public.notification_prefs add column if not exists reminders jsonb not null default
  '{"chat": true, "question": true, "challenge": true, "drop": true, "letter": true, "calendar": true, "date": true, "pet": true, "voice": true}'::jsonb;
alter table public.notification_prefs add column if not exists reminders_max int not null default 3;
alter table public.notification_prefs drop constraint if exists notification_prefs_reminders_max_check;
alter table public.notification_prefs add constraint notification_prefs_reminders_max_check check (reminders_max between 0 and 10);
alter table public.notification_prefs drop constraint if exists notification_prefs_reminders_check;
alter table public.notification_prefs add constraint notification_prefs_reminders_check check (jsonb_typeof(reminders) = 'object' and pg_column_size(reminders) < 1024);

-- New categories default to on.
update public.notification_prefs set categories = categories || '{"news": true, "reminder": true}'::jsonb
where not (categories ? 'news') or not (categories ? 'reminder');
alter table public.notification_prefs alter column categories set default
  '{"chat": true, "call": true, "letter": true, "game": true, "memory": true, "daily_question": true, "events": true, "surprise": true, "affection": true, "news": true, "reminder": true}'::jsonb;

create or replace function public.quiet_now(p_user uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((
    select case
      when n.quiet_from is null or n.quiet_to is null then false
      when n.quiet_from < n.quiet_to then (now() at time zone 'Europe/Berlin')::time >= n.quiet_from and (now() at time zone 'Europe/Berlin')::time < n.quiet_to
      else (now() at time zone 'Europe/Berlin')::time >= n.quiet_from or (now() at time zone 'Europe/Berlin')::time < n.quiet_to
    end
    from public.notification_prefs n where n.user_id = p_user), false);
$$;
revoke execute on function public.quiet_now(uuid) from public, anon, authenticated;

create or replace function public.reminder_add(p_user uuid, p_actor uuid, p_kind text, p_area text, p_ref text, p_title text, p_url text, p_body text default null)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  v_prefs public.notification_prefs;
  v_max int;
  v_today_start timestamptz := (public.berlin_today()::timestamp at time zone 'Europe/Berlin');
begin
  select * into v_prefs from public.notification_prefs where user_id = p_user;
  v_max := coalesce(v_prefs.reminders_max, 3);
  if v_max <= 0 then return false; end if;
  if v_prefs.user_id is not null and coalesce((v_prefs.reminders ->> p_kind)::boolean, true) = false then return false; end if;
  if v_prefs.user_id is not null and coalesce((v_prefs.categories ->> 'reminder')::boolean, true) = false then return false; end if;
  if public.quiet_now(p_user) then return false; end if;
  if (select count(*) from public.inbox where user_id = p_user and kind = 'reminder' and created_at >= v_today_start) >= v_max then
    return false;
  end if;
  return public.inbox_add(p_user, p_actor, p_area, 'reminder', p_ref, p_title, p_url, true, 'r:' || p_kind || ':' || p_user::text || ':' || p_ref, p_body);
end;
$$;
revoke execute on function public.reminder_add(uuid, uuid, text, text, text, text, text, text) from public, anon, authenticated;

create or replace function public.reminders_tick()
returns int
language plpgsql security definer set search_path = ''
as $$
declare
  u record;
  v_other uuid;
  v_other_name text;
  v_day date := public.berlin_today();
  v_hour int := extract(hour from (now() at time zone 'Europe/Berlin'))::int;
  v_n int := 0;
  r record;
  v_pet public.pet_stats;
  v_sleep boolean;
  v_dec public.pet_stats;
begin
  for u in select id, display_name from public.profiles loop
    select id, display_name into v_other, v_other_name from public.profiles where id <> u.id limit 1;
    if v_other is null then continue; end if;

    -- 1. A message has been waiting for 30+ minutes (one reminder per waiting streak).
    select m.id, m.conversation_id into r
    from public.messages m
    left join public.conversation_reads cr on cr.conversation_id = m.conversation_id and cr.user_id = u.id
    where m.sender_id <> u.id and m.deleted_at is null
      and m.created_at > coalesce(cr.last_read_at, '-infinity'::timestamptz)
      and m.created_at < now() - interval '30 minutes' and m.created_at > now() - interval '12 hours'
    order by m.created_at asc limit 1;
    if found and public.reminder_add(u.id, v_other, 'chat', 'chat', r.id::text, v_other_name || ' wartet auf deine Antwort 💬', '/chat', 'Du hast ungelesene Nachrichten.') then
      v_n := v_n + 1;
    end if;

    -- 2. Question of the day still open in the evening.
    if v_hour between 20 and 22 and exists (select 1 from public.question_schedule where day = v_day)
       and not exists (select 1 from public.question_answers where user_id = u.id and day = v_day) then
      if public.reminder_add(u.id, null, 'question', 'questions', v_day::text, 'Die Frage des Tages wartet noch auf dich', '/questions',
           case when exists (select 1 from public.question_answers where user_id = v_other and day = v_day) then v_other_name || ' hat schon geantwortet.' end) then
        v_n := v_n + 1;
      end if;
    end if;

    -- 3. Today's mini challenge in the evening.
    if v_hour between 19 and 22 and not exists (select 1 from public.challenge_done where user_id = u.id and day = v_day) then
      if public.reminder_add(u.id, null, 'challenge', 'challenge', v_day::text, 'Die Challenge von heute ist noch offen ✨', '/challenge') then v_n := v_n + 1; end if;
    end if;

    -- 4. A Daily Drop is open for 3+ hours but still wrapped.
    for r in select s.id, s.kind from public.surprises s
      where s.recipient_id = u.id and s.opened_at is null and s.archived_at is null
        and s.reveal_at < now() - interval '3 hours' and s.reveal_at > now() - interval '7 days' limit 2 loop
      if public.reminder_add(u.id, v_other, 'drop', 'surprises', r.id::text, 'Dein Daily Drop ist noch verpackt 🎁', case when r.kind = 'hidden' then '/' else '/surprises' end) then v_n := v_n + 1; end if;
    end loop;

    -- 5. A letter "for later" can be opened now.
    for r in select l.id from public.love_letters l
      where l.recipient_id = u.id and l.opened_at is null and l.open_at is not null
        and l.open_at <= now() and l.open_at > now() - interval '7 days' limit 2 loop
      if public.reminder_add(u.id, v_other, 'letter', 'letters', r.id::text, 'Ein Brief von ' || v_other_name || ' darf jetzt geöffnet werden 💌', '/letters') then v_n := v_n + 1; end if;
    end loop;

    -- 6. Calendar: one hour before; all-day events on the morning.
    for r in select e.id, e.title, e.starts_at, e.all_day from public.calendar_events e
      where (not e.all_day and e.starts_at between now() + interval '45 minutes' and now() + interval '75 minutes')
         or (e.all_day and (e.starts_at at time zone 'Europe/Berlin')::date = v_day and v_hour between 8 and 21) limit 3 loop
      if public.reminder_add(u.id, null, 'calendar', 'calendar', r.id::text,
           case when r.all_day then 'Heute: ' || r.title else 'In einer Stunde: ' || r.title end, '/calendar',
           case when not r.all_day then to_char(r.starts_at at time zone 'Europe/Berlin', 'HH24:MI') || ' Uhr' end) then
        v_n := v_n + 1;
      end if;
    end loop;

    -- 7. A planned date is today.
    if v_hour between 9 and 21 then
      for r in select d.id, d.title from public.date_ideas d where d.status = 'geplant' and d.planned_for::date = v_day limit 2 loop
        if public.reminder_add(u.id, null, 'date', 'dates', r.id::text || ':' || v_day::text, 'Heute ist Date-Tag: ' || r.title || ' ♡', '/dates') then v_n := v_n + 1; end if;
      end loop;
    end if;

    -- 8. Mochi is hungry or sad in the late afternoon (once a day).
    if v_hour between 17 and 21 then
      select s.* into v_pet from public.pet_stats s join public.pets p on p.id = s.pet_id order by s.measured_at desc limit 1;
      if found then
        select p.sleeping into v_sleep from public.pets p where p.id = v_pet.pet_id;
        v_dec := public.pet_decayed(v_pet, coalesce(v_sleep, false), now());
        if v_dec.hunger < 30 or v_dec.joy < 25 then
          if public.reminder_add(u.id, null, 'pet', 'pet', v_day::text,
               case when v_dec.hunger < 30 then 'Mochi hat Hunger 🍓' else 'Mochi vermisst euch 🥺' end, '/pet') then
            v_n := v_n + 1;
          end if;
        end if;
      end if;
    end if;

    -- 9. A voice postcard is still unheard after 6 hours.
    for r in select v.id from public.voice_notes v
      where v.recipient_id = u.id and v.listened_at is null
        and v.created_at < now() - interval '6 hours' and v.created_at > now() - interval '3 days' limit 1 loop
      if public.reminder_add(u.id, v_other, 'voice', 'voice', r.id::text, 'Eine Sprach-Postkarte von ' || v_other_name || ' wartet 🎙️', '/voice') then v_n := v_n + 1; end if;
    end loop;
  end loop;
  return v_n;
exception when others then
  raise warning 'reminders_tick failed: %', sqlerrm;
  return v_n;
end;
$$;
revoke execute on function public.reminders_tick() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'ours-reminders';
    perform cron.schedule('ours-reminders', '*/10 * * * *', $cron$ select public.reminders_tick(); $cron$);
  end if;
end $$;

-- The number on the app icon: unread chat messages + unseen news (service role only).
create or replace function public.badge_count(p_user uuid)
returns int
language sql stable security definer set search_path = ''
as $$
  select (
    (select count(*) from public.messages m
      left join public.conversation_reads r on r.conversation_id = m.conversation_id and r.user_id = p_user
      where m.sender_id <> p_user and m.deleted_at is null and m.created_at > coalesce(r.last_read_at, '-infinity'::timestamptz))
    + (select count(*) from public.inbox i where i.user_id = p_user and i.seen_at is null and i.area <> 'chat')
  )::int;
$$;
revoke execute on function public.badge_count(uuid) from public, anon, authenticated;
grant execute on function public.badge_count(uuid) to service_role;
