-- Phase 3: user profiles.
--
-- One profile per auth user, created by a trigger on sign-up. Anyone can
-- read profiles; a signed-in user can update only their own row, and only
-- the editable columns. Inserts and deletes are not exposed to API roles:
-- rows come from the trigger and are removed with the auth user.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- Usernames that would collide with routes or read as official accounts.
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
    'profile', 'projects', 'reset-password', 'root', 'settings', 'signup',
    'stellar', 'stellar-hunt', 'submit', 'support', 'system', 'u', 'undefined'
  ]);
$$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  display_name text,
  avatar_url text,
  bio text,
  website_url text,
  github_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- 3 to 30 characters: lowercase letters, digits, "-" and "_",
  -- starting and ending with a letter or digit.
  constraint profiles_username_format
    check (username ~ '^[a-z0-9][a-z0-9_-]{1,28}[a-z0-9]$'),
  constraint profiles_username_not_reserved
    check (not private.is_reserved_username(username)),
  constraint profiles_display_name_length
    check (display_name is null or char_length(display_name) between 1 and 60),
  constraint profiles_bio_length
    check (bio is null or char_length(bio) <= 280),
  constraint profiles_avatar_url_format
    check (avatar_url is null or (avatar_url ~ '^https://' and char_length(avatar_url) <= 500)),
  constraint profiles_website_url_format
    check (website_url is null or (website_url ~ '^https?://[^\s/]+\.[^\s]+$' and char_length(website_url) <= 200)),
  constraint profiles_github_url_format
    check (github_url is null or github_url ~ '^https://github\.com/[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$')
);

-- Usernames are stored lowercase (format check), so a plain unique index
-- also makes them unique regardless of case.
create unique index profiles_username_key on public.profiles (username);

comment on table public.profiles is 'Public builder profile, one per auth user.';

-- Keep updated_at current on every update.
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

-- Turn any text into a valid, unused username: "Ada Lovelace" -> "ada-lovelace",
-- with a numeric suffix when taken or reserved.
create or replace function private.unique_username(base text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  candidate text;
  attempt int := 0;
begin
  candidate := lower(coalesce(base, ''));
  candidate := regexp_replace(candidate, '[^a-z0-9_-]+', '-', 'g');
  candidate := regexp_replace(candidate, '^[-_]+|[-_]+$', '', 'g');
  candidate := left(candidate, 23);
  candidate := regexp_replace(candidate, '[-_]+$', '', 'g');
  if char_length(candidate) < 3 then
    candidate := 'builder';
  end if;

  loop
    declare
      attempt_name text := case
        when attempt = 0 then candidate
        else candidate || '-' || (floor(random() * 9000) + 1000)::int
      end;
    begin
      if not private.is_reserved_username(attempt_name)
        and not exists (select 1 from public.profiles p where p.username = attempt_name)
      then
        return attempt_name;
      end if;
    end;
    attempt := attempt + 1;
    if attempt > 20 then
      return candidate || '-' || substr(md5(random()::text), 1, 6);
    end if;
  end loop;
end;
$$;

-- Build a profile row from auth.users metadata. GitHub sign-ups provide
-- user_name, full name and avatar; email sign-ups provide only the email.
create or replace function private.create_profile_for_user(
  user_id uuid,
  email text,
  metadata jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  github_login text := nullif(metadata ->> 'user_name', '');
  full_name text := nullif(trim(coalesce(metadata ->> 'full_name', metadata ->> 'name', '')), '');
  avatar text := nullif(metadata ->> 'avatar_url', '');
begin
  insert into public.profiles (id, username, display_name, avatar_url, github_url)
  values (
    user_id,
    private.unique_username(coalesce(github_login, split_part(email, '@', 1))),
    left(full_name, 60),
    case when avatar ~ '^https://' and char_length(avatar) <= 500 then avatar end,
    case
      when github_login ~ '^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$'
      then 'https://github.com/' || github_login
    end
  )
  on conflict (id) do nothing;
end;
$$;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.create_profile_for_user(new.id, new.email, new.raw_user_meta_data);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Profiles for users who signed up before this migration.
select private.create_profile_for_user(u.id, u.email, u.raw_user_meta_data)
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);

-- Helper functions are internal: no API role may call them, except the
-- pure reserved-name check, which the username check constraint evaluates
-- as the updating user. The private schema is not exposed by the Data API.
revoke execute on all functions in schema private from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.is_reserved_username(text) to authenticated;

-- Row level security ---------------------------------------------------------

alter table public.profiles enable row level security;

create policy "Profiles are publicly readable"
  on public.profiles
  for select
  to anon, authenticated
  using (true);

create policy "Users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Privileges -------------------------------------------------------------------
-- Supabase grants all table privileges to API roles by default. Narrow them:
-- read for everyone, update of the editable columns only for signed-in
-- users. id, avatar_url, created_at and updated_at cannot be written
-- through the API even on one's own row.

revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to anon, authenticated;
grant update (username, display_name, bio, website_url, github_url)
  on table public.profiles to authenticated;
