-- A handle is shared between logins and workspace addresses.
-- Every personal workspace slug is its owner's login.

create function private.is_valid_handle(p_handle text) returns boolean
    language sql immutable
    set search_path = ''
    as $$
  select p_handle is not null
    and char_length(p_handle) between 2 and 50
    and p_handle ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
    and p_handle <> all (array[
      'admin', 'api', 'new', 'login', 'signup', 'auth', 'settings'
    ]);
$$;

revoke all on function private.is_valid_handle(text) from public;
grant execute on function private.is_valid_handle(text) to authenticated, service_role;

alter table app.workspaces
  add column description text not null default '';

alter table app.workspaces
  add constraint workspaces_description_len check (char_length(description) <= 2000);

grant insert(description), update(description) on table app.workspaces to authenticated;

alter table app.workspaces
  drop constraint workspaces_slug_format,
  drop constraint workspaces_slug_reserved;

alter table app.workspaces
  add constraint workspaces_slug_valid check (private.is_valid_handle(slug));

alter table app.profiles
  drop constraint profiles_username_len,
  drop constraint profiles_username_trimmed;

drop index app.profiles_username_lower_uidx;

alter table app.profiles
  drop column username;

create function app.is_handle_available(p_handle text) returns boolean
    language sql stable security definer
    set search_path = ''
    as $$
  select private.is_valid_handle(p_handle)
    and not exists (
      select 1
      from app.workspaces w
      where w.slug = p_handle
        and w.deleted_at is null
    );
$$;

create function app.find_user_by_username(p_username text) returns uuid
    language sql stable security definer
    set search_path = ''
    as $$
  select w.created_by
  from app.workspaces w
  where w.slug = p_username
    and w.is_personal
    and w.deleted_at is null
  limit 1;
$$;

create function app.get_usernames(p_user_ids uuid[])
returns table (user_id uuid, username text)
    language sql stable security definer
    set search_path = ''
    as $$
  select w.created_by, w.slug
  from app.workspaces w
  where w.is_personal
    and w.deleted_at is null
    and w.created_by = any(p_user_ids);
$$;

revoke all on function app.is_handle_available(text) from public;
grant execute on function app.is_handle_available(text) to anon, authenticated, service_role;

revoke all on function app.find_user_by_username(text) from public;
grant execute on function app.find_user_by_username(text) to authenticated, service_role;

revoke all on function app.get_usernames(uuid[]) from public;
grant execute on function app.get_usernames(uuid[]) to authenticated, service_role;

create or replace function private.handle_new_user() returns trigger
    language plpgsql security definer
    set search_path = ''
    as $$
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
