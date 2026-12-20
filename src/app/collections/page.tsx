import { io } from "next/cache";
import { Suspense } from "react";
import { AccountMenu } from "@/components/account-menu";
import {
  CollectionBadge,
  CollectionCard,
  CollectionList,
  CollectionSearchForm,
  collectionEmptyMessage,
} from "@/components/collection-list";
import {
  LoginLink,
  PageHeader,
  PageLoading,
  PageShell,
} from "@/components/page-shell";
import { getPersonalAccountMenu } from "@/lib/account-menu";
import { getFavoriteCollections } from "@/lib/collections";
import { createClient } from "@/lib/supabase/server";

export default function PublicCollectionsPage({
  searchParams,
}: PageProps<"/collections">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <PublicCollectionsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function PublicCollectionsContent({
  searchParams,
}: Pick<PageProps<"/collections">, "searchParams">) {
  await io();
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub ?? null;
  const params = await searchParams;
  const query =
    typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";

  const [{ data: collections }, { data: profile }, favorites, personalMenu] =
    await Promise.all([
      supabase
        .from("collections")
        .select(
          "id, name, slug, description, is_official, updated_at, workspaces!inner(name, slug, deleted_at), collection_symbols(count)",
        )
        .eq("visibility", "public")
        .is("deleted_at", null)
        .is("workspaces.deleted_at", null)
        .order("updated_at", { ascending: false }),
      userId
        ? supabase
            .from("profiles")
            .select("username")
            .eq("id", userId)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      userId ? getFavoriteCollections(supabase, userId) : Promise.resolve([]),
      userId
        ? getPersonalAccountMenu(supabase, userId)
        : Promise.resolve(undefined),
    ]);

  const needle = query.toLocaleLowerCase("ru");
  // shortcut: search filters the fetched public catalog in memory; move to Postgres when the catalog grows.
  const rows = (collections ?? [])
    .map((collection) => ({
      id: collection.id,
      name: collection.name,
      slug: collection.slug,
      description: collection.description,
      isOfficial: collection.is_official,
      workspace: {
        name: collection.workspaces.name,
        slug: collection.workspaces.slug,
      },
      symbolCount: Number(collection.collection_symbols[0]?.count ?? 0),
    }))
    .filter(
      (collection) =>
        !needle ||
        [
          collection.name,
          collection.description,
          collection.workspace.name,
        ].some((value) => value.toLocaleLowerCase("ru").includes(needle)),
    );

  return (
    <PageShell>
      <PageHeader
        title="Публичные коллекции"
        subtitle="Открытые подборки символов и констант"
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
        <CollectionSearchForm
          action="/collections"
          query={query}
          label="Поиск публичных коллекций"
          placeholder="Поиск по названию, описанию или пространству"
        />

        {rows.length > 0 ? (
          <CollectionList>
            {rows.map((collection) => (
              <CollectionCard
                key={collection.id}
                href={`/c/${collection.workspace.slug}/${collection.slug}`}
                name={collection.name}
                badge={
                  collection.isOfficial ? (
                    <CollectionBadge>официальная</CollectionBadge>
                  ) : undefined
                }
                description={collection.description}
                meta={`${collection.workspace.name} · ${collection.symbolCount} шт.`}
              />
            ))}
          </CollectionList>
        ) : (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {collectionEmptyMessage(query, "Публичных коллекций пока нет.")}
          </p>
        )}
      </div>
    </PageShell>
  );
}
