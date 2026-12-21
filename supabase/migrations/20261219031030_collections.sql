-- Collections: named symbol sets, live public links and public read access.

create table public.collections (
  id bigint primary key generated always as identity,
  workspace_id bigint not null references public.workspaces (id) on delete cascade,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  name text not null,
  slug text not null,
  description text not null default '',
  visibility public.collection_visibility not null default 'private',
  is_official boolean not null default false,
  forked_from bigint references public.collections (id) on delete set null,
  published_by uuid references auth.users (id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint collections_workspace_id_id_key unique (workspace_id, id),
  constraint collections_name_len check (char_length(trim(name)) between 1 and 100),
  constraint collections_slug_format check (
    char_length(slug) between 1 and 80
    and slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
  ),
  constraint collections_description_len check (char_length(description) <= 2000),
  constraint collections_published_check check (
    (visibility = 'public') = (published_at is not null)
  )
);

create unique index collections_workspace_slug_active_uidx
  on public.collections (workspace_id, slug)
  where deleted_at is null;
create index collections_workspace_active_idx
  on public.collections (workspace_id, updated_at desc)
  where deleted_at is null;
create index collections_created_by_idx on public.collections (created_by);
create index collections_published_by_idx on public.collections (published_by);
create index collections_forked_from_idx on public.collections (forked_from);

create table public.collection_symbols (
  workspace_id bigint not null,
  collection_id bigint not null,
  symbol_id bigint not null,
  position integer not null default 0,
  added_at timestamptz not null default now(),
  primary key (collection_id, symbol_id),
  constraint collection_symbols_position_check check (position >= 0),
  constraint collection_symbols_collection_fkey
    foreign key (workspace_id, collection_id)
    references public.collections (workspace_id, id)
    on delete cascade,
  constraint collection_symbols_symbol_fkey
    foreign key (workspace_id, symbol_id)
    references public.symbols (workspace_id, id)
    on delete cascade
);

create index collection_symbols_symbol_id_idx on public.collection_symbols (symbol_id);
create index collection_symbols_workspace_id_idx on public.collection_symbols (workspace_id);

create trigger collections_set_updated_at
  before update on public.collections
  for each row execute function private.set_updated_at();

create or replace function private.collection_is_public(p_collection_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.collections c
    join public.workspaces w on w.id = c.workspace_id
    where c.id = p_collection_id
      and c.visibility = 'public'
      and c.deleted_at is null
      and w.deleted_at is null
  );
$$;

create or replace function private.symbol_is_public(p_symbol_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.symbols s
    join public.collection_symbols cs on cs.symbol_id = s.id
    join public.collections c on c.id = cs.collection_id
    join public.workspaces w on w.id = c.workspace_id
    where s.id = p_symbol_id
      and s.deleted_at is null
      and c.visibility = 'public'
      and c.deleted_at is null
      and w.deleted_at is null
  );
$$;

create or replace function private.section_is_public(p_section_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.symbols s
    where s.section_id = p_section_id
      and s.deleted_at is null
      and private.symbol_is_public(s.id)
  );
$$;

create or replace function private.tag_is_public(p_tag_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.symbol_tags st
    join public.symbols s on s.id = st.symbol_id
    where st.tag_id = p_tag_id
      and s.deleted_at is null
      and private.symbol_is_public(s.id)
  );
$$;

create or replace function private.workspace_is_public(p_workspace_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.collections c
    join public.workspaces w on w.id = c.workspace_id
    where c.workspace_id = p_workspace_id
      and c.visibility = 'public'
      and c.deleted_at is null
      and w.deleted_at is null
  );
$$;

create or replace function private.can_write_collection(p_collection_id bigint)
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
      and c.deleted_at is null
      and private.can_edit(c.workspace_id)
      and (c.visibility = 'private' or private.can_publish(c.workspace_id))
  );
$$;

create or replace function private.can_read_collection(p_collection_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.collections c
    join public.workspaces w on w.id = c.workspace_id
    where c.id = p_collection_id
      and c.deleted_at is null
      and w.deleted_at is null
      and (
        c.visibility = 'public'
        or private.is_member(c.workspace_id)
      )
  );
$$;

create or replace function private.enforce_collection_flags()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.is_official := coalesce(
    (select w.is_official from public.workspaces w where w.id = new.workspace_id),
    false
  );

  if new.visibility = 'public' then
    if tg_op = 'INSERT' then
      new.published_by := (select auth.uid());
      new.published_at := now();
    elsif old.visibility <> 'public' then
      new.published_by := (select auth.uid());
      new.published_at := now();
    else
      new.published_by := old.published_by;
      new.published_at := old.published_at;
    end if;
  else
    new.published_by := null;
    new.published_at := null;
  end if;

  return new;
end;
$$;

create trigger collections_enforce_flags
  before insert or update on public.collections
  for each row execute function private.enforce_collection_flags();

create or replace function private.enforce_collection_symbols_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (
    select count(*)
    from public.collection_symbols
    where collection_id = new.collection_id
  ) >= 500 then
    raise exception 'a collection can have at most 500 symbols'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger collection_symbols_limit
  before insert on public.collection_symbols
  for each row execute function private.enforce_collection_symbols_limit();

-- RLS: public read access (one permissive SELECT policy per role)
alter policy workspaces_select_member
  on public.workspaces
  to authenticated
  using (
    (select private.is_member(id))
    or (select private.workspace_is_public(id))
  );

create policy workspaces_select_public
  on public.workspaces for select
  to anon
  using ((select private.workspace_is_public(id)));

alter policy sections_select_member
  on public.sections
  to authenticated
  using (
    (select private.is_member(workspace_id))
    or (select private.section_is_public(id))
  );

create policy sections_select_public
  on public.sections for select
  to anon
  using ((select private.section_is_public(id)));

alter policy tags_select_member
  on public.tags
  to authenticated
  using (
    (select private.is_member(workspace_id))
    or (select private.tag_is_public(id))
  );

create policy tags_select_public
  on public.tags for select
  to anon
  using ((select private.tag_is_public(id)));

alter policy symbols_select_member
  on public.symbols
  to authenticated
  using (
    (select private.is_member(workspace_id))
    or (select private.symbol_is_public(id))
  );

create policy symbols_select_public
  on public.symbols for select
  to anon
  using ((select private.symbol_is_public(id)));

alter policy symbol_tags_select_member
  on public.symbol_tags
  to authenticated
  using (
    (select private.is_member(workspace_id))
    or (select private.symbol_is_public(symbol_id))
  );

create policy symbol_tags_select_public
  on public.symbol_tags for select
  to anon
  using ((select private.symbol_is_public(symbol_id)));

-- RLS: collections
alter table public.collections enable row level security;

create policy collections_select_authenticated
  on public.collections for select
  to authenticated
  using (
    (select private.is_member(workspace_id))
    or (select private.collection_is_public(id))
  );

create policy collections_select_public
  on public.collections for select
  to anon
  using ((select private.collection_is_public(id)));

create policy collections_insert_editor
  on public.collections for insert
  to authenticated
  with check (
    (select private.can_edit(workspace_id))
    and created_by = (select auth.uid())
    and deleted_at is null
    and (
      visibility = 'private'
      or (select private.can_publish(workspace_id))
    )
  );

create policy collections_update_editor
  on public.collections for update
  to authenticated
  using (
    (select private.can_edit(workspace_id))
    and (
      visibility = 'private'
      or (select private.can_publish(workspace_id))
    )
  )
  with check (
    (select private.can_edit(workspace_id))
    and (
      visibility = 'private'
      or (select private.can_publish(workspace_id))
    )
  );

-- RLS: collection_symbols
alter table public.collection_symbols enable row level security;

create policy collection_symbols_select_authenticated
  on public.collection_symbols for select
  to authenticated
  using (
    (select private.is_member(workspace_id))
    or (
      (select private.collection_is_public(collection_id))
      and (select private.symbol_is_public(symbol_id))
    )
  );

create policy collection_symbols_select_public
  on public.collection_symbols for select
  to anon
  using (
    (select private.collection_is_public(collection_id))
    and (select private.symbol_is_public(symbol_id))
  );

create policy collection_symbols_insert_editor
  on public.collection_symbols for insert
  to authenticated
  with check ((select private.can_write_collection(collection_id)));

create policy collection_symbols_update_editor
  on public.collection_symbols for update
  to authenticated
  using ((select private.can_write_collection(collection_id)))
  with check ((select private.can_write_collection(collection_id)));

create policy collection_symbols_delete_editor
  on public.collection_symbols for delete
  to authenticated
  using ((select private.can_write_collection(collection_id)));

-- Grants
grant select on table public.workspaces, public.sections, public.tags,
  public.symbols, public.symbol_tags
  to anon;

revoke all on table public.collections from anon, authenticated;
grant select on table public.collections to anon, authenticated;
grant insert (workspace_id, name, slug, description, visibility)
  on table public.collections to authenticated;
grant update (name, slug, description, visibility, deleted_at)
  on table public.collections to authenticated;

revoke all on table public.collection_symbols from anon, authenticated;
grant select on table public.collection_symbols to anon, authenticated;
grant insert (workspace_id, collection_id, symbol_id, position)
  on table public.collection_symbols to authenticated;
grant update (position) on table public.collection_symbols to authenticated;
grant delete on table public.collection_symbols to authenticated;

grant all on table public.collections, public.collection_symbols to service_role;

revoke all on function private.collection_is_public(bigint) from public;
revoke all on function private.symbol_is_public(bigint) from public;
revoke all on function private.section_is_public(bigint) from public;
revoke all on function private.tag_is_public(bigint) from public;
revoke all on function private.workspace_is_public(bigint) from public;
revoke all on function private.can_write_collection(bigint) from public;
revoke all on function private.can_read_collection(bigint) from public;
revoke all on function private.enforce_collection_flags() from public;
revoke all on function private.enforce_collection_symbols_limit() from public;

grant execute on function private.collection_is_public(bigint) to anon, authenticated, service_role;
grant execute on function private.symbol_is_public(bigint) to anon, authenticated, service_role;
grant execute on function private.section_is_public(bigint) to anon, authenticated, service_role;
grant execute on function private.tag_is_public(bigint) to anon, authenticated, service_role;
grant execute on function private.workspace_is_public(bigint) to anon, authenticated, service_role;
grant execute on function private.can_write_collection(bigint) to authenticated, service_role;
grant execute on function private.can_read_collection(bigint) to authenticated, service_role;
grant execute on function private.enforce_collection_flags() to authenticated, service_role;
grant execute on function private.enforce_collection_symbols_limit() to authenticated, service_role;
