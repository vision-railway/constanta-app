import { io } from "next/cache";
import { Suspense } from "react";
import { SymbolBrowser } from "@/components/symbol-browser";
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
  const { supabase, userId, workspace, canEdit } =
    await getWorkspaceContext(slug);

  const [{ data: symbols }, { data: favorites }] = await Promise.all([
    supabase
      .from("symbols")
      .select(
        "id, latex, name, aliases, kind, value, unit, updated_at, sections(name, color), symbol_tags(tags(name))",
      )
      .eq("workspace_id", workspace.id)
      .is("deleted_at", null)
      .order("updated_at", { ascending: false }),
    supabase.from("symbol_favorites").select("symbol_id").eq("user_id", userId),
  ]);

  const favoriteIds = new Set((favorites ?? []).map((item) => item.symbol_id));
  const rows = (symbols ?? []).map((symbol) => ({
    id: symbol.id,
    latex: symbol.latex,
    name: symbol.name,
    aliases: symbol.aliases,
    kind: symbol.kind,
    value: symbol.value,
    unit: symbol.unit,
    updated_at: symbol.updated_at,
    section: symbol.sections,
    tags: symbol.symbol_tags
      .map((item) => item.tags?.name)
      .filter((name): name is string => Boolean(name)),
    is_favorite: favoriteIds.has(symbol.id),
  }));

  return (
    <main className="flex flex-col gap-5">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-xl font-semibold">Символы</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {rows.length} шт.
        </p>
      </div>
      <Suspense fallback={null}>
        <SymbolBrowser
          workspaceSlug={workspace.slug}
          canEdit={canEdit}
          symbols={rows}
        />
      </Suspense>
    </main>
  );
}
