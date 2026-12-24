-- OAuth sign-ups (Google, GitHub) store the display name under different keys
-- than email sign-ups. Read all common keys so new profiles get a good name.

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
    coalesce(
      nullif(new.raw_user_meta_data ->> 'name', ''),
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'user_name', ''),
      split_part(coalesce(new.email, 'user'), '@', 1)
    ),
    coalesce(nullif(new.raw_user_meta_data ->> 'role', ''), 'Workflow Designer'),
    coalesce(nullif(new.raw_user_meta_data ->> 'avatar_color', ''), '#0284c7')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
