import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { PlusIcon } from "@/components/icons";
import { SymbolBrowser } from "@/components/symbol-browser";
import { getWorkspaceCollections } from "@/lib/collections";
import { getWorkspaceContext } from "@/lib/workspaces";

export default function WorkspacePage({ params }: PageProps<"/w/[slug]">) {
  return (
    <Suspense
      fallback={
        <main className="flex w-full flex-1 items-center justify-center">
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
  const { supabase, workspace, canEdit } = await getWorkspaceContext(slug);

  const [{ data: symbols }, collections, { data: links }] = await Promise.all([
    supabase
      .from("symbols")
      .select(
        "id, latex, name, aliases, kind, value, unit, created_at, updated_at, sections(name, color), symbol_tags(tags(name))",
      )
      .eq("workspace_id", workspace.id)
      .is("deleted_at", null)
      .order("updated_at", { ascending: false }),
    getWorkspaceCollections(supabase, workspace.id),
    supabase
      .from("collection_symbols")
      .select("symbol_id, collection_id")
      .eq("workspace_id", workspace.id),
  ]);

  const collectionIdsBySymbol: Record<string, string[]> = {};
  for (const link of links ?? []) {
    const ids = collectionIdsBySymbol[link.symbol_id] ?? [];
    ids.push(link.collection_id);
    collectionIdsBySymbol[link.symbol_id] = ids;
  }

  const rows = (symbols ?? []).map((symbol) => ({
    id: symbol.id,
    latex: symbol.latex,
    name: symbol.name,
    aliases: symbol.aliases,
    kind: symbol.kind,
    value: symbol.value,
    unit: symbol.unit,
    created_at: symbol.created_at,
    updated_at: symbol.updated_at,
    section: symbol.sections,
    tags: symbol.symbol_tags
      .map((item) => item.tags?.name)
      .filter((name): name is string => Boolean(name)),
  }));

  return (
    <main className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">Символы</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {rows.length} шт.
          </p>
        </div>
        {canEdit && (
          <Link
            href={`/w/${workspace.slug}/new-symbol`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            <PlusIcon />
            Новый символ
          </Link>
        )}
      </div>
      <Suspense fallback={null}>
        <SymbolBrowser
          workspaceSlug={workspace.slug}
          canEdit={canEdit}
          symbols={rows}
          collections={collections}
          collectionIdsBySymbol={collectionIdsBySymbol}
        />
      </Suspense>
    </main>
  );
}
