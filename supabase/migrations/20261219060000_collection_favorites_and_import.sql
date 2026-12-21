-- Collection favorites and importing public collections/symbols.

drop table public.symbol_favorites;

create or replace function private.can_favorite_collection(p_collection_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.collections c
    where c.id = p_collection_id
      and private.collection_is_public(c.id)
      and not private.is_member(c.workspace_id)
  );
$$;

delete from public.collection_stars cs
using public.collections c
where c.id = cs.collection_id
  and not private.can_favorite_collection(c.id);

drop policy collection_stars_insert_own on public.collection_stars;

create policy collection_stars_insert_own
  on public.collection_stars for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and (select private.can_favorite_collection(collection_id))
  );

create or replace function private.personal_workspace_id(p_user_id uuid)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select w.id
  from public.workspaces w
  join public.workspace_members m
    on m.workspace_id = w.id
   and m.user_id = p_user_id
  where w.is_personal
    and w.deleted_at is null
  limit 1;
$$;

create or replace function private.copy_symbol_to_workspace(
  p_source_symbol_id bigint,
  p_target_workspace_id bigint,
  p_user_id uuid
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
  if v_source.section_id is not null then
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

create or replace function private.sync_symbol_collections(
  p_symbol_id bigint,
  p_collection_ids bigint[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_workspace_id bigint;
  v_ids bigint[];
  v_valid_count integer;
begin
  select s.workspace_id
  into v_workspace_id
  from public.symbols s
  where s.id = p_symbol_id
    and s.deleted_at is null;

  if not found then
    raise exception 'symbol not found' using errcode = 'P0002';
  end if;

  if not private.can_edit(v_workspace_id) then
    raise exception 'no edit access to symbol workspace' using errcode = '42501';
  end if;

  if p_collection_ids is not null and exists (
    select 1
    from unnest(p_collection_ids) as selected(id)
    where selected.id is null
  ) then
    raise exception 'invalid collection' using errcode = '22023';
  end if;

  v_ids := coalesce(
    (
      select array_agg(distinct selected.id)
      from unnest(p_collection_ids) as selected(id)
    ),
    '{}'::bigint[]
  );

  select count(*)
  into v_valid_count
  from public.collections c
  where c.id = any(v_ids)
    and c.workspace_id = v_workspace_id
    and c.deleted_at is null
    and private.can_write_collection(c.id);

  if v_valid_count <> coalesce(array_length(v_ids, 1), 0) then
    raise exception 'invalid collection' using errcode = '42501';
  end if;

  delete from public.collection_symbols cs
  where cs.symbol_id = p_symbol_id
    and cs.workspace_id = v_workspace_id
    and not (cs.collection_id = any(v_ids));

  insert into public.collection_symbols (
    workspace_id, collection_id, symbol_id, position
  )
  select
    v_workspace_id,
    c.id,
    p_symbol_id,
    coalesce(
      (
        select max(cs.position) + 1
        from public.collection_symbols cs
        where cs.collection_id = c.id
      ),
      0
    )
  from unnest(v_ids) as selected(id)
  join public.collections c on c.id = selected.id
  where not exists (
    select 1
    from public.collection_symbols cs
    where cs.collection_id = c.id
      and cs.symbol_id = p_symbol_id
  );
end;
$$;

create or replace function public.import_public_symbol(
  p_symbol_id bigint,
  p_collection_ids bigint[] default '{}'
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
    v_user
  );

  perform private.sync_symbol_collections(v_target_symbol_id, p_collection_ids);

  return v_target_symbol_id;
end;
$$;

create or replace function public.set_symbol_collections(
  p_symbol_id bigint,
  p_collection_ids bigint[] default '{}'
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;

  perform private.sync_symbol_collections(p_symbol_id, p_collection_ids);
end;
$$;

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
    select cs.position, cs.symbol_id
    from public.collection_symbols cs
    join public.symbols s
      on s.id = cs.symbol_id
     and s.workspace_id = cs.workspace_id
    where cs.collection_id = v_source.id
      and s.deleted_at is null
    order by cs.position, cs.added_at
  loop
    v_target_symbol_id := private.copy_symbol_to_workspace(
      v_cs.symbol_id,
      p_target_workspace_id,
      v_user
    );

    insert into public.collection_symbols (
      workspace_id, collection_id, symbol_id, position
    )
    values (
      p_target_workspace_id,
      v_new_collection_id,
      v_target_symbol_id,
      v_cs.position
    )
    on conflict (collection_id, symbol_id) do nothing;
  end loop;

  return v_new_collection_id;
end;
$$;

revoke all on function private.can_favorite_collection(bigint) from public;
revoke all on function private.personal_workspace_id(uuid) from public;
revoke all on function private.copy_symbol_to_workspace(bigint, bigint, uuid) from public;
revoke all on function private.sync_symbol_collections(bigint, bigint[]) from public;
revoke all on function public.import_public_symbol(bigint, bigint[]) from public;
revoke all on function public.set_symbol_collections(bigint, bigint[]) from public;

grant execute on function private.can_favorite_collection(bigint)
  to authenticated, service_role;
grant execute on function private.personal_workspace_id(uuid)
  to service_role;
grant execute on function private.copy_symbol_to_workspace(bigint, bigint, uuid)
  to service_role;
grant execute on function private.sync_symbol_collections(bigint, bigint[])
  to service_role;
grant execute on function public.import_public_symbol(bigint, bigint[])
  to authenticated, service_role;
grant execute on function public.set_symbol_collections(bigint, bigint[])
  to authenticated, service_role;
