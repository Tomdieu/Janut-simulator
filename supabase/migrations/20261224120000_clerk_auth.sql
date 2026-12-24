-- Switch sign-in to Clerk. Supabase now stores data only.
-- Clerk user IDs are text (for example "user_2abc..."), not UUIDs.
-- Supabase trusts Clerk session tokens through Third-Party Auth, and Row Level
-- Security reads the Clerk user ID from the token subject claim: auth.jwt() ->> 'sub'.

-- ---------------------------------------------------------------------------
-- Profiles: no more link to Supabase's auth.users
-- ---------------------------------------------------------------------------
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();

-- Policies must be dropped before changing the column type they use.
drop policy if exists "Profiles are readable by everyone" on public.profiles;
drop policy if exists "Users insert their own profile" on public.profiles;
drop policy if exists "Users update their own profile" on public.profiles;

alter table public.profiles drop constraint if exists profiles_id_fkey;
alter table public.profiles
  alter column id type text using id::text;

create policy "Profiles are readable by everyone"
  on public.profiles
  for select
  using (true);

create policy "Users insert their own profile"
  on public.profiles
  for insert
  to authenticated
  with check ((auth.jwt() ->> 'sub') = id);

create policy "Users update their own profile"
  on public.profiles
  for update
  to authenticated
  using ((auth.jwt() ->> 'sub') = id)
  with check ((auth.jwt() ->> 'sub') = id);

-- ---------------------------------------------------------------------------
-- Simulations: owner_id is a Clerk user ID
-- ---------------------------------------------------------------------------
drop policy if exists "Owners and public links can read simulations" on public.simulations;
drop policy if exists "Users insert their own simulations" on public.simulations;
drop policy if exists "Users update their own simulations" on public.simulations;
drop policy if exists "Users delete their own simulations" on public.simulations;

alter table public.simulations drop constraint if exists simulations_owner_id_fkey;
alter table public.simulations alter column owner_id drop default;
alter table public.simulations
  alter column owner_id type text using owner_id::text;

create policy "Owners and public links can read simulations"
  on public.simulations
  for select
  using (is_public = true or owner_id = (auth.jwt() ->> 'sub'));

create policy "Users insert their own simulations"
  on public.simulations
  for insert
  to authenticated
  with check (owner_id = (auth.jwt() ->> 'sub'));

create policy "Users update their own simulations"
  on public.simulations
  for update
  to authenticated
  using (owner_id = (auth.jwt() ->> 'sub'))
  with check (owner_id = (auth.jwt() ->> 'sub'));

create policy "Users delete their own simulations"
  on public.simulations
  for delete
  to authenticated
  using (owner_id = (auth.jwt() ->> 'sub'));
