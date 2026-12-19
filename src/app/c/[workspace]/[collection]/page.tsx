import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { toggleCollectionFavorite } from "@/app/actions/collections";
import { AccountMenu } from "@/components/account-menu";
import { CollectionPickerButton } from "@/components/collection-picker";
import { ForkCollectionButton } from "@/components/fork-collection-button";
import { Markdown } from "@/components/markdown";
import { Latex } from "@/components/math";
import {
  LoginLink,
  PageHeader,
  PageLoading,
  PageShell,
} from "@/components/page-shell";
import { getPersonalAccountMenu } from "@/lib/account-menu";
import {
  type CollectionOption,
  getFavoriteCollections,
  getPersonalWorkspace,
  getWorkspaceCollections,
} from "@/lib/collections";
import { createClient } from "@/lib/supabase/server";
import { symbolKindLabels } from "@/lib/validation/symbols";

export default function PublicCollectionPage({
  params,
}: PageProps<"/c/[workspace]/[collection]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <PublicCollectionContent params={params} />
    </Suspense>
  );
}

async function PublicCollectionContent({
  params,
}: {
  params: Promise<{ workspace: string; collection: string }>;
}) {
  await io();
  const { workspace: workspaceSlug, collection: collectionSlug } = await params;
  const supabase = await createClient();

  const { data: collection } = await supabase
    .from("collections")
    .select(
      "id, name, slug, description, is_official, workspaces!inner(id, name, slug), collection_symbols(position, symbols(id, latex, name, aliases, kind, value, unit, notes_md, deleted_at, sections(name, color), symbol_tags(tags(name))))",
    )
    .eq("slug", collectionSlug)
    .eq("workspaces.slug", workspaceSlug)
    .eq("visibility", "public")
    .is("deleted_at", null)
    .maybeSingle();

  if (!collection) {
    notFound();
  }

  const symbols = collection.collection_symbols
    .filter((item) => item.symbols && !item.symbols.deleted_at)
    .sort((a, b) => a.position - b.position)
    .map((item) => item.symbols)
    .filter((symbol) => symbol !== null);

  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub ?? null;
  const [{ data: profile }, favorites, personalMenu] = userId
    ? await Promise.all([
        supabase
          .from("profiles")
          .select("username")
          .eq("id", userId)
          .maybeSingle(),
        getFavoriteCollections(supabase, userId),
        getPersonalAccountMenu(supabase, userId),
      ])
    : [{ data: null }, [], undefined];
  let canCopy = false;

  if (userId) {
    const { data: membership } = await supabase
      .from("workspace_members")
      .select("workspace_id")
      .eq("workspace_id", collection.workspaces.id)
      .eq("user_id", userId)
      .maybeSingle();
    canCopy = !membership;
  }

  let isFavorite = false;
  let personalCollections: CollectionOption[] = [];
  const copiesByOrigin = new Map<
    string,
    { symbolId: string; collectionIds: string[] }
  >();

  if (userId && canCopy) {
    const personal = await getPersonalWorkspace(supabase, userId);
    const symbolIds = symbols.map((symbol) => symbol.id);
    const [{ data: star }, collections, { data: copies }] = await Promise.all([
      supabase
        .from("collection_stars")
        .select("collection_id")
        .eq("user_id", userId)
        .eq("collection_id", collection.id)
        .maybeSingle(),
      personal
        ? getWorkspaceCollections(supabase, personal.id)
        : Promise.resolve([]),
      personal && symbolIds.length > 0
        ? supabase
            .from("symbols")
            .select("id, origin_symbol_id")
            .eq("workspace_id", personal.id)
            .is("deleted_at", null)
            .in("origin_symbol_id", symbolIds)
        : Promise.resolve({ data: [] }),
    ]);

    isFavorite = Boolean(star);
    personalCollections = collections;

    const copyRows = copies ?? [];
    if (personal && copyRows.length > 0) {
      const { data: links } = await supabase
        .from("collection_symbols")
        .select("symbol_id, collection_id")
        .eq("workspace_id", personal.id)
        .in(
          "symbol_id",
          copyRows.map((copy) => copy.id),
        );
      for (const copy of copyRows) {
        if (!copy.origin_symbol_id) continue;
        copiesByOrigin.set(copy.origin_symbol_id, {
          symbolId: copy.id,
          collectionIds: (links ?? [])
            .filter((link) => link.symbol_id === copy.id)
            .map((link) => link.collection_id),
        });
      }
    }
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
        back={{ href: "/collections", label: "Публичные коллекции" }}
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

        {symbols.length === 0 ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            В коллекции пока нет символов.
          </p>
        ) : (
          <ul className="space-y-6">
            {symbols.map((symbol) => {
              const tags = symbol.symbol_tags
                .map((item) => item.tags)
                .filter((tag) => tag !== null);
              const copy = copiesByOrigin.get(symbol.id);

              return (
                <li
                  key={symbol.id}
                  className="space-y-4 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
                >
                  <div className="flex flex-wrap items-start gap-4">
                    <div className="flex min-h-12 min-w-24 items-center justify-center overflow-x-auto">
                      <Latex latex={symbol.latex} className="text-xl" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <h2 className="font-semibold">{symbol.name}</h2>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        {[
                          symbol.sections?.name,
                          symbol.kind ? symbolKindLabels[symbol.kind] : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      {(symbol.value || symbol.unit) && (
                        <p className="text-sm text-zinc-600 dark:text-zinc-400">
                          {[symbol.value, symbol.unit]
                            .filter(Boolean)
                            .join(" ")}
                        </p>
                      )}
                      {symbol.aliases.length > 0 && (
                        <p className="text-sm text-zinc-600 dark:text-zinc-400">
                          Синонимы: {symbol.aliases.join(", ")}
                        </p>
                      )}
                    </div>
                    {userId && canCopy && (
                      <CollectionPickerButton
                        symbolId={symbol.id}
                        mode="import"
                        collections={personalCollections}
                        initialIds={copy?.collectionIds ?? []}
                        alreadyImported={Boolean(copy)}
                        variant="button"
                        className="shrink-0"
                      />
                    )}
                  </div>
                  {symbol.notes_md && <Markdown>{symbol.notes_md}</Markdown>}
                  {tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {tags.map((tag) => (
                        <span
                          key={tag.name}
                          className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                        >
                          {tag.name}
                        </span>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </PageShell>
  );
}
