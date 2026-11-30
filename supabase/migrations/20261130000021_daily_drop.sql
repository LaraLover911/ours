-- ours. 2.0 — Daily Drop: surprises grow up.
--
-- A drop can now carry up to 6 photos or videos, a voice note and a virtual
-- gift, and chooses how it opens (gift box, envelope, confetti, stars).
-- The recipient keeps a private archive. A push goes out the moment a drop
-- becomes visible, never earlier and never with its content.

alter table public.surprises add column if not exists media_paths text[] not null default '{}';
alter table public.surprises add column if not exists voice_path text;
alter table public.surprises add column if not exists voice_ms int;
alter table public.surprises add column if not exists gift text;
alter table public.surprises add column if not exists reveal text not null default 'box';
alter table public.surprises add column if not exists archived_at timestamptz;
alter table public.surprises add column if not exists notified_at timestamptz;

alter table public.surprises drop constraint if exists surprises_media_check;
alter table public.surprises add constraint surprises_media_check check (cardinality(media_paths) <= 6);
alter table public.surprises drop constraint if exists surprises_voice_check;
alter table public.surprises add constraint surprises_voice_check
  check ((voice_path is null) = (voice_ms is null) and (voice_ms is null or voice_ms between 300 and 300000) and char_length(voice_path) <= 400);
alter table public.surprises drop constraint if exists surprises_gift_check;
alter table public.surprises add constraint surprises_gift_check
  check (gift is null or gift in ('rose', 'bouquet', 'teddy', 'chocolate', 'cake', 'coffee', 'star', 'moon', 'balloon', 'sun'));
alter table public.surprises drop constraint if exists surprises_reveal_check;
alter table public.surprises add constraint surprises_reveal_check check (reveal in ('box', 'envelope', 'confetti', 'stars'));
-- A drop may be only a photo, a voice note or a gift, without words.
alter table public.surprises drop constraint if exists surprises_body_check;
alter table public.surprises add constraint surprises_body_check check (
  char_length(body) <= 4000
  and (char_length(btrim(body)) >= 1 or image_path is not null or cardinality(media_paths) > 0 or voice_path is not null or gift is not null)
);

-- Older messages had no animation of their own: they open like a letter.
update public.surprises set reveal = 'envelope' where kind = 'message' and reveal = 'box';

-- Every file must be the author's own upload in the surprises folder.
create or replace function public.surprises_media_guard()
returns trigger
language plpgsql set search_path = ''
as $$
declare
  p text;
  prefix text := new.author_id::text || '/surprises/';
begin
  foreach p in array new.media_paths || array_remove(array[new.image_path, new.voice_path], null) loop
    if p is null or left(p, char_length(prefix)) <> prefix or char_length(p) > 400 or p like '%..%' then
      raise exception 'Ungültige Datei in der Überraschung';
    end if;
  end loop;
  if tg_op = 'INSERT' then
    new.archived_at = null;
    -- Visible right away: announced by push_drops below. Otherwise by the cron job.
    new.notified_at = case when new.reveal_at <= now() + interval '1 minute' then now() end;
  end if;
  return new;
end;
$$;
drop trigger if exists surprises_media_guard on public.surprises;
create trigger surprises_media_guard before insert or update on public.surprises
  for each row execute function public.surprises_media_guard();
revoke execute on function public.surprises_media_guard() from public, anon, authenticated;

-- Authors may edit their drop; archive and notification state are not theirs.
revoke update on public.surprises from authenticated;
grant update (kind, wrap, title, body, image_path, reveal_at, media_paths, voice_path, voice_ms, gift, reveal) on public.surprises to authenticated;

-- The recipient files an opened drop away (or back).
create or replace function public.surprise_archive(p_id uuid, p_archived boolean default true)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_member() then raise exception 'not a member' using errcode = '42501'; end if;
  update public.surprises set archived_at = case when p_archived then coalesce(archived_at, now()) else null end
  where id = p_id and recipient_id = auth.uid() and reveal_at <= now();
  if not found then raise exception 'Diese Überraschung gibt es nicht'; end if;
end;
$$;
revoke execute on function public.surprise_archive(uuid, boolean) from public, anon;
grant execute on function public.surprise_archive(uuid, boolean) to authenticated;

-- The sealed calendar shows the gift and style too, never the content.
drop function if exists public.sealed_surprises();
create or replace function public.sealed_surprises()
returns table (id uuid, author_id uuid, kind text, wrap text, reveal text, reveal_at timestamptz, created_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select s.id, s.author_id, s.kind, s.wrap, s.reveal, s.reveal_at, s.created_at
  from public.surprises s
  where public.is_member() and s.recipient_id = auth.uid() and s.reveal_at > now()
  order by s.reveal_at;
$$;
revoke execute on function public.sealed_surprises() from public, anon;
grant execute on function public.sealed_surprises() to authenticated;

-- Storage: the recipient reads every file of a drop once it is revealed.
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

-- Push: right away when a drop is visible now, otherwise when its time comes.
create or replace function public.push_drop_on_insert()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.notified_at is not null then
    perform public.push_dispatch('drop', new.id::text, new.author_id);
  end if;
  return new;
end;
$$;
revoke execute on function public.push_drop_on_insert() from public, anon, authenticated;
drop trigger if exists push_drops on public.surprises;
create trigger push_drops after insert on public.surprises
  for each row execute function public.push_drop_on_insert();

create or replace function public.push_due_drops()
returns int
language plpgsql security definer set search_path = ''
as $$
declare
  r record;
  n int := 0;
begin
  for r in
    update public.surprises set notified_at = now()
    where notified_at is null and reveal_at <= now() and reveal_at > now() - interval '1 day'
    returning id, author_id
  loop
    perform public.push_dispatch('drop', r.id::text, r.author_id);
    n := n + 1;
  end loop;
  return n;
end;
$$;
revoke execute on function public.push_due_drops() from public, anon, authenticated;

-- Drops from before this migration are not announced again.
update public.surprises set notified_at = coalesce(notified_at, created_at) where reveal_at <= now();

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'ours-daily-drops';
    perform cron.schedule('ours-daily-drops', '* * * * *', $cron$ select public.push_due_drops(); $cron$);
  end if;
end $$;
