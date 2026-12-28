-- Admin dashboard access.
-- Every profile gets an is_admin flag (default false).
-- An admin can read every simulation, change its public link, and delete it.
-- Run this file in the Supabase SQL editor, then make yourself admin:
--   update public.profiles set is_admin = true where id = 'user_...';
-- The id is your Clerk user id (it starts with "user_").

alter table public.profiles
  add column if not exists is_admin boolean not null default false;

-- True when the signed-in Clerk user is an admin.
-- security definer lets the function read profiles without RLS recursion.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select p.is_admin
      from public.profiles p
      where p.id = (auth.jwt() ->> 'sub')
    ),
    false
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- Policies add to the existing ones. Postgres joins permissive policies with OR,
-- so a normal user keeps the owner rules and an admin gets the whole table.
drop policy if exists "Admins read all simulations" on public.simulations;
create policy "Admins read all simulations"
  on public.simulations
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins update all simulations" on public.simulations;
create policy "Admins update all simulations"
  on public.simulations
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins delete all simulations" on public.simulations;
create policy "Admins delete all simulations"
  on public.simulations
  for delete
  to authenticated
  using (public.is_admin());
