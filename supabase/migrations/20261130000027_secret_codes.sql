-- ours. 2.0 — Secret Codes: messages, letters, photos, videos and riddles that
-- open only with a code or the right answer. The code is stored as a bcrypt
-- hash, checked only on the server, and wrong tries are limited to 5 per hour.
-- Before unlocking, the recipient sees the title, hint or riddle and nothing else.

create table if not exists public.secrets (
  id            uuid primary key default gen_random_uuid(),
  author_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  recipient_id  uuid not null references public.profiles (id) on delete cascade,
  kind          text not null check (kind in ('message', 'letter', 'photo', 'video', 'riddle')),
  title         text not null check (char_length(btrim(title)) between 1 and 80),
  hint          text check (char_length(hint) <= 200),
  body          text check (char_length(body) <= 4000),
  media_path    text check (char_length(media_path) <= 400),
  code_hash     text not null,
  unlocked_at   timestamptz,
  created_at    timestamptz not null default now(),
  constraint secrets_not_to_self check (recipient_id <> author_id),
  constraint secrets_has_content check (char_length(btrim(coalesce(body, ''))) > 0 or media_path is not null),
  constraint secrets_media_kind check ((kind in ('photo', 'video')) = (media_path is not null) or (kind in ('riddle', 'message', 'letter') and media_path is null))
);
alter table public.secrets enable row level security;
create index if not exists secrets_recipient on public.secrets (recipient_id, created_at desc);

create table if not exists public.secret_attempts (
  secret_id  uuid not null references public.secrets (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  at         timestamptz not null default now()
);
alter table public.secret_attempts enable row level security;
create index if not exists secret_attempts_lookup on public.secret_attempts (secret_id, user_id, at desc);
revoke all on public.secret_attempts from anon, authenticated;

-- Only the author reads the table directly, and never the hash.
drop policy if exists "secrets: author reads" on public.secrets;
create policy "secrets: author reads" on public.secrets for select to authenticated using (author_id = auth.uid());
drop policy if exists "secrets: author deletes" on public.secrets;
create policy "secrets: author deletes" on public.secrets for delete to authenticated using (author_id = auth.uid());
revoke all on public.secrets from anon, authenticated;
grant select (id, author_id, recipient_id, kind, title, hint, body, media_path, unlocked_at, created_at) on public.secrets to authenticated;
grant delete on public.secrets to authenticated;

-- Answers compare case-insensitively with spaces collapsed, so "Pizza " = "pizza".
create or replace function public.secret_normalize(p text)
returns text
language sql immutable set search_path = ''
as $$ select lower(regexp_replace(btrim(coalesce(p, '')), '\s+', ' ', 'g')) $$;
revoke execute on function public.secret_normalize(text) from public, anon, authenticated;

create or replace function public.secret_create(
  p_kind text, p_title text, p_code text,
  p_hint text default null, p_body text default null, p_media_path text default null)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_partner uuid;
  v_code text := public.secret_normalize(p_code);
  v_id uuid;
begin
  if not public.is_member() then
    raise exception 'Nur für euch zwei.' using errcode = '42501';
  end if;
  select id into v_partner from public.profiles where id <> auth.uid() limit 1;
  if v_partner is null then
    raise exception 'Noch kein Partner verbunden.' using errcode = '22023';
  end if;
  if char_length(v_code) < 3 or char_length(v_code) > 60 then
    raise exception 'Der Code braucht 3 bis 60 Zeichen.' using errcode = '22023';
  end if;
  if p_media_path is not null and (split_part(p_media_path, '/', 1) <> auth.uid()::text or split_part(p_media_path, '/', 2) <> 'secrets' or p_media_path like '%..%') then
    raise exception 'Ungültige Datei.' using errcode = '22023';
  end if;
  if p_kind = 'riddle' and char_length(btrim(coalesce(p_hint, ''))) = 0 then
    raise exception 'Ein Rätsel braucht eine Frage.' using errcode = '22023';
  end if;
  insert into public.secrets (author_id, recipient_id, kind, title, hint, body, media_path, code_hash)
  values (auth.uid(), v_partner, p_kind, btrim(p_title), nullif(btrim(coalesce(p_hint, '')), ''), nullif(btrim(coalesce(p_body, '')), ''), p_media_path,
          extensions.crypt(v_code, extensions.gen_salt('bf', 8)))
  returning id into v_id;
  return v_id;
end;
$$;
revoke execute on function public.secret_create(text, text, text, text, text, text) from public, anon;
grant execute on function public.secret_create(text, text, text, text, text, text) to authenticated;

-- What the recipient sees: content only once it is unlocked.
create or replace function public.secrets_for_me()
returns table (id uuid, author_id uuid, kind text, title text, hint text, body text, media_path text, unlocked_at timestamptz, created_at timestamptz, tries_left int)
language sql stable security definer set search_path = ''
as $$
  select s.id, s.author_id, s.kind, s.title, s.hint,
         case when s.unlocked_at is not null then s.body end,
         case when s.unlocked_at is not null then s.media_path end,
         s.unlocked_at, s.created_at,
         greatest(0, 5 - (select count(*) from public.secret_attempts a where a.secret_id = s.id and a.user_id = auth.uid() and a.at > now() - interval '1 hour'))::int
  from public.secrets s
  where public.is_member() and s.recipient_id = auth.uid()
  order by s.created_at desc
$$;
revoke execute on function public.secrets_for_me() from public, anon;
grant execute on function public.secrets_for_me() to authenticated;

create or replace function public.secret_unlock(p_id uuid, p_code text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  s public.secrets;
  v_tries int;
begin
  if not public.is_member() then
    raise exception 'Nur für euch zwei.' using errcode = '42501';
  end if;
  select * into s from public.secrets where id = p_id and recipient_id = auth.uid() for update;
  if not found then
    raise exception 'Nicht gefunden.' using errcode = 'P0002';
  end if;
  if s.unlocked_at is not null then
    return jsonb_build_object('ok', true, 'body', s.body, 'media_path', s.media_path);
  end if;
  select count(*) into v_tries from public.secret_attempts where secret_id = p_id and user_id = auth.uid() and at > now() - interval '1 hour';
  if v_tries >= 5 then
    return jsonb_build_object('ok', false, 'tries_left', 0, 'locked', true);
  end if;
  if extensions.crypt(public.secret_normalize(p_code), s.code_hash) = s.code_hash then
    update public.secrets set unlocked_at = now() where id = p_id;
    delete from public.secret_attempts where secret_id = p_id;
    return jsonb_build_object('ok', true, 'body', s.body, 'media_path', s.media_path);
  end if;
  insert into public.secret_attempts (secret_id, user_id) values (p_id, auth.uid());
  return jsonb_build_object('ok', false, 'tries_left', 4 - v_tries, 'locked', v_tries + 1 >= 5);
end;
$$;
revoke execute on function public.secret_unlock(uuid, text) from public, anon;
grant execute on function public.secret_unlock(uuid, text) to authenticated;

-- Push to the recipient: only that a secret is waiting.
create or replace function public.push_secret_on_insert()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform public.push_dispatch('secret', new.id::text, new.author_id);
  return new;
end;
$$;
revoke execute on function public.push_secret_on_insert() from public, anon, authenticated;
drop trigger if exists push_secrets on public.secrets;
create trigger push_secrets after insert on public.secrets
  for each row execute function public.push_secret_on_insert();

alter table public.uploads drop constraint if exists uploads_area_check;
alter table public.uploads add constraint uploads_area_check check (area = any (array['chat', 'memories', 'diary', 'letters', 'surprises', 'avatars', 'backgrounds', 'private', 'clips', 'studio', 'voice', 'capsule', 'photo', 'moodboard', 'snaps', 'secrets']));

-- Secret files stay closed to the partner until unlocked.
create or replace function public.media_readable(p_name text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_member() and (
    split_part(p_name, '/', 1) = auth.uid()::text
    or case split_part(p_name, '/', 2)
      when 'private' then false
      when 'capsule' then exists (
        select 1 from public.time_capsule_contents cc
        join public.time_capsules c on c.id = cc.capsule_id
        where p_name = any (cc.media_paths) and c.open_at <= now())
      when 'photo' then exists (
        select 1 from public.daily_photos p
        where p.path = p_name and (p.day < public.berlin_today() or public.posted_photo_on(p.day)))
      when 'letters' then exists (
        select 1 from public.love_letters l
        where l.image_path = p_name
          and (l.recipient_id = auth.uid() or l.recipient_id is null)
          and (l.open_at is null or l.open_at <= now()))
      when 'surprises' then exists (
        select 1 from public.surprises s
        where (s.image_path = p_name or s.voice_path = p_name or p_name = any (s.media_paths))
          and s.recipient_id = auth.uid() and s.reveal_at <= now())
      when 'secrets' then exists (
        select 1 from public.secrets x
        where x.media_path = p_name and x.recipient_id = auth.uid() and x.unlocked_at is not null)
      when 'studio' then exists (
        select 1 from public.pops o where o.media_path = p_name and o.recipient_id = auth.uid())
      when 'snaps' then exists (
        select 1 from public.messages m
        where m.attachment_path = p_name and m.kind = 'snap' and m.deleted_at is null
          and m.sender_id <> auth.uid()
          and m.opened_at is not null and m.opened_at > now() - interval '10 minutes')
      else true
    end
  );
$$;
revoke execute on function public.media_readable(text) from public, anon;
grant execute on function public.media_readable(text) to authenticated;

