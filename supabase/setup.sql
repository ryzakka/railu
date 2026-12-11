-- Run once in your own project's SQL editor. No service-role key in browser.
create table if not exists public.rail_u_saves (
 user_id uuid not null references auth.users(id) on delete cascade,
 slot smallint not null check (slot between 1 and 3),
 revision bigint not null default 1 check (revision > 0),
 snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object'),
 updated_at timestamptz not null default now(),
 primary key (user_id, slot)
);
alter table public.rail_u_saves enable row level security;
revoke all on public.rail_u_saves from public, anon, authenticated;
grant select, insert, update on public.rail_u_saves to authenticated;
drop policy if exists rail_u_read on public.rail_u_saves;
create policy rail_u_read on public.rail_u_saves for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists rail_u_insert on public.rail_u_saves;
create policy rail_u_insert on public.rail_u_saves for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists rail_u_update on public.rail_u_saves;
create policy rail_u_update on public.rail_u_saves for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
