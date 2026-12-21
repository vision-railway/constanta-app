-- Personal data: favorites and stars.

create table public.symbol_favorites (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  symbol_id bigint not null references public.symbols (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, symbol_id)
);

create index symbol_favorites_symbol_id_idx on public.symbol_favorites (symbol_id);

create table public.collection_stars (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  collection_id bigint not null references public.collections (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, collection_id)
);

create index collection_stars_collection_id_idx on public.collection_stars (collection_id);

alter table public.symbol_favorites enable row level security;

create policy symbol_favorites_select_own
  on public.symbol_favorites for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy symbol_favorites_insert_own
  on public.symbol_favorites for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and (select private.is_member_symbol(symbol_id))
  );

create policy symbol_favorites_delete_own
  on public.symbol_favorites for delete
  to authenticated
  using ((select auth.uid()) = user_id);

alter table public.collection_stars enable row level security;

create policy collection_stars_select_own
  on public.collection_stars for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy collection_stars_insert_own
  on public.collection_stars for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and (select private.can_read_collection(collection_id))
  );

create policy collection_stars_delete_own
  on public.collection_stars for delete
  to authenticated
  using ((select auth.uid()) = user_id);

revoke all on table public.symbol_favorites, public.collection_stars from anon, authenticated;

grant select on table public.symbol_favorites to authenticated;
grant insert (symbol_id) on table public.symbol_favorites to authenticated;
grant delete on table public.symbol_favorites to authenticated;

grant select on table public.collection_stars to authenticated;
grant insert (collection_id) on table public.collection_stars to authenticated;
grant delete on table public.collection_stars to authenticated;

grant all on table public.symbol_favorites, public.collection_stars to service_role;
