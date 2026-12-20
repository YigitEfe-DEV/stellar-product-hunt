-- Phase 8: Stellar Ambassador verification workflow and admin role foundation.
--
-- Anyone can register as a member. Becoming a verified Stellar Ambassador is a
-- separate manual application reviewed exclusively by administrators. Neither
-- `profiles.role` nor `profiles.is_ambassador` is granted for API updates;
-- approving a pending application atomically grants the ambassador badge.

alter table public.profiles
  add column role text not null default 'member'
    constraint profiles_role_check check (role in ('member', 'admin')),
  add column is_ambassador boolean not null default false;

create index profiles_role_admin_idx
  on public.profiles (id)
  where role = 'admin';

create index profiles_ambassador_idx
  on public.profiles (id)
  where is_ambassador = true;

-- Harden internal private helpers before granting schema usage for RLS checks.
revoke execute on function private.unique_username(text) from public, anon, authenticated;
revoke execute on function private.handle_new_user() from public, anon, authenticated;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke execute on function private.is_admin() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;

create table public.ambassador_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending'
    constraint ambassador_applications_status_check check (status in ('pending', 'approved', 'rejected')),
  contribution_summary text not null
    constraint ambassador_applications_summary_check check (
      char_length(contribution_summary) <= 2000
      and char_length(btrim(contribution_summary, E' \t\n\r')) between 20 and 2000
      and contribution_summary !~ E'[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F\\x7F]'
    ),
  proof_url text not null
    constraint ambassador_applications_proof_url_check check (
      char_length(proof_url) between 8 and 300
      and proof_url ~ '^https?://[^\s/]+\.[^\s]+$'
      and proof_url !~ E'[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F\\x7F]'
    ),
  stellar_profile_url text
    constraint ambassador_applications_stellar_url_check check (
      stellar_profile_url is null
      or (
        char_length(stellar_profile_url) between 8 and 300
        and stellar_profile_url ~ '^https?://[^\s/]+\.[^\s]+$'
        and stellar_profile_url !~ E'[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F\\x7F]'
      )
    ),
  region text
    constraint ambassador_applications_region_check check (
      region is null
      or (
        char_length(region) <= 80
        and char_length(btrim(region, E' \t\n\r')) between 2 and 80
        and region !~ E'[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F\\x7F]'
      )
    ),
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  reviewer_notes text
    constraint ambassador_applications_notes_check check (
      reviewer_notes is null
      or (
        char_length(reviewer_notes) <= 1000
        and reviewer_notes !~ E'[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F\\x7F]'
      )
    ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint ambassador_applications_review_consistency check (
    (status = 'pending' and reviewed_by is null and reviewed_at is null)
    or (status in ('approved', 'rejected') and reviewed_at is not null)
  )
);

-- At most one pending application per builder at a time; builders may reapply
-- after a rejection.
create unique index ambassador_applications_one_pending_per_user_idx
  on public.ambassador_applications (user_id)
  where status = 'pending';

create index ambassador_applications_user_created_idx
  on public.ambassador_applications (user_id, created_at desc);

create index ambassador_applications_status_created_idx
  on public.ambassador_applications (status, created_at asc);

comment on table public.ambassador_applications is
  'Manual verification applications for the Stellar Ambassador badge.';

create or replace function private.prepare_ambassador_review()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status <> 'pending' then
    raise exception 'Application has already been reviewed';
  end if;

  if new.status not in ('approved', 'rejected') then
    raise exception 'Review decision must be approved or rejected';
  end if;

  if (select auth.uid()) is not null then
    new.reviewed_by := (select auth.uid());
  end if;

  if new.reviewed_by is null then
    raise exception 'Reviewer identity is required';
  end if;

  new.reviewed_at := now();
  new.updated_at := now();
  return new;
end;
$$;

revoke execute on function private.prepare_ambassador_review() from public, anon, authenticated;

create trigger ambassador_applications_prepare_review
  before update of status, reviewer_notes on public.ambassador_applications
  for each row execute function private.prepare_ambassador_review();

create or replace function private.sync_ambassador_badge()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'approved' and old.status = 'pending' then
    update public.profiles
      set is_ambassador = true
      where id = new.user_id;
  end if;
  return new;
end;
$$;

revoke execute on function private.sync_ambassador_badge() from public, anon, authenticated;

create trigger ambassador_applications_sync_badge
  after update of status on public.ambassador_applications
  for each row execute function private.sync_ambassador_badge();

-- Row level security ---------------------------------------------------------

alter table public.ambassador_applications enable row level security;

create policy "Applicants and admins can view ambassador applications"
  on public.ambassador_applications
  for select
  to authenticated
  using ((select auth.uid()) = user_id or (select private.is_admin()));

create policy "Non-ambassador builders can submit one pending application"
  on public.ambassador_applications
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and reviewer_notes is null
    and not exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and p.is_ambassador = true
    )
  );

create policy "Admins can review pending ambassador applications"
  on public.ambassador_applications
  for update
  to authenticated
  using ((select private.is_admin()) and status = 'pending')
  with check ((select private.is_admin()) and status in ('approved', 'rejected'));

-- Privileges -----------------------------------------------------------------
-- Applicants can insert only their own application fields; review columns are
-- writable only through the admin-restricted update policy + review triggers.

revoke all on table public.ambassador_applications from anon, authenticated;
grant select on table public.ambassador_applications to authenticated;
grant insert (user_id, contribution_summary, proof_url, stellar_profile_url, region)
  on table public.ambassador_applications to authenticated;
grant update (status, reviewer_notes)
  on table public.ambassador_applications to authenticated;
