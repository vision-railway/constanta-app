import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { SymbolBrowser } from "@/components/symbol-browser";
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

  const { data: symbols } = await supabase
    .from("symbols")
    .select(
      "id, latex, name, aliases, kind, value, unit, updated_at, sections(name, color), symbol_tags(tags(name))",
    )
    .eq("workspace_id", workspace.id)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false });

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
  }));

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 p-6">
      <header className="space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <Link
              href="/workspaces"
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
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
              >
                <span aria-hidden="true">+</span>
                Новый символ
              </Link>
            )}
          </div>
        </div>
        {canEdit && (
          <nav className="flex flex-wrap gap-4 text-sm text-zinc-600 dark:text-zinc-400">
            <Link
              href={`/w/${workspace.slug}/sections`}
              className="hover:underline"
            >
              Разделы
            </Link>
            <Link
              href={`/w/${workspace.slug}/tags`}
              className="hover:underline"
            >
              Теги
            </Link>
          </nav>
        )}
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Символы</h2>
        <Suspense fallback={null}>
          <SymbolBrowser
            workspaceSlug={workspace.slug}
            canEdit={canEdit}
            symbols={rows}
          />
        </Suspense>
      </section>
    </main>
  );
}
