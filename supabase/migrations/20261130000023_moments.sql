-- ours. 2.0 — Our Moments: shared collections of your own memories.
-- Recaps, "on this day" and stories are computed from the memories you
-- uploaded; nothing new is stored for them.

create table if not exists public.memory_collections (
  id          uuid primary key default gen_random_uuid(),
  created_by  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 60),
  emoji       text check (char_length(emoji) <= 16),
  created_at  timestamptz not null default now()
);
alter table public.memory_collections enable row level security;

create table if not exists public.memory_collection_items (
  collection_id  uuid not null references public.memory_collections (id) on delete cascade,
  memory_id      uuid not null references public.memories (id) on delete cascade,
  added_by       uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  added_at       timestamptz not null default now(),
  primary key (collection_id, memory_id)
);
alter table public.memory_collection_items enable row level security;
create index if not exists memory_collection_items_memory on public.memory_collection_items (memory_id);

drop policy if exists "collections: members read" on public.memory_collections;
create policy "collections: members read" on public.memory_collections for select to authenticated using (public.is_member());
drop policy if exists "collections: members create" on public.memory_collections;
create policy "collections: members create" on public.memory_collections for insert to authenticated with check (public.is_member() and created_by = auth.uid());
drop policy if exists "collections: members rename" on public.memory_collections;
create policy "collections: members rename" on public.memory_collections for update to authenticated using (public.is_member()) with check (public.is_member());
drop policy if exists "collections: members delete" on public.memory_collections;
create policy "collections: members delete" on public.memory_collections for delete to authenticated using (public.is_member());
revoke update on public.memory_collections from anon, authenticated;
grant update (name, emoji) on public.memory_collections to authenticated;

drop policy if exists "collection items: members read" on public.memory_collection_items;
create policy "collection items: members read" on public.memory_collection_items for select to authenticated using (public.is_member());
drop policy if exists "collection items: members add" on public.memory_collection_items;
create policy "collection items: members add" on public.memory_collection_items for insert to authenticated with check (public.is_member() and added_by = auth.uid());
drop policy if exists "collection items: members remove" on public.memory_collection_items;
create policy "collection items: members remove" on public.memory_collection_items for delete to authenticated using (public.is_member());
revoke update on public.memory_collection_items from anon, authenticated;

revoke truncate, trigger, references on public.memory_collections, public.memory_collection_items from anon, authenticated;
