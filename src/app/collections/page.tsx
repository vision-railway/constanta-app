import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { AccountMenu } from "@/components/account-menu";
import { getFavoriteCollections } from "@/lib/collections";
import { createClient } from "@/lib/supabase/server";

export default function PublicCollectionsPage({
  searchParams,
}: PageProps<"/collections">) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center p-6">
          <p className="text-sm text-zinc-500">Загрузка…</p>
        </main>
      }
    >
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

  const [{ data: collections }, { data: profile }, favorites] =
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
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-4 sm:p-6">
      <header className="border-b border-zinc-200 pb-5 dark:border-zinc-800">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <Link
              href="/"
              aria-label="Constanta — публичные коллекции"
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
            <h1 className="mt-2 text-2xl font-semibold">Публичные коллекции</h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Открытые подборки символов и констант
            </p>
          </div>
          {userId ? (
            <AccountMenu
              username={profile?.username ?? "Пользователь"}
              favoritesCount={favorites.length}
            />
          ) : (
            <Link
              href="/login"
              className="shrink-0 rounded-md bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
            >
              Войти
            </Link>
          )}
        </div>
      </header>

      <form method="get" className="flex flex-wrap items-center gap-2">
        <label htmlFor="public-collections-search" className="sr-only">
          Поиск публичных коллекций
        </label>
        <input
          id="public-collections-search"
          name="q"
          type="search"
          defaultValue={query}
          placeholder="Поиск по названию, описанию или пространству"
          className="min-w-48 flex-1 rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700"
        />
        <button
          type="submit"
          className="rounded-md border border-zinc-300 px-3.5 py-2 text-sm font-medium transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          Найти
        </button>
        {query && (
          <Link
            href="/collections"
            className="px-2 text-sm text-zinc-600 hover:underline dark:text-zinc-400"
          >
            Сбросить
          </Link>
        )}
      </form>

      {rows.length > 0 ? (
        <ul className="space-y-3">
          {rows.map((collection) => (
            <li key={collection.id}>
              <Link
                href={`/c/${collection.workspace.slug}/${collection.slug}`}
                className="block rounded-lg border border-zinc-200 p-4 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium">{collection.name}</p>
                  {collection.isOfficial && (
                    <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] uppercase tracking-wide text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                      официальная
                    </span>
                  )}
                </div>
                {collection.description && (
                  <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                    {collection.description}
                  </p>
                )}
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                  {collection.workspace.name} · {collection.symbolCount} шт.
                </p>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {query
            ? `По запросу «${query}» ничего не найдено.`
            : "Публичных коллекций пока нет."}
        </p>
      )}
    </main>
  );
}
