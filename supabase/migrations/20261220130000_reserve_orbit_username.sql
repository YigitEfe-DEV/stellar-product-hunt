-- Reserve "orbit", the planned product name, so no user can claim @orbit
-- before a rename. Existing rows are not revalidated; none can hold it yet
-- because no environment has run this schema with real sign-ups.
-- Keep in sync with RESERVED_USERNAMES in src/lib/profiles/validation.ts.
create or replace function private.is_reserved_username(name text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select name = any (array[
    'admin', 'administrator', 'api', 'app', 'auth', 'callback', 'dashboard',
    'discover', 'help', 'login', 'logout', 'me', 'moderator', 'new', 'null',
    'orbit', 'profile', 'projects', 'reset-password', 'root', 'settings',
    'signup', 'stellar', 'stellar-hunt', 'submit', 'support', 'system', 'u',
    'undefined'
  ]);
$$;
