-- Roles: anyone can view; editors/admins (listed here by email) can write after signing in by email magic link.
create table if not exists public.emi_roles(email text primary key, role text not null check (role in ('admin','editor')));
create table if not exists public.emi_prices(
 id bigserial primary key, commodity text not null, province text, market text, supplier text, quality text,
 price_egp numeric, price_usd numeric, unit text default 'ton', delivery_terms text, price_date date not null default current_date,
 kind text not null default 'indicative' check (kind in ('indicative','confirmed')), source_url text, source_note text,
 created_by text default (auth.jwt()->>'email'), created_at timestamptz default now());
create table if not exists public.emi_companies(
 id bigserial primary key, name text not null, category text not null, activity text, commodities text, ports text, website text,
 contact_published text, declared_shipments text, source_url text, created_by text default (auth.jwt()->>'email'), created_at timestamptz default now());
alter table public.emi_roles enable row level security; alter table public.emi_prices enable row level security; alter table public.emi_companies enable row level security;
create or replace function public.emi_role() returns text language sql stable security definer set search_path=public as $$ select role from public.emi_roles where email = (auth.jwt()->>'email') $$;
drop policy if exists r_self on public.emi_roles; create policy r_self on public.emi_roles for select to authenticated using (email = (auth.jwt()->>'email'));
drop policy if exists p_read on public.emi_prices; create policy p_read on public.emi_prices for select to anon, authenticated using (true);
drop policy if exists p_ins on public.emi_prices; create policy p_ins on public.emi_prices for insert to authenticated with check (public.emi_role() in ('admin','editor'));
drop policy if exists p_mod on public.emi_prices; create policy p_mod on public.emi_prices for update to authenticated using (public.emi_role()='admin' or created_by=(auth.jwt()->>'email'));
drop policy if exists p_del on public.emi_prices; create policy p_del on public.emi_prices for delete to authenticated using (public.emi_role()='admin' or created_by=(auth.jwt()->>'email'));
drop policy if exists c_read on public.emi_companies; create policy c_read on public.emi_companies for select to anon, authenticated using (true);
drop policy if exists c_ins on public.emi_companies; create policy c_ins on public.emi_companies for insert to authenticated with check (public.emi_role() in ('admin','editor'));
drop policy if exists c_mod on public.emi_companies; create policy c_mod on public.emi_companies for update to authenticated using (public.emi_role()='admin' or created_by=(auth.jwt()->>'email'));
drop policy if exists c_del on public.emi_companies; create policy c_del on public.emi_companies for delete to authenticated using (public.emi_role()='admin' or created_by=(auth.jwt()->>'email'));
insert into public.emi_roles(email,role) values ('fathyeid620@gmail.com','admin') on conflict (email) do nothing;
