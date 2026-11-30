-- ours. 2.0 — Love Language: what each of you likes, in your own words.
-- Each entry belongs to its author. Entries marked shared are visible to the
-- partner (so they can use them for surprises, dates and compliments);
-- unshared ones stay with their author only. Nothing here is generated.

create table if not exists public.love_prefs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  category    text not null check (category in ('compliments', 'activities', 'foods', 'music', 'surprises', 'affection', 'happy')),
  body        text not null check (char_length(btrim(body)) between 1 and 140),
  shared      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.love_prefs enable row level security;
create index if not exists love_prefs_user on public.love_prefs (user_id, category, created_at);
create unique index if not exists love_prefs_unique_body on public.love_prefs (user_id, category, lower(btrim(body)));

drop trigger if exists love_prefs_updated_at on public.love_prefs;
create trigger love_prefs_updated_at before update on public.love_prefs
  for each row execute function public.set_updated_at();

-- At most 30 entries per category and person keeps it a list, not a dump.
create or replace function public.love_prefs_limit()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if (select count(*) from public.love_prefs where user_id = new.user_id and category = new.category) >= 30 then
    raise exception 'Höchstens 30 Einträge pro Bereich.' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
revoke execute on function public.love_prefs_limit() from public, anon, authenticated;
drop trigger if exists love_prefs_limit on public.love_prefs;
create trigger love_prefs_limit before insert on public.love_prefs
  for each row execute function public.love_prefs_limit();

drop policy if exists "love prefs: owner or shared" on public.love_prefs;
create policy "love prefs: owner or shared" on public.love_prefs for select to authenticated
  using (user_id = auth.uid() or (shared and public.is_member()));
drop policy if exists "love prefs: owner adds" on public.love_prefs;
create policy "love prefs: owner adds" on public.love_prefs for insert to authenticated
  with check (public.is_member() and user_id = auth.uid());
drop policy if exists "love prefs: owner edits" on public.love_prefs;
create policy "love prefs: owner edits" on public.love_prefs for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "love prefs: owner removes" on public.love_prefs;
create policy "love prefs: owner removes" on public.love_prefs for delete to authenticated
  using (user_id = auth.uid());
revoke update on public.love_prefs from anon, authenticated;
grant update (body, shared) on public.love_prefs to authenticated;
revoke truncate, trigger, references on public.love_prefs from anon, authenticated;

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'love_prefs') then
    alter publication supabase_realtime add table public.love_prefs;
  end if;
end $$;
