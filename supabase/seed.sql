-- Local development seed: official admin, demo users and public official collections.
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
    '{"username":"Demo"}',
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
    '{"username":"Colleague"}',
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

insert into public.workspace_members (workspace_id, user_id, role)
values (
  '00000000-0000-0000-0000-000000000001',
  'f0000000-0000-0000-0000-000000000033',
  'owner'
);

insert into public.collections (
  id, workspace_id, created_by, name, slug, description, visibility
)
values
  (
    'f0000000-0000-0000-0000-000000000401',
    '00000000-0000-0000-0000-000000000001',
    'f0000000-0000-0000-0000-000000000033',
    'Классическая механика',
    'classical-mechanics',
    'Законы движения, силы, импульс и энергия.',
    'public'
  ),
  (
    'f0000000-0000-0000-0000-000000000402',
    '00000000-0000-0000-0000-000000000001',
    'f0000000-0000-0000-0000-000000000033',
    'Термодинамика',
    'thermodynamics',
    'Тепло, работа, энтропия и термодинамические потенциалы.',
    'public'
  ),
  (
    'f0000000-0000-0000-0000-000000000403',
    '00000000-0000-0000-0000-000000000001',
    'f0000000-0000-0000-0000-000000000033',
    'Электродинамика',
    'electrodynamics',
    'Электрические и магнитные поля, уравнения Максвелла.',
    'public'
  ),
  (
    'f0000000-0000-0000-0000-000000000404',
    '00000000-0000-0000-0000-000000000001',
    'f0000000-0000-0000-0000-000000000033',
    'Квантовая динамика',
    'quantum-dynamics',
    'Квантовые состояния, операторы и эволюция систем.',
    'public'
  );
