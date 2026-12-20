-- Phase 9: Administrator moderation policies and privileged moderation RPCs.
--
-- Keeps privileged columns (`projects.is_featured`, `profiles.is_ambassador`,
-- `profiles.role`) withheld from direct API table UPDATE grants. Administrators
-- moderate listings, comments, storage media, and ambassador status exclusively
-- through `private.is_admin()` RLS policies and admin-guarded RPCs.

create index if not exists project_comments_created_idx
  on public.project_comments (created_at desc, id desc);

create index if not exists profiles_created_at_idx
  on public.profiles (created_at desc);

-- Admin RLS policies ---------------------------------------------------------

create policy "Admins can delete any project"
  on public.projects
  for delete
  to authenticated
  using ((select private.is_admin()));

create policy "Admins can delete project media"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'project-media'
    and (select private.is_admin())
  );

create policy "Admins can delete any comment"
  on public.project_comments
  for delete
  to authenticated
  using ((select private.is_admin()));

-- Admin-only RPCs for withheld privileged columns ----------------------------

create or replace function public.admin_set_project_featured(
  target_project_id uuid,
  featured boolean
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  updated_count integer;
begin
  if not private.is_admin() then
    raise exception 'Administrator privileges required'
      using errcode = '42501';
  end if;

  update public.projects
    set is_featured = featured
    where id = target_project_id;

  get diagnostics updated_count = row_count;
  return updated_count > 0;
end;
$$;

revoke execute on function public.admin_set_project_featured(uuid, boolean) from public, anon;
grant execute on function public.admin_set_project_featured(uuid, boolean) to authenticated;

create or replace function public.admin_set_ambassador_status(
  target_user_id uuid,
  ambassador boolean
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  updated_count integer;
begin
  if not private.is_admin() then
    raise exception 'Administrator privileges required'
      using errcode = '42501';
  end if;

  update public.profiles
    set is_ambassador = ambassador
    where id = target_user_id;

  get diagnostics updated_count = row_count;
  return updated_count > 0;
end;
$$;

revoke execute on function public.admin_set_ambassador_status(uuid, boolean) from public, anon;
grant execute on function public.admin_set_ambassador_status(uuid, boolean) to authenticated;
