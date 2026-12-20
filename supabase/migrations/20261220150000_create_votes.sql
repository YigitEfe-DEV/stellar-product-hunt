-- Phase 6: authenticated project voting and trending velocity inputs.
--
-- Each signed-in builder may cast at most one upvote per project, enforced by
-- the composite primary key (project_id, user_id). Live counts are maintained
-- on public.projects.vote_count by an internal trigger so API roles cannot
-- forge counts directly. Individual vote rows are readable only by the voter;
-- public trending velocity is exposed through an aggregate-only RPC.

alter table public.projects
  add column vote_count integer not null default 0
  constraint projects_vote_count_non_negative check (vote_count >= 0);

create index projects_vote_count_idx
  on public.projects (vote_count desc, created_at desc);

-- Scope projects_set_updated_at to editable/curated columns so vote_count
-- maintenance does not rewrite updated_at on every upvote.
drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at
  before update of
    slug, name, short_description, description, category, status, tags,
    stellar_technologies, website_url, github_url, demo_url, team,
    logo_url, logo_alt, cover_url, cover_alt, is_featured
  on public.projects
  for each row execute function private.set_updated_at();

create table public.project_votes (
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

-- Lookup a signed-in user's voted projects, and compute recent vote velocity.
create index project_votes_user_id_idx on public.project_votes (user_id);
create index project_votes_created_at_idx on public.project_votes (created_at desc, project_id);

comment on table public.project_votes is 'One upvote per user per submitted project.';

create or replace function private.sync_project_vote_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.projects
      set vote_count = vote_count + 1
      where id = new.project_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.projects
      set vote_count = greatest(vote_count - 1, 0)
      where id = old.project_id;
    return old;
  end if;
  return null;
end;
$$;

revoke execute on function private.sync_project_vote_count()
  from public, anon, authenticated;

create trigger project_votes_sync_count
  after insert or delete on public.project_votes
  for each row execute function private.sync_project_vote_count();

-- Public aggregate of recent upvotes per project for trending ranking.
-- Exposes counts only, never individual voter identities.
create or replace function public.get_recent_vote_counts(window_days integer default 7)
returns table (project_id uuid, recent_votes bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select pv.project_id, count(*)::bigint as recent_votes
  from public.project_votes pv
  where pv.created_at >= now() - make_interval(days => greatest(1, least(coalesce(window_days, 7), 90)))
  group by pv.project_id;
$$;

revoke execute on function public.get_recent_vote_counts(integer) from public;
grant execute on function public.get_recent_vote_counts(integer) to anon, authenticated;

-- Row level security ---------------------------------------------------------

alter table public.project_votes enable row level security;

create policy "Users can view their own project votes"
  on public.project_votes
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Signed-in users can upvote projects as themselves"
  on public.project_votes
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can remove their own upvotes"
  on public.project_votes
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Privileges -----------------------------------------------------------------
-- Votes are immutable records (insert or delete only, no update).

revoke all on table public.project_votes from anon, authenticated;
grant select on table public.project_votes to authenticated;
grant insert (project_id, user_id) on table public.project_votes to authenticated;
grant delete on table public.project_votes to authenticated;
