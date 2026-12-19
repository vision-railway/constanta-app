-- Workspaces as user organizations, username invites, and official content ownership.

-- Official workspace owners can edit content, but cannot manage the workspace itself.
create or replace function private.can_edit(p_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspaces w
    where w.id = p_workspace_id
      and w.deleted_at is null
      and private.is_member(p_workspace_id, 'editor')
  );
$$;

create or replace function private.can_publish(p_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspaces w
    join public.workspace_members m on m.workspace_id = w.id
    where w.id = p_workspace_id
      and w.deleted_at is null
      and m.user_id = (select auth.uid())
      and (
        m.role = 'owner'
        or (m.role = 'editor' and w.editors_can_publish)
      )
  );
$$;

create or replace function private.can_invite(p_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspaces w
    where w.id = p_workspace_id
      and w.deleted_at is null
      and not w.is_personal
      and not w.is_official
      and private.can_manage(p_workspace_id)
  );
$$;

-- Pending username invitations. Accepted invites are removed.
drop table public.workspace_invites;

create table public.workspace_invites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  invitee_id uuid not null references public.profiles (id) on delete cascade,
  role public.member_role not null default 'editor',
  invited_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint workspace_invites_not_self check (
    invited_by is null or invitee_id <> invited_by
  )
);

create unique index workspace_invites_workspace_invitee_uidx
  on public.workspace_invites (workspace_id, invitee_id);
create index workspace_invites_invitee_id_idx
  on public.workspace_invites (invitee_id);
create index workspace_invites_invited_by_idx
  on public.workspace_invites (invited_by);

alter table public.workspace_invites enable row level security;

create policy workspace_invites_select_owner
  on public.workspace_invites for select
  to authenticated
  using ((select private.can_invite(workspace_id)));

create policy workspace_invites_select_invitee
  on public.workspace_invites for select
  to authenticated
  using ((select auth.uid()) = invitee_id);

create policy workspace_invites_insert_owner
  on public.workspace_invites for insert
  to authenticated
  with check (
    (select private.can_invite(workspace_id))
    and invited_by = (select auth.uid())
    and invitee_id <> (select auth.uid())
    and not exists (
      select 1
      from public.workspace_members m
      where m.workspace_id = workspace_invites.workspace_id
        and m.user_id = workspace_invites.invitee_id
    )
  );

create policy workspace_invites_delete_owner
  on public.workspace_invites for delete
  to authenticated
  using ((select private.can_invite(workspace_id)));

create policy workspace_invites_delete_invitee
  on public.workspace_invites for delete
  to authenticated
  using ((select auth.uid()) = invitee_id);

revoke all on table public.workspace_invites from anon, authenticated;
grant select on table public.workspace_invites to authenticated;
grant insert (workspace_id, invitee_id, role)
  on table public.workspace_invites to authenticated;
grant delete on table public.workspace_invites to authenticated;
grant all on table public.workspace_invites to service_role;

-- Invitees can read the workspace they were invited to.
create policy workspaces_select_invited
  on public.workspaces for select
  to authenticated
  using (
    exists (
      select 1
      from public.workspace_invites i
      where i.workspace_id = workspaces.id
        and i.invitee_id = (select auth.uid())
    )
  );

-- Members can leave ordinary workspaces on their own.
create policy workspace_members_delete_self
  on public.workspace_members for delete
  to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.workspaces w
      where w.id = workspace_id
        and not w.is_personal
        and not w.is_official
        and w.deleted_at is null
    )
  );

create or replace function public.accept_workspace_invite(p_invite_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_invite public.workspace_invites%rowtype;
  v_slug text;
begin
  if v_user is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;

  select i.*
  into v_invite
  from public.workspace_invites i
  join public.workspaces w on w.id = i.workspace_id
  where i.id = p_invite_id
    and i.invitee_id = v_user
    and w.deleted_at is null
    and not w.is_personal
    and not w.is_official
  for update of i;

  if not found then
    raise exception 'invite not found' using errcode = 'P0002';
  end if;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (v_invite.workspace_id, v_user, v_invite.role)
  on conflict (workspace_id, user_id) do nothing;

  delete from public.workspace_invites
  where id = v_invite.id
    and invitee_id = v_user;

  select w.slug
  into v_slug
  from public.workspaces w
  where w.id = v_invite.workspace_id;

  return v_slug;
end;
$$;

revoke all on function public.accept_workspace_invite(uuid) from public;
grant execute on function public.accept_workspace_invite(uuid)
  to authenticated, service_role;

revoke all on function private.can_edit(uuid) from public;
revoke all on function private.can_publish(uuid) from public;
revoke all on function private.can_invite(uuid) from public;
grant execute on function private.can_edit(uuid) to authenticated, service_role;
grant execute on function private.can_publish(uuid) to authenticated, service_role;
grant execute on function private.can_invite(uuid) to authenticated, service_role;

-- Retire the old local starter workspace if it is still present.
update public.workspaces
set deleted_at = now()
where id = 'f0000000-0000-0000-0000-000000000001'
  and slug = 'lab'
  and not is_personal
  and not is_official
  and deleted_at is null;
