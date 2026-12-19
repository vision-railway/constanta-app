-- Avoid registration failures when an email local part matches a reserved workspace slug.

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_username text;
  v_base text;
  v_slug text;
  v_suffix integer := 1;
begin
  v_username := nullif(btrim(new.raw_user_meta_data ->> 'username'), '');

  if v_username is null or char_length(v_username) < 2 then
    v_username := nullif(split_part(coalesce(new.email, ''), '@', 1), '');
    if v_username is null or char_length(v_username) < 2 then
      v_username := 'user';
    end if;
    v_username := left(v_username, 100);
    v_base := left(v_username, 95);
    while exists (
      select 1 from public.profiles where lower(username) = lower(v_username)
    ) loop
      v_suffix := v_suffix + 1;
      v_username := v_base || '-' || v_suffix;
    end loop;
  else
    v_username := left(v_username, 100);
  end if;

  insert into public.profiles (id, username)
  values (new.id, v_username);

  v_base := trim(
    both '-' from regexp_replace(
      lower(split_part(coalesce(new.email, ''), '@', 1)),
      '[^a-z0-9]+',
      '-',
      'g'
    )
  );
  if v_base = '' then
    v_base := 'user';
  end if;
  v_base := left(v_base, 40);
  v_slug := v_base;
  v_suffix := 1;
  while v_slug in ('admin', 'api', 'new', 'login', 'signup', 'auth', 'settings')
    or exists (
      select 1 from public.workspaces where slug = v_slug and deleted_at is null
    )
  loop
    v_suffix := v_suffix + 1;
    v_slug := v_base || '-' || v_suffix;
  end loop;

  insert into public.workspaces (name, slug, is_personal, created_by)
  values (v_username, v_slug, true, new.id);

  return new;
end;
$$;
