-- ours. 2.0 — Voice Postcards: voice notes get a card design and favorites.

alter table public.voice_notes add column if not exists template text;
alter table public.voice_notes drop constraint if exists voice_notes_template_check;
alter table public.voice_notes add constraint voice_notes_template_check
  check (template is null or template in ('morning', 'night', 'miss', 'thanks', 'proud', 'birthday', 'justbecause', 'sorry'));

-- Listening state belongs to the recipient, never set when sending.
create or replace function public.voice_notes_insert_guard()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.listened_at = null;
  return new;
end;
$$;
revoke execute on function public.voice_notes_insert_guard() from public, anon, authenticated;
drop trigger if exists voice_notes_insert_guard on public.voice_notes;
create trigger voice_notes_insert_guard before insert on public.voice_notes
  for each row execute function public.voice_notes_insert_guard();

-- Favorites are personal: each of you marks your own.
create table if not exists public.voice_favorites (
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  note_id     uuid not null references public.voice_notes (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, note_id)
);
alter table public.voice_favorites enable row level security;
drop policy if exists "voice favorites: owner reads" on public.voice_favorites;
create policy "voice favorites: owner reads" on public.voice_favorites
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "voice favorites: owner adds" on public.voice_favorites;
create policy "voice favorites: owner adds" on public.voice_favorites
  for insert to authenticated with check (
    public.is_member() and user_id = auth.uid()
    and exists (select 1 from public.voice_notes v where v.id = note_id and (v.author_id = auth.uid() or v.recipient_id = auth.uid())));
drop policy if exists "voice favorites: owner removes" on public.voice_favorites;
create policy "voice favorites: owner removes" on public.voice_favorites
  for delete to authenticated using (user_id = auth.uid());
revoke update, truncate, trigger, references on public.voice_favorites from anon, authenticated;
