create table if not exists public.ais_ships(
 mmsi bigint primary key, name text, imo bigint, type int, dest text, eta jsonb, draught numeric, length int,
 lat double precision, lon double precision, sog numeric, cog numeric, nav int, seen timestamptz);
create table if not exists public.ais_track(id bigserial primary key, mmsi bigint, lat double precision, lon double precision, sog numeric, seen timestamptz);
create index if not exists ais_track_seen on public.ais_track(seen);
alter table public.ais_ships enable row level security; alter table public.ais_track enable row level security;
drop policy if exists ais_ships_read on public.ais_ships;
create policy ais_ships_read on public.ais_ships for select to anon, authenticated using (true);
-- writes only via service-role key (collector). ais_track has no public policy.
