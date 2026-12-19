-- Replace display_name with a required unique username.

alter table public.profiles rename column display_name to username;
alter table public.profiles drop constraint profiles_display_name_len;

-- Normalize existing values and backfill missing or too-short usernames.
do $$
declare
  r record;
  v_base text;
  v_candidate text;
  v_suffix integer;
begin
  for r in
    select
      p.id,
      coalesce(
        nullif(btrim(p.username), ''),
        nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
        'user'
      ) as base
    from public.profiles p
    left join auth.users u on u.id = p.id
    where p.username is null
      or p.username <> btrim(p.username)
      or char_length(btrim(p.username)) < 2
    order by p.created_at, p.id
  loop
    v_base := left(btrim(r.base), 100);
    if char_length(v_base) < 2 then
      v_base := 'user';
    end if;
    v_candidate := v_base;
    v_suffix := 1;
    while exists (
      select 1
      from public.profiles
      where id <> r.id and lower(btrim(username)) = lower(v_candidate)
    ) loop
      v_suffix := v_suffix + 1;
      v_candidate := left(v_base, 95) || '-' || v_suffix;
    end loop;
    update public.profiles set username = v_candidate where id = r.id;
  end loop;
end;
$$;

alter table public.profiles
  alter column username set not null,
  add constraint profiles_username_len check (
    char_length(username) between 2 and 100
  ),
  add constraint profiles_username_trimmed check (username = btrim(username));

create unique index profiles_username_lower_uidx
  on public.profiles (lower(username));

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
  while exists (
    select 1 from public.workspaces where slug = v_slug and deleted_at is null
  ) loop
    v_suffix := v_suffix + 1;
    v_slug := v_base || '-' || v_suffix;
  end loop;

  insert into public.workspaces (name, slug, is_personal, created_by)
  values (v_username, v_slug, true, new.id);

  return new;
end;
$$;
