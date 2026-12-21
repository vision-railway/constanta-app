-- Filters and facet counters for symbols without a section, kind or tags.

drop function if exists public.search_workspace_symbols(
  bigint, text, text[], text[], text[], boolean, text, text, integer, integer
);

create function public.search_workspace_symbols(
  p_workspace_id bigint,
  p_q text default '',
  p_sections text[] default null,
  p_kinds text[] default null,
  p_tags text[] default null,
  p_tags_all boolean default false,
  p_sections_none boolean default false,
  p_kinds_none boolean default false,
  p_tags_none boolean default false,
  p_sort text default 'updated',
  p_dir text default 'desc',
  p_limit integer default 30,
  p_offset integer default 0
)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
with settings as (
  select
    lower(trim(coalesce(p_q, ''))) as needle,
    least(greatest(coalesce(p_limit, 30), 1), 100) as page_limit,
    greatest(coalesce(p_offset, 0), 0) as page_offset,
    case when p_sort in ('updated', 'created', 'name') then p_sort else 'updated' end as sort_field,
    case when p_dir in ('asc', 'desc') then p_dir else 'desc' end as sort_dir,
    (
      coalesce(cardinality(p_sections), 0) > 0
      or coalesce(p_sections_none, false)
    ) as sections_active,
    (
      coalesce(cardinality(p_kinds), 0) > 0
      or coalesce(p_kinds_none, false)
    ) as kinds_active,
    (
      coalesce(cardinality(p_tags), 0) > 0
      or coalesce(p_tags_none, false)
    ) as tags_active
),
search_base as (
  select
    s.id,
    s.latex,
    s.name,
    s.aliases,
    s.kind,
    s.value,
    s.unit,
    s.notes_md,
    s.section_id,
    s.created_at,
    s.updated_at,
    sec.name as section_name,
    sec.color as section_color
  from public.symbols s
  cross join settings cfg
  left join public.sections sec
    on sec.workspace_id = s.workspace_id
   and sec.id = s.section_id
  where s.workspace_id = p_workspace_id
    and s.deleted_at is null
    and (
      cfg.needle = ''
      or position(cfg.needle in lower(s.name)) > 0
      or position(cfg.needle in lower(s.latex)) > 0
      or exists (
        select 1
        from unnest(s.aliases) alias
        where position(cfg.needle in lower(alias)) > 0
      )
    )
),
checked as (
  select
    b.*,
    (
      not cfg.sections_active
      or b.section_name = any(coalesce(p_sections, '{}'::text[]))
      or (
        coalesce(p_sections_none, false)
        and b.section_name is null
      )
    ) as matches_sections,
    (
      not cfg.kinds_active
      or b.kind::text = any(coalesce(p_kinds, '{}'::text[]))
      or (
        coalesce(p_kinds_none, false)
        and b.kind is null
      )
    ) as matches_kinds,
    case
      when not cfg.tags_active then true
      when coalesce(p_tags_all, false) then
        (
          not coalesce(p_tags_none, false)
          or not exists (
            select 1
            from public.symbol_tags st
            where st.workspace_id = p_workspace_id
              and st.symbol_id = b.id
          )
        )
        and not exists (
          select 1
          from unnest(coalesce(p_tags, '{}'::text[])) wanted(name)
          where not exists (
            select 1
            from public.symbol_tags st
            join public.tags t
              on t.workspace_id = st.workspace_id
             and t.id = st.tag_id
            where st.workspace_id = p_workspace_id
              and st.symbol_id = b.id
              and t.name = wanted.name
          )
        )
      else
        exists (
          select 1
          from public.symbol_tags st
          join public.tags t
            on t.workspace_id = st.workspace_id
           and t.id = st.tag_id
          where st.workspace_id = p_workspace_id
            and st.symbol_id = b.id
            and t.name = any(coalesce(p_tags, '{}'::text[]))
        )
        or (
          coalesce(p_tags_none, false)
          and not exists (
            select 1
            from public.symbol_tags st
            where st.workspace_id = p_workspace_id
              and st.symbol_id = b.id
          )
        )
    end as matches_tags
  from search_base b
  cross join settings cfg
),
filtered as (
  select c.*
  from checked c
  where c.matches_sections
    and c.matches_kinds
    and c.matches_tags
),
ordered as (
  select
    f.*,
    row_number() over (
      order by
        case
          when cfg.sort_field = 'name' and cfg.sort_dir = 'asc' then lower(f.name)
        end asc,
        case
          when cfg.sort_field = 'name' and cfg.sort_dir = 'desc' then lower(f.name)
        end desc,
        case
          when cfg.sort_field = 'updated' and cfg.sort_dir = 'asc' then f.updated_at
        end asc,
        case
          when cfg.sort_field = 'updated' and cfg.sort_dir = 'desc' then f.updated_at
        end desc,
        case
          when cfg.sort_field = 'created' and cfg.sort_dir = 'asc' then f.created_at
        end asc,
        case
          when cfg.sort_field = 'created' and cfg.sort_dir = 'desc' then f.created_at
        end desc,
        f.id asc
    ) as sort_rank
  from filtered f
  cross join settings cfg
),
paged as (
  select o.*
  from ordered o
  order by o.sort_rank
  limit (select page_limit from settings)
  offset (select page_offset from settings)
),
items as (
  select
    p.id,
    p.latex,
    p.name,
    p.aliases,
    p.kind,
    p.value,
    p.unit,
    p.notes_md,
    p.section_id,
    p.created_at,
    p.updated_at,
    p.sort_rank,
    case
      when p.section_name is not null then jsonb_build_object(
        'name', p.section_name,
        'color', p.section_color
      )
      else null
    end as section,
    coalesce(
      (
        select jsonb_agg(t.name order by t.name)
        from public.symbol_tags st
        join public.tags t
          on t.workspace_id = st.workspace_id
         and t.id = st.tag_id
        where st.workspace_id = p_workspace_id
          and st.symbol_id = p.id
      ),
      '[]'::jsonb
    ) as tags,
    coalesce(
      (
        select jsonb_agg(cs.collection_id order by cs.collection_id)
        from public.collection_symbols cs
        where cs.workspace_id = p_workspace_id
          and cs.symbol_id = p.id
      ),
      '[]'::jsonb
    ) as collection_ids
  from paged p
)
select jsonb_build_object(
  'items',
  coalesce(
    (
      select jsonb_agg(to_jsonb(i) - 'sort_rank' order by i.sort_rank)
      from items i
    ),
    '[]'::jsonb
  ),
  'total',
  (select count(*)::integer from filtered),
  'allCount',
  (select count(*)::integer from search_base),
  'facetTotals',
  jsonb_build_object(
    'sections',
    (
      select count(*)::integer
      from checked c
      where c.matches_kinds and c.matches_tags
    ),
    'kinds',
    (
      select count(*)::integer
      from checked c
      where c.matches_sections and c.matches_tags
    ),
    'tags',
    (
      select count(*)::integer
      from checked c
      where c.matches_sections and c.matches_kinds
    )
  ),
  'facets',
  jsonb_build_object(
    'sections',
    coalesce(
      (
        select jsonb_object_agg(
          f.section_name,
          jsonb_build_object('color', f.section_color, 'count', f.count)
        )
        from (
          select c.section_name, min(c.section_color) as section_color, count(*)::integer as count
          from checked c
          where c.matches_kinds
            and c.matches_tags
            and c.section_name is not null
          group by c.section_name
        ) f
      ),
      '{}'::jsonb
    ),
    'kinds',
    coalesce(
      (
        select jsonb_object_agg(k.kind, k.count)
        from (
          select c.kind::text as kind, count(*)::integer as count
          from checked c
          where c.matches_sections
            and c.matches_tags
            and c.kind is not null
          group by c.kind
        ) k
      ),
      '{}'::jsonb
    ),
    'tags',
    coalesce(
      (
        select jsonb_object_agg(tg.name, tg.count)
        from (
          select t.name, count(*)::integer as count
          from checked c
          join public.symbol_tags st
            on st.workspace_id = p_workspace_id
           and st.symbol_id = c.id
          join public.tags t
            on t.workspace_id = st.workspace_id
           and t.id = st.tag_id
          where c.matches_sections
            and c.matches_kinds
          group by t.name
        ) tg
      ),
      '{}'::jsonb
    ),
    'unassigned',
    jsonb_build_object(
      'sections',
      (
        select count(*)::integer
        from checked c
        where c.matches_kinds
          and c.matches_tags
          and c.section_name is null
      ),
      'types',
      (
        select count(*)::integer
        from checked c
        where c.matches_sections
          and c.matches_tags
          and c.kind is null
      ),
      'tags',
      (
        select count(*)::integer
        from checked c
        where c.matches_sections
          and c.matches_kinds
          and not exists (
            select 1
            from public.symbol_tags st
            where st.workspace_id = p_workspace_id
              and st.symbol_id = c.id
          )
      )
    )
  )
);
$$;

revoke all on function public.search_workspace_symbols(
  bigint, text, text[], text[], text[], boolean, boolean, boolean, boolean,
  text, text, integer, integer
) from public;

grant execute on function public.search_workspace_symbols(
  bigint, text, text[], text[], text[], boolean, boolean, boolean, boolean,
  text, text, integer, integer
) to authenticated, service_role;
