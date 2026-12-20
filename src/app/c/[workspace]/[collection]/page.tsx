import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { toggleCollectionFavorite } from "@/app/actions/collections";
import { AccountMenu } from "@/components/account-menu";
import { ForkCollectionButton } from "@/components/fork-collection-button";
import {
  LoginLink,
  PageHeader,
  PageLoading,
  PageShell,
} from "@/components/page-shell";
import {
  type PublicCollectionSymbol,
  PublicCollectionSymbols,
} from "@/components/public-collection-symbols";
import { getPersonalAccountMenu } from "@/lib/account-menu";
import {
  getFavoriteCollections,
  getPublicSymbolCopyState,
} from "@/lib/collections";
import { createClient } from "@/lib/supabase/server";
import {
  defaultSortDirection,
  type SortDirection,
  type SymbolSortField,
  type SymbolViewMode,
} from "@/lib/symbol-display";

export default function PublicCollectionPage({
  params,
  searchParams,
}: PageProps<"/c/[workspace]/[collection]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <PublicCollectionContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function PublicCollectionContent({
  params,
  searchParams,
}: Pick<PageProps<"/c/[workspace]/[collection]">, "params" | "searchParams">) {
  await io();
  const { workspace: workspaceSlug, collection: collectionSlug } = await params;
  const queryParams = await searchParams;
  const fromFavorites = queryParams.from === "favorites";
  const initialView: SymbolViewMode =
    queryParams.view === "cards" ? "cards" : "list";
  const initialSort: SymbolSortField =
    queryParams.sort === "updated" ||
    queryParams.sort === "created" ||
    queryParams.sort === "name"
      ? queryParams.sort
      : "position";
  const initialDirection: SortDirection =
    queryParams.dir === "asc" || queryParams.dir === "desc"
      ? queryParams.dir
      : defaultSortDirection(initialSort);
  const supabase = await createClient();

  const { data: collection } = await supabase
    .from("collections")
    .select(
      "id, name, slug, description, is_official, workspaces!inner(id, name, slug), collection_symbols(position, symbols(id, latex, name, aliases, kind, value, unit, notes_md, created_at, updated_at, deleted_at, sections(name, color), symbol_tags(tags(name))))",
    )
    .eq("slug", collectionSlug)
    .eq("workspaces.slug", workspaceSlug)
    .eq("visibility", "public")
    .is("deleted_at", null)
    .maybeSingle();

  if (!collection) {
    notFound();
  }

  const rows = collection.collection_symbols
    .slice()
    .sort((a, b) => a.position - b.position)
    .flatMap((item) => {
      const symbol = item.symbols;
      if (!symbol || symbol.deleted_at) return [];
      return [
        {
          id: symbol.id,
          latex: symbol.latex,
          name: symbol.name,
          aliases: symbol.aliases,
          kind: symbol.kind,
          value: symbol.value,
          unit: symbol.unit,
          notes_md: symbol.notes_md,
          created_at: symbol.created_at,
          updated_at: symbol.updated_at,
          position: item.position,
          section: symbol.sections,
          tags: symbol.symbol_tags
            .map((tag) => tag.tags?.name)
            .filter((name): name is string => Boolean(name)),
        },
      ];
    });

  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub ?? null;
  const symbolIds = rows.map((symbol) => symbol.id);
  const [{ data: profile }, favorites, personalMenu, copyState] = userId
    ? await Promise.all([
        supabase
          .from("profiles")
          .select("username")
          .eq("id", userId)
          .maybeSingle(),
        getFavoriteCollections(supabase, userId),
        getPersonalAccountMenu(supabase, userId),
        getPublicSymbolCopyState(
          supabase,
          userId,
          collection.workspaces.id,
          symbolIds,
        ),
      ])
    : [
        { data: null },
        [],
        undefined,
        {
          canCopy: false,
          collections: [],
          sections: [],
          copiesByOrigin: new Map<
            string,
            { symbolId: string; collectionIds: string[] }
          >(),
        },
      ];

  const {
    canCopy,
    collections: personalCollections,
    sections: personalSections,
    copiesByOrigin,
  } = copyState;
  let isFavorite = false;

  if (userId && canCopy) {
    const { data: star } = await supabase
      .from("collection_stars")
      .select("collection_id")
      .eq("user_id", userId)
      .eq("collection_id", collection.id)
      .maybeSingle();
    isFavorite = Boolean(star);
  }

  return (
    <PageShell>
      <PageHeader
        title={collection.name}
        badge={
          collection.is_official ? (
            <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
              официальная
            </span>
          ) : undefined
        }
        subtitle={collection.workspaces.name}
        back={
          fromFavorites
            ? { href: "/favorites", label: "Избранное" }
            : { href: "/collections", label: "Публичные коллекции" }
        }
        right={
          userId ? (
            <AccountMenu
              username={profile?.username ?? "Пользователь"}
              favoritesCount={favorites.length}
              workspace={personalMenu}
            />
          ) : (
            <LoginLink />
          )
        }
      />

      <div className="min-w-0 space-y-6">
        {(collection.description || (userId && canCopy)) && (
          <div className="flex flex-wrap items-start justify-between gap-4">
            {collection.description && (
              <p className="min-w-0 flex-1 text-zinc-600 dark:text-zinc-400">
                {collection.description}
              </p>
            )}
            {userId && canCopy && (
              <div className="ml-auto flex shrink-0 flex-wrap items-start gap-2">
                <form action={toggleCollectionFavorite}>
                  <input
                    type="hidden"
                    name="collection_id"
                    value={collection.id}
                  />
                  <button
                    type="submit"
                    className={`rounded-md border px-3 py-1.5 text-sm transition-colors ${
                      isFavorite
                        ? "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-950/60"
                        : "border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                    }`}
                  >
                    {isFavorite ? "★ В избранном" : "☆ В избранное"}
                  </button>
                </form>
                <ForkCollectionButton collectionId={collection.id} />
              </div>
            )}
          </div>
        )}

        {rows.length === 0 ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            В коллекции пока нет символов.
          </p>
        ) : (
          <PublicCollectionSymbols
            symbols={rows.map((symbol): PublicCollectionSymbol => {
              const copy = copiesByOrigin.get(symbol.id);
              return {
                ...symbol,
                initialCollectionIds: copy?.collectionIds ?? [],
                alreadyImported: Boolean(copy),
              };
            })}
            canCopy={Boolean(userId && canCopy)}
            collections={personalCollections}
            sections={personalSections}
            initialView={initialView}
            initialSort={initialSort}
            initialDirection={initialDirection}
          />
        )}
      </div>
    </PageShell>
  );
}
