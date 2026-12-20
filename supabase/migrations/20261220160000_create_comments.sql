-- Phase 7: project comments tied to authenticated builder profiles.
--
-- Public visitors can read discussions on submitted projects. Signed-in
-- builders can post comments as themselves and edit or delete only their own
-- comments. Body content is plain text, bounded in length, and sanitized of
-- control characters at the database boundary.

create table public.project_comments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null
    constraint project_comments_body_check check (
      char_length(body) between 1 and 1500
      and btrim(body, E' \t\n\r') <> ''
      and body !~ E'[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F\\x7F]'
    ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index project_comments_project_created_idx
  on public.project_comments (project_id, created_at desc, id desc);
create index project_comments_author_id_idx
  on public.project_comments (author_id);

comment on table public.project_comments is 'Community comments on submitted Stellar projects.';

create trigger project_comments_set_updated_at
  before update of body on public.project_comments
  for each row execute function private.set_updated_at();

-- Row level security ---------------------------------------------------------

alter table public.project_comments enable row level security;

create policy "Project comments are publicly readable"
  on public.project_comments
  for select
  to anon, authenticated
  using (true);

create policy "Signed-in users can post comments as themselves"
  on public.project_comments
  for insert
  to authenticated
  with check ((select auth.uid()) = author_id);

create policy "Authors can edit their own comments"
  on public.project_comments
  for update
  to authenticated
  using ((select auth.uid()) = author_id)
  with check ((select auth.uid()) = author_id);

create policy "Authors can delete their own comments"
  on public.project_comments
  for delete
  to authenticated
  using ((select auth.uid()) = author_id);

-- Privileges -----------------------------------------------------------------
-- Withhold id, project_id/author_id reassignment, created_at, and updated_at
-- from API updates so callers can only modify comment body text.

revoke all on table public.project_comments from anon, authenticated;
grant select on table public.project_comments to anon, authenticated;
grant insert (project_id, author_id, body) on table public.project_comments to authenticated;
grant update (body) on table public.project_comments to authenticated;
grant delete on table public.project_comments to authenticated;
