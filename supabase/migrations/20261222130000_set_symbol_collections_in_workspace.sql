create or replace function app.set_symbol_collections_in_workspace(
  p_symbol_id bigint,
  p_target_workspace_id bigint,
  p_collection_ids bigint[] default '{}'::bigint[],
  p_section_id bigint default null,
  p_override_section boolean default false
) returns bigint
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_source_workspace_id bigint;
  v_target_symbol_id bigint;
  v_ids bigint[];
  v_valid_count integer;
begin
  if v_user is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;

  select s.workspace_id
  into v_source_workspace_id
  from app.symbols s
  where s.id = p_symbol_id
    and s.deleted_at is null;

  if not found then
    raise exception 'symbol not found' using errcode = 'P0002';
  end if;

  if not private.can_edit(p_target_workspace_id) then
    raise exception 'no edit access to target workspace' using errcode = '42501';
  end if;

  if v_source_workspace_id <> p_target_workspace_id
    and not private.symbol_is_public(p_symbol_id)
    and not private.is_member_symbol(p_symbol_id)
  then
    raise exception 'source symbol is not readable' using errcode = '42501';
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
  from app.collections c
  where c.id = any(v_ids)
    and c.workspace_id = p_target_workspace_id
    and c.deleted_at is null
    and private.can_write_collection(c.id);

  if v_valid_count <> coalesce(array_length(v_ids, 1), 0) then
    raise exception 'invalid collection' using errcode = '42501';
  end if;

  if v_source_workspace_id = p_target_workspace_id then
    v_target_symbol_id := p_symbol_id;
  else
    v_target_symbol_id := private.copy_symbol_to_workspace(
      p_symbol_id,
      p_target_workspace_id,
      v_user,
      p_section_id,
      coalesce(p_override_section, false)
    );
  end if;

  perform private.sync_symbol_collections(v_target_symbol_id, v_ids);
  return v_target_symbol_id;
end;
$$;

revoke all on function app.set_symbol_collections_in_workspace(bigint, bigint, bigint[], bigint, boolean) from public;
grant all on function app.set_symbol_collections_in_workspace(bigint, bigint, bigint[], bigint, boolean) to authenticated;
grant all on function app.set_symbol_collections_in_workspace(bigint, bigint, bigint[], bigint, boolean) to service_role;
