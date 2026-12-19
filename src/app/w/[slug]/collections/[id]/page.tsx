import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  addSymbolToCollection,
  forkCollection,
  removeSymbolFromCollection,
  toggleCollectionStar,
} from "@/app/actions/collections";
import { CollectionForm } from "@/components/collection-form";
import { Latex } from "@/components/math";
import { getWorkspaceContext } from "@/lib/workspaces";

export default function CollectionPage({
  params,
}: PageProps<"/w/[slug]/collections/[id]">) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center p-6">
          <p className="text-sm text-zinc-500">Загрузка…</p>
        </main>
      }
    >
      <CollectionContent params={params} />
    </Suspense>
  );
}

async function CollectionContent({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  await io();
  const { slug, id } = await params;
  const { supabase, userId, workspace, canEdit } =
    await getWorkspaceContext(slug);

  const [
    { data: collection },
    { data: items },
    { data: allSymbols },
    { data: star },
    { data: workspaces },
  ] = await Promise.all([
    supabase
      .from("collections")
      .select("id, name, slug, description, visibility")
      .eq("id", id)
      .eq("workspace_id", workspace.id)
      .is("deleted_at", null)
      .maybeSingle(),
    supabase
      .from("collection_symbols")
      .select(
        "symbol_id, position, symbols(id, latex, name, deleted_at, sections(name, color))",
      )
      .eq("collection_id", id)
      .eq("workspace_id", workspace.id)
      .order("position", { ascending: true }),
    supabase
      .from("symbols")
      .select("id, latex, name")
      .eq("workspace_id", workspace.id)
      .is("deleted_at", null)
      .order("name", { ascending: true }),
    supabase
      .from("collection_stars")
      .select("collection_id")
      .eq("collection_id", id)
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("workspaces")
      .select("id, name, slug, workspace_members!inner(user_id, role)")
      .eq("workspace_members.user_id", userId)
      .eq("is_official", false)
      .is("deleted_at", null),
  ]);

  if (!collection) {
    notFound();
  }

  const rows = (items ?? []).filter(
    (item) => item.symbols && !item.symbols.deleted_at,
  );
  const presentIds = new Set(rows.map((item) => item.symbol_id));
  const available = (allSymbols ?? []).filter(
    (symbol) => !presentIds.has(symbol.id),
  );
  const forkTargets = (workspaces ?? []).filter(
    (target) =>
      target.id !== workspace.id &&
      target.workspace_members.some(
        (member) =>
          member.user_id === userId &&
          (member.role === "owner" || member.role === "editor"),
      ),
  );

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <Link
            href={`/w/${workspace.slug}/collections`}
            className="text-sm text-zinc-600 hover:underline dark:text-zinc-400"
          >
            ← Коллекции
          </Link>
          <h1 className="mt-1 text-2xl font-semibold">{collection.name}</h1>
          {collection.visibility === "public" && (
            <Link
              href={`/c/${workspace.slug}/${collection.slug}`}
              className="mt-1 inline-block text-sm underline"
            >
              Публичная ссылка
            </Link>
          )}
          {collection.description && (
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              {collection.description}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            {collection.visibility === "public" ? "публичная" : "приватная"}
          </span>
          <form action={toggleCollectionStar}>
            <input type="hidden" name="collection_id" value={collection.id} />
            <input type="hidden" name="workspace_slug" value={workspace.slug} />
            <button
              type="submit"
              className="rounded-md border border-zinc-300 px-2.5 py-1 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              {star ? "★" : "☆"}
            </button>
          </form>
        </div>
      </div>

      {canEdit && (
        <form
          action={addSymbolToCollection}
          className="flex flex-wrap items-center gap-2 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800"
        >
          <input type="hidden" name="workspace_id" value={workspace.id} />
          <input type="hidden" name="collection_id" value={collection.id} />
          <select
            name="symbol_id"
            required
            aria-label="Символ"
            className="min-w-48 flex-1 rounded-md border border-zinc-300 bg-transparent px-3 py-1.5 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700"
          >
            <option value="">Добавить символ…</option>
            {available.map((symbol) => (
              <option key={symbol.id} value={symbol.id}>
                {symbol.name} — {symbol.latex}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={available.length === 0}
            className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            Добавить
          </button>
        </form>
      )}

      <section className="space-y-2">
        <h2 className="text-lg font-medium">Символы</h2>
        {rows.length > 0 ? (
          <ul className="space-y-2">
            {rows.map((item) => {
              const symbol = item.symbols;
              if (!symbol) return null;
              return (
                <li
                  key={item.symbol_id}
                  className="flex items-center justify-between gap-4 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800"
                >
                  <Link
                    href={`/w/${workspace.slug}/symbols/${symbol.id}`}
                    className="flex min-w-0 flex-1 items-center gap-3"
                  >
                    <span className="flex w-20 shrink-0 items-center justify-center overflow-x-auto">
                      <Latex latex={symbol.latex} />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-medium">{symbol.name}</span>
                      {symbol.sections && (
                        <span className="block text-sm text-zinc-600 dark:text-zinc-400">
                          {symbol.sections.name}
                        </span>
                      )}
                    </span>
                  </Link>
                  {canEdit && (
                    <form action={removeSymbolFromCollection}>
                      <input
                        type="hidden"
                        name="workspace_id"
                        value={workspace.id}
                      />
                      <input
                        type="hidden"
                        name="collection_id"
                        value={collection.id}
                      />
                      <input type="hidden" name="symbol_id" value={symbol.id} />
                      <button
                        type="submit"
                        className="text-sm text-red-600 underline"
                      >
                        Убрать
                      </button>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            В коллекции пока нет символов.
          </p>
        )}
      </section>

      {forkTargets.length > 0 && (
        <form
          action={forkCollection}
          className="flex flex-wrap items-center gap-2 border-t border-zinc-200 pt-4 dark:border-zinc-800"
        >
          <input type="hidden" name="collection_id" value={collection.id} />
          <input type="hidden" name="workspace_slug" value={workspace.slug} />
          <select
            name="target_workspace_id"
            required
            aria-label="Целевое пространство"
            className="rounded-md border border-zinc-300 bg-transparent px-3 py-1.5 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700"
          >
            <option value="">Скопировать в пространство…</option>
            {forkTargets.map((target) => (
              <option key={target.id} value={target.id}>
                {target.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            Скопировать
          </button>
        </form>
      )}

      {canEdit && (
        <details className="border-t border-zinc-200 pt-4 dark:border-zinc-800">
          <summary className="cursor-pointer text-sm font-medium">
            Настройки коллекции
          </summary>
          <div className="mt-4">
            <CollectionForm
              workspaceId={workspace.id}
              collection={{
                id: collection.id,
                name: collection.name,
                description: collection.description,
                visibility: collection.visibility,
              }}
            />
          </div>
        </details>
      )}
    </main>
  );
}
