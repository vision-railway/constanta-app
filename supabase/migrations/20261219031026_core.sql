-- Core: types, profiles, workspaces, memberships, helpers, registration.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

create type public.member_role as enum ('owner', 'editor', 'viewer');
create type public.collection_visibility as enum ('private', 'public');
create type public.symbol_kind as enum ('constant', 'variable', 'label', 'operator', 'unit', 'other');

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url text,
  locale text not null default 'ru',
  theme text not null default 'system',
  default_view text not null default 'list',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_len check (
    display_name is null or char_length(display_name) between 1 and 100
  ),
  constraint profiles_avatar_url_len check (
    avatar_url is null or char_length(avatar_url) <= 500
  ),
  constraint profiles_locale_len check (char_length(locale) between 2 and 16),
  constraint profiles_theme_check check (theme in ('light', 'dark', 'system')),
  constraint profiles_default_view_check check (default_view in ('list', 'cards'))
);

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null,
  is_personal boolean not null default false,
  is_official boolean not null default false,
  editors_can_publish boolean not null default true,
  katex_macros text not null default '',
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint workspaces_name_len check (char_length(trim(name)) between 1 and 100),
  constraint workspaces_slug_format check (
    char_length(slug) between 1 and 50
    and slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
  ),
  constraint workspaces_slug_reserved check (
    slug not in ('admin', 'api', 'new', 'login', 'signup', 'auth', 'settings')
  ),
  constraint workspaces_katex_macros_len check (char_length(katex_macros) <= 10000)
);

create unique index workspaces_slug_active_uidx
  on public.workspaces (slug)
  where deleted_at is null;
create index workspaces_created_by_idx on public.workspaces (created_by);

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.member_role not null default 'editor',
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create index workspace_members_user_id_idx on public.workspace_members (user_id);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

create trigger workspaces_set_updated_at
  before update on public.workspaces
  for each row execute function private.set_updated_at();

create or replace function private.is_member(
  p_workspace_id uuid,
  p_min_role public.member_role default 'viewer'
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members m
    join public.workspaces w on w.id = m.workspace_id
    where m.workspace_id = p_workspace_id
      and m.user_id = (select auth.uid())
      and w.deleted_at is null
      and (
        p_min_role = 'viewer'
        or (p_min_role = 'editor' and m.role in ('owner', 'editor'))
        or (p_min_role = 'owner' and m.role = 'owner')
      )
  );
$$;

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
      and not w.is_official
      and private.is_member(p_workspace_id, 'editor')
  );
$$;

create or replace function private.can_manage(p_workspace_id uuid)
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
      and not w.is_official
      and private.is_member(p_workspace_id, 'owner')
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
      and not w.is_official
      and m.user_id = (select auth.uid())
      and (
        m.role = 'owner'
        or (m.role = 'editor' and w.editors_can_publish)
      )
  );
$$;

create or replace function private.add_workspace_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.created_by is not null and not new.is_official then
    insert into public.workspace_members (workspace_id, user_id, role)
    values (new.id, new.created_by, 'owner')
    on conflict (workspace_id, user_id) do nothing;
  end if;
  return new;
end;
$$;

create trigger workspaces_add_owner
  after insert on public.workspaces
  for each row execute function private.add_workspace_owner();

create or replace function private.enforce_workspace_immutability()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.id is distinct from old.id
    or new.is_official is distinct from old.is_official
    or new.is_personal is distinct from old.is_personal
    or (
      new.created_by is distinct from old.created_by
      -- Allow the FK to nullify created_by when the author's account is deleted.
      and not (old.created_by is not null and new.created_by is null)
    )
  then
    raise exception 'workspace id, ownership and type flags are immutable'
      using errcode = '22023';
  end if;
  return new;
end;
$$;

create trigger workspaces_enforce_immutability
  before update on public.workspaces
  for each row execute function private.enforce_workspace_immutability();

create or replace function private.protect_last_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    if old.role <> 'owner' then
      return old;
    end if;
    -- Allow cascades when the whole workspace is being deleted.
    if not exists (select 1 from public.workspaces w where w.id = old.workspace_id) then
      return old;
    end if;
    if not exists (
      select 1
      from public.workspace_members m
      where m.workspace_id = old.workspace_id
        and m.user_id <> old.user_id
        and m.role = 'owner'
    ) then
      raise exception 'cannot remove the last owner of workspace %', old.workspace_id
        using errcode = '23514';
    end if;
    return old;
  end if;

  if new.role = 'owner'
    and new.workspace_id = old.workspace_id
    and new.user_id = old.user_id
  then
    return new;
  end if;

  if old.role <> 'owner' then
    return new;
  end if;
  if not exists (select 1 from public.workspaces w where w.id = old.workspace_id) then
    return new;
  end if;
  if not exists (
    select 1
    from public.workspace_members m
    where m.workspace_id = old.workspace_id
      and m.user_id <> old.user_id
      and m.role = 'owner'
  ) then
    raise exception 'cannot demote or remove the last owner of workspace %', old.workspace_id
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger workspace_members_protect_last_owner
  before update or delete on public.workspace_members
  for each row execute function private.protect_last_owner();

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_display_name text;
  v_base_slug text;
  v_slug text;
  v_suffix integer := 1;
begin
  v_display_name := nullif(trim(new.raw_user_meta_data ->> 'display_name'), '');
  if v_display_name is null then
    v_display_name := nullif(split_part(coalesce(new.email, ''), '@', 1), '');
  end if;
  v_display_name := left(coalesce(v_display_name, 'User'), 100);

  insert into public.profiles (id, display_name)
  values (new.id, v_display_name);

  v_base_slug := trim(
    both '-' from regexp_replace(
      lower(split_part(coalesce(new.email, ''), '@', 1)),
      '[^a-z0-9]+',
      '-',
      'g'
    )
  );
  if v_base_slug = '' then
    v_base_slug := 'user';
  end if;
  v_base_slug := left(v_base_slug, 40);
  v_slug := v_base_slug;
  while exists (
    select 1 from public.workspaces where slug = v_slug and deleted_at is null
  ) loop
    v_suffix := v_suffix + 1;
    v_slug := v_base_slug || '-' || v_suffix;
  end loop;

  insert into public.workspaces (name, slug, is_personal, created_by)
  values (v_display_name, v_slug, true, new.id);

  return new;
end;
$$;

create or replace function private.handle_user_deleted()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Personal spaces have no other members and go away with the account.
  -- Shared spaces stay; the last-owner trigger blocks deleting a sole owner.
  delete from public.workspaces
  where is_personal and created_by = old.id;
  return old;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create trigger on_auth_user_deleting
  before delete on auth.users
  for each row execute function private.handle_user_deleted();

-- The official workspace is managed only by service_role / migrations.
insert into public.workspaces (id, name, slug, is_official, is_personal, created_by)
values ('00000000-0000-0000-0000-000000000001', 'Constanta', 'official', true, false, null);

-- RLS: profiles
alter table public.profiles enable row level security;

create policy profiles_select_all
  on public.profiles for select
  to anon, authenticated
  using (true);

create policy profiles_update_own
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- RLS: workspaces
alter table public.workspaces enable row level security;

create policy workspaces_select_member
  on public.workspaces for select
  to authenticated
  using ((select private.is_member(id)));

create policy workspaces_insert_own
  on public.workspaces for insert
  to authenticated
  with check (
    created_by = (select auth.uid())
    and not is_personal
    and not is_official
    and deleted_at is null
  );

create policy workspaces_update_owner
  on public.workspaces for update
  to authenticated
  using ((select private.can_manage(id)))
  with check ((select private.can_manage(id)));

-- RLS: workspace_members
alter table public.workspace_members enable row level security;

create policy workspace_members_select_member
  on public.workspace_members for select
  to authenticated
  using ((select private.is_member(workspace_id)));

create policy workspace_members_insert_owner
  on public.workspace_members for insert
  to authenticated
  with check ((select private.can_manage(workspace_id)));

create policy workspace_members_update_owner
  on public.workspace_members for update
  to authenticated
  using ((select private.can_manage(workspace_id)))
  with check ((select private.can_manage(workspace_id)));

create policy workspace_members_delete_owner
  on public.workspace_members for delete
  to authenticated
  using ((select private.can_manage(workspace_id)));

-- Grants
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to anon, authenticated;
grant update (display_name, avatar_url, locale, theme, default_view)
  on table public.profiles to authenticated;

revoke all on table public.workspaces from anon, authenticated;
grant select on table public.workspaces to anon, authenticated;
grant insert (name, slug) on table public.workspaces to authenticated;
grant update (name, slug, editors_can_publish, katex_macros)
  on table public.workspaces to authenticated;

revoke all on table public.workspace_members from anon, authenticated;
grant select on table public.workspace_members to authenticated;
grant insert (workspace_id, user_id, role) on table public.workspace_members to authenticated;
grant update (role) on table public.workspace_members to authenticated;
grant delete on table public.workspace_members to authenticated;

grant all on table public.profiles, public.workspaces, public.workspace_members to service_role;

revoke all on function private.set_updated_at() from public;
revoke all on function private.is_member(uuid, public.member_role) from public;
revoke all on function private.can_edit(uuid) from public;
revoke all on function private.can_manage(uuid) from public;
revoke all on function private.can_publish(uuid) from public;
revoke all on function private.add_workspace_owner() from public;
revoke all on function private.enforce_workspace_immutability() from public;
revoke all on function private.protect_last_owner() from public;
revoke all on function private.handle_new_user() from public;
revoke all on function private.handle_user_deleted() from public;

grant execute on function private.set_updated_at() to anon, authenticated, service_role;
grant execute on function private.is_member(uuid, public.member_role) to anon, authenticated, service_role;
grant execute on function private.can_edit(uuid) to authenticated, service_role;
grant execute on function private.can_manage(uuid) to authenticated, service_role;
grant execute on function private.can_publish(uuid) to authenticated, service_role;
grant execute on function private.add_workspace_owner() to authenticated, service_role;
grant execute on function private.enforce_workspace_immutability() to authenticated, service_role;
grant execute on function private.protect_last_owner() to authenticated, service_role;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'supabase_auth_admin') then
    grant execute on function private.handle_new_user() to supabase_auth_admin;
    grant execute on function private.handle_user_deleted() to supabase_auth_admin;
  end if;
end;
$$;
