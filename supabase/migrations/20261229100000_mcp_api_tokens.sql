create table if not exists public.mcp_api_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references public.profiles (id) on delete cascade,
  name text not null,
  token_hash text not null unique,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);

create index if not exists mcp_api_tokens_user_id_idx
  on public.mcp_api_tokens (user_id);

alter table public.mcp_api_tokens enable row level security;

revoke all on public.mcp_api_tokens from anon, authenticated;
grant all on public.mcp_api_tokens to service_role;
