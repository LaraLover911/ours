-- ours. 2.0 — Watch Together: where to watch (links only, no embedded
-- players), shared voting, and movie nights that land in your calendar.

alter table public.watch_items add column if not exists link text;
alter table public.watch_items drop constraint if exists watch_items_link_check;
alter table public.watch_items add constraint watch_items_link_check
  check (link is null or (link ~ '^https://[^\s/]+\.[^\s/]+' and char_length(link) <= 500));

create table if not exists public.watch_votes (
  item_id     uuid not null references public.watch_items (id) on delete cascade,
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  value       smallint not null check (value in (-1, 1)),
  created_at  timestamptz not null default now(),
  primary key (item_id, user_id)
);
alter table public.watch_votes enable row level security;
drop policy if exists "watch votes: members read" on public.watch_votes;
create policy "watch votes: members read" on public.watch_votes for select to authenticated using (public.is_member());
drop policy if exists "watch votes: own" on public.watch_votes;
create policy "watch votes: own" on public.watch_votes for all to authenticated
  using (user_id = auth.uid()) with check (public.is_member() and user_id = auth.uid());
revoke truncate, trigger, references on public.watch_votes from anon, authenticated;

-- A movie night is a calendar event that points at what you will watch.
alter table public.calendar_events add column if not exists watch_item_id uuid references public.watch_items (id) on delete set null;
create index if not exists calendar_events_watch_item on public.calendar_events (watch_item_id) where watch_item_id is not null;

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'watch_votes') then
    alter publication supabase_realtime add table public.watch_votes;
  end if;
end $$;
