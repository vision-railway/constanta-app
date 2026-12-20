begin;

set local search_path = public, extensions;
create extension if not exists pgtap with schema extensions;

select no_plan();

insert into public.workspaces (id, name, slug)
values ('01000000-0000-0000-0000-000000000001', 'Search', 'search-test');

insert into public.sections (id, workspace_id, name, slug, color, position)
values
  ('02000000-0000-0000-0000-000000000001', '01000000-0000-0000-0000-000000000001', 'A', 'a', '#ff0000', 0),
  ('02000000-0000-0000-0000-000000000002', '01000000-0000-0000-0000-000000000001', 'B', 'b', '#00ff00', 1);

insert into public.tags (id, workspace_id, name, slug)
values
  ('03000000-0000-0000-0000-000000000001', '01000000-0000-0000-0000-000000000001', 'one', 'one'),
  ('03000000-0000-0000-0000-000000000002', '01000000-0000-0000-0000-000000000001', 'two', 'two'),
  ('03000000-0000-0000-0000-000000000003', '01000000-0000-0000-0000-000000000001', 'three', 'three');

insert into public.symbols (id, workspace_id, latex, name, kind, section_id)
values
  ('04000000-0000-0000-0000-000000000001', '01000000-0000-0000-0000-000000000001', 'a', 'First', 'constant', '02000000-0000-0000-0000-000000000001'),
  ('04000000-0000-0000-0000-000000000002', '01000000-0000-0000-0000-000000000001', 'b', 'Second', 'variable', '02000000-0000-0000-0000-000000000001'),
  ('04000000-0000-0000-0000-000000000003', '01000000-0000-0000-0000-000000000001', 'c', 'Third', null, null),
  ('04000000-0000-0000-0000-000000000004', '01000000-0000-0000-0000-000000000001', 'd', 'Fourth', 'constant', '02000000-0000-0000-0000-000000000002');

insert into public.symbol_tags (workspace_id, symbol_id, tag_id)
values
  ('01000000-0000-0000-0000-000000000001', '04000000-0000-0000-0000-000000000001', '03000000-0000-0000-0000-000000000001'),
  ('01000000-0000-0000-0000-000000000001', '04000000-0000-0000-0000-000000000001', '03000000-0000-0000-0000-000000000002'),
  ('01000000-0000-0000-0000-000000000001', '04000000-0000-0000-0000-000000000002', '03000000-0000-0000-0000-000000000001'),
  ('01000000-0000-0000-0000-000000000001', '04000000-0000-0000-0000-000000000004', '03000000-0000-0000-0000-000000000002');

select is(
  (public.search_workspace_symbols('01000000-0000-0000-0000-000000000001') ->> 'total')::integer,
  4,
  'empty filters return every symbol'
);
select is(
  (public.search_workspace_symbols('01000000-0000-0000-0000-000000000001', p_sections => array['A']) ->> 'total')::integer,
  2,
  'one section narrows the result'
);
select is(
  (public.search_workspace_symbols('01000000-0000-0000-0000-000000000001', p_sections => array['A', 'B']) ->> 'total')::integer,
  4,
  'selecting every section is equivalent to no section filter'
);
select is(
  (public.search_workspace_symbols(
    '01000000-0000-0000-0000-000000000001',
    p_kinds => array['constant', 'variable', 'label', 'operator', 'unit', 'other']
  ) ->> 'total')::integer,
  4,
  'selecting every kind keeps symbols without a kind'
);
select is(
  (public.search_workspace_symbols('01000000-0000-0000-0000-000000000001', p_sections => array['A'])
    -> 'facets' -> 'kinds' ->> 'constant')::integer,
  1,
  'kind counters respect the selected section'
);
select is(
  (public.search_workspace_symbols('01000000-0000-0000-0000-000000000001', p_tags => array['one', 'two']) ->> 'total')::integer,
  3,
  'tags match any selected tag by default'
);
select is(
  (public.search_workspace_symbols(
    '01000000-0000-0000-0000-000000000001',
    p_tags => array['one', 'two'],
    p_tags_all => true
  ) ->> 'total')::integer,
  1,
  'tags can require every selected tag'
);

select * from finish();
rollback;
