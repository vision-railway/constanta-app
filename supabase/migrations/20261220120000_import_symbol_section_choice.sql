-- Allow choosing a section when importing a public symbol.

drop function public.import_public_symbol(bigint, bigint[]);
drop function private.copy_symbol_to_workspace(bigint, bigint, uuid);

create or replace function private.copy_symbol_to_workspace(
  p_source_symbol_id bigint,
  p_target_workspace_id bigint,
  p_user_id uuid,
  p_section_id bigint default null,
  p_override_section boolean default false
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_source public.symbols%rowtype;
  v_target_symbol_id bigint;
  v_target_section_id bigint;
  v_source_section public.sections%rowtype;
  v_tag record;
  v_target_tag_id bigint;
begin
  select s.*
  into v_source
  from public.symbols s
  where s.id = p_source_symbol_id
    and s.deleted_at is null;

  if not found then
    raise exception 'source symbol not found' using errcode = 'P0002';
  end if;

  if v_source.workspace_id = p_target_workspace_id then
    return v_source.id;
  end if;

  select s.id
  into v_target_symbol_id
  from public.symbols s
  where s.workspace_id = p_target_workspace_id
    and s.origin_symbol_id = v_source.id
    and s.deleted_at is null
  limit 1;

  if found then
    return v_target_symbol_id;
  end if;

  v_target_section_id := null;
  if p_override_section then
    if p_section_id is not null then
      select target_sec.id
      into v_target_section_id
      from public.sections target_sec
      where target_sec.id = p_section_id
        and target_sec.workspace_id = p_target_workspace_id;

      if v_target_section_id is null then
        raise exception 'invalid section' using errcode = '22023';
      end if;
    end if;
  elsif v_source.section_id is not null then
    select source_sec.*
    into v_source_section
    from public.sections source_sec
    where source_sec.id = v_source.section_id;

    if found then
      select target_sec.id
      into v_target_section_id
      from public.sections target_sec
      where target_sec.workspace_id = p_target_workspace_id
        and target_sec.slug = v_source_section.slug
      limit 1;

      if v_target_section_id is null then
        select target_sec.id
        into v_target_section_id
        from public.sections target_sec
        where target_sec.workspace_id = p_target_workspace_id
          and lower(target_sec.name) = lower(v_source_section.name)
        limit 1;
      end if;

      if v_target_section_id is null then
        insert into public.sections (workspace_id, name, slug, color, position)
        values (
          p_target_workspace_id,
          v_source_section.name,
          v_source_section.slug,
          v_source_section.color,
          v_source_section.position
        )
        returning id into v_target_section_id;
      end if;
    end if;
  end if;

  insert into public.symbols (
    workspace_id, created_by, latex, name, aliases, section_id, kind,
    value, unit, notes_md, metadata, origin_symbol_id
  )
  values (
    p_target_workspace_id, p_user_id, v_source.latex, v_source.name,
    v_source.aliases, v_target_section_id, v_source.kind, v_source.value,
    v_source.unit, v_source.notes_md, v_source.metadata, v_source.id
  )
  returning id into v_target_symbol_id;

  for v_tag in
    select t.slug, t.name, t.color
    from public.symbol_tags st
    join public.tags t on t.id = st.tag_id
    where st.symbol_id = v_source.id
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

  return v_target_symbol_id;
end;
$$;

create or replace function public.import_public_symbol(
  p_symbol_id bigint,
  p_collection_ids bigint[] default '{}',
  p_section_id bigint default null,
  p_override_section boolean default false
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_target_workspace_id bigint;
  v_target_symbol_id bigint;
begin
  if v_user is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;

  if not private.symbol_is_public(p_symbol_id) then
    raise exception 'symbol is not public' using errcode = '42501';
  end if;

  v_target_workspace_id := private.personal_workspace_id(v_user);

  if v_target_workspace_id is null
    or not private.can_edit(v_target_workspace_id)
  then
    raise exception 'personal workspace not found' using errcode = '42501';
  end if;

  v_target_symbol_id := private.copy_symbol_to_workspace(
    p_symbol_id,
    v_target_workspace_id,
    v_user,
    p_section_id,
    p_override_section
  );

  perform private.sync_symbol_collections(v_target_symbol_id, p_collection_ids);

  return v_target_symbol_id;
end;
$$;

revoke all on function private.copy_symbol_to_workspace(
  bigint, bigint, uuid, bigint, boolean
) from public;
revoke all on function public.import_public_symbol(
  bigint, bigint[], bigint, boolean
) from public;

grant execute on function private.copy_symbol_to_workspace(
  bigint, bigint, uuid, bigint, boolean
) to service_role;
grant execute on function public.import_public_symbol(
  bigint, bigint[], bigint, boolean
) to authenticated, service_role;
