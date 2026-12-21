-- RPCs and invites.

create table public.workspace_invites (
  id bigint primary key generated always as identity,
  workspace_id bigint not null references public.workspaces (id) on delete cascade,
  email text not null,
  role public.member_role not null default 'editor',
  token_hash text not null,
  expires_at timestamptz not null default (now() + interval '7 days'),
  invited_by uuid default auth.uid() references auth.users (id) on delete set null,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  constraint workspace_invites_email_check check (
    char_length(email) <= 254
    and email = lower(trim(email))
    and email ~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'
  ),
  constraint workspace_invites_token_hash_len check (
    char_length(token_hash) between 32 and 200
  )
);

create index workspace_invites_workspace_id_idx on public.workspace_invites (workspace_id);
create index workspace_invites_invited_by_idx on public.workspace_invites (invited_by);
create unique index workspace_invites_pending_uidx
  on public.workspace_invites (workspace_id, email)
  where accepted_at is null;

alter table public.workspace_invites enable row level security;

create policy workspace_invites_select_owner
  on public.workspace_invites for select
  to authenticated
  using ((select private.can_manage(workspace_id)));

create policy workspace_invites_insert_owner
  on public.workspace_invites for insert
  to authenticated
  with check (
    (select private.can_manage(workspace_id))
    and invited_by = (select auth.uid())
  );

create policy workspace_invites_update_owner
  on public.workspace_invites for update
  to authenticated
  using ((select private.can_manage(workspace_id)))
  with check ((select private.can_manage(workspace_id)));

create policy workspace_invites_delete_owner
  on public.workspace_invites for delete
  to authenticated
  using ((select private.can_manage(workspace_id)));

revoke all on table public.workspace_invites from anon, authenticated;
grant select on table public.workspace_invites to authenticated;
grant insert (workspace_id, email, role, token_hash, expires_at)
  on table public.workspace_invites to authenticated;
grant update (role, expires_at)
  on table public.workspace_invites to authenticated;
grant delete on table public.workspace_invites to authenticated;
grant all on table public.workspace_invites to service_role;

create or replace function public.fork_collection(
  p_collection_id bigint,
  p_target_workspace_id bigint
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_source public.collections%rowtype;
  v_new_collection_id bigint;
  v_base_slug text;
  v_slug text;
  v_suffix integer := 1;
  v_cs record;
  v_target_symbol_id bigint;
  v_target_section_id bigint;
  v_target_tag_id bigint;
  v_tag record;
begin
  if v_user is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;

  select c.*
  into v_source
  from public.collections c
  where c.id = p_collection_id
    and c.deleted_at is null;

  if not found or not exists (
    select 1 from public.workspaces w
    where w.id = v_source.workspace_id and w.deleted_at is null
  ) then
    raise exception 'source collection not found' using errcode = 'P0002';
  end if;

  if v_source.visibility <> 'public'
    and not private.is_member(v_source.workspace_id)
  then
    raise exception 'source collection is not readable' using errcode = '42501';
  end if;

  if not private.can_edit(p_target_workspace_id) then
    raise exception 'no edit access to target workspace' using errcode = '42501';
  end if;

  v_base_slug := left(v_source.slug, 70);
  v_slug := v_base_slug;
  while exists (
    select 1
    from public.collections c
    where c.workspace_id = p_target_workspace_id
      and c.slug = v_slug
      and c.deleted_at is null
  ) loop
    v_suffix := v_suffix + 1;
    v_slug := left(v_base_slug, 80 - char_length(v_suffix::text) - 1)
      || '-' || v_suffix;
  end loop;

  insert into public.collections (
    workspace_id, created_by, name, slug, description, visibility, forked_from
  )
  values (
    p_target_workspace_id,
    v_user,
    v_source.name,
    v_slug,
    v_source.description,
    'private',
    v_source.id
  )
  returning id into v_new_collection_id;

  for v_cs in
    select
      cs.position,
      s.id,
      s.workspace_id,
      s.latex,
      s.name,
      s.aliases,
      s.section_id,
      s.kind,
      s.value,
      s.unit,
      s.notes_md,
      s.metadata
    from public.collection_symbols cs
    join public.symbols s
      on s.id = cs.symbol_id
     and s.workspace_id = cs.workspace_id
    where cs.collection_id = v_source.id
      and s.deleted_at is null
    order by cs.position, cs.added_at
  loop
    v_target_symbol_id := null;

    if v_cs.workspace_id = p_target_workspace_id then
      v_target_symbol_id := v_cs.id;
    else
      select s.id
      into v_target_symbol_id
      from public.symbols s
      where s.workspace_id = p_target_workspace_id
        and s.origin_symbol_id = v_cs.id
        and s.deleted_at is null
      limit 1;
    end if;

    if v_target_symbol_id is null then
      v_target_section_id := null;
      if v_cs.section_id is not null then
        select target_sec.id
        into v_target_section_id
        from public.sections target_sec
        join public.sections source_sec on source_sec.id = v_cs.section_id
        where target_sec.workspace_id = p_target_workspace_id
          and target_sec.slug = source_sec.slug
        limit 1;

        if v_target_section_id is null then
          select target_sec.id
          into v_target_section_id
          from public.sections target_sec
          join public.sections source_sec on source_sec.id = v_cs.section_id
          where target_sec.workspace_id = p_target_workspace_id
            and lower(target_sec.name) = lower(source_sec.name)
          limit 1;
        end if;

        if v_target_section_id is null then
          insert into public.sections (workspace_id, name, slug, color, position)
          select p_target_workspace_id, source_sec.name, source_sec.slug,
            source_sec.color, source_sec.position
          from public.sections source_sec
          where source_sec.id = v_cs.section_id
          returning id into v_target_section_id;
        end if;
      end if;

      insert into public.symbols (
        workspace_id, created_by, latex, name, aliases, section_id, kind,
        value, unit, notes_md, metadata, origin_symbol_id
      )
      values (
        p_target_workspace_id, v_user, v_cs.latex, v_cs.name, v_cs.aliases,
        v_target_section_id, v_cs.kind, v_cs.value, v_cs.unit, v_cs.notes_md,
        v_cs.metadata, v_cs.id
      )
      returning id into v_target_symbol_id;

      for v_tag in
        select t.slug, t.name, t.color
        from public.symbol_tags st
        join public.tags t on t.id = st.tag_id
        where st.symbol_id = v_cs.id
      loop
        v_target_tag_id := null;

        select target_tag.id
        into v_target_tag_id
        from public.tags target_tag
        where target_tag.workspace_id = p_target_workspace_id
          and target_tag.slug = v_tag.slug
        limit 1;

        if v_target_tag_id is null then
          select target_tag.id
          into v_target_tag_id
          from public.tags target_tag
          where target_tag.workspace_id = p_target_workspace_id
            and lower(target_tag.name) = lower(v_tag.name)
          limit 1;
        end if;

        if v_target_tag_id is null then
          insert into public.tags (workspace_id, name, slug, color)
          values (p_target_workspace_id, v_tag.name, v_tag.slug, v_tag.color)
          returning id into v_target_tag_id;
        end if;

        insert into public.symbol_tags (workspace_id, symbol_id, tag_id)
        values (p_target_workspace_id, v_target_symbol_id, v_target_tag_id)
        on conflict (symbol_id, tag_id) do nothing;
      end loop;
    end if;

    insert into public.collection_symbols (
      workspace_id, collection_id, symbol_id, position
    )
    values (
      p_target_workspace_id, v_new_collection_id, v_target_symbol_id, v_cs.position
    )
    on conflict (collection_id, symbol_id) do nothing;
  end loop;

  return v_new_collection_id;
end;
$$;

create or replace function public.delete_workspace(p_workspace_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_workspace public.workspaces%rowtype;
begin
  if (select auth.uid()) is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;

  select w.*
  into v_workspace
  from public.workspaces w
  where w.id = p_workspace_id
    and w.deleted_at is null;

  if not found then
    raise exception 'workspace not found or already deleted' using errcode = 'P0002';
  end if;

  if v_workspace.is_official then
    raise exception 'official workspace cannot be deleted' using errcode = '42501';
  end if;

  if v_workspace.is_personal then
    raise exception 'personal workspace cannot be deleted separately' using errcode = '22023';
  end if;

  if not exists (
    select 1
    from public.workspace_members m
    where m.workspace_id = p_workspace_id
      and m.user_id = (select auth.uid())
      and m.role = 'owner'
  ) then
    raise exception 'only an owner can delete a workspace' using errcode = '42501';
  end if;

  update public.workspaces
  set deleted_at = now()
  where id = p_workspace_id;
end;
$$;

revoke all on function public.fork_collection(bigint, bigint) from public;
revoke all on function public.delete_workspace(bigint) from public;

grant execute on function public.fork_collection(bigint, bigint) to authenticated, service_role;
grant execute on function public.delete_workspace(bigint) to authenticated, service_role;
