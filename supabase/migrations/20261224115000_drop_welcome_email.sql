-- Remove the welcome email trigger. New accounts do not send any email.

drop trigger if exists on_auth_user_created_welcome_email on auth.users;
drop function if exists public.send_welcome_email();
