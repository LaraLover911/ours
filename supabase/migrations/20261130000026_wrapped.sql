-- ours. 2.0 — Couple Wrapped: monthly and yearly recaps from what you did in
-- ours. Totals only, never split per person and never scored: these numbers
-- describe app usage, not a relationship. No music statistics (removed 26.11.).

create or replace function public.couple_wrapped(p_year int, p_month int default null)
returns jsonb
language plpgsql stable
security invoker
set search_path = ''
as $$
declare
  v_from timestamptz;
  v_to   timestamptz;
  d_from date;
  d_to   date;
  r jsonb;
begin
  if not public.is_member() then
    raise exception 'Nur für euch zwei.' using errcode = '42501';
  end if;
  if p_year not between 2000 and 2100 or (p_month is not null and p_month not between 1 and 12) then
    raise exception 'Ungültiger Zeitraum.' using errcode = '22023';
  end if;
  d_from := make_date(p_year, coalesce(p_month, 1), 1);
  d_to := case when p_month is null then (d_from + interval '1 year')::date else (d_from + interval '1 month')::date end;
  v_from := d_from::timestamp at time zone 'Europe/Berlin';
  v_to := d_to::timestamp at time zone 'Europe/Berlin';

  with msgs as (
    select m.body, m.kind from public.messages m
    where m.created_at >= v_from and m.created_at < v_to and m.deleted_at is null
  ),
  emo as (
    select e[1] as emoji from msgs, regexp_matches(coalesce(msgs.body, ''), '[\U0001F300-\U0001FAFF☀-➿]', 'g') as e
    union all
    select regexp_replace(mr.emoji, '️', '', 'g') from public.message_reactions mr
    where mr.created_at >= v_from and mr.created_at < v_to
  ),
  top_emoji as (
    select emoji, count(*) as n from emo group by emoji order by n desc, emoji limit 5
  ),
  mem as (
    select id, happened_on, title from public.memories
    where coalesce(happened_on, (created_at at time zone 'Europe/Berlin')::date) >= d_from
      and coalesce(happened_on, (created_at at time zone 'Europe/Berlin')::date) < d_to
  ),
  top_day as (
    select (created_at at time zone 'Europe/Berlin')::date as day, count(*) as n
    from public.messages where created_at >= v_from and created_at < v_to and deleted_at is null
    group by 1 order by n desc, day limit 1
  )
  select jsonb_build_object(
    'from', d_from,
    'to', d_to,
    'messages', (select count(*) from msgs),
    'voice_messages', (select count(*) from msgs where kind = 'voice'),
    'busiest_day', (select jsonb_build_object('day', day, 'messages', n) from top_day),
    'memories', (select count(*) from mem),
    'memory_photos', (select count(*) from public.memory_media mm where mm.kind = 'image' and mm.memory_id in (select id from mem)),
    'memory_videos', (select count(*) from public.memory_media mm where mm.kind = 'video' and mm.memory_id in (select id from mem)),
    'daily_photos', (select count(*) from public.daily_photos where day >= d_from and day < d_to),
    'games', (select count(*) from public.game_rooms where status = 'finished' and finished_at >= v_from and finished_at < v_to),
    'top_game', (select game from public.game_rooms where status = 'finished' and finished_at >= v_from and finished_at < v_to group by game order by count(*) desc, game limit 1),
    'date_ideas', (select count(*) from public.date_ideas where created_at >= v_from and created_at < v_to),
    'dates_done', (select count(*) from public.date_ideas where completed_at >= v_from and completed_at < v_to),
    'challenges', (select count(*) from public.challenge_done where day >= d_from and day < d_to),
    'letters', (select count(*) from public.love_letters where created_at >= v_from and created_at < v_to),
    'voice_postcards', (select count(*) from public.voice_notes where recipient_id is not null and created_at >= v_from and created_at < v_to),
    'drops', (select count(*) from public.surprises where created_at >= v_from and created_at < v_to),
    'affection', (select count(*) from public.affection_pings where created_at >= v_from and created_at < v_to),
    'emojis', coalesce((select jsonb_agg(jsonb_build_object('emoji', emoji, 'count', n) order by n desc, emoji) from top_emoji), '[]'::jsonb),
    'first_memory', (select jsonb_build_object('id', id, 'title', title, 'day', happened_on) from mem order by happened_on nulls last limit 1)
  ) into r;
  return r;
end;
$$;
revoke execute on function public.couple_wrapped(int, int) from public, anon;
grant execute on function public.couple_wrapped(int, int) to authenticated;

-- Recap cards you keep: visible to both of you, nobody else.
create table if not exists public.wrapped_cards (
  id          uuid primary key default gen_random_uuid(),
  saved_by    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  period      text not null check (period ~ '^\d{4}(-\d{2})?$'),
  card        text not null check (card in ('messages', 'memories', 'photos', 'games', 'dates', 'challenges', 'emojis', 'words', 'drops', 'affection')),
  value       jsonb not null check (pg_column_size(value) <= 2048),
  created_at  timestamptz not null default now(),
  unique (period, card)
);
alter table public.wrapped_cards enable row level security;
drop policy if exists "wrapped: members read" on public.wrapped_cards;
create policy "wrapped: members read" on public.wrapped_cards for select to authenticated using (public.is_member());
drop policy if exists "wrapped: members save" on public.wrapped_cards;
create policy "wrapped: members save" on public.wrapped_cards for insert to authenticated with check (public.is_member() and saved_by = auth.uid());
drop policy if exists "wrapped: members remove" on public.wrapped_cards;
create policy "wrapped: members remove" on public.wrapped_cards for delete to authenticated using (public.is_member());
revoke update, truncate, trigger, references on public.wrapped_cards from anon, authenticated;
