-- Janut Simulator schema: user profiles, saved simulations and public share links.
-- Row Level Security (RLS) keeps each user's rows private. Public share rows are readable by anyone.

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default 'New Designer',
  role text not null default 'Workflow Designer',
  avatar_color text not null default '#0284c7',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Profiles are readable by everyone" on public.profiles;
create policy "Profiles are readable by everyone"
  on public.profiles
  for select
  using (true);

drop policy if exists "Users insert their own profile" on public.profiles;
create policy "Users insert their own profile"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users update their own profile" on public.profiles;
create policy "Users update their own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Create a profile row when a user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, role, avatar_color)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), split_part(coalesce(new.email, 'user'), '@', 1)),
    coalesce(nullif(new.raw_user_meta_data ->> 'role', ''), 'Workflow Designer'),
    coalesce(nullif(new.raw_user_meta_data ->> 'avatar_color', ''), '#0284c7')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Simulations
-- ---------------------------------------------------------------------------
create table if not exists public.simulations (
  id text primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null default 'Untitled Flowchart',
  subtitle text,
  description text,
  category text,
  flowchart_type text not null default 'process',
  data jsonb not null default '{}'::jsonb,
  is_public boolean not null default false,
  share_slug text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists simulations_owner_id_idx on public.simulations (owner_id);
create unique index if not exists simulations_share_slug_public_idx
  on public.simulations (share_slug)
  where is_public = true and share_slug is not null;

alter table public.simulations enable row level security;

drop policy if exists "Owners and public links can read simulations" on public.simulations;
create policy "Owners and public links can read simulations"
  on public.simulations
  for select
  using (is_public = true or owner_id = auth.uid());

drop policy if exists "Users insert their own simulations" on public.simulations;
create policy "Users insert their own simulations"
  on public.simulations
  for insert
  to authenticated
  with check (owner_id = auth.uid());

drop policy if exists "Users update their own simulations" on public.simulations;
create policy "Users update their own simulations"
  on public.simulations
  for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "Users delete their own simulations" on public.simulations;
create policy "Users delete their own simulations"
  on public.simulations
  for delete
  to authenticated
  using (owner_id = auth.uid());

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists simulations_set_updated_at on public.simulations;
create trigger simulations_set_updated_at
  before update on public.simulations
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Table grants for the Data API roles
-- ---------------------------------------------------------------------------
grant select on public.profiles to anon, authenticated;
grant insert, update on public.profiles to authenticated;

grant select on public.simulations to anon, authenticated;
grant insert, update, delete on public.simulations to authenticated;
