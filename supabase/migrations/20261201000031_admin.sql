-- ours. 3 — Admin for Abdullah.
--
-- Everything here is open to both of you: the rights each of you has, every admin
-- action (admin_log) and every announcement are readable by both members, and a
-- changed right lands in the other person's inbox. Admin cannot read anything
-- that is private to the other person; it only changes what the app allows.

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'abdullah');
$$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Rights ------------------------------------------------------------------------
-- A missing key means allowed. Only these keys exist.
create table if not exists public.member_rights (
  user_id     uuid primary key references public.profiles (id) on delete cascade,
  rights      jsonb not null default '{}'::jsonb check (jsonb_typeof(rights) = 'object' and pg_column_size(rights) < 2048),
  updated_by  uuid references public.profiles (id) on delete set null,
  updated_at  timestamptz not null default now()
);
alter table public.member_rights enable row level security;
drop policy if exists "rights: members read" on public.member_rights;
create policy "rights: members read" on public.member_rights for select to authenticated using (public.is_member());
revoke insert, update, delete on public.member_rights from anon, authenticated;

create or replace function public.right_keys()
returns text[]
language sql immutable set search_path = ''
as $$
  select array['delete_content', 'delete_messages', 'studio', 'edit_home', 'pet_shop', 'games', 'calendar', 'secrets', 'drops'];
$$;

-- Is the signed-in person allowed to do this? Admin always is.
create or replace function public.can(p_right text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_admin() or coalesce((select (r.rights ->> p_right)::boolean from public.member_rights r where r.user_id = auth.uid()), true);
$$;
revoke execute on function public.can(text) from public, anon;
grant execute on function public.can(text) to authenticated;

-- One guard for all tables: tg_argv[0] = right, tg_argv[1] = message.
create or replace function public.rights_guard()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  -- Server-side jobs (cron, service role) have no user and are never blocked.
  if auth.uid() is null or public.can(tg_argv[0]) then
    return case when tg_op = 'DELETE' then old else new end;
  end if;
  raise exception '%', tg_argv[1] using errcode = '42501', hint = 'right:' || tg_argv[0];
end;
$$;
revoke execute on function public.rights_guard() from public, anon, authenticated;

do $$
declare
  r record;
begin
  for r in select * from (values
    ('memories', 'delete', 'delete_content'), ('clips', 'delete', 'delete_content'), ('shared_notes', 'delete', 'delete_content'),
    ('moodboard_items', 'delete', 'delete_content'), ('watch_items', 'delete', 'delete_content'), ('date_ideas', 'delete', 'delete_content'),
    ('wishlist_items', 'delete', 'delete_content'), ('places', 'delete', 'delete_content'), ('goals', 'delete', 'delete_content'),
    ('calendar_events', 'delete', 'delete_content'), ('memory_collections', 'delete', 'delete_content'),
    ('pops', 'insert', 'studio'), ('couple_settings', 'update', 'edit_home'), ('game_rooms', 'insert', 'games'),
    ('calendar_events', 'insert', 'calendar'), ('secrets', 'insert', 'secrets'), ('surprises', 'insert', 'drops')
  ) as t(tbl, op, right_key) loop
    if to_regclass('public.' || r.tbl) is not null then
      execute format('drop trigger if exists rights_%s on public.%I', r.op, r.tbl);
      execute format('create trigger rights_%s before %s on public.%I for each row execute function public.rights_guard(%L, %L)',
        r.op, r.op, r.tbl, r.right_key,
        case r.right_key
          when 'delete_content' then 'Löschen ist für dich gerade ausgeschaltet'
          when 'studio' then 'Studio-Überraschungen sind für dich gerade ausgeschaltet'
          when 'edit_home' then 'Die Startseite bearbeiten ist für dich gerade ausgeschaltet'
          when 'games' then 'Neue Spiele starten ist für dich gerade ausgeschaltet'
          when 'calendar' then 'Termine eintragen ist für dich gerade ausgeschaltet'
          when 'secrets' then 'Secret Codes sind für dich gerade ausgeschaltet'
          when 'drops' then 'Daily Drops sind für dich gerade ausgeschaltet'
        end);
    end if;
  end loop;
end $$;

-- Deleting or un-sending messages is a soft delete (update of deleted_at) or a hard delete.
create or replace function public.messages_rights_guard()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null or public.can('delete_messages') then
    return case when tg_op = 'DELETE' then old else new end;
  end if;
  if tg_op = 'DELETE' or (new.deleted_at is not null and old.deleted_at is null) then
    raise exception 'Nachrichten löschen ist für dich gerade ausgeschaltet' using errcode = '42501', hint = 'right:delete_messages';
  end if;
  return new;
end;
$$;
revoke execute on function public.messages_rights_guard() from public, anon, authenticated;
drop trigger if exists rights_messages on public.messages;
create trigger rights_messages before update or delete on public.messages for each row execute function public.messages_rights_guard();

-- Spending Mochi coins in the shop.
create or replace function public.pets_rights_guard()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.coins < old.coins and auth.uid() is not null and not public.can('pet_shop') then
    raise exception 'Im Mochi-Shop einkaufen ist für dich gerade ausgeschaltet' using errcode = '42501', hint = 'right:pet_shop';
  end if;
  return new;
end;
$$;
revoke execute on function public.pets_rights_guard() from public, anon, authenticated;
drop trigger if exists rights_pet_shop on public.pets;
create trigger rights_pet_shop before update of coins on public.pets for each row execute function public.pets_rights_guard();

-- Log + announcements -------------------------------------------------------------
create table if not exists public.admin_log (
  id          bigint generated always as identity primary key,
  admin_id    uuid references public.profiles (id) on delete set null,
  action      text not null check (char_length(action) between 1 and 40),
  target_id   uuid references public.profiles (id) on delete set null,
  detail      jsonb not null default '{}'::jsonb check (pg_column_size(detail) < 2048),
  created_at  timestamptz not null default now()
);
alter table public.admin_log enable row level security;
drop policy if exists "admin log: members read" on public.admin_log;
create policy "admin log: members read" on public.admin_log for select to authenticated using (public.is_member());
revoke insert, update, delete on public.admin_log from anon, authenticated;

create table if not exists public.announcements (
  id          uuid primary key default gen_random_uuid(),
  author_id   uuid not null references public.profiles (id) on delete cascade,
  emoji       text check (char_length(emoji) <= 8),
  body        text not null check (char_length(btrim(body)) between 1 and 280),
  until       timestamptz not null,
  created_at  timestamptz not null default now()
);
alter table public.announcements enable row level security;
drop policy if exists "announcements: members read" on public.announcements;
create policy "announcements: members read" on public.announcements for select to authenticated using (public.is_member());
revoke insert, update, delete on public.announcements from anon, authenticated;
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'announcements') then
    alter publication supabase_realtime add table public.announcements;
  end if;
end $$;

create or replace function public.admin_guard()
returns uuid
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Nur für Admin' using errcode = '42501';
  end if;
  return auth.uid();
end;
$$;
revoke execute on function public.admin_guard() from public, anon, authenticated;

create or replace function public.admin_note(p_action text, p_target uuid, p_detail jsonb)
returns void
language sql security definer set search_path = ''
as $$
  insert into public.admin_log (admin_id, action, target_id, detail) values (auth.uid(), p_action, p_target, coalesce(p_detail, '{}'::jsonb));
$$;
revoke execute on function public.admin_note(text, uuid, jsonb) from public, anon, authenticated;

-- Admin actions ---------------------------------------------------------------------
create or replace function public.admin_set_right(p_user uuid, p_right text, p_allowed boolean)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_admin uuid := public.admin_guard();
  v_label text;
  v_rights jsonb;
begin
  if not (p_right = any (public.right_keys())) then raise exception 'Dieses Recht gibt es nicht'; end if;
  if p_user = v_admin then raise exception 'Deine eigenen Rechte kannst du nicht ändern'; end if;
  if not exists (select 1 from public.profiles where id = p_user) then raise exception 'Unbekannt'; end if;
  insert into public.member_rights (user_id, rights, updated_by, updated_at)
  values (p_user, case when p_allowed then '{}'::jsonb else jsonb_build_object(p_right, false) end, v_admin, now())
  on conflict (user_id) do update set
    rights = case when p_allowed then public.member_rights.rights - p_right else public.member_rights.rights || jsonb_build_object(p_right, false) end,
    updated_by = v_admin, updated_at = now()
  returning rights into v_rights;
  v_label := case p_right
    when 'delete_content' then 'Inhalte löschen' when 'delete_messages' then 'Nachrichten löschen' when 'studio' then 'Studio-Überraschungen'
    when 'edit_home' then 'Startseite bearbeiten' when 'pet_shop' then 'Mochi-Shop' when 'games' then 'Spiele starten'
    when 'calendar' then 'Termine eintragen' when 'secrets' then 'Secret Codes' when 'drops' then 'Daily Drops' end;
  perform public.admin_note(case when p_allowed then 'right_on' else 'right_off' end, p_user, jsonb_build_object('right', p_right));
  perform public.inbox_add(p_user, v_admin, 'admin', 'admin', 'right:' || p_right || ':' || extract(epoch from now())::bigint,
    (select display_name from public.profiles where id = v_admin) || case when p_allowed then ' hat dir wieder erlaubt: ' else ' hat dir entzogen: ' end || v_label,
    '/settings', true);
  return v_rights;
end;
$$;

create or replace function public.admin_pet_grant(p_coins int default 0, p_xp int default 0, p_item text default null, p_qty int default 1)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_admin uuid := public.admin_guard();
  p public.pets;
  it public.pet_items;
begin
  if coalesce(p_coins, 0) not between -100000 and 100000 then raise exception 'Höchstens 100000 Münzen auf einmal'; end if;
  if coalesce(p_xp, 0) not between 0 and 10000 then raise exception 'Höchstens 10000 EP auf einmal'; end if;
  if coalesce(p_qty, 1) not between 1 and 99 then raise exception 'Menge 1 bis 99'; end if;
  p := public.pet_the();
  select * into p from public.pets where id = p.id for update;
  update public.pets set coins = greatest(0, coins + coalesce(p_coins, 0)), xp = xp + coalesce(p_xp, 0), version = version + 1, updated_at = now() where id = p.id;
  if p_item is not null then
    select * into it from public.pet_items where id = p_item;
    if it.id is null then raise exception 'Das Item gibt es nicht'; end if;
    if it.kind = 'room' then
      update public.pet_house set unlocked = true where pet_id = p.id and room = it.effect ->> 'room';
    else
      insert into public.pet_inventory (pet_id, item_id, qty) values (p.id, it.id, case when it.kind = 'cosmetic' then 1 else p_qty end)
      on conflict (pet_id, item_id) do update set qty = case when it.kind = 'cosmetic' then 1 else public.pet_inventory.qty + excluded.qty end;
    end if;
  end if;
  insert into public.pet_events (pet_id, actor, kind, data)
  values (p.id, v_admin, 'admin_gift', jsonb_build_object('coins', p_coins, 'xp', p_xp, 'item', p_item, 'qty', p_qty));
  perform public.admin_note('pet_grant', null, jsonb_build_object('coins', p_coins, 'xp', p_xp, 'item', p_item, 'qty', p_qty));
  return jsonb_build_object('coins', (select coins from public.pets where id = p.id), 'xp', (select xp from public.pets where id = p.id));
end;
$$;

create or replace function public.admin_pet_care()
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_admin uuid := public.admin_guard();
  p public.pets;
begin
  p := public.pet_the();
  update public.pet_stats set hunger = 100, energy = 100, joy = 100, clean = 100, measured_at = now() where pet_id = p.id;
  update public.pets set sleeping = false, last_cared_at = now(), version = version + 1, updated_at = now() where id = p.id;
  insert into public.pet_events (pet_id, actor, kind, data) values (p.id, v_admin, 'admin_care', '{}'::jsonb);
  perform public.admin_note('pet_care', null, '{}'::jsonb);
end;
$$;

create or replace function public.admin_announce(p_body text, p_emoji text default null, p_hours int default 24, p_push boolean default true)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_admin uuid := public.admin_guard();
  v_id uuid;
  v_other uuid;
begin
  if p_hours not between 1 and 720 then raise exception 'Zwischen 1 Stunde und 30 Tagen'; end if;
  insert into public.announcements (author_id, emoji, body, until) values (v_admin, left(nullif(btrim(p_emoji), ''), 8), btrim(p_body), now() + make_interval(hours => p_hours))
  returning id into v_id;
  select id into v_other from public.profiles where id <> v_admin limit 1;
  perform public.inbox_add(v_other, v_admin, 'home', 'admin', 'announce:' || v_id, coalesce(left(nullif(btrim(p_emoji), ''), 8) || ' ', '📣 ') || left(btrim(p_body), 180), '/', coalesce(p_push, true));
  perform public.admin_note('announce', null, jsonb_build_object('id', v_id, 'hours', p_hours));
  return v_id;
end;
$$;

create or replace function public.admin_announce_end(p_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_admin uuid := public.admin_guard();
begin
  delete from public.announcements where id = p_id;
  perform public.admin_note('announce_end', null, jsonb_build_object('id', p_id));
end;
$$;

-- Tomorrow's (or today's) question of the day, chosen by hand.
create or replace function public.admin_set_question(p_question text, p_day date default null)
returns bigint
language plpgsql security definer set search_path = ''
as $$
declare
  v_admin uuid := public.admin_guard();
  v_day date := coalesce(p_day, public.berlin_today());
  v_id bigint;
begin
  if v_day < public.berlin_today() or v_day > public.berlin_today() + 60 then raise exception 'Nur heute bis in 60 Tagen'; end if;
  if exists (select 1 from public.question_answers where day = v_day) then raise exception 'Für diesen Tag gibt es schon Antworten'; end if;
  insert into public.daily_questions (question, added_by) values (btrim(p_question), v_admin) returning id into v_id;
  insert into public.question_schedule (day, question_id) values (v_day, v_id)
  on conflict (day) do update set question_id = excluded.question_id;
  perform public.admin_note('question', null, jsonb_build_object('day', v_day, 'id', v_id));
  return v_id;
end;
$$;

-- A push straight to your partner ("Durchsage").
create or replace function public.admin_ping(p_title text, p_url text default '/')
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  v_admin uuid := public.admin_guard();
  v_other uuid;
begin
  if char_length(btrim(coalesce(p_title, ''))) not between 1 and 160 then raise exception '1 bis 160 Zeichen'; end if;
  if coalesce(p_url, '/') !~ '^/[A-Za-z0-9/_?=&%.-]*$' then raise exception 'Ungültiger Link'; end if;
  -- Five a day is plenty.
  if (select count(*) from public.admin_log where action = 'ping' and created_at > now() - interval '24 hours') >= 5 then
    raise exception 'Heute schon 5 Durchsagen geschickt';
  end if;
  select id into v_other from public.profiles where id <> v_admin limit 1;
  perform public.admin_note('ping', v_other, jsonb_build_object('title', left(p_title, 160)));
  return public.inbox_add(v_other, v_admin, 'home', 'admin', 'ping:' || extract(epoch from clock_timestamp())::text,
    '📣 ' || btrim(p_title), coalesce(p_url, '/'), true);
end;
$$;

-- An overview with numbers only (no content).
create or replace function public.admin_overview()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_admin uuid := public.admin_guard();
begin
  return jsonb_build_object(
    'counts', jsonb_build_object(
      'messages', (select count(*) from public.messages where deleted_at is null),
      'memories', (select count(*) from public.memories),
      'clips', (select count(*) from public.clips),
      'photos', (select count(*) from public.daily_photos),
      'letters', (select count(*) from public.love_letters),
      'voice', (select count(*) from public.voice_notes),
      'games', (select count(*) from public.game_rooms),
      'dates', (select count(*) from public.date_ideas),
      'drops', (select count(*) from public.surprises)
    ),
    'members', (select jsonb_agg(jsonb_build_object(
        'id', p.id, 'name', p.display_name, 'role', p.role,
        'push_devices', (select count(*) from public.push_subscriptions s where s.user_id = p.id),
        'push_ok', (select max(s.last_success_at) from public.push_subscriptions s where s.user_id = p.id),
        'rights', coalesce((select r.rights from public.member_rights r where r.user_id = p.id), '{}'::jsonb),
        'unseen', (select count(*) from public.inbox i where i.user_id = p.id and i.seen_at is null)
      ) order by p.role) from public.profiles p),
    'pet', (select jsonb_build_object('name', name, 'coins', coins, 'xp', xp, 'stage', stage) from public.pets limit 1)
  );
end;
$$;

do $$
declare f text;
begin
  foreach f in array array['admin_set_right(uuid, text, boolean)', 'admin_pet_grant(int, int, text, int)', 'admin_pet_care()',
    'admin_announce(text, text, int, boolean)', 'admin_announce_end(uuid)', 'admin_set_question(text, date)', 'admin_ping(text, text)', 'admin_overview()'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
