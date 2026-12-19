import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { toggleCollectionFavorite } from "@/app/actions/collections";
import { AccountMenu } from "@/components/account-menu";
import { ForkCollectionButton } from "@/components/fork-collection-button";
import { TrashIcon } from "@/components/icons";
import { PageHeader, PageLoading, PageShell } from "@/components/page-shell";
import { getPersonalAccountMenu } from "@/lib/account-menu";
import { getFavoriteCollections } from "@/lib/collections";
import { createClient } from "@/lib/supabase/server";

export default function FavoritesPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <FavoritesContent />
    </Suspense>
  );
}

async function FavoritesContent() {
  await io();
  const supabase = await createClient();
  const { data: claimsData, error } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  if (error || !userId) {
    redirect("/login");
  }

  const [{ data: profile }, favorites, personalMenu] = await Promise.all([
    supabase.from("profiles").select("username").eq("id", userId).maybeSingle(),
    getFavoriteCollections(supabase, userId),
    getPersonalAccountMenu(supabase, userId),
  ]);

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
        {favorites.length > 0 ? (
          <ul className="space-y-3">
            {favorites.map((collection) => (
              <li
                key={collection.id}
                className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
              >
                <Link
                  href={`/c/${collection.workspace.slug}/${collection.slug}?from=favorites`}
                  className="min-w-0 flex-1 basis-64"
                >
                  <p className="font-medium">{collection.name}</p>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    {collection.workspace.name} · /{collection.workspace.slug}
                  </p>
                  {collection.description && (
                    <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                      {collection.description}
                    </p>
                  )}
                </Link>
                <div className="flex flex-wrap items-start gap-2">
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
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Пока нет избранных коллекций. Отмечайте чужие публичные коллекции
            звёздочкой на их странице.
          </p>
        )}
      </div>
    </PageShell>
  );
}
