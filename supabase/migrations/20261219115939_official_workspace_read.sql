-- The official workspace is always visible to signed-in users, even without public collections.
create policy workspaces_select_official
  on public.workspaces for select
  to authenticated
  using (is_official and deleted_at is null);
