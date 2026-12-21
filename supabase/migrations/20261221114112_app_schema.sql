-- Move application-owned tables, enum types and RPCs into the app schema.

create schema if not exists app;

alter type public.member_role set schema app;
alter type public.collection_visibility set schema app;
alter type public.symbol_kind set schema app;

alter table public.profiles set schema app;
alter table public.workspaces set schema app;
alter table public.workspace_members set schema app;
alter table public.workspace_invites set schema app;
alter table public.sections set schema app;
alter table public.tags set schema app;
alter table public.symbols set schema app;
alter table public.symbol_tags set schema app;
alter table public.collections set schema app;
alter table public.collection_symbols set schema app;
alter table public.collection_stars set schema app;

alter function public.accept_workspace_invite(bigint) set schema app;
alter function public.delete_workspace(bigint) set schema app;
alter function public.fork_collection(bigint, bigint) set schema app;
alter function public.import_public_symbol(bigint, bigint[], bigint) set schema app;
alter function public.search_workspace_symbols(
  bigint, text, text[], text[], text[], boolean, boolean, boolean, boolean,
  text, text, integer, integer
) set schema app;
alter function public.set_symbol_collections(bigint, bigint[]) set schema app;

revoke all on schema app from public;
grant usage on schema app to anon, authenticated, service_role;

-- Function bodies use explicit schema-qualified names with search_path = '',
-- so recreate them against app.* instead of public.*.
do $$
declare
  v_function oid;
begin
  for v_function in
    select p.oid
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('app', 'private')
  loop
    execute replace(pg_get_functiondef(v_function), 'public.', 'app.');
  end loop;
end;
$$;

-- Public-schema default grants gave anon execute on the moved RPCs; app RPCs
-- are for signed-in users only.
revoke all on all functions in schema app from public, anon;
