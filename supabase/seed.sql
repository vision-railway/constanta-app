-- Local development seed: demo users, a shared workspace and sample symbols.
-- Password for both demo users: password123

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
    'f0000000-0000-0000-0000-000000000011',
    'authenticated',
    'authenticated',
    'demo@constanta.local',
    extensions.crypt('password123', extensions.gen_salt('bf')),
    now(),
    '', '', '', '', '', '', '', '',
    '{"provider":"email","providers":["email"]}',
    '{"display_name":"Demo"}',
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
    '{"display_name":"Colleague"}',
    now(),
    now()
  );

insert into auth.identities (
  id, user_id, identity_data, provider, provider_id,
  last_sign_in_at, created_at, updated_at
)
values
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

insert into public.workspaces (id, name, slug, created_by)
values (
  'f0000000-0000-0000-0000-000000000001',
  'Лаборатория',
  'lab',
  'f0000000-0000-0000-0000-000000000011'
);

insert into public.workspace_members (workspace_id, user_id, role)
values (
  'f0000000-0000-0000-0000-000000000001',
  'f0000000-0000-0000-0000-000000000022',
  'editor'
);

insert into public.sections (id, workspace_id, name, slug, color, position)
values (
  'f0000000-0000-0000-0000-000000000101',
  'f0000000-0000-0000-0000-000000000001',
  'Фундаментальные константы',
  'fundamental-constants',
  '#2563eb',
  0
);

insert into public.tags (id, workspace_id, name, slug)
values
  (
    'f0000000-0000-0000-0000-000000000201',
    'f0000000-0000-0000-0000-000000000001',
    'константы',
    'constants'
  ),
  (
    'f0000000-0000-0000-0000-000000000202',
    'f0000000-0000-0000-0000-000000000001',
    'квантовая механика',
    'quantum-mechanics'
  );

insert into public.symbols (
  id, workspace_id, created_by, latex, name, section_id, kind, value, unit, notes_md
)
values
  (
    'f0000000-0000-0000-0000-000000000301',
    'f0000000-0000-0000-0000-000000000001',
    'f0000000-0000-0000-0000-000000000011',
    '\hbar',
    'Постоянная Дирака',
    'f0000000-0000-0000-0000-000000000101',
    'constant',
    '1.054571817e-34',
    'Дж·с',
    'Редуцированная постоянная Планка, $h / (2\pi)$.'
  ),
  (
    'f0000000-0000-0000-0000-000000000302',
    'f0000000-0000-0000-0000-000000000001',
    'f0000000-0000-0000-0000-000000000011',
    'c',
    'Скорость света',
    'f0000000-0000-0000-0000-000000000101',
    'constant',
    '299792458',
    'м/с',
    'Точное значение в СИ.'
  ),
  (
    'f0000000-0000-0000-0000-000000000303',
    'f0000000-0000-0000-0000-000000000001',
    'f0000000-0000-0000-0000-000000000011',
    'k_B',
    'Постоянная Больцмана',
    'f0000000-0000-0000-0000-000000000101',
    'constant',
    '1.380649e-23',
    'Дж/К',
    'Связывает температуру и энергию.'
  );

insert into public.symbol_tags (workspace_id, symbol_id, tag_id)
values
  (
    'f0000000-0000-0000-0000-000000000001',
    'f0000000-0000-0000-0000-000000000301',
    'f0000000-0000-0000-0000-000000000201'
  ),
  (
    'f0000000-0000-0000-0000-000000000001',
    'f0000000-0000-0000-0000-000000000301',
    'f0000000-0000-0000-0000-000000000202'
  ),
  (
    'f0000000-0000-0000-0000-000000000001',
    'f0000000-0000-0000-0000-000000000302',
    'f0000000-0000-0000-0000-000000000201'
  ),
  (
    'f0000000-0000-0000-0000-000000000001',
    'f0000000-0000-0000-0000-000000000303',
    'f0000000-0000-0000-0000-000000000201'
  );

insert into public.collections (
  id, workspace_id, created_by, name, slug, description, visibility
)
values (
  'f0000000-0000-0000-0000-000000000401',
  'f0000000-0000-0000-0000-000000000001',
  'f0000000-0000-0000-0000-000000000011',
  'Базовые константы',
  'base-constants',
  'Небольшой стартовый набор для проверки публичных коллекций.',
  'public'
);

insert into public.collection_symbols (workspace_id, collection_id, symbol_id, position)
values
  ('f0000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000401', 'f0000000-0000-0000-0000-000000000301', 0),
  ('f0000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000401', 'f0000000-0000-0000-0000-000000000302', 1),
  ('f0000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000401', 'f0000000-0000-0000-0000-000000000303', 2);
