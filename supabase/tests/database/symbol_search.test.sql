begin;

set local search_path = app, extensions;
create extension if not exists pgtap with schema extensions;

select no_plan();

insert into app.workspaces (id, name, slug)
overriding system value
values (6001, 'Search', 'search-test');

insert into app.sections (id, workspace_id, name, slug, color, position)
overriding system value
values
  (6101, 6001, 'A', 'a', '#ff0000', 0),
  (6102, 6001, 'B', 'b', '#00ff00', 1);

insert into app.tags (id, workspace_id, name, slug)
overriding system value
values
  (6201, 6001, 'one', 'one'),
  (6202, 6001, 'two', 'two'),
  (6203, 6001, 'three', 'three');

insert into app.symbols (id, workspace_id, latex, name, kind, section_id)
overriding system value
values
  (6301, 6001, 'a', 'First', 'constant', 6101),
  (6302, 6001, 'b', 'Second', 'variable', 6101),
  (6303, 6001, 'c', 'Third', null, null),
  (6304, 6001, 'd', 'Fourth', 'constant', 6102);

insert into app.symbol_tags (workspace_id, symbol_id, tag_id)
values
  (6001, 6301, 6201),
  (6001, 6301, 6202),
  (6001, 6302, 6201),
  (6001, 6304, 6202);

select is(
  (app.search_workspace_symbols(6001) ->> 'total')::integer,
  4,
  'empty filters return every symbol'
);
select is(
  (app.search_workspace_symbols(6001, p_sections => array['A']) ->> 'total')::integer,
  2,
  'one section narrows the result'
);
select is(
  (app.search_workspace_symbols(6001, p_sections => array['A', 'B']) ->> 'total')::integer,
  3,
  'selecting every named section still excludes symbols without a section'
);
select is(
  (app.search_workspace_symbols(
    6001,
    p_sections => array['A', 'B'],
    p_sections_none => true
  ) ->> 'total')::integer,
  4,
  'selecting every section plus the unassigned option is unfiltered'
);
select is(
  (app.search_workspace_symbols(
    6001,
    p_sections_none => true
  ) ->> 'total')::integer,
  1,
  'the unassigned section option finds symbols without a section'
);
select is(
  (app.search_workspace_symbols(
    6001,
    p_kinds => array['constant', 'variable', 'label', 'operator', 'unit', 'other']
  ) ->> 'total')::integer,
  3,
  'selecting every named kind still excludes symbols without a kind'
);
select is(
  (app.search_workspace_symbols(
    6001,
    p_kinds => array['constant', 'variable', 'label', 'operator', 'unit', 'other'],
    p_kinds_none => true
  ) ->> 'total')::integer,
  4,
  'selecting every kind plus the unassigned option is unfiltered'
);
select is(
  (app.search_workspace_symbols(
    6001,
    p_kinds_none => true
  ) ->> 'total')::integer,
  1,
  'the unassigned kind option finds symbols without a kind'
);
select is(
  (app.search_workspace_symbols(6001, p_sections => array['A'])
    -> 'facets' -> 'kinds' ->> 'constant')::integer,
  1,
  'kind counters respect the selected section'
);
select is(
  (app.search_workspace_symbols(6001)
    -> 'facets' -> 'unassigned' ->> 'sections')::integer,
  1,
  'unassigned section counter is returned'
);
select is(
  (app.search_workspace_symbols(6001)
    -> 'facets' -> 'unassigned' ->> 'types')::integer,
  1,
  'unassigned kind counter is returned'
);
select is(
  (app.search_workspace_symbols(6001)
    -> 'facets' -> 'unassigned' ->> 'tags')::integer,
  1,
  'untagged symbol counter is returned'
);
select is(
  (app.search_workspace_symbols(6001, p_tags => array['one', 'two']) ->> 'total')::integer,
  3,
  'tags match any selected tag by default'
);
select is(
  (app.search_workspace_symbols(
    6001,
    p_tags => array['one', 'two'],
    p_tags_none => true
  ) ->> 'total')::integer,
  4,
  'the unassigned tag option adds untagged symbols'
);
select is(
  (app.search_workspace_symbols(
    6001,
    p_tags => array['one', 'two'],
    p_tags_all => true
  ) ->> 'total')::integer,
  1,
  'tags can require every selected tag'
);
select is(
  (app.search_workspace_symbols(
    6001,
    p_tags => array['one', 'two'],
    p_tags_all => true,
    p_tags_none => true
  ) ->> 'total')::integer,
  0,
  'untagged and tagged conditions cannot match together in all-tags mode'
);
select is(
  (app.search_workspace_symbols(
    6001,
    p_tags_none => true
  ) ->> 'total')::integer,
  1,
  'the unassigned tag option finds untagged symbols'
);

select * from finish();
rollback;
