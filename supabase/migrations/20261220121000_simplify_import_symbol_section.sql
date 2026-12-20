-- Importing a public symbol always uses the explicitly selected personal
-- section (or no section), without copying the source section automatically.

drop function public.import_public_symbol(uuid, uuid[], uuid, boolean);

create or replace function public.import_public_symbol(
  p_symbol_id uuid,
  p_collection_ids uuid[] default '{}',
  p_section_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_target_workspace_id uuid;
  v_target_symbol_id uuid;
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
    true
  );

  perform private.sync_symbol_collections(v_target_symbol_id, p_collection_ids);

  return v_target_symbol_id;
end;
$$;

revoke all on function public.import_public_symbol(uuid, uuid[], uuid)
  from public;
grant execute on function public.import_public_symbol(uuid, uuid[], uuid)
  to authenticated, service_role;
