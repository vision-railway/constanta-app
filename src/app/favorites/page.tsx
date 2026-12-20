import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { toggleCollectionFavorite } from "@/app/actions/collections";
import { AccountMenu } from "@/components/account-menu";
import {
  CollectionCard,
  CollectionList,
  CollectionSearchForm,
  collectionEmptyMessage,
} from "@/components/collection-list";
import { ForkCollectionButton } from "@/components/fork-collection-button";
import { TrashIcon } from "@/components/icons";
import { PageHeader, PageLoading, PageShell } from "@/components/page-shell";
import { getPersonalAccountMenu } from "@/lib/account-menu";
import { getFavoriteCollections } from "@/lib/collections";
import { createClient } from "@/lib/supabase/server";

export default function FavoritesPage({
  searchParams,
}: PageProps<"/favorites">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <FavoritesContent searchParams={searchParams} />
    </Suspense>
  );
}

async function FavoritesContent({
  searchParams,
}: Pick<PageProps<"/favorites">, "searchParams">) {
  await io();
  const supabase = await createClient();
  const { data: claimsData, error } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  if (error || !userId) {
    redirect("/login");
  }

  const params = await searchParams;
  const query =
    typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";

  const [{ data: profile }, favorites, personalMenu] = await Promise.all([
    supabase.from("profiles").select("username").eq("id", userId).maybeSingle(),
    getFavoriteCollections(supabase, userId),
    getPersonalAccountMenu(supabase, userId),
  ]);

  const needle = query.toLocaleLowerCase("ru");
  const rows = favorites.filter(
    (collection) =>
      !needle ||
      [collection.name, collection.description, collection.workspace.name].some(
        (value) => value.toLocaleLowerCase("ru").includes(needle),
      ),
  );

  return (
    <PageShell>
      <PageHeader
        title="Избранное"
        subtitle="Чужие публичные коллекции"
        right={
          <AccountMenu
            username={profile?.username ?? "Пользователь"}
            favoritesCount={favorites.length}
            workspace={personalMenu}
          />
        }
      />

      <div className="min-w-0 space-y-6">
        <CollectionSearchForm
          action="/favorites"
          query={query}
          label="Поиск избранных коллекций"
          placeholder="Поиск по названию, описанию или пространству"
        />

        {rows.length > 0 ? (
          <CollectionList>
            {rows.map((collection) => (
              <CollectionCard
                key={collection.id}
                href={`/c/${collection.workspace.slug}/${collection.slug}?from=favorites`}
                name={collection.name}
                description={collection.description}
                meta={`${collection.workspace.name} · /${collection.workspace.slug}`}
                actions={
                  <>
                    <form action={toggleCollectionFavorite}>
                      <input
                        type="hidden"
                        name="collection_id"
                        value={collection.id}
                      />
                      <button
                        type="submit"
                        aria-label={`Убрать из избранного: ${collection.name}`}
                        title="Убрать из избранного"
                        className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 dark:text-zinc-400 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                      >
                        <TrashIcon />
                      </button>
                    </form>
                    <ForkCollectionButton collectionId={collection.id} />
                  </>
                }
              />
            ))}
          </CollectionList>
        ) : (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {collectionEmptyMessage(
              query,
              "Пока нет избранных коллекций. Отмечайте чужие публичные коллекции звёздочкой на их странице.",
            )}
          </p>
        )}
      </div>
    </PageShell>
  );
}
