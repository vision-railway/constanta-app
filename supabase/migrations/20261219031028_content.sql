-- Content: sections, tags, symbols, symbol_tags.

create table public.sections (
  id bigint primary key generated always as identity,
  workspace_id bigint not null references public.workspaces (id) on delete cascade,
  name text not null,
  slug text not null,
  color text,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sections_workspace_id_id_key unique (workspace_id, id),
  constraint sections_name_len check (char_length(trim(name)) between 1 and 100),
  constraint sections_slug_format check (
    char_length(slug) between 1 and 50
    and slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
  ),
  constraint sections_color_format check (
    color is null or color ~ '^#[0-9a-fA-F]{6}$'
  )
);

create unique index sections_workspace_slug_uidx
  on public.sections (workspace_id, slug);
create unique index sections_workspace_name_lower_uidx
  on public.sections (workspace_id, lower(name));

create table public.tags (
  id bigint primary key generated always as identity,
  workspace_id bigint not null references public.workspaces (id) on delete cascade,
  name text not null,
  slug text not null,
  color text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tags_workspace_id_id_key unique (workspace_id, id),
  constraint tags_name_len check (char_length(trim(name)) between 1 and 100),
  constraint tags_slug_format check (
    char_length(slug) between 1 and 50
    and slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
  ),
  constraint tags_color_format check (
    color is null or color ~ '^#[0-9a-fA-F]{6}$'
  )
);

create unique index tags_workspace_slug_uidx
  on public.tags (workspace_id, slug);
create unique index tags_workspace_name_lower_uidx
  on public.tags (workspace_id, lower(name));

create table public.symbols (
  id bigint primary key generated always as identity,
  workspace_id bigint not null references public.workspaces (id) on delete cascade,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  latex text not null,
  name text not null,
  aliases text[] not null default '{}',
  section_id bigint,
  kind public.symbol_kind,
  value text,
  unit text,
  notes_md text not null default '',
  metadata jsonb not null default '{}'::jsonb,
  origin_symbol_id bigint references public.symbols (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint symbols_workspace_id_id_key unique (workspace_id, id),
  constraint symbols_section_fkey
    foreign key (workspace_id, section_id)
    references public.sections (workspace_id, id)
    on delete set null (section_id),
  constraint symbols_latex_len check (
    char_length(trim(latex)) between 1 and 500
  ),
  constraint symbols_name_len check (
    char_length(trim(name)) between 1 and 200
  ),
  constraint symbols_aliases_count check (coalesce(array_length(aliases, 1), 0) <= 20),
  constraint symbols_value_len check (value is null or char_length(value) <= 200),
  constraint symbols_unit_len check (unit is null or char_length(unit) <= 100),
  constraint symbols_notes_len check (char_length(notes_md) <= 50000),
  constraint symbols_metadata_object check (
    jsonb_typeof(metadata) = 'object' and pg_column_size(metadata) <= 10000
  )
);

create index symbols_workspace_active_idx
  on public.symbols (workspace_id, updated_at desc)
  where deleted_at is null;
create index symbols_workspace_section_idx
  on public.symbols (workspace_id, section_id);
create index symbols_created_by_idx on public.symbols (created_by);
create index symbols_origin_symbol_id_idx on public.symbols (origin_symbol_id);
create unique index symbols_workspace_origin_active_uidx
  on public.symbols (workspace_id, origin_symbol_id)
  where origin_symbol_id is not null and deleted_at is null;

create table public.symbol_tags (
  workspace_id bigint not null,
  symbol_id bigint not null,
  tag_id bigint not null,
  primary key (symbol_id, tag_id),
  constraint symbol_tags_symbol_fkey
    foreign key (workspace_id, symbol_id)
    references public.symbols (workspace_id, id)
    on delete cascade,
  constraint symbol_tags_tag_fkey
    foreign key (workspace_id, tag_id)
    references public.tags (workspace_id, id)
    on delete cascade
);

create index symbol_tags_tag_id_idx on public.symbol_tags (tag_id);
create index symbol_tags_workspace_id_idx on public.symbol_tags (workspace_id);

create trigger sections_set_updated_at
  before update on public.sections
  for each row execute function private.set_updated_at();

create trigger tags_set_updated_at
  before update on public.tags
  for each row execute function private.set_updated_at();

create trigger symbols_set_updated_at
  before update on public.symbols
  for each row execute function private.set_updated_at();

create or replace function private.is_member_symbol(p_symbol_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.symbols s
    join public.workspaces w on w.id = s.workspace_id
    join public.workspace_members m
      on m.workspace_id = s.workspace_id
     and m.user_id = (select auth.uid())
    where s.id = p_symbol_id
      and s.deleted_at is null
      and w.deleted_at is null
  );
$$;

create or replace function private.enforce_symbol_tags_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (
    select count(*)
    from public.symbol_tags
    where symbol_id = new.symbol_id
  ) >= 20 then
    raise exception 'a symbol can have at most 20 tags'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger symbol_tags_limit
  before insert on public.symbol_tags
  for each row execute function private.enforce_symbol_tags_limit();

-- RLS: sections
alter table public.sections enable row level security;

create policy sections_select_member
  on public.sections for select
  to authenticated
  using ((select private.is_member(workspace_id)));

create policy sections_insert_editor
  on public.sections for insert
  to authenticated
  with check ((select private.can_edit(workspace_id)));

create policy sections_update_editor
  on public.sections for update
  to authenticated
  using ((select private.can_edit(workspace_id)))
  with check ((select private.can_edit(workspace_id)));

create policy sections_delete_editor
  on public.sections for delete
  to authenticated
  using ((select private.can_edit(workspace_id)));

-- RLS: tags
alter table public.tags enable row level security;

create policy tags_select_member
  on public.tags for select
  to authenticated
  using ((select private.is_member(workspace_id)));

create policy tags_insert_editor
  on public.tags for insert
  to authenticated
  with check ((select private.can_edit(workspace_id)));

create policy tags_update_editor
  on public.tags for update
  to authenticated
  using ((select private.can_edit(workspace_id)))
  with check ((select private.can_edit(workspace_id)));

create policy tags_delete_editor
  on public.tags for delete
  to authenticated
  using ((select private.can_edit(workspace_id)));

-- RLS: symbols
alter table public.symbols enable row level security;

create policy symbols_select_member
  on public.symbols for select
  to authenticated
  using ((select private.is_member(workspace_id)));

create policy symbols_insert_editor
  on public.symbols for insert
  to authenticated
  with check (
    (select private.can_edit(workspace_id))
    and created_by = (select auth.uid())
  );

create policy symbols_update_editor
  on public.symbols for update
  to authenticated
  using ((select private.can_edit(workspace_id)))
  with check ((select private.can_edit(workspace_id)));

-- RLS: symbol_tags
alter table public.symbol_tags enable row level security;

create policy symbol_tags_select_member
  on public.symbol_tags for select
  to authenticated
  using ((select private.is_member(workspace_id)));

create policy symbol_tags_insert_editor
  on public.symbol_tags for insert
  to authenticated
  with check ((select private.can_edit(workspace_id)));

create policy symbol_tags_delete_editor
  on public.symbol_tags for delete
  to authenticated
  using ((select private.can_edit(workspace_id)));

-- Grants
revoke all on table public.sections from anon, authenticated;
grant select on table public.sections to authenticated;
grant insert (workspace_id, name, slug, color, position)
  on table public.sections to authenticated;
grant update (name, slug, color, position)
  on table public.sections to authenticated;
grant delete on table public.sections to authenticated;

revoke all on table public.tags from anon, authenticated;
grant select on table public.tags to authenticated;
grant insert (workspace_id, name, slug, color)
  on table public.tags to authenticated;
grant update (name, slug, color)
  on table public.tags to authenticated;
grant delete on table public.tags to authenticated;

revoke all on table public.symbols from anon, authenticated;
grant select on table public.symbols to authenticated;
grant insert (workspace_id, latex, name, aliases, section_id, kind, value, unit, notes_md, metadata)
  on table public.symbols to authenticated;
grant update (latex, name, aliases, section_id, kind, value, unit, notes_md, metadata, deleted_at)
  on table public.symbols to authenticated;

revoke all on table public.symbol_tags from anon, authenticated;
grant select on table public.symbol_tags to authenticated;
grant insert (workspace_id, symbol_id, tag_id)
  on table public.symbol_tags to authenticated;
grant delete on table public.symbol_tags to authenticated;

grant all on table public.sections, public.tags, public.symbols, public.symbol_tags
  to service_role;

revoke all on function private.is_member_symbol(bigint) from public;
revoke all on function private.enforce_symbol_tags_limit() from public;

grant execute on function private.is_member_symbol(bigint) to authenticated, service_role;
grant execute on function private.enforce_symbol_tags_limit() to authenticated, service_role;
