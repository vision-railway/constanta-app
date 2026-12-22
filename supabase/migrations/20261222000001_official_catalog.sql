-- Official public catalog: collections, symbols and collection links.
-- Demo users are local-only and live in supabase/seed.sql.

create temporary table _official_catalog (
  collection_slug text not null,
  position integer not null,
  latex text not null,
  name text not null,
  aliases text[] not null,
  kind app.symbol_kind,
  value text,
  unit text,
  notes_md text not null,
  primary key (collection_slug, position)
) on commit drop;

insert into _official_catalog (
  collection_slug, position, latex, name, aliases, kind, value, unit, notes_md
)
values
  -- Классическая механика
  ('classical-mechanics', 0, '\vec{r}', 'Радиус-вектор', array['r', 'радиус-вектор'], 'variable', null, 'м', ''),
  ('classical-mechanics', 1, '\vec{v}', 'Скорость', array['v', 'скорость'], 'variable', null, 'м/с', ''),
  ('classical-mechanics', 2, '\vec{a}', 'Ускорение', array['a', 'ускорение'], 'variable', null, 'м/с²', ''),
  ('classical-mechanics', 3, 'm', 'Масса', array['m', 'масса'], 'variable', null, 'кг', ''),
  ('classical-mechanics', 4, '\vec{p}', 'Импульс', array['p', 'импульс'], 'variable', null, 'кг·м/с', ''),
  ('classical-mechanics', 5, '\vec{F}', 'Сила', array['F', 'сила'], 'variable', null, 'Н', ''),
  ('classical-mechanics', 6, '\vec{L}', 'Момент импульса', array['L', 'момент импульса'], 'variable', null, 'кг·м²/с', ''),
  ('classical-mechanics', 7, '\vec{M}', 'Момент силы', array['M', 'момент силы'], 'variable', null, 'Н·м', ''),
  ('classical-mechanics', 8, 'E_k', 'Кинетическая энергия', array['E_k', 'кинетическая энергия'], 'variable', null, 'Дж', ''),
  ('classical-mechanics', 9, 'U', 'Потенциальная энергия', array['U', 'потенциальная энергия'], 'variable', null, 'Дж', ''),
  ('classical-mechanics', 10, 'G', 'Гравитационная постоянная', array['G', 'гравитационная постоянная'], 'constant', '6.67430e-11', 'м³/(кг·с²)', 'Рекомендованное значение CODATA 2022.'),
  ('classical-mechanics', 11, 'g_n', 'Нормальное ускорение свободного падения', array['g_n', 'ускорение свободного падения'], 'constant', '9.80665', 'м/с²', 'Определяющее значение СИ (точное).'),
  -- Термодинамика
  ('thermodynamics', 0, 'T', 'Термодинамическая температура', array['T', 'температура'], 'variable', null, 'К', ''),
  ('thermodynamics', 1, 'p', 'Давление', array['p', 'давление'], 'variable', null, 'Па', ''),
  ('thermodynamics', 2, 'V', 'Объём', array['V', 'объём'], 'variable', null, 'м³', ''),
  ('thermodynamics', 3, 'U', 'Внутренняя энергия', array['U', 'внутренняя энергия'], 'variable', null, 'Дж', ''),
  ('thermodynamics', 4, 'H', 'Энтальпия', array['H', 'энтальпия'], 'variable', null, 'Дж', ''),
  ('thermodynamics', 5, 'S', 'Энтропия', array['S', 'энтропия'], 'variable', null, 'Дж/К', ''),
  ('thermodynamics', 6, 'F', 'Свободная энергия Гельмгольца', array['F', 'энергия Гельмгольца'], 'variable', null, 'Дж', ''),
  ('thermodynamics', 7, 'G', 'Свободная энергия Гиббса', array['G', 'энергия Гиббса'], 'variable', null, 'Дж', ''),
  ('thermodynamics', 8, 'Q', 'Количество теплоты', array['Q', 'теплота'], 'variable', null, 'Дж', ''),
  ('thermodynamics', 9, 'W', 'Работа', array['W', 'работа'], 'variable', null, 'Дж', ''),
  ('thermodynamics', 10, 'k_{\mathrm{B}}', 'Постоянная Больцмана', array['k_B', 'больцмана'], 'constant', '1.380649e-23', 'Дж/К', 'Определяющее значение СИ (точное).'),
  ('thermodynamics', 11, 'N_{\mathrm{A}}', 'Постоянная Авогадро', array['N_A', 'авогадро'], 'constant', '6.02214076e23', 'моль⁻¹', 'Определяющее значение СИ (точное).'),
  ('thermodynamics', 12, 'R', 'Универсальная газовая постоянная', array['R', 'газовая постоянная'], 'constant', '8.31446261815324', 'Дж/(моль·К)', 'Точное произведение N_A и k_B.'),
  ('thermodynamics', 13, '\sigma', 'Постоянная Стефана — Больцмана', array['sigma', 'стефана-больцмана'], 'constant', '5.670374419e-8', 'Вт/(м²·К⁴)', 'Точное значение, выведенное из k_B, h и c.'),
  -- Электродинамика
  ('electrodynamics', 0, '\vec{E}', 'Напряжённость электрического поля', array['E', 'электрическое поле'], 'variable', null, 'В/м', ''),
  ('electrodynamics', 1, '\vec{B}', 'Магнитная индукция', array['B', 'магнитное поле'], 'variable', null, 'Тл', ''),
  ('electrodynamics', 2, '\vec{D}', 'Электрическая индукция', array['D', 'электрическое смещение'], 'variable', null, 'Кл/м²', ''),
  ('electrodynamics', 3, '\vec{H}', 'Напряжённость магнитного поля', array['H', 'напряжённость магнитного поля'], 'variable', null, 'А/м', ''),
  ('electrodynamics', 4, 'q', 'Электрический заряд', array['q', 'заряд'], 'variable', null, 'Кл', ''),
  ('electrodynamics', 5, 'I', 'Сила тока', array['I', 'ток'], 'variable', null, 'А', ''),
  ('electrodynamics', 6, '\vec{j}', 'Плотность тока', array['j', 'плотность тока'], 'variable', null, 'А/м²', ''),
  ('electrodynamics', 7, '\varphi', 'Электростатический потенциал', array['phi', 'потенциал'], 'variable', null, 'В', ''),
  ('electrodynamics', 8, '\vec{A}', 'Векторный потенциал', array['A', 'векторный потенциал'], 'variable', null, 'Вб/м', ''),
  ('electrodynamics', 9, '\varepsilon_0', 'Электрическая постоянная', array['epsilon_0', 'электрическая постоянная'], 'constant', '8.8541878188e-12', 'Ф/м', 'Рекомендованное значение CODATA 2022.'),
  ('electrodynamics', 10, '\mu_0', 'Магнитная постоянная', array['mu_0', 'магнитная постоянная'], 'constant', '1.25663706127e-6', 'Гн/м', 'Рекомендованное значение CODATA 2022.'),
  ('electrodynamics', 11, 'c', 'Скорость света в вакууме', array['c', 'скорость света'], 'constant', '299792458', 'м/с', 'Определяющее значение СИ (точное).'),
  ('electrodynamics', 12, 'e', 'Элементарный электрический заряд', array['e', 'заряд электрона'], 'constant', '1.602176634e-19', 'Кл', 'Определяющее значение СИ (точное).'),
  -- Квантовая динамика
  ('quantum-dynamics', 0, '\psi', 'Волновая функция', array['psi', 'волновая функция'], 'variable', null, null, ''),
  ('quantum-dynamics', 1, '\hat{H}', 'Оператор Гамильтона', array['H_hat', 'гамильтониан'], 'operator', null, null, ''),
  ('quantum-dynamics', 2, '\hat{p}', 'Оператор импульса', array['p_hat', 'оператор импульса'], 'operator', null, null, ''),
  ('quantum-dynamics', 3, '\hat{x}', 'Оператор координаты', array['x_hat', 'оператор координаты'], 'operator', null, null, ''),
  ('quantum-dynamics', 4, '[\hat{A},\hat{B}]', 'Коммутатор операторов', array['коммутатор'], 'operator', null, null, ''),
  ('quantum-dynamics', 5, 'h', 'Постоянная Планка', array['h', 'планка'], 'constant', '6.62607015e-34', 'Дж·с', 'Определяющее значение СИ (точное).'),
  ('quantum-dynamics', 6, '\hbar', 'Приведённая постоянная Планка', array['hbar', 'приведённая постоянная планка'], 'constant', '1.054571817e-34', 'Дж·с', 'Точное значение h/(2π).'),
  ('quantum-dynamics', 7, '\hat{U}(t)', 'Оператор эволюции', array['U_hat', 'оператор эволюции'], 'operator', null, null, ''),
  ('quantum-dynamics', 8, '\hat{\rho}', 'Оператор плотности', array['rho_hat', 'матрица плотности'], 'operator', null, null, ''),
  ('quantum-dynamics', 9, '\hat{L}', 'Оператор момента импульса', array['L_hat', 'оператор момента импульса'], 'operator', null, null, ''),
  ('quantum-dynamics', 10, '\hat{S}', 'Оператор спина', array['S_hat', 'оператор спина'], 'operator', null, null, ''),
  -- Крупные формулы
  ('large-formulas', 0, 'i\hbar\frac{\partial}{\partial t}\Psi(\mathbf{r},t)=\left[-\frac{\hbar^2}{2m}\nabla^2+V(\mathbf{r},t)\right]\Psi(\mathbf{r},t)', 'Уравнение Шрёдингера', array['уравнение шредингера'], 'other', null, null, 'Широкая формула с дробью и скобками.'),
  ('large-formulas', 1, 'G_{\mu\nu}+\Lambda g_{\mu\nu}=\frac{8\pi G}{c^4}T_{\mu\nu}', 'Уравнение Эйнштейна', array['уравнение ото', 'уравнение эйнштейна'], 'other', null, null, 'Формула с тензорными индексами и дробью.'),
  ('large-formulas', 2, '\oint_{\partial V}\mathbf{E}\cdot d\mathbf{A}=\frac{1}{\varepsilon_0}\int_V\rho\,dV', 'Теорема Гаусса', array['закон гаусса', 'теорема гаусса'], 'other', null, null, 'Интегралы и дробь.'),
  ('large-formulas', 3, '\zeta(s)=\sum_{n=1}^{\infty}\frac{1}{n^s}=\prod_{p}\frac{1}{1-p^{-s}}', 'Дзета-функция Римана', array['дзета-функция', 'ряд дирихле'], 'other', null, null, 'Сумма и произведение с дробями.'),
  ('large-formulas', 4, '\cfrac{1}{1+\cfrac{x}{1+\cfrac{x^2}{1+\cfrac{x^3}{1+\cdots}}}}', 'Цепная дробь', array['цепная дробь', 'многоэтажная дробь'], 'other', null, null, 'Высокая многоэтажная дробь.');

insert into app.collections (workspace_id, name, slug, description, visibility)
select w.id, c.name, c.slug, c.description, 'public'
from app.workspaces w
cross join (values
  ('classical-mechanics', 'Классическая механика', 'Законы движения, силы, импульс и энергия.'),
  ('thermodynamics', 'Термодинамика', 'Тепло, работа, энтропия и термодинамические потенциалы.'),
  ('electrodynamics', 'Электродинамика', 'Электрические и магнитные поля, уравнения Максвелла.'),
  ('quantum-dynamics', 'Квантовая динамика', 'Квантовые состояния, операторы и эволюция систем.'),
  ('large-formulas', 'Крупные формулы', 'Длинные и многоэтажные формулы для проверки отображения.')
) as c(slug, name, description)
where w.slug = 'official'
  and w.is_official
  and w.deleted_at is null;

insert into app.symbols (
  workspace_id, latex, name, aliases, kind, value, unit, notes_md
)
select w.id, s.latex, s.name, s.aliases, s.kind, s.value, s.unit, s.notes_md
from app.workspaces w
cross join _official_catalog s
where w.slug = 'official'
  and w.is_official
  and w.deleted_at is null
order by s.collection_slug, s.position;

create temporary table _official_catalog_symbol_ids on commit drop as
select s.collection_slug, s.position, sym.id as symbol_id, sym.workspace_id
from _official_catalog s
join app.workspaces w
  on w.slug = 'official'
 and w.is_official
 and w.deleted_at is null
join app.symbols sym
  on sym.workspace_id = w.id
 and sym.name = s.name
 and sym.latex = s.latex
 and sym.deleted_at is null;

insert into app.collection_symbols (
  workspace_id, collection_id, symbol_id, position
)
select m.workspace_id, c.id, m.symbol_id, m.position
from _official_catalog_symbol_ids m
join app.collections c
  on c.workspace_id = m.workspace_id
 and c.slug = m.collection_slug
 and c.deleted_at is null;
