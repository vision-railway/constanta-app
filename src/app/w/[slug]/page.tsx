import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { symbolKindLabels } from "@/lib/validation/symbols";
import { getWorkspaceContext } from "@/lib/workspaces";

const roleLabels = {
  owner: "владелец",
  editor: "редактор",
  viewer: "наблюдатель",
} as const;

export default function WorkspacePage({ params }: PageProps<"/w/[slug]">) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center p-6">
          <p className="text-sm text-zinc-500">Загрузка…</p>
        </main>
      }
    >
      <WorkspaceContent params={params} />
    </Suspense>
  );
}

async function WorkspaceContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await io();
  const { slug } = await params;
  const { supabase, workspace, role, canEdit } =
    await getWorkspaceContext(slug);

  const [{ data: symbols }, { data: collections }] = await Promise.all([
    supabase
      .from("symbols")
      .select(
        "id, latex, name, kind, value, unit, notes_md, sections(name), symbol_tags(tags(name))",
      )
      .eq("workspace_id", workspace.id)
      .is("deleted_at", null)
      .order("updated_at", { ascending: false }),
    supabase
      .from("collections")
      .select("id, name, description, visibility")
      .eq("workspace_id", workspace.id)
      .is("deleted_at", null)
      .order("created_at", { ascending: true }),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 p-6">
      <header className="flex items-start justify-between gap-4">
        <div>
          <Link
            href="/"
            className="text-sm text-zinc-600 hover:underline dark:text-zinc-400"
          >
            ← Все пространства
          </Link>
          <h1 className="mt-1 text-2xl font-semibold">{workspace.name}</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            /{workspace.slug}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            {roleLabels[role]}
          </span>
          {canEdit && (
            <Link
              href={`/w/${workspace.slug}/symbols/new`}
              className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
            >
              Новый символ
            </Link>
          )}
        </div>
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Символы</h2>
        {symbols && symbols.length > 0 ? (
          <ul className="space-y-3">
            {symbols.map((symbol) => {
              const details = [
                symbol.sections?.name,
                symbol.kind ? symbolKindLabels[symbol.kind] : null,
              ].filter(Boolean);
              const tags = symbol.symbol_tags
                .map((item) => item.tags)
                .filter((tag) => tag !== null);

              return (
                <li
                  key={symbol.id}
                  className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex min-w-0 items-start gap-3">
                      <code className="shrink-0 rounded bg-zinc-100 px-2 py-1 font-mono text-sm dark:bg-zinc-800">
                        {symbol.latex}
                      </code>
                      <div className="min-w-0">
                        <p className="font-medium">{symbol.name}</p>
                        {details.length > 0 && (
                          <p className="text-sm text-zinc-600 dark:text-zinc-400">
                            {details.join(" · ")}
                          </p>
                        )}
                        {(symbol.value || symbol.unit) && (
                          <p className="text-sm text-zinc-600 dark:text-zinc-400">
                            {[symbol.value, symbol.unit]
                              .filter(Boolean)
                              .join(" ")}
                          </p>
                        )}
                      </div>
                    </div>
                    {canEdit && (
                      <Link
                        href={`/w/${workspace.slug}/symbols/${symbol.id}/edit`}
                        className="shrink-0 text-sm underline"
                      >
                        Изменить
                      </Link>
                    )}
                  </div>

                  {symbol.notes_md && (
                    <p className="mt-2 whitespace-pre-wrap text-sm text-zinc-600 dark:text-zinc-400">
                      {symbol.notes_md}
                    </p>
                  )}

                  {tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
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
        ) : (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Пока нет символов.
          </p>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Коллекции</h2>
        {collections && collections.length > 0 ? (
          <ul className="space-y-3">
            {collections.map((collection) => (
              <li
                key={collection.id}
                className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium">{collection.name}</p>
                    {collection.description && (
                      <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        {collection.description}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                    {collection.visibility === "public"
                      ? "публичная"
                      : "приватная"}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Пока нет коллекций.
          </p>
        )}
      </section>
    </main>
  );
}
