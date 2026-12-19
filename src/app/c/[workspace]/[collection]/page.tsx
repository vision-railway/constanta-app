import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Markdown } from "@/components/markdown";
import { Latex } from "@/components/math";
import { createClient } from "@/lib/supabase/server";
import { symbolKindLabels } from "@/lib/validation/symbols";

export default function PublicCollectionPage({
  params,
}: PageProps<"/c/[workspace]/[collection]">) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center p-6">
          <p className="text-sm text-zinc-500">Загрузка…</p>
        </main>
      }
    >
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
      "id, name, description, workspaces!inner(name, slug), collection_symbols(position, symbols(id, latex, name, aliases, kind, value, unit, notes_md, deleted_at, sections(name, color), symbol_tags(tags(name))))",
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

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 p-6">
      <header className="space-y-1">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {collection.workspaces.name}
        </p>
        <h1 className="text-3xl font-semibold">{collection.name}</h1>
        {collection.description && (
          <p className="text-zinc-600 dark:text-zinc-400">
            {collection.description}
          </p>
        )}
      </header>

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
                        {[symbol.value, symbol.unit].filter(Boolean).join(" ")}
                      </p>
                    )}
                    {symbol.aliases.length > 0 && (
                      <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        Синонимы: {symbol.aliases.join(", ")}
                      </p>
                    )}
                  </div>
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
    </main>
  );
}
