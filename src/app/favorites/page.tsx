import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { toggleCollectionFavorite } from "@/app/actions/collections";
import { AccountMenu } from "@/components/account-menu";
import { ForkCollectionButton } from "@/components/fork-collection-button";
import { getFavoriteCollections } from "@/lib/collections";
import { createClient } from "@/lib/supabase/server";

export default function FavoritesPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center p-6">
          <p className="text-sm text-zinc-500">Загрузка…</p>
        </main>
      }
    >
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

  const [{ data: profile }, favorites] = await Promise.all([
    supabase.from("profiles").select("username").eq("id", userId).maybeSingle(),
    getFavoriteCollections(supabase, userId),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-4 sm:p-6">
      <header className="border-b border-zinc-200 pb-5 dark:border-zinc-800">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <Link
              href="/"
              aria-label="Constanta — личное пространство"
              className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-900 hover:text-zinc-600 dark:text-zinc-100 dark:hover:text-zinc-300"
            >
              <span
                aria-hidden="true"
                className="flex size-5 items-center justify-center rounded bg-zinc-900 text-xs font-bold text-white dark:bg-zinc-100 dark:text-zinc-900"
              >
                ∑
              </span>
              Constanta
            </Link>
            <h1 className="mt-2 text-2xl font-semibold">Избранное</h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Чужие публичные коллекции
            </p>
          </div>
          <AccountMenu
            username={profile?.username ?? "Пользователь"}
            favoritesCount={favorites.length}
          />
        </div>
      </header>

      {favorites.length > 0 ? (
        <ul className="space-y-3">
          {favorites.map((collection) => (
            <li
              key={collection.id}
              className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
            >
              <Link
                href={`/c/${collection.workspace.slug}/${collection.slug}`}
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
                    className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                  >
                    Убрать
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
    </main>
  );
}
