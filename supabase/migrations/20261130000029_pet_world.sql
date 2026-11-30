-- ours. 2.0 — Pet World: more rooms, trips to new worlds, a garden that grows
-- in real time (faster when you both water it), story chapters, cosmetics
-- (some only found, some only in their season) and a personality that comes
-- from how you actually care for Mochi. Everything is decided on the server.
-- Mochi still cannot die, get sick or be punished.

-- Catalog kinds and rooms ---------------------------------------------------
alter table public.pet_items drop constraint if exists pet_items_kind_check;
alter table public.pet_items add constraint pet_items_kind_check check (kind in ('food', 'toy', 'care', 'furniture', 'room', 'cosmetic', 'seed'));
alter table public.pet_house drop constraint if exists pet_house_room_check;
alter table public.pet_house add constraint pet_house_room_check check (room in ('living', 'bedroom', 'garden', 'kitchen', 'attic'));
alter table public.pet_furniture drop constraint if exists pet_furniture_room_check;
alter table public.pet_furniture add constraint pet_furniture_room_check check (room in ('living', 'bedroom', 'garden', 'kitchen', 'attic'));
insert into public.pet_house (pet_id, room, unlocked, wall, floor)
select p.id, r.room, false, r.wall, r.floor from public.pets p
cross join (values ('kitchen', '#fdf1dc', '#e8d2b0'), ('attic', '#2f2a4a', '#5b4a6e')) as r(room, wall, floor)
on conflict do nothing;

alter table public.pets add column if not exists cosmetic text references public.pet_items (id);

insert into public.pet_items (id, kind, name, emoji, price, effect, min_stage, sort) values
  ('room_kitchen', 'room', 'Küche', '🍳', 220, '{"room": "kitchen"}', 1, 52),
  ('room_attic', 'room', 'Sternwarte', '🔭', 400, '{"room": "attic"}', 2, 53),
  ('strawberry', 'food', 'Erdbeere', '🍓', 6, '{"hunger": 14, "joy": 6}', 0, 6),
  ('carrot', 'food', 'Möhre', '🥕', 6, '{"hunger": 20, "energy": 3}', 0, 7),
  ('seed_strawberry', 'seed', 'Erdbeer-Samen', '🌱', 8, '{"hours": 4, "yield": {"item": "strawberry", "qty": 3}}', 0, 60),
  ('seed_carrot', 'seed', 'Möhren-Samen', '🌱', 8, '{"hours": 6, "yield": {"item": "carrot", "qty": 3}}', 0, 61),
  ('seed_sunflower', 'seed', 'Sonnenblumen-Samen', '🌻', 15, '{"hours": 8, "yield": {"coins": 35}}', 1, 62),
  ('seed_moonflower', 'seed', 'Mondblumen-Samen', '🌙', 40, '{"hours": 12, "yield": {"coins": 30, "rare": "moon_crown", "chance": 0.25}}', 2, 63),
  ('hat_beanie', 'cosmetic', 'Mütze', '🧶', 60, '{"model": "beanie", "color": "#e98aa6", "rarity": "common"}', 0, 70),
  ('hat_bow', 'cosmetic', 'Schleife', '🎀', 50, '{"model": "bow", "color": "#f06f9b", "rarity": "common"}', 0, 71),
  ('hat_party', 'cosmetic', 'Partyhut', '🥳', 70, '{"model": "cone", "color": "#8fb8ff", "rarity": "common"}', 0, 72),
  ('hat_flower', 'cosmetic', 'Blumenkranz', '🌼', 80, '{"model": "wreath", "color": "#ffd166", "rarity": "common"}', 1, 73),
  ('hat_santa', 'cosmetic', 'Wintermütze', '🎅', 90, '{"model": "cone", "color": "#e0474c", "rarity": "seasonal", "season": "winter"}', 0, 74),
  ('hat_bunny', 'cosmetic', 'Hasenohren', '🐰', 90, '{"model": "ears", "color": "#ffffff", "rarity": "seasonal", "season": "spring"}', 0, 75),
  ('hat_sun', 'cosmetic', 'Sonnenhut', '👒', 90, '{"model": "brim", "color": "#f4d58d", "rarity": "seasonal", "season": "summer"}', 0, 76),
  ('hat_pumpkin', 'cosmetic', 'Kürbismütze', '🎃', 90, '{"model": "beanie", "color": "#f08a24", "rarity": "seasonal", "season": "autumn"}', 0, 77),
  ('explorer_hat', 'cosmetic', 'Entdeckerhut', '🧭', 0, '{"model": "brim", "color": "#a07850", "rarity": "rare", "find_only": true}', 0, 80),
  ('shell_clip', 'cosmetic', 'Muschelspange', '🐚', 0, '{"model": "bow", "color": "#ffd1dc", "rarity": "rare", "find_only": true}', 0, 81),
  ('leaf_crown', 'cosmetic', 'Blätterkrone', '🍃', 0, '{"model": "wreath", "color": "#7fb879", "rarity": "rare", "find_only": true}', 0, 82),
  ('snow_beanie', 'cosmetic', 'Schneemütze', '❄️', 0, '{"model": "beanie", "color": "#cfe6ff", "rarity": "rare", "find_only": true}', 0, 83),
  ('moon_crown', 'cosmetic', 'Mondkrone', '👑', 0, '{"model": "crown", "color": "#f6e27a", "rarity": "legendary", "find_only": true}', 0, 84),
  ('star_halo', 'cosmetic', 'Sternenkranz', '🌟', 0, '{"model": "halo", "color": "#fff3a8", "rarity": "legendary", "find_only": true}', 0, 85)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, emoji = excluded.emoji, price = excluded.price,
  effect = excluded.effect, min_stage = excluded.min_stage, sort = excluded.sort;

-- Season by the Berlin calendar ---------------------------------------------
create or replace function public.pet_season()
returns jsonb
language sql stable set search_path = ''
as $$
  with d as (select public.berlin_today() as day)
  select jsonb_build_object(
    'season', case when extract(month from day) in (12, 1, 2) then 'winter' when extract(month from day) in (3, 4, 5) then 'spring'
                   when extract(month from day) in (6, 7, 8) then 'summer' else 'autumn' end,
    'event', case when extract(month from day) = 12 and extract(day from day) <= 24 then 'advent'
                  when extract(month from day) = 12 and extract(day from day) >= 31 or (extract(month from day) = 1 and extract(day from day) = 1) then 'newyear'
                  when extract(month from day) = 2 and extract(day from day) = 14 then 'valentine'
                  when extract(month from day) = 10 and extract(day from day) >= 15 then 'halloween'
                  else null end)
  from d
$$;
grant execute on function public.pet_season() to authenticated;

-- Trips ---------------------------------------------------------------------
create table if not exists public.pet_trips (
  id            uuid primary key default gen_random_uuid(),
  pet_id        uuid not null references public.pets (id) on delete cascade,
  world         text not null check (world in ('meadow', 'beach', 'forest', 'snow', 'stars')),
  started_by    uuid references public.profiles (id) on delete set null,
  started_at    timestamptz not null default now(),
  returns_at    timestamptz not null,
  collected_at  timestamptz,
  collected_by  uuid references public.profiles (id) on delete set null,
  loot          jsonb
);
create unique index if not exists pet_trips_one_active on public.pet_trips (pet_id) where collected_at is null;

create or replace function public.pet_worlds()
returns jsonb
language sql immutable set search_path = ''
as $$
  select '[
    {"id": "meadow", "name": "Blumenwiese", "emoji": "🌼", "hours": 1, "min_stage": 0, "rare": "leaf_crown", "chance": 0.05, "food": "strawberry"},
    {"id": "beach", "name": "Muschelstrand", "emoji": "🏖️", "hours": 3, "min_stage": 1, "rare": "shell_clip", "chance": 0.2, "food": "onigiri"},
    {"id": "forest", "name": "Moosiger Wald", "emoji": "🌲", "hours": 4, "min_stage": 1, "rare": "leaf_crown", "chance": 0.25, "food": "carrot"},
    {"id": "snow", "name": "Schneeberg", "emoji": "🏔️", "hours": 6, "min_stage": 2, "rare": "snow_beanie", "chance": 0.3, "food": "milk"},
    {"id": "stars", "name": "Sternenhimmel", "emoji": "🌌", "hours": 8, "min_stage": 3, "rare": "star_halo", "chance": 0.2, "food": "mochi"}
  ]'::jsonb
$$;
grant execute on function public.pet_worlds() to authenticated;

create or replace function public.pet_trip_start(p_world text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  p public.pets;
  s public.pet_stats;
  w jsonb;
begin
  if me is null or not public.is_member() then raise exception 'not a member' using errcode = '42501'; end if;
  p := public.pet_the();
  select * into p from public.pets where id = p.id for update;
  select x into w from jsonb_array_elements(public.pet_worlds()) x where x ->> 'id' = p_world;
  if w is null then raise exception 'Diese Welt gibt es nicht'; end if;
  if (w ->> 'min_stage')::int > p.stage then raise exception 'Dafür muss % erst noch wachsen', p.name; end if;
  if p.sleeping then raise exception '% schläft gerade', p.name; end if;
  if exists (select 1 from public.pet_trips where pet_id = p.id and collected_at is null) then raise exception '% ist schon unterwegs', p.name; end if;
  select * into s from public.pet_stats where pet_id = p.id;
  s := public.pet_decayed(s, p.sleeping, now());
  if s.energy < 35 then raise exception '% ist zu müde für einen Ausflug', p.name; end if;
  if s.hunger < 30 then raise exception '% braucht vorher einen Snack', p.name; end if;
  insert into public.pet_trips (pet_id, world, started_by, returns_at)
  values (p.id, p_world, me, now() + make_interval(hours => (w ->> 'hours')::int));
  update public.pets set version = version + 1, updated_at = now() where id = p.id;
  insert into public.pet_events (pet_id, actor, kind, data) values (p.id, me, 'trip', jsonb_build_object('world', p_world));
  return public.pet_world();
end;
$$;

create or replace function public.pet_trip_collect()
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  p public.pets;
  t public.pet_trips;
  s public.pet_stats;
  w jsonb;
  v_coins int;
  rare text;
  v_loot jsonb;
begin
  if me is null or not public.is_member() then raise exception 'not a member' using errcode = '42501'; end if;
  p := public.pet_the();
  select * into p from public.pets where id = p.id for update;
  select * into t from public.pet_trips where pet_id = p.id and collected_at is null for update;
  if t.id is null then raise exception 'Gerade ist kein Ausflug unterwegs'; end if;
  if t.returns_at > now() then raise exception '% ist noch unterwegs', p.name; end if;
  select x into w from jsonb_array_elements(public.pet_worlds()) x where x ->> 'id' = t.world;
  v_coins := 8 * (w ->> 'hours')::int + floor(random() * 10)::int;
  if random() < (w ->> 'chance')::numeric and not exists (select 1 from public.pet_inventory where pet_id = p.id and item_id = w ->> 'rare' and qty > 0) then
    rare := w ->> 'rare';
    insert into public.pet_inventory (pet_id, item_id, qty) values (p.id, rare, 1)
    on conflict (pet_id, item_id) do update set qty = greatest(1, public.pet_inventory.qty);
    perform public.pet_unlock(p.id, 'rare_find', me);
  end if;
  insert into public.pet_inventory (pet_id, item_id, qty) values (p.id, w ->> 'food', 2)
  on conflict (pet_id, item_id) do update set qty = public.pet_inventory.qty + 2;
  v_loot := jsonb_build_object('coins', v_coins, 'food', w ->> 'food', 'food_qty', 2, 'rare', rare);
  update public.pet_trips set collected_at = now(), collected_by = me, loot = v_loot where id = t.id;
  select * into s from public.pet_stats where pet_id = p.id for update;
  s := public.pet_decayed(s, false, now());
  update public.pet_stats set hunger = s.hunger, clean = s.clean, energy = greatest(15, s.energy - 20), joy = least(100, s.joy + 20), measured_at = s.measured_at where pet_id = p.id;
  update public.pets set coins = p.coins + v_coins, xp = p.xp + 10 * (w ->> 'hours')::int, last_cared_at = now(), version = p.version + 1, updated_at = now() where id = p.id;
  perform public.pet_unlock(p.id, 'first_trip', me);
  insert into public.pet_events (pet_id, actor, kind, data) values (p.id, me, 'trip_back', jsonb_build_object('world', t.world) || v_loot);
  return public.pet_world() || jsonb_build_object('loot', v_loot, 'world', t.world);
end;
$$;

-- Garden --------------------------------------------------------------------
create table if not exists public.pet_garden (
  pet_id       uuid not null references public.pets (id) on delete cascade,
  plot         int not null check (plot between 0 and 5),
  seed         text not null references public.pet_items (id),
  planted_by   uuid references public.profiles (id) on delete set null,
  planted_at   timestamptz not null default now(),
  ready_at     timestamptz not null,
  watered_at   timestamptz,
  watered_by   uuid references public.profiles (id) on delete set null,
  primary key (pet_id, plot)
);

create or replace function public.pet_plots(pid uuid)
returns int
language sql stable security definer set search_path = ''
as $$
  select case when n >= 15 then 6 when n >= 5 then 4 else 2 end
  from (select count(*) as n from public.pet_events where pet_id = pid and kind = 'harvest') h
$$;
revoke execute on function public.pet_plots(uuid) from public, anon, authenticated;

create or replace function public.pet_garden_act(p_action text, p_plot int, p_seed text default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  p public.pets;
  g public.pet_garden;
  it public.pet_items;
  y jsonb;
  remaining interval;
  got jsonb := '{}'::jsonb;
begin
  if me is null or not public.is_member() then raise exception 'not a member' using errcode = '42501'; end if;
  p := public.pet_the();
  select * into p from public.pets where id = p.id for update;
  if not exists (select 1 from public.pet_house where pet_id = p.id and room = 'garden' and unlocked) then raise exception 'Schaltet zuerst den Garten frei'; end if;
  if p_plot is null or p_plot < 0 or p_plot >= public.pet_plots(p.id) then raise exception 'Dieses Beet ist noch nicht frei'; end if;
  select * into g from public.pet_garden where pet_id = p.id and plot = p_plot for update;
  if p_action = 'plant' then
    if g.pet_id is not null then raise exception 'Hier wächst schon etwas'; end if;
    select * into it from public.pet_items where id = p_seed and kind = 'seed';
    if it.id is null then raise exception 'Das ist kein Samen'; end if;
    update public.pet_inventory set qty = qty - 1 where pet_id = p.id and item_id = it.id and qty > 0;
    if not found then raise exception 'Kauft zuerst Samen im Shop'; end if;
    insert into public.pet_garden (pet_id, plot, seed, planted_by, ready_at) values (p.id, p_plot, it.id, me, now() + make_interval(hours => (it.effect ->> 'hours')::int));
  elsif p_action = 'water' then
    if g.pet_id is null then raise exception 'Hier ist nichts gepflanzt'; end if;
    if g.ready_at <= now() then raise exception 'Schon reif, ihr könnt ernten'; end if;
    if g.watered_at is not null and g.watered_at > now() - interval '3 hours' then raise exception 'Wurde gerade erst gegossen'; end if;
    -- Watered by the one who did not plant it: grows a quarter faster. Together is quicker.
    remaining := g.ready_at - now();
    update public.pet_garden set watered_at = now(), watered_by = me,
      ready_at = now() + remaining * case when me is distinct from g.planted_by then 0.75 else 0.9 end
    where pet_id = p.id and plot = p_plot;
    got := jsonb_build_object('together', me is distinct from g.planted_by);
  elsif p_action = 'harvest' then
    if g.pet_id is null then raise exception 'Hier ist nichts gepflanzt'; end if;
    if g.ready_at > now() then raise exception 'Noch nicht reif'; end if;
    select effect -> 'yield' into y from public.pet_items where id = g.seed;
    if y ? 'item' then
      insert into public.pet_inventory (pet_id, item_id, qty) values (p.id, y ->> 'item', (y ->> 'qty')::int)
      on conflict (pet_id, item_id) do update set qty = public.pet_inventory.qty + excluded.qty;
      got := got || jsonb_build_object('item', y ->> 'item', 'qty', (y ->> 'qty')::int);
    end if;
    if y ? 'coins' then
      update public.pets set coins = coins + (y ->> 'coins')::int where id = p.id;
      got := got || jsonb_build_object('coins', (y ->> 'coins')::int);
    end if;
    if y ? 'rare' and random() < (y ->> 'chance')::numeric and not exists (select 1 from public.pet_inventory where pet_id = p.id and item_id = y ->> 'rare' and qty > 0) then
      insert into public.pet_inventory (pet_id, item_id, qty) values (p.id, y ->> 'rare', 1)
      on conflict (pet_id, item_id) do update set qty = greatest(1, public.pet_inventory.qty);
      got := got || jsonb_build_object('rare', y ->> 'rare');
      perform public.pet_unlock(p.id, 'rare_find', me);
    end if;
    delete from public.pet_garden where pet_id = p.id and plot = p_plot;
    update public.pets set xp = xp + 8 where id = p.id;
    perform public.pet_unlock(p.id, 'first_harvest', me);
  else
    raise exception 'Unbekannte Aktion';
  end if;
  update public.pets set version = version + 1, updated_at = now() where id = p.id;
  insert into public.pet_events (pet_id, actor, kind, data) values (p.id, me, p_action, jsonb_build_object('plot', p_plot, 'seed', coalesce(p_seed, g.seed)) || got);
  return public.pet_world() || jsonb_build_object('got', got);
end;
$$;

-- Cosmetics -----------------------------------------------------------------
create or replace function public.pet_wear(p_item text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  p public.pets;
begin
  if me is null or not public.is_member() then raise exception 'not a member' using errcode = '42501'; end if;
  p := public.pet_the();
  if p_item is not null and not exists (
    select 1 from public.pet_inventory i join public.pet_items it on it.id = i.item_id
    where i.pet_id = p.id and i.item_id = p_item and i.qty > 0 and it.kind = 'cosmetic') then
    raise exception 'Das habt ihr noch nicht';
  end if;
  update public.pets set cosmetic = p_item, version = version + 1, updated_at = now() where id = p.id;
  insert into public.pet_events (pet_id, actor, kind, data) values (p.id, me, 'wear', jsonb_build_object('item', p_item));
  return public.pet_world();
end;
$$;

-- Story chapters ------------------------------------------------------------
create table if not exists public.pet_story (
  pet_id      uuid not null references public.pets (id) on delete cascade,
  chapter     int not null check (chapter between 1 and 6),
  claimed_at  timestamptz not null default now(),
  claimed_by  uuid references public.profiles (id) on delete set null,
  primary key (pet_id, chapter)
);

create or replace function public.pet_story_progress(pid uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  with together_days as (
    select (created_at at time zone 'Europe/Berlin')::date as day
    from public.pet_events
    where pet_id = pid and kind in ('feed', 'play', 'pet', 'clean') and actor is not null
    group by 1 having count(distinct actor) >= 2
  )
  select jsonb_build_array(
    jsonb_build_object('chapter', 1, 'title', 'Ein gemütliches Zuhause', 'text', 'Stellt drei Möbelstücke auf.', 'goal', 3, 'progress', (select count(*) from public.pet_furniture where pet_id = pid), 'reward', 40, 'item', null),
    jsonb_build_object('chapter', 2, 'title', 'Die erste Ernte', 'text', 'Pflanzt etwas im Garten und erntet es.', 'goal', 1, 'progress', (select count(*) from public.pet_events where pet_id = pid and kind = 'harvest'), 'reward', 50, 'item', null),
    jsonb_build_object('chapter', 3, 'title', 'Kleine Entdeckung', 'text', 'Schickt Mochi auf einen Ausflug und holt es wieder ab.', 'goal', 1, 'progress', (select count(*) from public.pet_trips where pet_id = pid and collected_at is not null), 'reward', 40, 'item', 'explorer_hat'),
    jsonb_build_object('chapter', 4, 'title', 'Zu zweit', 'text', 'Kümmert euch an drei Tagen beide um Mochi.', 'goal', 3, 'progress', (select count(*) from together_days), 'reward', 80, 'item', null),
    jsonb_build_object('chapter', 5, 'title', 'Ans Meer', 'text', 'Ein Ausflug zum Muschelstrand.', 'goal', 1, 'progress', (select count(*) from public.pet_trips where pet_id = pid and world = 'beach' and collected_at is not null), 'reward', 100, 'item', null),
    jsonb_build_object('chapter', 6, 'title', 'Sternenwanderung', 'text', 'Wenn Mochi voll erblüht ist: ein Ausflug zum Sternenhimmel.', 'goal', 1, 'progress', (select count(*) from public.pet_trips where pet_id = pid and world = 'stars' and collected_at is not null), 'reward', 200, 'item', 'star_halo')
  )
$$;
revoke execute on function public.pet_story_progress(uuid) from public, anon, authenticated;

create or replace function public.pet_story_claim()
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  p public.pets;
  nxt int;
  ch jsonb;
begin
  if me is null or not public.is_member() then raise exception 'not a member' using errcode = '42501'; end if;
  p := public.pet_the();
  select * into p from public.pets where id = p.id for update;
  select coalesce(max(chapter), 0) + 1 into nxt from public.pet_story where pet_id = p.id;
  if nxt > 6 then raise exception 'Die Geschichte ist fertig erzählt'; end if;
  select x into ch from jsonb_array_elements(public.pet_story_progress(p.id)) x where (x ->> 'chapter')::int = nxt;
  if (ch ->> 'progress')::int < (ch ->> 'goal')::int then raise exception 'Dieses Kapitel ist noch nicht geschafft'; end if;
  insert into public.pet_story (pet_id, chapter, claimed_by) values (p.id, nxt, me);
  update public.pets set coins = coins + (ch ->> 'reward')::int, xp = xp + 20, version = version + 1, updated_at = now() where id = p.id;
  if ch ->> 'item' is not null then
    insert into public.pet_inventory (pet_id, item_id, qty) values (p.id, ch ->> 'item', 1)
    on conflict (pet_id, item_id) do update set qty = greatest(1, public.pet_inventory.qty);
  end if;
  insert into public.pet_events (pet_id, actor, kind, data) values (p.id, me, 'story', jsonb_build_object('chapter', nxt, 'reward', (ch ->> 'reward')::int, 'item', ch ->> 'item'));
  return public.pet_world() || jsonb_build_object('chapter', ch);
end;
$$;

-- Everything about the world in one read --------------------------------------
create or replace function public.pet_world()
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  p public.pets;
  top text;
  claimed int;
begin
  if me is null or not public.is_member() then raise exception 'not a member' using errcode = '42501'; end if;
  p := public.pet_the();
  -- Personality: what you did most with Mochi in the last 30 days. Real data, no dice.
  select kind into top from public.pet_events
  where pet_id = p.id and created_at > now() - interval '30 days' and kind in ('feed', 'play', 'pet', 'clean', 'minigame', 'trip', 'plant', 'water')
  group by kind order by count(*) desc, kind limit 1;
  select coalesce(max(chapter), 0) into claimed from public.pet_story where pet_id = p.id;
  return jsonb_build_object(
    'season', public.pet_season(),
    'worlds', public.pet_worlds(),
    'trip', (select to_jsonb(t) from public.pet_trips t where t.pet_id = p.id and t.collected_at is null),
    'last_trip', (select to_jsonb(t) from public.pet_trips t where t.pet_id = p.id and t.collected_at is not null order by t.collected_at desc limit 1),
    'garden', coalesce((select jsonb_agg(to_jsonb(g) order by g.plot) from public.pet_garden g where g.pet_id = p.id), '[]'::jsonb),
    'plots', public.pet_plots(p.id),
    'harvests', (select count(*) from public.pet_events where pet_id = p.id and kind = 'harvest'),
    'story', public.pet_story_progress(p.id),
    'story_claimed', claimed,
    'personality', case top
      when 'feed' then 'foodie' when 'play' then 'playful' when 'minigame' then 'playful' when 'pet' then 'cuddly'
      when 'clean' then 'tidy' when 'trip' then 'explorer' when 'plant' then 'gardener' when 'water' then 'gardener' else 'newcomer' end,
    'cosmetic', p.cosmetic,
    'server_time', now()
  );
end;
$$;

create or replace function public.pet_act(p_action text, p_item text default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  p public.pets;
  s public.pet_stats;
  it public.pet_items;
  eff jsonb := '{}'::jsonb;
  coins int := 0;
  xp int := 0;
  bond int := 0;
  recent int;
  away numeric;
  next_stage int;
begin
  if me is null or not public.is_member() then raise exception 'not a member' using errcode = '42501'; end if;
  p := public.pet_the();
  select * into p from public.pets where id = p.id for update;
  select * into s from public.pet_stats where pet_id = p.id for update;
  s := public.pet_decayed(s, p.sleeping, now());
  away := extract(epoch from (now() - p.last_cared_at)) / 3600.0;
  perform public.pet_quests_ensure(me);

  -- A little rate limit so the buttons can't be farmed.
  select count(*) into recent from public.pet_events where pet_id = p.id and actor = me and created_at > now() - interval '1 minute';
  if recent >= 20 then raise exception 'Mochi braucht kurz eine Pause'; end if;

  if p.sleeping and p_action not in ('wake', 'pet') then raise exception 'Mochi schläft gerade. Weck Mochi erst sanft.'; end if;
  if exists (select 1 from public.pet_trips t where t.pet_id = p.id and t.collected_at is null) then
    raise exception 'Mochi ist gerade auf einem Ausflug. Holt Mochi ab, wenn es zurück ist.';
  end if;

  case p_action
    when 'feed', 'play', 'clean' then
      select * into it from public.pet_items where id = p_item;
      if it.id is null or it.kind <> (case p_action when 'feed' then 'food' when 'play' then 'toy' else 'care' end) then
        raise exception 'Das passt hier nicht';
      end if;
      if p_action = 'feed' and s.hunger >= 97 then raise exception 'Mochi ist pappsatt'; end if;
      if p_action = 'play' and s.energy < 18 then raise exception 'Mochi ist zu müde zum Spielen'; end if;
      if p_action <> 'play' then
        update public.pet_inventory set qty = qty - 1 where pet_id = p.id and item_id = it.id and qty > 0;
        if not found then raise exception 'Davon ist nichts mehr da. Schau im Shop vorbei.'; end if;
      elsif not exists (select 1 from public.pet_inventory where pet_id = p.id and item_id = it.id and qty > 0) then
        raise exception 'Dieses Spielzeug habt ihr noch nicht';
      end if;
      eff := it.effect;
      coins := 2; xp := case p_action when 'feed' then 6 when 'play' then 8 else 5 end; bond := 2;
      perform public.pet_quest_step(me, p_action);
      if p_action = 'feed' then perform public.pet_unlock(p.id, 'first_feed', me); end if;
    when 'pet' then
      select count(*) into recent from public.pet_events where pet_id = p.id and actor = me and kind = 'pet' and created_at > now() - interval '20 seconds';
      if recent > 0 then
        eff := '{}'::jsonb; -- still cute, but no extra points
      else
        eff := '{"joy": 6}'::jsonb; xp := 2; bond := 1; coins := 1;
        perform public.pet_quest_step(me, 'pet');
      end if;
    when 'sleep' then
      if s.energy > 85 then raise exception 'Mochi ist gar nicht müde'; end if;
      p.sleeping := true;
    when 'wake' then
      p.sleeping := false;
    else
      raise exception 'Unbekannte Aktion';
  end case;

  -- Coming back after a long time: a happy reunion, never a punishment.
  if away >= 36 and p_action <> 'sleep' then
    eff := eff || jsonb_build_object('joy', coalesce((eff ->> 'joy')::numeric, 0) + 25);
    perform public.pet_unlock(p.id, 'reunion', me);
  end if;

  s.hunger := least(100, greatest(0, s.hunger + coalesce((eff ->> 'hunger')::numeric, 0)));
  s.energy := least(100, greatest(0, s.energy + coalesce((eff ->> 'energy')::numeric, 0)));
  s.joy := least(100, greatest(0, s.joy + coalesce((eff ->> 'joy')::numeric, 0)));
  s.clean := least(100, greatest(0, s.clean + coalesce((eff ->> 'clean')::numeric, 0)));
  update public.pet_stats set hunger = s.hunger, energy = s.energy, joy = s.joy, clean = s.clean, measured_at = s.measured_at where pet_id = p.id;

  p.xp := p.xp + xp;
  p.coins := p.coins + coins;
  next_stage := case when p.xp >= 1500 then 3 when p.xp >= 600 then 2 when p.xp >= 200 then 1 else 0 end;
  if next_stage > p.stage then
    p.stage := next_stage;
    insert into public.pet_evolution (pet_id, stage) values (p.id, next_stage) on conflict do nothing;
    perform public.pet_unlock(p.id, 'stage_' || next_stage, me);
    insert into public.pet_events (pet_id, actor, kind, data) values (p.id, me, 'evolve', jsonb_build_object('stage', next_stage));
    perform public.log_activity(me, 'pet', p.id::text || ':' || next_stage, p.name || ' ist gewachsen: Stufe ' || next_stage);
  end if;
  update public.pets set xp = p.xp, coins = p.coins, stage = p.stage, sleeping = p.sleeping,
    last_cared_at = case when p_action in ('sleep', 'wake') then last_cared_at else now() end,
    version = version + 1, updated_at = now()
  where id = p.id;
  if bond > 0 then update public.pet_bond set points = points + bond where pet_id = p.id; end if;
  if (select points from public.pet_bond where pet_id = p.id) >= 250 then perform public.pet_unlock(p.id, 'bond_5', me); end if;
  insert into public.pet_events (pet_id, actor, kind, data) values (p.id, me, p_action, jsonb_build_object('item', p_item));
  return public.pet_state();
end;
$$;

create or replace function public.pet_buy(p_item text, p_qty int default 1)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  p public.pets;
  it public.pet_items;
  cost int;
begin
  if me is null or not public.is_member() then raise exception 'not a member' using errcode = '42501'; end if;
  if p_qty is null or p_qty not between 1 and 10 then raise exception 'Ungültige Menge'; end if;
  p := public.pet_the();
  select * into p from public.pets where id = p.id for update;
  select * into it from public.pet_items where id = p_item;
  if it.id is null then raise exception 'Gibt es nicht'; end if;
  if it.min_stage > p.stage then raise exception 'Das gibt es erst, wenn % größer ist', p.name; end if;
  if coalesce((it.effect ->> 'find_only')::boolean, false) then raise exception 'Das kann man nicht kaufen, nur finden'; end if;
  if it.effect ? 'season' and it.effect ->> 'season' <> public.pet_season() ->> 'season' then raise exception 'Das gibt es nur in einer anderen Jahreszeit'; end if;
  if it.kind = 'cosmetic' and exists (select 1 from public.pet_inventory where pet_id = p.id and item_id = it.id and qty > 0) then raise exception 'Habt ihr schon'; end if;
  if it.kind in ('room', 'cosmetic') then
    p_qty := 1;
  end if;
  if it.kind = 'room' then
    if exists (select 1 from public.pet_house where pet_id = p.id and room = it.effect ->> 'room' and unlocked) then raise exception 'Schon freigeschaltet'; end if;
  end if;
  cost := it.price * p_qty;
  if p.coins < cost then raise exception 'Nicht genug Münzen (% fehlen)', cost - p.coins; end if;
  update public.pets set coins = coins - cost, version = version + 1, updated_at = now() where id = p.id;
  if it.kind = 'room' then
    update public.pet_house set unlocked = true where pet_id = p.id and room = it.effect ->> 'room';
  else
    insert into public.pet_inventory (pet_id, item_id, qty) values (p.id, it.id, p_qty)
    on conflict (pet_id, item_id) do update set qty = public.pet_inventory.qty + excluded.qty;
  end if;
  perform public.pet_unlock(p.id, 'first_buy', me);
  insert into public.pet_events (pet_id, actor, kind, data) values (p.id, me, 'buy', jsonb_build_object('item', it.id, 'qty', p_qty));
  return public.pet_state();
end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array['pet_world()', 'pet_trip_start(text)', 'pet_trip_collect()', 'pet_garden_act(text, int, text)', 'pet_wear(text)', 'pet_story_claim()'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
revoke execute on function public.pet_worlds() from public, anon;
revoke execute on function public.pet_season() from public, anon;

do $$
declare
  t text;
begin
  foreach t in array array['pet_trips', 'pet_garden', 'pet_story'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "pet: members read" on public.%I', t);
    execute format('create policy "pet: members read" on public.%I for select to authenticated using (public.is_member())', t);
    execute format('revoke insert, update, delete, truncate, trigger, references on public.%I from anon, authenticated', t);
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
