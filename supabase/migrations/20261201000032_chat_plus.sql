-- ours. 3 — chat: pinned messages, saved messages, polls, forwarding,
-- scheduled and silent messages.

-- Pinned ------------------------------------------------------------------------
alter table public.messages add column if not exists pinned_at timestamptz;
alter table public.messages add column if not exists pinned_by uuid references public.profiles (id) on delete set null;
create index if not exists messages_pinned on public.messages (conversation_id, pinned_at desc) where pinned_at is not null;

-- Either of you may pin any message (not only your own), so it goes through here.
create or replace function public.message_pin(p_id uuid, p_pin boolean)
returns timestamptz
language plpgsql security definer set search_path = ''
as $$
declare
  v_at timestamptz;
begin
  if not public.is_member() then raise exception 'not a member' using errcode = '42501'; end if;
  if p_pin and (select count(*) from public.messages m where m.pinned_at is not null
                and m.conversation_id = (select conversation_id from public.messages where id = p_id)) >= 20 then
    raise exception 'Höchstens 20 angepinnte Nachrichten pro Chat';
  end if;
  update public.messages set pinned_at = case when p_pin then now() end, pinned_by = case when p_pin then auth.uid() end
  where id = p_id and deleted_at is null and kind <> 'snap'
  returning pinned_at into v_at;
  if not found then raise exception 'Diese Nachricht lässt sich nicht anpinnen'; end if;
  return v_at;
end;
$$;

-- The edit guard must let pin changes through without marking the message as edited.
create or replace function public.messages_before_update()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if old.deleted_at is not null and new.deleted_at is not null and (new.pinned_at is distinct from old.pinned_at) then
    return new;
  end if;
  if old.deleted_at is not null then
    raise exception 'Gelöschte Nachrichten können nicht geändert werden';
  end if;
  if new.deleted_at is not null then
    new.body = null;
    new.attachment_meta = jsonb_build_object('deleted_kind', old.kind);
    new.deleted_at = now();
    new.pinned_at = null;
    new.pinned_by = null;
  elsif new.body is distinct from old.body then
    if old.kind <> 'text' and new.body is null then
      new.body = null;
    end if;
    new.edited_at = now();
  end if;
  return new;
end;
$$;

-- Saved ("Gemerkt") ----------------------------------------------------------------
create table if not exists public.message_stars (
  message_id  uuid not null references public.messages (id) on delete cascade,
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (message_id, user_id)
);
alter table public.message_stars enable row level security;
drop policy if exists "stars: own" on public.message_stars;
create policy "stars: own" on public.message_stars for select to authenticated using (user_id = auth.uid());
drop policy if exists "stars: add own" on public.message_stars;
create policy "stars: add own" on public.message_stars for insert to authenticated with check (user_id = auth.uid() and public.is_member());
drop policy if exists "stars: remove own" on public.message_stars;
create policy "stars: remove own" on public.message_stars for delete to authenticated using (user_id = auth.uid());

-- Polls -------------------------------------------------------------------------------
alter table public.messages drop constraint if exists messages_kind_check;
alter table public.messages add constraint messages_kind_check check (kind in ('text', 'image', 'video', 'audio', 'snap', 'poll'));
alter table public.messages drop constraint if exists message_has_content;
alter table public.messages add constraint message_has_content check (
  deleted_at is not null
  or (kind = 'text' and char_length(btrim(coalesce(body, ''))) > 0)
  or (kind = 'poll' and attachment_meta ? 'options')
  or (kind not in ('text', 'poll') and attachment_path is not null)
);

-- Server-side checks for new messages: polls are well formed, flags are booleans.
create or replace function public.messages_validate_insert()
returns trigger
language plpgsql set search_path = ''
as $$
declare
  v_opts jsonb := new.attachment_meta -> 'options';
  v_n int;
begin
  if new.kind = 'poll' then
    if jsonb_typeof(v_opts) <> 'array' then raise exception 'Umfrage ohne Antworten'; end if;
    v_n := jsonb_array_length(v_opts);
    if v_n not between 2 and 10 then raise exception 'Eine Umfrage braucht 2 bis 10 Antworten'; end if;
    if exists (select 1 from jsonb_array_elements(v_opts) o where jsonb_typeof(o) <> 'string' or char_length(btrim(o #>> '{}')) not between 1 and 80) then
      raise exception 'Jede Antwort 1 bis 80 Zeichen';
    end if;
    if char_length(btrim(coalesce(new.body, ''))) not between 1 and 200 then raise exception 'Die Frage braucht 1 bis 200 Zeichen'; end if;
    if new.attachment_path is not null then raise exception 'Umfragen haben keinen Anhang'; end if;
  end if;
  if new.attachment_meta ? 'silent' and jsonb_typeof(new.attachment_meta -> 'silent') <> 'boolean' then
    raise exception 'silent muss true oder false sein';
  end if;
  if pg_column_size(new.attachment_meta) > 4096 then raise exception 'Zu viele Zusatzdaten'; end if;
  return new;
end;
$$;
drop trigger if exists messages_validate_insert on public.messages;
create trigger messages_validate_insert before insert on public.messages for each row execute function public.messages_validate_insert();

create table if not exists public.poll_votes (
  message_id  uuid not null references public.messages (id) on delete cascade,
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  option      smallint not null check (option between 0 and 9),
  created_at  timestamptz not null default now(),
  primary key (message_id, user_id, option)
);
alter table public.poll_votes enable row level security;
alter table public.poll_votes replica identity full;
drop policy if exists "poll votes: members read" on public.poll_votes;
create policy "poll votes: members read" on public.poll_votes for select to authenticated using (public.is_member());
revoke insert, update, delete on public.poll_votes from anon, authenticated;
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'poll_votes') then
    alter publication supabase_realtime add table public.poll_votes;
  end if;
end $$;

-- Toggle my vote. Single-choice polls keep one vote per person.
create or replace function public.poll_vote(p_id uuid, p_option int)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  m public.messages;
begin
  if not public.is_member() then raise exception 'not a member' using errcode = '42501'; end if;
  select * into m from public.messages where id = p_id;
  if m.id is null or m.kind <> 'poll' or m.deleted_at is not null then raise exception 'Diese Umfrage gibt es nicht'; end if;
  if p_option < 0 or p_option >= jsonb_array_length(m.attachment_meta -> 'options') then raise exception 'Diese Antwort gibt es nicht'; end if;
  if coalesce((m.attachment_meta ->> 'closed')::boolean, false) then raise exception 'Die Umfrage ist beendet'; end if;
  if exists (select 1 from public.poll_votes where message_id = p_id and user_id = auth.uid() and option = p_option) then
    delete from public.poll_votes where message_id = p_id and user_id = auth.uid() and option = p_option;
    return;
  end if;
  if not coalesce((m.attachment_meta ->> 'multi')::boolean, false) then
    delete from public.poll_votes where message_id = p_id and user_id = auth.uid();
  end if;
  insert into public.poll_votes (message_id, user_id, option) values (p_id, auth.uid(), p_option);
end;
$$;

-- Forwarding ------------------------------------------------------------------------------
-- A copy in another chat, sent by me, marked as forwarded. Media keeps its file.
create or replace function public.message_forward(p_id uuid, p_conversation uuid)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  m public.messages;
  v_id uuid;
  v_from text;
begin
  if not public.is_member() then raise exception 'not a member' using errcode = '42501'; end if;
  select * into m from public.messages where id = p_id;
  if m.id is null or m.deleted_at is not null then raise exception 'Diese Nachricht gibt es nicht mehr'; end if;
  if m.kind in ('snap', 'poll') then raise exception 'Snaps und Umfragen lassen sich nicht weiterleiten'; end if;
  if not exists (select 1 from public.conversations where id = p_conversation) then raise exception 'Diesen Chat gibt es nicht'; end if;
  select display_name into v_from from public.profiles where id = m.sender_id;
  insert into public.messages (conversation_id, sender_id, kind, body, attachment_path, attachment_meta)
  values (p_conversation, auth.uid(), m.kind, m.body, m.attachment_path,
          (m.attachment_meta - 'silent' - 'scheduled') || jsonb_build_object('forwarded_from', coalesce(v_from, 'jemand')))
  returning id into v_id;
  return v_id;
end;
$$;

-- Scheduled ---------------------------------------------------------------------------------
create table if not exists public.scheduled_messages (
  id               uuid primary key default gen_random_uuid(),
  conversation_id  uuid not null references public.conversations (id) on delete cascade,
  sender_id        uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body             text not null check (char_length(btrim(body)) between 1 and 4000),
  send_at          timestamptz not null,
  silent           boolean not null default false,
  sent_message_id  uuid references public.messages (id) on delete set null,
  created_at       timestamptz not null default now()
);
alter table public.scheduled_messages enable row level security;
create index if not exists scheduled_due on public.scheduled_messages (send_at) where sent_message_id is null;
drop policy if exists "scheduled: own read" on public.scheduled_messages;
create policy "scheduled: own read" on public.scheduled_messages for select to authenticated using (sender_id = auth.uid());
drop policy if exists "scheduled: own add" on public.scheduled_messages;
create policy "scheduled: own add" on public.scheduled_messages for insert to authenticated
  with check (sender_id = auth.uid() and public.is_member() and send_at > now() and send_at < now() + interval '365 days' and sent_message_id is null);
drop policy if exists "scheduled: own cancel" on public.scheduled_messages;
create policy "scheduled: own cancel" on public.scheduled_messages for delete to authenticated using (sender_id = auth.uid() and sent_message_id is null);
revoke update on public.scheduled_messages from anon, authenticated;

create or replace function public.send_scheduled()
returns int
language plpgsql security definer set search_path = ''
as $$
declare
  s record;
  v_id uuid;
  v_n int := 0;
begin
  for s in select * from public.scheduled_messages where sent_message_id is null and send_at <= now() order by send_at limit 50 for update skip locked loop
    insert into public.messages (conversation_id, sender_id, kind, body, attachment_meta)
    values (s.conversation_id, s.sender_id, 'text', s.body, jsonb_build_object('scheduled', true) || case when s.silent then '{"silent": true}'::jsonb else '{}'::jsonb end)
    returning id into v_id;
    update public.scheduled_messages set sent_message_id = v_id where id = s.id;
    v_n := v_n + 1;
  end loop;
  return v_n;
end;
$$;
revoke execute on function public.send_scheduled() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'ours-scheduled-messages';
    perform cron.schedule('ours-scheduled-messages', '* * * * *', $cron$ select public.send_scheduled(); $cron$);
  end if;
end $$;

do $$
declare f text;
begin
  foreach f in array array['message_pin(uuid, boolean)', 'poll_vote(uuid, int)', 'message_forward(uuid, uuid)'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- No TRUNCATE/TRIGGER/REFERENCES for client roles on any table (covers the new ones from 30–32).
do $$
declare t record;
begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relkind in ('r', 'p')
  loop
    execute format('revoke truncate, trigger, references on public.%I from anon, authenticated', t.relname);
  end loop;
end $$;
