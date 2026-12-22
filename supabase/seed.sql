-- Local development seed: demo users only. Never apply this file to production.
-- The official public catalog is loaded by the migrations.
-- Password for all users: password123

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  email_change_token_current, phone_change, phone_change_token,
  reauthentication_token, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at
)
values
  (
    '00000000-0000-0000-0000-000000000000',
    'f0000000-0000-0000-0000-000000000033',
    'authenticated',
    'authenticated',
    'constanta@constanta.local',
    extensions.crypt('password123', extensions.gen_salt('bf')),
    now(),
    '', '', '', '', '', '', '', '',
    '{"provider":"email","providers":["email"]}',
    '{"username":"constanta"}',
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'f0000000-0000-0000-0000-000000000011',
    'authenticated',
    'authenticated',
    'demo@constanta.local',
    extensions.crypt('password123', extensions.gen_salt('bf')),
    now(),
    '', '', '', '', '', '', '', '',
    '{"provider":"email","providers":["email"]}',
    '{"username":"demo"}',
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'f0000000-0000-0000-0000-000000000022',
    'authenticated',
    'authenticated',
    'colleague@constanta.local',
    extensions.crypt('password123', extensions.gen_salt('bf')),
    now(),
    '', '', '', '', '', '', '', '',
    '{"provider":"email","providers":["email"]}',
    '{"username":"colleague"}',
    now(),
    now()
  );

insert into auth.identities (
  id, user_id, identity_data, provider, provider_id,
  last_sign_in_at, created_at, updated_at
)
values
  (
    'f0000000-0000-0000-0000-000000000033',
    'f0000000-0000-0000-0000-000000000033',
    '{"sub":"f0000000-0000-0000-0000-000000000033","email":"constanta@constanta.local"}',
    'email',
    'f0000000-0000-0000-0000-000000000033',
    now(),
    now(),
    now()
  ),
  (
    'f0000000-0000-0000-0000-000000000011',
    'f0000000-0000-0000-0000-000000000011',
    '{"sub":"f0000000-0000-0000-0000-000000000011","email":"demo@constanta.local"}',
    'email',
    'f0000000-0000-0000-0000-000000000011',
    now(),
    now(),
    now()
  ),
  (
    'f0000000-0000-0000-0000-000000000022',
    'f0000000-0000-0000-0000-000000000022',
    '{"sub":"f0000000-0000-0000-0000-000000000022","email":"colleague@constanta.local"}',
    'email',
    'f0000000-0000-0000-0000-000000000022',
    now(),
    now(),
    now()
  );

insert into app.workspace_members (workspace_id, user_id, role)
values (
  (select id from app.workspaces where is_official and deleted_at is null),
  'f0000000-0000-0000-0000-000000000033',
  'owner'
);
