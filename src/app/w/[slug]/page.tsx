import { io } from "next/cache";
import { Suspense } from "react";
import { NewSymbolButton } from "@/components/new-symbol-button";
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

  const [
    { data: symbols },
    collections,
    { data: links },
    { data: sections },
    { data: tags },
  ] = await Promise.all([
    supabase
      .from("symbols")
      .select(
        "id, latex, name, aliases, kind, value, unit, notes_md, section_id, created_at, updated_at, sections(name, color), symbol_tags(tags(name))",
      )
      .eq("workspace_id", workspace.id)
      .is("deleted_at", null)
      .order("updated_at", { ascending: false }),
    getWorkspaceCollections(supabase, workspace.id),
    supabase
      .from("collection_symbols")
      .select("symbol_id, collection_id")
      .eq("workspace_id", workspace.id),
    supabase
      .from("sections")
      .select("id, name, color")
      .eq("workspace_id", workspace.id)
      .order("position", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("tags")
      .select("id, name")
      .eq("workspace_id", workspace.id)
      .order("name", { ascending: true }),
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
    notes_md: symbol.notes_md,
    section_id: symbol.section_id,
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
          <NewSymbolButton
            workspaceId={workspace.id}
            sections={sections ?? []}
            availableTags={tags ?? []}
          />
        )}
      </div>
      <Suspense fallback={null}>
        <SymbolBrowser
          workspaceId={workspace.id}
          canEdit={canEdit}
          symbols={rows}
          collections={collections}
          collectionIdsBySymbol={collectionIdsBySymbol}
          sections={sections ?? []}
          availableTags={tags ?? []}
        />
      </Suspense>
    </main>
  );
}
