import { io } from "next/cache";
import Link from "next/link";
import { type ReactNode, Suspense } from "react";
import { WorkspaceSidebar } from "@/components/workspace-sidebar";
import { getWorkspaceContext } from "@/lib/workspaces";

const roleLabels = {
  owner: "владелец",
  editor: "редактор",
  viewer: "наблюдатель",
} as const;

export default function WorkspaceLayout({
  children,
  modal,
  params,
}: LayoutProps<"/w/[slug]">) {
  return (
    <>
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
            <p className="text-sm text-zinc-500">Загрузка…</p>
          </div>
        }
      >
        <WorkspaceShell params={params}>{children}</WorkspaceShell>
      </Suspense>
      {modal}
    </>
  );
}

async function WorkspaceShell({
  params,
  children,
}: {
  params: Promise<{ slug: string }>;
  children: ReactNode;
}) {
  await io();
  const { slug } = await params;
  const { supabase, userId, workspace, role, canEdit } =
    await getWorkspaceContext(slug);

  const [
    { data: sections },
    { data: symbols },
    { data: collections },
    { data: favorites },
  ] = await Promise.all([
    supabase
      .from("sections")
      .select("id, name, color")
      .eq("workspace_id", workspace.id)
      .order("position", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("symbols")
      .select("id, section_id")
      .eq("workspace_id", workspace.id)
      .is("deleted_at", null),
    supabase
      .from("collections")
      .select("id")
      .eq("workspace_id", workspace.id)
      .is("deleted_at", null),
    supabase.from("symbol_favorites").select("symbol_id").eq("user_id", userId),
  ]);

  const symbolRows = symbols ?? [];
  const favoriteIds = new Set((favorites ?? []).map((item) => item.symbol_id));
  const navSections = (sections ?? []).map((section) => ({
    ...section,
    count: symbolRows.filter((symbol) => symbol.section_id === section.id)
      .length,
  }));

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
      <header className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-zinc-200 pb-5 dark:border-zinc-800">
        <div className="min-w-0">
          <Link
            href="/workspaces"
            className="text-sm text-zinc-600 hover:underline dark:text-zinc-400"
          >
            ← Все пространства
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold">{workspace.name}</h1>
            <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
              {roleLabels[role]}
            </span>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            /{workspace.slug}
          </p>
        </div>
        {canEdit && (
          <Link
            href={`/w/${workspace.slug}/new-symbol`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            <span aria-hidden="true">+</span>
            Новый символ
          </Link>
        )}
      </header>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <WorkspaceSidebar
          slug={workspace.slug}
          canEdit={canEdit}
          sections={navSections}
          counts={{
            symbols: symbolRows.length,
            favorites: symbolRows.filter((symbol) => favoriteIds.has(symbol.id))
              .length,
            collections: (collections ?? []).length,
          }}
        />
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
