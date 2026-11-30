-- ours. 2.0 — Date generator: date ideas get a setting, a budget and a duration
-- so the generator can filter them. All optional; existing ideas keep working.

alter table public.date_ideas add column if not exists setting text;
alter table public.date_ideas add column if not exists budget smallint;
alter table public.date_ideas add column if not exists duration text;
alter table public.date_ideas add column if not exists completed_at timestamptz;

alter table public.date_ideas drop constraint if exists date_ideas_setting_check;
alter table public.date_ideas add constraint date_ideas_setting_check check (setting is null or setting in ('indoor', 'outdoor', 'both'));
alter table public.date_ideas drop constraint if exists date_ideas_budget_check;
alter table public.date_ideas add constraint date_ideas_budget_check check (budget is null or budget between 0 and 3);
alter table public.date_ideas drop constraint if exists date_ideas_duration_check;
alter table public.date_ideas add constraint date_ideas_duration_check check (duration is null or duration in ('short', 'evening', 'day', 'weekend'));

-- When an idea is marked done, remember when (for "completed dates" and recaps).
create or replace function public.date_ideas_completed()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.status = 'erledigt' and (tg_op = 'INSERT' or old.status is distinct from 'erledigt') then
    new.completed_at = now();
  elsif new.status <> 'erledigt' then
    new.completed_at = null;
  elsif tg_op = 'UPDATE' then
    new.completed_at = old.completed_at;
  end if;
  return new;
end;
$$;
revoke execute on function public.date_ideas_completed() from public, anon, authenticated;
drop trigger if exists date_ideas_completed on public.date_ideas;
create trigger date_ideas_completed before insert or update on public.date_ideas
  for each row execute function public.date_ideas_completed();

update public.date_ideas set completed_at = updated_at where status = 'erledigt' and completed_at is null;

-- date_ideas uses column grants for updates; completed_at stays server-owned.
grant update (setting, budget, duration) on public.date_ideas to authenticated;
