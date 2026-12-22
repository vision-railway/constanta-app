-- Initial schema for Constanta.
-- Replaces the pre-release development migration history.

create schema if not exists app;
create schema if not exists private;

set check_function_bodies = false;
set search_path = '';

-- TYPES

CREATE TYPE app.collection_visibility AS ENUM (
    'private',
    'public'
);

CREATE TYPE app.member_role AS ENUM (
    'owner',
    'editor',
    'viewer'
);

CREATE TYPE app.symbol_kind AS ENUM (
    'constant',
    'variable',
    'label',
    'operator',
    'unit',
    'other'
);

-- TABLES

CREATE TABLE app.collection_stars (
    user_id uuid DEFAULT auth.uid() NOT NULL,
    collection_id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE app.collection_symbols (
    workspace_id bigint NOT NULL,
    collection_id bigint NOT NULL,
    symbol_id bigint NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    added_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT collection_symbols_position_check CHECK (("position" >= 0))
);

CREATE TABLE app.collections (
    id bigint NOT NULL,
    workspace_id bigint NOT NULL,
    created_by uuid DEFAULT auth.uid(),
    name text NOT NULL,
    slug text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    visibility app.collection_visibility DEFAULT 'private'::app.collection_visibility NOT NULL,
    is_official boolean DEFAULT false NOT NULL,
    forked_from bigint,
    published_by uuid,
    published_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    CONSTRAINT collections_description_len CHECK ((char_length(description) <= 2000)),
    CONSTRAINT collections_name_len CHECK (((char_length(TRIM(BOTH FROM name)) >= 1) AND (char_length(TRIM(BOTH FROM name)) <= 100))),
    CONSTRAINT collections_published_check CHECK (((visibility = 'public'::app.collection_visibility) = (published_at IS NOT NULL))),
    CONSTRAINT collections_slug_format CHECK ((((char_length(slug) >= 1) AND (char_length(slug) <= 80)) AND (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'::text)))
);

CREATE TABLE app.profiles (
    id uuid NOT NULL,
    avatar_url text,
    locale text DEFAULT 'ru'::text NOT NULL,
    theme text DEFAULT 'system'::text NOT NULL,
    default_view text DEFAULT 'list'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT profiles_avatar_url_len CHECK (((avatar_url IS NULL) OR (char_length(avatar_url) <= 500))),
    CONSTRAINT profiles_default_view_check CHECK ((default_view = ANY (ARRAY['list'::text, 'cards'::text]))),
    CONSTRAINT profiles_locale_len CHECK (((char_length(locale) >= 2) AND (char_length(locale) <= 16))),
    CONSTRAINT profiles_theme_check CHECK ((theme = ANY (ARRAY['light'::text, 'dark'::text, 'system'::text])))
);

CREATE TABLE app.sections (
    id bigint NOT NULL,
    workspace_id bigint NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    color text,
    "position" integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT sections_color_format CHECK (((color IS NULL) OR (color ~ '^#[0-9a-fA-F]{6}$'::text))),
    CONSTRAINT sections_name_len CHECK (((char_length(TRIM(BOTH FROM name)) >= 1) AND (char_length(TRIM(BOTH FROM name)) <= 100))),
    CONSTRAINT sections_slug_format CHECK ((((char_length(slug) >= 1) AND (char_length(slug) <= 50)) AND (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'::text)))
);

CREATE TABLE app.symbol_tags (
    workspace_id bigint NOT NULL,
    symbol_id bigint NOT NULL,
    tag_id bigint NOT NULL
);

CREATE TABLE app.symbols (
    id bigint NOT NULL,
    workspace_id bigint NOT NULL,
    created_by uuid DEFAULT auth.uid(),
    latex text NOT NULL,
    name text NOT NULL,
    aliases text[] DEFAULT '{}'::text[] NOT NULL,
    section_id bigint,
    kind app.symbol_kind,
    value text,
    unit text,
    notes_md text DEFAULT ''::text NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    origin_symbol_id bigint,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    CONSTRAINT symbols_aliases_count CHECK ((COALESCE(array_length(aliases, 1), 0) <= 20)),
    CONSTRAINT symbols_latex_len CHECK (((char_length(TRIM(BOTH FROM latex)) >= 1) AND (char_length(TRIM(BOTH FROM latex)) <= 2000))),
    CONSTRAINT symbols_metadata_object CHECK (((jsonb_typeof(metadata) = 'object'::text) AND (pg_column_size(metadata) <= 10000))),
    CONSTRAINT symbols_name_len CHECK (((char_length(TRIM(BOTH FROM name)) >= 1) AND (char_length(TRIM(BOTH FROM name)) <= 200))),
    CONSTRAINT symbols_notes_len CHECK ((char_length(notes_md) <= 50000)),
    CONSTRAINT symbols_unit_len CHECK (((unit IS NULL) OR (char_length(unit) <= 100))),
    CONSTRAINT symbols_value_len CHECK (((value IS NULL) OR (char_length(value) <= 200)))
);

CREATE TABLE app.tags (
    id bigint NOT NULL,
    workspace_id bigint NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    color text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT tags_color_format CHECK (((color IS NULL) OR (color ~ '^#[0-9a-fA-F]{6}$'::text))),
    CONSTRAINT tags_name_len CHECK (((char_length(TRIM(BOTH FROM name)) >= 1) AND (char_length(TRIM(BOTH FROM name)) <= 100))),
    CONSTRAINT tags_slug_format CHECK ((((char_length(slug) >= 1) AND (char_length(slug) <= 50)) AND (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'::text)))
);

CREATE TABLE app.workspace_invites (
    id bigint NOT NULL,
    workspace_id bigint NOT NULL,
    invitee_id uuid NOT NULL,
    role app.member_role DEFAULT 'editor'::app.member_role NOT NULL,
    invited_by uuid DEFAULT auth.uid(),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT workspace_invites_not_self CHECK (((invited_by IS NULL) OR (invitee_id <> invited_by)))
);

CREATE TABLE app.workspace_members (
    workspace_id bigint NOT NULL,
    user_id uuid NOT NULL,
    role app.member_role DEFAULT 'editor'::app.member_role NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE app.workspaces (
    id bigint NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    is_personal boolean DEFAULT false NOT NULL,
    is_official boolean DEFAULT false NOT NULL,
    editors_can_publish boolean DEFAULT true NOT NULL,
    katex_macros text DEFAULT ''::text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    created_by uuid DEFAULT auth.uid(),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    CONSTRAINT workspaces_description_len CHECK ((char_length(description) <= 2000)),
    CONSTRAINT workspaces_katex_macros_len CHECK ((char_length(katex_macros) <= 10000)),
    CONSTRAINT workspaces_name_len CHECK (((char_length(TRIM(BOTH FROM name)) >= 1) AND (char_length(TRIM(BOTH FROM name)) <= 100)))
);

-- IDENTITY SEQUENCES

ALTER TABLE app.collections ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME app.collections_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);

ALTER TABLE app.sections ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME app.sections_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);

ALTER TABLE app.symbols ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME app.symbols_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);

ALTER TABLE app.tags ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME app.tags_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);

ALTER TABLE app.workspace_invites ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME app.workspace_invites_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);

ALTER TABLE app.workspaces ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME app.workspaces_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);

-- CONSTRAINTS

ALTER TABLE ONLY app.collection_stars
    ADD CONSTRAINT collection_stars_pkey PRIMARY KEY (user_id, collection_id);

ALTER TABLE ONLY app.collection_symbols
    ADD CONSTRAINT collection_symbols_pkey PRIMARY KEY (collection_id, symbol_id);

ALTER TABLE ONLY app.collections
    ADD CONSTRAINT collections_pkey PRIMARY KEY (id);

ALTER TABLE ONLY app.collections
    ADD CONSTRAINT collections_workspace_id_id_key UNIQUE (workspace_id, id);

ALTER TABLE ONLY app.profiles
    ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);

ALTER TABLE ONLY app.sections
    ADD CONSTRAINT sections_pkey PRIMARY KEY (id);

ALTER TABLE ONLY app.sections
    ADD CONSTRAINT sections_workspace_id_id_key UNIQUE (workspace_id, id);

ALTER TABLE ONLY app.symbol_tags
    ADD CONSTRAINT symbol_tags_pkey PRIMARY KEY (symbol_id, tag_id);

ALTER TABLE ONLY app.symbols
    ADD CONSTRAINT symbols_pkey PRIMARY KEY (id);

ALTER TABLE ONLY app.symbols
    ADD CONSTRAINT symbols_workspace_id_id_key UNIQUE (workspace_id, id);

ALTER TABLE ONLY app.tags
    ADD CONSTRAINT tags_pkey PRIMARY KEY (id);

ALTER TABLE ONLY app.tags
    ADD CONSTRAINT tags_workspace_id_id_key UNIQUE (workspace_id, id);

ALTER TABLE ONLY app.workspace_invites
    ADD CONSTRAINT workspace_invites_pkey PRIMARY KEY (id);

ALTER TABLE ONLY app.workspace_members
    ADD CONSTRAINT workspace_members_pkey PRIMARY KEY (workspace_id, user_id);

ALTER TABLE ONLY app.workspaces
    ADD CONSTRAINT workspaces_pkey PRIMARY KEY (id);

ALTER TABLE ONLY app.collection_stars
    ADD CONSTRAINT collection_stars_collection_id_fkey FOREIGN KEY (collection_id) REFERENCES app.collections(id) ON DELETE CASCADE;

ALTER TABLE ONLY app.collection_stars
    ADD CONSTRAINT collection_stars_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE ONLY app.collection_symbols
    ADD CONSTRAINT collection_symbols_collection_fkey FOREIGN KEY (workspace_id, collection_id) REFERENCES app.collections(workspace_id, id) ON DELETE CASCADE;

ALTER TABLE ONLY app.collection_symbols
    ADD CONSTRAINT collection_symbols_symbol_fkey FOREIGN KEY (workspace_id, symbol_id) REFERENCES app.symbols(workspace_id, id) ON DELETE CASCADE;

ALTER TABLE ONLY app.collections
    ADD CONSTRAINT collections_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE ONLY app.collections
    ADD CONSTRAINT collections_forked_from_fkey FOREIGN KEY (forked_from) REFERENCES app.collections(id) ON DELETE SET NULL;

ALTER TABLE ONLY app.collections
    ADD CONSTRAINT collections_published_by_fkey FOREIGN KEY (published_by) REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE ONLY app.collections
    ADD CONSTRAINT collections_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES app.workspaces(id) ON DELETE CASCADE;

ALTER TABLE ONLY app.profiles
    ADD CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE ONLY app.sections
    ADD CONSTRAINT sections_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES app.workspaces(id) ON DELETE CASCADE;

ALTER TABLE ONLY app.symbol_tags
    ADD CONSTRAINT symbol_tags_symbol_fkey FOREIGN KEY (workspace_id, symbol_id) REFERENCES app.symbols(workspace_id, id) ON DELETE CASCADE;

ALTER TABLE ONLY app.symbol_tags
    ADD CONSTRAINT symbol_tags_tag_fkey FOREIGN KEY (workspace_id, tag_id) REFERENCES app.tags(workspace_id, id) ON DELETE CASCADE;

ALTER TABLE ONLY app.symbols
    ADD CONSTRAINT symbols_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE ONLY app.symbols
    ADD CONSTRAINT symbols_origin_symbol_id_fkey FOREIGN KEY (origin_symbol_id) REFERENCES app.symbols(id) ON DELETE SET NULL;

ALTER TABLE ONLY app.symbols
    ADD CONSTRAINT symbols_section_fkey FOREIGN KEY (workspace_id, section_id) REFERENCES app.sections(workspace_id, id) ON DELETE SET NULL (section_id);

ALTER TABLE ONLY app.symbols
    ADD CONSTRAINT symbols_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES app.workspaces(id) ON DELETE CASCADE;

ALTER TABLE ONLY app.tags
    ADD CONSTRAINT tags_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES app.workspaces(id) ON DELETE CASCADE;

ALTER TABLE ONLY app.workspace_invites
    ADD CONSTRAINT workspace_invites_invited_by_fkey FOREIGN KEY (invited_by) REFERENCES app.profiles(id) ON DELETE SET NULL;

ALTER TABLE ONLY app.workspace_invites
    ADD CONSTRAINT workspace_invites_invitee_id_fkey FOREIGN KEY (invitee_id) REFERENCES app.profiles(id) ON DELETE CASCADE;

ALTER TABLE ONLY app.workspace_invites
    ADD CONSTRAINT workspace_invites_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES app.workspaces(id) ON DELETE CASCADE;

ALTER TABLE ONLY app.workspace_members
    ADD CONSTRAINT workspace_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE ONLY app.workspace_members
    ADD CONSTRAINT workspace_members_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES app.workspaces(id) ON DELETE CASCADE;

ALTER TABLE ONLY app.workspaces
    ADD CONSTRAINT workspaces_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;

-- INDEXES

CREATE INDEX collection_stars_collection_id_idx ON app.collection_stars USING btree (collection_id);

CREATE INDEX collection_symbols_symbol_id_idx ON app.collection_symbols USING btree (symbol_id);

CREATE INDEX collection_symbols_workspace_id_idx ON app.collection_symbols USING btree (workspace_id);

CREATE INDEX collections_created_by_idx ON app.collections USING btree (created_by);

CREATE INDEX collections_forked_from_idx ON app.collections USING btree (forked_from);

CREATE INDEX collections_published_by_idx ON app.collections USING btree (published_by);

CREATE INDEX collections_workspace_active_idx ON app.collections USING btree (workspace_id, updated_at DESC) WHERE (deleted_at IS NULL);

CREATE UNIQUE INDEX collections_workspace_slug_active_uidx ON app.collections USING btree (workspace_id, slug) WHERE (deleted_at IS NULL);

CREATE UNIQUE INDEX sections_workspace_name_lower_uidx ON app.sections USING btree (workspace_id, lower(name));

CREATE UNIQUE INDEX sections_workspace_slug_uidx ON app.sections USING btree (workspace_id, slug);

CREATE INDEX symbol_tags_tag_id_idx ON app.symbol_tags USING btree (tag_id);

CREATE INDEX symbol_tags_workspace_id_idx ON app.symbol_tags USING btree (workspace_id);

CREATE INDEX symbols_created_by_idx ON app.symbols USING btree (created_by);

CREATE INDEX symbols_origin_symbol_id_idx ON app.symbols USING btree (origin_symbol_id);

CREATE INDEX symbols_workspace_active_idx ON app.symbols USING btree (workspace_id, updated_at DESC) WHERE (deleted_at IS NULL);

CREATE UNIQUE INDEX symbols_workspace_origin_active_uidx ON app.symbols USING btree (workspace_id, origin_symbol_id) WHERE ((origin_symbol_id IS NOT NULL) AND (deleted_at IS NULL));

CREATE INDEX symbols_workspace_section_idx ON app.symbols USING btree (workspace_id, section_id);

CREATE UNIQUE INDEX tags_workspace_name_lower_uidx ON app.tags USING btree (workspace_id, lower(name));

CREATE UNIQUE INDEX tags_workspace_slug_uidx ON app.tags USING btree (workspace_id, slug);

CREATE INDEX workspace_invites_invited_by_idx ON app.workspace_invites USING btree (invited_by);

CREATE INDEX workspace_invites_invitee_id_idx ON app.workspace_invites USING btree (invitee_id);

CREATE UNIQUE INDEX workspace_invites_workspace_invitee_uidx ON app.workspace_invites USING btree (workspace_id, invitee_id);

CREATE INDEX workspace_members_user_id_idx ON app.workspace_members USING btree (user_id);

CREATE INDEX workspaces_created_by_idx ON app.workspaces USING btree (created_by);

CREATE UNIQUE INDEX workspaces_slug_active_uidx ON app.workspaces USING btree (slug) WHERE (deleted_at IS NULL);

-- FUNCTIONS

CREATE FUNCTION app.accept_workspace_invite(p_invite_id bigint) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_user uuid := (select auth.uid());
  v_invite app.workspace_invites%rowtype;
  v_slug text;
begin
  if v_user is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;

  select i.*
  into v_invite
  from app.workspace_invites i
  join app.workspaces w on w.id = i.workspace_id
  where i.id = p_invite_id
    and i.invitee_id = v_user
    and w.deleted_at is null
    and not w.is_personal
    and not w.is_official
  for update of i;

  if not found then
    raise exception 'invite not found' using errcode = 'P0002';
  end if;

  insert into app.workspace_members (workspace_id, user_id, role)
  values (v_invite.workspace_id, v_user, v_invite.role)
  on conflict (workspace_id, user_id) do nothing;

  delete from app.workspace_invites
  where id = v_invite.id
    and invitee_id = v_user;

  select w.slug
  into v_slug
  from app.workspaces w
  where w.id = v_invite.workspace_id;

  return v_slug;
end;
$$;

CREATE FUNCTION app.delete_workspace(p_workspace_id bigint) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_workspace app.workspaces%rowtype;
begin
  if (select auth.uid()) is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;

  select w.*
  into v_workspace
  from app.workspaces w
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
    from app.workspace_members m
    where m.workspace_id = p_workspace_id
      and m.user_id = (select auth.uid())
      and m.role = 'owner'
  ) then
    raise exception 'only an owner can delete a workspace' using errcode = '42501';
  end if;

  update app.workspaces
  set deleted_at = now()
  where id = p_workspace_id;
end;
$$;

CREATE FUNCTION app.find_user_by_username(p_username text) RETURNS uuid
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select w.created_by
  from app.workspaces w
  where w.slug = p_username
    and w.is_personal
    and w.deleted_at is null
  limit 1;
$$;

CREATE FUNCTION app.fork_collection(p_collection_id bigint, p_target_workspace_id bigint) RETURNS bigint
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_user uuid := (select auth.uid());
  v_source app.collections%rowtype;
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
  from app.collections c
  where c.id = p_collection_id
    and c.deleted_at is null;

  if not found or not exists (
    select 1 from app.workspaces w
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
    from app.collections c
    where c.workspace_id = p_target_workspace_id
      and c.slug = v_slug
      and c.deleted_at is null
  ) loop
    v_suffix := v_suffix + 1;
    v_slug := left(v_base_slug, 80 - char_length(v_suffix::text) - 1)
      || '-' || v_suffix;
  end loop;

  insert into app.collections (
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
    from app.collection_symbols cs
    join app.symbols s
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

    insert into app.collection_symbols (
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

CREATE FUNCTION app.get_usernames(p_user_ids uuid[])
RETURNS TABLE (user_id uuid, username text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select w.created_by, w.slug
  from app.workspaces w
  where w.is_personal
    and w.deleted_at is null
    and w.created_by = any(p_user_ids);
$$;

CREATE FUNCTION app.import_public_symbol(p_symbol_id bigint, p_collection_ids bigint[] DEFAULT '{}'::bigint[], p_section_id bigint DEFAULT NULL::bigint) RETURNS bigint
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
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
    true
  );

  perform private.sync_symbol_collections(v_target_symbol_id, p_collection_ids);

  return v_target_symbol_id;
end;
$$;

CREATE FUNCTION app.is_handle_available(p_handle text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select private.is_valid_handle(p_handle)
    and not exists (
      select 1
      from app.workspaces w
      where w.slug = p_handle
        and w.deleted_at is null
    );
$$;

CREATE FUNCTION app.search_workspace_symbols(p_workspace_id bigint, p_q text DEFAULT ''::text, p_sections text[] DEFAULT NULL::text[], p_kinds text[] DEFAULT NULL::text[], p_tags text[] DEFAULT NULL::text[], p_tags_all boolean DEFAULT false, p_sections_none boolean DEFAULT false, p_kinds_none boolean DEFAULT false, p_tags_none boolean DEFAULT false, p_sort text DEFAULT 'updated'::text, p_dir text DEFAULT 'desc'::text, p_limit integer DEFAULT 30, p_offset integer DEFAULT 0) RETURNS jsonb
    LANGUAGE sql STABLE
    SET search_path TO ''
    AS $$
with settings as (
  select
    lower(trim(coalesce(p_q, ''))) as needle,
    least(greatest(coalesce(p_limit, 30), 1), 100) as page_limit,
    greatest(coalesce(p_offset, 0), 0) as page_offset,
    case when p_sort in ('updated', 'created', 'name') then p_sort else 'updated' end as sort_field,
    case when p_dir in ('asc', 'desc') then p_dir else 'desc' end as sort_dir,
    (
      coalesce(cardinality(p_sections), 0) > 0
      or coalesce(p_sections_none, false)
    ) as sections_active,
    (
      coalesce(cardinality(p_kinds), 0) > 0
      or coalesce(p_kinds_none, false)
    ) as kinds_active,
    (
      coalesce(cardinality(p_tags), 0) > 0
      or coalesce(p_tags_none, false)
    ) as tags_active
),
search_base as (
  select
    s.id,
    s.latex,
    s.name,
    s.aliases,
    s.kind,
    s.value,
    s.unit,
    s.notes_md,
    s.section_id,
    s.created_at,
    s.updated_at,
    sec.name as section_name,
    sec.color as section_color
  from app.symbols s
  cross join settings cfg
  left join app.sections sec
    on sec.workspace_id = s.workspace_id
   and sec.id = s.section_id
  where s.workspace_id = p_workspace_id
    and s.deleted_at is null
    and (
      cfg.needle = ''
      or position(cfg.needle in lower(s.name)) > 0
      or position(cfg.needle in lower(s.latex)) > 0
      or exists (
        select 1
        from unnest(s.aliases) alias
        where position(cfg.needle in lower(alias)) > 0
      )
    )
),
checked as (
  select
    b.*,
    (
      not cfg.sections_active
      or b.section_name = any(coalesce(p_sections, '{}'::text[]))
      or (
        coalesce(p_sections_none, false)
        and b.section_name is null
      )
    ) as matches_sections,
    (
      not cfg.kinds_active
      or b.kind::text = any(coalesce(p_kinds, '{}'::text[]))
      or (
        coalesce(p_kinds_none, false)
        and b.kind is null
      )
    ) as matches_kinds,
    case
      when not cfg.tags_active then true
      when coalesce(p_tags_all, false) then
        (
          not coalesce(p_tags_none, false)
          or not exists (
            select 1
            from app.symbol_tags st
            where st.workspace_id = p_workspace_id
              and st.symbol_id = b.id
          )
        )
        and not exists (
          select 1
          from unnest(coalesce(p_tags, '{}'::text[])) wanted(name)
          where not exists (
            select 1
            from app.symbol_tags st
            join app.tags t
              on t.workspace_id = st.workspace_id
             and t.id = st.tag_id
            where st.workspace_id = p_workspace_id
              and st.symbol_id = b.id
              and t.name = wanted.name
          )
        )
      else
        exists (
          select 1
          from app.symbol_tags st
          join app.tags t
            on t.workspace_id = st.workspace_id
           and t.id = st.tag_id
          where st.workspace_id = p_workspace_id
            and st.symbol_id = b.id
            and t.name = any(coalesce(p_tags, '{}'::text[]))
        )
        or (
          coalesce(p_tags_none, false)
          and not exists (
            select 1
            from app.symbol_tags st
            where st.workspace_id = p_workspace_id
              and st.symbol_id = b.id
          )
        )
    end as matches_tags
  from search_base b
  cross join settings cfg
),
filtered as (
  select c.*
  from checked c
  where c.matches_sections
    and c.matches_kinds
    and c.matches_tags
),
ordered as (
  select
    f.*,
    row_number() over (
      order by
        case
          when cfg.sort_field = 'name' and cfg.sort_dir = 'asc' then lower(f.name)
        end asc,
        case
          when cfg.sort_field = 'name' and cfg.sort_dir = 'desc' then lower(f.name)
        end desc,
        case
          when cfg.sort_field = 'updated' and cfg.sort_dir = 'asc' then f.updated_at
        end asc,
        case
          when cfg.sort_field = 'updated' and cfg.sort_dir = 'desc' then f.updated_at
        end desc,
        case
          when cfg.sort_field = 'created' and cfg.sort_dir = 'asc' then f.created_at
        end asc,
        case
          when cfg.sort_field = 'created' and cfg.sort_dir = 'desc' then f.created_at
        end desc,
        f.id asc
    ) as sort_rank
  from filtered f
  cross join settings cfg
),
paged as (
  select o.*
  from ordered o
  order by o.sort_rank
  limit (select page_limit from settings)
  offset (select page_offset from settings)
),
items as (
  select
    p.id,
    p.latex,
    p.name,
    p.aliases,
    p.kind,
    p.value,
    p.unit,
    p.notes_md,
    p.section_id,
    p.created_at,
    p.updated_at,
    p.sort_rank,
    case
      when p.section_name is not null then jsonb_build_object(
        'name', p.section_name,
        'color', p.section_color
      )
      else null
    end as section,
    coalesce(
      (
        select jsonb_agg(t.name order by t.name)
        from app.symbol_tags st
        join app.tags t
          on t.workspace_id = st.workspace_id
         and t.id = st.tag_id
        where st.workspace_id = p_workspace_id
          and st.symbol_id = p.id
      ),
      '[]'::jsonb
    ) as tags,
    coalesce(
      (
        select jsonb_agg(cs.collection_id order by cs.collection_id)
        from app.collection_symbols cs
        where cs.workspace_id = p_workspace_id
          and cs.symbol_id = p.id
      ),
      '[]'::jsonb
    ) as collection_ids
  from paged p
)
select jsonb_build_object(
  'items',
  coalesce(
    (
      select jsonb_agg(to_jsonb(i) - 'sort_rank' order by i.sort_rank)
      from items i
    ),
    '[]'::jsonb
  ),
  'total',
  (select count(*)::integer from filtered),
  'allCount',
  (select count(*)::integer from search_base),
  'facetTotals',
  jsonb_build_object(
    'sections',
    (
      select count(*)::integer
      from checked c
      where c.matches_kinds and c.matches_tags
    ),
    'kinds',
    (
      select count(*)::integer
      from checked c
      where c.matches_sections and c.matches_tags
    ),
    'tags',
    (
      select count(*)::integer
      from checked c
      where c.matches_sections and c.matches_kinds
    )
  ),
  'facets',
  jsonb_build_object(
    'sections',
    coalesce(
      (
        select jsonb_object_agg(
          f.section_name,
          jsonb_build_object('color', f.section_color, 'count', f.count)
        )
        from (
          select c.section_name, min(c.section_color) as section_color, count(*)::integer as count
          from checked c
          where c.matches_kinds
            and c.matches_tags
            and c.section_name is not null
          group by c.section_name
        ) f
      ),
      '{}'::jsonb
    ),
    'kinds',
    coalesce(
      (
        select jsonb_object_agg(k.kind, k.count)
        from (
          select c.kind::text as kind, count(*)::integer as count
          from checked c
          where c.matches_sections
            and c.matches_tags
            and c.kind is not null
          group by c.kind
        ) k
      ),
      '{}'::jsonb
    ),
    'tags',
    coalesce(
      (
        select jsonb_object_agg(tg.name, tg.count)
        from (
          select t.name, count(*)::integer as count
          from checked c
          join app.symbol_tags st
            on st.workspace_id = p_workspace_id
           and st.symbol_id = c.id
          join app.tags t
            on t.workspace_id = st.workspace_id
           and t.id = st.tag_id
          where c.matches_sections
            and c.matches_kinds
          group by t.name
        ) tg
      ),
      '{}'::jsonb
    ),
    'unassigned',
    jsonb_build_object(
      'sections',
      (
        select count(*)::integer
        from checked c
        where c.matches_kinds
          and c.matches_tags
          and c.section_name is null
      ),
      'types',
      (
        select count(*)::integer
        from checked c
        where c.matches_sections
          and c.matches_tags
          and c.kind is null
      ),
      'tags',
      (
        select count(*)::integer
        from checked c
        where c.matches_sections
          and c.matches_kinds
          and not exists (
            select 1
            from app.symbol_tags st
            where st.workspace_id = p_workspace_id
              and st.symbol_id = c.id
          )
      )
    )
  )
);
$$;

CREATE FUNCTION app.set_symbol_collections(p_symbol_id bigint, p_collection_ids bigint[] DEFAULT '{}'::bigint[]) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if (select auth.uid()) is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;

  perform private.sync_symbol_collections(p_symbol_id, p_collection_ids);
end;
$$;

CREATE FUNCTION app.set_symbol_collections_in_workspace(
  p_symbol_id bigint,
  p_target_workspace_id bigint,
  p_collection_ids bigint[] default '{}'::bigint[],
  p_section_id bigint default null,
  p_override_section boolean default false
) RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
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
      true
    );
  end if;

  perform private.sync_symbol_collections(v_target_symbol_id, v_ids);
  return v_target_symbol_id;
end;
$$;

CREATE FUNCTION private.add_workspace_owner() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if new.created_by is not null and not new.is_official then
    insert into app.workspace_members (workspace_id, user_id, role)
    values (new.id, new.created_by, 'owner')
    on conflict (workspace_id, user_id) do nothing;
  end if;
  return new;
end;
$$;

CREATE FUNCTION private.can_edit(p_workspace_id bigint) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select exists (
    select 1
    from app.workspaces w
    where w.id = p_workspace_id
      and w.deleted_at is null
      and private.is_member(p_workspace_id, 'editor')
  );
$$;

CREATE FUNCTION private.can_favorite_collection(p_collection_id bigint) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select exists (
    select 1
    from app.collections c
    where c.id = p_collection_id
      and private.collection_is_public(c.id)
      and not private.is_member(c.workspace_id)
  );
$$;

CREATE FUNCTION private.can_invite(p_workspace_id bigint) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select exists (
    select 1
    from app.workspaces w
    where w.id = p_workspace_id
      and w.deleted_at is null
      and not w.is_personal
      and not w.is_official
      and private.can_manage(p_workspace_id)
  );
$$;

CREATE FUNCTION private.can_manage(p_workspace_id bigint) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select exists (
    select 1
    from app.workspaces w
    where w.id = p_workspace_id
      and w.deleted_at is null
      and not w.is_official
      and private.is_member(p_workspace_id, 'owner')
  );
$$;

CREATE FUNCTION private.can_publish(p_workspace_id bigint) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select exists (
    select 1
    from app.workspaces w
    join app.workspace_members m on m.workspace_id = w.id
    where w.id = p_workspace_id
      and w.deleted_at is null
      and m.user_id = (select auth.uid())
      and (
        m.role = 'owner'
        or (m.role = 'editor' and w.editors_can_publish)
      )
  );
$$;

CREATE FUNCTION private.can_read_collection(p_collection_id bigint) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select exists (
    select 1
    from app.collections c
    join app.workspaces w on w.id = c.workspace_id
    where c.id = p_collection_id
      and c.deleted_at is null
      and w.deleted_at is null
      and (
        c.visibility = 'public'
        or private.is_member(c.workspace_id)
      )
  );
$$;

CREATE FUNCTION private.can_write_collection(p_collection_id bigint) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select exists (
    select 1
    from app.collections c
    where c.id = p_collection_id
      and c.deleted_at is null
      and private.can_edit(c.workspace_id)
      and (c.visibility = 'private' or private.can_publish(c.workspace_id))
  );
$$;

CREATE FUNCTION private.collection_is_public(p_collection_id bigint) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select exists (
    select 1
    from app.collections c
    join app.workspaces w on w.id = c.workspace_id
    where c.id = p_collection_id
      and c.visibility = 'public'
      and c.deleted_at is null
      and w.deleted_at is null
  );
$$;

CREATE FUNCTION private.copy_symbol_to_workspace(p_source_symbol_id bigint, p_target_workspace_id bigint, p_user_id uuid, p_section_id bigint DEFAULT NULL::bigint, p_override_section boolean DEFAULT false) RETURNS bigint
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_source app.symbols%rowtype;
  v_target_symbol_id bigint;
  v_target_section_id bigint;
  v_source_section app.sections%rowtype;
  v_tag record;
  v_target_tag_id bigint;
begin
  select s.*
  into v_source
  from app.symbols s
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
  from app.symbols s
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
      from app.sections target_sec
      where target_sec.id = p_section_id
        and target_sec.workspace_id = p_target_workspace_id;

      if v_target_section_id is null then
        raise exception 'invalid section' using errcode = '22023';
      end if;
    end if;
  elsif v_source.section_id is not null then
    select source_sec.*
    into v_source_section
    from app.sections source_sec
    where source_sec.id = v_source.section_id;

    if found then
      select target_sec.id
      into v_target_section_id
      from app.sections target_sec
      where target_sec.workspace_id = p_target_workspace_id
        and target_sec.slug = v_source_section.slug
      limit 1;

      if v_target_section_id is null then
        select target_sec.id
        into v_target_section_id
        from app.sections target_sec
        where target_sec.workspace_id = p_target_workspace_id
          and lower(target_sec.name) = lower(v_source_section.name)
        limit 1;
      end if;

      if v_target_section_id is null then
        insert into app.sections (workspace_id, name, slug, color, position)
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

  insert into app.symbols (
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
    from app.symbol_tags st
    join app.tags t on t.id = st.tag_id
    where st.symbol_id = v_source.id
  loop
    v_target_tag_id := null;

    select target_tag.id
    into v_target_tag_id
    from app.tags target_tag
    where target_tag.workspace_id = p_target_workspace_id
      and target_tag.slug = v_tag.slug
    limit 1;

    if v_target_tag_id is null then
      select target_tag.id
      into v_target_tag_id
      from app.tags target_tag
      where target_tag.workspace_id = p_target_workspace_id
        and lower(target_tag.name) = lower(v_tag.name)
      limit 1;
    end if;

    if v_target_tag_id is null then
      insert into app.tags (workspace_id, name, slug, color)
      values (p_target_workspace_id, v_tag.name, v_tag.slug, v_tag.color)
      returning id into v_target_tag_id;
    end if;

    insert into app.symbol_tags (workspace_id, symbol_id, tag_id)
    values (p_target_workspace_id, v_target_symbol_id, v_target_tag_id)
    on conflict (symbol_id, tag_id) do nothing;
  end loop;

  return v_target_symbol_id;
end;
$$;

CREATE FUNCTION private.enforce_collection_flags() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  new.is_official := coalesce(
    (select w.is_official from app.workspaces w where w.id = new.workspace_id),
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

CREATE FUNCTION private.enforce_collection_symbols_limit() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if (
    select count(*)
    from app.collection_symbols
    where collection_id = new.collection_id
  ) >= 500 then
    raise exception 'a collection can have at most 500 symbols'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

CREATE FUNCTION private.enforce_symbol_tags_limit() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if (
    select count(*)
    from app.symbol_tags
    where symbol_id = new.symbol_id
  ) >= 20 then
    raise exception 'a symbol can have at most 20 tags'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

CREATE FUNCTION private.enforce_workspace_immutability() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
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

CREATE FUNCTION private.handle_new_user() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_handle text;
  v_base text;
  v_suffix integer := 1;
begin
  insert into app.profiles (id)
  values (new.id);

  v_handle := nullif(btrim(new.raw_user_meta_data ->> 'username'), '');

  if v_handle is not null then
    if not private.is_valid_handle(v_handle) then
      raise exception 'invalid handle' using errcode = '22023';
    end if;
  else
    -- Registration without an explicit login gets a generated handle.
    v_base := lower(split_part(coalesce(new.email, ''), '@', 1));
    v_base := trim(both '-' from regexp_replace(v_base, '[^a-z0-9]+', '-', 'g'));
    if char_length(v_base) < 2 then
      v_base := 'user';
    end if;
    v_base := left(v_base, 40);
    v_handle := v_base;
    while not private.is_valid_handle(v_handle)
      or exists (
        select 1 from app.workspaces w
        where w.slug = v_handle and w.deleted_at is null
      )
    loop
      v_suffix := v_suffix + 1;
      v_handle := left(v_base, 50 - char_length(v_suffix::text) - 1)
        || '-' || v_suffix;
    end loop;
  end if;

  insert into app.workspaces (name, slug, is_personal, created_by)
  values (v_handle, v_handle, true, new.id);

  return new;
end;
$$;

CREATE FUNCTION private.handle_user_deleted() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  -- Personal spaces have no other members and go away with the account.
  -- Shared spaces stay; the last-owner trigger blocks deleting a sole owner.
  delete from app.workspaces
  where is_personal and created_by = old.id;
  return old;
end;
$$;

CREATE FUNCTION private.is_member(p_workspace_id bigint, p_min_role app.member_role DEFAULT 'viewer'::app.member_role) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select exists (
    select 1
    from app.workspace_members m
    join app.workspaces w on w.id = m.workspace_id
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

CREATE FUNCTION private.is_member_symbol(p_symbol_id bigint) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select exists (
    select 1
    from app.symbols s
    join app.workspaces w on w.id = s.workspace_id
    join app.workspace_members m
      on m.workspace_id = s.workspace_id
     and m.user_id = (select auth.uid())
    where s.id = p_symbol_id
      and s.deleted_at is null
      and w.deleted_at is null
  );
$$;

CREATE FUNCTION private.is_valid_handle(p_handle text) RETURNS boolean
    LANGUAGE sql IMMUTABLE
    SET search_path TO ''
    AS $$
  select p_handle is not null
    and char_length(p_handle) between 2 and 50
    and p_handle ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
    and p_handle <> all (array[
      'admin', 'api', 'new', 'login', 'signup', 'auth', 'settings'
    ]);
$$;

ALTER TABLE app.workspaces
  ADD CONSTRAINT workspaces_slug_valid CHECK (private.is_valid_handle(slug));

CREATE FUNCTION private.personal_workspace_id(p_user_id uuid) RETURNS bigint
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select w.id
  from app.workspaces w
  join app.workspace_members m
    on m.workspace_id = w.id
   and m.user_id = p_user_id
  where w.is_personal
    and w.deleted_at is null
  limit 1;
$$;

CREATE FUNCTION private.protect_last_owner() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if tg_op = 'DELETE' then
    if old.role <> 'owner' then
      return old;
    end if;
    -- Allow cascades when the whole workspace is being deleted.
    if not exists (select 1 from app.workspaces w where w.id = old.workspace_id) then
      return old;
    end if;
    if not exists (
      select 1
      from app.workspace_members m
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
  if not exists (select 1 from app.workspaces w where w.id = old.workspace_id) then
    return new;
  end if;
  if not exists (
    select 1
    from app.workspace_members m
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

CREATE FUNCTION private.section_is_public(p_section_id bigint) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select exists (
    select 1
    from app.symbols s
    where s.section_id = p_section_id
      and s.deleted_at is null
      and private.symbol_is_public(s.id)
  );
$$;

CREATE FUNCTION private.set_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
begin
  new.updated_at = now();
  return new;
end;
$$;

CREATE FUNCTION private.symbol_is_public(p_symbol_id bigint) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select exists (
    select 1
    from app.symbols s
    join app.collection_symbols cs on cs.symbol_id = s.id
    join app.collections c on c.id = cs.collection_id
    join app.workspaces w on w.id = c.workspace_id
    where s.id = p_symbol_id
      and s.deleted_at is null
      and c.visibility = 'public'
      and c.deleted_at is null
      and w.deleted_at is null
  );
$$;

CREATE FUNCTION private.sync_symbol_collections(p_symbol_id bigint, p_collection_ids bigint[]) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_workspace_id bigint;
  v_ids bigint[];
  v_valid_count integer;
begin
  select s.workspace_id
  into v_workspace_id
  from app.symbols s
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
  from app.collections c
  where c.id = any(v_ids)
    and c.workspace_id = v_workspace_id
    and c.deleted_at is null
    and private.can_write_collection(c.id);

  if v_valid_count <> coalesce(array_length(v_ids, 1), 0) then
    raise exception 'invalid collection' using errcode = '42501';
  end if;

  delete from app.collection_symbols cs
  where cs.symbol_id = p_symbol_id
    and cs.workspace_id = v_workspace_id
    and not (cs.collection_id = any(v_ids));

  insert into app.collection_symbols (
    workspace_id, collection_id, symbol_id, position
  )
  select
    v_workspace_id,
    c.id,
    p_symbol_id,
    coalesce(
      (
        select max(cs.position) + 1
        from app.collection_symbols cs
        where cs.collection_id = c.id
      ),
      0
    )
  from unnest(v_ids) as selected(id)
  join app.collections c on c.id = selected.id
  where not exists (
    select 1
    from app.collection_symbols cs
    where cs.collection_id = c.id
      and cs.symbol_id = p_symbol_id
  );
end;
$$;

CREATE FUNCTION private.tag_is_public(p_tag_id bigint) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select exists (
    select 1
    from app.symbol_tags st
    join app.symbols s on s.id = st.symbol_id
    where st.tag_id = p_tag_id
      and s.deleted_at is null
      and private.symbol_is_public(s.id)
  );
$$;

CREATE FUNCTION private.workspace_is_public(p_workspace_id bigint) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select exists (
    select 1
    from app.collections c
    join app.workspaces w on w.id = c.workspace_id
    where c.workspace_id = p_workspace_id
      and c.visibility = 'public'
      and c.deleted_at is null
      and w.deleted_at is null
  );
$$;

SET default_tablespace = '';

SET default_table_access_method = heap;

-- TRIGGERS

CREATE TRIGGER collection_symbols_limit BEFORE INSERT ON app.collection_symbols FOR EACH ROW EXECUTE FUNCTION private.enforce_collection_symbols_limit();

CREATE TRIGGER collections_enforce_flags BEFORE INSERT OR UPDATE ON app.collections FOR EACH ROW EXECUTE FUNCTION private.enforce_collection_flags();

CREATE TRIGGER collections_set_updated_at BEFORE UPDATE ON app.collections FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER profiles_set_updated_at BEFORE UPDATE ON app.profiles FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER sections_set_updated_at BEFORE UPDATE ON app.sections FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER symbol_tags_limit BEFORE INSERT ON app.symbol_tags FOR EACH ROW EXECUTE FUNCTION private.enforce_symbol_tags_limit();

CREATE TRIGGER symbols_set_updated_at BEFORE UPDATE ON app.symbols FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER tags_set_updated_at BEFORE UPDATE ON app.tags FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER workspace_members_protect_last_owner BEFORE DELETE OR UPDATE ON app.workspace_members FOR EACH ROW EXECUTE FUNCTION private.protect_last_owner();

CREATE TRIGGER workspaces_add_owner AFTER INSERT ON app.workspaces FOR EACH ROW EXECUTE FUNCTION private.add_workspace_owner();

CREATE TRIGGER workspaces_enforce_immutability BEFORE UPDATE ON app.workspaces FOR EACH ROW EXECUTE FUNCTION private.enforce_workspace_immutability();

CREATE TRIGGER workspaces_set_updated_at BEFORE UPDATE ON app.workspaces FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

-- ROW LEVEL SECURITY

ALTER TABLE app.collection_stars ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.collection_symbols ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.collections ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.profiles ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.sections ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.symbol_tags ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.symbols ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.tags ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.workspace_invites ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.workspace_members ENABLE ROW LEVEL SECURITY;

ALTER TABLE app.workspaces ENABLE ROW LEVEL SECURITY;

-- POLICIES

CREATE POLICY collection_stars_delete_own ON app.collection_stars FOR DELETE TO authenticated USING ((( SELECT auth.uid() AS uid) = user_id));

CREATE POLICY collection_stars_insert_own ON app.collection_stars FOR INSERT TO authenticated WITH CHECK (((( SELECT auth.uid() AS uid) = user_id) AND ( SELECT private.can_favorite_collection(collection_stars.collection_id) AS can_favorite_collection)));

CREATE POLICY collection_stars_select_own ON app.collection_stars FOR SELECT TO authenticated USING ((( SELECT auth.uid() AS uid) = user_id));

CREATE POLICY collection_symbols_delete_editor ON app.collection_symbols FOR DELETE TO authenticated USING (( SELECT private.can_write_collection(collection_symbols.collection_id) AS can_write_collection));

CREATE POLICY collection_symbols_insert_editor ON app.collection_symbols FOR INSERT TO authenticated WITH CHECK (( SELECT private.can_write_collection(collection_symbols.collection_id) AS can_write_collection));

CREATE POLICY collection_symbols_select_authenticated ON app.collection_symbols FOR SELECT TO authenticated USING ((( SELECT private.is_member(collection_symbols.workspace_id) AS is_member) OR (( SELECT private.collection_is_public(collection_symbols.collection_id) AS collection_is_public) AND ( SELECT private.symbol_is_public(collection_symbols.symbol_id) AS symbol_is_public))));

CREATE POLICY collection_symbols_select_public ON app.collection_symbols FOR SELECT TO anon USING ((( SELECT private.collection_is_public(collection_symbols.collection_id) AS collection_is_public) AND ( SELECT private.symbol_is_public(collection_symbols.symbol_id) AS symbol_is_public)));

CREATE POLICY collection_symbols_update_editor ON app.collection_symbols FOR UPDATE TO authenticated USING (( SELECT private.can_write_collection(collection_symbols.collection_id) AS can_write_collection)) WITH CHECK (( SELECT private.can_write_collection(collection_symbols.collection_id) AS can_write_collection));

CREATE POLICY collections_insert_editor ON app.collections FOR INSERT TO authenticated WITH CHECK ((( SELECT private.can_edit(collections.workspace_id) AS can_edit) AND (created_by = ( SELECT auth.uid() AS uid)) AND (deleted_at IS NULL) AND ((visibility = 'private'::app.collection_visibility) OR ( SELECT private.can_publish(collections.workspace_id) AS can_publish))));

CREATE POLICY collections_select_authenticated ON app.collections FOR SELECT TO authenticated USING ((( SELECT private.is_member(collections.workspace_id) AS is_member) OR ( SELECT private.collection_is_public(collections.id) AS collection_is_public)));

CREATE POLICY collections_select_public ON app.collections FOR SELECT TO anon USING (( SELECT private.collection_is_public(collections.id) AS collection_is_public));

CREATE POLICY collections_update_editor ON app.collections FOR UPDATE TO authenticated USING ((( SELECT private.can_edit(collections.workspace_id) AS can_edit) AND ((visibility = 'private'::app.collection_visibility) OR ( SELECT private.can_publish(collections.workspace_id) AS can_publish)))) WITH CHECK ((( SELECT private.can_edit(collections.workspace_id) AS can_edit) AND ((visibility = 'private'::app.collection_visibility) OR ( SELECT private.can_publish(collections.workspace_id) AS can_publish))));

CREATE POLICY profiles_select_all ON app.profiles FOR SELECT TO authenticated, anon USING (true);

CREATE POLICY profiles_update_own ON app.profiles FOR UPDATE TO authenticated USING ((( SELECT auth.uid() AS uid) = id)) WITH CHECK ((( SELECT auth.uid() AS uid) = id));

CREATE POLICY sections_delete_editor ON app.sections FOR DELETE TO authenticated USING (( SELECT private.can_edit(sections.workspace_id) AS can_edit));

CREATE POLICY sections_insert_editor ON app.sections FOR INSERT TO authenticated WITH CHECK (( SELECT private.can_edit(sections.workspace_id) AS can_edit));

CREATE POLICY sections_select_member ON app.sections FOR SELECT TO authenticated USING ((( SELECT private.is_member(sections.workspace_id) AS is_member) OR ( SELECT private.section_is_public(sections.id) AS section_is_public)));

CREATE POLICY sections_select_public ON app.sections FOR SELECT TO anon USING (( SELECT private.section_is_public(sections.id) AS section_is_public));

CREATE POLICY sections_update_editor ON app.sections FOR UPDATE TO authenticated USING (( SELECT private.can_edit(sections.workspace_id) AS can_edit)) WITH CHECK (( SELECT private.can_edit(sections.workspace_id) AS can_edit));

CREATE POLICY symbol_tags_delete_editor ON app.symbol_tags FOR DELETE TO authenticated USING (( SELECT private.can_edit(symbol_tags.workspace_id) AS can_edit));

CREATE POLICY symbol_tags_insert_editor ON app.symbol_tags FOR INSERT TO authenticated WITH CHECK (( SELECT private.can_edit(symbol_tags.workspace_id) AS can_edit));

CREATE POLICY symbol_tags_select_member ON app.symbol_tags FOR SELECT TO authenticated USING ((( SELECT private.is_member(symbol_tags.workspace_id) AS is_member) OR ( SELECT private.symbol_is_public(symbol_tags.symbol_id) AS symbol_is_public)));

CREATE POLICY symbol_tags_select_public ON app.symbol_tags FOR SELECT TO anon USING (( SELECT private.symbol_is_public(symbol_tags.symbol_id) AS symbol_is_public));

CREATE POLICY symbols_insert_editor ON app.symbols FOR INSERT TO authenticated WITH CHECK ((( SELECT private.can_edit(symbols.workspace_id) AS can_edit) AND (created_by = ( SELECT auth.uid() AS uid))));

CREATE POLICY symbols_select_member ON app.symbols FOR SELECT TO authenticated USING ((( SELECT private.is_member(symbols.workspace_id) AS is_member) OR ( SELECT private.symbol_is_public(symbols.id) AS symbol_is_public)));

CREATE POLICY symbols_select_public ON app.symbols FOR SELECT TO anon USING (( SELECT private.symbol_is_public(symbols.id) AS symbol_is_public));

CREATE POLICY symbols_update_editor ON app.symbols FOR UPDATE TO authenticated USING (( SELECT private.can_edit(symbols.workspace_id) AS can_edit)) WITH CHECK (( SELECT private.can_edit(symbols.workspace_id) AS can_edit));

CREATE POLICY tags_delete_editor ON app.tags FOR DELETE TO authenticated USING (( SELECT private.can_edit(tags.workspace_id) AS can_edit));

CREATE POLICY tags_insert_editor ON app.tags FOR INSERT TO authenticated WITH CHECK (( SELECT private.can_edit(tags.workspace_id) AS can_edit));

CREATE POLICY tags_select_member ON app.tags FOR SELECT TO authenticated USING ((( SELECT private.is_member(tags.workspace_id) AS is_member) OR ( SELECT private.tag_is_public(tags.id) AS tag_is_public)));

CREATE POLICY tags_select_public ON app.tags FOR SELECT TO anon USING (( SELECT private.tag_is_public(tags.id) AS tag_is_public));

CREATE POLICY tags_update_editor ON app.tags FOR UPDATE TO authenticated USING (( SELECT private.can_edit(tags.workspace_id) AS can_edit)) WITH CHECK (( SELECT private.can_edit(tags.workspace_id) AS can_edit));

CREATE POLICY workspace_invites_delete_invitee ON app.workspace_invites FOR DELETE TO authenticated USING ((( SELECT auth.uid() AS uid) = invitee_id));

CREATE POLICY workspace_invites_delete_owner ON app.workspace_invites FOR DELETE TO authenticated USING (( SELECT private.can_invite(workspace_invites.workspace_id) AS can_invite));

CREATE POLICY workspace_invites_insert_owner ON app.workspace_invites FOR INSERT TO authenticated WITH CHECK ((( SELECT private.can_invite(workspace_invites.workspace_id) AS can_invite) AND (invited_by = ( SELECT auth.uid() AS uid)) AND (invitee_id <> ( SELECT auth.uid() AS uid)) AND (NOT (EXISTS ( SELECT 1
   FROM app.workspace_members m
  WHERE ((m.workspace_id = workspace_invites.workspace_id) AND (m.user_id = workspace_invites.invitee_id)))))));

CREATE POLICY workspace_invites_select_invitee ON app.workspace_invites FOR SELECT TO authenticated USING ((( SELECT auth.uid() AS uid) = invitee_id));

CREATE POLICY workspace_invites_select_owner ON app.workspace_invites FOR SELECT TO authenticated USING (( SELECT private.can_invite(workspace_invites.workspace_id) AS can_invite));

CREATE POLICY workspace_members_delete_owner ON app.workspace_members FOR DELETE TO authenticated USING (( SELECT private.can_manage(workspace_members.workspace_id) AS can_manage));

CREATE POLICY workspace_members_delete_self ON app.workspace_members FOR DELETE TO authenticated USING (((user_id = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM app.workspaces w
  WHERE ((w.id = workspace_members.workspace_id) AND (NOT w.is_personal) AND (NOT w.is_official) AND (w.deleted_at IS NULL))))));

CREATE POLICY workspace_members_insert_owner ON app.workspace_members FOR INSERT TO authenticated WITH CHECK (( SELECT private.can_manage(workspace_members.workspace_id) AS can_manage));

CREATE POLICY workspace_members_select_member ON app.workspace_members FOR SELECT TO authenticated USING (( SELECT private.is_member(workspace_members.workspace_id) AS is_member));

CREATE POLICY workspace_members_update_owner ON app.workspace_members FOR UPDATE TO authenticated USING (( SELECT private.can_manage(workspace_members.workspace_id) AS can_manage)) WITH CHECK (( SELECT private.can_manage(workspace_members.workspace_id) AS can_manage));

CREATE POLICY workspaces_insert_own ON app.workspaces FOR INSERT TO authenticated WITH CHECK (((created_by = ( SELECT auth.uid() AS uid)) AND (NOT is_personal) AND (NOT is_official) AND (deleted_at IS NULL)));

CREATE POLICY workspaces_select_invited ON app.workspaces FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM app.workspace_invites i
  WHERE ((i.workspace_id = workspaces.id) AND (i.invitee_id = ( SELECT auth.uid() AS uid))))));

CREATE POLICY workspaces_select_member ON app.workspaces FOR SELECT TO authenticated USING ((( SELECT private.is_member(workspaces.id) AS is_member) OR ( SELECT private.workspace_is_public(workspaces.id) AS workspace_is_public)));

CREATE POLICY workspaces_select_official ON app.workspaces FOR SELECT TO authenticated USING ((is_official AND (deleted_at IS NULL)));

CREATE POLICY workspaces_select_public ON app.workspaces FOR SELECT TO anon USING (( SELECT private.workspace_is_public(workspaces.id) AS workspace_is_public));

CREATE POLICY workspaces_update_owner ON app.workspaces FOR UPDATE TO authenticated USING (( SELECT private.can_manage(workspaces.id) AS can_manage)) WITH CHECK (( SELECT private.can_manage(workspaces.id) AS can_manage));

-- GRANTS

GRANT USAGE ON SCHEMA app TO anon;
GRANT USAGE ON SCHEMA app TO authenticated;
GRANT USAGE ON SCHEMA app TO service_role;

GRANT USAGE ON SCHEMA private TO anon;
GRANT USAGE ON SCHEMA private TO authenticated;
GRANT USAGE ON SCHEMA private TO service_role;

REVOKE ALL ON FUNCTION app.accept_workspace_invite(p_invite_id bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION app.accept_workspace_invite(p_invite_id bigint) TO authenticated;
GRANT ALL ON FUNCTION app.accept_workspace_invite(p_invite_id bigint) TO service_role;

REVOKE ALL ON FUNCTION app.delete_workspace(p_workspace_id bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION app.delete_workspace(p_workspace_id bigint) TO authenticated;
GRANT ALL ON FUNCTION app.delete_workspace(p_workspace_id bigint) TO service_role;

REVOKE ALL ON FUNCTION app.find_user_by_username(p_username text) FROM PUBLIC;
GRANT ALL ON FUNCTION app.find_user_by_username(p_username text) TO authenticated;
GRANT ALL ON FUNCTION app.find_user_by_username(p_username text) TO service_role;

REVOKE ALL ON FUNCTION app.fork_collection(p_collection_id bigint, p_target_workspace_id bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION app.fork_collection(p_collection_id bigint, p_target_workspace_id bigint) TO authenticated;
GRANT ALL ON FUNCTION app.fork_collection(p_collection_id bigint, p_target_workspace_id bigint) TO service_role;

REVOKE ALL ON FUNCTION app.get_usernames(p_user_ids uuid[]) FROM PUBLIC;
GRANT ALL ON FUNCTION app.get_usernames(p_user_ids uuid[]) TO authenticated;
GRANT ALL ON FUNCTION app.get_usernames(p_user_ids uuid[]) TO service_role;

REVOKE ALL ON FUNCTION app.import_public_symbol(p_symbol_id bigint, p_collection_ids bigint[], p_section_id bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION app.import_public_symbol(p_symbol_id bigint, p_collection_ids bigint[], p_section_id bigint) TO authenticated;
GRANT ALL ON FUNCTION app.import_public_symbol(p_symbol_id bigint, p_collection_ids bigint[], p_section_id bigint) TO service_role;

REVOKE ALL ON FUNCTION app.is_handle_available(p_handle text) FROM PUBLIC;
GRANT ALL ON FUNCTION app.is_handle_available(p_handle text) TO anon;
GRANT ALL ON FUNCTION app.is_handle_available(p_handle text) TO authenticated;
GRANT ALL ON FUNCTION app.is_handle_available(p_handle text) TO service_role;

REVOKE ALL ON FUNCTION app.search_workspace_symbols(p_workspace_id bigint, p_q text, p_sections text[], p_kinds text[], p_tags text[], p_tags_all boolean, p_sections_none boolean, p_kinds_none boolean, p_tags_none boolean, p_sort text, p_dir text, p_limit integer, p_offset integer) FROM PUBLIC;
GRANT ALL ON FUNCTION app.search_workspace_symbols(p_workspace_id bigint, p_q text, p_sections text[], p_kinds text[], p_tags text[], p_tags_all boolean, p_sections_none boolean, p_kinds_none boolean, p_tags_none boolean, p_sort text, p_dir text, p_limit integer, p_offset integer) TO authenticated;
GRANT ALL ON FUNCTION app.search_workspace_symbols(p_workspace_id bigint, p_q text, p_sections text[], p_kinds text[], p_tags text[], p_tags_all boolean, p_sections_none boolean, p_kinds_none boolean, p_tags_none boolean, p_sort text, p_dir text, p_limit integer, p_offset integer) TO service_role;

REVOKE ALL ON FUNCTION app.set_symbol_collections(p_symbol_id bigint, p_collection_ids bigint[]) FROM PUBLIC;
GRANT ALL ON FUNCTION app.set_symbol_collections(p_symbol_id bigint, p_collection_ids bigint[]) TO authenticated;
GRANT ALL ON FUNCTION app.set_symbol_collections(p_symbol_id bigint, p_collection_ids bigint[]) TO service_role;

REVOKE ALL ON FUNCTION app.set_symbol_collections_in_workspace(p_symbol_id bigint, p_target_workspace_id bigint, p_collection_ids bigint[], p_section_id bigint, p_override_section boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION app.set_symbol_collections_in_workspace(p_symbol_id bigint, p_target_workspace_id bigint, p_collection_ids bigint[], p_section_id bigint, p_override_section boolean) TO authenticated;
GRANT ALL ON FUNCTION app.set_symbol_collections_in_workspace(p_symbol_id bigint, p_target_workspace_id bigint, p_collection_ids bigint[], p_section_id bigint, p_override_section boolean) TO service_role;

REVOKE ALL ON FUNCTION private.add_workspace_owner() FROM PUBLIC;
GRANT ALL ON FUNCTION private.add_workspace_owner() TO authenticated;
GRANT ALL ON FUNCTION private.add_workspace_owner() TO service_role;

REVOKE ALL ON FUNCTION private.can_edit(p_workspace_id bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION private.can_edit(p_workspace_id bigint) TO authenticated;
GRANT ALL ON FUNCTION private.can_edit(p_workspace_id bigint) TO service_role;

REVOKE ALL ON FUNCTION private.can_favorite_collection(p_collection_id bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION private.can_favorite_collection(p_collection_id bigint) TO authenticated;
GRANT ALL ON FUNCTION private.can_favorite_collection(p_collection_id bigint) TO service_role;

REVOKE ALL ON FUNCTION private.can_invite(p_workspace_id bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION private.can_invite(p_workspace_id bigint) TO authenticated;
GRANT ALL ON FUNCTION private.can_invite(p_workspace_id bigint) TO service_role;

REVOKE ALL ON FUNCTION private.can_manage(p_workspace_id bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION private.can_manage(p_workspace_id bigint) TO authenticated;
GRANT ALL ON FUNCTION private.can_manage(p_workspace_id bigint) TO service_role;

REVOKE ALL ON FUNCTION private.can_publish(p_workspace_id bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION private.can_publish(p_workspace_id bigint) TO authenticated;
GRANT ALL ON FUNCTION private.can_publish(p_workspace_id bigint) TO service_role;

REVOKE ALL ON FUNCTION private.can_read_collection(p_collection_id bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION private.can_read_collection(p_collection_id bigint) TO authenticated;
GRANT ALL ON FUNCTION private.can_read_collection(p_collection_id bigint) TO service_role;

REVOKE ALL ON FUNCTION private.can_write_collection(p_collection_id bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION private.can_write_collection(p_collection_id bigint) TO authenticated;
GRANT ALL ON FUNCTION private.can_write_collection(p_collection_id bigint) TO service_role;

REVOKE ALL ON FUNCTION private.collection_is_public(p_collection_id bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION private.collection_is_public(p_collection_id bigint) TO anon;
GRANT ALL ON FUNCTION private.collection_is_public(p_collection_id bigint) TO authenticated;
GRANT ALL ON FUNCTION private.collection_is_public(p_collection_id bigint) TO service_role;

REVOKE ALL ON FUNCTION private.copy_symbol_to_workspace(p_source_symbol_id bigint, p_target_workspace_id bigint, p_user_id uuid, p_section_id bigint, p_override_section boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION private.copy_symbol_to_workspace(p_source_symbol_id bigint, p_target_workspace_id bigint, p_user_id uuid, p_section_id bigint, p_override_section boolean) TO service_role;

REVOKE ALL ON FUNCTION private.enforce_collection_flags() FROM PUBLIC;
GRANT ALL ON FUNCTION private.enforce_collection_flags() TO authenticated;
GRANT ALL ON FUNCTION private.enforce_collection_flags() TO service_role;

REVOKE ALL ON FUNCTION private.enforce_collection_symbols_limit() FROM PUBLIC;
GRANT ALL ON FUNCTION private.enforce_collection_symbols_limit() TO authenticated;
GRANT ALL ON FUNCTION private.enforce_collection_symbols_limit() TO service_role;

REVOKE ALL ON FUNCTION private.enforce_symbol_tags_limit() FROM PUBLIC;
GRANT ALL ON FUNCTION private.enforce_symbol_tags_limit() TO authenticated;
GRANT ALL ON FUNCTION private.enforce_symbol_tags_limit() TO service_role;

REVOKE ALL ON FUNCTION private.enforce_workspace_immutability() FROM PUBLIC;
GRANT ALL ON FUNCTION private.enforce_workspace_immutability() TO authenticated;
GRANT ALL ON FUNCTION private.enforce_workspace_immutability() TO service_role;

REVOKE ALL ON FUNCTION private.handle_new_user() FROM PUBLIC;
GRANT ALL ON FUNCTION private.handle_new_user() TO supabase_auth_admin;

REVOKE ALL ON FUNCTION private.handle_user_deleted() FROM PUBLIC;
GRANT ALL ON FUNCTION private.handle_user_deleted() TO supabase_auth_admin;

REVOKE ALL ON FUNCTION private.is_member(p_workspace_id bigint, p_min_role app.member_role) FROM PUBLIC;
GRANT ALL ON FUNCTION private.is_member(p_workspace_id bigint, p_min_role app.member_role) TO anon;
GRANT ALL ON FUNCTION private.is_member(p_workspace_id bigint, p_min_role app.member_role) TO authenticated;
GRANT ALL ON FUNCTION private.is_member(p_workspace_id bigint, p_min_role app.member_role) TO service_role;

REVOKE ALL ON FUNCTION private.is_member_symbol(p_symbol_id bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION private.is_member_symbol(p_symbol_id bigint) TO authenticated;
GRANT ALL ON FUNCTION private.is_member_symbol(p_symbol_id bigint) TO service_role;

REVOKE ALL ON FUNCTION private.is_valid_handle(p_handle text) FROM PUBLIC;
GRANT ALL ON FUNCTION private.is_valid_handle(p_handle text) TO authenticated;
GRANT ALL ON FUNCTION private.is_valid_handle(p_handle text) TO service_role;

REVOKE ALL ON FUNCTION private.personal_workspace_id(p_user_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION private.personal_workspace_id(p_user_id uuid) TO service_role;

REVOKE ALL ON FUNCTION private.protect_last_owner() FROM PUBLIC;
GRANT ALL ON FUNCTION private.protect_last_owner() TO authenticated;
GRANT ALL ON FUNCTION private.protect_last_owner() TO service_role;

REVOKE ALL ON FUNCTION private.section_is_public(p_section_id bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION private.section_is_public(p_section_id bigint) TO anon;
GRANT ALL ON FUNCTION private.section_is_public(p_section_id bigint) TO authenticated;
GRANT ALL ON FUNCTION private.section_is_public(p_section_id bigint) TO service_role;

REVOKE ALL ON FUNCTION private.set_updated_at() FROM PUBLIC;
GRANT ALL ON FUNCTION private.set_updated_at() TO anon;
GRANT ALL ON FUNCTION private.set_updated_at() TO authenticated;
GRANT ALL ON FUNCTION private.set_updated_at() TO service_role;

REVOKE ALL ON FUNCTION private.symbol_is_public(p_symbol_id bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION private.symbol_is_public(p_symbol_id bigint) TO anon;
GRANT ALL ON FUNCTION private.symbol_is_public(p_symbol_id bigint) TO authenticated;
GRANT ALL ON FUNCTION private.symbol_is_public(p_symbol_id bigint) TO service_role;

REVOKE ALL ON FUNCTION private.sync_symbol_collections(p_symbol_id bigint, p_collection_ids bigint[]) FROM PUBLIC;
GRANT ALL ON FUNCTION private.sync_symbol_collections(p_symbol_id bigint, p_collection_ids bigint[]) TO service_role;

REVOKE ALL ON FUNCTION private.tag_is_public(p_tag_id bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION private.tag_is_public(p_tag_id bigint) TO anon;
GRANT ALL ON FUNCTION private.tag_is_public(p_tag_id bigint) TO authenticated;
GRANT ALL ON FUNCTION private.tag_is_public(p_tag_id bigint) TO service_role;

REVOKE ALL ON FUNCTION private.workspace_is_public(p_workspace_id bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION private.workspace_is_public(p_workspace_id bigint) TO anon;
GRANT ALL ON FUNCTION private.workspace_is_public(p_workspace_id bigint) TO authenticated;
GRANT ALL ON FUNCTION private.workspace_is_public(p_workspace_id bigint) TO service_role;

GRANT ALL ON TABLE app.collection_stars TO service_role;
GRANT SELECT,DELETE ON TABLE app.collection_stars TO authenticated;

GRANT INSERT(collection_id) ON TABLE app.collection_stars TO authenticated;

GRANT ALL ON TABLE app.collection_symbols TO service_role;
GRANT SELECT ON TABLE app.collection_symbols TO anon;
GRANT SELECT,DELETE ON TABLE app.collection_symbols TO authenticated;

GRANT INSERT(workspace_id) ON TABLE app.collection_symbols TO authenticated;

GRANT INSERT(collection_id) ON TABLE app.collection_symbols TO authenticated;

GRANT INSERT(symbol_id) ON TABLE app.collection_symbols TO authenticated;

GRANT INSERT("position"),UPDATE("position") ON TABLE app.collection_symbols TO authenticated;

GRANT ALL ON TABLE app.collections TO service_role;
GRANT SELECT ON TABLE app.collections TO anon;
GRANT SELECT ON TABLE app.collections TO authenticated;

GRANT INSERT(workspace_id) ON TABLE app.collections TO authenticated;

GRANT INSERT(name),UPDATE(name) ON TABLE app.collections TO authenticated;

GRANT INSERT(slug),UPDATE(slug) ON TABLE app.collections TO authenticated;

GRANT INSERT(description),UPDATE(description) ON TABLE app.collections TO authenticated;

GRANT INSERT(visibility),UPDATE(visibility) ON TABLE app.collections TO authenticated;

GRANT UPDATE(deleted_at) ON TABLE app.collections TO authenticated;

GRANT ALL ON SEQUENCE app.collections_id_seq TO anon;
GRANT ALL ON SEQUENCE app.collections_id_seq TO authenticated;
GRANT ALL ON SEQUENCE app.collections_id_seq TO service_role;

GRANT ALL ON TABLE app.profiles TO service_role;
GRANT SELECT ON TABLE app.profiles TO anon;
GRANT SELECT ON TABLE app.profiles TO authenticated;

GRANT UPDATE(avatar_url) ON TABLE app.profiles TO authenticated;

GRANT UPDATE(locale) ON TABLE app.profiles TO authenticated;

GRANT UPDATE(theme) ON TABLE app.profiles TO authenticated;

GRANT UPDATE(default_view) ON TABLE app.profiles TO authenticated;

GRANT ALL ON TABLE app.sections TO service_role;
GRANT SELECT,DELETE ON TABLE app.sections TO authenticated;
GRANT SELECT ON TABLE app.sections TO anon;

GRANT INSERT(workspace_id) ON TABLE app.sections TO authenticated;

GRANT INSERT(name),UPDATE(name) ON TABLE app.sections TO authenticated;

GRANT INSERT(slug),UPDATE(slug) ON TABLE app.sections TO authenticated;

GRANT INSERT(color),UPDATE(color) ON TABLE app.sections TO authenticated;

GRANT INSERT("position"),UPDATE("position") ON TABLE app.sections TO authenticated;

GRANT ALL ON SEQUENCE app.sections_id_seq TO anon;
GRANT ALL ON SEQUENCE app.sections_id_seq TO authenticated;
GRANT ALL ON SEQUENCE app.sections_id_seq TO service_role;

GRANT ALL ON TABLE app.symbol_tags TO service_role;
GRANT SELECT,DELETE ON TABLE app.symbol_tags TO authenticated;
GRANT SELECT ON TABLE app.symbol_tags TO anon;

GRANT INSERT(workspace_id) ON TABLE app.symbol_tags TO authenticated;

GRANT INSERT(symbol_id) ON TABLE app.symbol_tags TO authenticated;

GRANT INSERT(tag_id) ON TABLE app.symbol_tags TO authenticated;

GRANT ALL ON TABLE app.symbols TO service_role;
GRANT SELECT ON TABLE app.symbols TO authenticated;
GRANT SELECT ON TABLE app.symbols TO anon;

GRANT INSERT(workspace_id) ON TABLE app.symbols TO authenticated;

GRANT INSERT(latex),UPDATE(latex) ON TABLE app.symbols TO authenticated;

GRANT INSERT(name),UPDATE(name) ON TABLE app.symbols TO authenticated;

GRANT INSERT(aliases),UPDATE(aliases) ON TABLE app.symbols TO authenticated;

GRANT INSERT(section_id),UPDATE(section_id) ON TABLE app.symbols TO authenticated;

GRANT INSERT(kind),UPDATE(kind) ON TABLE app.symbols TO authenticated;

GRANT INSERT(value),UPDATE(value) ON TABLE app.symbols TO authenticated;

GRANT INSERT(unit),UPDATE(unit) ON TABLE app.symbols TO authenticated;

GRANT INSERT(notes_md),UPDATE(notes_md) ON TABLE app.symbols TO authenticated;

GRANT INSERT(metadata),UPDATE(metadata) ON TABLE app.symbols TO authenticated;

GRANT UPDATE(deleted_at) ON TABLE app.symbols TO authenticated;

GRANT ALL ON SEQUENCE app.symbols_id_seq TO anon;
GRANT ALL ON SEQUENCE app.symbols_id_seq TO authenticated;
GRANT ALL ON SEQUENCE app.symbols_id_seq TO service_role;

GRANT ALL ON TABLE app.tags TO service_role;
GRANT SELECT,DELETE ON TABLE app.tags TO authenticated;
GRANT SELECT ON TABLE app.tags TO anon;

GRANT INSERT(workspace_id) ON TABLE app.tags TO authenticated;

GRANT INSERT(name),UPDATE(name) ON TABLE app.tags TO authenticated;

GRANT INSERT(slug),UPDATE(slug) ON TABLE app.tags TO authenticated;

GRANT INSERT(color),UPDATE(color) ON TABLE app.tags TO authenticated;

GRANT ALL ON SEQUENCE app.tags_id_seq TO anon;
GRANT ALL ON SEQUENCE app.tags_id_seq TO authenticated;
GRANT ALL ON SEQUENCE app.tags_id_seq TO service_role;

GRANT ALL ON TABLE app.workspace_invites TO service_role;
GRANT SELECT,DELETE ON TABLE app.workspace_invites TO authenticated;

GRANT INSERT(workspace_id) ON TABLE app.workspace_invites TO authenticated;

GRANT INSERT(invitee_id) ON TABLE app.workspace_invites TO authenticated;

GRANT INSERT(role) ON TABLE app.workspace_invites TO authenticated;

GRANT ALL ON SEQUENCE app.workspace_invites_id_seq TO anon;
GRANT ALL ON SEQUENCE app.workspace_invites_id_seq TO authenticated;
GRANT ALL ON SEQUENCE app.workspace_invites_id_seq TO service_role;

GRANT ALL ON TABLE app.workspace_members TO service_role;
GRANT SELECT,DELETE ON TABLE app.workspace_members TO authenticated;

GRANT INSERT(workspace_id) ON TABLE app.workspace_members TO authenticated;

GRANT INSERT(user_id) ON TABLE app.workspace_members TO authenticated;

GRANT INSERT(role),UPDATE(role) ON TABLE app.workspace_members TO authenticated;

GRANT ALL ON TABLE app.workspaces TO service_role;
GRANT SELECT ON TABLE app.workspaces TO anon;
GRANT SELECT ON TABLE app.workspaces TO authenticated;

GRANT INSERT(name),UPDATE(name) ON TABLE app.workspaces TO authenticated;

GRANT INSERT(slug),UPDATE(slug) ON TABLE app.workspaces TO authenticated;

GRANT UPDATE(editors_can_publish) ON TABLE app.workspaces TO authenticated;

GRANT UPDATE(katex_macros) ON TABLE app.workspaces TO authenticated;

GRANT INSERT(description),UPDATE(description) ON TABLE app.workspaces TO authenticated;

GRANT ALL ON SEQUENCE app.workspaces_id_seq TO anon;
GRANT ALL ON SEQUENCE app.workspaces_id_seq TO authenticated;
GRANT ALL ON SEQUENCE app.workspaces_id_seq TO service_role;

-- Official workspace managed only by service_role / migrations.
insert into app.workspaces (name, slug, is_official, is_personal, created_by)
values ('Constanta', 'official', true, false, null);

-- Auth triggers
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create trigger on_auth_user_deleting
  before delete on auth.users
  for each row execute function private.handle_user_deleted();

