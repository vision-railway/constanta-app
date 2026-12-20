import { io } from "next/cache";
import { Suspense } from "react";
import { NewSymbolButton } from "@/components/new-symbol-button";
import { SymbolBrowser } from "@/components/symbol-browser";
import { getWorkspaceCollections } from "@/lib/collections";
import { parseSymbolFilters } from "@/lib/symbol-filters";
import { searchWorkspaceSymbols } from "@/lib/symbol-search";
import { getWorkspaceContext } from "@/lib/workspaces";

export default function WorkspacePage({
  params,
  searchParams,
}: PageProps<"/w/[slug]">) {
  return (
    <Suspense
      fallback={
        <main className="flex w-full flex-1 items-center justify-center">
          <p className="text-sm text-zinc-500">Загрузка…</p>
        </main>
      }
    >
      <WorkspaceContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function WorkspaceContent({
  params,
  searchParams,
}: Pick<PageProps<"/w/[slug]">, "params" | "searchParams">) {
  await io();
  const { slug } = await params;
  const filters = parseSymbolFilters(await searchParams);
  const { supabase, workspace, canEdit } = await getWorkspaceContext(slug);

  const [searchPage, collections, { data: sections }, { data: tags }] =
    await Promise.all([
      searchWorkspaceSymbols(supabase, workspace.id, filters, 0),
      getWorkspaceCollections(supabase, workspace.id),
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

  return (
    <main className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">Символы</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {searchPage.allCount} шт.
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
          key={workspace.id}
          workspaceId={workspace.id}
          workspaceSlug={workspace.slug}
          canEdit={canEdit}
          initialFilters={filters}
          initialPage={searchPage}
          collections={collections}
          sections={sections ?? []}
          availableTags={tags ?? []}
        />
      </Suspense>
    </main>
  );
}
