-- Phase 4: team-submitted project listings and project media storage.
--
-- Anyone can read published projects and their media; signed-in builders can
-- create projects owned by their profile, and update or delete only their own
-- projects. System fields (id, owner_id on update, is_featured, created_at,
-- updated_at) are withheld from API write privileges.

-- Slugs that would collide with routes under /projects or the app root.
-- Keep in sync with reservedSlugs in src/lib/projects/slug.ts.
create or replace function private.is_reserved_project_slug(candidate text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select candidate = any (array[
    'api', 'auth', 'discover', 'edit', 'login', 'new', 'search', 'settings',
    'signup', 'submit'
  ]);
$$;

create or replace function private.is_valid_project_tags(tags text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select tags is not null
    and cardinality(tags) <= 8
    and not exists (
      select 1
      from unnest(tags) as t(tag)
      where tag is null or char_length(trim(tag)) = 0 or char_length(tag) > 24
    );
$$;

create or replace function private.is_valid_project_team(team jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select team is not null
    and jsonb_typeof(team) = 'array'
    and jsonb_array_length(team) between 1 and 8
    and not exists (
      select 1
      from jsonb_array_elements(team) as elem(member)
      where jsonb_typeof(member) <> 'object'
        or exists (
          select 1
          from jsonb_object_keys(member) as k(key)
          where key not in ('name', 'role', 'username', 'url')
        )
        or coalesce(jsonb_typeof(member -> 'name'), '') <> 'string'
        or char_length(trim(member ->> 'name')) not between 1 and 80
        or (
          member ? 'role'
          and (jsonb_typeof(member -> 'role') <> 'string' or char_length(member ->> 'role') > 80)
        )
        or (
          member ? 'username'
          and (
            jsonb_typeof(member -> 'username') <> 'string'
            or (member ->> 'username') !~ '^[a-z0-9][a-z0-9_-]{1,28}[a-z0-9]$'
          )
        )
        or (
          member ? 'url'
          and (
            jsonb_typeof(member -> 'url') <> 'string'
            or (member ->> 'url') !~ '^https?://[^\s/]+\.[^\s]+$'
            or char_length(member ->> 'url') > 200
          )
        )
    );
$$;

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  slug text not null,
  name text not null,
  short_description text not null,
  description text,
  category text not null,
  status text not null,
  tags text[] not null default '{}',
  stellar_technologies text[] not null default '{}',
  website_url text,
  github_url text,
  demo_url text,
  team jsonb not null,
  logo_url text,
  logo_alt text,
  cover_url text,
  cover_alt text,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- 3 to 60 characters: lowercase letters, digits and hyphens,
  -- starting and ending with a letter or digit.
  constraint projects_slug_format
    check (slug ~ '^[a-z0-9](?:[a-z0-9-]{1,58}[a-z0-9])$'),
  constraint projects_slug_not_reserved
    check (not private.is_reserved_project_slug(slug)),
  constraint projects_name_length
    check (char_length(trim(name)) between 1 and 80),
  constraint projects_short_description_length
    check (char_length(trim(short_description)) between 1 and 120),
  constraint projects_description_length
    check (description is null or char_length(description) <= 5000),
  constraint projects_category_valid
    check (
      category in (
        'defi', 'payments', 'wallets', 'developer-tools', 'infrastructure',
        'anchors-ramps', 'real-world-assets', 'gaming-nfts',
        'social-community', 'analytics', 'education'
      )
    ),
  constraint projects_status_valid
    check (status in ('building', 'in-development', 'live')),
  constraint projects_tags_valid
    check (private.is_valid_project_tags(tags)),
  constraint projects_technologies_valid
    check (
      stellar_technologies <@ array[
        'soroban', 'stellar-asset-contract', 'sdex', 'liquidity-pools',
        'path-payments', 'stellar-assets', 'anchors-sep-24', 'sep-10-auth',
        'sep-31', 'passkeys', 'stellar-rpc', 'horizon', 'wallets-kit'
      ]::text[]
    ),
  constraint projects_website_url_format
    check (
      website_url is null
      or (website_url ~ '^https?://[^\s/]+\.[^\s]+$' and char_length(website_url) <= 200)
    ),
  constraint projects_github_url_format
    check (
      github_url is null
      or (
        github_url ~* '^https://github\.com/[^/\s]+/[^/\s]+(?:/[^\s]*)?$'
        and char_length(github_url) <= 200
      )
    ),
  constraint projects_demo_url_format
    check (
      demo_url is null
      or (demo_url ~ '^https?://[^\s/]+\.[^\s]+$' and char_length(demo_url) <= 200)
    ),
  constraint projects_at_least_one_link
    check (website_url is not null or github_url is not null or demo_url is not null),
  constraint projects_team_valid
    check (private.is_valid_project_team(team)),
  constraint projects_logo_url_format
    check (logo_url is null or (logo_url ~ '^https://' and char_length(logo_url) <= 500)),
  constraint projects_logo_alt_length
    check (logo_alt is null or char_length(logo_alt) <= 160),
  constraint projects_cover_url_format
    check (cover_url is null or (cover_url ~ '^https://' and char_length(cover_url) <= 500)),
  constraint projects_cover_alt_length
    check (cover_alt is null or char_length(cover_alt) <= 160)
);

-- Slugs are stored lowercase (format check), so a plain unique index enforces
-- uniqueness across the directory.
create unique index projects_slug_key on public.projects (slug);
create index projects_owner_id_idx on public.projects (owner_id);
create index projects_category_created_idx on public.projects (category, created_at desc);
create index projects_created_at_idx on public.projects (created_at desc);
create index projects_featured_idx on public.projects (created_at desc) where is_featured;

comment on table public.projects is 'Team-submitted Stellar ecosystem project listings.';

create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function private.set_updated_at();

-- CHECK constraints run as the inserting/updating user, so authenticated needs
-- execute on the pure validation helpers in schema private.
revoke execute on function
  private.is_reserved_project_slug(text),
  private.is_valid_project_tags(text[]),
  private.is_valid_project_team(jsonb)
  from public, anon, authenticated;
grant execute on function
  private.is_reserved_project_slug(text),
  private.is_valid_project_tags(text[]),
  private.is_valid_project_team(jsonb)
  to authenticated;

-- Row level security ---------------------------------------------------------

alter table public.projects enable row level security;

create policy "Projects are publicly readable"
  on public.projects
  for select
  to anon, authenticated
  using (true);

create policy "Signed-in builders can create their own projects"
  on public.projects
  for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "Owners can update their own projects"
  on public.projects
  for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Owners can delete their own projects"
  on public.projects
  for delete
  to authenticated
  using ((select auth.uid()) = owner_id);

-- Privileges -----------------------------------------------------------------
-- Narrow table privileges: read for everyone; insert/update only on editable
-- columns (is_featured, id, created_at, updated_at, and owner_id on update
-- cannot be modified by API roles); delete for owners under RLS.

revoke all on table public.projects from anon, authenticated;
grant select on table public.projects to anon, authenticated;
grant insert (
  owner_id,
  slug,
  name,
  short_description,
  description,
  category,
  status,
  tags,
  stellar_technologies,
  website_url,
  github_url,
  demo_url,
  team,
  logo_url,
  logo_alt,
  cover_url,
  cover_alt
) on table public.projects to authenticated;
grant update (
  slug,
  name,
  short_description,
  description,
  category,
  status,
  tags,
  stellar_technologies,
  website_url,
  github_url,
  demo_url,
  team,
  logo_url,
  logo_alt,
  cover_url,
  cover_alt
) on table public.projects to authenticated;
grant delete on table public.projects to authenticated;

-- Storage bucket and object policies -----------------------------------------
-- Public bucket for project logos and cover images. Objects live under
-- "<owner_uid>/<kind>-<uuid>.<ext>" so RLS restricts writes and deletes to the
-- signed-in user's own prefix.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'project-media',
  'project-media',
  true,
  4194304,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Project media is publicly readable"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'project-media');

create policy "Signed-in builders can upload project media to their folder"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'project-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Signed-in builders can update their own project media"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'project-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'project-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Signed-in builders can delete their own project media"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'project-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
