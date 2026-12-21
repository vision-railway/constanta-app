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

insert into app.workspace_members (workspace_id, user_id, role)
values (
  (select id from app.workspaces where is_official and deleted_at is null),
  'f0000000-0000-0000-0000-000000000033',
  'owner'
);

insert into app.collections (
  id, workspace_id, created_by, name, slug, description, visibility
)
overriding system value
values
  (
    1,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'Классическая механика',
    'classical-mechanics',
    'Законы движения, силы, импульс и энергия.',
    'public'
  ),
  (
    2,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'Термодинамика',
    'thermodynamics',
    'Тепло, работа, энтропия и термодинамические потенциалы.',
    'public'
  ),
  (
    3,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'Электродинамика',
    'electrodynamics',
    'Электрические и магнитные поля, уравнения Максвелла.',
    'public'
  ),
  (
    4,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'Квантовая динамика',
    'quantum-dynamics',
    'Квантовые состояния, операторы и эволюция систем.',
    'public'
  ),
  (
    5,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'Крупные формулы',
    'large-formulas',
    'Длинные и многоэтажные формулы для проверки отображения.',
    'public'
  );

-- Starter symbols for the official public collections.
insert into app.symbols (
  id, workspace_id, created_by, latex, name, aliases, kind, value, unit, notes_md
)
overriding system value
values
  -- Классическая механика
  (
    1,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '\vec{r}', 'Радиус-вектор', array['r', 'радиус-вектор'], 'variable', null, 'м', ''
  ),
  (
    2,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '\vec{v}', 'Скорость', array['v', 'скорость'], 'variable', null, 'м/с', ''
  ),
  (
    3,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '\vec{a}', 'Ускорение', array['a', 'ускорение'], 'variable', null, 'м/с²', ''
  ),
  (
    4,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'm', 'Масса', array['m', 'масса'], 'variable', null, 'кг', ''
  ),
  (
    5,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '\vec{p}', 'Импульс', array['p', 'импульс'], 'variable', null, 'кг·м/с', ''
  ),
  (
    6,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '\vec{F}', 'Сила', array['F', 'сила'], 'variable', null, 'Н', ''
  ),
  (
    7,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '\vec{L}', 'Момент импульса', array['L', 'момент импульса'], 'variable', null, 'кг·м²/с', ''
  ),
  (
    8,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '\vec{M}', 'Момент силы', array['M', 'момент силы'], 'variable', null, 'Н·м', ''
  ),
  (
    9,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'E_k', 'Кинетическая энергия', array['E_k', 'кинетическая энергия'], 'variable', null, 'Дж', ''
  ),
  (
    10,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'U', 'Потенциальная энергия', array['U', 'потенциальная энергия'], 'variable', null, 'Дж', ''
  ),
  (
    11,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'G', 'Гравитационная постоянная', array['G', 'гравитационная постоянная'], 'constant',
    '6.67430e-11', 'м³/(кг·с²)', 'Рекомендованное значение CODATA 2022.'
  ),
  (
    12,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'g_n', 'Нормальное ускорение свободного падения', array['g_n', 'ускорение свободного падения'], 'constant',
    '9.80665', 'м/с²', 'Определяющее значение СИ (точное).'
  ),
  -- Термодинамика
  (
    13,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'T', 'Термодинамическая температура', array['T', 'температура'], 'variable', null, 'К', ''
  ),
  (
    14,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'p', 'Давление', array['p', 'давление'], 'variable', null, 'Па', ''
  ),
  (
    15,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'V', 'Объём', array['V', 'объём'], 'variable', null, 'м³', ''
  ),
  (
    16,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'U', 'Внутренняя энергия', array['U', 'внутренняя энергия'], 'variable', null, 'Дж', ''
  ),
  (
    17,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'H', 'Энтальпия', array['H', 'энтальпия'], 'variable', null, 'Дж', ''
  ),
  (
    18,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'S', 'Энтропия', array['S', 'энтропия'], 'variable', null, 'Дж/К', ''
  ),
  (
    19,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'F', 'Свободная энергия Гельмгольца', array['F', 'энергия Гельмгольца'], 'variable', null, 'Дж', ''
  ),
  (
    20,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'G', 'Свободная энергия Гиббса', array['G', 'энергия Гиббса'], 'variable', null, 'Дж', ''
  ),
  (
    21,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'Q', 'Количество теплоты', array['Q', 'теплота'], 'variable', null, 'Дж', ''
  ),
  (
    22,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'W', 'Работа', array['W', 'работа'], 'variable', null, 'Дж', ''
  ),
  (
    23,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'k_{\mathrm{B}}', 'Постоянная Больцмана', array['k_B', 'больцмана'], 'constant',
    '1.380649e-23', 'Дж/К', 'Определяющее значение СИ (точное).'
  ),
  (
    24,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'N_{\mathrm{A}}', 'Постоянная Авогадро', array['N_A', 'авогадро'], 'constant',
    '6.02214076e23', 'моль⁻¹', 'Определяющее значение СИ (точное).'
  ),
  (
    25,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'R', 'Универсальная газовая постоянная', array['R', 'газовая постоянная'], 'constant',
    '8.31446261815324', 'Дж/(моль·К)', 'Точное произведение N_A и k_B.'
  ),
  (
    26,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '\sigma', 'Постоянная Стефана — Больцмана', array['sigma', 'стефана-больцмана'], 'constant',
    '5.670374419e-8', 'Вт/(м²·К⁴)', 'Точное значение, выведенное из k_B, h и c.'
  ),
  -- Электродинамика
  (
    27,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '\vec{E}', 'Напряжённость электрического поля', array['E', 'электрическое поле'], 'variable', null, 'В/м', ''
  ),
  (
    28,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '\vec{B}', 'Магнитная индукция', array['B', 'магнитное поле'], 'variable', null, 'Тл', ''
  ),
  (
    29,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '\vec{D}', 'Электрическая индукция', array['D', 'электрическое смещение'], 'variable', null, 'Кл/м²', ''
  ),
  (
    30,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '\vec{H}', 'Напряжённость магнитного поля', array['H', 'напряжённость магнитного поля'], 'variable', null, 'А/м', ''
  ),
  (
    31,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'q', 'Электрический заряд', array['q', 'заряд'], 'variable', null, 'Кл', ''
  ),
  (
    32,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'I', 'Сила тока', array['I', 'ток'], 'variable', null, 'А', ''
  ),
  (
    33,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '\vec{j}', 'Плотность тока', array['j', 'плотность тока'], 'variable', null, 'А/м²', ''
  ),
  (
    34,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '\varphi', 'Электростатический потенциал', array['phi', 'потенциал'], 'variable', null, 'В', ''
  ),
  (
    35,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '\vec{A}', 'Векторный потенциал', array['A', 'векторный потенциал'], 'variable', null, 'Вб/м', ''
  ),
  (
    36,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '\varepsilon_0', 'Электрическая постоянная', array['epsilon_0', 'электрическая постоянная'], 'constant',
    '8.8541878188e-12', 'Ф/м', 'Рекомендованное значение CODATA 2022.'
  ),
  (
    37,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '\mu_0', 'Магнитная постоянная', array['mu_0', 'магнитная постоянная'], 'constant',
    '1.25663706127e-6', 'Гн/м', 'Рекомендованное значение CODATA 2022.'
  ),
  (
    38,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'c', 'Скорость света в вакууме', array['c', 'скорость света'], 'constant',
    '299792458', 'м/с', 'Определяющее значение СИ (точное).'
  ),
  (
    39,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'e', 'Элементарный электрический заряд', array['e', 'заряд электрона'], 'constant',
    '1.602176634e-19', 'Кл', 'Определяющее значение СИ (точное).'
  ),
  -- Квантовая динамика
  (
    40,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '\psi', 'Волновая функция', array['psi', 'волновая функция'], 'variable', null, null, ''
  ),
  (
    41,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '\hat{H}', 'Оператор Гамильтона', array['H_hat', 'гамильтониан'], 'operator', null, null, ''
  ),
  (
    42,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '\hat{p}', 'Оператор импульса', array['p_hat', 'оператор импульса'], 'operator', null, null, ''
  ),
  (
    43,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '\hat{x}', 'Оператор координаты', array['x_hat', 'оператор координаты'], 'operator', null, null, ''
  ),
  (
    44,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '[\hat{A},\hat{B}]', 'Коммутатор операторов', array['коммутатор'], 'operator', null, null, ''
  ),
  (
    45,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'h', 'Постоянная Планка', array['h', 'планка'], 'constant',
    '6.62607015e-34', 'Дж·с', 'Определяющее значение СИ (точное).'
  ),
  (
    46,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '\hbar', 'Приведённая постоянная Планка', array['hbar', 'приведённая постоянная планка'], 'constant',
    '1.054571817e-34', 'Дж·с', 'Точное значение h/(2π).'
  ),
  (
    47,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '\hat{U}(t)', 'Оператор эволюции', array['U_hat', 'оператор эволюции'], 'operator', null, null, ''
  ),
  (
    48,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '\hat{\rho}', 'Оператор плотности', array['rho_hat', 'матрица плотности'], 'operator', null, null, ''
  ),
  (
    49,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '\hat{L}', 'Оператор момента импульса', array['L_hat', 'оператор момента импульса'], 'operator', null, null, ''
  ),
  (
    50,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '\hat{S}', 'Оператор спина', array['S_hat', 'оператор спина'], 'operator', null, null, ''
  ),
  -- Крупные формулы
  (
    51,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'i\hbar\frac{\partial}{\partial t}\Psi(\mathbf{r},t)=\left[-\frac{\hbar^2}{2m}\nabla^2+V(\mathbf{r},t)\right]\Psi(\mathbf{r},t)',
    'Уравнение Шрёдингера', array['уравнение шредингера'], 'other', null, null, 'Широкая формула с дробью и скобками.'
  ),
  (
    52,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    'G_{\mu\nu}+\Lambda g_{\mu\nu}=\frac{8\pi G}{c^4}T_{\mu\nu}',
    'Уравнение Эйнштейна', array['уравнение ото', 'уравнение эйнштейна'], 'other', null, null, 'Формула с тензорными индексами и дробью.'
  ),
  (
    53,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '\oint_{\partial V}\mathbf{E}\cdot d\mathbf{A}=\frac{1}{\varepsilon_0}\int_V\rho\,dV',
    'Теорема Гаусса', array['закон гаусса', 'теорема гаусса'], 'other', null, null, 'Интегралы и дробь.'
  ),
  (
    54,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '\zeta(s)=\sum_{n=1}^{\infty}\frac{1}{n^s}=\prod_{p}\frac{1}{1-p^{-s}}',
    'Дзета-функция Римана', array['дзета-функция', 'ряд дирихле'], 'other', null, null, 'Сумма и произведение с дробями.'
  ),
  (
    55,
    (select id from app.workspaces where is_official and deleted_at is null),
    'f0000000-0000-0000-0000-000000000033',
    '\cfrac{1}{1+\cfrac{x}{1+\cfrac{x^2}{1+\cfrac{x^3}{1+\cdots}}}}',
    'Цепная дробь', array['цепная дробь', 'многоэтажная дробь'], 'other', null, null, 'Высокая многоэтажная дробь.'
  )
on conflict (id) do nothing;

insert into app.collection_symbols (
  workspace_id, collection_id, symbol_id, position
)
values
  ((select id from app.workspaces where is_official and deleted_at is null), 1, 1, 0),
  ((select id from app.workspaces where is_official and deleted_at is null), 1, 2, 1),
  ((select id from app.workspaces where is_official and deleted_at is null), 1, 3, 2),
  ((select id from app.workspaces where is_official and deleted_at is null), 1, 4, 3),
  ((select id from app.workspaces where is_official and deleted_at is null), 1, 5, 4),
  ((select id from app.workspaces where is_official and deleted_at is null), 1, 6, 5),
  ((select id from app.workspaces where is_official and deleted_at is null), 1, 7, 6),
  ((select id from app.workspaces where is_official and deleted_at is null), 1, 8, 7),
  ((select id from app.workspaces where is_official and deleted_at is null), 1, 9, 8),
  ((select id from app.workspaces where is_official and deleted_at is null), 1, 10, 9),
  ((select id from app.workspaces where is_official and deleted_at is null), 1, 11, 10),
  ((select id from app.workspaces where is_official and deleted_at is null), 1, 12, 11),
  ((select id from app.workspaces where is_official and deleted_at is null), 2, 13, 0),
  ((select id from app.workspaces where is_official and deleted_at is null), 2, 14, 1),
  ((select id from app.workspaces where is_official and deleted_at is null), 2, 15, 2),
  ((select id from app.workspaces where is_official and deleted_at is null), 2, 16, 3),
  ((select id from app.workspaces where is_official and deleted_at is null), 2, 17, 4),
  ((select id from app.workspaces where is_official and deleted_at is null), 2, 18, 5),
  ((select id from app.workspaces where is_official and deleted_at is null), 2, 19, 6),
  ((select id from app.workspaces where is_official and deleted_at is null), 2, 20, 7),
  ((select id from app.workspaces where is_official and deleted_at is null), 2, 21, 8),
  ((select id from app.workspaces where is_official and deleted_at is null), 2, 22, 9),
  ((select id from app.workspaces where is_official and deleted_at is null), 2, 23, 10),
  ((select id from app.workspaces where is_official and deleted_at is null), 2, 24, 11),
  ((select id from app.workspaces where is_official and deleted_at is null), 2, 25, 12),
  ((select id from app.workspaces where is_official and deleted_at is null), 2, 26, 13),
  ((select id from app.workspaces where is_official and deleted_at is null), 3, 27, 0),
  ((select id from app.workspaces where is_official and deleted_at is null), 3, 28, 1),
  ((select id from app.workspaces where is_official and deleted_at is null), 3, 29, 2),
  ((select id from app.workspaces where is_official and deleted_at is null), 3, 30, 3),
  ((select id from app.workspaces where is_official and deleted_at is null), 3, 31, 4),
  ((select id from app.workspaces where is_official and deleted_at is null), 3, 32, 5),
  ((select id from app.workspaces where is_official and deleted_at is null), 3, 33, 6),
  ((select id from app.workspaces where is_official and deleted_at is null), 3, 34, 7),
  ((select id from app.workspaces where is_official and deleted_at is null), 3, 35, 8),
  ((select id from app.workspaces where is_official and deleted_at is null), 3, 36, 9),
  ((select id from app.workspaces where is_official and deleted_at is null), 3, 37, 10),
  ((select id from app.workspaces where is_official and deleted_at is null), 3, 38, 11),
  ((select id from app.workspaces where is_official and deleted_at is null), 3, 39, 12),
  ((select id from app.workspaces where is_official and deleted_at is null), 4, 40, 0),
  ((select id from app.workspaces where is_official and deleted_at is null), 4, 41, 1),
  ((select id from app.workspaces where is_official and deleted_at is null), 4, 42, 2),
  ((select id from app.workspaces where is_official and deleted_at is null), 4, 43, 3),
  ((select id from app.workspaces where is_official and deleted_at is null), 4, 44, 4),
  ((select id from app.workspaces where is_official and deleted_at is null), 4, 45, 5),
  ((select id from app.workspaces where is_official and deleted_at is null), 4, 46, 6),
  ((select id from app.workspaces where is_official and deleted_at is null), 4, 47, 7),
  ((select id from app.workspaces where is_official and deleted_at is null), 4, 48, 8),
  ((select id from app.workspaces where is_official and deleted_at is null), 4, 49, 9),
  ((select id from app.workspaces where is_official and deleted_at is null), 4, 50, 10),
  ((select id from app.workspaces where is_official and deleted_at is null), 5, 51, 0),
  ((select id from app.workspaces where is_official and deleted_at is null), 5, 52, 1),
  ((select id from app.workspaces where is_official and deleted_at is null), 5, 53, 2),
  ((select id from app.workspaces where is_official and deleted_at is null), 5, 54, 3),
  ((select id from app.workspaces where is_official and deleted_at is null), 5, 55, 4)
on conflict (collection_id, symbol_id) do nothing;

select setval(pg_get_serial_sequence('app.collections', 'id'), (select max(id) from app.collections));
select setval(pg_get_serial_sequence('app.symbols', 'id'), (select max(id) from app.symbols));
